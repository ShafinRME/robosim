"use client";

import { useState } from "react";
import Link from "next/link";
import { logout } from "@/app/auth/actions";

const NAV_LINKS = [
  { label: "Features", href: "/landing#features" },
  { label: "Benchmark", href: "/landing#benchmark" },
  { label: "Pricing", href: "/landing#pricing" },
  { label: "Research", href: "/landing#research" },
];

interface MobileMenuProps {
  isLoggedIn: boolean;
  firstName: string | null;
  role: "normal" | "premium" | "admin";
  tutorialsHref: string;
  dashboardHref: string;
}

export default function MobileMenu({
  isLoggedIn,
  firstName,
  role,
  tutorialsHref,
  dashboardHref,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  const links = [
    ...NAV_LINKS.slice(0, 2),
    { label: "Tutorials", href: tutorialsHref },
    ...NAV_LINKS.slice(2),
  ];

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "none",
          background: "none",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 8,
          padding: "6px 10px",
          cursor: "pointer",
          flexDirection: "column",
          gap: 4,
          alignItems: "center",
          justifyContent: "center",
        }}
        className="mobile-hamburger"
        aria-label="Toggle menu"
      >
        <span
          style={{
            display: "block",
            width: 18,
            height: 1.5,
            background: open ? "#7F77DD" : "rgba(255,255,255,0.7)",
            borderRadius: 2,
            transform: open ? "rotate(45deg) translate(4px, 4px)" : "none",
            transition: "all 0.2s ease",
          }}
        />
        <span
          style={{
            display: "block",
            width: 18,
            height: 1.5,
            background: open ? "transparent" : "rgba(255,255,255,0.7)",
            borderRadius: 2,
            transition: "all 0.2s ease",
          }}
        />
        <span
          style={{
            display: "block",
            width: 18,
            height: 1.5,
            background: open ? "#7F77DD" : "rgba(255,255,255,0.7)",
            borderRadius: 2,
            transform: open ? "rotate(-45deg) translate(4px, -4px)" : "none",
            transition: "all 0.2s ease",
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: "fixed",
            top: 66,
            left: 0,
            right: 0,
            height: "calc(100dvh - 66px)",
            background: "rgba(10,10,10,0.98)",
            backdropFilter: "blur(20px)",
            borderTop: "1px solid rgba(127,119,221,0.2)",
            padding: "16px 20px 24px",
            zIndex: 999,
            display: "flex",
            flexDirection: "column",
            gap: 4,
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              style={{
                padding: "12px 16px",
                borderRadius: 10,
                fontSize: 15,
                fontWeight: 500,
                color: "rgba(255,255,255,0.75)",
                textDecoration: "none",
                border: "1px solid transparent",
                transition: "all 0.15s ease",
              }}
            >
              {link.label}
            </Link>
          ))}

          <div
            style={{
              height: 1,
              background: "rgba(255,255,255,0.06)",
              margin: "8px 0",
            }}
          />

          {isLoggedIn ? (
            <>
              <div
                style={{
                  padding: "8px 16px",
                  fontSize: 13,
                  color: "rgba(255,255,255,0.45)",
                }}
              >
                {role === "admin" && "🛡 "}
                {role === "premium" && "⭐ "}
                Hi, {firstName ?? "there"}
              </div>
              <Link
                href={dashboardHref}
                onClick={() => setOpen(false)}
                style={{
                  padding: "12px 16px",
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 600,
                  color: "#9C94F0",
                  textDecoration: "none",
                  border: "1px solid rgba(127,119,221,0.35)",
                  background: "rgba(127,119,221,0.08)",
                  textAlign: "center",
                }}
              >
                Dashboard
              </Link>
              <button
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 600,
                  color: "#EF4444",
                  background: "rgba(239,68,68,0.08)",
                  border: "1px solid rgba(239,68,68,0.25)",
                  marginTop: 6,
                  cursor: "pointer",
                }}
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                onClick={() => setOpen(false)}
                style={{
                  padding: "12px 16px",
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 500,
                  color: "rgba(255,255,255,0.6)",
                  textDecoration: "none",
                }}
              >
                Log In
              </Link>
              <Link
                href="/auth/signup"
                onClick={() => setOpen(false)}
                style={{
                  padding: "12px 16px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#fff",
                  textDecoration: "none",
                  background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                  textAlign: "center",
                  boxShadow: "0 0 20px rgba(127,119,221,0.3)",
                }}
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .mobile-hamburger {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
}
