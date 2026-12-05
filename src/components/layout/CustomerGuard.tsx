"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/store/auth-context";

export function CustomerGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/dashboard")}`);
    }
  }, [user, loading, router, pathname]);

  const isBlocked = loading || !user;

  return (
    <>
      {isBlocked && (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-[#e5b869]" />
          <p className="text-xs uppercase tracking-widest">Memuat sesi akun...</p>
        </div>
      )}
      <div className={isBlocked ? "hidden" : undefined}>{children}</div>
    </>
  );
}