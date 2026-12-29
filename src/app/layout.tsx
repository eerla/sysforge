import type { Metadata } from "next";
import Link from "next/link";
import {missionIds} from "@/components/learning/path";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { Navbar } from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/next";

const title = "SysForge — Interactive System Design Labs";
const description = "Learn system design in your browser. Build a working system, send traffic and discover what breaks as demand grows.";
const preview = {
  url: "/sysforge-social.png", width: 1200, height: 630,
  alt: "SysForge system design labs. Incoming traffic exceeds server capacity and a queue forms.",
};
export const metadata: Metadata = {
  metadataBase: new URL("https://sysforge-ten.vercel.app"),
  title, description,
  openGraph: {type: "website", siteName: "SysForge", title, description, images: [preview]},
  twitter: {card: "summary_large_image", title, description, images: [preview]},
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <Navbar missions={missionIds} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--border)] mt-12">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link href="/methodology" className="text-[#80ecd1] hover:underline">How simulations work →</Link>
            <span>Simulations run in your browser · Progress stays on this device.</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
