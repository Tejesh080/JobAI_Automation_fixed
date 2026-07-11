import { z } from "zod";
import { eq, desc, count, and } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { interviewPreps } from "@db/schema";

const listInput = z.object({
  jobId: z.number().optional(),
  applicationId: z.number().optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const interviewPrepRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 20;
      const offset = ((input.page ?? 1) - 1) * limit;

      const conditions = [];
      if (input.jobId) conditions.push(eq(interviewPreps.jobId, input.jobId));
      if (input.applicationId) conditions.push(eq(interviewPreps.applicationId, input.applicationId));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.interviewPreps.findMany({
          where,
          orderBy: [desc(interviewPreps.createdAt)],
          limit,
          offset,
          with: {
            job: true,
            application: true,
          },
        }),
        db.select({ count: count() }).from(interviewPreps).where(where),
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
      const prep = await db.query.interviewPreps.findFirst({
        where: eq(interviewPreps.id, input.id),
        with: {
          job: true,
          application: true,
        },
      });
      return prep ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        applicationId: z.number().optional(),
        companyResearch: z.string().optional(),
        starAnswers: z.array(z.object({
          question: z.string(),
          answer: z.string(),
          situation: z.string().optional(),
          task: z.string().optional(),
          action: z.string().optional(),
          result: z.string().optional(),
        })).optional(),
        technicalQuestions: z.array(z.object({
          question: z.string(),
          answer: z.string(),
          difficulty: z.enum(["easy", "medium", "hard"]).optional(),
        })).optional(),
        hrQuestions: z.array(z.object({
          question: z.string(),
          suggestedAnswer: z.string(),
        })).optional(),
        questionsToAsk: z.array(z.string()).optional(),
        salaryNegotiation: z.string().optional(),
        interviewerTips: z.string().optional(),
        prepNotes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(interviewPreps).values({
        ...input,
        starAnswers: input.starAnswers ?? [],
        technicalQuestions: input.technicalQuestions ?? [],
        hrQuestions: input.hrQuestions ?? [],
        questionsToAsk: input.questionsToAsk ?? [],
      });
      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        companyResearch: z.string().optional(),
        starAnswers: z.array(z.any()).optional(),
        technicalQuestions: z.array(z.any()).optional(),
        hrQuestions: z.array(z.any()).optional(),
        questionsToAsk: z.array(z.string()).optional(),
        salaryNegotiation: z.string().optional(),
        interviewerTips: z.string().optional(),
        prepNotes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(interviewPreps).set(data).where(eq(interviewPreps.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(interviewPreps).where(eq(interviewPreps.id, input.id));
      return { success: true };
    }),
});
