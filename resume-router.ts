import { z } from "zod";
import { eq, desc, count } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { resumes } from "@db/schema";

const listInput = z.object({
  type: z.enum(["master", "tailored"]).optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const resumeRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 20;
      const offset = ((input.page ?? 1) - 1) * limit;

      const where = input.type ? eq(resumes.type, input.type) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.resumes.findMany({
          where,
          orderBy: [desc(resumes.createdAt)],
          limit,
          offset,
          with: {
            targetJob: true,
          },
        }),
        db.select({ count: count() }).from(resumes).where(where),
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
      const resume = await db.query.resumes.findFirst({
        where: eq(resumes.id, input.id),
        with: {
          targetJob: true,
          analyses: true,
        },
      });
      return resume ?? null;
    }),

  getMaster: publicQuery.query(async () => {
    const db = getDb();
    const resume = await db.query.resumes.findFirst({
      where: eq(resumes.type, "master"),
      orderBy: [desc(resumes.createdAt)],
    });
    return resume ?? null;
  }),

  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1),
        type: z.enum(["master", "tailored"]).default("master"),
        content: z.string().min(1),
        fileUrl: z.string().optional(),
        fileType: z.string().optional(),
        targetJobId: z.number().optional(),
        targetCompany: z.string().optional(),
        targetRole: z.string().optional(),
        skills: z.string().optional(),
        experience: z.string().optional(),
        education: z.string().optional(),
        certifications: z.string().optional(),
        atsOptimized: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(resumes).values(input);
      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        content: z.string().optional(),
        fileUrl: z.string().optional(),
        skills: z.string().optional(),
        experience: z.string().optional(),
        education: z.string().optional(),
        certifications: z.string().optional(),
        atsOptimized: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(resumes).set(data).where(eq(resumes.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(resumes).where(eq(resumes.id, input.id));
      return { success: true };
    }),
});
