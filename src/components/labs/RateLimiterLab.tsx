"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SloChecklist } from "@/components/SloChecklist";

type Algo = "fixed" | "token" | "sliding";

// 20-second burst traffic trace (boundary reset at t=10s)
const TRAFFIC = [
  1, 0, 1, 0, 0, 1, 0, 2, 5, 6, // t=0..9 (big burst just before minute/window boundary)
  6, 4, 1, 0, 1, 1, 0, 1, 2, 1, // t=10..19 (burst right after boundary!)
];

export function RateLimiterLab({ markSolved }: { markSolved: (v: boolean) => void }) {
  const [algo, setAlgo] = useState<Algo>("fixed");
  const [limit, setLimit] = useState(10);
  const [burstCap, setBurstCap] = useState(10);
  const [atomicRedis, setAtomicRedis] = useState(false);

  const sim = useMemo(() => {
    const timeline = [];
    let totalAllowed = 0;
    let totalBlocked = 0;
    let maxIn4s = 0;
    let fixedCount = 0;
    let tokens = burstCap;
    const refillRate = limit / 10; // tokens per sec across 10s window
    const recentLog: number[] = [];

    for (let t = 0; t < TRAFFIC.length; t++) {
      if (t === 10) fixedCount = 0;
      const incoming = TRAFFIC[t];
      let allowed = 0;
      let blocked = 0;

      if (algo === "fixed") {
        const room = Math.max(0, limit - fixedCount);
        allowed = Math.min(incoming, room);
        fixedCount += allowed;
        blocked = incoming - allowed;
      } else if (algo === "token") {
        tokens = Math.min(burstCap, tokens + refillRate);
        allowed = Math.min(incoming, Math.floor(tokens));
        tokens -= allowed;
        blocked = incoming - allowed;
      } else {
        while (recentLog.length > 0 && recentLog[0] <= t - 10) {
          recentLog.shift();
        }
        const room = Math.max(0, limit - recentLog.length);
        allowed = Math.min(incoming, room);
        for (let i = 0; i < allowed; i++) recentLog.push(t);
        blocked = incoming - allowed;
      }

      // Race condition leak if non-atomic across 2 gateways
      if (!atomicRedis && incoming >= 4 && allowed < incoming) {
        allowed += 1;
        blocked = Math.max(0, incoming - allowed);
      }

      totalAllowed += allowed;
      totalBlocked += blocked;
      timeline.push({ t, incoming, allowed, blocked });
    }

    for (let i = 0; i <= timeline.length - 4; i++) {
      const sum = timeline.slice(i, i + 4).reduce((s, x) => s + x.allowed, 0);
      maxIn4s = Math.max(maxIn4s, sum);
    }

    const rttMs = atomicRedis ? 1.8 : 2.9;
    return { timeline, totalAllowed, totalBlocked, maxIn4s, rttMs };
  }, [algo, limit, burstCap, atomicRedis]);

  const checks = useMemo(
    () => [
      {
        label: "Stop Boundary Spike (≤10 in 4s)",
        pass: sim.maxIn4s <= 10,
        detail: `Peak 4s admitted: ${sim.maxIn4s} reqs`,
      },
      {
        label: "No Race Condition Leaks",
        pass: atomicRedis,
        detail: atomicRedis ? "Atomic Redis Lua enabled" : "Read-then-write race active!",
      },
      {
        label: "Avoid Fixed Window Cliff",
        pass: algo !== "fixed",
        detail: `Algorithm: ${algo}`,
      },
    ],
    [sim.maxIn4s, atomicRedis, algo]
  );

  const allPass = checks.every((c) => c.pass);
  useEffect(() => {
    markSolved(allPass);
  }, [allPass, markSolved]);

  return (
    <div className="space-y-4">
      <Link className="inline-block text-sm font-semibold text-emerald-300 hover:underline" href="/playground/rate-limiter">Build your own rate limiter in the playground →</Link>
      <SloChecklist title="Challenge: Eliminate the 2× boundary burst and distributed race condition (limit = 10 req / 10s)" checks={checks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h3 className="text-sm font-semibold border-b border-[var(--border)] pb-2">Limiter Controls</h3>

          <div className="space-y-1.5">
            <div className="text-xs text-[var(--muted)]">Algorithm</div>
            <div className="grid grid-cols-1 gap-1.5 text-xs">
              {(
                [
                  { id: "fixed", name: "Fixed Window Counter (boundary bug!)" },
                  { id: "token", name: "Token Bucket (smooth + burst cap)" },
                  { id: "sliding", name: "Sliding Window Log (strict)" },
                ] as { id: Algo; name: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setAlgo(item.id)}
                  className={`rounded-md border px-3 py-2 text-left font-medium cursor-pointer ${
                    algo === item.id
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted)]">Window Limit (req / 10s)</span>
              <span className="font-mono">{limit}</span>
            </div>
            <input type="range" min={6} max={16} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-full accent-indigo-500" />
          </div>

          {algo === "token" && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--muted)]">Bucket Burst Capacity</span>
                <span className="font-mono">{burstCap}</span>
              </div>
              <input type="range" min={4} max={14} value={burstCap} onChange={(e) => setBurstCap(Number(e.target.value))} className="w-full accent-emerald-500" />
            </div>
          )}

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer pt-1">
            <span>Atomic Redis Lua Script <span className="text-[var(--muted)]">(1 RTT)</span></span>
            <input type="checkbox" checked={atomicRedis} onChange={(e) => setAtomicRedis(e.target.checked)} className="h-4 w-4 accent-indigo-500" />
          </label>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs space-y-1">
            <div className="flex justify-between"><span className="text-[var(--muted)]">Admitted</span><span className="font-mono text-emerald-400 font-bold">{sim.totalAllowed}</span></div>
            <div className="flex justify-between"><span className="text-[var(--muted)]">Blocked (HTTP 429)</span><span className="font-mono text-rose-400 font-bold">{sim.totalBlocked}</span></div>
            <div className="flex justify-between"><span className="text-[var(--muted)]">Peak 4s Burst</span><span className={`font-mono font-bold ${sim.maxIn4s > 10 ? "text-rose-400" : "text-emerald-400"}`}>{sim.maxIn4s}</span></div>
            <div className="flex justify-between"><span className="text-[var(--muted)]">Limiter Overhead</span><span className="font-mono">{sim.rttMs} ms</span></div>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Traffic Burst Simulation (t = 0s → 19s)</h3>
              <p className="text-xs text-[var(--muted)]">Hard window boundary sits at t=10s where malicious traffic clusters (t=8..11s).</p>
            </div>
            <div className="flex gap-3 text-[11px] text-[var(--muted)]">
              <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-emerald-500" />Allowed</span>
              <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-rose-500" />429 Blocked</span>
            </div>
          </div>

          <div className="flex h-60 items-end gap-1.5 border-b border-[var(--border)] pb-2 pt-6">
            {sim.timeline.map((bar) => (
              <div key={bar.t} className={`flex h-full flex-1 flex-col justify-end items-center gap-0.5 ${bar.t === 10 ? "border-l border-dashed border-amber-400 pl-1" : ""}`}>
                {bar.blocked > 0 && (
                  <div
                    className="w-full rounded-t-sm bg-rose-500/85 transition-all"
                    style={{ height: `${bar.blocked * 13}%` }}
                    title={`t=${bar.t}s: ${bar.blocked} blocked`}
                  />
                )}
                {bar.allowed > 0 && (
                  <div
                    className="w-full rounded-t-sm bg-emerald-500 transition-all"
                    style={{ height: `${bar.allowed * 13}%` }}
                    title={`t=${bar.t}s: ${bar.allowed} allowed`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between font-mono text-[11px] text-[var(--muted)]">
            <span>t=0s</span>
            <span className="text-amber-400">← Boundary Reset (t=10s) →</span>
            <span>t=19s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
