"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Phone,
  Shield,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "@/store/auth-context";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

export default function ProfilePage() {
  const { user } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone((user as { phone?: string }).phone || "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      await apiFetch("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || undefined,
        }),
      });
      setSuccess("Profil berhasil diperbarui.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memperbarui profil."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
            Akun Member RoadToImo
          </span>
          <SplitTextHeading
            as="h1"
            text="Profil Saya"
            highlightWords={["Saya"]}
            className="text-3xl font-bold text-white"
          />
        </div>
        <Link
          href="/pesanan"
          className="px-4 py-2 rounded border border-[#e5b869]/40 text-xs font-bold uppercase tracking-wider text-[#ffe19c] hover:bg-[#e5b869]/10 inline-flex items-center gap-2"
        >
          <ShoppingBag className="w-4 h-4" /> Riwayat Pesanan
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Ringkasan Akun */}
        <div className="md:col-span-4 mlbb-panel p-6 text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#e5b869] to-[#b5822b] text-[#070d1c] flex items-center justify-center font-[var(--font-display)] text-3xl font-bold">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-bold text-lg text-white">{user?.name}</h2>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/30 text-[11px] font-bold uppercase text-[#38bdf8]">
            <Shield className="w-3.5 h-3.5" /> {user?.role || "CUSTOMER"}
          </div>
        </div>

        {/* Form Edit Profil */}
        <form onSubmit={handleSave} className="md:col-span-8 mlbb-panel p-6 space-y-5">
          <h3 className="font-[var(--font-display)] text-lg font-bold uppercase text-[#ffe19c] border-b border-white/10 pb-3">
            Informasi Pribadi
          </h3>

          {success && (
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-3 rounded">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Email (Tidak dapat diubah)
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c]/50 border border-white/10 text-sm text-slate-400 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> No. WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mlbb-btn-gold px-6 py-2.5 text-xs inline-flex items-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      </div>
    </div>
  );
}