import { and, desc, eq } from "drizzle-orm";
import { activities, jobs, resumes, userSettings } from "@db/schema";
import { getDb } from "../queries/connection";
import { analyzeJobAgainstResume, tailorResume, type AiConfig } from "./ai-service";
import { searchAdzunaJobs } from "./adzuna-service";
import { escapeTelegramHtml, sendTelegramMessage } from "./telegram-service";

export interface DiscoveryRunResult {
  ran: boolean;
  reason?: string;
  jobsFound: number;
  jobsInserted: number;
  jobsAnalyzed: number;
  jobsTailored: number;
  notified: boolean;
}

function splitList(value: string | null | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function containsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  return needles.some((n) => n && lower.includes(n.toLowerCase()));
}

/**
 * Runs one full discovery cycle:
 *  1. Search Adzuna for every (target role x target location) combination
 *  2. Drop anything matching the exclude-keyword list
 *  3. Dedup against jobs already in the DB (by source + external id)
 *  4. Insert new jobs
 *  5. If autoAnalyze is on: score each new job against the configured resume
 *  6. If autoTailor is on and the score clears matchThreshold: auto-generate
 *     a tailored resume for it
 *  7. If a Telegram bot is configured: send one digest message for every
 *     job that cleared matchThreshold this run
 *
 * Safe to call on a schedule or on-demand (via discovery.runNow) - every
 * external call is individually wrapped so one failing search or one failed
 * analysis doesn't abort the whole run.
 */
export async function runDiscovery(aiConfig: AiConfig): Promise<DiscoveryRunResult> {
  const db = getDb();
  const settings = await db.query.userSettings.findFirst({ orderBy: [userSettings.id] });

  const empty = (reason: string): DiscoveryRunResult => ({
    ran: false,
    reason,
    jobsFound: 0,
    jobsInserted: 0,
    jobsAnalyzed: 0,
    jobsTailored: 0,
    notified: false,
  });

  if (!settings) return empty("No settings configured yet - visit Settings first.");
  if (!settings.discoveryEnabled) return empty("Job discovery is turned off in Settings.");
  if (!settings.adzunaAppId || !settings.adzunaAppKey) {
    return empty("Add your Adzuna app_id and app_key in Settings > Job Discovery.");
  }

  const keywords = splitList(settings.targetRoles);
  const locations = splitList(settings.targetLocations);
  const excludeKeywords = splitList(settings.excludeKeywords);

  if (keywords.length === 0 || locations.length === 0) {
    return empty("Set Target Roles and Target Locations in Settings first.");
  }

  let resume = settings.autoAnalyzeResumeId
    ? await db.query.resumes.findFirst({ where: eq(resumes.id, settings.autoAnalyzeResumeId) })
    : undefined;
  if (!resume) {
    resume = await db.query.resumes.findFirst({
      where: eq(resumes.type, "master"),
      orderBy: [desc(resumes.updatedAt)],
    });
  }

  let jobsFound = 0;
  let jobsInserted = 0;
  let jobsAnalyzed = 0;
  let jobsTailored = 0;
  const highMatches: { title: string; companyName: string; matchScore: number; url: string }[] = [];

  for (const keyword of keywords) {
    for (const location of locations) {
      let results;
      try {
        results = await searchAdzunaJobs({
          appId: settings.adzunaAppId,
          appKey: settings.adzunaAppKey,
          country: settings.adzunaCountry || "au",
          keywords: keyword,
          location,
          salaryMin: settings.minSalary ?? undefined,
          maxDaysOld: settings.maxJobAgeDays ?? 7,
          resultsPerPage: 25,
        });
      } catch (error) {
        console.warn(`[discovery] Adzuna search failed for "${keyword}" in "${location}":`, error);
        continue;
      }

      jobsFound += results.length;

      for (const result of results) {
        if (containsAny(`${result.title} ${result.descriptionSnippet}`, excludeKeywords)) {
          continue;
        }

        const existing = await db.query.jobs.findFirst({
          where: and(eq(jobs.source, "adzuna"), eq(jobs.sourceId, result.externalId)),
        });
        if (existing) continue;

        const insertResult = await db.insert(jobs).values({
          title: result.title,
          companyName: result.companyName,
          location: result.location,
          description: result.descriptionSnippet,
          url: result.url,
          source: "adzuna",
          sourceId: result.externalId,
          salaryMin: result.salaryMin,
          salaryMax: result.salaryMax,
          postedAt: result.postedAt ? new Date(result.postedAt) : undefined,
          status: "new",
        });
        const jobId = Number(insertResult[0].insertId);
        jobsInserted++;

        await db.insert(activities).values({
          type: "job_found",
          title: `New job discovered: ${result.title} at ${result.companyName}`,
          entityId: jobId,
          entityType: "job",
        });

        if (settings.autoAnalyze && resume) {
          try {
            const analysis = await analyzeJobAgainstResume(
              result.descriptionSnippet,
              resume.content,
              aiConfig
            );
            await db
              .update(jobs)
              .set({ matchScore: analysis.overallMatch, aiAnalysis: analysis })
              .where(eq(jobs.id, jobId));
            jobsAnalyzed++;

            const threshold = settings.matchThreshold ?? 60;
            if (analysis.overallMatch >= threshold) {
              highMatches.push({
                title: result.title,
                companyName: result.companyName,
                matchScore: analysis.overallMatch,
                url: result.url,
              });

              if (settings.autoTailor) {
                const tailored = await tailorResume(
                  resume.content,
                  result.descriptionSnippet,
                  analysis,
                  aiConfig
                );
                await db.insert(resumes).values({
                  name: `${result.title} @ ${result.companyName} (auto-tailored)`,
                  type: "tailored",
                  content: tailored.content,
                  targetJobId: jobId,
                  targetCompany: result.companyName,
                  targetRole: result.title,
                  skills: tailored.skills.join(", "),
                  atsOptimized: tailored.atsOptimized,
                });
                jobsTailored++;
              }
            }
          } catch (error) {
            console.warn(`[discovery] Auto-analysis failed for job ${jobId}:`, error);
          }
        }
      }
    }
  }

  await db
    .update(userSettings)
    .set({ lastDiscoveryRunAt: new Date() })
    .where(eq(userSettings.id, settings.id));

  let notified = false;
  const notificationsEnabled = settings.dailyDigest ?? true;
  if (
    notificationsEnabled &&
    highMatches.length > 0 &&
    settings.telegramBotToken &&
    settings.telegramChatId
  ) {
    const lines = highMatches
      .sort((a, b) => b.matchScore - a.matchScore)
      .map(
        (j) =>
          `\u2022 <b>${escapeTelegramHtml(j.title)}</b> at ${escapeTelegramHtml(j.companyName)} \u2014 ${j.matchScore}% match\n${j.url}`
      )
      .join("\n\n");
    const message = `\ud83c\udfaf <b>${highMatches.length} new high-match job${highMatches.length > 1 ? "s" : ""} found</b>\n\n${lines}`;
    try {
      await sendTelegramMessage(settings.telegramBotToken, settings.telegramChatId, message);
      notified = true;
      await db
        .update(userSettings)
        .set({ lastDigestSentAt: new Date() })
        .where(eq(userSettings.id, settings.id));
    } catch (error) {
      console.warn("[discovery] Telegram notification failed:", error);
    }
  }

  return { ran: true, jobsFound, jobsInserted, jobsAnalyzed, jobsTailored, notified };
}
