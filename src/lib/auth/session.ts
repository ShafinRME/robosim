import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { findSession, SESSION_COOKIE, SESSION_SECONDS } from "./core";

export const currentUser = cache(async () => findSession((await cookies()).get(SESSION_COOKIE)?.value));
export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: SESSION_SECONDS,
  });
}
