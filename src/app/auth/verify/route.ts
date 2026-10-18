import { NextRequest, NextResponse } from "next/server";
import { verifyEmail } from "@/lib/auth/core";

export async function GET(request: NextRequest) {
  const verified = await verifyEmail(request.nextUrl.searchParams.get("token") ?? "");
  const destination = new URL("/auth/login", request.url);
  destination.searchParams.set(verified ? "message" : "error", verified ? "Email verified. You can now log in." : "Invalid or expired verification link.");
  return NextResponse.redirect(destination);
}
