"use client";

import { useState } from "react";
import { Search, Loader2, PackageCheck, Clock, AlertCircle } from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { OrderTrackResult } from "@/types/api";
import { formatDate, formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

export default function TrackOrderPage() {
  const [orderCode, setOrderCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCode.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await apiFetch<OrderTrackResult>(
        `/orders/track/${encodeURIComponent(orderCode.trim())}`
      );
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Nomor pesanan tidak ditemukan."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
          Lacak Transaksi Tanpa Login
        </p>
        <SplitTextHeading
          as="h1"
          text="Cek Status Pesanan RoadToImo"
          highlightWords={["Status", "RoadToImo"]}
          className="text-3xl sm:text-4xl font-bold text-white"
        />
      </div>

      <form onSubmit={handleTrack} className="mlbb-panel p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={orderCode}
          onChange={(e) => setOrderCode(e.target.value)}
          placeholder="Masukkan Nomor Invoice (Contoh: RTI-2026XXXX)"
          className="flex-1 px-4 py-3 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
        />
        <button
          type="submit"
          disabled={loading || !orderCode.trim()}
          className="mlbb-btn-gold px-6 py-3 text-xs flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Lacak
        </button>
      </form>

      {error && (
        <div className="mlbb-panel p-4 flex items-center gap-3 text-sm text-rose-400 border-rose-500/40">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mlbb-panel p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-xs text-slate-400">Nomor Pesanan</p>
              <p className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
                {result.orderCode}
              </p>
            </div>
            <span className="px-3 py-1 rounded text-xs font-bold uppercase bg-[#38bdf8]/15 text-[#38bdf8] border border-[#38bdf8]/40">
              {result.status}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-400">Layanan</p>
              <p className="font-semibold text-white uppercase">{result.type}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Pembayaran</p>
              <p className="font-semibold text-[#ffe19c]">{formatRupiah(result.totalAmount)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Tanggal Order</p>
              <p className="font-semibold text-white">{formatDate(result.createdAt)}</p>
            </div>
          </div>

          {result.progress && result.progress.length > 0 && (
            <div className="pt-4 border-t border-white/10 space-y-3">
              <h3 className="font-[var(--font-display)] text-sm font-bold uppercase tracking-wider text-[#e5b869] flex items-center gap-2">
                <PackageCheck className="w-4 h-4" /> Riwayat Progres
              </h3>
              <div className="space-y-3">
                {result.progress.map((step) => (
                  <div
                    key={step.id}
                    className="p-3 rounded bg-[#070d1c]/70 border border-white/10 flex items-start justify-between gap-3"
                  >
                    <p className="text-sm text-slate-200">{step.note}</p>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" /> {formatDate(step.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}