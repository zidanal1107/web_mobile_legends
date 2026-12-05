import { Suspense } from "react";
import { SmoothScrollProvider } from "@/components/shared/SmoothScrollProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmoothScrollProvider>
      <Suspense fallback={<div className="h-18 bg-[#070d1c]/85 border-b border-[#e5b869]/25" />}>
        <Navbar />
      </Suspense>
      <main className="min-h-screen pt-20">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
              <div className="h-64 mlbb-panel animate-pulse" />
            </div>
          }
        >
          {children}
        </Suspense>
      </main>
      <Footer />
    </SmoothScrollProvider>
  );
}