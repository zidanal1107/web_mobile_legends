"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Swords,
  CheckCircle2,
  Clock,
  RefreshCw,
  ChevronRight,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { formatRupiah, formatDate, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface JokiOrderItem {
  id: string;
  orderCode: string;
  type: string;
  status: string;
  totalAmount: number;
  boosterFee?: number;
  packageName?: string;
  itemName?: string;
  loginMethod?: string;
  requestHero?: string;
  createdAt: string;
}

export default function JokiTugasListPage() {
  const [orders, setOrders] = useState<JokiOrderItem[]>([]);
  const [tab, setTab] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await apiFetch<JokiOrderItem[] | { data: JokiOrderItem[] }>("/orders?type=JOKI");
      const list = Array.isArray(res) ? res : res.data || [];
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const activeOrders = orders.filter((o) =>
    ["PAID", "PROCESSING", "IN_PROGRESS"].includes(o.status?.toUpperCase())
  );
  const completedOrders = orders.filter((o) => o.status?.toUpperCase() === "COMPLETED");
  const totalFee = completedOrders.reduce(
    (acc, o) => acc + (o.boosterFee ?? o.totalAmount ?? 0),
    0
  );

  const displayed = tab === "ACTIVE" ? activeOrders : completedOrders;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Tugas Joki Saya"
            highlightWords={["Tugas Joki"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Kelola order rank yang ditugaskan kepadamu dan laporkan progres pengerjaan.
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

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mlbb-panel p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Tugas Aktif</p>
            <p className="font-[var(--font-display)] text-2xl font-bold text-white">
              {activeOrders.length}
            </p>
          </div>
        </div>

        <div className="mlbb-panel p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Tugas Selesai</p>
            <p className="font-[var(--font-display)] text-2xl font-bold text-white">
              {completedOrders.length}
            </p>
          </div>
        </div>

        <div className="mlbb-panel p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-[#e5b869]/15 border border-[#e5b869]/30 flex items-center justify-center text-[#ffe19c]">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Akumulasi Selesai</p>
            <p className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
              {formatRupiah(totalFee)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab("ACTIVE")}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
            tab === "ACTIVE"
              ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          Sedang Dikerjakan ({activeOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("COMPLETED")}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
            tab === "COMPLETED"
              ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          Riwayat Selesai ({completedOrders.length})
        </button>
      </div>

      {/* Daftar Tugas */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="mlbb-panel p-10 text-center space-y-2">
          <Swords className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada tugas pada kategori ini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((order) => (
            <Link
              key={order.id}
              href={`/tugas/${order.id}`}
              className="mlbb-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#e5b869]/60 transition group"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#38bdf8]">
                    {order.orderCode}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10 text-slate-200">
                    {order.status}
                  </span>
                </div>
                <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                  {order.packageName || order.itemName || "Paket Joki Rank"}
                </h2>
                <p className="text-xs text-slate-400">
                  Login: {order.loginMethod || "-"} • Hero:{" "}
                  {order.requestHero || "Bebas"} • {formatDate(order.createdAt)}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
                <div className="sm:text-right">
                  <p className="text-[10px] uppercase text-slate-400">Nilai Tugas</p>
                  <p className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
                    {formatRupiah(order.boosterFee ?? order.totalAmount)}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-[#ffe19c]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}