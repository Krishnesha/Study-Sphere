import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminStats,
  useListAdminUsers,
  useUpdateAdminUser,
  useListAdminGroups,
  useDeleteAdminGroup,
  getListAdminUsersQueryKey,
  getListAdminGroupsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, BookOpen, MessageSquare, Activity, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stats } = useGetAdminStats();
  const { data: users } = useListAdminUsers();
  const { data: groups } = useListAdminGroups();

  const updateUser = useUpdateAdminUser({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() }) },
  });

  const deleteGroup = useDeleteAdminGroup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminGroupsQueryKey() });
        toast({ title: "Group removed" });
      },
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Platform health and moderation tools.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <Users className="w-5 h-5 text-primary" />
            <div>
              <p className="text-2xl font-bold">{stats?.totalUsers ?? 0}</p>
              <p className="text-xs text-muted-foreground">Users</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-primary" />
            <div>
              <p className="text-2xl font-bold">{stats?.totalGroups ?? 0}</p>
              <p className="text-xs text-muted-foreground">Groups</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <Activity className="w-5 h-5 text-primary" />
            <div>
              <p className="text-2xl font-bold">{stats?.totalSessions ?? 0}</p>
              <p className="text-xs text-muted-foreground">Sessions</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-primary" />
            <div>
              <p className="text-2xl font-bold">{stats?.totalMessages ?? 0}</p>
              <p className="text-xs text-muted-foreground">Messages</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <Activity className="w-5 h-5 text-orange-500" />
            <div>
              <p className="text-2xl font-bold">{stats?.activeToday ?? 0}</p>
              <p className="text-xs text-muted-foreground">Active today</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All users</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>XP</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(users ?? []).map((u) => (
                    <TableRow key={u.userId}>
                      <TableCell className="font-medium">{u.fullName ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{u.email ?? "—"}</TableCell>
                      <TableCell>{u.xp}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {u.isAdmin && <Badge variant="secondary">Admin</Badge>}
                          {u.isBanned && <Badge variant="destructive">Banned</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateUser.mutate({ id: u.userId, data: { isAdmin: !u.isAdmin } })}
                        >
                          {u.isAdmin ? "Revoke admin" : "Make admin"}
                        </Button>
                        <Button
                          variant={u.isBanned ? "outline" : "destructive"}
                          size="sm"
                          onClick={() => updateUser.mutate({ id: u.userId, data: { isBanned: !u.isBanned } })}
                        >
                          {u.isBanned ? "Unban" : "Ban"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="groups">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All groups</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(groups ?? []).map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="font-medium">{g.name}</TableCell>
                      <TableCell className="text-muted-foreground">{g.subject}</TableCell>
                      <TableCell>{g.memberCount}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => deleteGroup.mutate({ id: g.id })}>
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
