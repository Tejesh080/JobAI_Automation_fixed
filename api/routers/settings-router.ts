import { z } from "zod";
import { eq } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { userSettings } from "@db/schema";

export const settingsRouter = createRouter({
  get: publicQuery.query(async () => {
    const db = getDb();
    // Return first settings record (in a multi-user app, filter by userId)
    const settings = await db.query.userSettings.findFirst({
      orderBy: [userSettings.id],
    });
    return settings ?? null;
  }),

  upsert: publicQuery
    .input(
      z.object({
        openaiApiKey: z.string().optional(),
        anthropicApiKey: z.string().optional(),
        preferredAiModel: z.enum(["gpt4", "gpt35", "claude", "claude_instant"]).optional(),
        targetRoles: z.string().optional(),
        targetLocations: z.string().optional(),
        minSalary: z.number().optional(),
        salaryCurrency: z.string().optional(),
        jobSources: z.string().optional(),
        experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]).optional(),
        autoAnalyze: z.boolean().optional(),
        autoTailor: z.boolean().optional(),
        dailyDigest: z.boolean().optional(),
        digestTime: z.string().optional(),
        theme: z.enum(["light", "dark", "system"]).optional(),
        timezone: z.string().optional(),
        adzunaAppId: z.string().optional(),
        adzunaAppKey: z.string().optional(),
        adzunaCountry: z.string().optional(),
        excludeKeywords: z.string().optional(),
        maxJobAgeDays: z.number().optional(),
        matchThreshold: z.number().min(0).max(100).optional(),
        autoAnalyzeResumeId: z.number().optional(),
        discoveryEnabled: z.boolean().optional(),
        telegramBotToken: z.string().optional(),
        telegramChatId: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const existing = await db.query.userSettings.findFirst({
        orderBy: [userSettings.id],
      });

      if (existing) {
        await db.update(userSettings)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(userSettings.id, existing.id));
        return { id: existing.id, created: false };
      } else {
        const result = await db.insert(userSettings).values({ ...input, userId: 1 });
        return { id: Number(result[0].insertId), created: true };
      }
    }),
});
