import { useListAchievements } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Award, Lock } from "lucide-react";

export default function Achievements() {
  const { data: achievements } = useListAchievements();
  const earnedCount = achievements?.filter((a) => a.earned).length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Achievements</h1>
        <p className="text-muted-foreground mt-1">
          {earnedCount} of {achievements?.length ?? 0} unlocked
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(achievements ?? []).map((a) => (
          <Card key={a.id} className={a.earned ? "border-primary/40" : "opacity-60"}>
            <CardContent className="p-5 flex items-start gap-4">
              <div
                className={`p-3 rounded-xl shrink-0 ${
                  a.earned ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {a.earned ? <Award className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
              </div>
              <div>
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{a.description}</p>
                {a.earned && a.earnedAt && (
                  <p className="text-xs text-primary mt-2">Earned {new Date(a.earnedAt).toLocaleDateString()}</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
