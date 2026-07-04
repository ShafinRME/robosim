"use client";

import { useState, useTransition, useEffect } from "react";
import {
  getAdminUsers,
  updateUserRole,
  type AdminUserRow,
} from "@/app/actions/admin";

const ROLE_COLORS: Record<string, string> = {
  normal: "#7F77DD",
  premium: "#FBBF24",
  admin: "#D85A30",
};

export default function UserManagementTable() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isPending, startTransition] = useTransition();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / 20));

  const loadUsers = (targetPage: number, targetSearch: string) => {
    startTransition(async () => {
      const res = await getAdminUsers(targetPage, targetSearch);
      if (res.authorized) {
        setUsers(res.users ?? []);
        setTotalCount(res.totalCount ?? 0);
      }
    });
  };

  useEffect(() => {
    loadUsers(1, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    loadUsers(1, value);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadUsers(newPage, search);
  };

  const handleRoleChange = (
    userId: string,
    newRole: "normal" | "premium" | "admin",
  ) => {
    setErrorMsg(null);
    setUpdatingId(userId);
    startTransition(async () => {
      const res = await updateUserRole(userId, newRole);
      if (!res.success) {
        setErrorMsg(res.error ?? "Failed to update role");
      } else {
        loadUsers(page, search);
      }
      setUpdatingId(null);
    });
  };

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          👥 User Management
        </h3>
        <input
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name or email..."
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid rgba(127,119,221,0.25)",
            background: "rgba(255,255,255,0.03)",
            color: "#fff",
            fontSize: 13,
            outline: "none",
            minWidth: 220,
          }}
        />
      </div>

      {errorMsg && (
        <div
          style={{
            fontSize: 12,
            color: "#EF4444",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 8,
            padding: "8px 12px",
            marginBottom: 12,
          }}
        >
          {errorMsg}
        </div>
      )}

      <div style={{ overflowX: "auto" }}>
        <table
          style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
        >
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              {["Name", "Email", "University", "Joined", "Role"].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr
                key={u.id}
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
              >
                <td style={{ padding: "10px", color: "rgba(255,255,255,0.8)" }}>
                  {u.first_name} {u.last_name}
                </td>
                <td style={{ padding: "10px", color: "rgba(255,255,255,0.5)" }}>
                  {u.email}
                </td>
                <td style={{ padding: "10px", color: "rgba(255,255,255,0.4)" }}>
                  {u.university ?? "—"}
                </td>
                <td style={{ padding: "10px", color: "rgba(255,255,255,0.4)" }}>
                  {new Date(u.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td style={{ padding: "10px" }}>
                  <select
                    value={u.role}
                    disabled={updatingId === u.id}
                    onChange={(e) =>
                      handleRoleChange(
                        u.id,
                        e.target.value as "normal" | "premium" | "admin",
                      )
                    }
                    style={{
                      padding: "5px 10px",
                      borderRadius: 7,
                      border: `1px solid ${ROLE_COLORS[u.role]}40`,
                      background: `${ROLE_COLORS[u.role]}12`,
                      color: ROLE_COLORS[u.role],
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: updatingId === u.id ? "not-allowed" : "pointer",
                      opacity: updatingId === u.id ? 0.5 : 1,
                    }}
                  >
                    <option value="normal">Normal</option>
                    <option value="premium">Premium</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isPending && (
        <div
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.3)",
            marginTop: 12,
          }}
        >
          Loading...
        </div>
      )}

      {/* Pagination */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 16,
        }}
      >
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
          {totalCount} user{totalCount !== 1 ? "s" : ""} total
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => handlePageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            style={{
              padding: "6px 12px",
              borderRadius: 7,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "transparent",
              color:
                page === 1 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.6)",
              fontSize: 12,
              cursor: page === 1 ? "not-allowed" : "pointer",
            }}
          >
            ← Prev
          </button>
          <span
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              padding: "6px 4px",
            }}
          >
            {page} / {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            style={{
              padding: "6px 12px",
              borderRadius: 7,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "transparent",
              color:
                page >= totalPages
                  ? "rgba(255,255,255,0.2)"
                  : "rgba(255,255,255,0.6)",
              fontSize: 12,
              cursor: page >= totalPages ? "not-allowed" : "pointer",
            }}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
