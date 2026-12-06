"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn, formatDate } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

type UserRole = "customer" | "seller" | "joki" | "admin";

interface AdminUserItem {
  id: string;
  name?: string | null;
  email: string;
  phone?: string | null;
  role: UserRole | string;
  createdAt: string;
}

const ROLES: { value: UserRole; label: string }[] = [
  { value: "customer", label: "Customer" },
  { value: "seller", label: "Seller" },
  { value: "joki", label: "Joki" },
  { value: "admin", label: "Admin" },
];

const ROLE_BADGE_CLASS: Record<string, string> = {
  admin: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  joki: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  seller: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  customer: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("ALL");

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadUsers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<AdminUserItem[] | { data: AdminUserItem[] }>(
        "/admin/users"
      );
      setUsers(Array.isArray(res) ? res : res.data || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (
        filterRole !== "ALL" &&
        u.role.toLowerCase() !== filterRole.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;

      return (
        (u.name || "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, filterRole]);

  const handleRoleChange = async (user: AdminUserItem, newRole: UserRole) => {
    if (user.role.toLowerCase() === newRole) return;
    setUpdatingId(user.id);
    setFeedback(null);

    try {
      await apiFetch(`/admin/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      setFeedback({
        type: "success",
        text: `Role "${user.name || user.email}" berhasil diubah menjadi ${newRole.toUpperCase()}.`,
      });
      await loadUsers(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal mengubah role pengguna.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Manajemen Pengguna"
            highlightWords={["Pengguna"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Kelola daftar pengguna dan hak akses role (Customer, Seller, Joki, Admin).
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadUsers(true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Segarkan
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded text-xs flex items-center gap-2 border ${
            feedback.type === "error"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau nomor HP..."
            className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterRole("ALL")}
            className={cn(
              "px-3.5 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
              filterRole === "ALL"
                ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
                : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
            )}
          >
            Semua
          </button>
          {ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setFilterRole(r.value)}
              className={cn(
                "px-3.5 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
                filterRole === r.value
                  ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
                  : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Tidak ada pengguna yang cocok dengan filter.
          </p>
        </div>
      ) : (
        <div className="mlbb-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="p-4">Pengguna</th>
                <th className="p-4">Kontak</th>
                <th className="p-4">Role Saat Ini</th>
                <th className="p-4">Bergabung</th>
                <th className="p-4 text-right">Ubah Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.map((user) => {
                const isBusy = updatingId === user.id;
                const currentRole = user.role.toLowerCase();
                return (
                  <tr key={user.id} className="hover:bg-white/[0.02]">
                    <td className="p-4">
                      <p className="font-bold text-white">{user.name || "-"}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {user.id}
                      </p>
                    </td>
                    <td className="p-4">
                      <p className="text-slate-200">{user.email}</p>
                      {user.phone && (
                        <p className="text-[11px] text-slate-400">{user.phone}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                          ROLE_BADGE_CLASS[currentRole] ||
                            ROLE_BADGE_CLASS.customer
                        )}
                      >
                        {currentRole}
                      </span>
                    </td>
                    <td className="p-4 text-slate-400">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 text-[#e5b869] animate-spin" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-[#e5b869]" />
                        )}
                        <select
                          disabled={isBusy}
                          value={currentRole}
                          onChange={(e) =>
                            handleRoleChange(user, e.target.value as UserRole)
                          }
                          className="px-2.5 py-1.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869] disabled:opacity-50"
                        >
                          {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}