import { NextResponse, type NextRequest } from "next/server";
import { findSession, expireMembership, SESSION_COOKIE } from "./core";
import { scopedDatabase } from "@/lib/db/query";

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const go = (pathname: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone(); url.pathname = pathname; url.search = "";
    Object.entries(params ?? {}).forEach(([key, value]) => url.searchParams.set(key, value));
    return NextResponse.redirect(url);
  };
  if (path === "/") return go("/landing");
  const user = await findSession(request.cookies.get(SESSION_COOKIE)?.value);
  const protectedPath = ["/dashboard", "/simulation", "/tutorials", "/payment"].some(p => path.startsWith(p));
  if (!user && protectedPath) return go("/auth/login");
  if (user && ["/auth/login", "/auth/signup"].includes(path)) return go("/landing");
  if (user) {
    if (user.role === "premium" && protectedPath && await expireMembership(user.id)) return go("/dashboard", { expired: "true" });
    if (path.startsWith("/dashboard/admin") && user.role !== "admin") return go("/dashboard");
    if ((path.startsWith("/dashboard/premium") || path.startsWith("/tutorials/advanced")) && user.role === "normal") return go("/dashboard");
    if (path.startsWith("/simulation") && user.role === "normal") {
      const db = scopedDatabase({ userId: user.id });
      const { data: limits, error } = await db.from("session_limits").select("cooldown_until").eq("user_id", user.id).single();
      if (error) throw new Error("Could not check simulation access");
      if (limits?.cooldown_until && new Date(limits.cooldown_until) > new Date()) return go("/dashboard", { cooldown: limits.cooldown_until });
    }
  }
  return NextResponse.next();
}
