"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {BeginnerPath} from "@/components/learning/BeginnerPath";
import {IntermediatePath} from "@/components/learning/IntermediatePath";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { CASE_STUDIES, LIVE_LAB_SLUGS, TOTAL_TOPICS, TRACKS } from "@/content/catalog";
import { getAllProgress } from "@/lib/progress";

const TAG_BADGE: Record<string, string> = {
  Core: "border-[var(--border)] text-[var(--muted)]",
  "Data Edge": "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  "AI Edge": "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-300",
  "Staff Edge": "border-amber-500/40 bg-amber-500/10 text-amber-300",
};

export default function HomePage() {
  const [filter, setFilter] = useState<string>("All");
  const [solvedCount, setSolvedCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      const all = getAllProgress();
      const count = Object.values(all).filter((p) => p.challengeSolved).length;
      setSolvedCount(count);
    };
    sync();
    window.addEventListener("sysforge-progress", sync);
    return () => window.removeEventListener("sysforge-progress", sync);
  }, []);

  const visibleTracks =
    filter === "All" ? TRACKS : TRACKS.filter((t) => t.tag === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-14">
      <BeginnerPath/>
      <IntermediatePath/>
      <section className="space-y-4" id="library">
        <h2 className="text-xl font-bold">Explore the full library</h2>
        {/* Metrics strip */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          {[
            { label: "Curriculum Tracks", value: TRACKS.length },
            { label: "De-duplicated Topics", value: `${TOTAL_TOPICS}` },
            { label: "Live Interactive Labs", value: `${LIVE_LAB_SLUGS.length} / 15+` },
            { label: "Original labs solved", value: `${solvedCount} / ${LIVE_LAB_SLUGS.length}` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs text-[var(--muted)]">{stat.label}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Flagship Live Labs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Original interactive labs</h2>
            <p className="text-sm text-[var(--muted)]">Jump straight into a working simulator — every lab includes a Visual Primer, Break &amp; Fix SLOs, and Quiz.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            { slug: "rag-hybrid-search", title: "Enterprise Multi-Tenant RAG", tag: "AI & RAG", badge: "Free", desc: "Hybrid BM25 + vector search, reranking, semantic caching, and ACL pre-filtering." },
            { slug: "consistent-hashing", title: "Consistent Hashing Ring", tag: "Databases", badge: "Free", desc: "Interactive SVG hash ring comparing virtual nodes vs. naive modulo remapping." },
            { slug: "watermarks-windowing", title: "Watermarks & Late Data", tag: "Data Eng", badge: "Free", desc: "Event-time vs. processing-time stream trace, lag tuning, and allowed lateness." },
            { slug: "url-shortener", title: "Design a URL Shortener", tag: "Case Study #1", badge: "Free", desc: "Create a link, survive a viral spike and fix stale redirects." },
            { slug: "rate-limiter", title: "Distributed Rate Limiter", tag: "Case Study #2", badge: "Pro Preview", desc: "Fixed window 2× burst bug vs. Token Bucket vs. Sliding Window + atomic Lua." },
            { slug: "llm-latency-cost", title: "LLM Serving & KV-Cache", tag: "AI Systems", badge: "Pro Preview", desc: "TTFT/TPOT latency, H100 KV-cache VRAM sizing, prompt caching, and model routing." },
          ].map((lab) => (
            <Link
              key={lab.slug}
              href={`/labs/${lab.slug}`}
              className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-indigo-500/60 hover:bg-[var(--surface-2)]/70 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded bg-[var(--background)] border border-[var(--border)] px-2 py-0.5 text-[var(--muted)]">{lab.tag}</span>
                  <span className={lab.badge === "Free" ? "text-emerald-400 font-medium" : "text-indigo-300 font-medium"}>{lab.badge}</span>
                </div>
                <h3 className="text-base font-semibold group-hover:text-indigo-300 transition">{lab.title}</h3>
                <p className="text-xs leading-relaxed text-[var(--muted)]">{lab.desc}</p>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400">
                Launch Lab <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 14-Track Exhaustive Roadmap */}
      <section id="curriculum" className="space-y-4 scroll-mt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <Layers className="h-5 w-5 text-indigo-400" />
              Complete 14-Track Curriculum
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Traditional, Staff-level, Data Engineering, and AI/RAG — mapped to 5 reusable engines (`FLOW`, `STEP`, `DATA`, `CALC`, `ADR`).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {["All", "Core", "Data Edge", "AI Edge", "Staff Edge"].map((tag) => (
              <button
                key={tag}
                onClick={() => setFilter(tag)}
                className={`rounded-md border px-2.5 py-1.5 font-medium transition cursor-pointer ${
                  filter === tag
                    ? "border-indigo-500 bg-indigo-500 text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleTracks.map((track) => {
            const liveCount = track.topics.filter((t) => t.status === "live").length;
            return (
              <Link
                key={track.id}
                href={`/tracks/${track.id}`}
                className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-indigo-500/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-mono font-bold ${track.accent}`}>
                    Track {String(track.number).padStart(2, "0")}
                  </span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${TAG_BADGE[track.tag]}`}>
                    {track.tag}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-semibold group-hover:text-indigo-300 transition">{track.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{track.description}</p>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  <span className="text-[var(--muted)]">{track.topics.length} topics</span>
                  {liveCount > 0 ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {liveCount} live
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[var(--muted)]">Planned (P2–P4)</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 15 Case Studies */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">15 Applied System Design Case Studies</h2>
          <p className="text-sm text-[var(--muted)]">All 10 classic interview problems plus 5 modern AI &amp; Staff-level flagships.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CASE_STUDIES.map((cs) => (
            <Link
              key={cs.slug}
              href={`/problems/${cs.slug}`}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-indigo-500/50 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[var(--muted)]">#{String(cs.number).padStart(2, "0")} · {cs.engine}</span>
                {cs.status === "live" ? (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">LIVE</span>
                ) : (
                  <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--muted)]">{cs.phase}</span>
                )}
              </div>
              <div className="text-sm font-semibold">{cs.title}</div>
              <p className="text-xs text-[var(--muted)]">{cs.summary}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {cs.concepts.map((c) => (
                  <span key={c} className="rounded bg-[var(--background)] px-2 py-0.5 text-[10px] text-[var(--muted)]">
                    {c}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

