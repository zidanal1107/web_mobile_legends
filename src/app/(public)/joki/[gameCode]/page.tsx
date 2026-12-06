"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Swords, ShieldCheck, Lock, Loader2, CreditCard } from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { useAuth } from "@/store/auth-context";
import {
  GameJokiPackagesResponse,
  JokiPackage,
  PaymentMethod,
  SiteImagesMap,
} from "@/types/api";
import { formatRupiah, cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/lib/media-url";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { MotionCard } from "@/components/shared/MotionCard";

const LOGIN_METHODS = ["Moonton", "VK", "TikTok", "Facebook", "Google Play"];

type GameJokiDataWithMedia = GameJokiPackagesResponse & {
  cover?: string | null;
  icon?: string | null;
};

export default function JokiGamePage({
  params,
}: {
  params: Promise<{ gameCode: string }>;
}) {
  const { gameCode } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [gameData, setGameData] = useState<GameJokiDataWithMedia | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [headerImg, setHeaderImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedPackage, setSelectedPackage] = useState<JokiPackage | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loginMethod, setLoginMethod] = useState("Moonton");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [requestHero, setRequestHero] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<GameJokiDataWithMedia>(`/games/${gameCode}/joki-packages`),
      apiFetch<PaymentMethod[]>("/payment-methods"),
      apiFetch<SiteImagesMap>("/site-images"),
    ]).then(([gRes, pRes, sRes]) => {
      if (gRes.status === "fulfilled") setGameData(gRes.value);
      if (pRes.status === "fulfilled")
        setPaymentMethods((pRes.value || []).filter((m) => m.isActive));
      if (sRes.status === "fulfilled" && sRes.value?.joki_header?.filePath) {
        setHeaderImg(sRes.value.joki_header.filePath);
      }
      setLoading(false);
    });
  }, [gameCode]);

  const subtotal = (selectedPackage?.price || 0) * quantity;

  const handleSubmit = async () => {
    if (!user) {
      router.push(`/login?redirect=/joki/${gameCode}`);
      return;
    }
    if (!selectedPackage || !selectedPayment || !accountEmail || !accountPassword) {
      setError("Lengkapi paket joki, data login akun, dan metode pembayaran.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const order = await apiFetch<{ id: string }>("/orders/joki", {
        method: "POST",
        body: JSON.stringify({
          gameCode,
          packageId: selectedPackage.id,
          quantity,
          paymentMethodCode: selectedPayment.code,
          loginMethod,
          accountIdentifier: accountEmail,
          accountPassword,
          requestHero: requestHero || undefined,
          notes: notes || undefined,
        }),
      });
      router.push(`/pesanan/${order.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Gagal membuat pesanan joki."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-64 mlbb-panel animate-pulse" />
      </div>
    );
  }

  const bannerBg = resolveMediaUrl(
    headerImg ||
      gameData?.cover ||
      gameData?.icon ||
      gameData?.coverUrl ||
      gameData?.iconUrl,
    "/images/placeholder.svg"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="mlbb-panel relative overflow-hidden p-6 sm:p-8 flex items-end min-h-[180px]">
        <ImageWithFallback
          src={bannerBg}
          fallbackSrc="/images/placeholder.svg"
          alt="Jasa Joki Rank"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070d1c] via-[#070d1c]/75 to-transparent" />
        <div className="relative z-10 space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#e5b869]">
            Pro Player & Winrate Terjaga
          </span>
          <SplitTextHeading
            as="h1"
            text={`Joki Rank ${gameData?.name || "Mobile Legends"}`}
            highlightWords={["Joki", "Rank"]}
            className="text-3xl sm:text-4xl font-bold text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Pilih Paket Joki */}
          <section className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
              1. Pilih Paket Joki
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(gameData?.jokiPackages || []).map((pkg, idx) => (
                <MotionCard
                  key={pkg.id}
                  delay={idx * 0.04}
                  selected={selectedPackage?.id === pkg.id}
                  onClick={() => setSelectedPackage(pkg)}
                  className="p-4 cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#38bdf8]">
                      {pkg.rankFrom} → {pkg.rankTo}
                    </span>
                    <Swords className="w-4 h-4 text-[#e5b869]" />
                  </div>
                  <p className="font-semibold text-sm text-white">{pkg.name}</p>
                  {pkg.description && (
                    <p className="text-xs text-slate-400 line-clamp-2">{pkg.description}</p>
                  )}
                  <p className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
                    {formatRupiah(pkg.price)}
                  </p>
                </MotionCard>
              ))}
            </div>

            {selectedPackage && (
              <div className="pt-2 flex items-center gap-4">
                <span className="text-xs text-slate-300">Jumlah (Bintang / Paket):</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded bg-white/10 text-white font-bold hover:bg-white/20"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-bold text-[#ffe19c]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 rounded bg-white/10 text-white font-bold hover:bg-white/20"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Data Akun Joki */}
          <section className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
              2. Data Login & Catatan Penjoki
            </h2>
            <p className="text-xs text-slate-400">
              Data kredensial dienkripsi aman di server RoadToImo dan hanya bisa diakses oleh
              penjoki yang ditugaskan.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Metode Login</label>
                <select
                  value={loginMethod}
                  onChange={(e) => setLoginMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                >
                  {LOGIN_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Request Hero (Opsional)
                </label>
                <input
                  type="text"
                  value={requestHero}
                  onChange={(e) => setRequestHero(e.target.value)}
                  placeholder="Contoh: Ling, Fanny, Hayabusa"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Email / No HP Login
                </label>
                <input
                  type="text"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  placeholder="email@contoh.com"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Password Akun</label>
                <input
                  type="password"
                  value={accountPassword}
                  onChange={(e) => setAccountPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Jangan ubah emblem, main jam malam..."
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>
          </section>

          {/* Step 3: Pembayaran */}
          <section className="mlbb-panel p-6 space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
              3. Metode Pembayaran
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentMethods.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setSelectedPayment(pm)}
                  className={cn(
                    "p-3.5 rounded-lg border text-left flex items-center gap-3 transition-all",
                    selectedPayment?.id === pm.id
                      ? "bg-[#15254a] border-[#ffe19c] ring-1 ring-[#ffe19c]/50"
                      : "bg-[#070d1c]/70 border-white/10 hover:border-[#e5b869]/50"
                  )}
                >
                  <CreditCard className="w-5 h-5 text-[#e5b869]" />
                  <div>
                    <p className="text-sm font-semibold text-white">{pm.name}</p>
                    <p className="text-[11px] text-slate-400 uppercase">{pm.category}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 mlbb-panel p-6 space-y-5">
          <h3 className="font-[var(--font-display)] text-xl font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-3">
            Ringkasan Joki
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Paket</span>
              <span className="font-semibold text-white text-right">
                {selectedPackage?.name || "-"}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Jumlah</span>
              <span className="font-semibold text-white">{quantity}x</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Login Via</span>
              <span className="font-semibold text-white">{loginMethod}</span>
            </div>
            <div className="pt-3 mt-3 border-t border-white/10 flex justify-between items-center">
              <span className="font-semibold text-slate-200">Total Bayar</span>
              <span className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          {error && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-3 rounded">
              {error}
            </div>
          )}

          {!user ? (
            <Link
              href={`/login?redirect=/joki/${gameCode}`}
              className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" /> Masuk untuk Order Joki
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !selectedPackage || !selectedPayment}
              className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {submitting ? "Memproses..." : "Order Joki Sekarang"}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}