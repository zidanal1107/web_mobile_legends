"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Upload,
  FolderOpen,
  Search,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn } from "@/lib/utils";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  linkUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  mediaId?: string | null;
  media?: MediaObject | null;
  createdAt?: string;
}

interface BannerFormState {
  title: string;
  subtitle: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
  mediaId: string;
  mediaPreview: MediaObject | null;
}

const INITIAL_FORM: BannerFormState = {
  title: "",
  subtitle: "",
  linkUrl: "",
  sortOrder: 0,
  isActive: true,
  mediaId: "",
  mediaPreview: null,
};

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [mediaList, setMediaList] = useState<MediaObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Edit modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Media Picker modal
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [loadingMedia, setLoadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadBanners = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<AdminBanner[] | { data: AdminBanner[] }>(
        "/admin/banners"
      );
      const list = Array.isArray(res) ? res : res.data || [];
      setBanners(list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)));
    } catch {
      setBanners([]);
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
    loadBanners();
  }, [loadBanners]);

  const filteredMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return mediaList;
    return mediaList.filter(
      (m) =>
        (m.fileName || "").toLowerCase().includes(q) ||
        (m.altText || "").toLowerCase().includes(q)
    );
  }, [mediaList, pickerSearch]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      sortOrder: banners.length + 1,
    });
    setShowModal(true);
  };

  const openEditModal = (banner: AdminBanner) => {
    setEditingId(banner.id);
    setForm({
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      linkUrl: banner.linkUrl || "",
      sortOrder: banner.sortOrder ?? 0,
      isActive: banner.isActive ?? true,
      mediaId: banner.mediaId || banner.media?.id || "",
      mediaPreview: banner.media || null,
    });
    setShowModal(true);
  };

  const openPicker = async () => {
    setShowPicker(true);
    setPickerSearch("");
    if (mediaList.length === 0) {
      await loadMediaLibrary();
    }
  };

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingImage(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "banners");
      if (form.title.trim()) formData.append("altText", form.title.trim());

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
        throw new Error("Gagal mendapatkan data media setelah upload.");
      }

      setForm((prev) => ({
        ...prev,
        mediaId: mediaObj.id,
        mediaPreview: mediaObj,
      }));
      await loadMediaLibrary();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Gagal mengunggah gambar banner.",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ type: "error", text: "Judul banner wajib diisi." });
      return;
    }
    if (!form.mediaId) {
      setFeedback({ type: "error", text: "Pilih atau unggah gambar banner terlebih dahulu." });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      linkUrl: form.linkUrl.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      mediaId: form.mediaId,
    };

    try {
      if (editingId) {
        await apiFetch(`/admin/banners/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: "Banner berhasil diperbarui." });
      } else {
        await apiFetch("/admin/banners", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: "Banner baru berhasil ditambahkan." });
      }

      setShowModal(false);
      await loadBanners(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal menyimpan banner.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner: AdminBanner) => {
    setBusyId(banner.id);
    setFeedback(null);

    try {
      await apiFetch(`/admin/banners/${banner.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      setFeedback({
        type: "success",
        text: `Banner "${banner.title}" ${!banner.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
      });
      await loadBanners(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal mengubah status banner.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (banner: AdminBanner) => {
    const confirmed = window.confirm(
      `Hapus banner "${banner.title}"? Aksi ini tidak bisa dibatalkan.`
    );
    if (!confirmed) return;

    setBusyId(banner.id);
    setFeedback(null);

    try {
      await apiFetch(`/admin/banners/${banner.id}`, {
        method: "DELETE",
      });
      setFeedback({ type: "success", text: "Banner berhasil dihapus." });
      await loadBanners(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal menghapus banner.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <input
        ref={fileInputRef}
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
            text="Promo Banners"
            highlightWords={["Banners"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Kelola banner promo slider yang tampil di halaman utama website.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadBanners(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            Segarkan
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold uppercase inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Banner
          </button>
        </div>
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

      {/* Banners List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-72 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada banner promo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {banners.map((banner) => {
            const imgUrl = resolveMediaUrl(banner.media, "");
            const isBusy = busyId === banner.id;

            return (
              <div
                key={banner.id}
                className="mlbb-panel overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-[16/7] bg-[#070d1c] border-b border-white/10 overflow-hidden flex items-center justify-center">
                  {imgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={banner.media?.altText || banner.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-700" />
                  )}

                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#070d1c]/85 border border-white/15 text-[10px] font-bold text-[#ffe19c]">
                      Urutan #{banner.sortOrder}
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                        banner.isActive
                          ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-800/90 border-white/15 text-slate-400"
                      )}
                    >
                      {banner.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-white">
                      {banner.title}
                    </h2>
                    {banner.subtitle && (
                      <p className="text-xs text-slate-400">{banner.subtitle}</p>
                    )}
                    {banner.linkUrl && (
                      <a
                        href={banner.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[#ffe19c] hover:underline inline-flex items-center gap-1 mt-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {banner.linkUrl}
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(banner)}
                      className="px-2.5 py-1.5 rounded bg-[#070d1c] border border-white/15 text-[11px] font-bold text-slate-300 hover:text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {banner.isActive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          Aktifkan
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(banner)}
                        className="p-1.5 rounded bg-[#070d1c] border border-white/15 text-slate-300 hover:text-[#ffe19c] disabled:opacity-50"
                        title="Edit Banner"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(banner)}
                        className="p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        title="Hapus Banner"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="mlbb-panel w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase">
                {editingId ? "Edit Banner" : "Tambah Banner Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Image Preview & Actions */}
            <div className="space-y-2">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Gambar Banner
              </label>
              <div className="aspect-[16/7] rounded bg-[#070d1c] border border-white/15 overflow-hidden flex items-center justify-center">
                {form.mediaPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaUrl(form.mediaPreview, "")}
                    alt={form.mediaPreview.fileName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-500 space-y-1">
                    <ImageIcon className="w-6 h-6 mx-auto" />
                    <p className="text-[11px]">Belum ada gambar dipilih</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload Baru
                </button>

                <button
                  type="button"
                  onClick={openPicker}
                  className="px-3 py-1.5 rounded bg-[#070d1c] border border-white/15 text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Pilih dari Library
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Judul Banner
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Promo Weekly Diamond Pass"
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Subtitle (Opsional)
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Diskon hingga 20% khusus minggu ini"
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase font-bold text-slate-400">
                  Link Tujuan (Opsional)
                </label>
                <input
                  type="text"
                  value={form.linkUrl}
                  onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                  placeholder="/topup/mlbb atau https://..."
                  className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase font-bold text-slate-400">
                  Urutan Tampil
                </label>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm({ ...form, sortOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="rounded border-white/20 bg-[#070d1c] accent-[#e5b869]"
              />
              Aktifkan banner ini di halaman utama
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold text-slate-300 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {editingId ? "Simpan Perubahan" : "Buat Banner"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Picker Modal */}
      {showPicker && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <div className="mlbb-panel w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase">
                Pilih Gambar dari Media Library
              </h3>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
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
                    const isSelected = form.mediaId === m.id;
                    const url = resolveMediaUrl(m, "");

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            mediaId: m.id,
                            mediaPreview: m,
                          }));
                          setShowPicker(false);
                        }}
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