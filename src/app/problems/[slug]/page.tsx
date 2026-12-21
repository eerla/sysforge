import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, ArrowRight } from "lucide-react";
import { CASE_STUDIES, resolveProblemLabSlug } from "@/content/catalog";
import { LabDispatcher } from "@/components/labs/LabDispatcher";

export function generateStaticParams() {
  return CASE_STUDIES.map((cs) => ({ slug: cs.slug }));
}

export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = CASE_STUDIES.find((c) => c.slug === slug);
  if (!problem) notFound();

  const labSlug = resolveProblemLabSlug(slug);
  if (labSlug) {
    return <LabDispatcher slug={labSlug} />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to 14-Track Roadmap
      </Link>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-[var(--muted)]">Case Study #{String(problem.number).padStart(2, "0")}</span>
          <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[var(--muted)]">{problem.engine} Engine</span>
          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
            <Clock className="h-3 w-3" /> Scheduled for {problem.phase}
          </span>
        </div>
        <h1 className="text-2xl font-bold">{problem.title}</h1>
        <p className="text-sm text-[var(--muted)]">{problem.summary}</p>
        <div className="flex flex-wrap gap-1.5">
          {problem.concepts.map((c) => (
            <span key={c} className="rounded bg-[var(--background)] border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--muted)]">
              {c}
            </span>
          ))}
        </div>
        <div className="border-t border-[var(--border)] pt-4 flex flex-wrap gap-3">
          <Link href="/labs/rag-hybrid-search" className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400">
            Try RAG Lab Instead <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/problems/url-shortener" className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-2)]">
            Open URL Shortener Lab
          </Link>
        </div>
      </div>
    </div>
  );
}

