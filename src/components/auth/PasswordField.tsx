"use client";

import { useState } from "react";

export default function PasswordField({
  name,
  label,
  required,
  minLength,
}: {
  name: string;
  label: string;
  required?: boolean;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          name={name}
          type={visible ? "text" : "password"}
          required={required}
          minLength={minLength}
          style={{
            width: "100%",
            padding: "10px 40px 10px 12px",
            borderRadius: 8,
            border: "1px solid rgba(127,119,221,0.25)",
            background: "rgba(255,255,255,0.03)",
            color: "#fff",
            fontSize: 14,
            outline: "none",
            boxSizing: "border-box",
          }}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          tabIndex={-1}
          style={{
            position: "absolute",
            right: 10,
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 16,
            opacity: 0.5,
            color: "#fff",
            padding: 4,
            lineHeight: 1,
          }}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? "🙈" : "👁"}
        </button>
      </div>
    </div>
  );
}
