/**
 * AI Service for Job Application Automation
 * Handles resume analysis, tailoring, cover letter generation, and interview prep
 */

export interface AnalysisResult {
  overallMatch: number;
  skillsMatch: number;
  experienceMatch: number;
  educationMatch: number;
  missingSkills: string[];
  matchingSkills: string[];
  recommendations: string[];
  atsKeywords: string[];
  gapAnalysis: string;
  strengths: string[];
  weaknesses: string[];
}

export interface TailoredResume {
  content: string;
  skills: string[];
  atsOptimized: boolean;
  highlights: string[];
}

export interface CoverLetterResult {
  content: string;
  highlights: string[];
  keyPoints: string[];
}

export interface InterviewPrepResult {
  companyResearch: string;
  starAnswers: Array<{
    question: string;
    answer: string;
    situation?: string;
    task?: string;
    action?: string;
    result?: string;
  }>;
  technicalQuestions: Array<{
    question: string;
    answer: string;
    difficulty: "easy" | "medium" | "hard";
  }>;
  hrQuestions: Array<{
    question: string;
    suggestedAnswer: string;
  }>;
  questionsToAsk: string[];
  salaryNegotiation: string;
  interviewerTips: string;
}

export interface JobAnalysis {
  skills: string[];
  yearsOfExperience: number;
  educationRequirements: string[];
  salaryRange: { min: number; max: number };
  atsKeywords: string[];
  responsibilities: string[];
  requiredSoftware: string[];
  seniorityLevel: string;
  industry: string;
  teamSize: string;
  workCulture: string[];
  growthOpportunities: string[];
}

// ===== AI Provider Configuration =====

/**
 * Which AI provider (if any) to use for a given request. Resolved per-request
 * by the router from the user's saved Settings (userSettings.anthropicApiKey /
 * openaiApiKey), falling back to ANTHROPIC_API_KEY / OPENAI_API_KEY env vars.
 * `provider: null` means "no key configured" -> use the offline heuristic below.
 */
export type AiConfig =
  | { provider: "anthropic"; apiKey: string; model: string }
  | { provider: "openai"; apiKey: string; model: string }
  | { provider: null };

/**
 * Calls the configured AI provider with a system + user prompt and expects
 * back a single JSON object matching shape T. Throws on any failure so callers
 * can fall back to the deterministic heuristic implementation.
 */
async function callAiForJson<T>(
  aiConfig: AiConfig,
  systemPrompt: string,
  userPrompt: string,
): Promise<T> {
  if (aiConfig.provider === "anthropic") {
    // Supports official Anthropic and Anthropic-compatible gateways such as Opus Proxy.
    // For Opus Proxy on Render, set:
    // ANTHROPIC_BASE_URL=https://opus.abhibots.com
    // ANTHROPIC_MODEL=claude-sonnet-4-6
    const anthropicBaseUrl = normalizeProviderBaseUrl(
      process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com",
    );
    const anthropicModel = process.env.ANTHROPIC_MODEL || aiConfig.model;

    const resp = await fetch(`${anthropicBaseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": aiConfig.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: anthropicModel,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Anthropic API error (${resp.status}): ${text}`);
    }

    const data = (await resp.json()) as { content?: Array<{ type: string; text?: string }> };
    const textBlock = (data.content ?? []).find((b) => b.type === "text");
    if (!textBlock?.text) {
      throw new Error("Anthropic API returned no text content");
    }
    return parseJsonFromModel<T>(textBlock.text);
  }

  if (aiConfig.provider === "openai") {
    // Supports official OpenAI and OpenAI-compatible gateways.
    // Example custom gateway: OPENAI_BASE_URL=https://your-gateway.com
    const openaiBaseUrl = normalizeProviderBaseUrl(
      process.env.OPENAI_BASE_URL || "https://api.openai.com",
    );
    const openaiModel = process.env.OPENAI_MODEL || aiConfig.model;

    const resp = await fetch(`${openaiBaseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${aiConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: openaiModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`OpenAI API error (${resp.status}): ${text}`);
    }

    const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI API returned no message content");
    }
    return parseJsonFromModel<T>(content);
  }

  throw new Error("No AI provider configured");
}

/**
 * Normalizes provider base URLs so users can safely paste either the root URL,
 * a /v1 URL, or the Anthropic messages endpoint without causing duplicated paths.
 */
function normalizeProviderBaseUrl(rawUrl: string): string {
  let url = rawUrl.trim().replace(/\/+$/, "");
  url = url.replace(/\/v1\/messages$/i, "");
  url = url.replace(/\/v1$/i, "");
  return url;
}

/** Models sometimes wrap JSON in markdown code fences; strip those before parsing. */
function parseJsonFromModel<T>(raw: string): T {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned) as T;
}

const JSON_ONLY_INSTRUCTION =
  "Return ONLY a single valid JSON object matching the schema described below. " +
  "Do not include any markdown formatting, code fences, or commentary before or after the JSON.";

/**
 * Analyzes a resume against a job description. Uses the configured AI provider
 * when available (aiConfig.provider set); otherwise falls back to a fast,
 * fully offline keyword-matching heuristic so the feature still works with
 * zero configuration.
 */
export async function analyzeJobAgainstResume(
  jobDescription: string,
  resumeContent: string,
  aiConfig: AiConfig = { provider: null },
): Promise<AnalysisResult> {
  if (aiConfig.provider) {
    try {
      const systemPrompt =
        "You are an expert recruiter and ATS (Applicant Tracking System) analyst. " +
        JSON_ONLY_INSTRUCTION +
        ' Schema: { "overallMatch": number (0-100), "skillsMatch": number (0-100), ' +
        '"experienceMatch": number (0-100), "educationMatch": number (0-100), ' +
        '"missingSkills": string[], "matchingSkills": string[], "recommendations": string[], ' +
        '"atsKeywords": string[], "gapAnalysis": string, "strengths": string[], "weaknesses": string[] }';
      const userPrompt =
        `JOB DESCRIPTION:\n${jobDescription}\n\nRESUME:\n${resumeContent}\n\n` +
        "Compare the resume against the job description. Be specific and honest about gaps. " +
        "Base every score strictly on evidence present in the resume text.";
      return await callAiForJson<AnalysisResult>(aiConfig, systemPrompt, userPrompt);
    } catch (error) {
      console.warn("[ai-service] AI analysis failed, falling back to heuristic:", error);
    }
  }
  return analyzeJobAgainstResumeHeuristic(jobDescription, resumeContent);
}

async function analyzeJobAgainstResumeHeuristic(
  jobDescription: string,
  resumeContent: string
): Promise<AnalysisResult> {
  // Parse job description for keywords
  const jobSkills = extractSkills(jobDescription);
  const resumeSkills = extractSkills(resumeContent);

  const matchingSkills = jobSkills.filter((skill) =>
    resumeSkills.some((rs) => rs.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(rs.toLowerCase()))
  );
  const missingSkills = jobSkills.filter(
    (skill) => !matchingSkills.some((ms) => ms.toLowerCase() === skill.toLowerCase())
  );

  const skillsMatch = jobSkills.length > 0 ? Math.round((matchingSkills.length / jobSkills.length) * 100) : 50;

  // Calculate experience match based on years mentioned
  const jobYears = extractYearsOfExperience(jobDescription);
  const resumeYears = extractYearsOfExperience(resumeContent);
  const experienceMatch = jobYears > 0
    ? Math.min(100, Math.round((resumeYears / jobYears) * 100))
    : 70;

  // Education match
  const eduMatch = checkEducationMatch(jobDescription, resumeContent);

  // Overall weighted score
  const overallMatch = Math.round(skillsMatch * 0.4 + experienceMatch * 0.3 + eduMatch * 0.3);

  return {
    overallMatch: Math.min(100, overallMatch),
    skillsMatch: Math.min(100, skillsMatch),
    experienceMatch: Math.min(100, experienceMatch),
    educationMatch: eduMatch,
    missingSkills: missingSkills.slice(0, 10),
    matchingSkills: matchingSkills.slice(0, 15),
    recommendations: generateRecommendations(missingSkills, jobDescription),
    atsKeywords: extractAtsKeywords(jobDescription),
    gapAnalysis: generateGapAnalysis(missingSkills, jobDescription, resumeContent),
    strengths: generateStrengths(matchingSkills, resumeContent),
    weaknesses: missingSkills.slice(0, 5),
  };
}

export async function tailorResume(
  masterResume: string,
  jobDescription: string,
  analysis: AnalysisResult,
  aiConfig: AiConfig = { provider: null },
): Promise<TailoredResume> {
  if (aiConfig.provider) {
    try {
      const systemPrompt =
        "You are an expert resume writer specializing in ATS optimization. " +
        JSON_ONLY_INSTRUCTION +
        ' Schema: { "content": string (the full tailored resume text, ready to use), ' +
        '"skills": string[] (skills emphasized), "atsOptimized": boolean, "highlights": string[] ' +
        "(3-6 short bullet points explaining what was changed and why) }";
      const userPrompt =
        `JOB DESCRIPTION:\n${jobDescription}\n\nCANDIDATE'S MASTER RESUME:\n${masterResume}\n\n` +
        `KNOWN MATCHING SKILLS: ${analysis.matchingSkills.join(", ") || "none identified"}\n` +
        `KNOWN GAPS: ${analysis.missingSkills.join(", ") || "none identified"}\n\n` +
        "Rewrite the resume to be tailored for this specific job: reorder and reword bullet points to " +
        "foreground the most relevant experience, naturally incorporate ATS keywords from the job " +
        "description, and keep every claim truthful to the original resume (do not invent experience). " +
        "Return the complete tailored resume as plain text in `content`.";
      return await callAiForJson<TailoredResume>(aiConfig, systemPrompt, userPrompt);
    } catch (error) {
      console.warn("[ai-service] AI resume tailoring failed, falling back to heuristic:", error);
    }
  }
  return tailorResumeHeuristic(masterResume, jobDescription, analysis);
}

async function tailorResumeHeuristic(
  masterResume: string,
  jobDescription: string,
  analysis: AnalysisResult
): Promise<TailoredResume> {
  // Extract key requirements from job
  const keyRequirements = extractKeyRequirements(jobDescription);

  // Identify which of the user's skills match
  const relevantSkills = analysis.matchingSkills;

  // Generate tailored content
  const highlights = keyRequirements.map((req) => {
    const matchingSkill = relevantSkills.find((s) =>
      req.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(req.toLowerCase())
    );
    return matchingSkill
      ? `Demonstrated expertise in ${matchingSkill} aligns with requirement: ${req}`
      : `Relevant experience: ${req}`;
  });

  return {
    content: `TAILORED RESUME\n\nBased on job requirements, here are the optimized sections:\n\n${highlights.join("\n\n")}\n\nOriginal Resume:\n${masterResume}`,
    skills: relevantSkills,
    atsOptimized: true,
    highlights,
  };
}

export async function generateCoverLetter(
  jobTitle: string,
  companyName: string,
  jobDescription: string,
  resumeContent: string,
  tone: "professional" | "enthusiastic" | "formal" | "casual" = "professional",
  aiConfig: AiConfig = { provider: null },
): Promise<CoverLetterResult> {
  if (aiConfig.provider) {
    try {
      const systemPrompt =
        "You are an expert cover letter writer. " +
        JSON_ONLY_INSTRUCTION +
        ' Schema: { "content": string (the complete cover letter, ready to send, ' +
        'signed "[Your Name]"), "highlights": string[] (the key selling points used), ' +
        '"keyPoints": string[] (matching skills/experiences referenced) }';
      const userPrompt =
        `JOB TITLE: ${jobTitle}\nCOMPANY: ${companyName}\nTONE: ${tone}\n\n` +
        `JOB DESCRIPTION:\n${jobDescription}\n\nCANDIDATE'S RESUME:\n${resumeContent}\n\n` +
        `Write a genuine, specific cover letter in a ${tone} tone that connects the candidate's real ` +
        "experience (from the resume) to this specific role and company. Avoid generic filler. " +
        "Keep it to 3-4 short paragraphs.";
      return await callAiForJson<CoverLetterResult>(aiConfig, systemPrompt, userPrompt);
    } catch (error) {
      console.warn("[ai-service] AI cover letter generation failed, falling back to heuristic:", error);
    }
  }
  return generateCoverLetterHeuristic(jobTitle, companyName, jobDescription, resumeContent, tone);
}

async function generateCoverLetterHeuristic(
  jobTitle: string,
  companyName: string,
  jobDescription: string,
  resumeContent: string,
  tone: "professional" | "enthusiastic" | "formal" | "casual" = "professional"
): Promise<CoverLetterResult> {
  const jobSkills = extractSkills(jobDescription);
  const resumeSkills = extractSkills(resumeContent);
  const matchingSkills = jobSkills.filter((skill) =>
    resumeSkills.some((rs) => rs.toLowerCase().includes(skill.toLowerCase()))
  );

  const toneOpeners: Record<string, string> = {
    professional: `I am writing to express my strong interest in the ${jobTitle} position at ${companyName}.`,
    enthusiastic: `I am thrilled to apply for the ${jobTitle} role at ${companyName} — this opportunity perfectly aligns with my expertise and passion.`,
    formal: `Please accept this letter as my formal application for the ${jobTitle} position currently available at ${companyName}.`,
    casual: `I was excited to come across the ${jobTitle} opening at ${companyName}, and I would love to be considered for this role.`,
  };

  const keyPoints = matchingSkills.slice(0, 5).map((skill) =>
    `My experience with ${skill} directly addresses a key requirement for this role.`
  );

  const content = `${toneOpeners[tone]}

${keyPoints.join("\n\n")}

I am confident that my background and skills make me a strong candidate for this position. I would welcome the opportunity to discuss how I can contribute to ${companyName}'s continued success.

Thank you for considering my application.

Sincerely,
[Your Name]`;

  return {
    content,
    highlights: keyPoints,
    keyPoints: matchingSkills.slice(0, 5),
  };
}

export async function generateInterviewPrep(
  jobTitle: string,
  companyName: string,
  jobDescription: string,
  resumeContent: string,
  aiConfig: AiConfig = { provider: null },
): Promise<InterviewPrepResult> {
  if (aiConfig.provider) {
    try {
      const systemPrompt =
        "You are an expert interview coach. " +
        JSON_ONLY_INSTRUCTION +
        ' Schema: { "companyResearch": string, "starAnswers": Array<{ "question": string, ' +
        '"answer": string, "situation"?: string, "task"?: string, "action"?: string, "result"?: string }>, ' +
        '"technicalQuestions": Array<{ "question": string, "answer": string, "difficulty": "easy"|"medium"|"hard" }>, ' +
        '"hrQuestions": Array<{ "question": string, "suggestedAnswer": string }>, ' +
        '"questionsToAsk": string[], "salaryNegotiation": string, "interviewerTips": string }';
      const userPrompt =
        `JOB TITLE: ${jobTitle}\nCOMPANY: ${companyName}\n\nJOB DESCRIPTION:\n${jobDescription}\n\n` +
        `CANDIDATE'S RESUME:\n${resumeContent}\n\n` +
        "Produce a complete interview prep pack tailored to this candidate and role: 3 STAR-method " +
        "behavioral questions with model answers drawn from the candidate's actual background, 3-5 " +
        "technical questions of increasing difficulty relevant to this role, 4 common HR questions with " +
        "suggested answers, 5-6 smart questions the candidate should ask the interviewer, salary " +
        "negotiation guidance, and pre/during-interview tips.";
      return await callAiForJson<InterviewPrepResult>(aiConfig, systemPrompt, userPrompt);
    } catch (error) {
      console.warn("[ai-service] AI interview prep generation failed, falling back to heuristic:", error);
    }
  }
  return generateInterviewPrepHeuristic(jobTitle, companyName, jobDescription, resumeContent);
}

async function generateInterviewPrepHeuristic(
  jobTitle: string,
  companyName: string,
  jobDescription: string,
  _resumeContent: string
): Promise<InterviewPrepResult> {
  const skills = extractSkills(jobDescription);

  return {
    companyResearch: `Research ${companyName} thoroughly:\n\n1. Visit their official website and read About Us, Mission, and Values\n2. Check recent news and press releases\n3. Review their LinkedIn company page and employee profiles\n4. Look up their competitors and market position\n5. Understand their products/services and target customers`,

    starAnswers: [
      {
        question: "Tell me about yourself and why you're interested in this role.",
        answer: "Focus on 2-3 key experiences that directly relate to the job requirements. Connect your background to the company's mission.",
        situation: "Start with your current/most recent role",
        task: "Highlight relevant responsibilities",
        action: "Describe specific actions you took",
        result: "Quantify achievements where possible",
      },
      {
        question: "Describe a challenging project you worked on.",
        answer: "Choose a project that showcases the key skills required: " + skills.slice(0, 3).join(", "),
        situation: "Set the context for the project",
        task: "Explain your specific responsibility",
        action: "Detail the steps you took",
        result: "Share measurable outcomes",
      },
      {
        question: `How do you stay current with ${skills.slice(0, 2).join(" and ")}?`,
        answer: "Mention specific courses, certifications, conferences, or self-directed learning.",
        situation: "Describe the evolving nature of the field",
        task: "Your commitment to staying current",
        action: "Specific learning activities",
        result: "How you've applied new knowledge",
      },
    ],

    technicalQuestions: skills.slice(0, 5).map((skill, i) => ({
      question: `Can you walk us through your experience with ${skill}?`,
      answer: `Prepare specific examples of projects where you used ${skill}. Be ready to discuss tools, methodologies, and outcomes.`,
      difficulty: i < 2 ? ("easy" as const) : i < 4 ? ("medium" as const) : ("hard" as const),
    })),

    hrQuestions: [
      {
        question: "What are your salary expectations?",
        suggestedAnswer: "Research market rates for this role in your location. Provide a range based on your experience level.",
      },
      {
        question: "Why do you want to leave your current role?",
        suggestedAnswer: "Focus on growth opportunities and what excites you about this new role. Avoid negativity about current employer.",
      },
      {
        question: "Where do you see yourself in 5 years?",
        suggestedAnswer: "Connect your career goals to growth within the company. Show ambition while being realistic.",
      },
      {
        question: "What is your greatest strength/weakness?",
        suggestedAnswer: "Strength: Choose something relevant to the job. Weakness: Pick something you're actively improving.",
      },
    ],

    questionsToAsk: [
      "What does success look like in this role in the first 90 days?",
      "Can you describe the team structure and how this role collaborates with other departments?",
      "What are the biggest challenges the team is currently facing?",
      "How does the company support professional development and growth?",
      "What are the next steps in the interview process?",
      `How does ${companyName} measure the impact of the ${jobTitle} role?`,
    ],

    salaryNegotiation: `Research salary benchmarks for ${jobTitle} roles in your area. Consider:\n\n1. Your years of experience\n2. Specialized skills you bring\n3. Market demand for your expertise\n4. Company size and funding stage\n5. Total compensation (base + bonus + equity + benefits)`,

    interviewerTips: `Before the interview:\n- Research interviewers on LinkedIn\n- Prepare 3-5 stories using the STAR method\n- Have specific numbers ready for achievements\n- Prepare thoughtful questions\n\nDuring the interview:\n- Listen carefully and ask for clarification if needed\n- Use the STAR method for behavioral questions\n- Show enthusiasm and cultural fit\n- Take notes on key points discussed`,
  };
}

export async function analyzeJobDescription(
  jobDescription: string,
  aiConfig: AiConfig = { provider: null },
): Promise<JobAnalysis> {
  if (aiConfig.provider) {
    try {
      const systemPrompt =
        "You are an expert job description analyst. " +
        JSON_ONLY_INSTRUCTION +
        ' Schema: { "skills": string[], "yearsOfExperience": number, "educationRequirements": string[], ' +
        '"salaryRange": { "min": number, "max": number }, "atsKeywords": string[], ' +
        '"responsibilities": string[], "requiredSoftware": string[], "seniorityLevel": string, ' +
        '"industry": string, "teamSize": string, "workCulture": string[], "growthOpportunities": string[] }';
      const userPrompt =
        `JOB DESCRIPTION:\n${jobDescription}\n\n` +
        "Extract structured information from this job posting. Use empty strings/arrays/0 for anything " +
        "not mentioned rather than guessing.";
      return await callAiForJson<JobAnalysis>(aiConfig, systemPrompt, userPrompt);
    } catch (error) {
      console.warn("[ai-service] AI job description analysis failed, falling back to heuristic:", error);
    }
  }
  return analyzeJobDescriptionHeuristic(jobDescription);
}

async function analyzeJobDescriptionHeuristic(
  jobDescription: string
): Promise<JobAnalysis> {
  return {
    skills: extractSkills(jobDescription),
    yearsOfExperience: extractYearsOfExperience(jobDescription),
    educationRequirements: extractEducationRequirements(jobDescription),
    salaryRange: extractSalaryRange(jobDescription),
    atsKeywords: extractAtsKeywords(jobDescription),
    responsibilities: extractResponsibilities(jobDescription),
    requiredSoftware: extractSoftware(jobDescription),
    seniorityLevel: detectSeniorityLevel(jobDescription),
    industry: "",
    teamSize: "",
    workCulture: extractWorkCulture(jobDescription),
    growthOpportunities: extractGrowthOpportunities(jobDescription),
  };
}

// ===== Helper Functions =====

function extractSkills(text: string): string[] {
  const commonSkills = [
    "Python", "SQL", "JavaScript", "TypeScript", "React", "Node.js", "AWS",
    "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD", "Git",
    "Linux", "Bash", "PowerShell", "Excel", "Tableau", "Power BI", "Looker",
    "Snowflake", "Redshift", "BigQuery", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "Kafka", "Airflow", "dbt", "Spark", "Hadoop", "Pandas", "NumPy",
    "Scikit-learn", "TensorFlow", "PyTorch", "Keras", "NLP", "Machine Learning",
    "Deep Learning", "Statistics", "A/B Testing", "Hypothesis Testing",
    "Regression", "Classification", "Clustering", "Time Series", "Forecasting",
    "Data Modeling", "ETL", "ELT", "Data Warehousing", "Data Lake", "Data Pipeline",
    "API Design", "REST", "GraphQL", "Microservices", "Serverless", "Lambda",
    "S3", "EC2", "RDS", "DynamoDB", "CloudFormation", "Ansible", "Jenkins",
    "GitHub Actions", "GitLab CI", "CircleCI", "Travis CI", "Maven", "Gradle",
    "npm", "yarn", "pip", "conda", "virtualenv", "Docker Compose", "Helm",
    "Istio", "Envoy", "Nginx", "Apache", "Tomcat", "Jetty", "Spring Boot",
    "Django", "Flask", "FastAPI", "Express", "NestJS", "Next.js", "Vue",
    "Angular", "Svelte", "jQuery", "Bootstrap", "Tailwind", "Sass", "Less",
    "Webpack", "Vite", "Rollup", "Parcel", "Babel", "ESLint", "Prettier",
    "Jest", "Mocha", "Cypress", "Selenium", "Playwright", "Puppeteer",
    "Postman", "Swagger", "OpenAPI", "gRPC", "Protobuf", "RabbitMQ", "SQS",
    "SNS", "EventBridge", "Step Functions", "Glue", "Athena", "QuickSight",
    "Data Studio", "Metabase", "Superset", "Mode", "Databricks", "Jupyter",
    "Colab", "RStudio", "Shiny", "Plotly", "Matplotlib", "Seaborn", "ggplot2",
    "D3.js", "Highcharts", "Chart.js", "Agile", "Scrum", "Kanban", "Jira",
    "Confluence", "Trello", "Asana", "Monday", "Slack", "Teams", "Zoom",
    "Notion", "Obsidian", "LaTeX", "Markdown", "YAML", "JSON", "XML",
    "CSV", "Parquet", "Avro", "ORC", "Protocol Buffers", "Thrift",
    "Business Analysis", "Requirements Gathering", "Stakeholder Management",
    "Process Mapping", "UML", "BPMN", "User Stories", "Use Cases",
    "SWOT Analysis", "PESTLE Analysis", "Porter's Five Forces", "ROI Analysis",
    "Financial Modeling", "Budgeting", "Forecasting", "Risk Analysis",
    "Project Management", "Program Management", "Portfolio Management",
    "Change Management", "ITIL", "COBIT", "TOGAF", "ArchiMate",
    "Data Governance", "Data Quality", "MDM", "Data Lineage",
    "GDPR", "CCPA", "HIPAA", "SOX", "PCI DSS", "ISO 27001",
    "Penetration Testing", "Vulnerability Assessment", "SIEM", "SOC",
    "Incident Response", "Threat Modeling", "Risk Assessment",
    "Network Security", "Application Security", "Cloud Security",
    "DevSecOps", "SAST", "DAST", "SCA", "IaC Security",
  ];

  const found: string[] = [];
  const lowerText = text.toLowerCase();

  for (const skill of commonSkills) {
    if (lowerText.includes(skill.toLowerCase()) && !found.includes(skill)) {
      found.push(skill);
    }
  }

  return found.length > 0 ? found : ["General"];
}

function extractYearsOfExperience(text: string): number {
  const patterns = [
    /(\d+)\+?\s*years?\s*(?:of\s*)?experience/i,
    /(?:minimum|min|at\s*least)\s*(\d+)\+?\s*years?/i,
    /(\d+)\+?\s*years?\s*(?:in|of)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return parseInt(match[1], 10);
    }
  }

  return 0;
}

function checkEducationMatch(jobDesc: string, resume: string): number {
  const eduKeywords = ["bachelor", "master", "phd", "mba", "degree"];
  const jobEdu = jobDesc.toLowerCase();
  const resumeEdu = resume.toLowerCase();

  const jobRequires = eduKeywords.filter((k) => jobEdu.includes(k));
  const resumeHas = eduKeywords.filter((k) => resumeEdu.includes(k));

  if (jobRequires.length === 0) return 80;
  const match = jobRequires.filter((r) => resumeHas.includes(r));
  return Math.round((match.length / jobRequires.length) * 100);
}

function extractAtsKeywords(text: string): string[] {
  const buzzwords = [
    "leadership", "teamwork", "communication", "problem-solving", "analytical",
    "detail-oriented", "self-motivated", "results-driven", "cross-functional",
    "stakeholder management", "project management", "strategic thinking",
    "data-driven", "customer-focused", "innovation", "agile", "collaboration",
    "time management", "adaptability", "critical thinking", "creativity",
    "interpersonal skills", "organization", "multitasking", "initiative",
    "decision-making", "planning", "execution", "mentoring", "coaching",
  ];

  const found = buzzwords.filter((word) =>
    text.toLowerCase().includes(word.toLowerCase())
  );

  return found.length > 0 ? found : ["professional"];
}

function generateRecommendations(missingSkills: string[], jobDesc: string): string[] {
  const recs: string[] = [];

  if (missingSkills.length > 0) {
    recs.push(`Consider upskilling in: ${missingSkills.slice(0, 3).join(", ")}`);
  }

  const tools = extractSoftware(jobDesc);
  if (tools.length > 0) {
    recs.push(`Highlight experience with: ${tools.slice(0, 3).join(", ")}`);
  }

  recs.push("Quantify your achievements with specific metrics and numbers");
  recs.push("Tailor your resume summary to match the job description keywords");
  recs.push("Add a skills section that includes ATS-relevant keywords");

  return recs;
}

function generateGapAnalysis(_missingSkills: string[], jobDesc: string, resume: string): string {
  const jobSkills = extractSkills(jobDesc);
  const resumeSkills = extractSkills(resume);
  const gap = jobSkills.filter((s) => !resumeSkills.includes(s));

  if (gap.length === 0) {
    return "Your resume aligns well with the job requirements. Focus on highlighting your strongest matching skills.";
  }

  return `Key gaps identified (${gap.length} skills): ${gap.slice(0, 5).join(", ")}. Consider adding related projects, certifications, or coursework that demonstrate these competencies.`;
}

function generateStrengths(matchingSkills: string[], resume: string): string[] {
  const strengths: string[] = [];

  if (matchingSkills.length > 5) {
    strengths.push(`Strong skill overlap: ${matchingSkills.length} matching skills`);
  }

  const years = extractYearsOfExperience(resume);
  if (years > 3) {
    strengths.push(`${years}+ years of relevant experience`);
  }

  strengths.push("Technical competency in core required areas");
  strengths.push("Proven track record of delivering results");

  return strengths;
}

function extractKeyRequirements(text: string): string[] {
  const sentences = text.split(/[.!?\n]+/).filter((s) => s.trim().length > 10);
  return sentences
    .filter((s) =>
      /require|must have|need|essential|mandatory|should have|preferred/i.test(s)
    )
    .slice(0, 8)
    .map((s) => s.trim());
}

function extractEducationRequirements(text: string): string[] {
  const matches = text.match(/(?:bachelor'?s?|master'?s?|phd|mba|degree)\s+(?:in|of)\s+([^,.\n]+)/gi);
  return matches ? matches.slice(0, 3) : ["Bachelor's degree"];
}

function extractSalaryRange(text: string): { min: number; max: number } {
  const match = text.match(/\$?([\d,]+)\s*[-–]\s*\$?([\d,]+)/);
  if (match) {
    return {
      min: parseInt(match[1].replace(/,/g, ""), 10),
      max: parseInt(match[2].replace(/,/g, ""), 10),
    };
  }
  return { min: 0, max: 0 };
}

function extractResponsibilities(text: string): string[] {
  const sentences = text.split(/[.!?\n]+/).filter((s) => s.trim().length > 10);
  return sentences
    .filter((s) =>
      /responsib|duties|will be|you will|role includes| tasked with/i.test(s)
    )
    .slice(0, 10)
    .map((s) => s.trim());
}

function extractSoftware(text: string): string[] {
  const softwarePatterns = [
    "Excel", "PowerPoint", "Word", "Outlook", "Teams",
    "Salesforce", "HubSpot", "SAP", "Oracle", "Workday",
    "Jira", "Confluence", "Trello", "Asana", "Monday",
    "Slack", "Zoom", "Tableau", "Power BI", "Looker",
    "Python", "R", "SQL", "SAS", "SPSS", "Stata",
    "AWS", "Azure", "GCP", "Snowflake", "Databricks",
  ];

  return softwarePatterns.filter((sw) =>
    text.toLowerCase().includes(sw.toLowerCase())
  );
}

function detectSeniorityLevel(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("senior") || lower.includes("sr.") || lower.includes("lead")) return "Senior";
  if (lower.includes("manager") || lower.includes("director")) return "Management";
  if (lower.includes("executive") || lower.includes("vp") || lower.includes("chief")) return "Executive";
  if (lower.includes("junior") || lower.includes("jr.") || lower.includes("entry")) return "Entry";
  if (lower.includes("mid")) return "Mid";
  return "Mid"; // default
}

function extractWorkCulture(text: string): string[] {
  const cultureIndicators = [
    "fast-paced", "collaborative", "innovative", "dynamic", "supportive",
    "remote", "flexible", "inclusive", "diverse", "startup", "enterprise",
    "agile", "team-oriented", "autonomous", "results-driven",
  ];

  return cultureIndicators.filter((c) => text.toLowerCase().includes(c.toLowerCase()));
}

function extractGrowthOpportunities(text: string): string[] {
  const sentences = text.split(/[.!?\n]+/).filter((s) => s.trim().length > 10);
  return sentences
    .filter((s) =>
      /growth|career|development|promotion|advancement|learning|training|mentor/i.test(s)
    )
    .slice(0, 5)
    .map((s) => s.trim());
}
