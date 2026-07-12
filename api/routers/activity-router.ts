import { z } from "zod";
import { eq, desc, count } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { activities } from "@db/schema";

const listInput = z.object({
  type: z.string().optional(),
  limit: z.number().default(50),
  page: z.number().default(1),
});

export const activityRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 50;
      const offset = ((input.page ?? 1) - 1) * limit;

      const where = input.type ? eq(activities.type, input.type as typeof activities.type.enumValues[number]) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.activities.findMany({
          where,
          orderBy: [desc(activities.createdAt)],
          limit,
          offset,
        }),
        db.select({ count: count() }).from(activities).where(where),
      ]);

      return {
        items,
        total: totalResult[0]?.count ?? 0,
        page: input.page ?? 1,
        limit,
      };
    }),

  create: publicQuery
    .input(
      z.object({
        type: z.enum([
          "job_found",
          "job_saved",
          "resume_tailored",
          "cover_letter_generated",
          "application_submitted",
          "interview_scheduled",
          "offer_received",
          "status_changed",
          "analysis_completed",
          "interview_prep_generated",
        ]),
        title: z.string().min(1),
        description: z.string().optional(),
        entityId: z.number().optional(),
        entityType: z.string().optional(),
        metadata: z.any().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(activities).values(input);
      return { id: Number(result[0].insertId) };
    }),
});
