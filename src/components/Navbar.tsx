"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Network, Layers } from "lucide-react";

import { useHistory } from "./learning/history";

export function Navbar({missions}: {missions:Record<string,string[]>}) {
  const {records} = useHistory();
  const entries = Object.entries(missions);
  const total = entries.reduce((sum,[,ids])=>sum+ids.length,0);
  const completed = entries.reduce((sum,[lab,ids])=>sum+ids.filter(id=>records[lab]?.includes(id)).length,0);
  const pathname = usePathname();

  const navItems = [
    { href: "/practice", label: "Labs", icon: Layers },
    { href: "/roadmap", label: "Roadmap", icon: Network },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 px-2 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#80ecd1] text-xs font-black text-[#09242b] tracking-tight">
            SF
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">SysForge</div>
            <div className="hidden sm:block text-[11px] text-[var(--muted)]">Interactive System Design Labs</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const practice = /^\/(practice|playground|problems|labs)(\/|$)/.test(pathname);
            const active = item.href === "/practice" ? practice : pathname === "/roadmap" || pathname.startsWith("/experiments/");
            return (
              <Link
                key={item.href}
                aria-current={active ? "page" : undefined}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[var(--surface-2)] text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                }`}
              >
                <Icon className="hidden sm:block h-3.5 w-3.5" />
                {item.label}
                {item.href==="/practice" && completed>0 && (
                  <span className="text-[11px] tabular-nums text-[#80ecd1]" title="Beginner missions completed">
                    {completed}/{total}<span className="sr-only"> beginner missions completed</span>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

      </div>
    </header>
  );
}
