"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Swords, ClipboardList, Home } from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { cn } from "@/lib/utils";

const JOKI_NAV = [
  { href: "/tugas", label: "Daftar Tugas", icon: ClipboardList },
  { href: "/", label: "Beranda", icon: Home },
];

function JokiHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070d1c]/90 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/tugas" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-[#e5b869]/15 border border-[#e5b869]/40 flex items-center justify-center text-[#ffe19c]">
            <Swords className="w-4 h-4" />
          </div>
          <span className="font-[var(--font-display)] text-sm font-bold uppercase tracking-wider text-white">
            RoadToImo <span className="text-[#38bdf8]">Booster</span>
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          {JOKI_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition",
                  active
                    ? "bg-[#e5b869]/20 border border-[#e5b869]/50 text-[#ffe19c]"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default function JokiLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050914]" />}>
      <RoleGuard allowedRoles={["JOKI", "ADMIN"]}>
        <div className="min-h-screen bg-[#050914] text-slate-100">
          <JokiHeader />
          <main>{children}</main>
        </div>
      </RoleGuard>
    </Suspense>
  );
}