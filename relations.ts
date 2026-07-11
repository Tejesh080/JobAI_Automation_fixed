import { relations } from "drizzle-orm";
import {
  users,
  companies,
  jobs,
  resumes,
  coverLetters,
  applications,
  resumeAnalyses,
  interviewPreps,
  activities,
  userSettings,
} from "./schema";

export const usersRelations = relations(users, ({ many, one }) => ({
  jobs: many(jobs),
  resumes: many(resumes),
  applications: many(applications),
  activities: many(activities),
  settings: one(userSettings, {
    fields: [users.id],
    references: [userSettings.userId],
  }),
}));

export const companiesRelations = relations(companies, ({ many }) => ({
  jobs: many(jobs),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  tailoredResumes: many(resumes),
  coverLetters: many(coverLetters),
  applications: many(applications),
  analyses: many(resumeAnalyses),
  interviewPreps: many(interviewPreps),
}));

export const resumesRelations = relations(resumes, ({ one, many }) => ({
  targetJob: one(jobs, {
    fields: [resumes.targetJobId],
    references: [jobs.id],
  }),
  coverLetters: many(coverLetters),
  analyses: many(resumeAnalyses),
}));

export const coverLettersRelations = relations(coverLetters, ({ one }) => ({
  job: one(jobs, {
    fields: [coverLetters.jobId],
    references: [jobs.id],
  }),
  resume: one(resumes, {
    fields: [coverLetters.resumeId],
    references: [resumes.id],
  }),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  job: one(jobs, {
    fields: [applications.jobId],
    references: [jobs.id],
  }),
  resume: one(resumes, {
    fields: [applications.resumeId],
    references: [resumes.id],
  }),
  coverLetter: one(coverLetters, {
    fields: [applications.coverLetterId],
    references: [coverLetters.id],
  }),
  interviewPreps: many(interviewPreps),
}));

export const resumeAnalysesRelations = relations(resumeAnalyses, ({ one }) => ({
  job: one(jobs, {
    fields: [resumeAnalyses.jobId],
    references: [jobs.id],
  }),
  resume: one(resumes, {
    fields: [resumeAnalyses.resumeId],
    references: [resumes.id],
  }),
}));

export const interviewPrepsRelations = relations(interviewPreps, ({ one }) => ({
  job: one(jobs, {
    fields: [interviewPreps.jobId],
    references: [jobs.id],
  }),
  application: one(applications, {
    fields: [interviewPreps.applicationId],
    references: [applications.id],
  }),
}));
