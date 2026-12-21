"use client";

import { CheckCircle2, XCircle } from "lucide-react";

export interface SloCheck {
  label: string;
  pass: boolean;
  detail: string;
}

export function SloChecklist({ title, checks }: { title: string; checks: SloCheck[] }) {
  const passed = checks.filter((c) => c.pass).length;
  const allPass = passed === checks.length;

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition ${
        allPass
          ? "border-emerald-500/60 bg-emerald-500/5"
          : "border-[var(--border)] bg-[var(--surface)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold">{title}</div>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
            allPass
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-[var(--surface-2)] text-amber-400"
          }`}
        >
          {allPass ? "ALL SLOS PASSING ✓" : `${passed}/${checks.length} SLOs Passing`}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {checks.map((c) => (
          <div
            key={c.label}
            className={`rounded-lg border p-2.5 text-xs ${
              c.pass
                ? "border-emerald-500/40 bg-[var(--background)]"
                : "border-[var(--border)] bg-[var(--background)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-medium">
              <span className="truncate">{c.label}</span>
              {c.pass ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              )}
            </div>
            <div className="mt-1 text-[11px] text-[var(--muted)]">{c.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
