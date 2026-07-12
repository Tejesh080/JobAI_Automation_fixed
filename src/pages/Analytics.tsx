import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  Target,
  Briefcase,
  Layers,
  Sparkles,
} from "lucide-react";

const COLORS = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

const statusLabels: Record<string, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  archived: "Archived",
};

const appStatusLabels: Record<string, string> = {
  found: "Found",
  resume_generated: "Resume Ready",
  applied: "Applied",
  phone_screen: "Phone Screen",
  interview_1: "1st Interview",
  interview_2: "2nd Interview",
  interview_3: "3rd Interview",
  assessment: "Assessment",
  offer: "Offer",
  negotiating: "Negotiating",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  archived: "Archived",
};

export default function Analytics() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  const jobStatusData = stats?.jobsByStatus?.map((s) => ({
    name: statusLabels[s.status] || s.status,
    value: s.count,
  })) ?? [];

  const appStatusData = stats?.applicationsByStatus?.map((s) => ({
    name: appStatusLabels[s.status] || s.status,
    value: s.count,
  })) ?? [];

  const sourceData = stats?.jobsBySource?.map((s) => ({
    name: s.source.charAt(0).toUpperCase() + s.source.slice(1),
    value: s.count,
  })) ?? [];

  // Conversion funnel data
  const funnelData = [
    { stage: "Jobs Found", count: stats?.totals.jobs ?? 0 },
    { stage: "Applied", count: stats?.applicationsByStatus?.find((s) => s.status === "applied")?.count ?? 0 },
    { stage: "Phone Screen", count: stats?.applicationsByStatus?.find((s) => s.status === "phone_screen")?.count ?? 0 },
    { stage: "Interviews", count: stats?.applicationsByStatus?.filter((s) => ["interview_1", "interview_2", "interview_3"].includes(s.status)).reduce((sum, s) => sum + s.count, 0) ?? 0 },
    { stage: "Offers", count: stats?.applicationsByStatus?.filter((s) => ["offer", "negotiating"].includes(s.status)).reduce((sum, s) => sum + s.count, 0) ?? 0 },
    { stage: "Accepted", count: stats?.applicationsByStatus?.find((s) => s.status === "accepted")?.count ?? 0 },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
          Analytics
        </h1>
        <p className="text-muted-foreground mt-1">
          Insights and trends from your job search
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Jobs"
          value={stats?.totals.jobs ?? 0}
          icon={Briefcase}
          color="text-violet-600"
          bgColor="bg-violet-50"
        />
        <SummaryCard
          title="Applications"
          value={stats?.totals.applications ?? 0}
          icon={Layers}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
        <SummaryCard
          title="Avg Match Score"
          value={`${(stats as any)?.averageMatchScore ?? 0}%`}
          icon={Target}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
        />
        <SummaryCard
          title="Avg Salary Range"
          value={`$${((stats?.salaryStats.averageMin ?? 0) + (stats?.salaryStats.averageMax ?? 0) / 2).toLocaleString()}`}
          icon={TrendingUp}
          color="text-amber-600"
          bgColor="bg-amber-50"
        />
      </div>

      {/* Conversion Funnel */}
      <Card className="border-violet-100">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-violet-500" />
            Application Funnel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={funnelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis dataKey="stage" type="category" tick={{ fontSize: 12 }} width={100} />
              <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Job Status Distribution */}
        <Card className="border-blue-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-blue-500" />
              Job Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={jobStatusData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {jobStatusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Application Pipeline */}
        <Card className="border-emerald-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-500" />
              Application Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={appStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
                <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Jobs by Source */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Jobs by Source
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
                <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Salary Distribution */}
        <Card className="border-cyan-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-cyan-500" />
              Salary Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Average Minimum</span>
                <span className="font-semibold">${(stats?.salaryStats.averageMin ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Average Maximum</span>
                <span className="font-semibold">${(stats?.salaryStats.averageMax ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Highest Salary</span>
                <span className="font-semibold text-emerald-600">${(stats?.salaryStats.highest ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Jobs with Salary Data</span>
                <span className="font-semibold">{stats?.salaryStats.count ?? 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Matches Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4 text-violet-500" />
            Top Matching Jobs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(stats?.topMatches ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No analyzed jobs yet. Run AI analysis on jobs to see match scores.
              </p>
            )}
            {(stats?.topMatches ?? []).slice(0, 10).map((job, index) => (
              <div
                key={job.id}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <span className="text-lg font-bold text-muted-foreground w-8">#{index + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{job.title}</p>
                  <p className="text-xs text-muted-foreground">{job.companyName}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <Progress value={job.matchScore ?? 0} className="w-24 h-2" />
                  <Badge
                    variant="outline"
                    className={
                      (job.matchScore ?? 0) >= 70
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                        : (job.matchScore ?? 0) >= 50
                        ? "bg-amber-100 text-amber-700 border-amber-200"
                        : "bg-red-100 text-red-700 border-red-200"
                    }
                  >
                    {job.matchScore ?? 0}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  color,
  bgColor,
}: {
  title: string;
  value: number | string;
  icon: any;
  color: string;
  bgColor: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg ${bgColor} flex items-center justify-center`}>
            <Icon className={`h-5 w-5 ${color}`} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}
