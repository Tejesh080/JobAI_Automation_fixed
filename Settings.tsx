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
} from "lucide-react";

export default function SettingsPage() {
  const { data: settings } = trpc.settings.get.useQuery();
  const utils = trpc.useUtils();
  const upsertSettings = trpc.settings.upsert.useMutation({
    onSuccess: () => {
      utils.settings.get.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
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
              </div>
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
