"use client";

import { useState } from "react";
import Link from "next/link";

const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Benchmark", href: "/#benchmark" },
  { label: "Tutorials", href: "/#tutorials" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Research", href: "/#research" },
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Hamburger button — only visible on mobile */}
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

      {/* Dropdown menu */}
      {open && (
        <div
          style={{
            position: "fixed",
            top: 64,
            left: 0,
            right: 0,
            background: "rgba(10,10,10,0.97)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(127,119,221,0.2)",
            padding: "16px 20px 24px",
            zIndex: 999,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {NAV_LINKS.map((link) => (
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
