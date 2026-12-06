"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MessageSquareQuote,
  Star,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn, formatDate } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminTestimonial {
  id: string;
  customerName?: string | null;
  productName?: string | null;
  rating: number;
  content?: string | null;
  comment?: string | null;
  isVisible: boolean;
  createdAt?: string;
  user?: { name?: string | null; email?: string | null } | null;
}

type VisibilityFilter = "ALL" | "VISIBLE" | "HIDDEN";

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<AdminTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<VisibilityFilter>("ALL");

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadTestimonials = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<
        AdminTestimonial[] | { data: AdminTestimonial[] }
      >("/admin/testimonials");
      setItems(Array.isArray(res) ? res : res.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((t) => {
      if (filter === "VISIBLE" && !t.isVisible) return false;
      if (filter === "HIDDEN" && t.isVisible) return false;

      if (!q) return true;
      const name = (t.customerName || t.user?.name || "").toLowerCase();
      const product = (t.productName || "").toLowerCase();
      const text = (t.content || t.comment || "").toLowerCase();
      return name.includes(q) || product.includes(q) || text.includes(q);
    });
  }, [items, search, filter]);

  const handleToggleVisible = async (item: AdminTestimonial) => {
    setBusyId(item.id);
    setFeedback(null);

    const nextVisible = !item.isVisible;
    const displayName = item.customerName || item.user?.name || "Pelanggan";

    try {
      await apiFetch(`/admin/testimonials/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isVisible: nextVisible }),
      });

      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isVisible: nextVisible } : row
        )
      );

      setFeedback({
        type: "success",
        text: `Testimoni dari "${displayName}" ${
          nextVisible ? "ditampilkan" : "disembunyikan"
        }.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal mengubah status testimoni.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Customer Testimonials"
            highlightWords={["Testimonials"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Moderasi ulasan dan testimoni pelanggan yang ditampilkan di halaman utama.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadTestimonials(true)}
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

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pelanggan, produk, atau isi ulasan..."
            className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(["ALL", "VISIBLE", "HIDDEN"] as VisibilityFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold border transition",
                filter === tab
                  ? "bg-[#e5b869] border-[#e5b869] text-[#070d1c]"
                  : "bg-[#070d1c] border-white/15 text-slate-300 hover:text-white"
              )}
            >
              {tab === "ALL"
                ? `Semua (${items.length})`
                : tab === "VISIBLE"
                  ? `Tampil (${items.filter((i) => i.isVisible).length})`
                  : `Disembunyikan (${items.filter((i) => !i.isVisible).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <MessageSquareQuote className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada testimoni.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            const displayName =
              item.customerName || item.user?.name || "Pelanggan";
            const reviewText = item.content || item.comment || "-";

            return (
              <div
                key={item.id}
                className="mlbb-panel p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        {displayName}
                      </h2>
                      {item.productName && (
                        <p className="text-[11px] text-[#ffe19c]">
                          {item.productName}
                        </p>
                      )}
                    </div>

                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border shrink-0",
                        item.isVisible
                          ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-800/90 border-white/15 text-slate-400"
                      )}
                    >
                      {item.isVisible ? "Tampil" : "Disembunyikan"}
                    </span>
                  </div>

                  {/* Rating Stars */}
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={cn(
                          "w-3.5 h-3.5",
                          idx < (item.rating ?? 5)
                            ? "text-[#e5b869] fill-[#e5b869]"
                            : "text-slate-700"
                        )}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-4">
                    &ldquo;{reviewText}&rdquo;
                  </p>

                  {item.createdAt && (
                    <p className="text-[10px] text-slate-500">
                      {formatDate(item.createdAt)}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/10">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleVisible(item)}
                    className="w-full px-3 py-1.5 rounded bg-[#070d1c] border border-white/15 text-[11px] font-bold text-slate-300 hover:text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : item.isVisible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        Sembunyikan
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        Tampilkan
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}