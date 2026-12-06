"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { cn, formatDate } from "@/lib/utils";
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
  isActive: boolean;
}

const INITIAL_FORM: GameFormState = {
  gameCode: "",
  name: "",
  description: "",
  isActive: true,
};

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
            description: form.description.trim() || undefined,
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
            Kelola daftar game yang tersedia untuk layanan topup diamond, joki, dan marketplace.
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

      {/* Form Tambah / Edit */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mlbb-panel p-6 space-y-4">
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
            return (
              <div key={game.id} className="mlbb-panel p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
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

                  {game.description && (
                    <p className="text-xs text-slate-400 line-clamp-2">{game.description}</p>
                  )}

                  {game._count && (
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 pt-1">
                      <span>Diamond: <strong className="text-slate-200">{game._count.diamondPackages ?? 0}</strong></span>
                      <span>Joki: <strong className="text-slate-200">{game._count.jokiPackages ?? 0}</strong></span>
                      <span>Listing: <strong className="text-slate-200">{game._count.listings ?? 0}</strong></span>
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
            );
          })}
        </div>
      )}
    </div>
  );
}