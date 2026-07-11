import { z } from "zod";
import { eq, and, desc, asc, like, or, sql, count, gte, lte } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { jobs } from "@db/schema";

const listInput = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  source: z.string().optional(),
  workplaceType: z.string().optional(),
  jobType: z.string().optional(),
  experienceLevel: z.string().optional(),
  location: z.string().optional(),
  minSalary: z.number().optional(),
  maxSalary: z.number().optional(),
  sortBy: z.enum(["created_at", "match_score", "salary_max", "posted_at"]).default("created_at"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const jobRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const page = input.page ?? 1;
      const limit = input.limit ?? 20;
      const offset = (page - 1) * limit;

      const conditions = [];

      if (input.search) {
        conditions.push(
          or(
            like(jobs.title, `%${input.search}%`),
            like(jobs.companyName, `%${input.search}%`),
            like(jobs.description, `%${input.search}%`)
          )
        );
      }

      if (input.status) {
        conditions.push(eq(jobs.status, input.status as typeof jobs.status.enumValues[number]));
      }

      if (input.source) {
        conditions.push(eq(jobs.source, input.source));
      }

      if (input.workplaceType) {
        conditions.push(eq(jobs.workplaceType, input.workplaceType as typeof jobs.workplaceType.enumValues[number]));
      }

      if (input.jobType) {
        conditions.push(eq(jobs.jobType, input.jobType as typeof jobs.jobType.enumValues[number]));
      }

      if (input.experienceLevel) {
        conditions.push(eq(jobs.experienceLevel, input.experienceLevel as typeof jobs.experienceLevel.enumValues[number]));
      }

      if (input.location) {
        conditions.push(like(jobs.location, `%${input.location}%`));
      }

      if (input.minSalary) {
        conditions.push(gte(jobs.salaryMin, input.minSalary));
      }

      if (input.maxSalary) {
        conditions.push(lte(jobs.salaryMax, input.maxSalary));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const sortColumn =
        input.sortBy === "match_score" ? jobs.matchScore :
        input.sortBy === "salary_max" ? jobs.salaryMax :
        input.sortBy === "posted_at" ? jobs.postedAt :
        jobs.createdAt;

      const orderFn = input.sortOrder === "asc" ? asc : desc;

      const [items, totalResult] = await Promise.all([
        db.query.jobs.findMany({
          where: whereClause,
          orderBy: [orderFn(sortColumn)],
          limit,
          offset,
          with: {
            company: true,
          },
        }),
        db.select({ count: count() }).from(jobs).where(whereClause),
      ]);

      return {
        items,
        total: totalResult[0]?.count ?? 0,
        page,
        limit,
        totalPages: Math.ceil((totalResult[0]?.count ?? 0) / limit),
      };
    }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const job = await db.query.jobs.findFirst({
        where: eq(jobs.id, input.id),
        with: {
          company: true,
          analyses: true,
          applications: true,
          coverLetters: true,
        },
      });
      return job ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        title: z.string().min(1),
        companyName: z.string().min(1),
        companyId: z.number().optional(),
        location: z.string().optional(),
        workplaceType: z.enum(["remote", "hybrid", "onsite"]).optional(),
        jobType: z.enum(["full_time", "part_time", "contract", "internship", "freelance"]).optional(),
        salaryMin: z.number().optional(),
        salaryMax: z.number().optional(),
        salaryCurrency: z.string().default("AUD"),
        description: z.string().min(1),
        requirements: z.string().optional(),
        responsibilities: z.string().optional(),
        benefits: z.string().optional(),
        skills: z.string().optional(),
        experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]).optional(),
        educationRequired: z.string().optional(),
        url: z.string().url(),
        source: z.string().default("manual"),
        sourceId: z.string().optional(),
        postedAt: z.string().optional(),
        keywords: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(jobs).values({
        ...input,
        postedAt: input.postedAt ? new Date(input.postedAt) : new Date(),
        status: "new",
      });
      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        companyName: z.string().optional(),
        location: z.string().optional(),
        workplaceType: z.enum(["remote", "hybrid", "onsite"]).optional(),
        jobType: z.enum(["full_time", "part_time", "contract", "internship", "freelance"]).optional(),
        salaryMin: z.number().optional(),
        salaryMax: z.number().optional(),
        description: z.string().optional(),
        requirements: z.string().optional(),
        responsibilities: z.string().optional(),
        benefits: z.string().optional(),
        skills: z.string().optional(),
        experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]).optional(),
        status: z.enum(["new", "saved", "applied", "interview", "offer", "rejected", "archived"]).optional(),
        url: z.string().optional(),
        matchScore: z.number().optional(),
        atsScore: z.number().optional(),
        interviewProbability: z.number().optional(),
        aiAnalysis: z.any().optional(),
        keywords: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(jobs).set(data).where(eq(jobs.id, id));
      return { success: true };
    }),

  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["new", "saved", "applied", "interview", "offer", "rejected", "archived"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.update(jobs).set({ status: input.status }).where(eq(jobs.id, input.id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(jobs).where(eq(jobs.id, input.id));
      return { success: true };
    }),

  stats: publicQuery.query(async () => {
    const db = getDb();
    const [statusCounts, sourceCounts, totalJobs, avgMatch] = await Promise.all([
      db.select({
        status: jobs.status,
        count: count(),
      }).from(jobs).groupBy(jobs.status),
      db.select({
        source: jobs.source,
        count: count(),
      }).from(jobs).groupBy(jobs.source),
      db.select({ count: count() }).from(jobs),
      db.select({
        avg: sql<number>`COALESCE(AVG(${jobs.matchScore}), 0)`,
      }).from(jobs),
    ]);

    return {
      total: totalJobs[0]?.count ?? 0,
      byStatus: statusCounts,
      bySource: sourceCounts,
      averageMatchScore: Math.round(avgMatch[0]?.avg ?? 0),
    };
  }),

  checkDuplicate: publicQuery
    .input(z.object({ url: z.string(), sourceId: z.string().optional() }))
    .query(async ({ input }) => {
      const db = getDb();
      const existing = await db.query.jobs.findFirst({
        where: input.sourceId
          ? and(eq(jobs.sourceId, input.sourceId), eq(jobs.url, input.url))
          : eq(jobs.url, input.url),
      });
      return { isDuplicate: !!existing, existingId: existing?.id ?? null };
    }),
});
