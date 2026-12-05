"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Shield, LogOut, User as UserIcon, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/store/auth-context";
import { apiFetch } from "@/services/api-client";
import { SiteImagesMap } from "@/types/api";
import { ImageWithFallback } from "@/components/shared/ImageWithFallback";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Beranda", href: "/" },
  { label: "Top-Up", href: "/topup/mobile-legends" },
  { label: "Joki Rank", href: "/joki/mobile-legends" },
  { label: "Akun MLBB", href: "/akun" },
  { label: "Cek Pesanan", href: "/cek-pesanan" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SiteImagesMap>("/site-images")
      .then((res) => {
        if (res?.logo?.filePath) setLogoUrl(res.logo.filePath);
      })
      .catch(() => {});
  }, []);

  const dashboardHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "joki"
      ? "/tugas"
      : "/dashboard";

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#070d1c]/85 backdrop-blur-md border-b border-[#e5b869]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          {logoUrl ? (
            <ImageWithFallback
              src={logoUrl}
              alt="RoadToImo Logo"
              className="h-9 w-auto object-contain"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#ffe19c] to-[#c8923c] flex items-center justify-center text-[#070d1c] shadow-[0_0_16px_rgba(229,184,105,0.4)]">
              <Shield className="w-5 h-5 fill-current" />
            </div>
          )}
          <span className="font-[var(--font-display)] text-xl font-bold tracking-wider bg-gradient-to-b from-[#ffe19c] to-[#c8923c] bg-clip-text text-transparent">
            RoadToImo
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href.split("/").slice(0, 2).join("/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3.5 py-2 text-sm font-semibold rounded-md transition-colors",
                  active
                    ? "text-[#ffe19c] bg-[#e5b869]/10 border border-[#e5b869]/30"
                    : "text-slate-300 hover:text-[#ffe19c] hover:bg-white/5"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {loading ? (
            <div className="h-9 w-28 rounded bg-white/10 animate-pulse" />
          ) : user ? (
            <>
              <Link
                href={dashboardHref}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#ffe19c] bg-[#0e1a36] border border-[#e5b869]/40 rounded-md hover:border-[#ffe19c] transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                onClick={logout}
                title="Keluar"
                className="p-2 text-slate-400 hover:text-rose-400 bg-white/5 hover:bg-rose-500/10 rounded-md transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-[#ffe19c] transition-colors"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="mlbb-btn-gold px-4 py-2 text-xs"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-slate-200 hover:text-[#ffe19c]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0a1329] border-b border-[#e5b869]/30 px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-semibold text-slate-200 hover:text-[#ffe19c] hover:bg-white/5 rounded-md"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 mt-3 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#ffe19c] bg-[#0e1a36] border border-[#e5b869]/40 rounded-md"
                >
                  <UserIcon className="w-4 h-4" />
                  Dashboard ({user.name})
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="py-2.5 text-sm font-semibold text-rose-400 bg-rose-500/10 rounded-md"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-center text-sm font-semibold text-slate-200 border border-white/15 rounded-md"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="mlbb-btn-gold py-2.5 text-center text-xs"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}