"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Network, Layers } from "lucide-react";

export function Navbar() {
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
              </Link>
            );
          })}
        </nav>

      </div>
    </header>
  );
}
