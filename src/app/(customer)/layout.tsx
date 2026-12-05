import { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CustomerGuard } from "@/components/layout/CustomerGuard";

export const instant = false;

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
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
          <CustomerGuard>{children}</CustomerGuard>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}