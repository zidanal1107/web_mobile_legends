"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Image as ImageIcon,
  Upload,
  RefreshCw,
  Search,
  Copy,
  Check,
  Pencil,
  Replace,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn, formatDate } from "@/lib/utils";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminMediaItem extends MediaObject {
  folder?: string | null;
}

function formatBytes(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<AdminMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Upload state
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploadFolder, setUploadFolder] = useState("general");
  const [uploading, setUploading] = useState(false);

  // Edit metadata state
  const [editingItem, setEditingItem] = useState<AdminMediaItem | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Replace file ref
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadMedia = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<AdminMediaItem[] | { data: AdminMediaItem[] }>(
        "/admin/media"
      );
      setItems(Array.isArray(res) ? res : res.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (m) =>
        (m.fileName || "").toLowerCase().includes(q) ||
        (m.altText || "").toLowerCase().includes(q) ||
        (m.folder || "").toLowerCase().includes(q) ||
        (m.filePath || "").toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setFeedback({ type: "error", text: "Pilih file gambar terlebih dahulu." });
      return;
    }

    setUploading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      if (uploadAlt.trim()) formData.append("altText", uploadAlt.trim());
      if (uploadFolder.trim()) formData.append("folder", uploadFolder.trim());

      await apiFetch("/admin/media", {
        method: "POST",
        body: formData,
      });

      setFeedback({ type: "success", text: "Media berhasil diunggah." });
      setUploadFile(null);
      setUploadAlt("");
      setShowUpload(false);
      await loadMedia(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError ? err.message : "Gagal mengunggah media.",
      });
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (item: AdminMediaItem) => {
    setEditingItem(item);
    setEditAlt(item.altText || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    setFeedback(null);

    try {
      await apiFetch(`/admin/media/${editingItem.id}`, {
        method: "PATCH",
        body: JSON.stringify({ altText: editAlt.trim() }),
      });
      setFeedback({
        type: "success",
        text: "Metadata media berhasil diperbarui.",
      });
      setEditingItem(null);
      await loadMedia(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal memperbarui media.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const triggerReplace = (mediaId: string) => {
    setReplaceTargetId(mediaId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !replaceTargetId) return;

    setBusyId(replaceTargetId);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      await apiFetch(`/admin/media/${replaceTargetId}/replace`, {
        method: "PUT",
        body: formData,
      });
      setFeedback({ type: "success", text: "File media berhasil diganti." });
      await loadMedia(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Gagal mengganti file media.",
      });
    } finally {
      setBusyId(null);
      setReplaceTargetId(null);
    }
  };

  const handleDelete = async (item: AdminMediaItem) => {
    const confirmed = window.confirm(
      `Hapus media "${item.fileName || item.id}"? Aksi ini tidak bisa dibatalkan.`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setFeedback(null);

    try {
      await apiFetch(`/admin/media/${item.id}`, {
        method: "DELETE",
      });
      setFeedback({ type: "success", text: "Media berhasil dihapus." });
      await loadMedia(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof ApiClientError ? err.message : "Gagal menghapus media.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyUrl = async (item: AdminMediaItem) => {
    const mediaUrl = resolveMediaUrl(item, "");
    if (!mediaUrl) {
      setFeedback({ type: "error", text: "URL media tidak tersedia." });
      return;
    }

    try {
      await navigator.clipboard.writeText(mediaUrl);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setFeedback({ type: "error", text: "Gagal menyalin URL." });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleReplaceFile}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Media Library"
            highlightWords={["Library"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Unggah, ganti file, kelola alt text, dan salin URL aset gambar website.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadMedia(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            Segarkan
          </button>

          <button
            type="button"
            onClick={() => setShowUpload((prev) => !prev)}
            className="px-4 py-2 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold uppercase inline-flex items-center gap-2"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Foto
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

      {/* Upload Form */}
      {showUpload && (
        <form onSubmit={handleUpload} className="mlbb-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Upload Media Baru
            </h2>
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                File Gambar
              </label>
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-slate-300 file:mr-3 file:px-2.5 file:py-1 file:rounded file:border-0 file:bg-[#e5b869]/20 file:text-[#ffe19c] file:text-xs file:font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Alt Text (Opsional)
              </label>
              <input
                type="text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="Deskripsi singkat gambar..."
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Folder / Kategori
              </label>
              <select
                value={uploadFolder}
                onChange={(e) => setUploadFolder(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              >
                <option value="general">General</option>
                <option value="banners">Banners</option>
                <option value="games">Games</option>
                <option value="packages">Packages</option>
                <option value="site">Site Images</option>
                <option value="payments">Payment Methods</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="px-4 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold text-slate-300 hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
            >
              {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Unggah Sekarang
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama file, alt text, atau path..."
          className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada media yang tersedia.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            const mediaUrl = resolveMediaUrl(item, "");

            return (
              <div
                key={item.id}
                className="mlbb-panel overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-[#070d1c] border-b border-white/10 overflow-hidden flex items-center justify-center">
                  {mediaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mediaUrl}
                      alt={item.altText || item.fileName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-700" />
                  )}
                  {item.folder && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#070d1c]/80 border border-white/15 text-[10px] font-bold uppercase text-[#ffe19c]">
                      {item.folder}
                    </span>
                  )}
                </div>

                <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <p
                      className="text-xs font-bold text-white truncate"
                      title={item.fileName}
                    >
                      {item.fileName}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.altText || "Tanpa alt text"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {formatBytes(item.fileSize)} • {formatDate(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item)}
                      className="px-2 py-1.5 rounded bg-[#070d1c] border border-white/15 text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1"
                      title="Salin URL"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      URL
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(item)}
                        className="p-1.5 rounded bg-[#070d1c] border border-white/15 text-slate-300 hover:text-[#ffe19c] disabled:opacity-50"
                        title="Edit Alt Text"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => triggerReplace(item.id)}
                        className="p-1.5 rounded bg-[#070d1c] border border-white/15 text-slate-300 hover:text-sky-300 disabled:opacity-50"
                        title="Ganti File"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Replace className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        title="Hapus Media"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="mlbb-panel w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase">
                Edit Metadata Media
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400">
                Alt Text
              </label>
              <input
                type="text"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                placeholder="Masukkan alt text..."
                className="w-full px-3 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold text-slate-300 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
              >
                {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}