"use client";

import { logout } from "@/app/auth/actions";

export default function LogoutButton() {
  return (
    <button
      onClick={() => logout()}
      style={{
        padding: "8px 18px",
        borderRadius: 8,
        border: "1px solid rgba(239,68,68,0.35)",
        background: "rgba(239,68,68,0.08)",
        color: "#EF4444",
        fontSize: 13,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      Log Out
    </button>
  );
}
