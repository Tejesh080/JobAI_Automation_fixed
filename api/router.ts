import { authRouter } from "./auth-router";
import { jobRouter } from "./routers/job-router";
import { companyRouter } from "./routers/company-router";
import { resumeRouter } from "./routers/resume-router";
import { coverLetterRouter } from "./routers/cover-letter-router";
import { applicationRouter } from "./routers/application-router";
import { analysisRouter } from "./routers/analysis-router";
import { interviewPrepRouter } from "./routers/interview-prep-router";
import { dashboardRouter } from "./routers/dashboard-router";
import { settingsRouter } from "./routers/settings-router";
import { activityRouter } from "./routers/activity-router";
import { aiRouter } from "./routers/ai-router";
import { discoveryRouter } from "./routers/discovery-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  job: jobRouter,
  company: companyRouter,
  resume: resumeRouter,
  coverLetter: coverLetterRouter,
  application: applicationRouter,
  analysis: analysisRouter,
  interviewPrep: interviewPrepRouter,
  dashboard: dashboardRouter,
  settings: settingsRouter,
  activity: activityRouter,
  ai: aiRouter,
  discovery: discoveryRouter,
});

export type AppRouter = typeof appRouter;
