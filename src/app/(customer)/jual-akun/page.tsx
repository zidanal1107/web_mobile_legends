"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Plus,
  Trash2,
  ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";

const RANK_OPTIONS = [
  "Mythical Immortal",
  "Mythical Glory",
  "Mythic Honor",
  "Mythic",
  "Legend",
  "Epic",
];

const BIND_OPTIONS = [
  "Moonton Only (All Unbind / Aman)",
  "Moonton + Google Play",
  "Moonton + VK",
  "Moonton + Facebook",
  "Moonton + TikTok",
];

export default function SellAccountPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [rank, setRank] = useState("Mythical Glory");
  const [price, setPrice] = useState("");
  const [totalHeroes, setTotalHeroes] = useState("");
  const [totalSkins, setTotalSkins] = useState("");
  const [winrate, setWinrate] = useState("");
  const [emblemLevel, setEmblemLevel] = useState("All Max Level 60");
  const [bindPlatform, setBindPlatform] = useState(BIND_OPTIONS[0]);
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [extraImages, setExtraImages] = useState<string[]>([""]);
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExtraImageChange = (index: number, value: string) => {
    setExtraImages((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addExtraImageField = () => {
    if (extraImages.length < 5) {
      setExtraImages((prev) => [...prev, ""]);
    }
  };

  const removeExtraImageField = (index: number) => {
    setExtraImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numericPrice = Number(price);
    if (!title.trim() || !numericPrice || numericPrice < 10000) {
      setError("Judul iklan dan harga minimal Rp 10.000 wajib diisi.");
      return;
    }

    const cleanedImages = extraImages.map((u) => u.trim()).filter(Boolean);

    setSubmitting(true);
    try {
      const created = await apiFetch<{ id: string }>("/accounts", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          rank,
          price: numericPrice,
          totalHeroes: totalHeroes ? Number(totalHeroes) : undefined,
          totalSkins: totalSkins ? Number(totalSkins) : undefined,
          winrate: winrate ? Number(winrate) : undefined,
          emblemLevel: emblemLevel.trim() || undefined,
          bindPlatform,
          thumbnailUrl: thumbnailUrl.trim() || cleanedImages[0] || undefined,
          images: cleanedImages,
          description: description.trim() || undefined,
        }),
      });

      router.push(`/akun/${created.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mempublikasikan iklan akun. Coba lagi."
      );
      setSubmitting(false);
    }
  };

  const parsedPrice = Number(price) || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/akun"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-[#ffe19c]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Marketplace Akun
      </Link>

      <div className="space-y-2">
        <SplitTextHeading
          as="h1"
          text="Titip Jual Akun Mobile Legends"
          highlightWords={["Titip Jual", "Akun"]}
          className="text-3xl font-bold text-white"
        />
        <p className="text-sm text-slate-400">
          Pasang iklan akun MLBB kamu di RoadToImo. Semua transaksi dilindungi sistem rekber otomatis.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Utama */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 mlbb-panel p-6 space-y-6"
        >
          {/* Informasi Dasar */}
          <div className="space-y-4">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
              1. Informasi Dasar Akun
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Judul Iklan *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Akun Mythical Glory 85★ | 3 Collector | All Unbind"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Rank Tertinggi / Saat Ini *
                </label>
                <select
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                >
                  {RANK_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Harga Jual (IDR) *
                </label>
                <input
                  type="number"
                  required
                  min={10000}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="350000"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
                {parsedPrice > 0 && (
                  <p className="text-[11px] text-[#ffe19c]">
                    Preview harga: {formatRupiah(parsedPrice)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Statistik & Keamanan Akun */}
          <div className="space-y-4">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
              2. Statistik & Status Bind
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Total Hero
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={totalHeroes}
                  onChange={(e) => setTotalHeroes(e.target.value)}
                  placeholder="120"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Total Skin
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalSkins}
                  onChange={(e) => setTotalSkins(e.target.value)}
                  placeholder="165"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Winrate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={winrate}
                  onChange={(e) => setWinrate(e.target.value)}
                  placeholder="62.5"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Level Emblem
                </label>
                <input
                  type="text"
                  value={emblemLevel}
                  onChange={(e) => setEmblemLevel(e.target.value)}
                  placeholder="All Max Level 60"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Status Bind / Login *
                </label>
                <select
                  value={bindPlatform}
                  onChange={(e) => setBindPlatform(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                >
                  {BIND_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Galeri Screenshot */}
          <div className="space-y-4">
            <h2 className="font-[var(--font-display)] text-base font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-2">
              3. Screenshot Akun (URL Gambar)
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                URL Foto Utama (Profil / Lobby)
              </label>
              <input
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            {thumbnailUrl && (
              <div className="w-full max-w-xs aspect-video rounded-lg overflow-hidden border border-white/15 bg-[#070d1c]">
                <ImageWithFallback
                  src={thumbnailUrl}
                  alt="Preview thumbnail"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Screenshot Tambahan (Skin, Emblem, Winrate)
                </label>
                {extraImages.length < 5 && (
                  <button
                    type="button"
                    onClick={addExtraImageField}
                    className="text-xs font-semibold text-[#38bdf8] hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah URL
                  </button>
                )}
              </div>

              {extraImages.map((url, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => handleExtraImageChange(idx, e.target.value)}
                      placeholder={`URL Screenshot #${idx + 1}`}
                      className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
                    />
                  </div>
                  {extraImages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeExtraImageField(idx)}
                      className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20"
                      aria-label="Hapus gambar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Deskripsi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Deskripsi Lengkap
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tuliskan daftar skin unggulan (Collector, Legend, KOF, Squad), efek recall, minus akun (jika ada), serta kesiapan ganti email Moonton..."
              className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
            />
          </div>

          {error && (
            <div className="p-3 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mlbb-btn-gold w-full py-3.5 text-xs flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {submitting ? "Mempublikasikan Iklan..." : "Tayangkan Iklan Akun"}
          </button>
        </form>

        {/* Sidebar Panduan Penjual */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 mlbb-panel p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#38bdf8]">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="font-[var(--font-display)] text-base font-bold uppercase">
              Alur Penjualan Rekber
            </h3>
          </div>

          <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
            <li>
              <strong className="text-white">Iklan Tayang:</strong> Pembeli melihat spesifikasi akun kamu di katalog Marketplace.
            </li>
            <li>
              <strong className="text-white">Dana Masuk Escrow:</strong> Saat pembeli membayar, dana ditahan sistem RoadToImo dan kamu mendapat notifikasi.
            </li>
            <li>
              <strong className="text-white">Serah Terima Data:</strong> Kirimkan data login Moonton dan bantu proses unbind / ganti email di ruang rekber.
            </li>
            <li>
              <strong className="text-white">Dana Cair:</strong> Setelah pembeli mengonfirmasi akun aman, saldo langsung diteruskan ke rekening kamu.
            </li>
          </ol>

          <div className="p-3.5 rounded bg-[#e5b869]/10 border border-[#e5b869]/30 text-xs text-[#ffe19c] leading-relaxed">
            <strong>Tips Cepat Laku:</strong> Cantumkan screenshot profil, koleksi skin langka, dan pastikan status <em>All Unbind</em> ditulis dengan jujur.
          </div>
        </aside>
      </div>
    </div>
  );
}