import { useState, useEffect } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Key,
  Target,
  Bell,
  Sparkles,
  Globe,
  Save,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Radar,
  Send,
  PlayCircle,
} from "lucide-react";

export default function SettingsPage() {
  const { data: settings } = trpc.settings.get.useQuery();
  const { data: discoveryStatus, refetch: refetchDiscoveryStatus } =
    trpc.discovery.status.useQuery();
  const { data: masterResumes } = trpc.resume.list.useQuery({ type: "master" });
  const utils = trpc.useUtils();
  const upsertSettings = trpc.settings.upsert.useMutation({
    onSuccess: () => {
      utils.settings.get.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });
  const runDiscoveryNow = trpc.discovery.runNow.useMutation({
    onSuccess: () => {
      refetchDiscoveryStatus();
      utils.job.list.invalidate();
      utils.dashboard.stats.invalidate();
    },
  });

  const [saved, setSaved] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});

  useEffect(() => {
    if (settings) {
      setFormData({
        openaiApiKey: settings.openaiApiKey ?? "",
        anthropicApiKey: settings.anthropicApiKey ?? "",
        preferredAiModel: settings.preferredAiModel ?? "gpt4",
        targetRoles: settings.targetRoles ?? "",
        targetLocations: settings.targetLocations ?? "",
        minSalary: settings.minSalary ?? "",
        salaryCurrency: settings.salaryCurrency ?? "AUD",
        jobSources: settings.jobSources ?? "linkedin,indeed,seek",
        experienceLevel: settings.experienceLevel ?? "mid",
        autoAnalyze: settings.autoAnalyze ?? true,
        autoTailor: settings.autoTailor ?? false,
        dailyDigest: settings.dailyDigest ?? true,
        digestTime: settings.digestTime ?? "08:00",
        theme: settings.theme ?? "system",
        timezone: settings.timezone ?? "Australia/Sydney",
        discoveryEnabled: settings.discoveryEnabled ?? false,
        adzunaAppId: settings.adzunaAppId ?? "",
        adzunaAppKey: settings.adzunaAppKey ?? "",
        adzunaCountry: settings.adzunaCountry ?? "au",
        excludeKeywords: settings.excludeKeywords ?? "",
        maxJobAgeDays: settings.maxJobAgeDays ?? 7,
        matchThreshold: settings.matchThreshold ?? 60,
        autoAnalyzeResumeId: settings.autoAnalyzeResumeId ?? "",
        telegramBotToken: settings.telegramBotToken ?? "",
        telegramChatId: settings.telegramChatId ?? "",
      });
    }
  }, [settings]);

  const handleSave = () => {
    const data: any = {};
    if (formData.openaiApiKey) data.openaiApiKey = formData.openaiApiKey;
    if (formData.anthropicApiKey) data.anthropicApiKey = formData.anthropicApiKey;
    if (formData.preferredAiModel) data.preferredAiModel = formData.preferredAiModel;
    if (formData.targetRoles) data.targetRoles = formData.targetRoles;
    if (formData.targetLocations) data.targetLocations = formData.targetLocations;
    if (formData.minSalary) data.minSalary = Number(formData.minSalary);
    if (formData.salaryCurrency) data.salaryCurrency = formData.salaryCurrency;
    if (formData.jobSources) data.jobSources = formData.jobSources;
    if (formData.experienceLevel) data.experienceLevel = formData.experienceLevel;
    if (formData.autoAnalyze !== undefined) data.autoAnalyze = formData.autoAnalyze;
    if (formData.autoTailor !== undefined) data.autoTailor = formData.autoTailor;
    if (formData.dailyDigest !== undefined) data.dailyDigest = formData.dailyDigest;
    if (formData.digestTime) data.digestTime = formData.digestTime;
    if (formData.theme) data.theme = formData.theme;
    if (formData.timezone) data.timezone = formData.timezone;
    if (formData.discoveryEnabled !== undefined) data.discoveryEnabled = formData.discoveryEnabled;
    if (formData.adzunaAppId) data.adzunaAppId = formData.adzunaAppId;
    if (formData.adzunaAppKey) data.adzunaAppKey = formData.adzunaAppKey;
    if (formData.adzunaCountry) data.adzunaCountry = formData.adzunaCountry;
    if (formData.excludeKeywords) data.excludeKeywords = formData.excludeKeywords;
    if (formData.maxJobAgeDays) data.maxJobAgeDays = Number(formData.maxJobAgeDays);
    if (formData.matchThreshold !== undefined && formData.matchThreshold !== "")
      data.matchThreshold = Number(formData.matchThreshold);
    if (formData.autoAnalyzeResumeId) data.autoAnalyzeResumeId = Number(formData.autoAnalyzeResumeId);
    if (formData.telegramBotToken) data.telegramBotToken = formData.telegramBotToken;
    if (formData.telegramChatId) data.telegramChatId = formData.telegramChatId;

    upsertSettings.mutate(data);
  };

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure your preferences, AI models, and job search criteria
          </p>
        </div>
        <Button
          className="bg-gradient-to-r from-violet-600 to-indigo-600 shadow-lg shadow-violet-200"
          onClick={handleSave}
          disabled={upsertSettings.isPending}
        >
          {upsertSettings.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : saved ? (
            <CheckCircle className="h-4 w-4 mr-2" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {upsertSettings.isPending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </Button>
      </div>

      <Tabs defaultValue="ai">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="ai">
            <Sparkles className="h-4 w-4 mr-2" />
            AI Configuration
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Target className="h-4 w-4 mr-2" />
            Job Preferences
          </TabsTrigger>
          <TabsTrigger value="discovery">
            <Radar className="h-4 w-4 mr-2" />
            Job Discovery
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="general">
            <Globe className="h-4 w-4 mr-2" />
            General
          </TabsTrigger>
        </TabsList>

        {/* AI Configuration */}
        <TabsContent value="ai" className="space-y-4 mt-4">
          <Card className="border-violet-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-violet-500" />
                API Keys
              </CardTitle>
              <CardDescription>
                Add your own API keys for AI-powered features. Keys are stored securely.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="openaiApiKey">OpenAI API Key</Label>
                <Input
                  id="openaiApiKey"
                  type="password"
                  placeholder="sk-..."
                  value={formData.openaiApiKey ?? ""}
                  onChange={(e) => updateField("openaiApiKey", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Used for resume analysis, tailoring, and cover letter generation.
                </p>
              </div>
              <div>
                <Label htmlFor="anthropicApiKey">Anthropic (Claude) API Key</Label>
                <Input
                  id="anthropicApiKey"
                  type="password"
                  placeholder="sk-ant-..."
                  value={formData.anthropicApiKey ?? ""}
                  onChange={(e) => updateField("anthropicApiKey", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Alternative AI provider for analysis and generation.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                AI Model Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="preferredAiModel">Preferred AI Model</Label>
                <Select
                  value={formData.preferredAiModel ?? "gpt4"}
                  onValueChange={(v) => updateField("preferredAiModel", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt4">GPT-4 (Best Quality)</SelectItem>
                    <SelectItem value="gpt35">GPT-3.5 Turbo (Faster)</SelectItem>
                    <SelectItem value="claude">Claude (Long Context)</SelectItem>
                    <SelectItem value="claude_instant">Claude Instant (Faster)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm text-amber-700">
                    Currently using built-in AI analysis engine
                  </span>
                </div>
                <Badge variant="outline" className="bg-emerald-100 text-emerald-700 border-emerald-200">
                  Active
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Automation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Auto-Analyze Jobs</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically run AI analysis when a new job is added
                  </p>
                </div>
                <Switch
                  checked={formData.autoAnalyze ?? true}
                  onCheckedChange={(v) => updateField("autoAnalyze", v)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Auto-Tailor Resumes</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically generate tailored resumes for high-match jobs
                  </p>
                </div>
                <Switch
                  checked={formData.autoTailor ?? false}
                  onCheckedChange={(v) => updateField("autoTailor", v)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Job Preferences */}
        <TabsContent value="preferences" className="space-y-4 mt-4">
          <Card className="border-blue-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                Target Criteria
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="targetRoles">Target Roles (comma-separated)</Label>
                <Textarea
                  id="targetRoles"
                  placeholder="Business Analyst, Data Analyst, Product Manager..."
                  value={formData.targetRoles ?? ""}
                  onChange={(e) => updateField("targetRoles", e.target.value)}
                  rows={2}
                />
              </div>
              <div>
                <Label htmlFor="targetLocations">Target Locations (comma-separated)</Label>
                <Textarea
                  id="targetLocations"
                  placeholder="Sydney, Melbourne, Remote..."
                  value={formData.targetLocations ?? ""}
                  onChange={(e) => updateField("targetLocations", e.target.value)}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="minSalary">Minimum Salary</Label>
                  <Input
                    id="minSalary"
                    type="number"
                    placeholder="80000"
                    value={formData.minSalary ?? ""}
                    onChange={(e) => updateField("minSalary", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="salaryCurrency">Currency</Label>
                  <Select
                    value={formData.salaryCurrency ?? "AUD"}
                    onValueChange={(v) => updateField("salaryCurrency", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                      <SelectItem value="USD">USD - US Dollar</SelectItem>
                      <SelectItem value="EUR">EUR - Euro</SelectItem>
                      <SelectItem value="GBP">GBP - British Pound</SelectItem>
                      <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="experienceLevel">Experience Level</Label>
                <Select
                  value={formData.experienceLevel ?? "mid"}
                  onValueChange={(v) => updateField("experienceLevel", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entry Level (0-2 years)</SelectItem>
                    <SelectItem value="mid">Mid Level (3-5 years)</SelectItem>
                    <SelectItem value="senior">Senior Level (5+ years)</SelectItem>
                    <SelectItem value="lead">Lead / Principal</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="jobSources">Job Sources (comma-separated)</Label>
                <Input
                  id="jobSources"
                  placeholder="linkedin, indeed, seek, glassdoor"
                  value={formData.jobSources ?? ""}
                  onChange={(e) => updateField("jobSources", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Informational only for now - the Job Discovery tab below is what actually pulls
                  jobs in automatically (via Adzuna).
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Job Discovery */}
        <TabsContent value="discovery" className="space-y-4 mt-4">
          <Card className="border-sky-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radar className="h-5 w-5 text-sky-500" />
                Automatic Discovery
              </CardTitle>
              <CardDescription>
                Pulls new jobs matching your Target Roles + Target Locations (above) on a
                schedule, scores them against a resume, and optionally auto-tailors + notifies
                you. Uses{" "}
                <a
                  href="https://developer.adzuna.com/signup"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Adzuna's job search API
                </a>{" "}
                - free to register, and the only source wired up here since it's an official API
                (unlike scraping LinkedIn/SEEK, which risks getting your account banned).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Enable Automatic Discovery</Label>
                  <p className="text-xs text-muted-foreground">
                    Runs on a schedule (every few hours) once deployed
                  </p>
                </div>
                <Switch
                  checked={formData.discoveryEnabled ?? false}
                  onCheckedChange={(v) => updateField("discoveryEnabled", v)}
                />
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="adzunaAppId">Adzuna App ID</Label>
                  <Input
                    id="adzunaAppId"
                    value={formData.adzunaAppId ?? ""}
                    onChange={(e) => updateField("adzunaAppId", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="adzunaAppKey">Adzuna App Key</Label>
                  <Input
                    id="adzunaAppKey"
                    type="password"
                    value={formData.adzunaAppKey ?? ""}
                    onChange={(e) => updateField("adzunaAppKey", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="excludeKeywords">Exclude Keywords (comma-separated)</Label>
                <Textarea
                  id="excludeKeywords"
                  placeholder="senior, 10+ years, security clearance..."
                  value={formData.excludeKeywords ?? ""}
                  onChange={(e) => updateField("excludeKeywords", e.target.value)}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="maxJobAgeDays">Max Posting Age (days)</Label>
                  <Input
                    id="maxJobAgeDays"
                    type="number"
                    value={formData.maxJobAgeDays ?? 7}
                    onChange={(e) => updateField("maxJobAgeDays", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="matchThreshold">Match Threshold (%)</Label>
                  <Input
                    id="matchThreshold"
                    type="number"
                    min={0}
                    max={100}
                    value={formData.matchThreshold ?? 60}
                    onChange={(e) => updateField("matchThreshold", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Jobs scoring at or above this get auto-tailored + notified
                  </p>
                </div>
              </div>
              <div>
                <Label htmlFor="autoAnalyzeResumeId">Score New Jobs Against</Label>
                <Select
                  value={formData.autoAnalyzeResumeId ? String(formData.autoAnalyzeResumeId) : "auto"}
                  onValueChange={(v) => updateField("autoAnalyzeResumeId", v === "auto" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Most recently updated master resume</SelectItem>
                    {masterResumes?.items.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className={discoveryStatus?.adzunaConfigured ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}>
                  Adzuna {discoveryStatus?.adzunaConfigured ? "configured" : "not configured"}
                </Badge>
                <Badge variant="outline" className={discoveryStatus?.telegramConfigured ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-600 border-slate-200"}>
                  Telegram {discoveryStatus?.telegramConfigured ? "configured" : "optional - not set"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Last run:{" "}
                {discoveryStatus?.lastDiscoveryRunAt
                  ? new Date(discoveryStatus.lastDiscoveryRunAt).toLocaleString()
                  : "never"}
              </p>
              <Button
                variant="outline"
                onClick={() => runDiscoveryNow.mutate()}
                disabled={runDiscoveryNow.isPending}
              >
                {runDiscoveryNow.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <PlayCircle className="h-4 w-4 mr-2" />
                )}
                {runDiscoveryNow.isPending ? "Running..." : "Run Discovery Now"}
              </Button>
              {runDiscoveryNow.data && (
                <div className="text-sm p-3 rounded-lg bg-muted">
                  {runDiscoveryNow.data.ran ? (
                    <span>
                      Found {runDiscoveryNow.data.jobsFound}, added{" "}
                      {runDiscoveryNow.data.jobsInserted} new, analyzed{" "}
                      {runDiscoveryNow.data.jobsAnalyzed}, tailored{" "}
                      {runDiscoveryNow.data.jobsTailored}
                      {runDiscoveryNow.data.notified ? ", sent Telegram digest" : ""}.
                    </span>
                  ) : (
                    <span className="text-amber-700">{runDiscoveryNow.data.reason}</span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-4 mt-4">
          <Card className="border-emerald-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-emerald-500" />
                Daily Digest
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Enable Daily Digest</Label>
                  <p className="text-xs text-muted-foreground">
                    Receive a daily summary of new jobs, applications, and upcoming interviews
                  </p>
                </div>
                <Switch
                  checked={formData.dailyDigest ?? true}
                  onCheckedChange={(v) => updateField("dailyDigest", v)}
                />
              </div>
              <Separator />
              <div>
                <Label htmlFor="digestTime">Digest Time</Label>
                <Input
                  id="digestTime"
                  type="time"
                  value={formData.digestTime ?? "08:00"}
                  onChange={(e) => updateField("digestTime", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  High-match jobs are actually sent as soon as Discovery finds them (not held
                  until this exact time) - this just needs the toggle above turned on.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-sky-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-sky-500" />
                Telegram
              </CardTitle>
              <CardDescription>
                Message @BotFather on Telegram to create a bot and get a token. Message your new
                bot once, then visit https://api.telegram.org/bot&lt;token&gt;/getUpdates to find
                your chat_id.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="telegramBotToken">Bot Token</Label>
                <Input
                  id="telegramBotToken"
                  type="password"
                  placeholder="123456:ABC-..."
                  value={formData.telegramBotToken ?? ""}
                  onChange={(e) => updateField("telegramBotToken", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="telegramChatId">Chat ID</Label>
                <Input
                  id="telegramChatId"
                  value={formData.telegramChatId ?? ""}
                  onChange={(e) => updateField("telegramChatId", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* General */}
        <TabsContent value="general" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-cyan-500" />
                Regional Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone ?? "Australia/Sydney"}
                  onValueChange={(v) => updateField("timezone", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Australia/Sydney">Australia/Sydney</SelectItem>
                    <SelectItem value="Australia/Melbourne">Australia/Melbourne</SelectItem>
                    <SelectItem value="Australia/Brisbane">Australia/Brisbane</SelectItem>
                    <SelectItem value="Australia/Perth">Australia/Perth</SelectItem>
                    <SelectItem value="Pacific/Auckland">New Zealand/Auckland</SelectItem>
                    <SelectItem value="America/New_York">US/Eastern</SelectItem>
                    <SelectItem value="America/Los_Angeles">US/Pacific</SelectItem>
                    <SelectItem value="Europe/London">UK/London</SelectItem>
                    <SelectItem value="Asia/Singapore">Singapore</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="theme">Theme</Label>
                <Select
                  value={formData.theme ?? "system"}
                  onValueChange={(v) => updateField("theme", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
