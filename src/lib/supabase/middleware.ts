import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: refresh session — must run before any route logic
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── 1. Unauthenticated → redirect to login ──────────────────────────────
  const protectedPaths = [
    "/dashboard",
    "/simulation",
    "/tutorials",
    "/payment",
  ];
  const isProtectedPath = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );

  if (!user && isProtectedPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }

  // ── 2. Root → always redirect to /landing ──────────────────────────────
  if (request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/landing";
    return NextResponse.redirect(url);
  }

  // ── 3. Authenticated on auth pages → redirect to landing ───────────────
  const authPaths = ["/auth/login", "/auth/signup"];
  const isAuthPath = authPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );

  if (user && isAuthPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/landing";
    return NextResponse.redirect(url);
  }

  // ── 4. Cooldown enforcement for normal users on /simulation ────────────
  if (user && request.nextUrl.pathname.startsWith("/simulation")) {
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profileRow?.role ?? "normal";

    if (role === "normal") {
      // Check cooldown_until from session_limits via DB
      const { createClient: createSupabaseClient } =
        await import("@supabase/supabase-js");
      const adminClient = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SECRET_KEY!,
      );

      const { data: limits } = await adminClient
        .from("session_limits")
        .select("cooldown_until")
        .eq("user_id", user.id)
        .single();

      if (limits?.cooldown_until) {
        const cooldownEnd = new Date(limits.cooldown_until);
        if (cooldownEnd > new Date()) {
          const url = request.nextUrl.clone();
          url.pathname = "/dashboard";
          url.searchParams.set("cooldown", limits.cooldown_until);
          return NextResponse.redirect(url);
        }
      }
    }
  }

  // ── 5. Role-based access control ───────────────────────────────────────
  if (user) {
    // Read role from the profiles table directly — the JWT's user_metadata
    // is NOT automatically synced when profiles.role changes (e.g. via
    // admin action or SQL), so trusting it here caused real bugs
    // (redirect loops between page-level and middleware role checks).
    // The DB is the single source of truth for role, always.
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profileRow?.role ?? "normal";

    // Admin-only routes
    const adminPaths = ["/dashboard/admin"];
    const isAdminPath = adminPaths.some((path) =>
      request.nextUrl.pathname.startsWith(path),
    );

    if (isAdminPath && role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }

    // Premium-only routes
    const premiumPaths = ["/dashboard/premium", "/tutorials/advanced"];
    const isPremiumPath = premiumPaths.some((path) =>
      request.nextUrl.pathname.startsWith(path),
    );

    if (isPremiumPath && role !== "premium" && role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
