"use client";

import { useEffect, useState, use, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  UserCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  PackageCheck,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatDate, formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface BoosterUser {
  id: string;
  name: string;
  email: string;
}

interface AdminOrderDetail {
  id: string;
  orderCode: string;
  type: string;
  status: string;
  totalAmount: number;
  packageName?: string;
  itemName?: string;
  gameUserId?: string;
  gameServerId?: string;
  loginMethod?: string;
  accountIdentifier?: string;
  requestHero?: string;
  notes?: string;
  createdAt: string;
  customer?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  booster?: {
    id: string;
    name: string;
  } | null;
  progress?: Array<{
    id: string;
    note: string;
    imageUrl?: string;
    createdAt: string;
  }>;
}

const ORDER_STATUSES = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
];

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [boosters, setBoosters] = useState<BoosterUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedBoosterId, setSelectedBoosterId] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [savingStatus, setSavingStatus] = useState(false);
  const [assigningBooster, setAssigningBooster] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const loadData = useCallback(async () => {
    try {
      const [orderData, boosterRes] = await Promise.all([
        apiFetch<AdminOrderDetail>(`/admin/orders/${orderId}`),
        apiFetch<BoosterUser[] | { data: BoosterUser[] }>("/admin/users?role=JOKI").catch(
          () => []
        ),
      ]);
      setOrder(orderData);
      setSelectedStatus(orderData.status || "");
      setSelectedBoosterId(orderData.booster?.id || "");
      const boosterList = Array.isArray(boosterRes) ? boosterRes : boosterRes.data || [];
      setBoosters(boosterList);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStatus(true);
    setFeedback(null);
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: selectedStatus,
          note: adminNote.trim() || undefined,
        }),
      });
      setAdminNote("");
      setFeedback({ type: "success", text: `Status pesanan diperbarui ke ${selectedStatus}.` });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal memperbarui status pesanan.",
      });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAssignBooster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoosterId) {
      setFeedback({ type: "error", text: "Pilih booster terlebih dahulu." });
      return;
    }

    setAssigningBooster(true);
    setFeedback(null);
    try {
      await apiFetch(`/admin/orders/${orderId}/assign-joki`, {
        method: "PATCH",
        body: JSON.stringify({ boosterId: selectedBoosterId }),
      });
      setFeedback({ type: "success", text: "Booster berhasil ditugaskan ke order ini." });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal menugaskan booster.",
      });
    } finally {
      setAssigningBooster(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-80 mlbb-panel animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="mlbb-panel p-6 text-rose-400 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">Data pesanan tidak ditemukan.</span>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Pesanan
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Pesanan
      </Link>

      {/* Header */}
      <div className="mlbb-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#38bdf8]">{order.orderCode}</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10 text-slate-200">
              {order.type}
            </span>
          </div>
          <SplitTextHeading
            as="h1"
            text={order.packageName || order.itemName || "Detail Pesanan"}
            className="text-2xl sm:text-3xl font-bold text-white"
          />
          <p className="text-xs text-slate-400">Dibuat pada {formatDate(order.createdAt)}</p>
        </div>

        <div className="text-right space-y-1">
          <span className="inline-block px-3 py-1 rounded text-xs font-bold uppercase bg-[#e5b869]/15 text-[#ffe19c] border border-[#e5b869]/40">
            {order.status}
          </span>
          <p className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
            {formatRupiah(order.totalAmount)}
          </p>
        </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Info Customer & Target */}
        <div className="lg:col-span-5 space-y-6">
          <div className="mlbb-panel p-6 space-y-3 text-xs">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
              Informasi Customer & Target
            </h2>

            <div className="flex justify-between gap-3 py-1 border-b border-white/5">
              <span className="text-slate-400">Customer</span>
              <span className="font-semibold text-white text-right">
                {order.customer?.name || "-"}
              </span>
            </div>
            <div className="flex justify-between gap-3 py-1 border-b border-white/5">
              <span className="text-slate-400">Email</span>
              <span className="text-slate-200 text-right">{order.customer?.email || "-"}</span>
            </div>
            {order.gameUserId && (
              <div className="flex justify-between gap-3 py-1 border-b border-white/5">
                <span className="text-slate-400">User ID (Server)</span>
                <span className="font-mono font-bold text-white">
                  {order.gameUserId} {order.gameServerId ? `(${order.gameServerId})` : ""}
                </span>
              </div>
            )}
            {order.loginMethod && (
              <div className="flex justify-between gap-3 py-1 border-b border-white/5">
                <span className="text-slate-400">Login Method</span>
                <span className="font-semibold text-white">{order.loginMethod}</span>
              </div>
            )}
            {order.accountIdentifier && (
              <div className="flex justify-between gap-3 py-1 border-b border-white/5">
                <span className="text-slate-400">Akun Target</span>
                <span className="font-mono text-white">{order.accountIdentifier}</span>
              </div>
            )}
            {order.requestHero && (
              <div className="flex justify-between gap-3 py-1 border-b border-white/5">
                <span className="text-slate-400">Request Hero</span>
                <span className="text-white">{order.requestHero}</span>
              </div>
            )}
            {order.notes && (
              <div className="p-3 rounded bg-white/5 text-slate-300 mt-2">
                <strong className="text-white block mb-1">Catatan Customer:</strong>
                {order.notes}
              </div>
            )}
          </div>

          {/* Riwayat Progres */}
          <div className="mlbb-panel p-6 space-y-3">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-white flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#38bdf8]" /> Log Progres
            </h2>
            {!order.progress || order.progress.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada update progres.</p>
            ) : (
              <div className="space-y-2.5">
                {order.progress.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded bg-[#070d1c]/70 border border-white/10 text-xs space-y-1"
                  >
                    <p className="text-slate-200">{item.note}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatDate(item.createdAt)}</span>
                      {item.imageUrl && (
                        <a
                          href={item.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#38bdf8] hover:underline"
                        >
                          Bukti →
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Panel Kontrol Admin */}
        <div className="lg:col-span-7 space-y-6">
          {/* Update Status */}
          <form onSubmit={handleUpdateStatus} className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
              Ubah Status Pesanan
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Status Baru</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Catatan Admin (Opsional)
              </label>
              <textarea
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Alasan perubahan status atau keterangan tambahan..."
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <button
              type="submit"
              disabled={savingStatus}
              className="mlbb-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2"
            >
              {savingStatus ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Simpan Perubahan Status
            </button>
          </form>

          {/* Assign Joki / Booster */}
          {order.type?.toUpperCase() === "JOKI" && (
            <form onSubmit={handleAssignBooster} className="mlbb-panel p-6 space-y-4">
              <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#38bdf8] border-b border-white/10 pb-2">
                Penugasan Booster (Joki)
              </h2>

              <p className="text-xs text-slate-400">
                Booster saat ini:{" "}
                <strong className="text-white">
                  {order.booster?.name || "Belum ditugaskan"}
                </strong>
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Pilih Akun Booster
                </label>
                <select
                  value={selectedBoosterId}
                  onChange={(e) => setSelectedBoosterId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#38bdf8]"
                >
                  <option value="">-- Pilih Booster --</option>
                  {boosters.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.email})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={assigningBooster || !selectedBoosterId}
                className="w-full py-2.5 rounded bg-[#38bdf8]/20 hover:bg-[#38bdf8]/30 border border-[#38bdf8]/50 text-xs font-bold uppercase text-[#38bdf8] flex items-center justify-center gap-2 disabled:opacity-50 transition"
              >
                {assigningBooster ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
                Tugaskan Booster
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}