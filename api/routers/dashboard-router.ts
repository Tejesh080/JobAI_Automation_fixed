import { sql, count, desc } from "drizzle-orm";
import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { jobs, applications, resumes, coverLetters, activities } from "@db/schema";

export const dashboardRouter = createRouter({
  stats: publicQuery.query(async () => {
    const db = getDb();

    const [
      totalJobs,
      totalApplications,
      totalResumes,
      totalCoverLetters,
      jobsByStatus,
      appsByStatus,
      jobsBySource,
      recentJobs,
      recentActivities,
      topMatches,
      salaryStats,
    ] = await Promise.all([
      // Total jobs
      db.select({ count: count() }).from(jobs),

      // Total applications
      db.select({ count: count() }).from(applications),

      // Total resumes
      db.select({ count: count() }).from(resumes),

      // Total cover letters
      db.select({ count: count() }).from(coverLetters),

      // Jobs by status
      db.select({
        status: jobs.status,
        count: count(),
      }).from(jobs).groupBy(jobs.status),

      // Applications by status
      db.select({
        status: applications.status,
        count: count(),
      }).from(applications).groupBy(applications.status),

      // Jobs by source
      db.select({
        source: jobs.source,
        count: count(),
      }).from(jobs).groupBy(jobs.source),

      // Recent jobs (last 7 days)
      db.query.jobs.findMany({
        orderBy: [desc(jobs.createdAt)],
        limit: 10,
      }),

      // Recent activities
      db.query.activities.findMany({
        orderBy: [desc(activities.createdAt)],
        limit: 15,
      }),

      // Top matching jobs
      db.query.jobs.findMany({
        orderBy: [desc(jobs.matchScore)],
        limit: 5,
      }),

      // Salary statistics
      db.select({
        avgMin: sql<number>`COALESCE(AVG(${jobs.salaryMin}), 0)`,
        avgMax: sql<number>`COALESCE(AVG(${jobs.salaryMax}), 0)`,
        maxSalary: sql<number>`COALESCE(MAX(${jobs.salaryMax}), 0)`,
        count: count(),
      }).from(jobs),
    ]);

    return {
      totals: {
        jobs: totalJobs[0]?.count ?? 0,
        applications: totalApplications[0]?.count ?? 0,
        resumes: totalResumes[0]?.count ?? 0,
        coverLetters: totalCoverLetters[0]?.count ?? 0,
      },
      jobsByStatus,
      applicationsByStatus: appsByStatus,
      jobsBySource,
      recentJobs,
      recentActivities,
      topMatches,
      salaryStats: {
        averageMin: Math.round(salaryStats[0]?.avgMin ?? 0),
        averageMax: Math.round(salaryStats[0]?.avgMax ?? 0),
        highest: salaryStats[0]?.maxSalary ?? 0,
        count: salaryStats[0]?.count ?? 0,
      },
    };
  }),

  dailyDigest: publicQuery.query(async () => {
    const db = getDb();

    const [
      newJobs,
      newApplications,
      pendingInterviews,
      topMatches,
    ] = await Promise.all([
      db.query.jobs.findMany({
        orderBy: [desc(jobs.createdAt)],
        limit: 20,
      }),
      db.query.applications.findMany({
        orderBy: [desc(applications.createdAt)],
        limit: 10,
        with: {
          job: true,
        },
      }),
      db.query.applications.findMany({
        where: sql`${applications.status} IN ('interview_1', 'interview_2', 'interview_3', 'phone_screen', 'assessment')`,
        orderBy: [desc(applications.createdAt)],
        limit: 10,
        with: {
          job: true,
        },
      }),
      db.query.jobs.findMany({
        orderBy: [desc(jobs.matchScore)],
        limit: 5,
      }),
    ]);

    return {
      newJobsCount: newJobs.length,
      newJobs,
      recentApplications: newApplications,
      pendingInterviews,
      topMatches,
      generatedAt: new Date(),
    };
  }),

  activityLog: publicQuery
    .input(
      z.object({
        limit: z.number().default(50),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input?.limit ?? 50;

      const logs = await db.query.activities.findMany({
        orderBy: [desc(activities.createdAt)],
        limit,
      });

      return logs;
    }),
});
