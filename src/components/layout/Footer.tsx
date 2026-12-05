import Link from "next/link";
import { Shield } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#e5b869]/20 bg-[#050914]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-gradient-to-br from-[#ffe19c] to-[#c8923c] flex items-center justify-center text-[#070d1c]">
              <Shield className="w-4 h-4 fill-current" />
            </div>
            <span className="font-[var(--font-display)] text-lg font-bold tracking-wider text-[#ffe19c]">
              RoadToImo
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Platform top-up diamond kilat, jasa joki Mobile Legends profesional,
            dan marketplace akun dengan sistem rekber terenkripsi.
          </p>
        </div>

        <div>
          <h3 className="font-[var(--font-display)] text-sm font-bold uppercase tracking-wider text-[#e5b869] mb-3">
            Layanan Utama
          </h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <Link href="/topup/mobile-legends" className="hover:text-[#ffe19c] transition-colors">
                Top-Up Diamond MLBB
              </Link>
            </li>
            <li>
              <Link href="/joki/mobile-legends" className="hover:text-[#ffe19c] transition-colors">
                Jasa Joki Rank
              </Link>
            </li>
            <li>
              <Link href="/akun" className="hover:text-[#ffe19c] transition-colors">
                Marketplace Akun & Rekber
              </Link>
            </li>
            <li>
              <Link href="/cek-pesanan" className="hover:text-[#ffe19c] transition-colors">
                Lacak Pesanan (Invoice)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-[var(--font-display)] text-sm font-bold uppercase tracking-wider text-[#e5b869] mb-3">
            Keamanan Transaksi
          </h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Semua pembayaran diproses otomatis 24/7. Transaksi jual-beli akun
            dilindungi sistem escrow (rekber) hingga kredensial terverifikasi.
          </p>
        </div>
      </div>

      <div className="border-t border-white/5 py-4 text-center text-xs text-slate-500">
        &copy; 2026 RoadToImo. All rights reserved.
      </div>
    </footer>
  );
}