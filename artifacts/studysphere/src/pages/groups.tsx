import { useState } from "react";
import { Link } from "wouter";
import {
  useListGroups,
  useListTrendingGroups,
  useListRecommendedGroups,
  useCreateGroup,
  useJoinGroup,
  getListGroupsQueryKey,
  getListTrendingGroupsQueryKey,
  getListRecommendedGroupsQueryKey,
} from "@workspace/api-client-react";
import type { StudyGroupInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Users, Flame, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BANNER_COLORS = ["#f97316", "#0ea5e9", "#22c55e", "#a855f7", "#ef4444", "#eab308"];

function GroupCard({ group }: { group: any }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const join = useJoinGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        toast({ title: `Joined ${group.name}` });
      },
    },
  });

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <div className="h-2" style={{ backgroundColor: group.bannerColor }} />
      <CardContent className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/groups/${group.id}`}>
            <h3 className="font-semibold text-lg leading-tight hover:text-primary cursor-pointer">{group.name}</h3>
          </Link>
          <Badge variant="outline" className="shrink-0 capitalize">
            {group.difficulty}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">{group.description}</p>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{group.subject}</span>
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {group.memberCount}/{group.maxParticipants}
          </span>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">by {group.ownerName ?? "Unknown"}</span>
          {group.isMember ? (
            <Link href={`/groups/${group.id}`}>
              <Button size="sm" variant="secondary">
                Open
              </Button>
            </Link>
          ) : (
            <Button size="sm" onClick={() => join.mutate({ id: group.id })} disabled={join.isPending}>
              Join
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Groups() {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: groups, isLoading } = useListGroups({
    search: search || undefined,
    subject: subject || undefined,
    difficulty: (difficulty || undefined) as any,
  });
  const { data: trending } = useListTrendingGroups();
  const { data: recommended } = useListRecommendedGroups();

  const [form, setForm] = useState<StudyGroupInput>({
    name: "",
    description: "",
    subject: "",
    difficulty: "beginner",
    maxParticipants: 8,
    schedule: "",
    privacy: "public",
    bannerColor: BANNER_COLORS[0],
  });

  const createGroup = useCreateGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTrendingGroupsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRecommendedGroupsQueryKey() });
        toast({ title: "Group created" });
        setOpen(false);
        setForm({
          name: "",
          description: "",
          subject: "",
          difficulty: "beginner",
          maxParticipants: 8,
          schedule: "",
          privacy: "public",
          bannerColor: BANNER_COLORS[Math.floor(Math.random() * BANNER_COLORS.length)],
        });
      },
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Groups</h1>
          <p className="text-muted-foreground mt-1">Find your people, or start your own.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Create group
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create a study group</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Subject</Label>
                  <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
                <div>
                  <Label>Max participants</Label>
                  <Input
                    type="number"
                    min={2}
                    value={form.maxParticipants}
                    onChange={(e) => setForm({ ...form, maxParticipants: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Difficulty</Label>
                  <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v as any })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Privacy</Label>
                  <Select value={form.privacy} onValueChange={(v) => setForm({ ...form, privacy: v as any })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Public</SelectItem>
                      <SelectItem value="private">Private</SelectItem>
                      <SelectItem value="invite_only">Invite only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Schedule</Label>
                <Input
                  placeholder="e.g. Tue/Thu 7pm"
                  value={form.schedule}
                  onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => createGroup.mutate({ data: form })}
                disabled={!form.name || !form.subject || createGroup.isPending}
              >
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {recommended && recommended.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-foreground" /> Recommended for you
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommended.slice(0, 3).map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        </div>
      )}

      {trending && trending.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-500" /> Trending
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {trending.slice(0, 3).map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="font-semibold">Discover</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search groups..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Input placeholder="Filter by subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="sm:w-48" />
          <Select value={difficulty || "any"} onValueChange={(v) => setDifficulty(v === "any" ? "" : v)}>
            <SelectTrigger className="sm:w-44">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any difficulty</SelectItem>
              <SelectItem value="beginner">Beginner</SelectItem>
              <SelectItem value="intermediate">Intermediate</SelectItem>
              <SelectItem value="advanced">Advanced</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading groups...</p>
        ) : groups && groups.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm py-8 text-center">No groups found. Try different filters.</p>
        )}
      </div>
    </div>
  );
}
