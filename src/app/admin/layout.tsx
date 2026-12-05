"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  ShoppingBag,
  Store,
  AlertTriangle,
  Package,
  Gamepad2,
  CreditCard,
  Users,
  Image as ImageIcon,
  LayoutTemplate,
  GalleryHorizontal,
  MessageSquareQuote,
  Home,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { cn } from "@/lib/utils";

const ADMIN_MENU = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/listings", label: "Moderasi Akun", icon: Store },
  { href: "/admin/disputes", label: "Sengketa Rekber", icon: AlertTriangle },
  { href: "/admin/packages", label: "Paket Topup & Joki", icon: Package },
  { href: "/admin/games", label: "Master Game", icon: Gamepad2 },
  { href: "/admin/payment-methods", label: "Pembayaran", icon: CreditCard },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/banners", label: "Banner", icon: GalleryHorizontal },
  { href: "/admin/site-images", label: "Site Images", icon: LayoutTemplate },
  { href: "/admin/media", label: "Media Library", icon: ImageIcon },
  { href: "/admin/testimonials", label: "Testimoni", icon: MessageSquareQuote },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#050914] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#070d1c]/95">
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-[var(--font-display)] text-sm font-bold uppercase tracking-wider text-white">
              RoadToImo <span className="text-[#ffe19c]">Admin</span>
            </span>
          </Link>

          <Link
            href="/"
            className="p-2 rounded text-slate-400 hover:text-white hover:bg-white/5"
            title="Ke Beranda Publik"
          >
            <Home className="w-4 h-4" />
          </Link>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {ADMIN_MENU.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-2.5 rounded text-xs font-semibold flex items-center gap-2.5 shrink-0 transition",
                  active
                    ? "bg-[#e5b869]/15 border border-[#e5b869]/40 text-[#ffe19c]"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <main>{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050914]" />}>
      <RoleGuard allowedRoles={["ADMIN"]}>
        <AdminShell>{children}</AdminShell>
      </RoleGuard>
    </Suspense>
  );
}