import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import {
  analyzeJobAgainstResume,
  tailorResume,
  generateCoverLetter,
  generateInterviewPrep,
  analyzeJobDescription,
} from "../services/ai-service";
import { getDb } from "../queries/connection";
import { resumeAnalyses, jobs, resumes, userSettings, coverLetters, interviewPreps } from "@db/schema";
import { eq } from "drizzle-orm";
import type { AiConfig } from "../services/ai-service";

async function resolveAiConfig(): Promise<AiConfig> {
  const db = getDb();
  const settings = await db.query.userSettings.findFirst({
    orderBy: [userSettings.id],
  });

  if (settings?.anthropicApiKey) {
    return { provider: "anthropic", apiKey: settings.anthropicApiKey, model: "claude-sonnet-5" };
  }
  if (settings?.openaiApiKey) {
    return { provider: "openai", apiKey: settings.openaiApiKey, model: "gpt-4o" };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: "anthropic", apiKey: process.env.ANTHROPIC_API_KEY, model: "claude-sonnet-5" };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: "openai", apiKey: process.env.OPENAI_API_KEY, model: "gpt-4o" };
  }
  return { provider: null };
}

export const aiRouter = createRouter({
  analyzeJob: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Fetch job and resume
      const job = await db.query.jobs.findFirst({
        where: eq(jobs.id, input.jobId),
      });

      const resume = await db.query.resumes.findFirst({
        where: eq(resumes.id, input.resumeId),
      });

      if (!job || !resume) {
        throw new Error("Job or resume not found");
      }

      // Perform AI analysis
      const aiConfig = await resolveAiConfig();
      const analysis = await analyzeJobAgainstResume(
        job.description,
        resume.content,
        aiConfig
      );

      // Save analysis to database
      const result = await db.insert(resumeAnalyses).values({
        jobId: input.jobId,
        resumeId: input.resumeId,
        overallMatch: analysis.overallMatch,
        skillsMatch: analysis.skillsMatch,
        experienceMatch: analysis.experienceMatch,
        educationMatch: analysis.educationMatch,
        missingSkills: analysis.missingSkills.join(", "),
        matchingSkills: analysis.matchingSkills.join(", "),
        recommendations: analysis.recommendations.join("\n"),
        atsKeywords: analysis.atsKeywords.join(", "),
        gapAnalysis: analysis.gapAnalysis,
        strengths: analysis.strengths.join("\n"),
        weaknesses: analysis.weaknesses.join("\n"),
        isAnalyzed: true,
      });

      // Update job match score
      await db.update(jobs)
        .set({ matchScore: analysis.overallMatch })
        .where(eq(jobs.id, input.jobId));

      return {
        analysisId: Number(result[0].insertId),
        ...analysis,
      };
    }),

  tailorResume: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const job = await db.query.jobs.findFirst({
        where: eq(jobs.id, input.jobId),
      });

      const resume = await db.query.resumes.findFirst({
        where: eq(resumes.id, input.resumeId),
      });

      if (!job || !resume) {
        throw new Error("Job or resume not found");
      }

      const aiConfig = await resolveAiConfig();

      // Get existing analysis or create new one
      let analysis = await db.query.resumeAnalyses.findFirst({
        where: eq(resumeAnalyses.jobId, input.jobId),
      });

      if (!analysis) {
        const aiAnalysis = await analyzeJobAgainstResume(job.description, resume.content, aiConfig);
        const result = await db.insert(resumeAnalyses).values({
          jobId: input.jobId,
          resumeId: input.resumeId,
          overallMatch: aiAnalysis.overallMatch,
          skillsMatch: aiAnalysis.skillsMatch,
          experienceMatch: aiAnalysis.experienceMatch,
          educationMatch: aiAnalysis.educationMatch,
          missingSkills: aiAnalysis.missingSkills.join(", "),
          matchingSkills: aiAnalysis.matchingSkills.join(", "),
          recommendations: aiAnalysis.recommendations.join("\n"),
          atsKeywords: aiAnalysis.atsKeywords.join(", "),
          gapAnalysis: aiAnalysis.gapAnalysis,
          strengths: aiAnalysis.strengths.join("\n"),
          weaknesses: aiAnalysis.weaknesses.join("\n"),
          isAnalyzed: true,
        });

        analysis = await db.query.resumeAnalyses.findFirst({
          where: eq(resumeAnalyses.id, Number(result[0].insertId)),
        });
      }

      const analysisResult = {
        overallMatch: analysis!.overallMatch ?? 0,
        skillsMatch: analysis!.skillsMatch ?? 0,
        experienceMatch: analysis!.experienceMatch ?? 0,
        educationMatch: analysis!.educationMatch ?? 0,
        missingSkills: analysis!.missingSkills?.split(", ").filter(Boolean) ?? [],
        matchingSkills: analysis!.matchingSkills?.split(", ").filter(Boolean) ?? [],
        recommendations: analysis!.recommendations?.split("\n").filter(Boolean) ?? [],
        atsKeywords: analysis!.atsKeywords?.split(", ").filter(Boolean) ?? [],
        gapAnalysis: analysis!.gapAnalysis ?? "",
        strengths: analysis!.strengths?.split("\n").filter(Boolean) ?? [],
        weaknesses: analysis!.weaknesses?.split("\n").filter(Boolean) ?? [],
      };

      const tailored = await tailorResume(resume.content, job.description, analysisResult, aiConfig);

      return tailored;
    }),

  generateCoverLetter: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number(),
        tone: z.enum(["professional", "enthusiastic", "formal", "casual"]).default("professional"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const job = await db.query.jobs.findFirst({
        where: eq(jobs.id, input.jobId),
      });

      const resume = await db.query.resumes.findFirst({
        where: eq(resumes.id, input.resumeId),
      });

      if (!job || !resume) {
        throw new Error("Job or resume not found");
      }

      const aiConfig = await resolveAiConfig();
      const coverLetter = await generateCoverLetter(
        job.title,
        job.companyName,
        job.description,
        resume.content,
        input.tone,
        aiConfig
      );

      // Save cover letter
      await db.insert(coverLetters).values({
        jobId: input.jobId,
        resumeId: input.resumeId,
        content: coverLetter.content,
        tone: input.tone,
        isGenerated: true,
      });

      return coverLetter;
    }),

  generateInterviewPrep: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        applicationId: z.number().optional(),
        resumeId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const job = await db.query.jobs.findFirst({
        where: eq(jobs.id, input.jobId),
      });

      const resume = await db.query.resumes.findFirst({
        where: eq(resumes.id, input.resumeId),
      });

      if (!job || !resume) {
        throw new Error("Job or resume not found");
      }

      const aiConfig = await resolveAiConfig();
      const prep = await generateInterviewPrep(
        job.title,
        job.companyName,
        job.description,
        resume.content,
        aiConfig
      );

      // Save interview prep
      await db.insert(interviewPreps).values({
        jobId: input.jobId,
        applicationId: input.applicationId,
        companyResearch: prep.companyResearch,
        starAnswers: prep.starAnswers,
        technicalQuestions: prep.technicalQuestions,
        hrQuestions: prep.hrQuestions,
        questionsToAsk: prep.questionsToAsk,
        salaryNegotiation: prep.salaryNegotiation,
        interviewerTips: prep.interviewerTips,
      });

      return prep;
    }),

  analyzeJobDescription: publicQuery
    .input(
      z.object({
        description: z.string().min(10),
      })
    )
    .mutation(async ({ input }) => {
      const aiConfig = await resolveAiConfig();
      const analysis = await analyzeJobDescription(input.description, aiConfig);
      return analysis;
    }),
});
