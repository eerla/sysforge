import {pageInfo} from "@/app/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CASE_STUDIES, casePractice } from "@/content/catalog";

export function generateStaticParams() {
  return CASE_STUDIES.map((cs) => ({ slug: cs.slug }));
}

export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = CASE_STUDIES.find((c) => c.slug === slug);
  if (!problem) notFound();

  const practice = casePractice(slug);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <Link href={practice ? "/practice#"+practice.split("/").at(-1) : "/practice#cases"} className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to labs
      </Link>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-[var(--muted)]">Case Study #{String(problem.number).padStart(2, "0")}</span>
          <span>{practice ? "Guided playground available" : "Design brief"}</span>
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
        {practice && (
          <Link href={practice} className="inline-flex items-center gap-2 text-sm text-emerald-300">
            Open guided playground <ArrowRight size={15}/>
          </Link>
        )}
      </div>
    </div>
  );
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const entry = CASE_STUDIES.find(item => item.slug === slug);
  if (!entry) notFound();
  return pageInfo(`/problems/${slug}`, entry.title, entry.summary, !!casePractice(slug));
}
