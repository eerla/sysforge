"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Flame, BookOpen, Cpu } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Roadmap", icon: Layers },
    { href: "/labs/rag-hybrid-search", label: "AI & RAG Lab", icon: Flame },
    { href: "/tracks/data-engineering", label: "Data Eng", icon: Cpu },
    { href: "/problems/url-shortener", label: "Case Studies", icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xs font-black text-white shadow-sm">
            SF
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">SysForge</div>
            <div className="text-[11px] text-[var(--muted)]">Interactive System Design Labs</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("/").slice(0, 2).join("/")) && pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[var(--surface-2)] text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/#beginner"
          className="rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
        >
          Beginner path →
        </Link>
      </div>
    </header>
  );
}
