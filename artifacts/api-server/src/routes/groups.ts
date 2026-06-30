import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import {
  db,
  groupMembersTable,
  messagesTable,
  profilesTable,
  resourcesTable,
  studyGroupsTable,
  studySessionsTable,
  usersTable,
} from "@workspace/db";
import {
  ListGroupsQueryParams,
  CreateGroupBody,
  GetGroupParams,
  UpdateGroupParams,
  UpdateGroupBody,
  DeleteGroupParams,
  JoinGroupParams,
  LeaveGroupParams,
  ListGroupMembersParams,
  ListGroupMessagesParams,
  CreateGroupMessageParams,
  CreateGroupMessageBody,
  ListGroupResourcesParams,
  CreateGroupResourceParams,
  CreateGroupResourceBody,
  DeleteResourceParams,
  StartStudySessionParams,
  EndStudySessionParams,
  ListGroupSessionsParams,
} from "@workspace/api-zod";
import { awardXp, ensureProfile, fullNameOf, getUserById } from "../lib/profile";

const router: IRouter = Router();

async function shapeGroup(groupId: number, currentUserId: string | null) {
  const [group] = await db.select().from(studyGroupsTable).where(eq(studyGroupsTable.id, groupId));
  if (!group) return null;

  const owner = await getUserById(group.ownerId);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(groupMembersTable)
    .where(eq(groupMembersTable.groupId, groupId));

  let isMember = false;
  if (currentUserId) {
    const [membership] = await db
      .select()
      .from(groupMembersTable)
      .where(and(eq(groupMembersTable.groupId, groupId), eq(groupMembersTable.userId, currentUserId)));
    isMember = Boolean(membership);
  }

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    subject: group.subject,
    difficulty: group.difficulty,
    maxParticipants: group.maxParticipants,
    schedule: group.schedule,
    privacy: group.privacy,
    bannerColor: group.bannerColor,
    ownerId: group.ownerId,
    ownerName: fullNameOf(owner),
    memberCount: count,
    createdAt: group.createdAt,
    isMember,
  };
}

router.get("/groups", async (req, res): Promise<void> => {
  const parsed = ListGroupsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, subject, difficulty, mine } = parsed.data;
  const userId = req.isAuthenticated() ? req.user.id : null;

  const conditions = [];
  if (search) conditions.push(ilike(studyGroupsTable.name, `%${search}%`));
  if (subject) conditions.push(eq(studyGroupsTable.subject, subject));
  if (difficulty) conditions.push(eq(studyGroupsTable.difficulty, difficulty));

  let groupIds: number[] | null = null;
  if (mine && userId) {
    const memberships = await db
      .select({ groupId: groupMembersTable.groupId })
      .from(groupMembersTable)
      .where(eq(groupMembersTable.userId, userId));
    groupIds = memberships.map((m) => m.groupId);
    if (groupIds.length === 0) {
      res.json([]);
      return;
    }
  }

  const rows = await db
    .select()
    .from(studyGroupsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(studyGroupsTable.createdAt));

  const filtered = groupIds ? rows.filter((r) => groupIds!.includes(r.id)) : rows;
  const shaped = await Promise.all(filtered.map((r) => shapeGroup(r.id, userId)));
  res.json(shaped.filter((g) => g !== null));
});

router.post("/groups", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [group] = await db
    .insert(studyGroupsTable)
    .values({ ...parsed.data, ownerId: req.user.id })
    .returning();

  if (!group) {
    res.status(500).json({ error: "Failed to create group" });
    return;
  }

  await db.insert(groupMembersTable).values({ groupId: group.id, userId: req.user.id, role: "owner" });

  const shaped = await shapeGroup(group.id, req.user.id);
  res.status(201).json(shaped);
});

router.get("/groups/trending", async (req, res): Promise<void> => {
  const userId = req.isAuthenticated() ? req.user.id : null;
  const rows = await db
    .select({ groupId: groupMembersTable.groupId, count: sql<number>`count(*)::int` })
    .from(groupMembersTable)
    .groupBy(groupMembersTable.groupId)
    .orderBy(desc(sql`count(*)`))
    .limit(6);

  const shaped = await Promise.all(rows.map((r) => shapeGroup(r.groupId, userId)));
  res.json(shaped.filter((g) => g !== null));
});

router.get("/groups/recommended", async (req, res): Promise<void> => {
  const userId = req.isAuthenticated() ? req.user.id : null;
  if (!userId) {
    res.json([]);
    return;
  }

  const profile = await ensureProfile(userId);
  const skills = profile.skills;

  const myGroups = await db
    .select({ groupId: groupMembersTable.groupId })
    .from(groupMembersTable)
    .where(eq(groupMembersTable.userId, userId));
  const myGroupIds = new Set(myGroups.map((m) => m.groupId));

  const allGroups = await db.select().from(studyGroupsTable).where(eq(studyGroupsTable.privacy, "public"));

  const candidates = allGroups.filter((g) => !myGroupIds.has(g.id));
  const scored = candidates
    .map((g) => ({
      group: g,
      score: skills.some((s) => g.subject.toLowerCase().includes(s.toLowerCase())) ? 1 : 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const shaped = await Promise.all(scored.map((s) => shapeGroup(s.group.id, userId)));
  res.json(shaped.filter((g) => g !== null));
});

router.get("/groups/:id", async (req, res): Promise<void> => {
  const params = GetGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = req.isAuthenticated() ? req.user.id : null;
  const shaped = await shapeGroup(params.data.id, userId);
  if (!shaped) {
    res.status(404).json({ error: "Group not found" });
    return;
  }

  res.json(shaped);
});

router.patch("/groups/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = UpdateGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [group] = await db.select().from(studyGroupsTable).where(eq(studyGroupsTable.id, params.data.id));
  if (!group || group.ownerId !== req.user.id) {
    res.status(404).json({ error: "Group not found" });
    return;
  }

  await db.update(studyGroupsTable).set(parsed.data).where(eq(studyGroupsTable.id, params.data.id));

  const shaped = await shapeGroup(params.data.id, req.user.id);
  res.json(shaped);
});

router.delete("/groups/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = DeleteGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [group] = await db.select().from(studyGroupsTable).where(eq(studyGroupsTable.id, params.data.id));
  if (!group || group.ownerId !== req.user.id) {
    res.status(404).json({ error: "Group not found" });
    return;
  }

  await db.delete(studyGroupsTable).where(eq(studyGroupsTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/groups/:id/join", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = JoinGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(groupMembersTable)
    .where(and(eq(groupMembersTable.groupId, params.data.id), eq(groupMembersTable.userId, req.user.id)));

  if (existing) {
    const user = req.user;
    res.json({
      groupId: existing.groupId,
      userId: existing.userId,
      fullName: fullNameOf(user),
      profileImageUrl: user.profileImageUrl,
      role: existing.role,
      joinedAt: existing.joinedAt,
    });
    return;
  }

  const [member] = await db
    .insert(groupMembersTable)
    .values({ groupId: params.data.id, userId: req.user.id, role: "member" })
    .returning();

  if (!member) {
    res.status(500).json({ error: "Failed to join group" });
    return;
  }

  const user = req.user;
  res.json({
    groupId: member.groupId,
    userId: member.userId,
    fullName: fullNameOf(user),
    profileImageUrl: user.profileImageUrl,
    role: member.role,
    joinedAt: member.joinedAt,
  });
});

router.post("/groups/:id/leave", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = LeaveGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .delete(groupMembersTable)
    .where(and(eq(groupMembersTable.groupId, params.data.id), eq(groupMembersTable.userId, req.user.id)));

  res.sendStatus(204);
});

router.get("/groups/:id/members", async (req, res): Promise<void> => {
  const params = ListGroupMembersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const members = await db
    .select({ member: groupMembersTable, user: usersTable })
    .from(groupMembersTable)
    .leftJoin(usersTable, eq(groupMembersTable.userId, usersTable.id))
    .where(eq(groupMembersTable.groupId, params.data.id))
    .orderBy(groupMembersTable.joinedAt);

  res.json(
    members.map(({ member, user }) => ({
      groupId: member.groupId,
      userId: member.userId,
      fullName: fullNameOf(user),
      profileImageUrl: user?.profileImageUrl ?? null,
      role: member.role,
      joinedAt: member.joinedAt,
    })),
  );
});

router.get("/groups/:id/messages", async (req, res): Promise<void> => {
  const params = ListGroupMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({ message: messagesTable, user: usersTable })
    .from(messagesTable)
    .leftJoin(usersTable, eq(messagesTable.userId, usersTable.id))
    .where(eq(messagesTable.groupId, params.data.id))
    .orderBy(messagesTable.createdAt)
    .limit(200);

  res.json(
    rows.map(({ message, user }) => ({
      id: message.id,
      groupId: message.groupId,
      userId: message.userId,
      fullName: fullNameOf(user),
      profileImageUrl: user?.profileImageUrl ?? null,
      content: message.content,
      createdAt: message.createdAt,
    })),
  );
});

router.post("/groups/:id/messages", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = CreateGroupMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateGroupMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [message] = await db
    .insert(messagesTable)
    .values({ groupId: params.data.id, userId: req.user.id, content: parsed.data.content })
    .returning();

  if (!message) {
    res.status(500).json({ error: "Failed to send message" });
    return;
  }

  const user = req.user;
  res.status(201).json({
    id: message.id,
    groupId: message.groupId,
    userId: message.userId,
    fullName: fullNameOf(user),
    profileImageUrl: user.profileImageUrl,
    content: message.content,
    createdAt: message.createdAt,
  });
});

router.get("/groups/:id/resources", async (req, res): Promise<void> => {
  const params = ListGroupResourcesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({ resource: resourcesTable, user: usersTable })
    .from(resourcesTable)
    .leftJoin(usersTable, eq(resourcesTable.userId, usersTable.id))
    .where(eq(resourcesTable.groupId, params.data.id))
    .orderBy(desc(resourcesTable.createdAt));

  res.json(
    rows.map(({ resource, user }) => ({
      id: resource.id,
      groupId: resource.groupId,
      userId: resource.userId,
      fullName: fullNameOf(user),
      title: resource.title,
      type: resource.type,
      url: resource.url,
      content: resource.content,
      subject: resource.subject,
      createdAt: resource.createdAt,
    })),
  );
});

router.post("/groups/:id/resources", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = CreateGroupResourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateGroupResourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [resource] = await db
    .insert(resourcesTable)
    .values({ groupId: params.data.id, userId: req.user.id, ...parsed.data })
    .returning();

  if (!resource) {
    res.status(500).json({ error: "Failed to create resource" });
    return;
  }

  const user = req.user;
  res.status(201).json({
    id: resource.id,
    groupId: resource.groupId,
    userId: resource.userId,
    fullName: fullNameOf(user),
    title: resource.title,
    type: resource.type,
    url: resource.url,
    content: resource.content,
    subject: resource.subject,
    createdAt: resource.createdAt,
  });
});

router.delete("/resources/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = DeleteResourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [resource] = await db.select().from(resourcesTable).where(eq(resourcesTable.id, params.data.id));
  if (!resource || resource.userId !== req.user.id) {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  await db.delete(resourcesTable).where(eq(resourcesTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/groups/:id/sessions/start", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = StartStudySessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(studySessionsTable)
    .where(
      and(
        eq(studySessionsTable.groupId, params.data.id),
        eq(studySessionsTable.userId, req.user.id),
        sql`${studySessionsTable.endedAt} is null`,
      ),
    );

  if (existing) {
    const user = req.user;
    res.status(201).json({
      id: existing.id,
      groupId: existing.groupId,
      userId: existing.userId,
      fullName: fullNameOf(user),
      startedAt: existing.startedAt,
      endedAt: existing.endedAt,
    });
    return;
  }

  const [session] = await db
    .insert(studySessionsTable)
    .values({ groupId: params.data.id, userId: req.user.id })
    .returning();

  if (!session) {
    res.status(500).json({ error: "Failed to start session" });
    return;
  }

  const user = req.user;
  res.status(201).json({
    id: session.id,
    groupId: session.groupId,
    userId: session.userId,
    fullName: fullNameOf(user),
    startedAt: session.startedAt,
    endedAt: session.endedAt,
  });
});

router.post("/groups/:id/sessions/end", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = EndStudySessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [active] = await db
    .select()
    .from(studySessionsTable)
    .where(
      and(
        eq(studySessionsTable.groupId, params.data.id),
        eq(studySessionsTable.userId, req.user.id),
        sql`${studySessionsTable.endedAt} is null`,
      ),
    );

  if (!active) {
    res.status(404).json({ error: "No active session" });
    return;
  }

  const [session] = await db
    .update(studySessionsTable)
    .set({ endedAt: new Date() })
    .where(eq(studySessionsTable.id, active.id))
    .returning();

  if (!session) {
    res.status(500).json({ error: "Failed to end session" });
    return;
  }

  await ensureProfile(req.user.id);
  await db
    .update(profilesTable)
    .set({ sessionsAttended: sql`${profilesTable.sessionsAttended} + 1` })
    .where(eq(profilesTable.userId, req.user.id));
  await awardXp(req.user.id, "studySessionEnded");

  const user = req.user;
  res.json({
    id: session.id,
    groupId: session.groupId,
    userId: session.userId,
    fullName: fullNameOf(user),
    startedAt: session.startedAt,
    endedAt: session.endedAt,
  });
});

router.get("/groups/:id/sessions", async (req, res): Promise<void> => {
  const params = ListGroupSessionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({ session: studySessionsTable, user: usersTable })
    .from(studySessionsTable)
    .leftJoin(usersTable, eq(studySessionsTable.userId, usersTable.id))
    .where(eq(studySessionsTable.groupId, params.data.id))
    .orderBy(desc(studySessionsTable.startedAt))
    .limit(50);

  res.json(
    rows.map(({ session, user }) => ({
      id: session.id,
      groupId: session.groupId,
      userId: session.userId,
      fullName: fullNameOf(user),
      startedAt: session.startedAt,
      endedAt: session.endedAt,
    })),
  );
});

export default router;
