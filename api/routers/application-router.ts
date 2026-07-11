import { z } from "zod";
import { eq, desc, count, and } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { applications } from "@db/schema";

const listInput = z.object({
  status: z.string().optional(),
  jobId: z.number().optional(),
  page: z.number().default(1),
  limit: z.number().default(50),
});

export const applicationRouter = createRouter({
  list: publicQuery
    .input(listInput)
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input.limit ?? 50;
      const offset = ((input.page ?? 1) - 1) * limit;

      const conditions = [];
      if (input.status) {
        conditions.push(eq(applications.status, input.status as typeof applications.status.enumValues[number]));
      }
      if (input.jobId) {
        conditions.push(eq(applications.jobId, input.jobId));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [items, totalResult] = await Promise.all([
        db.query.applications.findMany({
          where,
          orderBy: [desc(applications.createdAt)],
          limit,
          offset,
          with: {
            job: true,
            resume: true,
            coverLetter: true,
          },
        }),
        db.select({ count: count() }).from(applications).where(where),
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
      const app = await db.query.applications.findFirst({
        where: eq(applications.id, input.id),
        with: {
          job: true,
          resume: true,
          coverLetter: true,
          interviewPreps: true,
        },
      });
      return app ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number().optional(),
        coverLetterId: z.number().optional(),
        status: z.enum([
          "found",
          "resume_generated",
          "applied",
          "phone_screen",
          "interview_1",
          "interview_2",
          "interview_3",
          "assessment",
          "offer",
          "negotiating",
          "accepted",
          "rejected",
          "withdrawn",
          "archived",
        ]).default("found"),
        notes: z.string().optional(),
        contactName: z.string().optional(),
        contactEmail: z.string().optional(),
        contactPhone: z.string().optional(),
        followUpDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const data: any = { ...input };
      if (input.followUpDate) {
        data.followUpDate = new Date(input.followUpDate);
      }
      if (input.status === "applied") {
        data.appliedAt = new Date();
      }
      const result = await db.insert(applications).values(data);
      return { id: Number(result[0].insertId) };
    }),

  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum([
          "found",
          "resume_generated",
          "applied",
          "phone_screen",
          "interview_1",
          "interview_2",
          "interview_3",
          "assessment",
          "offer",
          "negotiating",
          "accepted",
          "rejected",
          "withdrawn",
          "archived",
        ]),
        notes: z.string().optional(),
        contactName: z.string().optional(),
        contactEmail: z.string().optional(),
        contactPhone: z.string().optional(),
        followUpDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      const updateData: any = { ...data };
      if (data.followUpDate) {
        updateData.followUpDate = new Date(data.followUpDate);
      }
      if (data.status === "applied" && !updateData.appliedAt) {
        updateData.appliedAt = new Date();
      }
      await db.update(applications).set(updateData).where(eq(applications.id, id));
      return { success: true };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        notes: z.string().optional(),
        contactName: z.string().optional(),
        contactEmail: z.string().optional(),
        contactPhone: z.string().optional(),
        followUpDate: z.string().optional(),
        responseDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      const updateData: any = { ...data };
      if (data.followUpDate) updateData.followUpDate = new Date(data.followUpDate);
      if (data.responseDate) updateData.responseDate = new Date(data.responseDate);
      await db.update(applications).set(updateData).where(eq(applications.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(applications).where(eq(applications.id, input.id));
      return { success: true };
    }),

  pipelineStats: publicQuery.query(async () => {
    const db = getDb();
    const statusCounts = await db.select({
      status: applications.status,
      count: count(),
    }).from(applications).groupBy(applications.status);

    const total = statusCounts.reduce((sum, s) => sum + s.count, 0);

    return {
      total,
      byStatus: statusCounts,
    };
  }),
});
