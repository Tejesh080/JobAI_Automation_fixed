import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  int,
  decimal,
  json,
  boolean,
} from "drizzle-orm/mysql-core";

// ============== USERS (existing auth table) ==============
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ============== COMPANIES ==============
export const companies = mysqlTable("companies", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  industry: varchar("industry", { length: 255 }),
  website: varchar("website", { length: 500 }),
  size: varchar("size", { length: 100 }),
  headquarters: varchar("headquarters", { length: 255 }),
  description: text("description"),
  logo: text("logo"),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  funding: varchar("funding", { length: 255 }),
  founded: varchar("founded", { length: 50 }),
  glassdoorUrl: text("glassdoor_url"),
  linkedinUrl: text("linkedin_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Company = typeof companies.$inferSelect;
export type InsertCompany = typeof companies.$inferInsert;

// ============== JOBS ==============
export const jobs = mysqlTable("jobs", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  companyId: bigint("company_id", { mode: "number", unsigned: true }),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  location: varchar("location", { length: 255 }),
  workplaceType: mysqlEnum("workplace_type", ["remote", "hybrid", "onsite"]),
  jobType: mysqlEnum("job_type", ["full_time", "part_time", "contract", "internship", "freelance"]),
  salaryMin: int("salary_min"),
  salaryMax: int("salary_max"),
  salaryCurrency: varchar("salary_currency", { length: 10 }).default("AUD"),
  salaryPeriod: mysqlEnum("salary_period", ["hourly", "daily", "weekly", "monthly", "yearly"]).default("yearly"),
  description: text("description").notNull(),
  requirements: text("requirements"),
  responsibilities: text("responsibilities"),
  benefits: text("benefits"),
  skills: text("skills"),
  experienceLevel: mysqlEnum("experience_level", ["entry", "mid", "senior", "lead", "executive"]),
  educationRequired: varchar("education_required", { length: 255 }),
  url: text("url").notNull(),
  source: varchar("source", { length: 100 }).notNull(), // linkedin, indeed, seek, etc.
  sourceId: varchar("source_id", { length: 255 }), // original ID from source
  postedAt: timestamp("posted_at"),
  expiresAt: timestamp("expires_at"),
  atsScore: int("ats_score"), // 0-100
  matchScore: int("match_score"), // AI-calculated match score 0-100
  interviewProbability: int("interview_probability"), // 0-100
  status: mysqlEnum("status", ["new", "saved", "applied", "interview", "offer", "rejected", "archived"]).default("new").notNull(),
  isDuplicate: boolean("is_duplicate").default(false),
  aiAnalysis: json("ai_analysis"), // structured AI analysis results
  keywords: text("keywords"), // extracted ATS keywords
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

// ============== RESUMES ==============
export const resumes = mysqlTable("resumes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["master", "tailored"]).default("master").notNull(),
  content: text("content").notNull(), // resume text content
  fileUrl: text("file_url"), // PDF/DOCX file URL
  fileType: varchar("file_type", { length: 50 }),
  targetJobId: bigint("target_job_id", { mode: "number", unsigned: true }), // if tailored, which job
  targetCompany: varchar("target_company", { length: 255 }),
  targetRole: varchar("target_role", { length: 255 }),
  skills: text("skills"), // comma-separated skills
  experience: text("experience"),
  education: text("education"),
  certifications: text("certifications"),
  atsOptimized: boolean("ats_optimized").default(false),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Resume = typeof resumes.$inferSelect;
export type InsertResume = typeof resumes.$inferInsert;

// ============== COVER LETTERS ==============
export const coverLetters = mysqlTable("cover_letters", {
  id: serial("id").primaryKey(),
  jobId: bigint("job_id", { mode: "number", unsigned: true }).notNull(),
  resumeId: bigint("resume_id", { mode: "number", unsigned: true }),
  content: text("content").notNull(),
  fileUrl: text("file_url"),
  tone: mysqlEnum("tone", ["professional", "enthusiastic", "formal", "casual"]).default("professional"),
  isGenerated: boolean("is_generated").default(true),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type CoverLetter = typeof coverLetters.$inferSelect;
export type InsertCoverLetter = typeof coverLetters.$inferInsert;

// ============== APPLICATIONS ==============
export const applications = mysqlTable("applications", {
  id: serial("id").primaryKey(),
  jobId: bigint("job_id", { mode: "number", unsigned: true }).notNull(),
  resumeId: bigint("resume_id", { mode: "number", unsigned: true }),
  coverLetterId: bigint("cover_letter_id", { mode: "number", unsigned: true }),
  status: mysqlEnum("status", [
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
  ]).default("found").notNull(),
  appliedAt: timestamp("applied_at"),
  notes: text("notes"),
  contactName: varchar("contact_name", { length: 255 }),
  contactEmail: varchar("contact_email", { length: 320 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  followUpDate: timestamp("follow_up_date"),
  responseDate: timestamp("response_date"),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Application = typeof applications.$inferSelect;
export type InsertApplication = typeof applications.$inferInsert;

// ============== RESUME ANALYSES ==============
export const resumeAnalyses = mysqlTable("resume_analyses", {
  id: serial("id").primaryKey(),
  jobId: bigint("job_id", { mode: "number", unsigned: true }).notNull(),
  resumeId: bigint("resume_id", { mode: "number", unsigned: true }).notNull(),
  overallMatch: int("overall_match"), // 0-100
  skillsMatch: int("skills_match"), // 0-100
  experienceMatch: int("experience_match"), // 0-100
  educationMatch: int("education_match"), // 0-100
  missingSkills: text("missing_skills"),
  matchingSkills: text("matching_skills"),
  recommendations: text("recommendations"),
  atsKeywords: text("ats_keywords"),
  gapAnalysis: text("gap_analysis"),
  strengths: text("strengths"),
  weaknesses: text("weaknesses"),
  isAnalyzed: boolean("is_analyzed").default(false),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type ResumeAnalysis = typeof resumeAnalyses.$inferSelect;
export type InsertResumeAnalysis = typeof resumeAnalyses.$inferInsert;

// ============== INTERVIEW PREPS ==============
export const interviewPreps = mysqlTable("interview_preps", {
  id: serial("id").primaryKey(),
  jobId: bigint("job_id", { mode: "number", unsigned: true }).notNull(),
  applicationId: bigint("application_id", { mode: "number", unsigned: true }),
  companyResearch: text("company_research"),
  starAnswers: json("star_answers"), // array of {question, answer, situation, task, action, result}
  technicalQuestions: json("technical_questions"), // array of {question, answer, difficulty}
  hrQuestions: json("hr_questions"), // array of {question, suggestedAnswer}
  questionsToAsk: json("questions_to_ask"), // array of strings
  salaryNegotiation: text("salary_negotiation"),
  interviewerTips: text("interviewer_tips"),
  prepNotes: text("prep_notes"),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type InterviewPrep = typeof interviewPreps.$inferSelect;
export type InsertInterviewPrep = typeof interviewPreps.$inferInsert;

// ============== ACTIVITIES ==============
export const activities = mysqlTable("activities", {
  id: serial("id").primaryKey(),
  type: mysqlEnum("type", [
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
  ]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  entityId: bigint("entity_id", { mode: "number", unsigned: true }), // ID of related entity (job, application, etc.)
  entityType: varchar("entity_type", { length: 50 }), // job, application, resume, etc.
  metadata: json("metadata"),
  userId: bigint("user_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = typeof activities.$inferInsert;

// ============== USER SETTINGS ==============
export const userSettings = mysqlTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true }).notNull().unique(),
  openaiApiKey: varchar("openai_api_key", { length: 255 }),
  anthropicApiKey: varchar("anthropic_api_key", { length: 255 }),
  preferredAiModel: mysqlEnum("preferred_ai_model", ["gpt4", "gpt35", "claude", "claude_instant"]).default("gpt4"),
  targetRoles: text("target_roles"), // comma-separated
  targetLocations: text("target_locations"), // comma-separated
  minSalary: int("min_salary"),
  salaryCurrency: varchar("salary_currency", { length: 10 }).default("AUD"),
  jobSources: text("job_sources"), // comma-separated: linkedin, indeed, seek
  experienceLevel: mysqlEnum("experience_level", ["entry", "mid", "senior", "lead", "executive"]),
  autoAnalyze: boolean("auto_analyze").default(true),
  autoTailor: boolean("auto_tailor").default(false),
  dailyDigest: boolean("daily_digest").default(true),
  digestTime: varchar("digest_time", { length: 10 }).default("08:00"),
  theme: mysqlEnum("theme", ["light", "dark", "system"]).default("system"),
  timezone: varchar("timezone", { length: 100 }).default("Australia/Sydney"),
  // ── Job discovery (Adzuna) ──────────────────────────────────
  adzunaAppId: varchar("adzuna_app_id", { length: 255 }),
  adzunaAppKey: varchar("adzuna_app_key", { length: 255 }),
  adzunaCountry: varchar("adzuna_country", { length: 10 }).default("au"),
  excludeKeywords: text("exclude_keywords"), // comma-separated, filters out unwanted postings
  maxJobAgeDays: int("max_job_age_days").default(7),
  matchThreshold: int("match_threshold").default(60), // auto-tailor/notify at or above this score
  autoAnalyzeResumeId: bigint("auto_analyze_resume_id", { mode: "number", unsigned: true }), // which resume to score new jobs against; falls back to most recent master resume if unset
  discoveryEnabled: boolean("discovery_enabled").default(false),
  lastDiscoveryRunAt: timestamp("last_discovery_run_at"),
  lastDigestSentAt: timestamp("last_digest_sent_at"),
  // ── Notifications (Telegram) ────────────────────────────────
  telegramBotToken: varchar("telegram_bot_token", { length: 255 }),
  telegramChatId: varchar("telegram_chat_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type UserSetting = typeof userSettings.$inferSelect;
export type InsertUserSetting = typeof userSettings.$inferInsert;
