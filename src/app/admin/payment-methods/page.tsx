"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CreditCard,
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

type PaymentCategory =
  | "QRIS"
  | "VIRTUAL_ACCOUNT"
  | "EWALLET"
  | "BANK_TRANSFER"
  | "RETAIL";

interface PaymentMethodItem {
  id: string;
  code: string;
  name: string;
  category: PaymentCategory | string;
  provider?: string | null;
  feeFlat: number;
  feePercent: number;
  minAmount?: number | null;
  maxAmount?: number | null;
  accountNumber?: string | null;
  accountName?: string | null;
  instructions?: string | null;
  isActive: boolean;
  sortOrder?: number;
}

interface PaymentFormState {
  code: string;
  name: string;
  category: PaymentCategory;
  provider: string;
  feeFlat: string;
  feePercent: string;
  minAmount: string;
  maxAmount: string;
  accountNumber: string;
  accountName: string;
  instructions: string;
  sortOrder: string;
  isActive: boolean;
}

const CATEGORIES: { value: PaymentCategory; label: string }[] = [
  { value: "QRIS", label: "QRIS" },
  { value: "VIRTUAL_ACCOUNT", label: "Virtual Account" },
  { value: "EWALLET", label: "E-Wallet" },
  { value: "BANK_TRANSFER", label: "Transfer Bank" },
  { value: "RETAIL", label: "Gerai Retail" },
];

const INITIAL_FORM: PaymentFormState = {
  code: "",
  name: "",
  category: "QRIS",
  provider: "",
  feeFlat: "0",
  feePercent: "0",
  minAmount: "1000",
  maxAmount: "",
  accountNumber: "",
  accountName: "",
  instructions: "",
  sortOrder: "0",
  isActive: true,
};

export default function AdminPaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const loadMethods = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch<PaymentMethodItem[] | { data: PaymentMethodItem[] }>(
        "/admin/payment-methods"
      );
      setMethods(Array.isArray(res) ? res : res.data || []);
    } catch {
      try {
        const res = await apiFetch<PaymentMethodItem[] | { data: PaymentMethodItem[] }>(
          "/payment-methods"
        );
        setMethods(Array.isArray(res) ? res : res.data || []);
      } catch {
        setMethods([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMethods();
  }, [loadMethods]);

  const filteredMethods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return methods.filter((m) => {
      if (filterCategory !== "ALL" && m.category !== filterCategory) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        (m.provider || "").toLowerCase().includes(q)
      );
    });
  }, [methods, search, filterCategory]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFeedback(null);
    setShowForm(true);
  };

  const openEditForm = (method: PaymentMethodItem) => {
    setEditingId(method.id);
    setForm({
      code: method.code,
      name: method.name,
      category: (method.category as PaymentCategory) || "QRIS",
      provider: method.provider || "",
      feeFlat: String(method.feeFlat ?? 0),
      feePercent: String(method.feePercent ?? 0),
      minAmount: method.minAmount != null ? String(method.minAmount) : "",
      maxAmount: method.maxAmount != null ? String(method.maxAmount) : "",
      accountNumber: method.accountNumber || "",
      accountName: method.accountName || "",
      instructions: method.instructions || "",
      sortOrder: String(method.sortOrder ?? 0),
      isActive: method.isActive,
    });
    setFeedback(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanCode = form.code.trim().toUpperCase();
    const cleanName = form.name.trim();

    if (!editingId && !/^[A-Z0-9_-]+$/.test(cleanCode)) {
      setFeedback({
        type: "error",
        text: "Kode metode hanya boleh huruf besar, angka, underscore, atau tanda hubung (contoh: QRIS_REALTIME).",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(editingId ? {} : { code: cleanCode }),
        name: cleanName,
        category: form.category,
        provider: form.provider.trim() || undefined,
        feeFlat: Number(form.feeFlat || 0),
        feePercent: Number(form.feePercent || 0),
        minAmount: form.minAmount ? Number(form.minAmount) : undefined,
        maxAmount: form.maxAmount ? Number(form.maxAmount) : undefined,
        accountNumber: form.accountNumber.trim() || undefined,
        accountName: form.accountName.trim() || undefined,
        instructions: form.instructions.trim() || undefined,
        sortOrder: Number(form.sortOrder || 0),
        isActive: form.isActive,
      };

      if (editingId) {
        await apiFetch(`/admin/payment-methods/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: `Metode "${cleanName}" berhasil diperbarui.` });
      } else {
        await apiFetch("/admin/payment-methods", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: `Metode "${cleanName}" berhasil ditambahkan.` });
      }

      closeForm();
      await loadMethods(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal menyimpan metode pembayaran.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (method: PaymentMethodItem) => {
    setTogglingId(method.id);
    setFeedback(null);
    try {
      await apiFetch(`/admin/payment-methods/${method.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !method.isActive }),
      });
      setFeedback({
        type: "success",
        text: `Metode "${method.name}" kini ${!method.isActive ? "Aktif" : "Nonaktif"}.`,
      });
      await loadMethods(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Gagal mengubah status metode.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const formatFee = (flat: number, percent: number) => {
    const parts: string[] = [];
    if (flat > 0) parts.push(formatRupiah(flat));
    if (percent > 0) parts.push(`${percent}%`);
    return parts.length > 0 ? parts.join(" + ") : "Gratis";
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <SplitTextHeading
            as="h1"
            text="Metode Pembayaran"
            highlightWords={["Pembayaran"]}
            className="text-3xl font-bold text-white"
          />
          <p className="text-sm text-slate-400">
            Atur kanal pembayaran, biaya admin, batas nominal, dan status ketersediaan checkout.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadMethods(true)}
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
            Tambah Metode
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
              {editingId ? `Edit Metode: ${form.code}` : "Tambah Metode Pembayaran"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Kode Metode</label>
              <input
                type="text"
                required
                disabled={Boolean(editingId)}
                value={form.code}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                  }))
                }
                placeholder="contoh: QRIS_MIDTRANS"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869] disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Nama Tampilan</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="contoh: QRIS (Semua E-Wallet & Bank)"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Kategori</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as PaymentCategory }))
                }
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Biaya Flat (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.feeFlat}
                onChange={(e) => setForm((p) => ({ ...p, feeFlat: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Biaya Persen (%)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.feePercent}
                onChange={(e) => setForm((p) => ({ ...p, feePercent: e.target.value }))}
                placeholder="contoh: 0.7"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Provider / Gateway
              </label>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
                placeholder="contoh: midtrans / tripay / manual"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Minimal Transaksi (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.minAmount}
                onChange={(e) => setForm((p) => ({ ...p, minAmount: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Maksimal Transaksi (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.maxAmount}
                onChange={(e) => setForm((p) => ({ ...p, maxAmount: e.target.value }))}
                placeholder="Kosongkan jika tanpa batas"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">Urutan (Sort)</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                No. Rekening / VA (Opsional)
              </label>
              <input
                type="text"
                value={form.accountNumber}
                onChange={(e) => setForm((p) => ({ ...p, accountNumber: e.target.value }))}
                placeholder="Khusus transfer manual"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Atas Nama Rekening (Opsional)
              </label>
              <input
                type="text"
                value={form.accountName}
                onChange={(e) => setForm((p) => ({ ...p, accountName: e.target.value }))}
                placeholder="contoh: PT Gaming Store Indonesia"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-bold uppercase text-slate-300">
                Instruksi Pembayaran (Opsional)
              </label>
              <textarea
                rows={2}
                value={form.instructions}
                onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
                placeholder="Panduan singkat cara bayar untuk pengguna..."
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            Aktifkan metode ini di halaman checkout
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
              {editingId ? "Simpan Perubahan" : "Simpan Metode"}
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
            placeholder="Cari nama, kode, atau provider..."
            className="w-full pl-9 pr-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3.5 py-2 rounded bg-[#070d1c] border border-white/15 text-xs text-white focus:outline-none focus:border-[#e5b869]"
        >
          <option value="ALL">Semua Kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 mlbb-panel animate-pulse" />
          ))}
        </div>
      ) : filteredMethods.length === 0 ? (
        <div className="mlbb-panel p-12 text-center space-y-2">
          <CreditCard className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Belum ada metode pembayaran yang cocok.</p>
        </div>
      ) : (
        <div className="mlbb-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="p-4">Metode</th>
                <th className="p-4">Kategori</th>
                <th className="p-4">Provider</th>
                <th className="p-4">Biaya Admin</th>
                <th className="p-4">Batas Nominal</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredMethods.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.02]">
                  <td className="p-4">
                    <p className="font-bold text-white">{m.name}</p>
                    <p className="font-mono text-[11px] text-[#38bdf8]">{m.code}</p>
                  </td>
                  <td className="p-4 text-slate-300">{m.category}</td>
                  <td className="p-4 text-slate-400 uppercase">{m.provider || "-"}</td>
                  <td className="p-4 font-bold text-[#ffe19c]">
                    {formatFee(m.feeFlat, m.feePercent)}
                  </td>
                  <td className="p-4 text-slate-300">
                    {m.minAmount ? formatRupiah(m.minAmount) : "Rp0"} –{" "}
                    {m.maxAmount ? formatRupiah(m.maxAmount) : "∞"}
                  </td>
                  <td className="p-4">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                        m.isActive
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                      )}
                    >
                      {m.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(m)}
                        className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === m.id}
                        onClick={() => handleToggleActive(m)}
                        className="p-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 disabled:opacity-50"
                        title={m.isActive ? "Nonaktifkan" : "Aktifkan"}
                      >
                        {togglingId === m.id ? (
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