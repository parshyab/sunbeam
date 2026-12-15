import { z } from "zod";
import { DEMO_USERS } from "../store";
import type { Role } from "../types";

const StudentBody = z.object({
  studentId: z.string().min(1),
});

export function resolveStudentId(body: unknown): string | null {
  const parsed = StudentBody.safeParse(body);
  if (!parsed.success) return null;
  const user = DEMO_USERS.find((u) => u.studentId === parsed.data.studentId || u.id === parsed.data.studentId);
  return user?.studentId ?? parsed.data.studentId;
}

export function assertTeacherRole(role: Role | undefined): boolean {
  return role === "teacher";
}

export function assertStudentAccess(requestedStudentId: string, actorStudentId: string | undefined, actorRole: Role | undefined): boolean {
  if (actorRole === "teacher" || actorRole === "parent") return true;
  if (actorRole === "student") return actorStudentId === requestedStudentId;
  return false;
}