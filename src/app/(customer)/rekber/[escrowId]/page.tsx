"use client";

import { useEffect, useState, use, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Send,
  RefreshCw,
  ExternalLink,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { useAuth } from "@/store/auth-context";
import { formatRupiah, cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";

type EscrowStatus =
  | "WAITING_PAYMENT"
  | "PAID_HELD"
  | "CREDENTIALS_SENT"
  | "COMPLETED"
  | "DISPUTED"
  | "CANCELLED";

interface EscrowMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "BUYER" | "SELLER" | "ADMIN" | string;
  content: string;
  createdAt: string;
}

interface EscrowOrderDetail {
  id: string;
  code: string;
  status: EscrowStatus;
  amount: number;
  fee?: number;
  totalAmount: number;
  paymentMethodName?: string;
  paymentUrl?: string;
  paymentCode?: string;
  disputeReason?: string;
  createdAt: string;
  account: {
    id: string;
    title: string;
    rank: string;
    thumbnailUrl?: string;
  };
  buyer: {
    id: string;
    name: string;
  };
  seller: {
    id: string;
    name: string;
  };
  credentials?: {
    loginPlatform: string;
    emailOrId: string;
    password: string;
    notes?: string;
  };
  messages?: EscrowMessage[];
}

const STEPS: { key: EscrowStatus; label: string }[] = [
  { key: "WAITING_PAYMENT", label: "Pembayaran" },
  { key: "PAID_HELD", label: "Dana Ditahan" },
  { key: "CREDENTIALS_SENT", label: "Kirim Data Akun" },
  { key: "COMPLETED", label: "Selesai & Cair" },
];

const STATUS_STYLE: Record<EscrowStatus, { label: string; className: string }> = {
  WAITING_PAYMENT: {
    label: "Menunggu Pembayaran",
    className: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  PAID_HELD: {
    label: "Dana Ditahan Rekber",
    className: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  },
  CREDENTIALS_SENT: {
    label: "Data Akun Dikirim",
    className: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  },
  COMPLETED: {
    label: "Transaksi Selesai",
    className: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  DISPUTED: {
    label: "Dalam Mediasi Sengketa",
    className: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
  CANCELLED: {
    label: "Dibatalkan",
    className: "bg-slate-500/20 text-slate-300 border-slate-500/40",
  },
};

export default function EscrowRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();

  const [order, setOrder] = useState<EscrowOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Seller credential form
  const [loginPlatform, setLoginPlatform] = useState("Moonton");
  const [emailOrId, setEmailOrId] = useState("");
  const [password, setPassword] = useState("");
  const [credNotes, setCredNotes] = useState("");
  const [submittingCreds, setSubmittingCreds] = useState(false);

  // Credential viewer state
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Buyer confirm / dispute state
  const [confirming, setConfirming] = useState(false);
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [submittingDispute, setSubmittingDispute] = useState(false);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const data = await apiFetch<EscrowOrderDetail>(`/escrow/orders/${id}`);
        setOrder(data);
      } catch {
        if (!silent) setOrder(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const copyText = (field: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleSendCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrId.trim() || !password.trim()) {
      setActionError("Email/ID dan password akun wajib diisi.");
      return;
    }
    setSubmittingCreds(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await apiFetch(`/escrow/orders/${id}/credentials`, {
        method: "POST",
        body: JSON.stringify({
          loginPlatform,
          emailOrId: emailOrId.trim(),
          password: password.trim(),
          notes: credNotes.trim() || undefined,
        }),
      });
      setActionSuccess("Data akun berhasil dikirim ke ruang rekber.");
      await loadOrder(true);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Gagal mengirim data akun."
      );
    } finally {
      setSubmittingCreds(false);
    }
  };

  const handleConfirmOrder = async () => {
    const ok = window.confirm(
      "Pastikan kamu sudah berhasil login, mengganti password, dan mengamankan akun. Dana akan langsung diteruskan ke penjual. Lanjutkan?"
    );
    if (!ok) return;

    setConfirming(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await apiFetch(`/escrow/orders/${id}/confirm`, { method: "POST" });
      setActionSuccess("Transaksi dikonfirmasi! Dana telah dicairkan ke penjual.");
      await loadOrder(true);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mengonfirmasi transaksi."
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeReason.trim()) {
      setActionError("Tuliskan alasan komplain dengan jelas.");
      return;
    }
    setSubmittingDispute(true);
    setActionError(null);
    try {
      await apiFetch(`/escrow/orders/${id}/dispute`, {
        method: "POST",
        body: JSON.stringify({ reason: disputeReason.trim() }),
      });
      setShowDisputeForm(false);
      setDisputeReason("");
      setActionSuccess("Sengketa diajukan. Admin mediator akan segera masuk.");
      await loadOrder(true);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mengajukan sengketa."
      );
    } finally {
      setSubmittingDispute(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setSendingChat(true);
    try {
      await apiFetch(`/escrow/orders/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: chatInput.trim() }),
      });
      setChatInput("");
      await loadOrder(true);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Gagal mengirim pesan."
      );
    } finally {
      setSendingChat(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 mlbb-panel animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="mlbb-panel p-6 text-rose-400 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span className="text-sm">
            Ruang rekber tidak ditemukan atau kamu tidak memiliki akses.
          </span>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const isBuyer = user?.id === order.buyer.id;
  const isSeller = user?.id === order.seller.id;
  const statusInfo = STATUS_STYLE[order.status] || STATUS_STYLE.WAITING_PAYMENT;
  const currentStepIndex = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
        </Link>

        <button
          type="button"
          onClick={() => loadOrder(true)}
          disabled={refreshing}
          className="px-3 py-1.5 rounded bg-[#070d1c] border border-white/15 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Segarkan Status
        </button>
      </div>

      {/* Header Transaksi & Stepper */}
      <div className="mlbb-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
              <ShieldCheck className="w-4 h-4" /> Ruang Rekber RoadToImo
            </div>
            <h1 className="font-[var(--font-display)] text-2xl font-bold text-white">
              {order.code}
            </h1>
          </div>

          <span
            className={cn(
              "px-3 py-1.5 rounded text-xs font-bold uppercase border",
              statusInfo.className
            )}
          >
            {statusInfo.label}
          </span>
        </div>

        {/* Progress Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((step, idx) => {
            const isCompleted =
              order.status === "COMPLETED" ||
              (currentStepIndex !== -1 && idx < currentStepIndex);
            const isCurrent = idx === currentStepIndex && order.status !== "COMPLETED";

            return (
              <div
                key={step.key}
                className={cn(
                  "p-3 rounded border text-xs flex items-center gap-2.5",
                  isCompleted
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                    : isCurrent
                    ? "bg-[#e5b869]/15 border-[#e5b869] text-[#ffe19c]"
                    : "bg-[#070d1c]/70 border-white/10 text-slate-500"
                )}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 shrink-0" />
                )}
                <span className="font-bold">
                  {idx + 1}. {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Alerts */}
      {actionError && (
        <div className="p-3.5 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="p-3.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Aksi Transaksi & Ruang Chat */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Instruksi Pembayaran (WAITING_PAYMENT) */}
          {order.status === "WAITING_PAYMENT" && (
            <div className="mlbb-panel p-6 space-y-4 border-amber-500/40">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
                {isBuyer
                  ? "Selesaikan Pembayaran ke Rekening Bersama"
                  : "Menunggu Pembeli Menyelesaikan Pembayaran"}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isBuyer
                  ? "Transfer sesuai nominal di bawah ini. Setelah pembayaran terverifikasi otomatis, penjual akan diminta mengirimkan data akun."
                  : "Jangan kirimkan data akun sebelum status berubah menjadi Dana Ditahan Rekber."}
              </p>

              {isBuyer && (
                <div className="p-4 rounded bg-[#070d1c] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Total Bayar</span>
                    <span className="font-bold text-[#ffe19c] text-lg">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                  {order.paymentCode && (
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                      <span className="text-slate-400">Kode Bayar / VA</span>
                      <button
                        type="button"
                        onClick={() => copyText("paycode", order.paymentCode!)}
                        className="font-mono font-bold text-white inline-flex items-center gap-1.5 hover:text-[#ffe19c]"
                      >
                        {order.paymentCode}
                        {copiedField === "paycode" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                  {order.paymentUrl && (
                    <a
                      href={order.paymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mlbb-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2"
                    >
                      Buka Halaman Pembayaran <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. Form Kirim Data Akun (PAID_HELD - khusus Penjual) */}
          {order.status === "PAID_HELD" && (
            <div className="mlbb-panel p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#38bdf8]">
                <KeyRound className="w-5 h-5" />
                <h2 className="font-[var(--font-display)] text-lg font-bold">
                  {isSeller
                    ? "Kirim Data Login Akun ke Pembeli"
                    : "Dana Sudah Aman — Menunggu Penjual Mengirim Data"}
                </h2>
              </div>

              {isSeller ? (
                <form onSubmit={handleSendCredentials} className="space-y-4">
                  <p className="text-xs text-slate-300">
                    Dana pembeli sebesar{" "}
                    <strong className="text-[#ffe19c]">
                      {formatRupiah(order.amount)}
                    </strong>{" "}
                    telah diamankan. Masukkan data login akun di bawah ini.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-slate-400">
                        Platform Login
                      </label>
                      <input
                        type="text"
                        value={loginPlatform}
                        onChange={(e) => setLoginPlatform(e.target.value)}
                        className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-slate-400">
                        Email / Username Akun *
                      </label>
                      <input
                        type="text"
                        required
                        value={emailOrId}
                        onChange={(e) => setEmailOrId(e.target.value)}
                        placeholder="email@domain.com"
                        className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-400">
                      Password Akun *
                    </label>
                    <input
                      type="text"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password saat ini"
                      className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-400">
                      Catatan Tambahan (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={credNotes}
                      onChange={(e) => setCredNotes(e.target.value)}
                      placeholder="Contoh: Siap kirim kode OTP ganti email lewat chat rekber di bawah."
                      className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingCreds}
                    className="mlbb-btn-gold px-5 py-2.5 text-xs inline-flex items-center gap-2"
                  >
                    {submittingCreds ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    Kirim Data Akun
                  </button>
                </form>
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Pembayaran kamu sudah terverifikasi dan ditahan oleh sistem rekber. Penjual telah diberi notifikasi untuk mengirimkan kredensial login di sini.
                </p>
              )}
            </div>
          )}

          {/* 3. Kotak Kredensial & Konfirmasi Pembeli */}
          {order.credentials && (
            <div className="mlbb-panel p-6 space-y-4 border-[#38bdf8]/40">
              <div className="flex items-center justify-between">
                <h2 className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c] flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#38bdf8]" /> Data Login Akun
                </h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded bg-[#070d1c] border border-white/10 text-slate-300">
                  {order.credentials.loginPlatform}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded bg-[#070d1c] border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase text-slate-400">
                      Email / ID Login
                    </p>
                    <p className="text-sm font-mono font-bold text-white truncate">
                      {order.credentials.emailOrId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("email", order.credentials!.emailOrId)}
                    className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                    aria-label="Salin email"
                  >
                    {copiedField === "email" ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="p-3 rounded bg-[#070d1c] border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase text-slate-400">Password</p>
                    <p className="text-sm font-mono font-bold text-white truncate">
                      {showPassword
                        ? order.credentials.password
                        : "••••••••••••"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                      aria-label="Tampilkan password"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText("pass", order.credentials!.password)}
                      className="p-1.5 rounded hover:bg-white/10 text-slate-300"
                      aria-label="Salin password"
                    >
                      {copiedField === "pass" ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {order.credentials.notes && (
                <div className="p-3 rounded bg-white/5 text-xs text-slate-300">
                  <strong className="text-white">Catatan Penjual:</strong>{" "}
                  {order.credentials.notes}
                </div>
              )}

              {/* Tombol Konfirmasi / Komplain untuk Pembeli */}
              {isBuyer && order.status === "CREDENTIALS_SENT" && (
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <p className="text-xs text-slate-300">
                    Cek kelengkapan hero/skin, lalu amankan email & password Moonton sebelum menekan konfirmasi.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleConfirmOrder}
                      disabled={confirming}
                      className="mlbb-btn-gold px-5 py-2.5 text-xs inline-flex items-center gap-2"
                    >
                      {confirming ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      Akun Aman & Cairkan Dana
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowDisputeForm((v) => !v)}
                      className="px-4 py-2.5 rounded bg-rose-500/10 border border-rose-500/40 text-xs font-bold uppercase text-rose-300 hover:bg-rose-500/20 inline-flex items-center gap-2"
                    >
                      <AlertTriangle className="w-4 h-4" /> Ajukan Komplain
                    </button>
                  </div>

                  {showDisputeForm && (
                    <form
                      onSubmit={handleSubmitDispute}
                      className="p-4 rounded bg-rose-950/30 border border-rose-500/30 space-y-3"
                    >
                      <label className="text-xs font-bold text-rose-300 block">
                        Jelaskan Kendala Akun (Admin akan membekukan dana)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        placeholder="Contoh: Password salah / masih ada bind VK yang tidak bisa dilepas..."
                        className="w-full px-3 py-2 rounded bg-[#070d1c] border border-rose-500/30 text-sm text-white focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={submittingDispute}
                          className="px-4 py-2 rounded bg-rose-600 text-white text-xs font-bold uppercase hover:bg-rose-500 inline-flex items-center gap-1.5"
                        >
                          {submittingDispute && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          Kirim Laporan Sengketa
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowDisputeForm(false)}
                          className="px-3 py-2 text-xs text-slate-400 hover:text-white"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Info Sengketa jika DISPUTED */}
          {order.status === "DISPUTED" && (
            <div className="mlbb-panel p-5 border-rose-500/50 bg-rose-950/20 space-y-2">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                <AlertTriangle className="w-5 h-5" /> Transaksi Sedang Dalam Mediasi Admin
              </div>
              {order.disputeReason && (
                <p className="text-xs text-slate-300">
                  Alasan: <strong>{order.disputeReason}</strong>
                </p>
              )}
              <p className="text-xs text-slate-400">
                Dana tetap dibekukan aman di rekening bersama. Gunakan ruang chat di bawah untuk berkoordinasi dengan Admin Mediator.
              </p>
            </div>
          )}

          {/* 4. Ruang Chat Rekber */}
          <div className="mlbb-panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#38bdf8]" /> Chat Ruang Rekber
              </h2>
              <span className="text-[11px] text-slate-400">
                Dipantau Admin Mediator
              </span>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {!order.messages || order.messages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  Belum ada pesan. Gunakan chat ini untuk koordinasi OTP / ganti email.
                </p>
              ) : (
                order.messages.map((msg) => {
                  const isMine = msg.senderId === user?.id;
                  const isAdmin = msg.senderRole === "ADMIN";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col max-w-[85%] space-y-1",
                        isMine ? "ml-auto items-end" : "items-start"
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span className="font-bold text-slate-300">
                          {msg.senderName}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.2 rounded font-bold uppercase",
                            isAdmin
                              ? "bg-[#e5b869]/20 text-[#ffe19c]"
                              : "bg-white/10 text-slate-300"
                          )}
                        >
                          {msg.senderRole}
                        </span>
                      </div>
                      <div
                        className={cn(
                          "px-3.5 py-2.5 rounded-lg text-xs leading-relaxed",
                          isAdmin
                            ? "bg-[#e5b869]/15 border border-[#e5b869]/40 text-[#ffe19c]"
                            : isMine
                            ? "bg-[#1e3a8a]/60 border border-[#38bdf8]/40 text-white"
                            : "bg-[#070d1c] border border-white/10 text-slate-200"
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {order.status !== "CANCELLED" && (
              <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tulis pesan atau kirim kode OTP verifikasi..."
                  className="flex-1 px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="mlbb-btn-gold px-4 py-2.5 text-xs inline-flex items-center gap-1.5"
                >
                  {sendingChat ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Kirim
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan Akun & Rincian Biaya */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 mlbb-panel p-6 space-y-5">
          <h3 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
            Ringkasan Transaksi
          </h3>

          <div className="flex items-center gap-3">
            <div className="w-16 h-12 rounded overflow-hidden bg-[#070d1c] shrink-0">
              <ImageWithFallback
                src={order.account.thumbnailUrl}
                alt={order.account.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <Link
                href={`/akun/${order.account.id}`}
                className="text-sm font-bold text-white hover:text-[#ffe19c] line-clamp-2"
              >
                {order.account.title}
              </Link>
              <p className="text-[11px] text-[#38bdf8]">{order.account.rank}</p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Pembeli</span>
              <span className="font-semibold text-white">
                {order.buyer.name} {isBuyer && "(Kamu)"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Penjual</span>
              <span className="font-semibold text-white">
                {order.seller.name} {isSeller && "(Kamu)"}
              </span>
            </div>
            {order.paymentMethodName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Metode Bayar</span>
                <span className="font-semibold text-white">
                  {order.paymentMethodName}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Harga Akun</span>
              <span className="text-white">{formatRupiah(order.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Biaya Rekber</span>
              <span className="text-white">
                {order.fee ? formatRupiah(order.fee) : "Gratis"}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/10 text-sm">
              <span className="font-bold text-slate-200">Total Transaksi</span>
              <span className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}