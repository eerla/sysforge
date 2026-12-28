import type { Metadata } from "next";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { Navbar } from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "SysForge — Interactive System Design Labs",
  description:
    "Experiment with system design concepts, build working architectures and test how they handle load and failures.",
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
          <span>SysForge beginner beta · Simulations run in your browser.</span>
            <span>Progress is stored in this browser.</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
