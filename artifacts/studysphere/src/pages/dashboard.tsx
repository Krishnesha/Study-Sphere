import { Link } from "wouter";
import { useGetMyProfile, useListGroups, useListTasks, useGetAnalyticsSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flame, Trophy, Clock, ListChecks, Users, ArrowRight } from "lucide-react";

export default function Dashboard() {
  const { data: profile } = useGetMyProfile();
  const { data: myGroups } = useListGroups({ mine: true });
  const { data: tasks } = useListTasks({ timeframe: "daily" });
  const { data: analytics } = useGetAnalyticsSummary();

  const pendingTasks = (tasks ?? []).filter((t) => !t.completed).slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {profile?.fullName?.split(" ")[0] ?? "there"}
        </h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your studies today.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="bg-primary/10 text-primary p-2.5 rounded-lg">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{profile?.xp ?? 0}</p>
              <p className="text-xs text-muted-foreground">Total XP</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="bg-accent/20 text-accent-foreground p-2.5 rounded-lg">
              <Flame className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{profile?.streakDays ?? 0}</p>
              <p className="text-xs text-muted-foreground">Day streak</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="bg-primary/10 text-primary p-2.5 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{analytics?.totalHoursStudied ?? 0}h</p>
              <p className="text-xs text-muted-foreground">Hours studied</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="bg-primary/10 text-primary p-2.5 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{myGroups?.length ?? 0}</p>
              <p className="text-xs text-muted-foreground">My groups</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>My Study Groups</CardTitle>
            <Link href="/groups">
              <Button variant="ghost" size="sm" className="gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {myGroups && myGroups.length > 0 ? (
              myGroups.slice(0, 4).map((g) => (
                <Link key={g.id} href={`/groups/${g.id}`}>
                  <div className="flex items-center gap-3 p-3 rounded-lg border hover:border-primary/40 hover:bg-muted/50 transition-colors cursor-pointer">
                    <div
                      className="w-10 h-10 rounded-md flex items-center justify-center text-white font-bold shrink-0"
                      style={{ backgroundColor: g.bannerColor }}
                    >
                      {g.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.subject}</p>
                    </div>
                    <Badge variant="secondary">{g.memberCount} members</Badge>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm mb-3">You haven't joined any groups yet.</p>
                <Link href="/groups">
                  <Button size="sm">Discover groups</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today's Tasks</CardTitle>
            <Link href="/planner">
              <Button variant="ghost" size="sm" className="gap-1">
                Open planner <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingTasks.length > 0 ? (
              pendingTasks.map((t) => (
                <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg border">
                  <ListChecks className="w-4 h-4 text-muted-foreground shrink-0" />
                  <p className="flex-1 text-sm font-medium truncate">{t.title}</p>
                  <Badge
                    variant={t.priority === "high" ? "destructive" : t.priority === "medium" ? "default" : "secondary"}
                  >
                    {t.priority}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm">No pending tasks for today. Nice work.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
