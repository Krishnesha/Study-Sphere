import { useGetLeaderboard, useGetMyProfile } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Flame } from "lucide-react";

const MEDAL_COLORS = ["text-yellow-500", "text-zinc-400", "text-amber-700"];

export default function Leaderboard() {
  const { data: entries } = useGetLeaderboard();
  const { data: profile } = useGetMyProfile();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Trophy className="w-7 h-7 text-primary" /> Leaderboard
        </h1>
        <p className="text-muted-foreground mt-1">Top students ranked by XP earned.</p>
      </div>

      <div className="space-y-2.5">
        {entries && entries.length > 0 ? (
          entries.map((e) => (
            <Card key={e.userId} className={e.userId === profile?.userId ? "border-primary" : ""}>
              <CardContent className="p-4 flex items-center gap-4">
                <span
                  className={`w-8 text-center font-bold text-lg ${
                    e.rank <= 3 ? MEDAL_COLORS[e.rank - 1] : "text-muted-foreground"
                  }`}
                >
                  {e.rank}
                </span>
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {e.fullName?.charAt(0) ?? "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {e.fullName ?? "Student"}
                    {e.userId === profile?.userId && <span className="text-xs text-muted-foreground ml-2">(you)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-500" /> {e.streakDays} day streak
                  </p>
                </div>
                <Badge className="text-sm">{e.xp} XP</Badge>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground text-center py-12">No leaderboard data yet.</p>
        )}
      </div>
    </div>
  );
}
