import { describe, it, expect } from "vitest";
import {
  analyzeJobAgainstResume,
  tailorResume,
  generateCoverLetter,
  generateInterviewPrep,
  analyzeJobDescription,
} from "./ai-service";

const jobDescription = `
  We are hiring a Business Analyst with 3+ years of experience in SQL, Power BI,
  and stakeholder management. Bachelor's degree required. $80,000 - $100,000/year.
`;

const resumeContent = `
  Business Analyst with 4 years experience using SQL, Power BI, and Excel.
  Led stakeholder workshops and requirements gathering. Bachelor of Commerce.
`;

// No AI provider configured in any of these tests -> exercises the offline
// heuristic fallback path, which must always work with zero configuration.

describe("ai-service (heuristic fallback, no API key configured)", () => {
  it("analyzeJobAgainstResume returns well-formed scores in range", async () => {
    const result = await analyzeJobAgainstResume(jobDescription, resumeContent);
    expect(result.overallMatch).toBeGreaterThanOrEqual(0);
    expect(result.overallMatch).toBeLessThanOrEqual(100);
    expect(Array.isArray(result.matchingSkills)).toBe(true);
    expect(Array.isArray(result.missingSkills)).toBe(true);
  });

  it("tailorResume returns non-empty tailored content", async () => {
    const analysis = await analyzeJobAgainstResume(jobDescription, resumeContent);
    const tailored = await tailorResume(resumeContent, jobDescription, analysis);
    expect(typeof tailored.content).toBe("string");
    expect(tailored.content.length).toBeGreaterThan(0);
  });

  it("generateCoverLetter returns non-empty content", async () => {
    const result = await generateCoverLetter(
      "Business Analyst",
      "Beyond Bank",
      jobDescription,
      resumeContent,
      "professional"
    );
    expect(typeof result.content).toBe("string");
    expect(result.content.length).toBeGreaterThan(0);
  });

  it("generateInterviewPrep returns STAR answers and questions", async () => {
    const result = await generateInterviewPrep(
      "Business Analyst",
      "Beyond Bank",
      jobDescription,
      resumeContent
    );
    expect(Array.isArray(result.starAnswers)).toBe(true);
    expect(Array.isArray(result.questionsToAsk)).toBe(true);
  });

  it("analyzeJobDescription extracts skills without throwing", async () => {
    const result = await analyzeJobDescription(jobDescription);
    expect(Array.isArray(result.skills)).toBe(true);
  });
});
