"use client";

import { useEffect, useMemo, useState } from "react";
import { SloChecklist } from "@/components/SloChecklist";

const MODELS = {
  small: { name: "Small (8B-class)", inPerM: 0.15, outPerM: 0.6, ttftBase: 90, tpotMs: 9, kvPer1kGB: 0.13 },
  medium: { name: "Mid (70B-class)", inPerM: 0.9, outPerM: 2.8, ttftBase: 190, tpotMs: 21, kvPer1kGB: 0.32 },
  frontier: { name: "Frontier Model", inPerM: 3.0, outPerM: 15.0, ttftBase: 360, tpotMs: 38, kvPer1kGB: 0.65 },
};

type ModelKey = keyof typeof MODELS;

export function LlmLatencyCostLab({ markSolved }: { markSolved: (v: boolean) => void }) {
  const [model, setModel] = useState<ModelKey>("frontier");
  const [monthlyQueriesM, setMonthlyQueriesM] = useState(5);
  const [inputTokens, setInputTokens] = useState(3200);
  const [outputTokens, setOutputTokens] = useState(400);
  const [concurrency, setConcurrency] = useState(64);
  const [routingPct, setRoutingPct] = useState(0); // % offloaded to small model
  const [promptCache, setPromptCache] = useState(false);

  const calc = useMemo(() => {
    const primary = MODELS[model];
    const small = MODELS.small;
    const offloaded = routingPct / 100;
    const primaryShare = 1 - offloaded;

    const effInCostFactor = promptCache ? 0.45 : 1.0; // cached system/RAG prefix
    const primaryCostPerQ =
      (inputTokens / 1e6) * primary.inPerM * effInCostFactor + (outputTokens / 1e6) * primary.outPerM;
    const smallCostPerQ =
      (inputTokens / 1e6) * small.inPerM * effInCostFactor + (outputTokens / 1e6) * small.outPerM;

    const blendedCostPerQ = primaryShare * primaryCostPerQ + offloaded * smallCostPerQ;
    const monthlyCost = blendedCostPerQ * monthlyQueriesM * 1e6;

    const prefillMs = (inputTokens / 1000) * 65 * (promptCache ? 0.55 : 1);
    const ttftMs = Math.round(primaryShare * (primary.ttftBase + prefillMs) + offloaded * (small.ttftBase + prefillMs * 0.45));
    const decodeMs = Math.round(outputTokens * (primaryShare * primary.tpotMs + offloaded * small.tpotMs));
    const totalSec = (ttftMs + decodeMs) / 1000;

    // KV-cache VRAM in GB (approx linear in concurrency * context length)
    const kvCacheGB = ((inputTokens + outputTokens) / 1000) * primary.kvPer1kGB * concurrency;

    return { monthlyCost, blendedCostPerQ, ttftMs, decodeMs, totalSec, kvCacheGB };
  }, [model, monthlyQueriesM, inputTokens, outputTokens, concurrency, routingPct, promptCache]);

  const checks = useMemo(
    () => [
      {
        label: "Monthly Bill ≤ $25,000",
        pass: calc.monthlyCost <= 25000,
        detail: `Current: $${Math.round(calc.monthlyCost).toLocaleString()}/mo`,
      },
      {
        label: "TTFT ≤ 400ms",
        pass: calc.ttftMs <= 400,
        detail: `Current TTFT: ${calc.ttftMs} ms`,
      },
      {
        label: "KV-Cache ≤ 80 GB (1× H100)",
        pass: calc.kvCacheGB <= 80,
        detail: `Active KV-cache: ${calc.kvCacheGB.toFixed(1)} GB`,
      },
    ],
    [calc]
  );

  const allPass = checks.every((c) => c.pass);
  useEffect(() => {
    markSolved(allPass);
  }, [allPass, markSolved]);

  return (
    <div className="space-y-4">
      <SloChecklist title="Challenge: Serve 5M queries/mo under $25k, TTFT ≤400ms, and KV-cache fitting inside 1× 80GB H100" checks={checks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h3 className="text-sm font-semibold border-b border-[var(--border)] pb-2">Serving Parameters</h3>

          <div className="space-y-1.5">
            <div className="text-xs text-[var(--muted)]">Primary Model</div>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(Object.keys(MODELS) as ModelKey[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setModel(k)}
                  className={`rounded-md border px-2 py-2 font-medium cursor-pointer ${
                    model === k
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)]"
                  }`}
                >
                  {k === "small" ? "8B" : k === "medium" ? "70B" : "Frontier"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-[var(--muted)]">Monthly Queries</span><span className="font-mono">{monthlyQueriesM}M</span></div>
            <input type="range" min={1} max={15} value={monthlyQueriesM} onChange={(e) => setMonthlyQueriesM(Number(e.target.value))} className="w-full accent-indigo-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-[var(--muted)]">Input Prompt + RAG Tokens</span><span className="font-mono">{inputTokens}</span></div>
            <input type="range" min={500} max={8000} step={250} value={inputTokens} onChange={(e) => setInputTokens(Number(e.target.value))} className="w-full accent-sky-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-[var(--muted)]">Output Tokens</span><span className="font-mono">{outputTokens}</span></div>
            <input type="range" min={100} max={1200} step={50} value={outputTokens} onChange={(e) => setOutputTokens(Number(e.target.value))} className="w-full accent-fuchsia-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-[var(--muted)]">Active Concurrency (batch)</span><span className="font-mono">{concurrency} reqs</span></div>
            <input type="range" min={8} max={128} step={8} value={concurrency} onChange={(e) => setConcurrency(Number(e.target.value))} className="w-full accent-amber-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-[var(--muted)]">Route Easy Intents → 8B Model</span><span className="font-mono">{routingPct}%</span></div>
            <input type="range" min={0} max={85} step={5} value={routingPct} onChange={(e) => setRoutingPct(Number(e.target.value))} className="w-full accent-emerald-500" />
          </div>

          <label className="flex items-center justify-between text-xs cursor-pointer pt-1">
            <span>Prefix / Prompt Caching <span className="text-[var(--muted)]">(55% input savings)</span></span>
            <input type="checkbox" checked={promptCache} onChange={(e) => setPromptCache(e.target.checked)} className="h-4 w-4 accent-indigo-500" />
          </label>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="text-xs text-[var(--muted)]">Estimated Monthly Spend</div>
              <div className={`mt-1 text-3xl font-bold tabular-nums ${calc.monthlyCost <= 25000 ? "text-emerald-400" : "text-rose-400"}`}>
                ${Math.round(calc.monthlyCost).toLocaleString()}
              </div>
              <div className="text-xs text-[var(--muted)] mt-1">${(calc.blendedCostPerQ * 1000).toFixed(2)} / 1,000 queries</div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="text-xs text-[var(--muted)]">Time to First Token (TTFT)</div>
              <div className={`mt-1 text-3xl font-bold tabular-nums ${calc.ttftMs <= 400 ? "text-emerald-400" : "text-rose-400"}`}>
                {calc.ttftMs} ms
              </div>
              <div className="text-xs text-[var(--muted)] mt-1">Total stream: {calc.totalSec.toFixed(1)}s</div>
            </div>
          </div>

          {/* KV Cache VRAM gauge */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">KV-Cache GPU HBM Footprint ({concurrency} concurrent × {inputTokens + outputTokens} ctx)</span>
              <span className={`font-mono font-bold ${calc.kvCacheGB <= 80 ? "text-emerald-400" : "text-rose-400"}`}>
                {calc.kvCacheGB.toFixed(1)} / 80 GB
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--background)]">
              <div
                className={`h-full transition-all ${calc.kvCacheGB <= 80 ? "bg-emerald-500" : "bg-rose-500"}`}
                style={{ width: `${Math.min(100, (calc.kvCacheGB / 120) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-[var(--muted)]">
              Note: Model weights share memory across users, while KV-cache scales <strong>linearly</strong> with concurrency × context length. Over 80 GB requires tensor-parallel multi-GPU sharding (or shorter context / quantization).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
