"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Store,
  Users,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { formatRupiah, cn } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface DashboardSummary {
  totalRevenue?: number;
  totalOrders?: number;
  pendingOrders?: number;
  openDisputes?: number;
  pendingListings?: number;
  totalUsers?: number;
}

export default function AdminDashboardSummaryPage() {
  const [summary, setSummary] = useState<DashboardSummary>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const data = await apiFetch<DashboardSummary>("/admin/dashboard/summary");
      setSummary(data || {});
    } catch {
      setSummary({});
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const cards = [
    {
      label: "Total Pendapatan",
      value: formatRupiah(summary.totalRevenue || 0),
      icon: TrendingUp,
      accent: "text-[#ffe19c]",
      href: "/admin/orders",
    },
    {
      label: "Total Pesanan",
      value: String(summary.totalOrders ?? 0),
      icon: ShoppingBag,
      accent: "text-[#38bdf8]",
      href: "/admin/orders",
    },
    {
      label: "Sengketa Rekber Aktif",
      value: String(summary.openDisputes ?? 0),
      icon: AlertTriangle,
      accent: "text-rose-400",
      href: "/admin/disputes",
    },
    {
      label: "Listing Menunggu Moderasi",
      value: String(summary.pendingListings ?? 0),
      icon: Store,
      accent: "text-amber-300",
      href: "/admin/listings",
    },
    {
      label: "Total Pengguna",
      value: String(summary.totalUsers ?? 0),
      icon: Users,
      accent: "text-emerald-400",
      href: "/admin/users",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Dashboard Ringkasan Admin"
            highlightWords={["Ringkasan Admin"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Pantau performa transaksi, moderasi listing akun, dan penanganan sengketa rekber.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadSummary(true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Segarkan Data
        </button>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="mlbb-panel p-5 space-y-3 hover:border-[#e5b869]/50 transition group"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="uppercase tracking-wider">{card.label}</span>
                  <Icon className={cn("w-4 h-4", card.accent)} />
                </div>
                <div className="flex items-end justify-between">
                  <p className={cn("font-[var(--font-display)] text-2xl font-bold", card.accent)}>
                    {card.value}
                  </p>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-[#ffe19c]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Akses Cepat Modul Admin */}
      <div className="mlbb-panel p-6 space-y-4">
        <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
          Akses Cepat Operasional
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <Link
            href="/admin/orders"
            className="p-4 rounded bg-[#070d1c] border border-white/10 hover:border-[#e5b869]/50 space-y-1"
          >
            <p className="font-bold text-white">Kelola Pesanan & Assign Joki</p>
            <p className="text-slate-400">Ubah status order, tugaskan penjoki, atau refund.</p>
          </Link>
          <Link
            href="/admin/disputes"
            className="p-4 rounded bg-[#070d1c] border border-white/10 hover:border-[#e5b869]/50 space-y-1"
          >
            <p className="font-bold text-white">Resolusi Sengketa Rekber</p>
            <p className="text-slate-400">Putuskan pencairan dana ke penjual atau refund pembeli.</p>
          </Link>
          <Link
            href="/admin/listings"
            className="p-4 rounded bg-[#070d1c] border border-white/10 hover:border-[#e5b869]/50 space-y-1"
          >
            <p className="font-bold text-white">Moderasi Listing Akun</p>
            <p className="text-slate-400">Setujui atau tolak iklan akun sebelum tayang publik.</p>
          </Link>
          <Link
            href="/admin/site-images"
            className="p-4 rounded bg-[#070d1c] border border-white/10 hover:border-[#e5b869]/50 space-y-1"
          >
            <p className="font-bold text-white">Banner & Tampilan Situs</p>
            <p className="text-slate-400">Atur hero banner, slot gambar situs, dan media library.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}