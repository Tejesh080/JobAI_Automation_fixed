import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText,
  Plus,
  Sparkles,
  Star,
  Building2,
  CheckCircle,
  Trash2,
  Edit,
} from "lucide-react";

export default function Resumes() {
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [tab, setTab] = useState("master");

  const { data: masterResumes, isLoading: masterLoading, refetch } = trpc.resume.list.useQuery({ type: "master" });
  const { data: tailoredResumes, isLoading: tailoredLoading } = trpc.resume.list.useQuery({ type: "tailored" });

  const createResume = trpc.resume.create.useMutation({
    onSuccess: () => { refetch(); setAddOpen(false); },
  });

  const updateResume = trpc.resume.update.useMutation({
    onSuccess: () => { refetch(); setEditId(null); },
  });

  const deleteResume = trpc.resume.delete.useMutation({
    onSuccess: () => refetch(),
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createResume.mutate({
      name: form.get("name") as string,
      type: tab === "master" ? "master" : "tailored",
      content: form.get("content") as string,
      skills: form.get("skills") as string,
      experience: form.get("experience") as string,
      education: form.get("education") as string,
      certifications: form.get("certifications") as string,
      targetCompany: tab === "tailored" ? (form.get("targetCompany") as string) : undefined,
      targetRole: tab === "tailored" ? (form.get("targetRole") as string) : undefined,
    });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editId) return;
    const form = new FormData(e.currentTarget);
    updateResume.mutate({
      id: editId,
      name: form.get("name") as string,
      content: form.get("content") as string,
      skills: form.get("skills") as string,
    });
  };

  const editResume = masterResumes?.items.find((r) => r.id === editId) ?? tailoredResumes?.items.find((r) => r.id === editId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
            Resumes
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your master resume and AI-tailored versions
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-violet-600 to-indigo-600 shadow-lg shadow-violet-200">
              <Plus className="h-4 w-4 mr-2" />
              Add Resume
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-violet-500" />
                Add New Resume
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input id="name" name="name" required placeholder="e.g., Master Resume 2024" />
              </div>
              <div>
                <Label htmlFor="content">Resume Content *</Label>
                <Textarea id="content" name="content" required rows={8} placeholder="Paste your full resume content here..." />
              </div>
              <div>
                <Label htmlFor="skills">Skills (comma-separated)</Label>
                <Input id="skills" name="skills" placeholder="Python, SQL, Excel, Tableau..." />
              </div>
              <div>
                <Label htmlFor="experience">Experience Summary</Label>
                <Textarea id="experience" name="experience" rows={3} placeholder="Brief summary of your work experience..." />
              </div>
              <div>
                <Label htmlFor="education">Education</Label>
                <Textarea id="education" name="education" rows={2} placeholder="Your educational background..." />
              </div>
              <div>
                <Label htmlFor="certifications">Certifications</Label>
                <Input id="certifications" name="certifications" placeholder="AWS Certified, PMP, etc." />
              </div>
              {tab === "tailored" && (
                <>
                  <div>
                    <Label htmlFor="targetCompany">Target Company</Label>
                    <Input id="targetCompany" name="targetCompany" placeholder="e.g., Atlassian" />
                  </div>
                  <div>
                    <Label htmlFor="targetRole">Target Role</Label>
                    <Input id="targetRole" name="targetRole" placeholder="e.g., Senior Business Analyst" />
                  </div>
                </>
              )}
              <Button type="submit" className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" disabled={createResume.isPending}>
                {createResume.isPending ? "Creating..." : "Create Resume"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="master">
            <Star className="h-4 w-4 mr-2" />
            Master Resumes ({masterResumes?.total ?? 0})
          </TabsTrigger>
          <TabsTrigger value="tailored">
            <Sparkles className="h-4 w-4 mr-2" />
            Tailored ({tailoredResumes?.total ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="master" className="mt-4 space-y-4">
          {masterLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : (masterResumes?.items ?? []).length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Star className="h-12 w-12 text-violet-400 mb-4" />
                <h3 className="text-lg font-semibold">No Master Resume</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                  Add your master resume to enable AI-powered job matching, resume tailoring, and cover letter generation.
                </p>
                <Button className="mt-4 bg-gradient-to-r from-violet-600 to-indigo-600" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Master Resume
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(masterResumes?.items ?? []).map((resume) => (
                <ResumeCard
                  key={resume.id}
                  resume={resume}
                  onEdit={() => setEditId(resume.id)}
                  onDelete={() => deleteResume.mutate({ id: resume.id })}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="tailored" className="mt-4 space-y-4">
          {tailoredLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : (tailoredResumes?.items ?? []).length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Sparkles className="h-12 w-4 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">No Tailored Resumes</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                  AI-tailored resumes will appear here when you generate them from job details.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(tailoredResumes?.items ?? []).map((resume) => (
                <ResumeCard
                  key={resume.id}
                  resume={resume}
                  isTailored
                  onEdit={() => setEditId(resume.id)}
                  onDelete={() => deleteResume.mutate({ id: resume.id })}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editId} onOpenChange={(o) => { if (!o) setEditId(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Resume</DialogTitle>
          </DialogHeader>
          {editResume && (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input name="name" defaultValue={editResume.name} />
              </div>
              <div>
                <Label>Content</Label>
                <Textarea name="content" defaultValue={editResume.content} rows={8} />
              </div>
              <div>
                <Label>Skills</Label>
                <Input name="skills" defaultValue={editResume.skills ?? ""} />
              </div>
              <Button type="submit" className="w-full" disabled={updateResume.isPending}>
                {updateResume.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResumeCard({
  resume,
  isTailored = false,
  onEdit,
  onDelete,
}: {
  resume: any;
  isTailored?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="hover:shadow-lg transition-all border-transparent hover:border-violet-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${isTailored ? "bg-gradient-to-br from-violet-500 to-purple-600" : "bg-gradient-to-br from-amber-500 to-orange-600"}`}>
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">{resume.name}</CardTitle>
              {isTailored && resume.targetCompany && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {resume.targetCompany}
                  {resume.targetRole && ` - ${resume.targetRole}`}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}>
              <Edit className="h-4 w-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-red-400" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-muted-foreground line-clamp-3 mb-3">
          {resume.content}
        </div>
        {resume.skills && (
          <div className="flex flex-wrap gap-1 mb-3">
            {resume.skills.split(",").slice(0, 8).map((skill: string) => (
              <Badge key={skill} variant="secondary" className="text-xs">
                {skill.trim()}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            {resume.atsOptimized ? "ATS Optimized" : "Not ATS Optimized"}
          </span>
          <span>{new Date(resume.createdAt).toLocaleDateString()}</span>
        </div>
      </CardContent>
    </Card>
  );
}
