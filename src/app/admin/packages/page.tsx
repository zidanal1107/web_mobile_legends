"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Gem,
  Swords,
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
import { cn, formatRupiah } from "@/lib/utils";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

interface GameOption {
  id: string;
  gameCode: string;
  name: string;
  isActive: boolean;
}

interface DiamondPackageItem {
  id: string;
  gameId: string;
  name: string;
  amount: number;
  price: number;
  providerCode?: string | null;
  image?: string | null;
  isActive: boolean;
  sortOrder: number;
  game?: { id: string; name: string; gameCode: string };
}

interface JokiPackageItem {
  id: string;
  gameId: string;
  name: string;
  description?: string | null;
  rankFrom: string;
  rankTo: string;
  price: number;
  image?: string | null;
  isActive: boolean;
  sortOrder: number;
  game?: { id: string; name: string; gameCode: string };
}

type PackageTab = "DIAMOND" | "JOKI";

interface DiamondFormState {
  gameId: string;
  name: string;
  amount: string;
  price: string;
  providerCode: string;
  sortOrder: string;
  isActive: boolean;
}

interface JokiFormState {
  gameId: string;
  name: string;
  description: string;
  rankFrom: string;
  rankTo: string;
  price: string;
  sortOrder: string;
  isActive: boolean;
}

const INITIAL_DIAMOND_FORM: DiamondFormState = {
  gameId: "",
  name: "",
  amount: "",
  price: "",
  providerCode: "",
  sortOrder: "0",
  isActive: true,
};

const INITIAL_JOKI_FORM: JokiFormState = {
  gameId: "",
  name: "",
  description: "",
  rankFrom: "",
  rankTo: "",
  price: "",
  sortOrder: "0",
  isActive: true,
};

export default function AdminPackagesPage() {
  const [tab, setTab] = useState<PackageTab>("DIAMOND");
  const [games, setGames] = useState<GameOption[]>([]);
  const [diamondPackages, setDiamondPackages] = useState<DiamondPackageItem[]>([]);
  const [jokiPackages, setJokiPackages] = useState<JokiPackageItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedGameId, setSelectedGameId] = useState<string>("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [diamondForm, setDiamondForm] = useState<DiamondFormState>(INITIAL_DIAMOND_FORM);
  const [jokiForm, setJokiForm] = useState<JokiFormState>(INITIAL_JOKI_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [gamesRes, diamondRes, jokiRes] = await Promise.allSettled([
        apiFetch<GameOption[] | { data: GameOption[] }>("/admin/games"),
        apiFetch<DiamondPackageItem[] | { data: DiamondPackageItem[] }>(
          "/admin/diamond-packages"
        ),
        apiFetch<JokiPackageItem[] | { data: JokiPackageItem[] }>("/admin/joki-packages"),
      ]);

      if (gamesRes.status === "fulfilled") {
        const g = gamesRes.value;
        setGames(Array.isArray(g) ? g : g.data || []);
      }
      if (diamondRes.status === "fulfilled") {
        const d = diamondRes.value;
        setDiamondPackages(Array.isArray(d) ? d : d.data || []);
      }
      if (jokiRes.status === "fulfilled") {
        const j = jokiRes.value;
        setJokiPackages(Array.isArray(j) ? j : j.data || []);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const gameMap = useMemo(() => {
    return new Map(games.map((g) => [g.id, g]));
  }, [games]);

  const filteredDiamond = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diamondPackages.filter((p) => {
      if (selectedGameId !== "ALL" && p.gameId !== selectedGameId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.providerCode || "").toLowerCase().includes(q)
      );
    });
  }, [diamondPackages, search, selectedGameId]);

  const filteredJoki = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jokiPackages.filter((p) => {
      if (selectedGameId !== "ALL" && p.gameId !== selectedGameId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.rankFrom.toLowerCase().includes(q) ||
        p.rankTo.toLowerCase().includes(q)
      );
    });
  }, [jokiPackages, search, selectedGameId]);

  const openCreateForm = () => {
    const defaultGameId = selectedGameId !== "ALL" ? selectedGameId : games[0]?.id || "";
    setEditingId(null);
    setFeedback(null);
    if (tab === "DIAMOND") {
      setDiamondForm({ ...INITIAL_DIAMOND_FORM, gameId: defaultGameId });
    } else {
      setJokiForm({ ...INITIAL_JOKI_FORM, gameId: defaultGameId });
    }
    setShowForm(true);
  };

  const openEditDiamond = (pkg: DiamondPackageItem) => {
    setTab("DIAMOND");
    setEditingId(pkg.id);
    setDiamondForm({
      gameId: pkg.gameId,
      name: pkg.name,
      amount: String(pkg.amount),
      price: String(pkg.price),
      providerCode: pkg.providerCode || "",
      sortOrder: String(pkg.sortOrder ?? 0),
      isActive: pkg.isActive,
    });
    setFeedback(null);
    setShowForm(true);
  };

  const openEditJoki = (pkg: JokiPackageItem) => {
    setTab("JOKI");
    setEditingId(pkg.id);
    setJokiForm({
      gameId: pkg.gameId,
      name: pkg.name,
      description: pkg.description || "",
      rankFrom: pkg.rankFrom,
      rankTo: pkg.rankTo,
      price: String(pkg.price),
      sortOrder: String(pkg.sortOrder ?? 0),
      isActive: pkg.isActive,
    });
    setFeedback(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      if (tab === "DIAMOND") {
        const payload = {
          gameId: diamondForm.gameId,
          name: diamondForm.name.trim(),
          amount: Number(diamondForm.amount),
          price: Number(diamondForm.price),
          providerCode: diamondForm.providerCode.trim() || undefined,
          sortOrder: Number(diamondForm.sortOrder || 0),
          isActive: diamondForm.isActive,
        };

        if (editingId) {
          await apiFetch(`/admin/diamond-packages/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
          setFeedback({ type: "success", text: "Paket diamond berhasil diperbarui." });
        } else {
          await apiFetch("/admin/diamond-packages", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          setFeedback({ type: "success", text: "Paket diamond baru berhasil ditambahkan." });
        }
      } else {
        const payload = {
          gameId: jokiForm.gameId,
          name: jokiForm.name.trim(),
          description: jokiForm.description.trim() || undefined,
          rankFrom: jokiForm.rankFrom.trim(),
          rankTo: jokiForm.rankTo.trim(),
          price: Number(jokiForm.price),
          sortOrder: Number(jokiForm.sortOrder || 0),
          isActive: jokiForm.isActive,
        };

        if (editingId) {
          await apiFetch(`/admin/joki-packages/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
          setFeedback({ type: "success", text: "Paket joki berhasil diperbarui." });
        } else {
          await apiFetch("/admin/joki-packages", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          setFeedback({ type: "success", text: "Paket joki baru berhasil ditambahkan." });
        }
      }

      closeForm();
      await loadData(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal menyimpan paket.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (type: PackageTab, id: string, currentActive: boolean) => {
    setTogglingId(id);
    setFeedback(null);
    const endpoint =
      type === "DIAMOND" ? `/admin/diamond-packages/${id}` : `/admin/joki-packages/${id}`;

    try {
      await apiFetch(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !currentActive }),
      });
      setFeedback({
        type: "success",
        text: `Status paket berhasil diubah menjadi ${!currentActive ? "Aktif" : "Nonaktif"}.`,
      });
      await loadData(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal mengubah status paket.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Master Data Paket"
            highlightWords={["Paket"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Kelola katalog harga paket Topup Diamond dan layanan Joki Rank.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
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
            Tambah {tab === "DIAMOND" ? "Paket Diamond" : "Paket Joki"}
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

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => {
            setTab("DIAMOND");
            setShowForm(false);
          }}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition",
            tab === "DIAMOND"
              ? "bg-[#38bdf8]/20 border border-[#38bdf8] text-[#38bdf8]"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          <Gem className="w-4 h-4" /> Paket Diamond ({diamondPackages.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("JOKI");
            setShowForm(false);
          }}
          className={cn(
            "px-4 py-2 rounded text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition",
            tab === "JOKI"
              ? "bg-[#e5b869]/20 border border-[#e5b869] text-[#ffe19c]"
              : "bg-[#070d1c] border border-white/10 text-slate-400 hover:text-white"
          )}
        >
          <Swords className="w-4 h-4" /> Paket Joki ({jokiPackages.length})
        </button>
      </div>

      {/* Form Tambah / Edit */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mlbb-panel p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-[var(--font-display)] text-lg font-bold text-[#ffe19c]">
              {editingId ? "Edit" : "Tambah"} {tab === "DIAMOND" ? "Paket Diamond" : "Paket Joki"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {tab === "DIAMOND" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Game</label>
                <select
                  required
                  value={diamondForm.gameId}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, gameId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                >
                  <option value="">-- Pilih Game --</option>
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Nama Paket</label>
                <input
                  type="text"
                  required
                  value={diamondForm.name}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="contoh: 86 Diamonds"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Jumlah Diamond</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={diamondForm.amount}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="86"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Harga (Rp)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={diamondForm.price}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, price: e.target.value }))}
                  placeholder="22000"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Kode Provider (SKU)
                </label>
                <input
                  type="text"
                  value={diamondForm.providerCode}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, providerCode: e.target.value }))}
                  placeholder="contoh: ML86"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Urutan (Sort)</label>
                <input
                  type="number"
                  value={diamondForm.sortOrder}
                  onChange={(e) => setDiamondForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Game</label>
                <select
                  required
                  value={jokiForm.gameId}
                  onChange={(e) => setJokiForm((p) => ({ ...p, gameId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                >
                  <option value="">-- Pilih Game --</option>
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Nama Paket</label>
                <input
                  type="text"
                  required
                  value={jokiForm.name}
                  onChange={(e) => setJokiForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="contoh: Epic ke Legend"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Harga (Rp)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={jokiForm.price}
                  onChange={(e) => setJokiForm((p) => ({ ...p, price: e.target.value }))}
                  placeholder="150000"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Rank Awal</label>
                <input
                  type="text"
                  required
                  value={jokiForm.rankFrom}
                  onChange={(e) => setJokiForm((p) => ({ ...p, rankFrom: e.target.value }))}
                  placeholder="contoh: Epic V"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Rank Target</label>
                <input
                  type="text"
                  required
                  value={jokiForm.rankTo}
                  onChange={(e) => setJokiForm((p) => ({ ...p, rankTo: e.target.value }))}
                  placeholder="contoh: Legend V"
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">Urutan (Sort)</label>
                <input
                  type="number"
                  value={jokiForm.sortOrder}
                  onChange={(e) => setJokiForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-300">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={jokiForm.description}
                  onChange={(e) => setJokiForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Estimasi pengerjaan, bonus winrate, dll..."
                  className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
                />
              </div>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={tab === "DIAMOND" ? diamondForm.isActive : jokiForm.isActive}
              onChange={(e) =>
                tab === "DIAMOND"
                  ? setDiamondForm((p) => ({ ...p, isActive: e.target.checked }))
                  : setJokiForm((p) => ({ ...p, isActive: e.target.checked }))
              }
            />
            Aktifkan paket ini untuk pembelian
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
              {editingId ? "Simpan Perubahan" : "Simpan Paket"}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama paket, SKU, atau rank..."
            className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <select
          value={selectedGameId}
          onChange={(e) => setSelectedGameId(e.target.value)}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
        >
          <option value="ALL">Semua Game</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table / List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : tab === "DIAMOND" ? (
        filteredDiamond.length === 0 ? (
          <div className="mlbb-panel p-12 text-center text-sm text-slate-400">
            Belum ada paket diamond yang cocok.
          </div>
        ) : (
          <div className="mlbb-panel overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="p-4">Paket</th>
                  <th className="p-4">Game</th>
                  <th className="p-4">Jumlah</th>
                  <th className="p-4">SKU Provider</th>
                  <th className="p-4">Harga</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredDiamond.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-white/[0.02]">
                    <td className="p-4 font-bold text-white">{pkg.name}</td>
                    <td className="p-4 text-slate-300">
                      {pkg.game?.name || gameMap.get(pkg.gameId)?.name || "-"}
                    </td>
                    <td className="p-4 text-[#38bdf8] font-mono">{pkg.amount}</td>
                    <td className="p-4 font-mono text-slate-400">{pkg.providerCode || "-"}</td>
                    <td className="p-4 font-bold text-[#ffe19c]">{formatRupiah(pkg.price)}</td>
                    <td className="p-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                          pkg.isActive
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                        )}
                      >
                        {pkg.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDiamond(pkg)}
                          className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === pkg.id}
                          onClick={() => handleToggleActive("DIAMOND", pkg.id, pkg.isActive)}
                          className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 disabled:opacity-50"
                          title={pkg.isActive ? "Nonaktifkan" : "Aktifkan"}
                        >
                          {togglingId === pkg.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Power className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredJoki.length === 0 ? (
        <div className="mlbb-panel p-12 text-center text-sm text-slate-400">
          Belum ada paket joki yang cocok.
        </div>
      ) : (
        <div className="mlbb-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="p-4">Paket Joki</th>
                <th className="p-4">Game</th>
                <th className="p-4">Rentang Rank</th>
                <th className="p-4">Harga</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredJoki.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-white/[0.02]">
                  <td className="p-4">
                    <p className="font-bold text-white">{pkg.name}</p>
                    {pkg.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">{pkg.description}</p>
                    )}
                  </td>
                  <td className="p-4 text-slate-300">
                    {pkg.game?.name || gameMap.get(pkg.gameId)?.name || "-"}
                  </td>
                  <td className="p-4 text-slate-200">
                    {pkg.rankFrom} → <strong className="text-[#ffe19c]">{pkg.rankTo}</strong>
                  </td>
                  <td className="p-4 font-bold text-[#ffe19c]">{formatRupiah(pkg.price)}</td>
                  <td className="p-4">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                        pkg.isActive
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                      )}
                    >
                      {pkg.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditJoki(pkg)}
                        className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === pkg.id}
                        onClick={() => handleToggleActive("JOKI", pkg.id, pkg.isActive)}
                        className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 disabled:opacity-50"
                        title={pkg.isActive ? "Nonaktifkan" : "Aktifkan"}
                      >
                        {togglingId === pkg.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}