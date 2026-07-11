import { z } from "zod";
import { eq, like, desc, count, and } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { companies } from "@db/schema";

const listInput = z.object({
  search: z.string().optional(),
  industry: z.string().optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
});

export const companyRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 20;
      const offset = ((input.page ?? 1) - 1) * limit;

      const conditions = [];
      if (input.search) {
        conditions.push(like(companies.name, `%${input.search}%`));
      }
      if (input.industry) {
        conditions.push(eq(companies.industry, input.industry));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.companies.findMany({
          where: whereClause,
          orderBy: [desc(companies.createdAt)],
          limit,
          offset,
          with: {
            jobs: true,
          },
        }),
        db.select({ count: count() }).from(companies).where(whereClause),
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
      const company = await db.query.companies.findFirst({
        where: eq(companies.id, input.id),
        with: {
          jobs: true,
        },
      });
      return company ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1),
        industry: z.string().optional(),
        website: z.string().optional(),
        size: z.string().optional(),
        headquarters: z.string().optional(),
        description: z.string().optional(),
        logo: z.string().optional(),
        rating: z.string().optional(),
        funding: z.string().optional(),
        founded: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(companies).values(input);
      return { id: Number(result[0].insertId) };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        industry: z.string().optional(),
        website: z.string().optional(),
        size: z.string().optional(),
        headquarters: z.string().optional(),
        description: z.string().optional(),
        logo: z.string().optional(),
        rating: z.string().optional(),
        funding: z.string().optional(),
        founded: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(companies).set(data).where(eq(companies.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(companies).where(eq(companies.id, input.id));
      return { success: true };
    }),
});
