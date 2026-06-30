import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMyProfile, useUpdateMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { X, Trophy, Flame } from "lucide-react";

export default function Profile() {
  const { data: profile } = useGetMyProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [college, setCollege] = useState("");
  const [course, setCourse] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [studyGoals, setStudyGoals] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName ?? "");
      setCollege(profile.college ?? "");
      setCourse(profile.course ?? "");
      setAcademicYear(profile.academicYear ?? "");
      setStudyGoals(profile.studyGoals ?? "");
      setSkills(profile.skills ?? []);
    }
  }, [profile]);

  const update = useUpdateMyProfile({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        toast({ title: "Profile updated" });
      },
    },
  });

  const addSkill = () => {
    const v = skillInput.trim();
    if (v && !skills.includes(v)) setSkills([...skills, v]);
    setSkillInput("");
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">Tell others a bit about yourself.</p>
      </div>

      <div className="flex items-center gap-4">
        <Avatar className="w-16 h-16 border">
          <AvatarImage src={profile?.profileImageUrl || undefined} />
          <AvatarFallback className="bg-primary text-primary-foreground text-xl">
            {profile?.fullName?.charAt(0) ?? "U"}
          </AvatarFallback>
        </Avatar>
        <div className="flex gap-3">
          <Badge variant="secondary" className="gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> {profile?.xp ?? 0} XP
          </Badge>
          <Badge variant="secondary" className="gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-500" /> {profile?.streakDays ?? 0} day streak
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Full name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>College</Label>
              <Input value={college} onChange={(e) => setCollege(e.target.value)} />
            </div>
            <div>
              <Label>Course</Label>
              <Input value={course} onChange={(e) => setCourse(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Academic year</Label>
            <Input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
          </div>
          <div>
            <Label>Study goals</Label>
            <Textarea value={studyGoals} onChange={(e) => setStudyGoals(e.target.value)} />
          </div>
          <div>
            <Label>Skills</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add a skill and press Enter"
              />
              <Button type="button" variant="outline" onClick={addSkill}>
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <Badge key={s} variant="secondary" className="gap-1">
                  {s}
                  <button onClick={() => setSkills(skills.filter((x) => x !== s))}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
          <Button
            onClick={() =>
              update.mutate({ data: { fullName, college, course, academicYear, studyGoals, skills } })
            }
            disabled={update.isPending}
          >
            Save changes
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
