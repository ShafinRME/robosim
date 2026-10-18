import "server-only";
import { currentUser } from "@/lib/auth/session";
import { scopedDatabase } from "./query";

export async function createClient() {
  const user = await currentUser();
  return {
    ...scopedDatabase({ userId: user?.id ?? null }),
    auth: { getUser: async () => ({ data: { user } }) },
  };
}
