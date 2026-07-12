import { z } from "zod";
import { eq, desc, count } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { coverLetters } from "@db/schema";

const listInput = z.object({
  jobId: z.number().optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const coverLetterRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 20;
      const offset = ((input.page ?? 1) - 1) * limit;

      const where = input.jobId ? eq(coverLetters.jobId, input.jobId) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.coverLetters.findMany({
          where,
          orderBy: [desc(coverLetters.createdAt)],
          limit,
          offset,
          with: {
            job: true,
            resume: true,
          },
        }),
        db.select({ count: count() }).from(coverLetters).where(where),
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
      const letter = await db.query.coverLetters.findFirst({
        where: eq(coverLetters.id, input.id),
        with: {
          job: true,
          resume: true,
        },
      });
      return letter ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number().optional(),
        content: z.string().min(1),
        tone: z.enum(["professional", "enthusiastic", "formal", "casual"]).default("professional"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(coverLetters).values({
        ...input,
        isGenerated: true,
      });
      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        content: z.string().optional(),
        tone: z.enum(["professional", "enthusiastic", "formal", "casual"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(coverLetters).set(data).where(eq(coverLetters.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(coverLetters).where(eq(coverLetters.id, input.id));
      return { success: true };
    }),
});
