"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Image as ImageIcon,
  Upload,
  RefreshCw,
  FolderOpen,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Check,
  Search,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn } from "@/lib/utils";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface SlotDefinition {
  key: string;
  label: string;
  description: string;
  recommendedSize?: string;
}

const DEFAULT_SLOTS: SlotDefinition[] = [
  {
    key: "hero_image",
    label: "Hero Image",
    description: "Gambar utama pada bagian hero halaman beranda.",
    recommendedSize: "1920 × 800 px",
  },
  {
    key: "site_logo",
    label: "Logo Website",
    description: "Logo utama di navbar dan footer.",
    recommendedSize: "400 × 120 px (PNG transparan)",
  },
  {
    key: "auth_banner",
    label: "Banner Login / Register",
    description: "Gambar latar atau ilustrasi di halaman autentikasi.",
    recommendedSize: "1200 × 900 px",
  },
  {
    key: "og_image",
    label: "Open Graph / Share Thumbnail",
    description: "Thumbnail saat link website dibagikan ke media sosial.",
    recommendedSize: "1200 × 630 px",
  },
];

type SiteImagesMap = Record<string, MediaObject | null>;

export default function AdminSiteImagesPage() {
  const [siteImages, setSiteImages] = useState<SiteImagesMap>({});
  const [mediaList, setMediaList] = useState<MediaObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  // Picker modal state
  const [pickerSlot, setPickerSlot] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [loadingMedia, setLoadingMedia] = useState(false);

  // Direct upload input
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadSiteImages = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<SiteImagesMap | { data: SiteImagesMap }>(
        "/site-images"
      );
      const map =
        res && typeof res === "object" && "data" in res && res.data
          ? (res.data as SiteImagesMap)
          : (res as SiteImagesMap);
      setSiteImages(map || {});
    } catch {
      setSiteImages({});
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMediaLibrary = useCallback(async () => {
    setLoadingMedia(true);
    try {
      const res = await apiFetch<MediaObject[] | { data: MediaObject[] }>(
        "/admin/media"
      );
      setMediaList(Array.isArray(res) ? res : res.data || []);
    } catch {
      setMediaList([]);
    } finally {
      setLoadingMedia(false);
    }
  }, []);

  useEffect(() => {
    loadSiteImages();
  }, [loadSiteImages]);

  // Gabungkan slot default dengan slot tambahan yang mungkin ada di database
  const slots = useMemo<SlotDefinition[]>(() => {
    const knownKeys = new Set(DEFAULT_SLOTS.map((s) => s.key));
    const extraSlots: SlotDefinition[] = Object.keys(siteImages)
      .filter((key) => !knownKeys.has(key))
      .map((key) => ({
        key,
        label: key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        description: `Slot gambar kustom (${key}).`,
      }));
    return [...DEFAULT_SLOTS, ...extraSlots];
  }, [siteImages]);

  const filteredMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return mediaList;
    return mediaList.filter(
      (m) =>
        (m.fileName || "").toLowerCase().includes(q) ||
        (m.altText || "").toLowerCase().includes(q)
    );
  }, [mediaList, pickerSearch]);

  const openPicker = async (slotKey: string) => {
    setPickerSlot(slotKey);
    setPickerSearch("");
    if (mediaList.length === 0) {
      await loadMediaLibrary();
    }
  };

  const assignMediaToSlot = async (slotKey: string, mediaId: string) => {
    setBusySlot(slotKey);
    setFeedback(null);

    try {
      await apiFetch(`/admin/site-images/${slotKey}`, {
        method: "PUT",
        body: JSON.stringify({ mediaId }),
      });
      setFeedback({
        type: "success",
        text: `Gambar untuk slot "${slotKey}" berhasil diperbarui.`,
      });
      setPickerSlot(null);
      await loadSiteImages(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal memperbarui gambar slot.",
      });
    } finally {
      setBusySlot(null);
    }
  };

  const triggerDirectUpload = (slotKey: string) => {
    setUploadTargetSlot(slotKey);
    uploadInputRef.current?.click();
  };

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !uploadTargetSlot) return;

    const slotKey = uploadTargetSlot;
    setBusySlot(slotKey);
    setFeedback(null);

    try {
      // 1. Upload file ke /admin/media
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "site");
      formData.append("altText", slotKey.replace(/_/g, " "));

      const uploaded = await apiFetch<MediaObject | { data: MediaObject }>(
        "/admin/media",
        {
          method: "POST",
          body: formData,
        }
      );

      const mediaObj =
        uploaded && "data" in uploaded ? uploaded.data : (uploaded as MediaObject);

      if (!mediaObj?.id) {
        throw new Error("ID media tidak ditemukan setelah upload.");
      }

      // 2. Pasang mediaId ke slot site-images
      await apiFetch(`/admin/site-images/${slotKey}`, {
        method: "PUT",
        body: JSON.stringify({ mediaId: mediaObj.id }),
      });

      setFeedback({
        type: "success",
        text: `Foto berhasil diunggah dan dipasang ke "${slotKey}".`,
      });
      await Promise.all([loadSiteImages(true), loadMediaLibrary()]);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Gagal mengunggah gambar slot.",
      });
    } finally {
      setBusySlot(null);
      setUploadTargetSlot(null);
    }
  };

  const handleRemoveSlotImage = async (slotKey: string) => {
    const confirmed = window.confirm(
      `Kosongkan gambar pada slot "${slotKey}"?`
    );
    if (!confirmed) return;

    setBusySlot(slotKey);
    setFeedback(null);

    try {
      await apiFetch(`/admin/site-images/${slotKey}`, {
        method: "DELETE",
      });
      setFeedback({
        type: "success",
        text: `Gambar slot "${slotKey}" berhasil dihapus.`,
      });
      await loadSiteImages(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal menghapus gambar slot.",
      });
    } finally {
      setBusySlot(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleDirectUpload}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Site Images"
            highlightWords={["Images"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Atur gambar utama website seperti hero banner, logo, dan thumbnail.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadSiteImages(true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Segarkan
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded text-xs flex items-center gap-2 border ${
            feedback.type === "error"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Slots Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {slots.map((slot) => {
            const media = siteImages[slot.key] ?? null;
            const imageUrl = resolveMediaUrl(media, "");
            const isBusy = busySlot === slot.key;

            return (
              <div
                key={slot.key}
                className="mlbb-panel overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-[#070d1c] border-b border-white/10 overflow-hidden flex items-center justify-center">
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl}
                      alt={media?.altText || slot.label}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center space-y-1.5 text-slate-600">
                      <ImageIcon className="w-8 h-8 mx-auto" />
                      <p className="text-xs">Belum ada gambar</p>
                    </div>
                  )}

                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#070d1c]/85 border border-white/15 text-[10px] font-mono text-[#ffe19c]">
                    {slot.key}
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-white">{slot.label}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {slot.description}
                    </p>
                    {slot.recommendedSize && (
                      <p className="text-[11px] text-slate-500 mt-1">
                        Rekomendasi: {slot.recommendedSize}
                      </p>
                    )}
                    {media && (
                      <p className="text-[11px] text-slate-500 truncate mt-1">
                        File aktif: {media.fileName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => triggerDirectUpload(slot.key)}
                      className="px-3 py-1.5 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      Upload Baru
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openPicker(slot.key)}
                      className="px-3 py-1.5 rounded bg-[#070d1c] border border-white/15 text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Pilih dari Library
                    </button>

                    {media && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveSlotImage(slot.key)}
                        className="ml-auto p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        title="Hapus Gambar Slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Media Library Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="mlbb-panel w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase">
                  Pilih Gambar untuk {pickerSlot}
                </h3>
                <p className="text-xs text-slate-400">
                  Klik salah satu gambar dari Media Library.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-white/10">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cari nama file atau alt text..."
                  className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {loadingMedia ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#e5b869]" />
                </div>
              ) : filteredMedia.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Tidak ada media yang ditemukan.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredMedia.map((m) => {
                    const isSelected = siteImages[pickerSlot]?.id === m.id;
                    const url = resolveMediaUrl(m, "");

                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={busySlot === pickerSlot}
                        onClick={() => assignMediaToSlot(pickerSlot, m.id)}
                        className={cn(
                          "group text-left rounded overflow-hidden border bg-[#070d1c] transition",
                          isSelected
                            ? "border-[#e5b869] ring-1 ring-[#e5b869]"
                            : "border-white/10 hover:border-white/30"
                        )}
                      >
                        <div className="relative aspect-video bg-black/40 overflow-hidden">
                          {url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={url}
                              alt={m.altText || m.fileName}
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                          )}
                          {isSelected && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#e5b869] text-[#070d1c] flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-[11px] font-medium text-white truncate">
                            {m.fileName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}