"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Gem, Swords, ChevronRight, Clock, Inbox } from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { formatDate, formatRupiah, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface OrderListItem {
  id: string;
  orderCode: string;
  type: "TOPUP" | "JOKI" | string;
  status: string;
  totalAmount: number;
  createdAt: string;
  itemName?: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  PAID: "bg-sky-500/15 text-sky-300 border-sky-500/40",
  PROCESSING: "bg-indigo-500/15 text-indigo-300 border-indigo-500/40",
  COMPLETED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  CANCELLED: "bg-rose-500/15 text-rose-300 border-rose-500/40",
  FAILED: "bg-rose-500/15 text-rose-300 border-rose-500/40",
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"ALL" | "TOPUP" | "JOKI">("ALL");

  useEffect(() => {
    apiFetch<OrderListItem[] | { data: OrderListItem[] }>("/orders/my")
      .then((res) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setOrders(list);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    filterType === "ALL"
      ? orders
      : orders.filter((o) => o.type?.toUpperCase() === filterType);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#e5b869]">
            Transaksi RoadToImo
          </span>
          <SplitTextHeading
            as="h1"
            text="Riwayat Pesanan"
            highlightWords={["Pesanan"]}
            className="text-3xl font-bold text-white"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 bg-[#070d1c] p-1 rounded-lg border border-white/10">
          {(["ALL", "TOPUP", "JOKI"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={cn(
                "px-3.5 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors",
                filterType === tab
                  ? "bg-[#e5b869] text-[#070d1c]"
                  : "text-slate-400 hover:text-white"
              )}
            >
              {tab === "ALL" ? "Semua" : tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-4">
          <Inbox className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <p className="font-semibold text-white">Belum ada pesanan</p>
            <p className="text-xs text-slate-400">
              Mulai top-up diamond atau order jasa joki rank sekarang.
            </p>
          </div>
          <Link
            href="/"
            className="mlbb-btn-gold inline-block px-5 py-2.5 text-xs"
          >
            Jelajahi Layanan
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const isJoki = order.type?.toUpperCase() === "JOKI";
            const badgeStyle =
              STATUS_STYLE[order.status?.toUpperCase()] ||
              "bg-white/10 text-slate-200 border-white/20";

            return (
              <Link
                key={order.id}
                href={`/pesanan/${order.id}`}
                className="mlbb-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#e5b869]/60 transition-colors group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-lg bg-[#070d1c] border border-white/10 flex items-center justify-center shrink-0">
                    {isJoki ? (
                      <Swords className="w-5 h-5 text-[#e5b869]" />
                    ) : (
                      <Gem className="w-5 h-5 text-[#38bdf8]" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-[var(--font-display)] font-bold text-base text-[#ffe19c]">
                        {order.orderCode}
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                          badgeStyle
                        )}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      {order.itemName || (isJoki ? "Layanan Joki Rank" : "Top-Up Diamond")}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-[11px] text-slate-400">Total Bayar</p>
                    <p className="font-[var(--font-display)] text-lg font-bold text-white">
                      {formatRupiah(order.totalAmount)}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-[#ffe19c] transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}