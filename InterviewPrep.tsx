import { useState } from "react";
import { useSearchParams } from "react-router";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MessageSquare,
  Sparkles,
  Building2,
  Lightbulb,
  DollarSign,
  HelpCircle,
  Star,
  Code,
  Users,
} from "lucide-react";

export default function InterviewPrep() {
  const [searchParams] = useSearchParams();
  const jobIdParam = searchParams.get("jobId");
  const appIdParam = searchParams.get("applicationId");

  const [selectedJobId, setSelectedJobId] = useState<number | undefined>(
    jobIdParam ? Number(jobIdParam) : undefined
  );
  const [selectedAppId, setSelectedAppId] = useState<number | undefined>(
    appIdParam ? Number(appIdParam) : undefined
  );

  const { data: applications } = trpc.application.list.useQuery({ limit: 100 });
  const { data: interviewPreps } = trpc.interviewPrep.list.useQuery(
    selectedJobId ? { jobId: selectedJobId } : {},
    { enabled: !!selectedJobId }
  );

  const utils = trpc.useUtils();
  const generatePrep = trpc.ai.generateInterviewPrep.useMutation({
    onSuccess: () => {
      utils.interviewPrep.list.invalidate();
    },
  });

  const { data: masterResume } = trpc.resume.getMaster.useQuery();

  const handleGenerate = () => {
    if (selectedJobId && masterResume) {
      generatePrep.mutate({
        jobId: selectedJobId,
        applicationId: selectedAppId,
        resumeId: masterResume.id,
      });
    }
  };

  const prep = interviewPreps?.items?.[0];

  // Get jobs that have interviews scheduled
  const interviewApps = applications?.items?.filter(
    (a) => ["phone_screen", "interview_1", "interview_2", "interview_3", "assessment"].includes(a.status)
  ) ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Interview Prep
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-generated interview preparation materials
          </p>
        </div>
      </div>

      {/* Job Selector */}
      <Card className="border-violet-100">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={selectedJobId?.toString() ?? ""}
              onValueChange={(v) => {
                setSelectedJobId(Number(v));
                setSelectedAppId(undefined);
              }}
            >
              <SelectTrigger className="flex-1">
                <Building2 className="h-4 w-4 mr-2 text-violet-500" />
                <SelectValue placeholder="Select a job..." />
              </SelectTrigger>
              <SelectContent>
                {interviewApps.map((app) => (
                  <SelectItem key={app.id} value={app.jobId.toString()}>
                    {app.job?.title} at {app.job?.companyName}
                  </SelectItem>
                ))}
                {/* Also show all jobs */}
                {(applications?.items ?? []).filter((a) => !interviewApps.find((i) => i.jobId === a.jobId)).map((app) => (
                  <SelectItem key={app.id} value={app.jobId.toString()}>
                    {app.job?.title} at {app.job?.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              className="bg-gradient-to-r from-violet-600 to-indigo-600"
              onClick={handleGenerate}
              disabled={!selectedJobId || !masterResume || generatePrep.isPending}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {generatePrep.isPending ? "Generating..." : "Generate Prep"}
            </Button>
          </div>
          {!masterResume && (
            <p className="text-sm text-amber-600 mt-2 flex items-center gap-1">
              <Lightbulb className="h-4 w-4" />
              Add a master resume first to generate interview prep materials.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Content */}
      {generatePrep.isPending && (
        <div className="text-center py-12">
          <Sparkles className="h-8 w-8 text-violet-500 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Generating interview preparation materials...</p>
        </div>
      )}

      {!prep && !generatePrep.isPending && (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No Interview Prep Yet</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Select a job and click "Generate Prep" to create comprehensive interview materials including STAR answers, technical questions, and company research.
            </p>
          </CardContent>
        </Card>
      )}

      {prep && !generatePrep.isPending && (
        <Tabs defaultValue="research" className="space-y-4">
          <TabsList className="w-full justify-start flex-wrap h-auto">
            <TabsTrigger value="research">
              <Building2 className="h-4 w-4 mr-2" />
              Company Research
            </TabsTrigger>
            <TabsTrigger value="star">
              <Star className="h-4 w-4 mr-2" />
              STAR Answers
            </TabsTrigger>
            <TabsTrigger value="technical">
              <Code className="h-4 w-4 mr-2" />
              Technical
            </TabsTrigger>
            <TabsTrigger value="hr">
              <Users className="h-4 w-4 mr-2" />
              HR Questions
            </TabsTrigger>
            <TabsTrigger value="questions">
              <HelpCircle className="h-4 w-4 mr-2" />
              Questions to Ask
            </TabsTrigger>
            <TabsTrigger value="negotiation">
              <DollarSign className="h-4 w-4 mr-2" />
              Negotiation
            </TabsTrigger>
          </TabsList>

          {/* Company Research */}
          <TabsContent value="research">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-violet-500" />
                  Company Research Guide
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                  {prep.companyResearch}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* STAR Answers */}
          <TabsContent value="star">
            <div className="space-y-4">
              {(prep.starAnswers as any[] ?? []).map((item, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="text-base flex items-start gap-2">
                      <Star className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <span>{item.question}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="p-3 bg-violet-50 rounded-lg">
                      <p className="text-sm font-medium text-violet-700">Suggested Answer:</p>
                      <p className="text-sm text-violet-600 mt-1">{item.answer}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.situation && (
                        <div className="p-2 bg-gray-50 rounded border-l-2 border-blue-400">
                          <p className="text-xs font-semibold text-blue-600">Situation</p>
                          <p className="text-xs text-muted-foreground">{item.situation}</p>
                        </div>
                      )}
                      {item.task && (
                        <div className="p-2 bg-gray-50 rounded border-l-2 border-amber-400">
                          <p className="text-xs font-semibold text-amber-600">Task</p>
                          <p className="text-xs text-muted-foreground">{item.task}</p>
                        </div>
                      )}
                      {item.action && (
                        <div className="p-2 bg-gray-50 rounded border-l-2 border-emerald-400">
                          <p className="text-xs font-semibold text-emerald-600">Action</p>
                          <p className="text-xs text-muted-foreground">{item.action}</p>
                        </div>
                      )}
                      {item.result && (
                        <div className="p-2 bg-gray-50 rounded border-l-2 border-violet-400">
                          <p className="text-xs font-semibold text-violet-600">Result</p>
                          <p className="text-xs text-muted-foreground">{item.result}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(prep.starAnswers as any[] ?? []).length === 0 && (
                <p className="text-center text-muted-foreground py-8">No STAR answers generated.</p>
              )}
            </div>
          </TabsContent>

          {/* Technical Questions */}
          <TabsContent value="technical">
            <div className="space-y-4">
              {(prep.technicalQuestions as any[] ?? []).map((item, index) => (
                <Card key={index}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Code className="h-4 w-4 text-blue-500" />
                        {item.question}
                      </CardTitle>
                      <Badge variant="outline" className={
                        item.difficulty === "hard" ? "border-red-200 text-red-700" :
                        item.difficulty === "medium" ? "border-amber-200 text-amber-700" :
                        "border-emerald-200 text-emerald-700"
                      }>
                        {item.difficulty?.charAt(0).toUpperCase() + item.difficulty?.slice(1) || "General"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{item.answer}</p>
                  </CardContent>
                </Card>
              ))}
              {(prep.technicalQuestions as any[] ?? []).length === 0 && (
                <p className="text-center text-muted-foreground py-8">No technical questions generated.</p>
              )}
            </div>
          </TabsContent>

          {/* HR Questions */}
          <TabsContent value="hr">
            <div className="space-y-4">
              {(prep.hrQuestions as any[] ?? []).map((item, index) => (
                <Card key={index}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-500" />
                      {item.question}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="p-3 bg-emerald-50 rounded-lg">
                      <p className="text-sm font-medium text-emerald-700">Suggested Answer:</p>
                      <p className="text-sm text-emerald-600 mt-1">{item.suggestedAnswer}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(prep.hrQuestions as any[] ?? []).length === 0 && (
                <p className="text-center text-muted-foreground py-8">No HR questions generated.</p>
              )}
            </div>
          </TabsContent>

          {/* Questions to Ask */}
          <TabsContent value="questions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-violet-500" />
                  Questions to Ask the Interviewer
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {(prep.questionsToAsk as string[] ?? []).map((question, index) => (
                    <li key={index} className="flex items-start gap-3 p-3 bg-violet-50 rounded-lg">
                      <span className="flex-shrink-0 h-6 w-6 rounded-full bg-violet-200 text-violet-700 flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </span>
                      <span className="text-sm">{question}</span>
                    </li>
                  ))}
                </ul>
                {(prep.questionsToAsk as string[] ?? []).length === 0 && (
                  <p className="text-center text-muted-foreground py-4">No questions generated.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Salary Negotiation */}
          <TabsContent value="negotiation">
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-500" />
                    Salary Negotiation Strategy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                    {prep.salaryNegotiation}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    Interviewer Tips
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                    {prep.interviewerTips}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
