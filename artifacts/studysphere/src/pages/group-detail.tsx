import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetGroup,
  useListGroupMembers,
  useListGroupMessages,
  useCreateGroupMessage,
  useListGroupResources,
  useCreateGroupResource,
  useDeleteResource,
  useStartStudySession,
  useEndStudySession,
  useListGroupSessions,
  useJoinGroup,
  useLeaveGroup,
  useDeleteGroup,
  useGetMyProfile,
  getListGroupMessagesQueryKey,
  getListGroupResourcesQueryKey,
  getListGroupSessionsQueryKey,
  getListGroupMembersQueryKey,
  getGetGroupQueryKey,
  getListGroupsQueryKey,
} from "@workspace/api-client-react";
import type { ResourceInput } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Link as LinkIcon, FileText, StickyNote, Trash2, Radio, Users, ArrowLeft, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function timeAgo(date: string | Date): string {
  const d = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const groupId = Number(id);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: group } = useGetGroup(groupId);
  const { data: profile } = useGetMyProfile();
  const { data: members } = useListGroupMembers(groupId);
  const { data: messages } = useListGroupMessages(groupId, {
    query: { queryKey: getListGroupMessagesQueryKey(groupId), refetchInterval: 3000 },
  });
  const { data: resources } = useListGroupResources(groupId);
  const { data: sessions } = useListGroupSessions(groupId, {
    query: { queryKey: getListGroupSessionsQueryKey(groupId), refetchInterval: 4000 },
  });

  const [messageText, setMessageText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [resourceOpen, setResourceOpen] = useState(false);
  const [resourceForm, setResourceForm] = useState<ResourceInput>({ title: "", type: "link", url: "", content: "", subject: "" });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  const sendMessage = useCreateGroupMessage({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupMessagesQueryKey(groupId) });
        setMessageText("");
      },
    },
  });

  const createResource = useCreateGroupResource({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupResourcesQueryKey(groupId) });
        setResourceOpen(false);
        setResourceForm({ title: "", type: "link", url: "", content: "", subject: "" });
        toast({ title: "Resource added" });
      },
    },
  });

  const deleteResource = useDeleteResource({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGroupResourcesQueryKey(groupId) }),
    },
  });

  const startSession = useStartStudySession({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGroupSessionsQueryKey(groupId) }),
    },
  });

  const endSession = useEndStudySession({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupSessionsQueryKey(groupId) });
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(groupId) });
      },
    },
  });

  const joinGroup = useJoinGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGroupQueryKey(groupId) });
        queryClient.invalidateQueries({ queryKey: getListGroupMembersQueryKey(groupId) });
      },
    },
  });

  const leaveGroup = useLeaveGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        navigate("/groups");
        toast({ title: "Left group" });
      },
    },
  });

  const deleteGroup = useDeleteGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        navigate("/groups");
        toast({ title: "Group deleted" });
      },
    },
  });

  if (!group) {
    return <p className="text-muted-foreground">Loading group...</p>;
  }

  const activeParticipants = (sessions ?? []).filter((s) => !s.endedAt);
  const myActiveSession = activeParticipants.find((s) => s.userId === profile?.userId);
  const isOwner = group.ownerId === profile?.userId;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/groups")} className="gap-1 -ml-2">
        <ArrowLeft className="w-4 h-4" /> Back to groups
      </Button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center text-white text-2xl font-bold shrink-0"
            style={{ backgroundColor: group.bannerColor }}
          >
            {group.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{group.name}</h1>
            <p className="text-sm text-muted-foreground">
              {group.subject} &middot; {group.schedule || "No schedule set"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {group.isMember ? (
            !isOwner && (
              <Button variant="outline" onClick={() => leaveGroup.mutate({ id: groupId })}>
                Leave group
              </Button>
            )
          ) : (
            <Button onClick={() => joinGroup.mutate({ id: groupId })}>Join group</Button>
          )}
          {isOwner && (
            <Button variant="destructive" onClick={() => deleteGroup.mutate({ id: groupId })}>
              Delete
            </Button>
          )}
        </div>
      </div>

      <p className="text-muted-foreground">{group.description}</p>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Tabs defaultValue="room">
            <TabsList>
              <TabsTrigger value="room">Study Room</TabsTrigger>
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
            </TabsList>

            <TabsContent value="room" className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Radio className="w-4 h-4 text-primary animate-pulse" /> Live Focus Room
                  </CardTitle>
                  {myActiveSession ? (
                    <Button variant="outline" size="sm" onClick={() => endSession.mutate({ id: groupId })}>
                      Check out
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => startSession.mutate({ id: groupId })}>
                      Check in
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {activeParticipants.length > 0 ? (
                    <div className="space-y-2">
                      {activeParticipants.map((s) => (
                        <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                              {s.fullName?.charAt(0) ?? "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{s.fullName ?? "Member"}</p>
                            <p className="text-xs text-muted-foreground">Studying since {timeAgo(s.startedAt)}</p>
                          </div>
                          <span className="w-2 h-2 rounded-full bg-green-500" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No one is checked in right now. Be the first to start a focus session.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chat">
              <Card>
                <CardContent className="p-0 flex flex-col h-[480px]">
                  <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messages && messages.length > 0 ? (
                      messages.map((m) => (
                        <div key={m.id} className="flex items-start gap-2.5">
                          <Avatar className="w-7 h-7 shrink-0">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                              {m.fullName?.charAt(0) ?? "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-medium">{m.fullName ?? "Member"}</span>
                              <span className="text-xs text-muted-foreground">{timeAgo(m.createdAt)}</span>
                            </div>
                            <p className="text-sm">{m.content}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">No messages yet. Say hello.</p>
                    )}
                  </div>
                  <form
                    className="flex items-center gap-2 p-3 border-t"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!messageText.trim()) return;
                      sendMessage.mutate({ id: groupId, data: { content: messageText } });
                    }}
                  >
                    <Input
                      placeholder="Type a message..."
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                    />
                    <Button type="submit" size="icon" disabled={sendMessage.isPending}>
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="resources" className="space-y-3">
              <div className="flex justify-end">
                <Dialog open={resourceOpen} onOpenChange={setResourceOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="gap-1.5">
                      <Plus className="w-4 h-4" /> Add resource
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add a resource</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div>
                        <Label>Title</Label>
                        <Input
                          value={resourceForm.title}
                          onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Type</Label>
                        <Select
                          value={resourceForm.type}
                          onValueChange={(v) => setResourceForm({ ...resourceForm, type: v as any })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="link">Link</SelectItem>
                            <SelectItem value="note">Note</SelectItem>
                            <SelectItem value="file">File</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {resourceForm.type === "link" || resourceForm.type === "file" ? (
                        <div>
                          <Label>URL</Label>
                          <Input
                            value={resourceForm.url}
                            onChange={(e) => setResourceForm({ ...resourceForm, url: e.target.value })}
                          />
                        </div>
                      ) : (
                        <div>
                          <Label>Content</Label>
                          <Textarea
                            value={resourceForm.content}
                            onChange={(e) => setResourceForm({ ...resourceForm, content: e.target.value })}
                          />
                        </div>
                      )}
                      <div>
                        <Label>Subject (optional)</Label>
                        <Input
                          value={resourceForm.subject}
                          onChange={(e) => setResourceForm({ ...resourceForm, subject: e.target.value })}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        onClick={() => createResource.mutate({ id: groupId, data: resourceForm })}
                        disabled={!resourceForm.title || createResource.isPending}
                      >
                        Add
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {resources && resources.length > 0 ? (
                <div className="space-y-2">
                  {resources.map((r) => (
                    <Card key={r.id}>
                      <CardContent className="p-4 flex items-start gap-3">
                        {r.type === "link" ? (
                          <LinkIcon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                        ) : r.type === "note" ? (
                          <StickyNote className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{r.title}</p>
                          {r.url && (
                            <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-primary truncate block hover:underline">
                              {r.url}
                            </a>
                          )}
                          {r.content && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{r.content}</p>}
                        </div>
                        {r.userId === profile?.userId && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-7 w-7"
                            onClick={() => deleteResource.mutate({ id: r.id })}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No resources shared yet.</p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="w-4 h-4" /> Members ({members?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(members ?? []).map((m) => (
              <div key={m.userId} className="flex items-center gap-2.5">
                <Avatar className="w-7 h-7">
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {m.fullName?.charAt(0) ?? "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm flex-1 truncate">{m.fullName ?? "Member"}</span>
                {m.role === "owner" && <Badge variant="secondary">Owner</Badge>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
