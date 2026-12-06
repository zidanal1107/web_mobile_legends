"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Gem,
  CheckCircle2,
  AlertCircle,
  Search,
  CreditCard,
  ShieldCheck,
  Loader2,
  Lock,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { useAuth } from "@/store/auth-context";
import {
  DiamondPackage,
  GameDiamondPackagesResponse,
  PaymentMethod,
  SiteImagesMap,
} from "@/types/api";
import { formatRupiah, cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/lib/media-url";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { MotionCard } from "@/components/shared/MotionCard";

type GameDiamondDataWithMedia = GameDiamondPackagesResponse & {
  cover?: string | null;
  icon?: string | null;
};

export default function TopUpGamePage({
  params,
}: {
  params: Promise<{ gameCode: string }>;
}) {
  const { gameCode } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [gameData, setGameData] = useState<GameDiamondDataWithMedia | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [headerImg, setHeaderImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [gameUserId, setGameUserId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [nickname, setNickname] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [validateError, setValidateError] = useState<string | null>(null);

  const [selectedPackage, setSelectedPackage] = useState<DiamondPackage | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<GameDiamondDataWithMedia>(`/games/${gameCode}/diamond-packages`),
      apiFetch<PaymentMethod[]>("/payment-methods"),
      apiFetch<SiteImagesMap>("/site-images"),
    ]).then(([gRes, pRes, sRes]) => {
      if (gRes.status === "fulfilled") setGameData(gRes.value);
      if (pRes.status === "fulfilled")
        setPaymentMethods((pRes.value || []).filter((m) => m.isActive));
      if (sRes.status === "fulfilled" && sRes.value?.topup_header?.filePath) {
        setHeaderImg(sRes.value.topup_header.filePath);
      }
      setLoading(false);
    });
  }, [gameCode]);

  const handleValidateAccount = async () => {
    if (!gameUserId.trim()) return;
    setValidating(true);
    setValidateError(null);
    setNickname(null);
    try {
      const res = await apiFetch<{ nickname?: string; valid?: boolean }>(
        "/topup/validate-account",
        {
          method: "POST",
          body: JSON.stringify({
            gameCode,
            userId: gameUserId.trim(),
            zoneId: zoneId.trim() || undefined,
          }),
        }
      );
      setNickname(res.nickname || "Akun Terverifikasi");
    } catch (err) {
      setValidateError(
        err instanceof ApiClientError ? err.message : "Gagal memeriksa ID akun."
      );
    } finally {
      setValidating(false);
    }
  };

  const calculateFee = (price: number, pm: PaymentMethod | null) => {
    if (!pm) return 0;
    const flat = pm.feeFlat || 0;
    const pct = pm.feePercent ? Math.ceil((price * pm.feePercent) / 100) : 0;
    return flat + pct;
  };

  const fee = selectedPackage ? calculateFee(selectedPackage.price, selectedPayment) : 0;
  const totalAmount = (selectedPackage?.price || 0) + fee;

  const handleSubmitOrder = async () => {
    if (!user) {
      router.push(`/login?redirect=/topup/${gameCode}`);
      return;
    }
    if (!gameUserId.trim() || !selectedPackage || !selectedPayment) {
      setSubmitError("Lengkapi User ID, paket diamond, dan metode pembayaran.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await apiFetch<{ id: string; orderCode?: string }>("/orders/topup", {
        method: "POST",
        body: JSON.stringify({
          gameCode,
          packageId: selectedPackage.id,
          paymentMethodCode: selectedPayment.code,
          gameUserId: gameUserId.trim(),
          gameZoneId: zoneId.trim() || undefined,
          gameNickname: nickname || undefined,
        }),
      });
      router.push(`/pesanan/${order.id}`);
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Gagal membuat pesanan top-up."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-44 mlbb-panel animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 mlbb-panel animate-pulse" />
          <div className="lg:col-span-4 h-72 mlbb-panel animate-pulse" />
        </div>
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
      {/* Header Banner */}
      <div className="mlbb-panel relative overflow-hidden p-6 sm:p-8 flex items-end min-h-[180px]">
        <ImageWithFallback
          src={bannerBg}
          fallbackSrc="/images/placeholder.svg"
          alt={gameData?.name || "Top Up Diamond"}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070d1c] via-[#070d1c]/75 to-transparent" />
        <div className="relative z-10 space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
            Top-Up Otomatis 24 Jam
          </span>
          <SplitTextHeading
            as="h1"
            text={gameData?.name || "Top-Up Diamond"}
            highlightWords={["Legends:", "Bang", "Diamond"]}
            className="text-3xl sm:text-4xl font-bold text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kiri: 3 Langkah Order */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Data Akun */}
          <section className="mlbb-panel p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded bg-[#e5b869] text-[#070d1c] font-bold text-sm flex items-center justify-center">
                1
              </span>
              <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
                Masukkan Data Akun
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="block text-xs text-slate-400 mb-1.5">User ID</label>
                <input
                  type="text"
                  value={gameUserId}
                  onChange={(e) => setGameUserId(e.target.value)}
                  placeholder="Contoh: 123456789"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs text-slate-400 mb-1.5">
                  Zone ID / Server
                </label>
                <input
                  type="text"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  placeholder="Contoh: 2024"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
              <div className="sm:col-span-3 flex items-end">
                <button
                  type="button"
                  onClick={handleValidateAccount}
                  disabled={validating || !gameUserId.trim()}
                  className="w-full py-2.5 px-3 rounded border border-[#38bdf8]/60 text-[#38bdf8] hover:bg-[#38bdf8]/10 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {validating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  Cek ID
                </button>
              </div>
            </div>

            {nickname && (
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Nickname ditemukan: <strong className="text-white">{nickname}</strong>
                </span>
              </div>
            )}
            {validateError && (
              <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 px-3 py-2 rounded">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validateError}</span>
              </div>
            )}
          </section>

          {/* Step 2: Pilih Nominal */}
          <section className="mlbb-panel p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded bg-[#e5b869] text-[#070d1c] font-bold text-sm flex items-center justify-center">
                2
              </span>
              <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
                Pilih Nominal Diamond
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(gameData?.diamondPackages || []).map((pkg, idx) => {
                const isSelected = selectedPackage?.id === pkg.id;
                return (
                  <MotionCard
                    key={pkg.id}
                    delay={idx * 0.03}
                    selected={isSelected}
                    onClick={() => setSelectedPackage(pkg)}
                    className="p-4 cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Gem className="w-5 h-5 text-[#38bdf8] shrink-0" />
                      {pkg.badge && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#e5b869]/20 text-[#ffe19c]">
                          {pkg.badge}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-white leading-snug">
                        {pkg.name}
                      </p>
                      <p className="font-[var(--font-display)] text-base font-bold text-[#ffe19c] mt-1">
                        {formatRupiah(pkg.price)}
                      </p>
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          </section>

          {/* Step 3: Metode Pembayaran */}
          <section className="mlbb-panel p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded bg-[#e5b869] text-[#070d1c] font-bold text-sm flex items-center justify-center">
                3
              </span>
              <h2 className="font-[var(--font-display)] text-xl font-bold uppercase text-white">
                Pilih Metode Pembayaran
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentMethods.map((pm) => {
                const isSelected = selectedPayment?.id === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setSelectedPayment(pm)}
                    className={cn(
                      "p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-all",
                      isSelected
                        ? "bg-[#15254a] border-[#ffe19c] ring-1 ring-[#ffe19c]/50"
                        : "bg-[#070d1c]/70 border-white/10 hover:border-[#e5b869]/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {pm.logoUrl ? (
                        <ImageWithFallback
                          src={resolveMediaUrl(pm.logoUrl, "")}
                          alt={pm.name}
                          className="w-10 h-6 object-contain bg-white/90 rounded p-0.5"
                        />
                      ) : (
                        <CreditCard className="w-5 h-5 text-[#e5b869]" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-white">{pm.name}</p>
                        <p className="text-[11px] text-slate-400 uppercase">{pm.category}</p>
                      </div>
                    </div>
                    {selectedPackage && (
                      <span className="text-xs font-bold text-[#ffe19c]">
                        {formatRupiah(
                          selectedPackage.price + calculateFee(selectedPackage.price, pm)
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Kanan: Ringkasan Pesanan (Sticky) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 mlbb-panel p-6 space-y-5">
          <h3 className="font-[var(--font-display)] text-xl font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-3">
            Ringkasan Pesanan
          </h3>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Target ID</span>
              <span className="font-semibold text-white">
                {gameUserId ? `${gameUserId}${zoneId ? ` (${zoneId})` : ""}` : "-"}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Item</span>
              <span className="font-semibold text-white text-right">
                {selectedPackage?.name || "-"}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Pembayaran</span>
              <span className="font-semibold text-white">
                {selectedPayment?.name || "-"}
              </span>
            </div>
            {fee > 0 && (
              <div className="flex justify-between text-slate-400 text-xs">
                <span>Biaya Admin</span>
                <span>{formatRupiah(fee)}</span>
              </div>
            )}
            <div className="pt-3 mt-3 border-t border-white/10 flex justify-between items-center">
              <span className="font-semibold text-slate-200">Total Bayar</span>
              <span className="font-[var(--font-display)] text-2xl font-bold text-[#ffe19c]">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>

          {submitError && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-3 rounded">
              {submitError}
            </div>
          )}

          {!user ? (
            <Link
              href={`/login?redirect=/topup/${gameCode}`}
              className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" /> Masuk untuk Melanjutkan
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleSubmitOrder}
              disabled={submitting || !selectedPackage || !selectedPayment || !gameUserId}
              className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {submitting ? "Memproses Pesanan..." : "Buat Pesanan Sekarang"}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}