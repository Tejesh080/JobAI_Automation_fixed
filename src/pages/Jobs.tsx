import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Plus,
  MapPin,
  DollarSign,
  ExternalLink,
  Sparkles,
  Filter,
  Building2,
  Briefcase,
} from "lucide-react";
import { Link } from "react-router";

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200",
  saved: "bg-violet-100 text-violet-700 border-violet-200",
  applied: "bg-emerald-100 text-emerald-700 border-emerald-200",
  interview: "bg-amber-100 text-amber-700 border-amber-200",
  offer: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  archived: "bg-gray-100 text-gray-700 border-gray-200",
};

const workplaceLabels: Record<string, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

export default function Jobs() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"created_at" | "match_score" | "salary_max">("created_at");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  const { data, isLoading, refetch } = trpc.job.list.useQuery({
    search: search || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    sortBy,
    sortOrder: "desc",
    page,
    limit: 20,
  });

  const createJob = trpc.job.create.useMutation({
    onSuccess: () => {
      refetch();
      setAddOpen(false);
    },
  });

  const handleAddJob = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createJob.mutate({
      title: form.get("title") as string,
      companyName: form.get("companyName") as string,
      location: form.get("location") as string,
      workplaceType: (form.get("workplaceType") as "remote" | "hybrid" | "onsite") || undefined,
      jobType: (form.get("jobType") as "full_time" | "part_time" | "contract" | "internship" | "freelance") || undefined,
      salaryMin: form.get("salaryMin") ? Number(form.get("salaryMin")) : undefined,
      salaryMax: form.get("salaryMax") ? Number(form.get("salaryMax")) : undefined,
      description: form.get("description") as string,
      requirements: form.get("requirements") as string,
      url: form.get("url") as string,
      source: "manual",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Jobs
          </h1>
          <p className="text-muted-foreground mt-1">
            Browse, filter, and manage your job opportunities
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-lg shadow-violet-200">
              <Plus className="h-4 w-4 mr-2" />
              Add Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-violet-500" />
                Add New Job
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="title">Job Title *</Label>
                  <Input id="title" name="title" required placeholder="e.g., Senior Business Analyst" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="companyName">Company *</Label>
                  <Input id="companyName" name="companyName" required placeholder="e.g., Atlassian" />
                </div>
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" name="location" placeholder="e.g., Sydney, Australia" />
                </div>
                <div>
                  <Label htmlFor="workplaceType">Workplace Type</Label>
                  <Select name="workplaceType">
                    <SelectTrigger>
                      <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="remote">Remote</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="salaryMin">Min Salary</Label>
                  <Input id="salaryMin" name="salaryMin" type="number" placeholder="e.g., 80000" />
                </div>
                <div>
                  <Label htmlFor="salaryMax">Max Salary</Label>
                  <Input id="salaryMax" name="salaryMax" type="number" placeholder="e.g., 120000" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="url">Job URL *</Label>
                  <Input id="url" name="url" type="url" required placeholder="https://..." />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea id="description" name="description" required rows={4} placeholder="Paste the job description here..." />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="requirements">Requirements</Label>
                  <Textarea id="requirements" name="requirements" rows={3} placeholder="Key requirements..." />
                </div>
              </div>
              <Button type="submit" className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" disabled={createJob.isPending}>
                {createJob.isPending ? "Adding..." : "Add Job"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="border-violet-100">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search jobs, companies, descriptions..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-36">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="saved">Saved</SelectItem>
                  <SelectItem value="applied">Applied</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                <SelectTrigger className="w-36">
                  <Sparkles className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Date Added</SelectItem>
                  <SelectItem value="match_score">Match Score</SelectItem>
                  <SelectItem value="salary_max">Salary</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Job List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (data?.items ?? []).length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No jobs found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Start by adding your first job. Paste the job URL and description to get AI-powered analysis.
            </p>
            <Button
              className="mt-4 bg-gradient-to-r from-violet-600 to-indigo-600"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Job
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {(data?.items ?? []).map((job) => (
              <Link to={`/jobs/${job.id}`} key={job.id}>
                <Card className="hover:shadow-lg hover:shadow-violet-100/50 transition-all duration-300 cursor-pointer group border-transparent hover:border-violet-200">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-semibold group-hover:text-violet-700 transition-colors">
                            {job.title}
                          </h3>
                          <Badge variant="outline" className={statusColors[job.status] || ""}>
                            {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                          </Badge>
                          {job.matchScore !== null && job.matchScore > 0 && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                              <Sparkles className="h-3 w-3 mr-1" />
                              {job.matchScore}% match
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            {job.companyName}
                          </span>
                          {job.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {job.location}
                            </span>
                          )}
                          {job.workplaceType && (
                            <span>{workplaceLabels[job.workplaceType] || job.workplaceType}</span>
                          )}
                          {(job.salaryMin || job.salaryMax) && (
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3.5 w-3.5" />
                              {job.salaryMin ? `$${job.salaryMin.toLocaleString()}` : ""}
                              {job.salaryMin && job.salaryMax ? " - " : ""}
                              {job.salaryMax ? `$${job.salaryMax.toLocaleString()}` : ""}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {job.description}
                        </p>
                        {job.skills && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {job.skills.split(",").slice(0, 6).map((skill) => (
                              <Badge key={skill} variant="secondary" className="text-xs">
                                {skill.trim()}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0">
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-violet-600">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
