"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  ChevronRight,
  ShoppingBag,
  Filter,
} from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { formatRupiah, formatDate, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminOrderItem {
  id: string;
  orderCode: string;
  type: string;
  status: string;
  totalAmount: number;
  packageName?: string;
  itemName?: string;
  customer?: {
    name?: string;
    email?: string;
  };
  booster?: {
    id: string;
    name?: string;
  } | null;
  createdAt: string;
}

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "PAID",
  "PROCESSING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
];

const TYPE_OPTIONS = ["ALL", "TOPUP", "JOKI", "ACCOUNT"];

function getStatusBadgeClass(status: string) {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "PAID":
    case "PROCESSING":
    case "IN_PROGRESS":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "CANCELLED":
    case "REFUNDED":
    case "FAILED":
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    default:
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (typeFilter !== "ALL") params.set("type", typeFilter);
      const query = params.toString() ? `?${params.toString()}` : "";

      const res = await apiFetch<AdminOrderItem[] | { data: AdminOrderItem[] }>(
        `/admin/orders${query}`
      );
      const list = Array.isArray(res) ? res : res.data || [];
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = orders.filter((order) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      order.orderCode?.toLowerCase().includes(q) ||
      order.customer?.name?.toLowerCase().includes(q) ||
      order.customer?.email?.toLowerCase().includes(q) ||
      order.packageName?.toLowerCase().includes(q) ||
      order.itemName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Manajemen Pesanan"
            highlightWords={["Pesanan"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Pantau seluruh transaksi topup, joki, dan pembelian akun serta tugaskan booster.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Segarkan
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="mlbb-panel p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode order, nama/email customer, atau item..."
            className="w-full pl-10 pr-4 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400 px-1">
            <Filter className="w-3.5 h-3.5" />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                Tipe: {t === "ALL" ? "Semua" : t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Status: {s === "ALL" ? "Semua" : s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabel Pesanan */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Tidak ada pesanan yang cocok dengan filter.</p>
        </div>
      ) : (
        <div className="mlbb-panel overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-[#070d1c]/70">
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Item & Tipe</th>
                <th className="py-3.5 px-4">Booster</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-xs">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-white/[0.03] transition">
                  <td className="py-3.5 px-4">
                    <p className="font-mono font-bold text-[#38bdf8]">{order.orderCode}</p>
                    <p className="text-[11px] text-slate-500">{formatDate(order.createdAt)}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-white">{order.customer?.name || "-"}</p>
                    <p className="text-[11px] text-slate-400">{order.customer?.email || "-"}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-200">
                      {order.packageName || order.itemName || "-"}
                    </p>
                    <span className="inline-block mt-0.5 text-[10px] uppercase font-bold text-slate-400">
                      {order.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    {order.booster?.name || (
                      <span className="text-slate-500 italic">Belum ditugaskan</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={cn(
                        "inline-block px-2.5 py-0.5 rounded border text-[10px] font-bold uppercase",
                        getStatusBadgeClass(order.status)
                      )}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-[var(--font-display)] font-bold text-[#ffe19c]">
                    {formatRupiah(order.totalAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-white/5 hover:bg-[#e5b869]/20 border border-white/10 hover:border-[#e5b869]/50 text-slate-200 hover:text-[#ffe19c] font-bold transition"
                    >
                      Kelola <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}