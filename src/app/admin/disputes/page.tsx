"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Loader2,
  AlertCircle,
  Scale,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatRupiah, formatDate, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminDisputeItem {
  id: string;
  escrowId?: string;
  status: string;
  reason: string;
  evidenceUrl?: string | null;
  resolution?: string | null;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  openedBy?: {
    id: string;
    name?: string;
    email?: string;
  } | null;
  escrow?: {
    id: string;
    order?: {
      id: string;
      orderCode?: string;
      total?: number;
    } | null;
    buyer?: {
      id: string;
      name?: string;
    } | null;
    seller?: {
      id: string;
      name?: string;
    } | null;
  } | null;
}

function isResolvedStatus(d: AdminDisputeItem) {
  const s = (d.status || "").toUpperCase();
  return (
    Boolean(d.resolvedAt) ||
    s.includes("RESOLVED") ||
    s.includes("CLOSED") ||
    s.includes("REFUND") ||
    s.includes("RELEASE") ||
    s.includes("DONE")
  );
}

export default function AdminDisputesPage() {
  const [allDisputes, setAllDisputes] = useState<AdminDisputeItem[]>([]);
  const [tab, setTab] = useState<"ACTIVE" | "RESOLVED">("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const loadDisputes = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<AdminDisputeItem[] | { data: AdminDisputeItem[] }>(
        "/admin/disputes"
      );
      setAllDisputes(Array.isArray(res) ? res : res.data || []);
    } catch {
      setAllDisputes([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  const disputes = useMemo(() => {
    return allDisputes.filter((d) =>
      tab === "RESOLVED" ? isResolvedStatus(d) : !isResolvedStatus(d)
    );
  }, [allDisputes, tab]);

  const handleResolve = async (
    disputeId: string,
    decision: "RELEASE_TO_SELLER" | "REFUND_TO_BUYER"
  ) => {
    const resolutionNote = (notes[disputeId] || "").trim();
    if (!resolutionNote) {
      setFeedback({
        type: "error",
        text: "Catatan keputusan admin wajib diisi sebelum memutus sengketa.",
      });
      return;
    }

    setResolvingId(disputeId);
    setFeedback(null);
    try {
      await apiFetch(`/admin/disputes/${disputeId}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          resolutionNote,
        }),
      });
      setFeedback({
        type: "success",
        text:
          decision === "RELEASE_TO_SELLER"
            ? "Sengketa diputus: dana diteruskan ke penjual."
            : "Sengketa diputus: dana dikembalikan (refund) ke pembeli.",
      });
      await loadDisputes(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal memutus sengketa.",
      });
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Resolusi Sengketa Rekber"
            highlightWords={["Sengketa Rekber"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Tinjau bukti transaksi rekber dan tentukan pencairan dana ke penjual atau refund pembeli.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDisputes(true)}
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

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab("ACTIVE")}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
            tab === "ACTIVE"
              ? "bg-rose-500/20 border border-rose-500/60 text-rose-200"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          Sengketa Aktif ({allDisputes.filter((d) => !isResolvedStatus(d)).length})
        </button>
        <button
          type="button"
          onClick={() => setTab("RESOLVED")}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
            tab === "RESOLVED"
              ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          Riwayat Selesai ({allDisputes.filter((d) => isResolvedStatus(d)).length})
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : disputes.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <Scale className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Tidak ada kasus sengketa pada tab ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.map((d) => {
            const isBusy = resolvingId === d.id;
            const resolved = isResolvedStatus(d);
            const escrowId = d.escrowId || d.escrow?.id;
            const orderCode = d.escrow?.order?.orderCode || escrowId || d.id;
            const totalAmount = d.escrow?.order?.total;
            const finalNote = d.resolutionNote || d.resolution;

            return (
              <div key={d.id} className="mlbb-panel p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      <span className="font-mono text-xs font-bold text-[#38bdf8]">
                        {orderCode}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10 text-slate-200">
                        {d.status}
                      </span>
                    </div>
                    <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                      Sengketa Rekber #{orderCode}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Pelapor: <strong className="text-slate-200">{d.openedBy?.name || "-"}</strong> •
                      Pembeli: <strong className="text-slate-200">{d.escrow?.buyer?.name || "-"}</strong> •
                      Penjual: <strong className="text-slate-200">{d.escrow?.seller?.name || "-"}</strong> •
                      {formatDate(d.createdAt)}
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    {typeof totalAmount === "number" && (
                      <p className="font-[var(--font-display)] text-xl font-bold text-[#ffe19c]">
                        {formatRupiah(totalAmount)}
                      </p>
                    )}
                    {escrowId && (
                      <Link
                        href={`/rekber/${escrowId}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs text-[#38bdf8] hover:underline"
                      >
                        Buka Ruang Rekber <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded bg-[#070d1c] border border-white/10 text-xs space-y-2">
                  <p className="text-slate-400 uppercase text-[10px] font-bold">Keluhan / Alasan</p>
                  <p className="text-slate-200 leading-relaxed">{d.reason}</p>
                  {d.evidenceUrl && (
                    <a
                      href={d.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#38bdf8] hover:underline font-semibold"
                    >
                      Lihat Lampiran Bukti <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {!resolved ? (
                  <div className="space-y-3 pt-1">
                    <textarea
                      rows={2}
                      value={notes[d.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                      placeholder="Tulis dasar keputusan admin (wajib diisi)..."
                      className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                    />

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResolve(d.id, "RELEASE_TO_SELLER")}
                        className="px-4 py-2.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold uppercase text-emerald-300 inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Cairkan ke Penjual
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResolve(d.id, "REFUND_TO_BUYER")}
                        className="px-4 py-2.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-bold uppercase text-rose-300 inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Refund ke Pembeli
                      </button>
                    </div>
                  </div>
                ) : (
                  finalNote && (
                    <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200">
                      <strong>Keputusan Admin:</strong> {finalNote}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}