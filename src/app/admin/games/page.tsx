"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Gamepad2,
  Plus,
  RefreshCw,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Search,
  Power,
  Upload,
  FolderOpen,
  ImageIcon,
  Trash2,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn, formatDate } from "@/lib/utils";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface AdminGameItem {
  id: string;
  gameCode: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  cover?: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: {
    diamondPackages?: number;
    jokiPackages?: number;
    listings?: number;
  };
}

interface GameFormState {
  gameCode: string;
  name: string;
  description: string;
  cover: string;
  icon: string;
  isActive: boolean;
}

const INITIAL_FORM: GameFormState = {
  gameCode: "",
  name: "",
  description: "",
  cover: "",
  icon: "",
  isActive: true,
};

type ImageTargetField = "cover" | "icon";

export default function AdminGamesPage() {
  const [games, setGames] = useState<AdminGameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [form, setForm] = useState<GameFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);

  // Upload & Media Library Picker
  const [uploadingField, setUploadingField] = useState<ImageTargetField | null>(null);
  const [pickerField, setPickerField] = useState<ImageTargetField | null>(null);
  const [mediaList, setMediaList] = useState<MediaObject[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const iconInputRef = useRef<HTMLInputElement | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadGames = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<AdminGameItem[] | { data: AdminGameItem[] }>("/admin/games");
      setGames(Array.isArray(res) ? res : res.data || []);
    } catch {
      try {
        const res = await apiFetch<AdminGameItem[] | { data: AdminGameItem[] }>("/games");
        setGames(Array.isArray(res) ? res : res.data || []);
      } catch {
        setGames([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter((g) => {
      if (filterStatus === "ACTIVE" && !g.isActive) return false;
      if (filterStatus === "INACTIVE" && g.isActive) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.gameCode.toLowerCase().includes(q) ||
        (g.description || "").toLowerCase().includes(q)
      );
    });
  }, [games, search, filterStatus]);

  const openCreateForm = () => {
    setEditingCode(null);
    setForm(INITIAL_FORM);
    setFeedback(null);
    setShowForm(true);
  };

  const openEditForm = (game: AdminGameItem) => {
    setEditingCode(game.gameCode);
    setForm({
      gameCode: game.gameCode,
      name: game.name,
      description: game.description || "",
      cover: game.cover || "",
      icon: game.icon || "",
      isActive: game.isActive,
    });
    setFeedback(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingCode(null);
    setForm(INITIAL_FORM);
  };

  const handleUploadImage = async (field: ImageTargetField, file?: File) => {
    if (!file) return;
    setUploadingField(field);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await apiFetch<MediaObject | { data: MediaObject }>("/admin/media", {
        method: "POST",
        body: formData,
      });

      const uploaded = "data" in res && res.data ? res.data : (res as MediaObject);
      if (uploaded?.filePath) {
        setForm((prev) => ({ ...prev, [field]: uploaded.filePath }));
        setFeedback({
          type: "success",
          text: `${field === "cover" ? "Cover banner" : "Ikon game"} berhasil diunggah.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal mengunggah gambar.",
      });
    } finally {
      setUploadingField(null);
    }
  };

  const openMediaPicker = async (field: ImageTargetField) => {
    setPickerField(field);
    setLoadingMedia(true);
    try {
      const res = await apiFetch<MediaObject[] | { data: MediaObject[] }>("/admin/media");
      setMediaList(Array.isArray(res) ? res : res.data || []);
    } catch {
      setMediaList([]);
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleSelectMedia = (media: MediaObject) => {
    if (!pickerField) return;
    setForm((prev) => ({ ...prev, [pickerField]: media.filePath || "" }));
    setPickerField(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanCode = form.gameCode.trim().toLowerCase();
    const cleanName = form.name.trim();

    if (!editingCode && !/^[a-z0-9-]+$/.test(cleanCode)) {
      setFeedback({
        type: "error",
        text: "Kode game hanya boleh huruf kecil, angka, dan tanda hubung (contoh: mobile-legends).",
      });
      return;
    }

    if (cleanName.length < 2) {
      setFeedback({ type: "error", text: "Nama game minimal 2 karakter." });
      return;
    }

    setSubmitting(true);
    try {
      if (editingCode) {
        await apiFetch(`/admin/games/${editingCode}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: cleanName,
            description: form.description.trim() || null,
            cover: form.cover.trim() || null,
            icon: form.icon.trim() || null,
            isActive: form.isActive,
          }),
        });
        setFeedback({ type: "success", text: `Game "${cleanName}" berhasil diperbarui.` });
      } else {
        await apiFetch("/admin/games", {
          method: "POST",
          body: JSON.stringify({
            gameCode: cleanCode,
            name: cleanName,
            description: form.description.trim() || undefined,
            cover: form.cover.trim() || undefined,
            icon: form.icon.trim() || undefined,
            isActive: form.isActive,
          }),
        });
        setFeedback({ type: "success", text: `Game "${cleanName}" berhasil ditambahkan.` });
      }

      closeForm();
      await loadGames(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal menyimpan data game.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (game: AdminGameItem) => {
    setTogglingCode(game.gameCode);
    setFeedback(null);
    try {
      await apiFetch(`/admin/games/${game.gameCode}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !game.isActive }),
      });
      setFeedback({
        type: "success",
        text: `Game "${game.name}" kini ${!game.isActive ? "Aktif" : "Nonaktif"}.`,
      });
      await loadGames(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal mengubah status game.",
      });
    } finally {
      setTogglingCode(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Master Data Game"
            highlightWords={["Game"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Kelola daftar game, cover katalog, dan ikon layanan topup, joki, maupun marketplace.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadGames(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs font-bold uppercase text-slate-300 hover:text-white inline-flex items-center gap-2"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            Segarkan
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="mlbb-btn-gold px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Game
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

      {/* Hidden File Inputs */}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadImage("cover", e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={iconInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadImage("icon", e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Form Tambah / Edit */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mlbb-panel p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
              {editingCode ? `Edit Game: ${editingCode}` : "Tambah Game Baru"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Kode Game (slug)
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingCode)}
                value={form.gameCode}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    gameCode: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                  }))
                }
                placeholder="contoh: mobile-legends"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869] disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Nama Game</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="contoh: Mobile Legends: Bang Bang"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>
          </div>

          {/* Cover & Icon Media Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cover Banner (untuk kartu katalog di Beranda) */}
            <div className="p-4 rounded bg-[#070d1c] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Cover Banner Katalog (Beranda)
                </label>
                {form.cover && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, cover: "" }))}
                    className="text-[11px] text-rose-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </button>
                )}
              </div>

              <div className="relative h-32 rounded overflow-hidden bg-[#0e1a36] border border-white/10 flex items-center justify-center">
                {form.cover ? (
                  <ImageWithFallback
                    src={resolveMediaUrl(form.cover, "")}
                    alt="Preview Cover Game"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-500 space-y-1">
                    <ImageIcon className="w-6 h-6 mx-auto" />
                    <p className="text-[11px]">Belum ada cover</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingField === "cover"}
                  onClick={() => coverInputRef.current?.click()}
                  className="px-3 py-1.5 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingField === "cover" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload Baru
                </button>
                <button
                  type="button"
                  onClick={() => openMediaPicker("cover")}
                  className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Pilih dari Library
                </button>
              </div>
            </div>

            {/* Ikon Game */}
            <div className="p-4 rounded bg-[#070d1c] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Ikon Game (Opsional)
                </label>
                {form.icon && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, icon: "" }))}
                    className="text-[11px] text-rose-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </button>
                )}
              </div>

              <div className="relative h-32 rounded overflow-hidden bg-[#0e1a36] border border-white/10 flex items-center justify-center">
                {form.icon ? (
                  <ImageWithFallback
                    src={resolveMediaUrl(form.icon, "")}
                    alt="Preview Ikon Game"
                    className="h-24 w-24 rounded-lg object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-500 space-y-1">
                    <ImageIcon className="w-6 h-6 mx-auto" />
                    <p className="text-[11px]">Belum ada ikon</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingField === "icon"}
                  onClick={() => iconInputRef.current?.click()}
                  className="px-3 py-1.5 rounded bg-[#e5b869] hover:bg-[#f2ca80] text-[#070d1c] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingField === "icon" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload Baru
                </button>
                <button
                  type="button"
                  onClick={() => openMediaPicker("icon")}
                  className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Pilih dari Library
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-slate-300">
              Deskripsi (Opsional)
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Deskripsi singkat mengenai game..."
              className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="rounded border-white/20 bg-[#070d1c]"
            />
            Aktifkan game ini di katalog publik
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="mlbb-btn-gold px-5 py-2 text-xs inline-flex items-center gap-2 disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingCode ? "Simpan Perubahan" : "Simpan Game"}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau kode game..."
            className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div className="flex gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={cn(
                "px-3.5 py-2 rounded text-xs font-bold uppercase tracking-wider transition",
                filterStatus === status
                  ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
                  : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
              )}
            >
              {status === "ALL" ? "Semua" : status === "ACTIVE" ? "Aktif" : "Nonaktif"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <Gamepad2 className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada data game yang cocok.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGames.map((game) => {
            const isToggling = togglingCode === game.gameCode;
            const previewImage = resolveMediaUrl(game.cover || game.icon, "");

            return (
              <div key={game.id} className="mlbb-panel overflow-hidden flex flex-col justify-between">
                {previewImage && (
                  <div className="relative h-32 bg-[#070d1c] border-b border-white/10">
                    <ImageWithFallback
                      src={previewImage}
                      alt={game.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0e1a36] via-transparent to-transparent" />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {game.icon && (
                          <ImageWithFallback
                            src={resolveMediaUrl(game.icon, "")}
                            alt={game.name}
                            className="w-10 h-10 rounded object-cover border border-white/15 shrink-0"
                          />
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#38bdf8]">
                              {game.gameCode}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                                game.isActive
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                  : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                              )}
                            >
                              {game.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                          <h3 className="font-[var(--font-display)] text-lg font-bold text-white mt-1">
                            {game.name}
                          </h3>
                        </div>
                      </div>
                    </div>

                    {game.description && (
                      <p className="text-xs text-slate-400 line-clamp-2">{game.description}</p>
                    )}

                    {game._count && (
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 pt-1">
                        <span>
                          Diamond: <strong className="text-slate-200">{game._count.diamondPackages ?? 0}</strong>
                        </span>
                        <span>
                          Joki: <strong className="text-slate-200">{game._count.jokiPackages ?? 0}</strong>
                        </span>
                        <span>
                          Listing: <strong className="text-slate-200">{game._count.listings ?? 0}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <span className="text-[11px] text-slate-500">
                      Dibuat {formatDate(game.createdAt)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(game)}
                        className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>

                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={() => handleToggleActive(game)}
                        className={cn(
                          "px-3 py-1.5 rounded border text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50",
                          game.isActive
                            ? "bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/30 text-rose-300"
                            : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300"
                        )}
                      >
                        {isToggling ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                        {game.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Media Library Picker */}
      {pickerField && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="mlbb-panel w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-sm font-bold text-white uppercase">
                Pilih {pickerField === "cover" ? "Cover Game" : "Ikon Game"} dari Media Library
              </h3>
              <button
                type="button"
                onClick={() => setPickerField(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {loadingMedia ? (
                <div className="col-span-full py-12 text-center text-xs text-slate-400">
                  Memuat media...
                </div>
              ) : mediaList.length === 0 ? (
                <div className="col-span-full py-12 text-center text-xs text-slate-400">
                  Belum ada file di Media Library.
                </div>
              ) : (
                mediaList.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMedia(m)}
                    className="group relative aspect-video rounded overflow-hidden bg-[#070d1c] border border-white/15 hover:border-[#e5b869] text-left"
                  >
                    <ImageWithFallback
                      src={resolveMediaUrl(m, "")}
                      alt={m.altText || m.fileName || "Media"}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1 text-[10px] text-slate-200 truncate">
                      {m.fileName}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}