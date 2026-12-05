import type { Metadata } from "next";
import { Rajdhani, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/store/auth-context";
import "./globals.css";

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "RoadToImo — Top Up Diamond, Joki Rank & Marketplace Akun MLBB",
  description:
    "Platform top up diamond kilat, jasa joki Mobile Legends terpercaya, dan marketplace akun dengan sistem rekber aman.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${rajdhani.variable} ${plusJakarta.variable}`}>
      <body className="font-sans antialiased selection:bg-[#e5b869]/30 selection:text-[#ffe19c]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}