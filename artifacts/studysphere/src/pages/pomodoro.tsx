import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListPomodoroSessions,
  useCreatePomodoroSession,
  getListPomodoroSessionsQueryKey,
  getGetMyProfileQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, Timer as TimerIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FOCUS_MINUTES = 25;
const BREAK_MINUTES = 5;

export default function Pomodoro() {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_MINUTES * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: history } = useListPomodoroSessions();

  const logSession = useCreatePomodoroSession({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPomodoroSessionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      },
    },
  });

  const totalSeconds = (mode === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60;

  const completeSession = useCallback(() => {
    const durationMinutes = mode === "focus" ? FOCUS_MINUTES : BREAK_MINUTES;
    logSession.mutate({ data: { durationMinutes, sessionType: mode } });
    toast({ title: mode === "focus" ? "Focus session complete" : "Break complete" });
    const next = mode === "focus" ? "break" : "focus";
    setMode(next);
    setSecondsLeft((next === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60);
    setRunning(false);
  }, [mode, logSession, toast]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            completeSession();
            return s;
          }
          return s - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, completeSession]);

  const reset = () => {
    setRunning(false);
    setSecondsLeft(totalSeconds);
  };

  const switchMode = (m: "focus" | "break") => {
    setRunning(false);
    setMode(m);
    setSecondsLeft((m === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60);
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100;
  const circumference = 2 * Math.PI * 120;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pomodoro Timer</h1>
        <p className="text-muted-foreground mt-1">Focus in bursts. Log every session toward your streak.</p>
      </div>

      <div className="flex justify-center gap-2">
        <Button variant={mode === "focus" ? "default" : "outline"} onClick={() => switchMode("focus")}>
          Focus ({FOCUS_MINUTES}m)
        </Button>
        <Button variant={mode === "break" ? "default" : "outline"} onClick={() => switchMode("break")}>
          Break ({BREAK_MINUTES}m)
        </Button>
      </div>

      <div className="flex justify-center">
        <div className="relative w-72 h-72">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
            <circle cx="130" cy="130" r="120" fill="none" stroke="hsl(var(--muted))" strokeWidth="12" />
            <circle
              cx="130"
              cy="130"
              r="120"
              fill="none"
              stroke={mode === "focus" ? "hsl(var(--primary))" : "hsl(var(--accent))"}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (progress / 100) * circumference}
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl font-bold tabular-nums tracking-tight">
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
            <span className="text-muted-foreground text-sm mt-2 capitalize">{mode} session</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <Button size="lg" onClick={() => setRunning((r) => !r)} className="gap-2 px-8">
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? "Pause" : "Start"}
        </Button>
        <Button size="lg" variant="outline" onClick={reset} className="gap-2">
          <RotateCcw className="w-4 h-4" /> Reset
        </Button>
      </div>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <TimerIcon className="w-4 h-4" /> Session history
          </h3>
          {history && history.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {history.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Badge variant={s.sessionType === "focus" ? "default" : "secondary"} className="capitalize">
                      {s.sessionType}
                    </Badge>
                    <span className="text-sm">{s.durationMinutes} min</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(s.completedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">No sessions logged yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
