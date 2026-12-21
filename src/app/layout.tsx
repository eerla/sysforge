import type { Metadata } from "next";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "SysForge — Interactive System Design Labs (Distributed, Data & AI)",
  description:
    "Hands-on visual simulators, Break & Fix challenges, and Staff-level trade-off quizzes spanning Distributed Systems, Data Engineering, and AI/RAG/Vector DBs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--border)] mt-12">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>SysForge v0.1 — 100% client-side interactive simulations (zero cloud compute required).</span>
            <span>14 Tracks · 15 Case Studies · Traditional + Data + AI + Staff</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
