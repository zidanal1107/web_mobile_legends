"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/store/auth-context";

type AllowedRole = "ADMIN" | "JOKI" | "CUSTOMER";

interface RoleGuardProps {
  allowedRoles: AllowedRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const userRole = (user?.role?.toUpperCase() || "") as AllowedRole;
  const isAuthorized = Boolean(user && allowedRoles.includes(userRole));

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowedRoles.includes(userRole)) {
      router.replace("/dashboard");
    }
  }, [loading, user, userRole, allowedRoles, router]);

  return (
    <>
      {loading && (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-[#e5b869]" />
          <p className="text-xs uppercase tracking-widest">Memverifikasi Akses...</p>
        </div>
      )}

      {!loading && !isAuthorized && (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-rose-400 px-4 text-center">
          <ShieldAlert className="w-8 h-8" />
          <p className="text-sm font-semibold">Akses ditolak. Mengalihkan halaman...</p>
        </div>
      )}

      <div className={!isAuthorized ? "hidden" : undefined}>{children}</div>
    </>
  );
}