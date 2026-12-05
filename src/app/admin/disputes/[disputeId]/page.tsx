"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Loader2,
  AlertCircle,
  Scale,
  User,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatDate, formatRupiah, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface DisputeDetail {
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
    status?: string;
    order?: {
      id: string;
      orderCode?: string;
      total?: number;
    } | null;
    buyer?: {
      id: string;
      name?: string;
      email?: string;
    } | null;
    seller?: {
      id: string;
      name?: string;
      email?: string;
    } | null;
  } | null;
}

type ResolutionDecision = "RELEASE_TO_SELLER" | "REFUND_TO_BUYER";

function isResolvedStatus(d: DisputeDetail) {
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

export default function AdminDisputeDetailPage({
  params,
}: {
  params: Promise<{ disputeId: string }>;
}) {
  const { disputeId } = use(params);

  const [dispute, setDispute] = useState<DisputeDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [decision, setDecision] = useState<ResolutionDecision>("REFUND_TO_BUYER");
  const [resolutionNote, setResolutionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadDispute = useCallback(async () => {
    setLoading(true);
    try {
      // Coba endpoint detail terlebih dahulu
      const detail = await apiFetch<DisputeDetail | { data: DisputeDetail }>(
        `/admin/disputes/${disputeId}`
      );
      const parsed = "data" in detail && detail.data ? detail.data : (detail as DisputeDetail);
      setDispute(parsed);
    } catch {
      // Fallback jika backend hanya menyediakan GET /admin/disputes (list)
      try {
        const res = await apiFetch<DisputeDetail[] | { data: DisputeDetail[] }>(
          "/admin/disputes"
        );
        const list = Array.isArray(res) ? res : res.data || [];
        const found = list.find((item) => item.id === disputeId) || null;
        setDispute(found);
      } catch {
        setDispute(null);
      }
    } finally {
      setLoading(false);
    }
  }, [disputeId]);

  useEffect(() => {
    loadDispute();
  }, [loadDispute]);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNote.trim()) {
      setFeedback({
        type: "error",
        text: "Catatan keputusan admin wajib diisi sebelum memutus sengketa.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await apiFetch(`/admin/disputes/${disputeId}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          resolutionNote: resolutionNote.trim(),
        }),
      });
      setResolutionNote("");
      setFeedback({
        type: "success",
        text:
          decision === "RELEASE_TO_SELLER"
            ? "Sengketa diputus: dana rekber dicairkan ke penjual."
            : "Sengketa diputus: dana rekber dikembalikan (refund) ke pembeli.",
      });
      await loadDispute();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal memproses keputusan sengketa.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <div className="h-28 mlbb-panel animate-pulse" />
        <div className="h-72 mlbb-panel animate-pulse" />
      </div>
    );
  }

  if (!dispute) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="mlbb-panel p-6 text-rose-400 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">Data sengketa tidak ditemukan.</span>
        </div>
        <Link
          href="/admin/disputes"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Sengketa
        </Link>
      </div>
    );
  }

  const resolved = isResolvedStatus(dispute);
  const escrowId = dispute.escrowId || dispute.escrow?.id;
  const orderId = dispute.escrow?.order?.id;
  const orderCode = dispute.escrow?.order?.orderCode || escrowId || dispute.id;
  const totalAmount = dispute.escrow?.order?.total;
  const finalNote = dispute.resolutionNote || dispute.resolution;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/admin/disputes"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Sengketa
      </Link>

      {/* Header */}
      <div className="mlbb-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span className="font-mono text-xs font-bold text-[#38bdf8]">{orderCode}</span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded text-[10px] font-bold uppercase border",
                resolved
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-300 border-rose-500/30"
              )}
            >
              {dispute.status}
            </span>
          </div>
          <SplitTextHeading
            as="h1"
            text={`Detail Sengketa #${orderCode}`}
            className="text-2xl sm:text-3xl font-bold text-white"
          />
          <p className="text-xs text-slate-400">
            Dibuka pada {formatDate(dispute.createdAt)}
            {dispute.resolvedAt ? ` • Diputus pada ${formatDate(dispute.resolvedAt)}` : ""}
          </p>
        </div>

        <div className="text-right space-y-2">
          {typeof totalAmount === "number" && (
            <p className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
              {formatRupiah(totalAmount)}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {escrowId && (
              <Link
                href={`/rekber/${escrowId}`}
                target="_blank"
                className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#38bdf8] inline-flex items-center gap-1.5"
              >
                Ruang Rekber <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            {orderId && (
              <Link
                href={`/admin/orders/${orderId}`}
                className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
              >
                Detail Order <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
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
        {/* Kolom Kiri: Pihak Terkait & Bukti */}
        <div className="lg:col-span-5 space-y-6">
          <div className="mlbb-panel p-6 space-y-3 text-xs">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2 flex items-center gap-2">
              <User className="w-4 h-4" /> Pihak Terkait
            </h2>

            <div className="flex justify-between gap-3 py-1.5 border-b border-white/5">
              <span className="text-slate-400">Pelapor</span>
              <div className="text-right">
                <p className="font-semibold text-white">{dispute.openedBy?.name || "-"}</p>
                {dispute.openedBy?.email && (
                  <p className="text-[11px] text-slate-400">{dispute.openedBy.email}</p>
                )}
              </div>
            </div>

            <div className="flex justify-between gap-3 py-1.5 border-b border-white/5">
              <span className="text-slate-400">Pembeli</span>
              <span className="font-semibold text-white text-right">
                {dispute.escrow?.buyer?.name || "-"}
              </span>
            </div>

            <div className="flex justify-between gap-3 py-1.5 border-b border-white/5">
              <span className="text-slate-400">Penjual</span>
              <span className="font-semibold text-white text-right">
                {dispute.escrow?.seller?.name || "-"}
              </span>
            </div>

            {dispute.escrow?.status && (
              <div className="flex justify-between gap-3 py-1.5">
                <span className="text-slate-400">Status Rekber</span>
                <span className="font-mono font-bold text-[#38bdf8]">
                  {dispute.escrow.status}
                </span>
              </div>
            )}
          </div>

          <div className="mlbb-panel p-6 space-y-3 text-xs">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-white border-b border-white/10 pb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#38bdf8]" /> Laporan & Bukti
            </h2>

            <div className="p-3.5 rounded bg-[#070d1c] border border-white/10 text-slate-200 leading-relaxed whitespace-pre-line">
              {dispute.reason || "Tidak ada keterangan tambahan."}
            </div>

            {dispute.evidenceUrl ? (
              <a
                href={dispute.evidenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 border border-[#38bdf8]/40 text-[#38bdf8] font-bold transition"
              >
                Buka Lampiran Bukti <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <p className="text-slate-500 italic">Tidak ada file/tautan bukti yang dilampirkan.</p>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Panel Keputusan Admin */}
        <div className="lg:col-span-7">
          {resolved ? (
            <div className="mlbb-panel p-6 space-y-4">
              <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-emerald-300 border-b border-white/10 pb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Sengketa Sudah Diputus
              </h2>

              <div className="p-4 rounded bg-emerald-500/10 border border-emerald-500/25 space-y-2 text-xs">
                <p className="text-emerald-300 font-bold uppercase">
                  Status Akhir: {dispute.status}
                </p>
                {finalNote && (
                  <p className="text-slate-200 leading-relaxed">
                    <strong className="text-white">Catatan Admin:</strong> {finalNote}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleResolve} className="mlbb-panel p-6 space-y-5">
              <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2 flex items-center gap-2">
                <Scale className="w-4 h-4" /> Keputusan Resolusi Admin
              </h2>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Pilih Arah Pencairan Dana
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision("REFUND_TO_BUYER")}
                    className={cn(
                      "p-4 rounded border text-left transition space-y-1",
                      decision === "REFUND_TO_BUYER"
                        ? "bg-rose-500/20 border-rose-500 text-rose-200"
                        : "bg-[#070d1c] border-white/10 text-slate-400 hover:border-white/25"
                    )}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs uppercase">
                      <RotateCcw className="w-4 h-4" /> Refund ke Pembeli
                    </div>
                    <p className="text-[11px] opacity-80">
                      Batalkan transaksi dan kembalikan dana ke pihak pembeli.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecision("RELEASE_TO_SELLER")}
                    className={cn(
                      "p-4 rounded border text-left transition space-y-1",
                      decision === "RELEASE_TO_SELLER"
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-200"
                        : "bg-[#070d1c] border-white/10 text-slate-400 hover:border-white/25"
                    )}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs uppercase">
                      <CheckCircle2 className="w-4 h-4" /> Cairkan ke Penjual
                    </div>
                    <p className="text-[11px] opacity-80">
                      Selesaikan transaksi dan teruskan dana ke pihak penjual.
                    </p>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Catatan / Dasar Keputusan (Wajib)
                </label>
                <textarea
                  rows={4}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Jelaskan hasil verifikasi bukti dan alasan keputusan admin..."
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Scale className="w-4 h-4" />
                )}
                {decision === "RELEASE_TO_SELLER"
                  ? "Konfirmasi: Cairkan ke Penjual"
                  : "Konfirmasi: Refund ke Pembeli"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}