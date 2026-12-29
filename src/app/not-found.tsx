import Link from "next/link";

export const metadata = {title: "Page not found | SysForge"};

export default function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="font-mono text-sm text-[#80ecd1]">404</p>
      <h1 className="mt-3 text-3xl font-bold">We couldn’t find that page</h1>
      <p className="mt-4 text-[var(--muted)]">The link may be outdated. Pick up a lab or explore the learning roadmap.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link href="/practice" className="rounded-lg bg-[#80ecd1] px-5 py-3 font-semibold text-slate-950">Browse labs</Link>
        <Link href="/roadmap" className="rounded-lg border border-[var(--border)] px-5 py-3">View roadmap</Link>
      </div>
    </section>
  );
}
