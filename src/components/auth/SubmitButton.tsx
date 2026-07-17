"use client";

import { useFormStatus } from "react-dom";

interface SubmitButtonProps {
  children: React.ReactNode;
  pendingLabel: string;
}

// useFormStatus reads pending state from the nearest parent <form>'s
// action — this only works as a child of the <form>, not the page itself,
// which is why this is a small isolated client component rather than
// converting the whole (server) page to client. Disabling on submit
// prevents duplicate signups/logins from rapid repeat clicks.
export default function SubmitButton({
  children,
  pendingLabel,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      style={{
        marginTop: 8,
        padding: "13px 0",
        borderRadius: 10,
        border: "none",
        background: pending
          ? "rgba(127,119,221,0.35)"
          : "linear-gradient(135deg, #7F77DD, #378ADD)",
        color: "#fff",
        fontSize: 14,
        fontWeight: 700,
        cursor: pending ? "not-allowed" : "pointer",
        letterSpacing: 0.3,
        boxShadow: pending ? "none" : "0 4px 20px rgba(127,119,221,0.35)",
        transition: "all 0.2s ease",
        opacity: pending ? 0.7 : 1,
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
