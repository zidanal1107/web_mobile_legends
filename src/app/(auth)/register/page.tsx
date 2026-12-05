"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { UserPlus, Loader2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { apiFetch, ApiClientError } from "@/services/api-client";
import { SplitTextHeading } from "@/components/shared/SplitTextHeading";

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError("Lengkapi data dan pastikan password minimal 6 karakter.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
        }),
      });
      window.location.assign(redirect);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mendaftarkan akun. Coba lagi."
      );
      setLoading(false);
    }
  };

  return (
    <div className="mlbb-panel p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-1">
        <span className="text-xs font-bold uppercase tracking-widest text-[#e5b869]">
          Bergabung Bersama RoadToImo
        </span>
        <SplitTextHeading
          as="h1"
          text="Buat Akun Baru"
          highlightWords={["Akun", "Baru"]}
          className="text-2xl sm:text-3xl font-bold text-white"
        />
        <p className="text-xs text-slate-400">
          Nikmati harga member dan riwayat pesanan yang tersimpan aman.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 p-3 rounded">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Nama Lengkap</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            No. WhatsApp (Opsional)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0812xxxxxxxx"
            className="w-full px-3.5 py-2.5 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2.5 pr-10 rounded bg-[#070d1c] border border-white/15 text-sm text-white focus:outline-none focus:border-[#e5b869]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mlbb-btn-gold w-full py-3 text-xs flex items-center justify-center gap-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          {loading ? "Mendaftarkan..." : "Daftar Sekarang"}
        </button>
      </form>

      <p className="text-center text-xs text-slate-400 pt-2 border-t border-white/10">
        Sudah punya akun?{" "}
        <Link
          href={`/login${redirect !== "/" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="text-[#ffe19c] font-semibold hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}