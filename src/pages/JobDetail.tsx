import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  ExternalLink,
  Sparkles,
  Target,
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  FileText,
  Mail,
  MapPin,
  DollarSign,
  Building2,
  Clock,
  Zap,
  ChevronRight,
} from "lucide-react";

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200",
  saved: "bg-violet-100 text-violet-700 border-violet-200",
  applied: "bg-emerald-100 text-emerald-700 border-emerald-200",
  interview: "bg-amber-100 text-amber-700 border-amber-200",
  offer: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  archived: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const jobId = Number(id);

  const { data: job, isLoading } = trpc.job.getById.useQuery({ id: jobId });
  const { data: masterResume } = trpc.resume.getMaster.useQuery();
  const utils = trpc.useUtils();

  const [activeTab, setActiveTab] = useState("overview");

  const analyzeMutation = trpc.ai.analyzeJob.useMutation({
    onSuccess: () => {
      utils.job.getById.invalidate({ id: jobId });
      utils.analysis.list.invalidate();
    },
  });

  const tailorMutation = trpc.ai.tailorResume.useMutation({
    onSuccess: () => {
      utils.resume.list.invalidate();
    },
  });

  const coverLetterMutation = trpc.ai.generateCoverLetter.useMutation({
    onSuccess: () => {
      utils.coverLetter.list.invalidate();
    },
  });

  const createApplication = trpc.application.create.useMutation({
    onSuccess: () => {
      utils.job.list.invalidate();
    },
  });

  const updateStatus = trpc.job.updateStatus.useMutation({
    onSuccess: () => {
      utils.job.getById.invalidate({ id: jobId });
    },
  });

  const handleAnalyze = () => {
    if (masterResume) {
      analyzeMutation.mutate({ jobId, resumeId: masterResume.id });
    }
  };

  const handleTailor = () => {
    if (masterResume) {
      tailorMutation.mutate({ jobId, resumeId: masterResume.id });
    }
  };

  const handleCoverLetter = () => {
    if (masterResume) {
      coverLetterMutation.mutate({ jobId, resumeId: masterResume.id, tone: "professional" });
    }
  };

  const handleApply = () => {
    createApplication.mutate({ jobId, status: "applied" });
    updateStatus.mutate({ id: jobId, status: "applied" });
  };

  if (isLoading) {
    return <JobDetailSkeleton />;
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Job not found</h2>
        <Button className="mt-4" onClick={() => navigate("/jobs")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Jobs
        </Button>
      </div>
    );
  }

  const analysis = job.analyses?.[0];
  const matchScore = job.matchScore ?? analysis?.overallMatch ?? 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/jobs" className="hover:text-violet-700 transition-colors">Jobs</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">{job.title}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold">{job.title}</h1>
            <Badge variant="outline" className={statusColors[job.status] || ""}>
              {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-2 text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              {job.companyName}
            </span>
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {job.location}
              </span>
            )}
            {job.workplaceType && (
              <Badge variant="secondary">{job.workplaceType}</Badge>
            )}
            {(job.salaryMin || job.salaryMax) && (
              <span className="flex items-center gap-1">
                <DollarSign className="h-4 w-4" />
                {job.salaryMin ? `$${job.salaryMin.toLocaleString()}` : ""}
                {job.salaryMin && job.salaryMax ? " - " : ""}
                {job.salaryMax ? `$${job.salaryMax.toLocaleString()}` : ""}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" asChild>
            <a href={job.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              View Posting
            </a>
          </Button>
          {job.status === "new" || job.status === "saved" ? (
            <Button
              className="bg-gradient-to-r from-emerald-600 to-teal-600"
              onClick={handleApply}
              disabled={createApplication.isPending}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark as Applied
            </Button>
          ) : null}
        </div>
      </div>

      {/* Match Score Banner */}
      {matchScore > 0 && (
        <Card className={`border-l-4 ${matchScore >= 70 ? "border-l-emerald-500 border-emerald-200" : matchScore >= 50 ? "border-l-amber-500 border-amber-200" : "border-l-red-500 border-red-200"}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Target className={`h-8 w-8 ${matchScore >= 70 ? "text-emerald-500" : matchScore >= 50 ? "text-amber-500" : "text-red-500"}`} />
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold">{matchScore}%</span>
                  <span className="text-sm text-muted-foreground">Match Score</span>
                </div>
                <Progress value={matchScore} className="h-2 mt-1" />
              </div>
              {matchScore >= 70 && (
                <Badge className="bg-emerald-100 text-emerald-700">Strong Match</Badge>
              )}
              {matchScore >= 50 && matchScore < 70 && (
                <Badge className="bg-amber-100 text-amber-700">Good Match</Badge>
              )}
              {matchScore < 50 && (
                <Badge className="bg-red-100 text-red-700">Weak Match</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
          <TabsTrigger value="actions">Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-500" />
                Job Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-muted-foreground">
                {job.description}
              </div>
            </CardContent>
          </Card>

          {job.requirements && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Requirements
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-muted-foreground">{job.requirements}</div>
              </CardContent>
            </Card>
          )}

          {job.responsibilities && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="h-4 w-4 text-blue-500" />
                  Responsibilities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-muted-foreground">{job.responsibilities}</div>
              </CardContent>
            </Card>
          )}

          {job.skills && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  Required Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {job.skills.split(",").map((skill) => (
                    <Badge key={skill} variant="secondary" className="text-sm px-3 py-1">
                      {skill.trim()}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4 mt-4">
          {!analysis && !analyzeMutation.isPending && (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Sparkles className="h-12 w-12 text-violet-400 mb-4" />
                <h3 className="text-lg font-semibold">No AI Analysis Yet</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                  {masterResume
                    ? "Run AI analysis to compare this job with your master resume and get personalized insights."
                    : "Add a master resume first, then run AI analysis to see how well you match this job."}
                </p>
                <Button
                  className="mt-4 bg-gradient-to-r from-violet-600 to-indigo-600"
                  onClick={handleAnalyze}
                  disabled={!masterResume || analyzeMutation.isPending}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {analyzeMutation.isPending ? "Analyzing..." : "Run AI Analysis"}
                </Button>
              </CardContent>
            </Card>
          )}

          {analyzeMutation.isPending && (
            <div className="text-center py-12">
              <Sparkles className="h-8 w-8 text-violet-500 animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Analyzing job against your resume...</p>
            </div>
          )}

          {analysis && (
            <>
              {/* Score Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ScoreCard
                  title="Skills Match"
                  score={analysis.skillsMatch ?? 0}
                  icon={Sparkles}
                  color="text-violet-600"
                />
                <ScoreCard
                  title="Experience Match"
                  score={analysis.experienceMatch ?? 0}
                  icon={Clock}
                  color="text-blue-600"
                />
                <ScoreCard
                  title="Education Match"
                  score={analysis.educationMatch ?? 0}
                  icon={Target}
                  color="text-emerald-600"
                />
              </div>

              {/* Matching Skills */}
              {analysis.matchingSkills && (
                <Card className="border-emerald-200">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-500" />
                      Matching Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.matchingSkills.split(",").map((skill) => (
                        <Badge key={skill} className="bg-emerald-100 text-emerald-700 border-emerald-200">
                          {skill.trim()}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Missing Skills */}
              {analysis.missingSkills && (
                <Card className="border-red-200">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      Skills to Develop
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.missingSkills.split(",").map((skill) => (
                        <Badge key={skill} variant="outline" className="border-red-200 text-red-700">
                          {skill.trim()}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recommendations */}
              {analysis.recommendations && (
                <Card className="border-amber-200">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      AI Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.recommendations.split("\n").filter(Boolean).map((rec, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <ChevronRight className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Gap Analysis */}
              {analysis.gapAnalysis && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Target className="h-4 w-4 text-blue-500" />
                      Gap Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{analysis.gapAnalysis}</p>
                  </CardContent>
                </Card>
              )}

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {analysis.strengths && (
                  <Card className="border-emerald-200">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                        Your Strengths
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-1">
                        {analysis.strengths.split("\n").filter(Boolean).map((s, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
                {analysis.weaknesses && (
                  <Card className="border-red-200">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        Areas to Improve
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-1">
                        {analysis.weaknesses.split("\n").filter(Boolean).map((w, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                            {w}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="actions" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Tailor Resume */}
            <Card className="border-violet-200 hover:shadow-lg transition-all">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-5 w-5 text-violet-500" />
                  Tailor Resume
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Generate a tailored version of your master resume optimized for this specific job.
                </p>
                <Button
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
                  onClick={handleTailor}
                  disabled={!masterResume || tailorMutation.isPending}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {tailorMutation.isPending ? "Generating..." : "Generate Tailored Resume"}
                </Button>
                {tailorMutation.data && (
                  <div className="p-3 bg-violet-50 rounded-lg text-sm">
                    <p className="font-medium text-violet-700 mb-2">Generated Highlights:</p>
                    <ul className="space-y-1">
                      {tailorMutation.data.highlights.map((h, i) => (
                        <li key={i} className="text-violet-600 flex items-start gap-2">
                          <CheckCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cover Letter */}
            <Card className="border-blue-200 hover:shadow-lg transition-all">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Mail className="h-5 w-5 text-blue-500" />
                  Cover Letter
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Generate a personalized cover letter for this job using AI.
                </p>
                <Button
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-600"
                  onClick={handleCoverLetter}
                  disabled={!masterResume || coverLetterMutation.isPending}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {coverLetterMutation.isPending ? "Generating..." : "Generate Cover Letter"}
                </Button>
                {coverLetterMutation.data && (
                  <div className="p-3 bg-blue-50 rounded-lg text-sm whitespace-pre-wrap text-blue-800 max-h-64 overflow-y-auto">
                    {coverLetterMutation.data.content}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Interview Prep */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-5 w-5 text-emerald-500" />
                Interview Preparation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Generate comprehensive interview prep materials including STAR answers, technical questions, and company research.
              </p>
              <Link to={`/interview-prep?jobId=${jobId}`}>
                <Button className="bg-gradient-to-r from-emerald-600 to-teal-600">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Go to Interview Prep
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Change Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Update Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {["new", "saved", "applied", "interview", "offer", "rejected", "archived"].map((status) => (
                  <Button
                    key={status}
                    variant={job.status === status ? "default" : "outline"}
                    size="sm"
                    onClick={() => updateStatus.mutate({ id: jobId, status: status as any })}
                    disabled={updateStatus.isPending}
                    className={job.status === status ? "bg-violet-600" : ""}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ScoreCard({ title, score, icon: Icon, color }: { title: string; score: number; icon: any; color: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`h-5 w-5 ${color}`} />
          <span className="text-sm font-medium text-muted-foreground">{title}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold">{score}%</span>
          <Progress value={score} className="flex-1 h-2" />
        </div>
      </CardContent>
    </Card>
  );
}

function JobDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-24" />
      <Skeleton className="h-64" />
    </div>
  );
}
