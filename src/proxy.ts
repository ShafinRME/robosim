import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/auth/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/",
    "/landing",
    "/dashboard/:path*",
    "/simulation/:path*",
    "/tutorials/:path*",
    "/auth/:path*",
    "/api/:path*",
    "/payment/:path*",
  ],
};
