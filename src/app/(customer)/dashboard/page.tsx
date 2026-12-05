"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Gem,
  Swords,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ChevronRight,
  User,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/store/auth-context";
import { apiFetch } from "@/services/api-client";
import { formatDate, formatRupiah, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { MotionCard } from "@/components/shared/MotionCard";

interface OrderSummary {
  id: string;
  orderCode: string;
  type: "TOPUP" | "JOKI" | string;
  status: string;
  totalAmount: number;
  createdAt: string;
  itemName?: string;
}

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<OrderSummary[] | { data: OrderSummary[] }>("/orders/my")
      .then((res) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setOrders(list);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) =>
    ["PENDING", "PAID", "PROCESSING"].includes(o.status?.toUpperCase())
  ).length;
  const completedOrders = orders.filter(
    (o) => o.status?.toUpperCase() === "COMPLETED"
  ).length;
  const totalSpent = orders
    .filter((o) => ["PAID", "PROCESSING", "COMPLETED"].includes(o.status?.toUpperCase()))
    .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Sambutan */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
            Dashboard Member RoadToImo
          </span>
          <SplitTextHeading
            as="h1"
            text={`Selamat Datang, ${user?.name || "Member"}`}
            highlightWords={[user?.name || "Member"]}
            className="text-3xl sm:text-4xl font-bold text-white"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/profil"
            className="px-4 py-2 rounded border border-white/15 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white hover:border-[#e5b869]/50 inline-flex items-center gap-2"
          >
            <User className="w-4 h-4" /> Profil
          </Link>
          <Link
            href="/pesanan"
            className="mlbb-btn-gold px-4 py-2 text-xs inline-flex items-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" /> Semua Pesanan
          </Link>
        </div>
      </div>

      {/* Statistik Ringkas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MotionCard delay={0} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase tracking-wider">Total Pesanan</span>
            <ShoppingBag className="w-4 h-4 text-[#e5b869]" />
          </div>
          <p className="font-[var(--font-display)] text-2xl font-bold text-white">
            {loading ? "..." : totalOrders}
          </p>
        </MotionCard>

        <MotionCard delay={0.05} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase tracking-wider">Sedang Proses</span>
            <Clock className="w-4 h-4 text-[#38bdf8]" />
          </div>
          <p className="font-[var(--font-display)] text-2xl font-bold text-[#38bdf8]">
            {loading ? "..." : activeOrders}
          </p>
        </MotionCard>

        <MotionCard delay={0.1} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase tracking-wider">Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-[var(--font-display)] text-2xl font-bold text-emerald-400">
            {loading ? "..." : completedOrders}
          </p>
        </MotionCard>

        <MotionCard delay={0.15} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase tracking-wider">Total Belanja</span>
            <Wallet className="w-4 h-4 text-[#ffe19c]" />
          </div>
          <p className="font-[var(--font-display)] text-xl sm:text-2xl font-bold text-[#ffe19c] truncate">
            {loading ? "..." : formatRupiah(totalSpent)}
          </p>
        </MotionCard>
      </div>

      {/* Akses Cepat Layanan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/topup/mlbb"
          className="mlbb-panel p-5 flex items-center justify-between gap-4 hover:border-[#38bdf8]/60 transition-colors group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#38bdf8]/15 border border-[#38bdf8]/30 flex items-center justify-center">
              <Gem className="w-6 h-6 text-[#38bdf8]" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-white">
                Top-Up Diamond Cepat
              </h2>
              <p className="text-xs text-slate-400">
                Proses otomatis 24 jam langsung masuk ke akun.
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-[#38bdf8]" />
        </Link>

        <Link
          href="/joki/mlbb"
          className="mlbb-panel p-5 flex items-center justify-between gap-4 hover:border-[#e5b869]/60 transition-colors group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#e5b869]/15 border border-[#e5b869]/30 flex items-center justify-center">
              <Swords className="w-6 h-6 text-[#e5b869]" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-white">
                Order Jasa Joki Rank
              </h2>
              <p className="text-xs text-slate-400">
                Push rank aman bersama pro player RoadToImo.
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-[#ffe19c]" />
        </Link>
      </div>

      {/* Pesanan Terbaru */}
      <section className="mlbb-panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-[#ffe19c]">
            Pesanan Terbaru
          </h2>
          <Link
            href="/pesanan"
            className="text-xs font-semibold text-[#38bdf8] hover:underline"
          >
            Lihat Semua
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            Belum ada riwayat transaksi. Yuk mulai pesanan pertamamu!
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {recentOrders.map((order) => {
              const isJoki = order.type?.toUpperCase() === "JOKI";
              return (
                <Link
                  key={order.id}
                  href={`/pesanan/${order.id}`}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.02] px-2 -mx-2 rounded transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isJoki ? (
                      <Swords className="w-4 h-4 text-[#e5b869] shrink-0" />
                    ) : (
                      <Gem className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-white">{order.orderCode}</p>
                      <p className="text-xs text-slate-400">
                        {order.itemName || (isJoki ? "Jasa Joki Rank" : "Top-Up Diamond")} •{" "}
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                        order.status === "COMPLETED"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                          : "bg-sky-500/15 text-sky-300 border-sky-500/40"
                      )}
                    >
                      {order.status}
                    </span>
                    <span className="font-[var(--font-display)] font-bold text-sm text-[#ffe19c]">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}