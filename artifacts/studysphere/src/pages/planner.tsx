import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getListTasksQueryKey,
} from "@workspace/api-client-react";
import type { TaskInput } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, CalendarDays } from "lucide-react";

const emptyForm: TaskInput = { title: "", description: "", priority: "medium", timeframe: "daily" };

export default function Planner() {
  const [timeframe, setTimeframe] = useState<"daily" | "weekly" | "all">("daily");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TaskInput>(emptyForm);
  const queryClient = useQueryClient();

  const { data: tasks } = useListTasks({ timeframe }, { query: { queryKey: getListTasksQueryKey({ timeframe }) } });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/tasks"], exact: false });

  const createTask = useCreateTask({
    mutation: {
      onSuccess: () => {
        invalidate();
        setOpen(false);
        setForm(emptyForm);
      },
    },
  });
  const updateTask = useUpdateTask({ mutation: { onSuccess: invalidate } });
  const deleteTask = useDeleteTask({ mutation: { onSuccess: invalidate } });

  const sorted = [...(tasks ?? [])].sort((a, b) => Number(a.completed) - Number(b.completed));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Planner</h1>
          <p className="text-muted-foreground mt-1">Stay on top of what matters, today and this week.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> New task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New task</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Priority</Label>
                  <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as any })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Timeframe</Label>
                  <Select value={form.timeframe} onValueChange={(v) => setForm({ ...form, timeframe: v as any })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Due date</Label>
                  <Input
                    type="date"
                    value={form.dueDate ?? ""}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value || undefined })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => createTask.mutate({ data: form })} disabled={!form.title || createTask.isPending}>
                Add task
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={timeframe} onValueChange={(v) => setTimeframe(v as any)}>
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-2.5">
        {sorted.length > 0 ? (
          sorted.map((t) => (
            <Card key={t.id} className={t.completed ? "opacity-60" : ""}>
              <CardContent className="p-4 flex items-start gap-3">
                <Checkbox
                  checked={t.completed}
                  className="mt-1"
                  onCheckedChange={(checked) => updateTask.mutate({ id: t.id, data: { completed: Boolean(checked) } })}
                />
                <div className="flex-1 min-w-0">
                  <p className={`font-medium ${t.completed ? "line-through" : ""}`}>{t.title}</p>
                  {t.description && <p className="text-sm text-muted-foreground mt-0.5">{t.description}</p>}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant={t.priority === "high" ? "destructive" : t.priority === "medium" ? "default" : "secondary"}
                    >
                      {t.priority}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {t.timeframe}
                    </Badge>
                    {t.dueDate && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" /> {new Date(t.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => deleteTask.mutate({ id: t.id })}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground text-center py-12">No tasks here yet. Add one to get started.</p>
        )}
      </div>
    </div>
  );
}
