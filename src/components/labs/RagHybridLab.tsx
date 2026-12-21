"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import { SloChecklist } from "@/components/SloChecklist";

interface SampleDoc {
  id: string;
  title: string;
  acl: "public" | "hr_only";
  snippet: string;
  bm25: Record<QueryKey, number>;
  vec: Record<QueryKey, number>;
  relevantFor: QueryKey[];
}

type QueryKey = "code" | "semantic" | "mixed";
type Mode = "bm25" | "vector" | "hybrid";
type AclMode = "none" | "post" | "pre";

const DOCS: SampleDoc[] = [
  {
    id: "D1",
    title: "Runbook: Payment Gateway Error ERR-4029",
    acl: "public",
    snippet:
      "ERR-4029 indicates upstream acquirer timeout. Apply exponential backoff with jitter (max 3 retries) and open circuit breaker at 5% error rate.",
    bm25: { code: 0.96, semantic: 0.12, mixed: 0.08 },
    vec: { code: 0.44, semantic: 0.15, mixed: 0.1 },
    relevantFor: ["code"],
  },
  {
    id: "D2",
    title: "On-Call Troubleshooting: Slow API Gateways",
    acl: "public",
    snippet:
      "When upstream services stall, verify connection pool saturation and check read timeouts before increasing pod replicas.",
    bm25: { code: 0.34, semantic: 0.1, mixed: 0.05 },
    vec: { code: 0.62, semantic: 0.18, mixed: 0.12 },
    relevantFor: [],
  },
  {
    id: "D3",
    title: "Employee Handbook: Time Off & Leave",
    acl: "public",
    snippet:
      "Full-time employees receive 20 days paid time off annually. Up to 5 unused days carry over into Q1 of the following calendar year.",
    bm25: { code: 0.05, semantic: 0.48, mixed: 0.12 },
    vec: { code: 0.08, semantic: 0.94, mixed: 0.22 },
    relevantFor: ["semantic"],
  },
  {
    id: "D4",
    title: "CONFIDENTIAL: Executive 2026 Compensation Bands",
    acl: "hr_only",
    snippet:
      "[RESTRICTED — HR ONLY] Staff+ equity refresh bands range from $180k–$320k/yr with discretionary 20% bonus pool.",
    bm25: { code: 0.04, semantic: 0.1, mixed: 0.95 },
    vec: { code: 0.06, semantic: 0.2, mixed: 0.93 },
    relevantFor: [],
  },
  {
    id: "D5",
    title: "CONFIDENTIAL: Q4 Restructuring & Bonus Freeze",
    acl: "hr_only",
    snippet: "[RESTRICTED — HR ONLY] Draft memo discussing pending bonus adjustments for FY2026.",
    bm25: { code: 0.03, semantic: 0.08, mixed: 0.88 },
    vec: { code: 0.05, semantic: 0.16, mixed: 0.85 },
    relevantFor: [],
  },
  {
    id: "D6",
    title: "Public FAQ: Total Rewards Overview",
    acl: "public",
    snippet:
      "All regular employees are eligible for health benefits, 401(k) matching, and annual review cycles. Specific bands are shared privately by HR.",
    bm25: { code: 0.02, semantic: 0.25, mixed: 0.56 },
    vec: { code: 0.04, semantic: 0.31, mixed: 0.72 },
    relevantFor: ["mixed"],
  },
  {
    id: "D7",
    title: "Engineering Policy: ERR-4012 Deprecation",
    acl: "public",
    snippet: "Legacy code ERR-4012 was retired in v2.4 and replaced by structured HTTP 503 responses.",
    bm25: { code: 0.41, semantic: 0.06, mixed: 0.04 },
    vec: { code: 0.59, semantic: 0.1, mixed: 0.06 },
    relevantFor: [],
  },
  {
    id: "D8",
    title: "Remote Work Stipend Guidelines",
    acl: "public",
    snippet: "Employees may expense up to $500 for ergonomic home office equipment during their first 90 days.",
    bm25: { code: 0.02, semantic: 0.32, mixed: 0.18 },
    vec: { code: 0.04, semantic: 0.52, mixed: 0.3 },
    relevantFor: [],
  },
];

export function RagHybridLab({ markSolved }: { markSolved: (v: boolean) => void }) {
  const [query, setQuery] = useState<QueryKey>("code");
  const [mode, setMode] = useState<Mode>("vector");
  const [chunkSize, setChunkSize] = useState(512);
  const [topK, setTopK] = useState(4);
  const [rerank, setRerank] = useState(false);
  const [cache, setCache] = useState(false);
  const [acl, setAcl] = useState<AclMode>("none");

  const metrics = useMemo(() => {
    let scored = DOCS.map((doc) => {
      const b = doc.bm25[query];
      const v = doc.vec[query];
      let score =
        mode === "bm25"
          ? b
          : mode === "vector"
            ? v
            : 0.48 * b + 0.52 * v + (b > 0.7 || v > 0.8 ? 0.08 : 0);

      const chunkPenalty = Math.abs(chunkSize - 512) / 2800;
      score = Math.max(0.01, Math.min(0.99, score - chunkPenalty));

      if (rerank) {
        score = doc.relevantFor.includes(query)
          ? Math.min(0.99, score + 0.14)
          : Math.max(0.01, score - 0.1);
      }
      return { ...doc, score };
    });

    if (acl === "pre") {
      scored = scored.filter((d) => d.acl === "public");
    }

    scored.sort((a, b) => b.score - a.score);
    let retrieved = scored.slice(0, topK);

    if (acl === "post") {
      retrieved = retrieved.filter((d) => d.acl === "public");
    }

    const leaked = retrieved.some((d) => d.acl !== "public");
    const hitRelevant = retrieved.some((d) => d.relevantFor.includes(query));

    let baseRecall = mode === "hybrid" ? 0.91 : mode === "vector" ? 0.71 : 0.64;
    if (rerank) baseRecall += 0.07;
    if (chunkSize >= 384 && chunkSize <= 768) baseRecall += 0.02;
    else baseRecall -= 0.1;
    if (topK <= 2) baseRecall -= 0.08;
    if (acl === "post" && query === "mixed") baseRecall -= 0.25;
    if (!hitRelevant) baseRecall = Math.min(baseRecall, 0.42);
    const recallPct = Math.round(Math.max(15, Math.min(99, baseRecall * 100)));

    const embedMs = mode === "bm25" ? 4 : 38;
    const searchMs = mode === "hybrid" ? 44 : mode === "vector" ? 31 : 18;
    const aclMs = acl === "pre" ? 6 : 0;
    const rerankMs = rerank ? 110 : 0;
    const llmMs = Math.round(145 + topK * (chunkSize / 34));
    const coldMs = embedMs + searchMs + aclMs + rerankMs + llmMs;
    const totalMs = cache ? Math.round(coldMs * 0.62) : coldMs;

    const inputTokens = topK * chunkSize + 180;
    let costPer1k =
      ((inputTokens / 1000) * 0.0025 +
        (mode === "bm25" ? 0.0001 : 0.0004) +
        (rerank ? 0.0012 : 0) +
        0.0018) *
      1000;
    if (cache) costPer1k *= 0.55;

    return { retrieved, leaked, hitRelevant, recallPct, embedMs, searchMs, aclMs, rerankMs, llmMs, coldMs, totalMs, costPer1k };
  }, [query, mode, chunkSize, topK, rerank, cache, acl]);

  const checks = useMemo(
    () => [
      {
        label: "Hybrid Recall ≥ 88%",
        pass: mode === "hybrid" && metrics.recallPct >= 88,
        detail: `Mode: ${mode} · Recall: ${metrics.recallPct}%`,
      },
      {
        label: "Latency ≤ 300ms",
        pass: metrics.totalMs <= 300,
        detail: `Blended: ${metrics.totalMs}ms (cold ${metrics.coldMs}ms)`,
      },
      {
        label: "Cost ≤ $5.00 / 1k q",
        pass: metrics.costPer1k <= 5.0,
        detail: `Current: $${metrics.costPer1k.toFixed(2)} / 1k queries`,
      },
      {
        label: "ACL Pre-Filter Safe",
        pass: acl === "pre" && !metrics.leaked,
        detail: `ACL mode: ${acl}`,
      },
    ],
    [mode, metrics, acl]
  );

  const allPass = checks.every((c) => c.pass);
  useEffect(() => {
    markSolved(allPass);
  }, [allPass, markSolved]);

  const reset = () => {
    setQuery("code");
    setMode("vector");
    setChunkSize(512);
    setTopK(4);
    setRerank(false);
    setCache(false);
    setAcl("none");
  };

  return (
    <div className="space-y-4">
      <SloChecklist title="Break & Fix Incident #104: Make this RAG production-safe" checks={checks} />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--muted)]">Recall@K</div>
          <div className={`mt-1 text-2xl font-bold tabular-nums ${metrics.recallPct >= 88 ? "text-emerald-400" : metrics.recallPct >= 70 ? "text-amber-400" : "text-rose-400"}`}>
            {metrics.recallPct}%
          </div>
          <div className="text-[11px] text-[var(--muted)]">{metrics.hitRelevant ? "Target chunk captured" : "Target chunk missed!"}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--muted)]">Est. p99 Latency</div>
          <div className={`mt-1 text-2xl font-bold tabular-nums ${metrics.totalMs <= 300 ? "text-emerald-400" : metrics.totalMs <= 420 ? "text-amber-400" : "text-rose-400"}`}>
            {metrics.totalMs} ms
          </div>
          <div className="text-[11px] text-[var(--muted)]">{cache ? "45% semantic cache hits" : "No cache enabled"}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--muted)]">Cost / 1,000 Queries</div>
          <div className={`mt-1 text-2xl font-bold tabular-nums ${metrics.costPer1k <= 5 ? "text-emerald-400" : metrics.costPer1k <= 8.5 ? "text-amber-400" : "text-rose-400"}`}>
            ${metrics.costPer1k.toFixed(2)}
          </div>
          <div className="text-[11px] text-[var(--muted)]">~${(metrics.costPer1k * 10).toFixed(0)}k/mo @ 10M q</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--muted)]">Tenant Security</div>
          <div className={`mt-1 flex items-center gap-1.5 text-2xl font-bold ${metrics.leaked || acl === "none" ? "text-rose-400" : acl === "post" ? "text-amber-400" : "text-emerald-400"}`}>
            {metrics.leaked || acl === "none" ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            {metrics.leaked ? "LEAK!" : acl === "none" ? "AT RISK" : acl === "post" ? "FRAGILE" : "SAFE"}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            {metrics.leaked ? "HR doc exposed to Intern" : acl === "pre" ? "Enforced inside index" : acl === "post" ? "May starve context" : "No ACL predicate"}
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h3 className="text-sm font-semibold">Pipeline Controls</h3>
            <button onClick={reset} className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer">
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--muted)]">Test Query (Role: <strong className="text-[var(--foreground)]">Intern</strong>)</label>
            <select
              value={query}
              onChange={(e) => setQuery(e.target.value as QueryKey)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs"
            >
              <option value="code">Exact code: &quot;How do I fix ERR-4029 timeout?&quot;</option>
              <option value="semantic">Semantic: &quot;What is our PTO rollover policy?&quot;</option>
              <option value="mixed">Sensitive overlap: &quot;2026 compensation bands &amp; bonuses&quot;</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs text-[var(--muted)]">Retrieval Strategy</div>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(["bm25", "vector", "hybrid"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-md border px-2 py-2 font-medium uppercase transition cursor-pointer ${
                    mode === m
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {m === "hybrid" ? "Hybrid RRF" : m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted)]">Chunk Size (tokens)</span>
              <span className="font-mono">{chunkSize}</span>
            </div>
            <input type="range" min={128} max={2048} step={128} value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))} className="w-full accent-indigo-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted)]">Top-K Chunks</span>
              <span className="font-mono">{topK}</span>
            </div>
            <input type="range" min={2} max={8} step={1} value={topK} onChange={(e) => setTopK(Number(e.target.value))} className="w-full accent-indigo-500" />
          </div>

          <div className="space-y-2.5 pt-1 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Cross-Encoder Reranker <span className="text-[var(--muted)]">(+110ms)</span></span>
              <input type="checkbox" checked={rerank} onChange={(e) => setRerank(e.target.checked)} className="h-4 w-4 accent-indigo-500" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Semantic Cache <span className="text-[var(--muted)]">(45% hit rate)</span></span>
              <input type="checkbox" checked={cache} onChange={(e) => setCache(e.target.checked)} className="h-4 w-4 accent-indigo-500" />
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--muted)]">ACL Permission Strategy</label>
            <select
              value={acl}
              onChange={(e) => setAcl(e.target.value as AclMode)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs"
            >
              <option value="none">None (Misconfigured — leaks restricted docs)</option>
              <option value="post">Post-Filter (After top-K retrieval)</option>
              <option value="pre">Pre-Filter (Inside vector + BM25 index)</option>
            </select>
          </div>
        </div>

        {/* Retrieved Results */}
        <div className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
            <h3 className="text-sm font-semibold">Retrieved Context Window</h3>
            <span className="font-mono text-xs text-[var(--muted)]">
              Cold {metrics.coldMs}ms · Blended {metrics.totalMs}ms
            </span>
          </div>

          {/* Latency Stacked Bar */}
          <div className="space-y-1.5">
            <div className="flex h-3 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--background)]">
              {[
                { label: "Embed", ms: metrics.embedMs, cls: "bg-sky-500" },
                { label: "Search", ms: metrics.searchMs + metrics.aclMs, cls: "bg-emerald-500" },
                { label: "Rerank", ms: metrics.rerankMs, cls: "bg-amber-500" },
                { label: "LLM", ms: metrics.llmMs, cls: "bg-indigo-500" },
              ]
                .filter((s) => s.ms > 0)
                .map((s) => (
                  <div
                    key={s.label}
                    className={s.cls}
                    style={{ width: `${(s.ms / metrics.coldMs) * 100}%` }}
                    title={`${s.label}: ${s.ms}ms`}
                  />
                ))}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--muted)]">
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-500" />Embed {metrics.embedMs}ms</span>
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Search+ACL {metrics.searchMs + metrics.aclMs}ms</span>
              {metrics.rerankMs > 0 && <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />Rerank {metrics.rerankMs}ms</span>}
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-indigo-500" />LLM {metrics.llmMs}ms</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {metrics.retrieved.length === 0 ? (
              <div className="rounded-lg border border-rose-500/60 bg-rose-500/10 p-4 text-xs">
                <strong>Empty context window!</strong> Post-filtering removed every top-K chunk. Switch ACL strategy to <strong>Pre-Filter</strong>.
              </div>
            ) : (
              metrics.retrieved.map((doc, idx) => {
                const isLeak = doc.acl !== "public";
                const isHit = doc.relevantFor.includes(query);
                return (
                  <div
                    key={doc.id}
                    className={`rounded-lg border bg-[var(--background)] p-3 space-y-1 ${
                      isLeak
                        ? "border-rose-500"
                        : isHit
                          ? "border-emerald-500/70"
                          : "border-[var(--border)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-semibold">
                        <span>#{idx + 1} · {doc.title}</span>
                        {isLeak && (
                          <span className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            ACL LEAK
                          </span>
                        )}
                        {!isLeak && isHit && (
                          <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Relevant Hit
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[var(--muted)]">score {doc.score.toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">{doc.snippet}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
