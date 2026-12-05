"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  PlusCircle,
  Trophy,
  Sparkles,
  Users,
  SlidersHorizontal,
} from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { formatRupiah, cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { MotionCard } from "@/components/shared/MotionCard";

export interface GameAccountListing {
  id: string;
  code?: string;
  title: string;
  rank: string;
  totalHeroes?: number;
  totalSkins?: number;
  winrate?: number;
  bindPlatform?: string;
  price: number;
  status: "AVAILABLE" | "BOOKED" | "SOLD" | string;
  thumbnailUrl?: string;
  images?: string[];
  seller?: {
    id: string;
    name: string;
  };
  createdAt: string;
}

const RANK_FILTERS = [
  "ALL",
  "Mythical Immortal",
  "Mythical Glory",
  "Mythic",
  "Legend",
];

export default function AccountMarketplacePage() {
  const [accounts, setAccounts] = useState<GameAccountListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedRank, setSelectedRank] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "PRICE_ASC" | "PRICE_DESC">("NEWEST");

  useEffect(() => {
    apiFetch<GameAccountListing[] | { data: GameAccountListing[] }>("/accounts")
      .then((res) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setAccounts(list);
      })
      .catch(() => setAccounts([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredAccounts = useMemo(() => {
    return accounts
      .filter((acc) => {
        const matchesSearch =
          !search.trim() ||
          acc.title.toLowerCase().includes(search.toLowerCase()) ||
          acc.rank.toLowerCase().includes(search.toLowerCase()) ||
          (acc.code || "").toLowerCase().includes(search.toLowerCase());

        const matchesRank =
          selectedRank === "ALL" ||
          acc.rank.toLowerCase().includes(selectedRank.toLowerCase());

        return matchesSearch && matchesRank;
      })
      .sort((a, b) => {
        if (sortBy === "PRICE_ASC") return a.price - b.price;
        if (sortBy === "PRICE_DESC") return b.price - a.price;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [accounts, search, selectedRank, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Banner */}
      <div className="mlbb-panel p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
            <ShieldCheck className="w-4 h-4" /> 100% Transaksi Dijamin Rekber RoadToImo
          </div>
          <SplitTextHeading
            as="h1"
            text="Marketplace Akun Mobile Legends"
            highlightWords={["Marketplace", "Akun"]}
            className="text-3xl sm:text-4xl font-bold text-white"
          />
          <p className="text-sm text-slate-300">
            Pilih akun sultan siap pakai. Dana pembeli ditahan aman oleh sistem escrow hingga data akun berhasil diamankan.
          </p>
        </div>

        <Link
          href="/jual-akun"
          className="mlbb-btn-gold px-5 py-3 text-xs inline-flex items-center justify-center gap-2 shrink-0"
        >
          <PlusCircle className="w-4 h-4" /> Titip Jual Akun
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="mlbb-panel p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul akun, skin collector, atau kode..."
              className="w-full pl-10 pr-4 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#e5b869] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-[#e5b869]"
            >
              <option value="NEWEST">Terbaru</option>
              <option value="PRICE_ASC">Harga Terendah</option>
              <option value="PRICE_DESC">Harga Tertinggi</option>
            </select>
          </div>
        </div>

        {/* Rank Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {RANK_FILTERS.map((rank) => (
            <button
              key={rank}
              type="button"
              onClick={() => setSelectedRank(rank)}
              className={cn(
                "px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors",
                selectedRank === rank
                  ? "bg-[#e5b869] text-[#070d1c]"
                  : "bg-[#070d1c] text-slate-400 border border-white/10 hover:text-white"
              )}
            >
              {rank === "ALL" ? "Semua Rank" : rank}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Listing Akun */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredAccounts.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <p className="font-semibold text-white">Tidak ada akun yang sesuai filter</p>
          <p className="text-xs text-slate-400">
            Coba ubah kata kunci pencarian atau pilih filter rank lainnya.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAccounts.map((acc, idx) => {
            const isAvailable = acc.status === "AVAILABLE";
            const cover = acc.thumbnailUrl || acc.images?.[0];

            return (
              <MotionCard
                key={acc.id}
                delay={idx * 0.04}
                className="overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-[#0a1329]">
                    <ImageWithFallback
                      src={cover}
                      alt={acc.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0e1a36] via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded text-[11px] font-bold uppercase bg-[#070d1c]/85 border border-[#e5b869]/50 text-[#ffe19c] flex items-center gap-1">
                      <Trophy className="w-3 h-3" /> {acc.rank}
                    </span>
                    <span
                      className={cn(
                        "absolute top-3 right-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                        isAvailable
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                          : "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      )}
                    >
                      {isAvailable ? "Tersedia" : acc.status}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <h2 className="font-[var(--font-display)] text-lg font-bold text-white line-clamp-2 leading-snug">
                      {acc.title}
                    </h2>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                      <div className="p-2 rounded bg-[#070d1c]/80 border border-white/5">
                        <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Users className="w-3 h-3 text-[#38bdf8]" /> Hero
                        </p>
                        <p className="text-xs font-bold text-white mt-0.5">
                          {acc.totalHeroes ?? "-"}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-[#070d1c]/80 border border-white/5">
                        <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#e5b869]" /> Skin
                        </p>
                        <p className="text-xs font-bold text-white mt-0.5">
                          {acc.totalSkins ?? "-"}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-[#070d1c]/80 border border-white/5">
                        <p className="text-[10px] text-slate-400">Winrate</p>
                        <p className="text-xs font-bold text-emerald-400 mt-0.5">
                          {acc.winrate ? `${acc.winrate}%` : "-"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Harga Rekber</p>
                    <p className="font-[var(--font-display)] text-xl font-bold text-[#ffe19c]">
                      {formatRupiah(acc.price)}
                    </p>
                  </div>
                  <Link
                    href={`/akun/${acc.id}`}
                    className="mlbb-btn-gold px-4 py-2 text-xs"
                  >
                    Lihat Detail
                  </Link>
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}
    </div>
  );
}