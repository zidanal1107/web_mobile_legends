"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Gem,
  Swords,
  Star,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { apiFetch } from "@/services/api-client";
import { Banner, Game, SiteImagesMap, Testimonial } from "@/types/api";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { MotionCard } from "@/components/shared/MotionCard";

interface SiteImageSlotLike {
  key?: string;
  slotKey?: string;
  media?: MediaObject | null;
  filePath?: string | null;
  altText?: string | null;
}

type BannerWithMedia = Banner & {
  media?: MediaObject | null;
};

type GameWithMedia = Game & {
  cover?: string | null;
  icon?: string | null;
};

export default function HomePage() {
  const [banners, setBanners] = useState<BannerWithMedia[]>([]);
  const [siteImages, setSiteImages] = useState<SiteImagesMap>({});
  const [games, setGames] = useState<GameWithMedia[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<BannerWithMedia[] | { data: BannerWithMedia[] }>("/banners"),
      apiFetch<SiteImagesMap | SiteImageSlotLike[] | { data: SiteImagesMap | SiteImageSlotLike[] }>("/site-images"),
      apiFetch<GameWithMedia[] | { data: GameWithMedia[] }>("/games"),
      apiFetch<Testimonial[] | { data: Testimonial[] }>("/testimonials"),
    ]).then(([bRes, sRes, gRes, tRes]) => {
      if (bRes.status === "fulfilled") {
        const rawBanners = bRes.value;
        const bannerList = Array.isArray(rawBanners)
          ? rawBanners
          : rawBanners && "data" in rawBanners && Array.isArray(rawBanners.data)
            ? rawBanners.data
            : [];
        setBanners(bannerList);
      }

      if (sRes.status === "fulfilled") {
        const rawSiteImages = sRes.value;
        const siteMap =
          rawSiteImages &&
          typeof rawSiteImages === "object" &&
          !Array.isArray(rawSiteImages) &&
          "data" in rawSiteImages &&
          rawSiteImages.data
            ? (rawSiteImages.data as SiteImagesMap)
            : (rawSiteImages as SiteImagesMap);
        setSiteImages(siteMap || {});
      }

      if (gRes.status === "fulfilled") {
        const rawGames = gRes.value;
        const gameList = Array.isArray(rawGames)
          ? rawGames
          : rawGames && "data" in rawGames && Array.isArray(rawGames.data)
            ? rawGames.data
            : [];
        setGames(gameList);
      }

      if (tRes.status === "fulfilled") {
        const rawTestimonials = tRes.value;
        const testimonialList = Array.isArray(rawTestimonials)
          ? rawTestimonials
          : rawTestimonials &&
              "data" in rawTestimonials &&
              Array.isArray(rawTestimonials.data)
            ? rawTestimonials.data
            : [];
        setTestimonials(testimonialList);
      }

      setLoading(false);
    });
  }, []);

  // Auto-slide banner setiap 5 detik
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[activeSlide];
  const currentBannerUrl = currentBanner
    ? resolveMediaUrl(currentBanner.media || currentBanner.imageUrl, "")
    : "";

  const heroSlot = Array.isArray(siteImages)
    ? (siteImages as SiteImageSlotLike[]).find(
        (s) => (s.key || s.slotKey) === "hero_image"
      )
    : (siteImages?.hero_image as SiteImageSlotLike | undefined);

  const heroMedia = (heroSlot?.media || heroSlot) as MediaObject | undefined;
  const heroImageUrl = resolveMediaUrl(
    heroMedia,
    "/images/placeholder.svg"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-20">
      {/* HERO SECTION: Banner Slider + Kartu Starlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Kiri: Banner Slider (8 kolom) */}
        <div className="lg:col-span-8 relative mlbb-panel overflow-hidden min-h-[280px] sm:min-h-[380px] flex flex-col justify-end">
          {loading ? (
            <div className="absolute inset-0 bg-white/5 animate-pulse" />
          ) : currentBanner ? (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentBanner.id}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0"
                >
                  <ImageWithFallback
                    src={currentBannerUrl}
                    alt={currentBanner.media?.altText || currentBanner.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070d1c] via-[#070d1c]/45 to-transparent" />
                </motion.div>
              </AnimatePresence>

              <div className="relative z-10 p-6 sm:p-8 max-w-xl space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
                  <Sparkles className="w-3.5 h-3.5" /> Event & Promo Aktif
                </span>
                <h1 className="font-[var(--font-display)] text-2xl sm:text-4xl font-bold uppercase text-white leading-tight">
                  {currentBanner.title}
                </h1>
                {currentBanner.subtitle && (
                  <p className="text-sm text-slate-300 line-clamp-2">
                    {currentBanner.subtitle}
                  </p>
                )}
                {currentBanner.linkUrl && (
                  <div className="pt-2">
                    <Link
                      href={currentBanner.linkUrl}
                      className="mlbb-btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-xs"
                    >
                      Lihat Promo <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>

              {banners.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setActiveSlide(
                        (p) => (p - 1 + banners.length) % banners.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-[#070d1c]/70 border border-[#e5b869]/40 text-[#ffe19c] hover:bg-[#0e1a36]"
                    aria-label="Banner sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() =>
                      setActiveSlide((p) => (p + 1) % banners.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-[#070d1c]/70 border border-[#e5b869]/40 text-[#ffe19c] hover:bg-[#0e1a36]"
                    aria-label="Banner berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-4 right-6 z-10 flex gap-1.5">
                    {banners.map((b, idx) => (
                      <button
                        key={b.id}
                        onClick={() => setActiveSlide(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeSlide
                            ? "w-6 bg-[#ffe19c]"
                            : "w-2 bg-white/30 hover:bg-white/60"
                        }`}
                        aria-label={`Slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="relative z-10 p-8 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-[#e5b869]">
                RoadToImo OFFICIAL
              </span>
              <h1 className="font-[var(--font-display)] text-3xl sm:text-5xl font-bold uppercase text-white">
                Top-Up Kilat & Joki Rank{" "}
                <span className="text-[#ffe19c]">Anti Dark System</span>
              </h1>
              <p className="text-slate-300 text-sm max-w-lg">
                Proses otomatis 24 jam dengan pembayaran QRIS, E-Wallet, dan
                Virtual Account.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/topup/mobile-legends"
                  className="mlbb-btn-gold px-6 py-3 text-xs"
                >
                  Top-Up Sekarang
                </Link>
                <Link
                  href="/joki/mobile-legends"
                  className="px-6 py-3 text-xs font-bold uppercase tracking-wider border border-[#e5b869]/50 text-[#ffe19c] hover:bg-[#e5b869]/10 transition-colors"
                >
                  Order Joki
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Kanan: Kartu Hero Starlight (4 kolom, dari site-images.hero_image) */}
        <MotionCard className="lg:col-span-4 relative overflow-hidden flex flex-col justify-between p-5 min-h-[340px]">
          <div className="absolute inset-0">
            <ImageWithFallback
              src={heroImageUrl}
              fallbackSrc="/images/placeholder.svg"
              alt={heroMedia?.altText || "Hero Starlight Bulan Ini"}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070d1c] via-[#070d1c]/40 to-transparent" />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#070d1c]/80 border border-[#e5b869]/50 text-[#ffe19c] rounded">
              Starlight Member
            </span>
            <Sparkles className="w-5 h-5 text-[#ffe19c]" />
          </div>

          <div className="relative z-10 space-y-3 mt-auto pt-24">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#38bdf8] font-semibold">
                Featured Skin Bulan Ini
              </p>
              <h2 className="font-[var(--font-display)] text-2xl font-bold uppercase text-white">
                {heroMedia?.altText || "Starlight Exclusive"}
              </h2>
            </div>
            <Link
              href="/topup/mobile-legends"
              className="mlbb-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2"
            >
              <Gem className="w-4 h-4" /> Beli Starlight / Diamond
            </Link>
          </div>
        </MotionCard>
      </section>

      {/* KATALOG GAME & LAYANAN */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#38bdf8] mb-1">
              Layanan Populer
            </p>
            <SplitTextHeading
              text="Pilih Game & Mulai Transaksi"
              highlightWords={["Game", "Transaksi"]}
              className="text-2xl sm:text-4xl font-bold text-white"
            />
          </div>
          <Link
            href="/akun"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ffe19c] hover:underline"
          >
            <ShieldCheck className="w-4 h-4" /> Cek Marketplace Akun Rekber
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 mlbb-panel animate-pulse" />
            ))}
          </div>
        ) : games.length === 0 ? (
          <div className="mlbb-panel p-8 text-center text-slate-400 text-sm">
            Belum ada game aktif di katalog.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {games.map((game, idx) => (
              <MotionCard
                key={game.id}
                delay={idx * 0.06}
                className="overflow-hidden flex flex-col"
              >
                <div className="relative h-36 bg-[#0a1329]">
                  <ImageWithFallback
                    src={resolveMediaUrl(
                      game.cover || game.icon || game.coverUrl || game.iconUrl,
                      "/images/placeholder.svg"
                    )}
                    fallbackSrc="/images/placeholder.svg"
                    alt={game.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0e1a36] via-transparent to-transparent" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#e5b869] font-semibold uppercase tracking-wider">
                      {game.publisher || "Official Store"}
                    </p>
                    <h3 className="font-[var(--font-display)] text-xl font-bold text-white mt-0.5">
                      {game.name}
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href={`/topup/${game.gameCode}`}
                      className="mlbb-btn-gold py-2 text-xs flex items-center justify-center gap-1.5"
                    >
                      <Gem className="w-3.5 h-3.5" /> Top-Up
                    </Link>
                    <Link
                      href={`/joki/${game.gameCode}`}
                      className="py-2 text-xs font-bold uppercase tracking-wider text-center border border-[#38bdf8]/50 text-[#38bdf8] hover:bg-[#38bdf8]/10 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Swords className="w-3.5 h-3.5" /> Joki
                    </Link>
                  </div>
                </div>
              </MotionCard>
            ))}
          </div>
        )}
      </section>

      {/* TESTIMONI */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#e5b869] mb-1">
            Ulasan Terverifikasi
          </p>
          <SplitTextHeading
            text="Apa Kata Player Kami"
            highlightWords={["Player"]}
            className="text-2xl sm:text-4xl font-bold text-white"
          />
        </div>

        {testimonials.length === 0 ? (
          <div className="mlbb-panel p-8 text-center text-slate-400 text-sm">
            Belum ada testimoni yang ditampilkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.slice(0, 6).map((item, idx) => (
              <MotionCard
                key={item.id}
                delay={idx * 0.05}
                className="p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[#ffe19c]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < item.rating ? "fill-current" : "text-slate-600"
                        }`}
                      />
                    ))}
                  </div>
                  {item.orderType && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#38bdf8]/15 text-[#38bdf8]">
                      {item.orderType}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  &ldquo;{item.comment}&rdquo;
                </p>
                <p className="text-xs font-semibold text-[#e5b869]">
                  — {item.user?.name || "Player MLBB"}
                </p>
              </MotionCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}