import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Briefcase,
  Layers,
  FileText,
  Mail,
  TrendingUp,
  DollarSign,
  Target,
  Clock,
  ArrowRight,
  Sparkles,
  Zap,
  Eye,
} from "lucide-react";
import { Link } from "react-router";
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

const COLORS = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444"];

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

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();
  const { data: digest } = trpc.dashboard.dailyDigest.useQuery();

  if (isLoading) {
    return <DashboardSkeleton />;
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Your job search command center — overview of all activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-violet-50 text-violet-700 border-violet-200">
            <Clock className="h-3 w-3 mr-1" />
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </Badge>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Jobs"
          value={stats?.totals.jobs ?? 0}
          icon={Briefcase}
          color="from-violet-500 to-purple-600"
          link="/jobs"
        />
        <StatCard
          title="Applications"
          value={stats?.totals.applications ?? 0}
          icon={Layers}
          color="from-blue-500 to-cyan-500"
          link="/applications"
        />
        <StatCard
          title="Resumes"
          value={stats?.totals.resumes ?? 0}
          icon={FileText}
          color="from-emerald-500 to-teal-500"
          link="/resumes"
        />
        <StatCard
          title="Cover Letters"
          value={stats?.totals.coverLetters ?? 0}
          icon={Mail}
          color="from-amber-500 to-orange-500"
          link="/resumes"
        />
      </div>

      {/* Match Score & Salary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1 border-violet-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="h-4 w-4 text-violet-500" />
              Average Match Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-violet-700">
                {(stats as any)?.averageMatchScore ?? 0}%
              </div>
              <div className="flex-1">
                <Progress value={(stats as any)?.averageMatchScore ?? 0} className="h-3" />
                <p className="text-xs text-muted-foreground mt-2">
                  Across {stats?.totals.jobs ?? 0} analyzed jobs
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-blue-500" />
              Salary Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Avg. Range</span>
              <span className="font-semibold">
                ${(stats?.salaryStats.averageMin ?? 0).toLocaleString()} - ${(stats?.salaryStats.averageMax ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Highest</span>
              <span className="font-semibold text-emerald-600">
                ${(stats?.salaryStats.highest ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Jobs with salary data</span>
              <span className="font-semibold">{stats?.salaryStats.count ?? 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-emerald-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to="/jobs">
              <Button variant="outline" className="w-full justify-between hover:bg-violet-50 hover:border-violet-200">
                <span className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-violet-500" />
                  Browse Jobs
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/applications">
              <Button variant="outline" className="w-full justify-between hover:bg-blue-50 hover:border-blue-200">
                <span className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-500" />
                  Track Applications
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/resumes">
              <Button variant="outline" className="w-full justify-between hover:bg-emerald-50 hover:border-emerald-200">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-500" />
                  Manage Resumes
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Job Status Distribution */}
        <Card className="border-violet-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-violet-500" />
              Job Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={jobStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
                />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Application Pipeline */}
        <Card className="border-blue-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-500" />
              Application Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={appStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {appStatusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {appStatusData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-xs text-muted-foreground">{entry.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Source Distribution & Top Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-emerald-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-emerald-500" />
              Jobs by Source
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sourceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }} />
                <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Matches */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Top Matching Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.topMatches ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No analyzed jobs yet. Add jobs and run AI analysis to see matches.
                </p>
              )}
              {(stats?.topMatches ?? []).slice(0, 5).map((job) => (
                <Link to={`/jobs/${job.id}`} key={job.id}>
                  <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-violet-700 transition-colors">
                        {job.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{job.companyName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={job.matchScore ?? 0} className="w-16 h-2" />
                      <span className="text-xs font-semibold w-8 text-right">{job.matchScore ?? 0}%</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="border-gray-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-500" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(stats?.recentActivities ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No activity yet. Start by adding jobs to your tracker.
              </p>
            )}
            {(stats?.recentActivities ?? []).slice(0, 10).map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 py-2">
                <div className="h-2 w-2 rounded-full bg-violet-400 mt-2 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{activity.title}</p>
                  {activity.description && (
                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {new Date(activity.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Daily Digest Preview */}
      {digest && (
        <Card className="border-gradient-to-r from-violet-100 to-indigo-100 bg-gradient-to-br from-violet-50/50 to-indigo-50/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" />
              Daily Digest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-violet-700">{digest.newJobsCount}</p>
                <p className="text-xs text-muted-foreground">New Jobs</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-blue-700">{digest.recentApplications.length}</p>
                <p className="text-xs text-muted-foreground">Recent Applications</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-emerald-700">{digest.pendingInterviews.length}</p>
                <p className="text-xs text-muted-foreground">Pending Interviews</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-amber-700">{digest.topMatches.length}</p>
                <p className="text-xs text-muted-foreground">Top Matches</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  link,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  link: string;
}) {
  return (
    <Link to={link}>
      <Card className="hover:shadow-lg hover:shadow-violet-100/50 transition-all duration-300 cursor-pointer group border-transparent hover:border-violet-200">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-3xl font-bold group-hover:text-violet-700 transition-colors">{value}</p>
            </div>
            <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
              <Icon className="h-6 w-6 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
