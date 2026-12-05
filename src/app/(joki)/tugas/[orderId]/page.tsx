"use client";

import { useEffect, useState, use, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
  Check,
  Send,
  CheckCircle2,
  Loader2,
  AlertCircle,
  PackageCheck,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatDate, formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface JokiTaskDetail {
  id: string;
  orderCode: string;
  status: string;
  totalAmount: number;
  boosterFee?: number;
  packageName?: string;
  itemName?: string;
  loginMethod?: string;
  accountIdentifier?: string;
  accountPassword?: string;
  requestHero?: string;
  notes?: string;
  createdAt: string;
  progress?: Array<{
    id: string;
    note: string;
    imageUrl?: string;
    createdAt: string;
  }>;
}

export default function JokiTugasDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);

  const [order, setOrder] = useState<JokiTaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const [noteInput, setNoteInput] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [markCompleted, setMarkCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const loadOrder = useCallback(async () => {
    try {
      const data = await apiFetch<JokiTaskDetail>(`/orders/${orderId}`);
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const handleSubmitProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) {
      setFeedback({ type: "error", text: "Catatan progres wajib diisi." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await apiFetch(`/orders/${orderId}/progress`, {
        method: "POST",
        body: JSON.stringify({
          note: noteInput.trim(),
          imageUrl: imageUrlInput.trim() || undefined,
          isCompleted: markCompleted,
        }),
      });
      setNoteInput("");
      setImageUrlInput("");
      setMarkCompleted(false);
      setFeedback({
        type: "success",
        text: markCompleted
          ? "Progres dikirim & order ditandai selesai!"
          : "Update progres berhasil disimpan.",
      });
      await loadOrder();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal mengirim progres.",
      });
    } finally {
      setSubmitting(false);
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
          <span className="text-sm">Tugas joki tidak ditemukan.</span>
        </div>
        <Link href="/tugas" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Tugas
        </Link>
      </div>
    );
  }

  const isCompleted = order.status?.toUpperCase() === "COMPLETED";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/tugas"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Tugas
      </Link>

      {/* Header */}
      <div className="mlbb-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs font-bold text-[#38bdf8]">{order.orderCode}</p>
          <SplitTextHeading
            as="h1"
            text={order.packageName || order.itemName || "Detail Tugas Joki"}
            className="text-2xl sm:text-3xl font-bold text-white"
          />
          <p className="text-xs text-slate-400">Diterima pada {formatDate(order.createdAt)}</p>
        </div>

        <div className="text-right space-y-1">
          <span className="inline-block px-3 py-1 rounded text-xs font-bold uppercase bg-[#38bdf8]/15 text-[#38bdf8] border border-[#38bdf8]/40">
            {order.status}
          </span>
          <p className="font-[var(--font-display)] text-xl font-bold text-[#ffe19c]">
            {formatRupiah(order.boosterFee ?? order.totalAmount)}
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
        {/* Kredensial Akun Customer */}
        <div className="lg:col-span-5 mlbb-panel p-6 space-y-4">
          <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
            Kredensial Login Akun
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded bg-[#070d1c] border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase">Metode Login</span>
              <span className="font-bold text-white text-sm">{order.loginMethod || "-"}</span>
            </div>

            {order.accountIdentifier && (
              <div className="p-3 rounded bg-[#070d1c] border border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[10px] uppercase">Email / ID</span>
                  <span className="font-mono font-bold text-white truncate block">
                    {order.accountIdentifier}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("id", order.accountIdentifier!)}
                  className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                >
                  {copied === "id" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}

            {order.accountPassword && (
              <div className="p-3 rounded bg-[#070d1c] border border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[10px] uppercase">Password</span>
                  <span className="font-mono font-bold text-white truncate block">
                    {showPass ? order.accountPassword : "••••••••••••"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy("pass", order.accountPassword!)}
                    className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                  >
                    {copied === "pass" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="p-3 rounded bg-[#070d1c] border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase">Request Hero</span>
              <span className="font-semibold text-white">{order.requestHero || "Bebas"}</span>
            </div>

            {order.notes && (
              <div className="p-3 rounded bg-white/5 text-slate-300">
                <strong className="text-white block mb-1">Catatan Customer:</strong>
                {order.notes}
              </div>
            )}
          </div>
        </div>

        {/* Form Update Progres & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {!isCompleted && (
            <form onSubmit={handleSubmitProgress} className="mlbb-panel p-6 space-y-4">
              <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
                Update Progres Pengerjaan
              </h2>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Catatan Progres *
                </label>
                <textarea
                  rows={3}
                  required
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Contoh: Win streak 4x, naik ke Mythic Honor 35★..."
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  URL Screenshot Bukti (Opsional)
                </label>
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                  className="rounded border-white/20 bg-[#070d1c]"
                />
                <span>Tandai seluruh target joki sudah selesai (Completed)</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {markCompleted ? "Kirim & Selesaikan Tugas" : "Kirim Laporan Progres"}
              </button>
            </form>
          )}

          {/* Riwayat Progres */}
          <div className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-white flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#38bdf8]" /> Riwayat Progres
            </h2>

            {!order.progress || order.progress.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada laporan progres.</p>
            ) : (
              <div className="space-y-3">
                {order.progress.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded bg-[#070d1c]/70 border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{item.note}</span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    {item.imageUrl && (
                      <a
                        href={item.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#38bdf8] hover:underline inline-block"
                      >
                        Lihat Screenshot Bukti →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}