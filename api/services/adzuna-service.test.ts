import { describe, it, expect, vi, afterEach } from "vitest";
import { searchAdzunaJobs } from "./adzuna-service";

const sampleResponse = {
  __CLASS__: "Adzuna::API::Response::JobSearchResults",
  results: [
    {
      id: "129698749",
      title: "Business Analyst",
      description: "Great BA role working with SQL and Power BI...",
      redirect_url: "https://www.adzuna.com.au/land/ad/129698749",
      created: "2026-07-01T18:07:39Z",
      salary_min: 80000,
      salary_max: 95000,
      contract_type: "permanent",
      company: { display_name: "Example Bank" },
      location: { display_name: "Adelaide, SA" },
      category: { label: "IT Jobs" },
    },
  ],
};

describe("searchAdzunaJobs", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes Adzuna's response shape and builds the correct request URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleResponse,
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchAdzunaJobs({
      appId: "test_id",
      appKey: "test_key",
      country: "au",
      keywords: "Business Analyst",
      location: "Adelaide",
      salaryMin: 75000,
      maxDaysOld: 7,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = fetchMock.mock.calls[0][0] as string;
    expect(calledUrl).toContain("https://api.adzuna.com/v1/api/jobs/au/search/1");
    expect(calledUrl).toContain("app_id=test_id");
    expect(calledUrl).toContain("what=Business+Analyst");
    expect(calledUrl).toContain("where=Adelaide");
    expect(calledUrl).toContain("salary_min=75000");
    expect(calledUrl).toContain("max_days_old=7");

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      externalId: "129698749",
      title: "Business Analyst",
      companyName: "Example Bank",
      location: "Adelaide, SA",
      salaryMin: 80000,
      salaryMax: 95000,
      url: "https://www.adzuna.com.au/land/ad/129698749",
    });
  });

  it("throws a clear error when Adzuna responds with a non-OK status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => "Invalid app_id or app_key",
      })
    );

    await expect(
      searchAdzunaJobs({
        appId: "bad",
        appKey: "bad",
        country: "au",
        keywords: "Business Analyst",
      })
    ).rejects.toThrow(/Adzuna API error \(401\)/);
  });
});
