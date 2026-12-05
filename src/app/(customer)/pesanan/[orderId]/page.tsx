"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  CreditCard,
  PackageCheck,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatDate, formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface OrderDetail {
  id: string;
  orderCode: string;
  type: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  paymentMethodName?: string;
  paymentUrl?: string;
  paymentCode?: string;
  gameUserId?: string;
  gameZoneId?: string;
  gameNickname?: string;
  itemName?: string;
  progress?: Array<{
    id: string;
    note: string;
    createdAt: string;
  }>;
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch<OrderDetail>(`/orders/${id}`)
      .then((data) => setOrder(data))
      .catch((err) =>
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Gagal memuat detail pesanan."
        )
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-80 mlbb-panel animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="mlbb-panel p-6 flex items-center gap-3 text-rose-400">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error || "Pesanan tidak ditemukan."}</span>
        </div>
        <Link
          href="/pesanan"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Riwayat Pesanan
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/pesanan"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Riwayat
      </Link>

      {/* Header Invoice */}
      <div className="mlbb-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400 uppercase tracking-wider">
            Invoice Pesanan
          </p>
          <div className="flex items-center gap-2">
            <SplitTextHeading
              as="h1"
              text={order.orderCode}
              className="text-2xl sm:text-3xl font-bold text-[#ffe19c]"
            />
            <button
              type="button"
              onClick={() => handleCopy(order.orderCode)}
              className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-300"
              title="Salin Nomor Invoice"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> {formatDate(order.createdAt)}
          </p>
        </div>

        <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#38bdf8]/15 text-[#38bdf8] border border-[#38bdf8]/40">
          {order.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Rincian Transaksi */}
        <div className="md:col-span-7 mlbb-panel p-6 space-y-4">
          <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-white border-b border-white/10 pb-3">
            Rincian Transaksi
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Jenis Layanan</span>
              <span className="font-semibold text-white uppercase">{order.type}</span>
            </div>
            {order.itemName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Item / Paket</span>
                <span className="font-semibold text-white text-right">{order.itemName}</span>
              </div>
            )}
            {order.gameUserId && (
              <div className="flex justify-between">
                <span className="text-slate-400">Target ID</span>
                <span className="font-semibold text-white">
                  {order.gameUserId}
                  {order.gameZoneId ? ` (${order.gameZoneId})` : ""}
                </span>
              </div>
            )}
            {order.gameNickname && (
              <div className="flex justify-between">
                <span className="text-slate-400">Nickname</span>
                <span className="font-semibold text-emerald-400">{order.gameNickname}</span>
              </div>
            )}
            {order.paymentMethodName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Metode Bayar</span>
                <span className="font-semibold text-white">{order.paymentMethodName}</span>
              </div>
            )}
            <div className="pt-3 border-t border-white/10 flex justify-between items-center">
              <span className="font-semibold text-slate-200">Total Pembayaran</span>
              <span className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Instruksi Pembayaran / Status */}
        <div className="md:col-span-5 mlbb-panel p-6 space-y-4">
          <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-[#ffe19c] flex items-center gap-2">
            <CreditCard className="w-5 h-5" /> Pembayaran
          </h2>

          {order.status === "PENDING" ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Segera selesaikan pembayaran agar pesanan kamu langsung diproses oleh sistem RoadToImo.
              </p>
              {order.paymentCode && (
                <div className="p-3 rounded bg-[#070d1c] border border-white/10 space-y-1">
                  <p className="text-[11px] text-slate-400">Kode Pembayaran / VA</p>
                  <p className="font-mono text-base font-bold text-white tracking-wider">
                    {order.paymentCode}
                  </p>
                </div>
              )}
              {order.paymentUrl && (
                <a
                  href={order.paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
                >
                  Bayar Sekarang <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-3 p-3.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                Pembayaran telah diterima atau pesanan sedang/sudah diproses. Pantau progres di bawah ini.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Progres */}
      {order.progress && order.progress.length > 0 && (
        <div className="mlbb-panel p-6 space-y-4">
          <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-[#e5b869] flex items-center gap-2">
            <PackageCheck className="w-5 h-5" /> Progres Pengerjaan
          </h2>
          <div className="space-y-3">
            {order.progress.map((step) => (
              <div
                key={step.id}
                className="p-3.5 rounded bg-[#070d1c]/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <p className="text-sm text-slate-200">{step.note}</p>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {formatDate(step.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}