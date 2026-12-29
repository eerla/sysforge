import {Suspense} from "react";
import {VisitAnalytics} from "@/components/learning/VisitAnalytics";
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { Navbar } from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/next";

import { origin } from "./seo";

export const metadata: Metadata = {metadataBase: new URL(origin), title: "SysForge"};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:rounded-lg focus:bg-[#80ecd1] focus:p-3 focus:text-black">Skip to content</a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
        <footer className="border-t border-[var(--border)] mt-12">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link href="/methodology" className="text-[#80ecd1] hover:underline">How simulations work →</Link>
            <a data-feedback="" href="https://github.com/eerla/sysforge/issues/new" className="text-[#80ecd1] hover:underline">Give feedback or report a bug (public GitHub issue)</a>
            <span>Simulations run in your browser · Progress stays on this device.</span>
          </div>
        </footer>
        <Analytics />
        <Suspense fallback={null}><VisitAnalytics /></Suspense>
      </body>
    </html>
  );
}
