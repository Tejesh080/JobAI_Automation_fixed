/**
 * Client for Adzuna's public Job Search API (https://developer.adzuna.com).
 * This is the only auto-discovery source wired up out of the box: it's an
 * official, ToS-compliant API (register for a free app_id/app_key at
 * developer.adzuna.com), unlike scraping LinkedIn/SEEK/Indeed which risks
 * IP bans and account suspension. Covers Australia (and 11 other countries).
 *
 * Note: Adzuna's search endpoint only returns a description *snippet*, not
 * the full job description - that's a limitation of the free API, not this
 * integration. AI match scoring runs against that snippet.
 */

export interface AdzunaJobResult {
  externalId: string;
  title: string;
  companyName: string;
  location: string;
  descriptionSnippet: string;
  url: string;
  salaryMin?: number;
  salaryMax?: number;
  postedAt?: string; // ISO 8601
  category?: string;
  contractType?: string;
  contractTime?: string;
}

interface AdzunaSearchParams {
  appId: string;
  appKey: string;
  country: string; // e.g. "au", "gb", "us"
  keywords: string;
  location?: string;
  salaryMin?: number;
  maxDaysOld?: number;
  page?: number;
  resultsPerPage?: number;
}

interface AdzunaApiResult {
  id: string;
  title: string;
  description: string;
  redirect_url: string;
  created?: string;
  salary_min?: number;
  salary_max?: number;
  contract_type?: string;
  contract_time?: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  category?: { label?: string };
}

interface AdzunaApiResponse {
  results?: AdzunaApiResult[];
}

export async function searchAdzunaJobs(params: AdzunaSearchParams): Promise<AdzunaJobResult[]> {
  const page = params.page ?? 1;
  const url = new URL(`https://api.adzuna.com/v1/api/jobs/${params.country}/search/${page}`);
  url.searchParams.set("app_id", params.appId);
  url.searchParams.set("app_key", params.appKey);
  url.searchParams.set("results_per_page", String(params.resultsPerPage ?? 25));
  url.searchParams.set("what", params.keywords);
  url.searchParams.set("sort_by", "date");
  url.searchParams.set("content-type", "application/json");
  if (params.location) url.searchParams.set("where", params.location);
  if (params.salaryMin) url.searchParams.set("salary_min", String(params.salaryMin));
  if (params.maxDaysOld) url.searchParams.set("max_days_old", String(params.maxDaysOld));

  const resp = await fetch(url.toString(), { headers: { accept: "application/json" } });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Adzuna API error (${resp.status}): ${text}`);
  }

  const data = (await resp.json()) as AdzunaApiResponse;
  return (data.results ?? []).map((r) => ({
    externalId: r.id,
    title: r.title,
    companyName: r.company?.display_name ?? "Unknown company",
    location: r.location?.display_name ?? "",
    descriptionSnippet: r.description ?? "",
    url: r.redirect_url,
    salaryMin: r.salary_min ? Math.round(r.salary_min) : undefined,
    salaryMax: r.salary_max ? Math.round(r.salary_max) : undefined,
    postedAt: r.created,
    category: r.category?.label,
    contractType: r.contract_type,
    contractTime: r.contract_time,
  }));
}
