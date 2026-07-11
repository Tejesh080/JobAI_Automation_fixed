import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Layers,
  ChevronRight,
  Calendar,
  User,
  Phone,
  Mail,
  ArrowRight,
  StickyNote,
} from "lucide-react";
import { Link } from "react-router";

const pipelineStages = [
  { id: "found", label: "Found", color: "bg-gray-100 text-gray-700 border-gray-200" },
  { id: "resume_generated", label: "Resume Ready", color: "bg-violet-100 text-violet-700 border-violet-200" },
  { id: "applied", label: "Applied", color: "bg-blue-100 text-blue-700 border-blue-200" },
  { id: "phone_screen", label: "Phone Screen", color: "bg-cyan-100 text-cyan-700 border-cyan-200" },
  { id: "interview_1", label: "1st Interview", color: "bg-amber-100 text-amber-700 border-amber-200" },
  { id: "interview_2", label: "2nd Interview", color: "bg-orange-100 text-orange-700 border-orange-200" },
  { id: "interview_3", label: "3rd Interview", color: "bg-rose-100 text-rose-700 border-rose-200" },
  { id: "assessment", label: "Assessment", color: "bg-pink-100 text-pink-700 border-pink-200" },
  { id: "offer", label: "Offer", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  { id: "negotiating", label: "Negotiating", color: "bg-teal-100 text-teal-700 border-teal-200" },
  { id: "accepted", label: "Accepted", color: "bg-green-100 text-green-700 border-green-200" },
  { id: "rejected", label: "Rejected", color: "bg-red-100 text-red-700 border-red-200" },
  { id: "withdrawn", label: "Withdrawn", color: "bg-slate-100 text-slate-700 border-slate-200" },
  { id: "archived", label: "Archived", color: "bg-zinc-100 text-zinc-700 border-zinc-200" },
];

export default function Applications() {
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [selectedApp, setSelectedApp] = useState<number | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const { data: applications, isLoading, refetch } = trpc.application.list.useQuery({ limit: 100 });
  const { data: pipelineStats } = trpc.application.pipelineStats.useQuery();
  const utils = trpc.useUtils();

  const updateStatus = trpc.application.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
      utils.application.pipelineStats.invalidate();
    },
  });

  const updateApp = trpc.application.update.useMutation({
    onSuccess: () => {
      refetch();
      setEditOpen(false);
    },
  });

  const handleStatusChange = (appId: number, newStatus: string) => {
    updateStatus.mutate({ id: appId, status: newStatus as any });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedApp) return;
    const form = new FormData(e.currentTarget);
    updateApp.mutate({
      id: selectedApp,
      notes: form.get("notes") as string,
      contactName: form.get("contactName") as string,
      contactEmail: form.get("contactEmail") as string,
      contactPhone: form.get("contactPhone") as string,
    });
  };

  const selectedApplication = applications?.items.find((a) => a.id === selectedApp);

  // Group applications by status
  const appsByStatus: Record<string, any[]> = {};
  pipelineStages.forEach((stage) => {
    appsByStatus[stage.id] = applications?.items?.filter((a) => a.status === stage.id) ?? [];
  });

  if (isLoading) {
    return <ApplicationsSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Applications
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your job applications through the entire pipeline
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={view} onValueChange={(v) => setView(v as "kanban" | "list")}>
            <SelectTrigger className="w-32">
              <Layers className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="kanban">Kanban</SelectItem>
              <SelectItem value="list">List</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Pipeline Stats */}
      <div className="flex flex-wrap gap-2">
        {pipelineStages.slice(0, 9).map((stage) => {
          const count = pipelineStats?.byStatus?.find((s) => s.status === stage.id)?.count ?? 0;
          if (count === 0) return null;
          return (
            <Badge key={stage.id} variant="outline" className={stage.color}>
              {stage.label}: {count}
            </Badge>
          );
        })}
      </div>

      {/* Kanban View */}
      {view === "kanban" && (
        <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4">
          {pipelineStages.filter((s) => s.id !== "archived" && s.id !== "withdrawn").map((stage) => (
            <div key={stage.id} className="flex-shrink-0 w-72">
              <div className={`p-2 rounded-lg mb-2 ${stage.color} border`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{stage.label}</span>
                  <Badge variant="outline" className={`${stage.color} text-xs`}>
                    {appsByStatus[stage.id]?.length ?? 0}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                {(appsByStatus[stage.id] ?? []).map((app) => (
                  <Dialog key={app.id} open={selectedApp === app.id && editOpen} onOpenChange={(o) => { setEditOpen(o); if (!o) setSelectedApp(null); }}>
                    <DialogTrigger asChild>
                      <Card
                        className="cursor-pointer hover:shadow-md transition-all border-transparent hover:border-violet-200"
                        onClick={() => { setSelectedApp(app.id); }}
                      >
                        <CardContent className="p-3">
                          <p className="text-sm font-medium line-clamp-2">{app.job?.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">{app.job?.companyName}</p>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            {app.appliedAt && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(app.appliedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          {/* Quick actions */}
                          <div className="flex gap-1 mt-2">
                            {getNextStages(stage.id).map((nextStage) => (
                              <Button
                                key={nextStage.id}
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStatusChange(app.id, nextStage.id);
                                }}
                              >
                                {nextStage.label}
                                <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Application Details</DialogTitle>
                      </DialogHeader>
                      {selectedApplication && (
                        <div className="space-y-4">
                          <div>
                            <Link to={`/jobs/${selectedApplication.jobId}`} className="text-lg font-semibold hover:text-violet-700 transition-colors">
                              {selectedApplication.job?.title}
                            </Link>
                            <p className="text-sm text-muted-foreground">{selectedApplication.job?.companyName}</p>
                          </div>
                          <Separator />
                          <div className="flex flex-wrap gap-2">
                            {pipelineStages.map((s) => (
                              <Button
                                key={s.id}
                                variant={selectedApplication.status === s.id ? "default" : "outline"}
                                size="sm"
                                onClick={() => handleStatusChange(selectedApplication.id, s.id)}
                                className={selectedApplication.status === s.id ? "bg-violet-600" : ""}
                              >
                                {s.label}
                              </Button>
                            ))}
                          </div>
                          <form onSubmit={handleUpdate} className="space-y-3">
                            <div>
                              <Label>Notes</Label>
                              <Textarea name="notes" defaultValue={selectedApplication.notes ?? ""} rows={3} />
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <Label className="flex items-center gap-1"><User className="h-3 w-3" /> Contact</Label>
                                <Input name="contactName" defaultValue={selectedApplication.contactName ?? ""} />
                              </div>
                              <div>
                                <Label className="flex items-center gap-1"><Mail className="h-3 w-3" /> Email</Label>
                                <Input name="contactEmail" defaultValue={selectedApplication.contactEmail ?? ""} />
                              </div>
                              <div>
                                <Label className="flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</Label>
                                <Input name="contactPhone" defaultValue={selectedApplication.contactPhone ?? ""} />
                              </div>
                            </div>
                            <Button type="submit" className="w-full" disabled={updateApp.isPending}>
                              {updateApp.isPending ? "Saving..." : "Save Changes"}
                            </Button>
                          </form>
                          <Link to={`/interview-prep?jobId=${selectedApplication.jobId}&applicationId=${selectedApplication.id}`}>
                            <Button variant="outline" className="w-full mt-2">
                              <StickyNote className="h-4 w-4 mr-2" />
                              Interview Prep
                            </Button>
                          </Link>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                ))}
                {(appsByStatus[stage.id] ?? []).length === 0 && (
                  <div className="text-center py-6 text-xs text-muted-foreground border border-dashed rounded-lg">
                    No applications
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {view === "list" && (
        <div className="space-y-2">
          {(applications?.items ?? []).length === 0 && (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Layers className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">No applications yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Start applying to jobs and track your progress here.
                </p>
                <Link to="/jobs">
                  <Button className="mt-4 bg-gradient-to-r from-violet-600 to-indigo-600">
                    Browse Jobs
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
          {(applications?.items ?? []).map((app) => (
            <Card key={app.id} className="hover:shadow-md transition-all">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link to={`/jobs/${app.jobId}`} className="font-semibold hover:text-violet-700 transition-colors">
                        {app.job?.title}
                      </Link>
                      <span className="text-muted-foreground">-</span>
                      <span className="text-muted-foreground">{app.job?.companyName}</span>
                      <Badge variant="outline" className={pipelineStages.find((s) => s.id === app.status)?.color}>
                        {pipelineStages.find((s) => s.id === app.status)?.label || app.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      {app.appliedAt && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Applied: {new Date(app.appliedAt).toLocaleDateString()}
                        </span>
                      )}
                      {app.contactName && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {app.contactName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {getNextStages(app.status).slice(0, 2).map((next) => (
                      <Button
                        key={next.id}
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleStatusChange(app.id, next.id)}
                      >
                        {next.label}
                        <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function getNextStages(currentStatus: string): Array<{ id: string; label: string }> {
  const flow: Record<string, string[]> = {
    found: ["resume_generated", "applied", "archived"],
    resume_generated: ["applied", "archived"],
    applied: ["phone_screen", "rejected", "withdrawn"],
    phone_screen: ["interview_1", "rejected", "withdrawn"],
    interview_1: ["interview_2", "assessment", "offer", "rejected"],
    interview_2: ["interview_3", "assessment", "offer", "rejected"],
    interview_3: ["assessment", "offer", "rejected"],
    assessment: ["offer", "rejected"],
    offer: ["negotiating", "accepted", "rejected"],
    negotiating: ["accepted", "rejected"],
    rejected: ["archived"],
    withdrawn: ["archived"],
    accepted: ["archived"],
    archived: ["found"],
  };
  const nextIds = flow[currentStatus] ?? [];
  return nextIds.map((id) => ({
    id,
    label: pipelineStages.find((s) => s.id === id)?.label || id,
  }));
}

function ApplicationsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="flex gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-96 w-72 flex-shrink-0" />
        ))}
      </div>
    </div>
  );
}
