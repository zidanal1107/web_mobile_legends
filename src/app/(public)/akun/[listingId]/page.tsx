"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Trophy,
  Users,
  Sparkles,
  Percent,
  Link2,
  CreditCard,
  Lock,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { useAuth } from "@/store/auth-context";
import { PaymentMethod } from "@/types/api";
import { formatRupiah, cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AccountDetail {
  id: string;
  code?: string;
  title: string;
  description?: string;
  rank: string;
  totalHeroes?: number;
  totalSkins?: number;
  winrate?: number;
  emblemLevel?: string;
  bindPlatform?: string;
  price: number;
  status: string;
  thumbnailUrl?: string;
  images?: string[];
  seller?: {
    id: string;
    name: string;
  };
}

export default function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [account, setAccount] = useState<AccountDetail | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | undefined>(undefined);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<AccountDetail>(`/accounts/${id}`),
      apiFetch<PaymentMethod[]>("/payment-methods"),
    ]).then(([aRes, pRes]) => {
      if (aRes.status === "fulfilled") {
        setAccount(aRes.value);
        setSelectedImage(aRes.value.thumbnailUrl || aRes.value.images?.[0]);
      }
      if (pRes.status === "fulfilled") {
        setPaymentMethods((pRes.value || []).filter((m) => m.isActive));
      }
      setLoading(false);
    });
  }, [id]);

  const handleBuyEscrow = async () => {
    if (!user) {
      router.push(`/login?redirect=/akun/${id}`);
      return;
    }
    if (!account || !selectedPayment) {
      setError("Pilih metode pembayaran terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const escrow = await apiFetch<{ id: string }>("/escrow/orders", {
        method: "POST",
        body: JSON.stringify({
          accountId: account.id,
          paymentMethodCode: selectedPayment.code,
        }),
      });
      router.push(`/rekber/${escrow.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memulai transaksi rekber."
      );
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 mlbb-panel animate-pulse" />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="mlbb-panel p-6 text-rose-400 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">Akun tidak ditemukan atau sudah dihapus.</span>
        </div>
        <Link
          href="/akun"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#ffe19c]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog Akun
        </Link>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([account.thumbnailUrl, ...(account.images || [])].filter(Boolean))
  ) as string[];

  const isAvailable = account.status === "AVAILABLE";
  const isOwner = user?.id && account.seller?.id === user.id;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/akun"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Marketplace Akun
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kiri: Galeri & Spesifikasi Akun */}
        <div className="lg:col-span-7 space-y-6">
          <div className="mlbb-panel p-4 space-y-3">
            <div className="relative aspect-video rounded-lg overflow-hidden bg-[#070d1c]">
              <ImageWithFallback
                src={selectedImage}
                alt={account.title}
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={cn(
                      "w-20 h-14 rounded overflow-hidden border-2 shrink-0 transition-all",
                      selectedImage === img
                        ? "border-[#ffe19c]"
                        : "border-transparent opacity-60 hover:opacity-100"
                    )}
                  >
                    <ImageWithFallback
                      src={img}
                      alt={`Screenshot ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Spesifikasi Akun */}
          <div className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-lg font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-3">
              Spesifikasi Akun
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded bg-[#070d1c] border border-white/10">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-[#e5b869]" /> Rank
                </p>
                <p className="text-sm font-bold text-white mt-1">{account.rank}</p>
              </div>
              <div className="p-3 rounded bg-[#070d1c] border border-white/10">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#38bdf8]" /> Total Hero
                </p>
                <p className="text-sm font-bold text-white mt-1">
                  {account.totalHeroes ?? "-"}
                </p>
              </div>
              <div className="p-3 rounded bg-[#070d1c] border border-white/10">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffe19c]" /> Total Skin
                </p>
                <p className="text-sm font-bold text-white mt-1">
                  {account.totalSkins ?? "-"}
                </p>
              </div>
              <div className="p-3 rounded bg-[#070d1c] border border-white/10">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Percent className="w-3.5 h-3.5 text-emerald-400" /> Winrate
                </p>
                <p className="text-sm font-bold text-emerald-400 mt-1">
                  {account.winrate ? `${account.winrate}%` : "-"}
                </p>
              </div>
              <div className="p-3 rounded bg-[#070d1c] border border-white/10 sm:col-span-2">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5 text-[#38bdf8]" /> Login / Bind Akun
                </p>
                <p className="text-sm font-bold text-white mt-1">
                  {account.bindPlatform || "Moonton (All Unbind / Aman)"}
                </p>
              </div>
            </div>

            {account.description && (
              <div className="pt-3 border-t border-white/10 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Deskripsi Penjual
                </h3>
                <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                  {account.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Kanan: Panel Checkout Rekber */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 mlbb-panel p-6 space-y-5">
          <div className="space-y-2 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
                {account.code || "Verified Listing"}
              </span>
              <span className="text-xs text-slate-400">
                Penjual: <strong className="text-white">{account.seller?.name || "Member"}</strong>
              </span>
            </div>
            <SplitTextHeading
              as="h1"
              text={account.title}
              className="text-2xl font-bold text-white"
            />
            <p className="font-[var(--font-display)] text-3xl font-bold text-[#ffe19c] pt-1">
              {formatRupiah(account.price)}
            </p>
          </div>

          {/* Jaminan Escrow */}
          <div className="p-3.5 rounded-lg bg-[#38bdf8]/10 border border-[#38bdf8]/30 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#38bdf8] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-200 space-y-1">
              <p className="font-bold text-[#38bdf8]">Proteksi Rekber RoadToImo</p>
              <p className="text-slate-300 leading-relaxed">
                Uang kamu tidak langsung diteruskan ke penjual. Dana ditahan aman hingga kamu menerima data login dan mengonfirmasi akun sesuai deskripsi.
              </p>
            </div>
          </div>

          {/* Pilihan Metode Pembayaran */}
          {isAvailable && !isOwner && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Pilih Metode Pembayaran
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {paymentMethods.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setSelectedPayment(pm)}
                    className={cn(
                      "p-2.5 rounded border text-left flex items-center gap-2.5 transition-all",
                      selectedPayment?.id === pm.id
                        ? "bg-[#15254a] border-[#ffe19c] text-white"
                        : "bg-[#070d1c] border-white/10 text-slate-300 hover:border-[#e5b869]/50"
                    )}
                  >
                    <CreditCard className="w-4 h-4 text-[#e5b869] shrink-0" />
                    <span className="text-xs font-semibold truncate">{pm.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-3 rounded">
              {error}
            </div>
          )}

          {!isAvailable ? (
            <div className="py-3 text-center rounded bg-white/5 border border-white/10 text-xs font-bold uppercase text-slate-400">
              Akun Sudah Terjual / Sedang Dalam Proses Rekber
            </div>
          ) : isOwner ? (
            <div className="py-3 text-center rounded bg-[#e5b869]/10 border border-[#e5b869]/30 text-xs font-semibold text-[#ffe19c]">
              Ini adalah iklan akun milik kamu sendiri.
            </div>
          ) : !user ? (
            <Link
              href={`/login?redirect=/akun/${id}`}
              className="mlbb-btn-gold w-full py-3.5 text-xs flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" /> Masuk untuk Beli via Rekber
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBuyEscrow}
              disabled={submitting || !selectedPayment}
              className="mlbb-btn-gold w-full py-3.5 text-xs flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {submitting ? "Membuat Ruang Rekber..." : "Beli Aman via Rekber"}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}