import "server-only";
import { currentUser } from "./session";
export { getServiceClient } from "@/lib/db/service";

export interface AdminGuardResult { authorized: boolean; userId?: string; error?: string }
export async function requireAdmin(): Promise<AdminGuardResult> {
  const user = await currentUser();
  if (!user) return { authorized: false, error: "Not authenticated" };
  if (user.role !== "admin") return { authorized: false, error: "Admin access required" };
  return { authorized: true, userId: user.id };
}
