import { z } from "zod";
import { eq, desc, count, and } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { resumeAnalyses, jobs } from "@db/schema";

const listInput = z.object({
  jobId: z.number().optional(),
  resumeId: z.number().optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const analysisRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 20;
      const offset = ((input.page ?? 1) - 1) * limit;

      const conditions = [];
      if (input.jobId) conditions.push(eq(resumeAnalyses.jobId, input.jobId));
      if (input.resumeId) conditions.push(eq(resumeAnalyses.resumeId, input.resumeId));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.resumeAnalyses.findMany({
          where,
          orderBy: [desc(resumeAnalyses.createdAt)],
          limit,
          offset,
          with: {
            job: true,
            resume: true,
          },
        }),
        db.select({ count: count() }).from(resumeAnalyses).where(where),
      ]);

      return {
        items,
        total: totalResult[0]?.count ?? 0,
        page: input.page ?? 1,
        limit,
        totalPages: Math.ceil((totalResult[0]?.count ?? 0) / limit),
      };
    }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const analysis = await db.query.resumeAnalyses.findFirst({
        where: eq(resumeAnalyses.id, input.id),
        with: {
          job: true,
          resume: true,
        },
      });
      return analysis ?? null;
    }),

  getByJobAndResume: publicQuery
    .input(z.object({ jobId: z.number(), resumeId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const analysis = await db.query.resumeAnalyses.findFirst({
        where: and(
          eq(resumeAnalyses.jobId, input.jobId),
          eq(resumeAnalyses.resumeId, input.resumeId)
        ),
      });
      return analysis ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number(),
        overallMatch: z.number().min(0).max(100).optional(),
        skillsMatch: z.number().min(0).max(100).optional(),
        experienceMatch: z.number().min(0).max(100).optional(),
        educationMatch: z.number().min(0).max(100).optional(),
        missingSkills: z.string().optional(),
        matchingSkills: z.string().optional(),
        recommendations: z.string().optional(),
        atsKeywords: z.string().optional(),
        gapAnalysis: z.string().optional(),
        strengths: z.string().optional(),
        weaknesses: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(resumeAnalyses).values({
        ...input,
        isAnalyzed: true,
      });

      // Update job's match score if overallMatch is provided
      if (input.overallMatch) {
        await db.update(jobs)
          .set({ matchScore: input.overallMatch })
          .where(eq(jobs.id, input.jobId));
      }

      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        overallMatch: z.number().min(0).max(100).optional(),
        skillsMatch: z.number().min(0).max(100).optional(),
        experienceMatch: z.number().min(0).max(100).optional(),
        educationMatch: z.number().min(0).max(100).optional(),
        missingSkills: z.string().optional(),
        matchingSkills: z.string().optional(),
        recommendations: z.string().optional(),
        atsKeywords: z.string().optional(),
        gapAnalysis: z.string().optional(),
        strengths: z.string().optional(),
        weaknesses: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(resumeAnalyses).set(data).where(eq(resumeAnalyses.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(resumeAnalyses).where(eq(resumeAnalyses.id, input.id));
      return { success: true };
    }),
});
