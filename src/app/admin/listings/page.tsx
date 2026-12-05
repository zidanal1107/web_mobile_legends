"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Store,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatRupiah, formatDate, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface ModerationListing {
  id: string;
  title: string;
  price: number;
  status: string;
  rankTier?: string;
  skinCount?: number;
  heroCount?: number;
  thumbnailUrl?: string;
  images?: string[];
  rejectionReason?: string;
  seller?: {
    name?: string;
    email?: string;
  };
  createdAt: string;
}

const FILTER_TABS = ["PENDING_REVIEW", "PUBLISHED", "REJECTED", "SOLD", "ALL"];

export default function AdminListingsModerationPage() {
  const [listings, setListings] = useState<ModerationListing[]>([]);
  const [statusFilter, setStatusFilter] = useState("PENDING_REVIEW");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const loadListings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const q = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await apiFetch<ModerationListing[] | { data: ModerationListing[] }>(
        `/admin/listings${q}`
      );
      setListings(Array.isArray(res) ? res : res.data || []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleModerate = async (listingId: string, action: "APPROVE" | "REJECT") => {
    if (action === "REJECT" && !rejectReason.trim()) {
      setFeedback({ type: "error", text: "Isi alasan penolakan terlebih dahulu." });
      return;
    }

    setActionId(listingId);
    setFeedback(null);
    try {
      await apiFetch(`/admin/listings/${listingId}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({
          status: action === "APPROVE" ? "PUBLISHED" : "REJECTED",
          rejectionReason: action === "REJECT" ? rejectReason.trim() : undefined,
        }),
      });
      setRejectTarget(null);
      setRejectReason("");
      setFeedback({
        type: "success",
        text:
          action === "APPROVE"
            ? "Listing disetujui dan tayang di marketplace."
            : "Listing berhasil ditolak.",
      });
      await loadListings(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal memproses moderasi listing.",
      });
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Moderasi Listing Akun"
            highlightWords={["Listing Akun"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Verifikasi kelayakan iklan akun game dari penjual sebelum dipublikasikan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadListings(true)}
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

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={cn(
              "px-3.5 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
              statusFilter === tab
                ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
                : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
            )}
          >
            {tab.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Daftar Listing */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <Store className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Tidak ada listing pada status ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((item) => {
            const thumb = item.thumbnailUrl || item.images?.[0];
            const isBusy = actionId === item.id;
            const isRejectOpen = rejectTarget === item.id;

            return (
              <div key={item.id} className="mlbb-panel p-5 space-y-4">
                <div className="flex flex-col md:flex-row gap-5">
                  <div className="w-full md:w-44 h-28 rounded overflow-hidden bg-[#070d1c] border border-white/10 shrink-0">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-600">
                        Tanpa Foto
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10 text-slate-200 mb-1">
                          {item.status}
                        </span>
                        <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                          {item.title}
                        </h2>
                      </div>
                      <p className="font-[var(--font-display)] text-xl font-bold text-[#ffe19c]">
                        {formatRupiah(item.price)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>Penjual: {item.seller?.name || "-"}</span>
                      <span>Rank: {item.rankTier || "-"}</span>
                      <span>Skin: {item.skinCount ?? "-"}</span>
                      <span>Hero: {item.heroCount ?? "-"}</span>
                      <span>Dibuat: {formatDate(item.createdAt)}</span>
                    </div>

                    {item.rejectionReason && (
                      <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded px-3 py-2">
                        Alasan penolakan: {item.rejectionReason}
                      </p>
                    )}

                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/akun/${item.id}`}
                        target="_blank"
                        className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                      >
                        Pratinjau <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      {item.status !== "PUBLISHED" && item.status !== "SOLD" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleModerate(item.id, "APPROVE")}
                          className="px-3.5 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Setujui & Tayangkan
                        </button>
                      )}

                      {item.status !== "REJECTED" && item.status !== "SOLD" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectTarget(isRejectOpen ? null : item.id);
                            setRejectReason("");
                          }}
                          className="px-3.5 py-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-300 inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isRejectOpen && (
                  <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Tulis alasan penolakan untuk penjual (contoh: screenshot tidak jelas / indikasi akun bind)..."
                      className="flex-1 px-3.5 py-2 rounded bg-[#070d1c] border border-rose-500/40 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleModerate(item.id, "REJECT")}
                      className="px-4 py-2 rounded bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Konfirmasi Tolak
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}