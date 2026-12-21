"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Minus } from "lucide-react";
import { SloChecklist } from "@/components/SloChecklist";

function hashToDeg(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) % 360;
}

const NODE_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6", "#f43f5e", "#84cc16"];
const SAMPLE_KEYS = Array.from({ length: 60 }, (_, i) => `user:${1000 + i}`);

function assignConsistent(keyDeg: number, vnodes: { deg: number; node: number }[]): number {
  for (const vn of vnodes) {
    if (vn.deg >= keyDeg) return vn.node;
  }
  return vnodes[0].node;
}

export function ConsistentHashingLab({ markSolved }: { markSolved: (v: boolean) => void }) {
  const [nodeCount, setNodeCount] = useState(4);
  const [vnodesPerNode, setVnodesPerNode] = useState(1);

  const sim = useMemo(() => {
    const buildRing = (count: number) => {
      const list: { deg: number; node: number }[] = [];
      for (let n = 0; n < count; n++) {
        for (let v = 0; v < vnodesPerNode; v++) {
          list.push({ deg: hashToDeg(`shard-${n}-vn-${v}`), node: n });
        }
      }
      list.sort((a, b) => a.deg - b.deg);
      return list;
    };

    const ring = buildRing(nodeCount);
    const prevRing = buildRing(Math.max(1, nodeCount - 1));

    const counts = Array(nodeCount).fill(0) as number[];
    let consistentMoved = 0;
    let moduloMoved = 0;

    const keys = SAMPLE_KEYS.map((k) => {
      const deg = hashToDeg(k);
      const owner = assignConsistent(deg, ring);
      const prevOwner = assignConsistent(deg, prevRing);
      if (nodeCount > 1 && owner !== prevOwner) consistentMoved++;
      if (nodeCount > 1 && deg % nodeCount !== deg % (nodeCount - 1)) moduloMoved++;
      counts[owner]++;
      return { k, deg, owner };
    });

    const avg = SAMPLE_KEYS.length / nodeCount;
    const maxLoad = Math.max(...counts);
    const skewRatio = maxLoad / Math.max(1, avg);
    const consistentMovedPct = Math.round((consistentMoved / SAMPLE_KEYS.length) * 100);
    const moduloMovedPct = Math.round((moduloMoved / SAMPLE_KEYS.length) * 100);

    return { ring, keys, counts, maxLoad, avg, skewRatio, consistentMovedPct, moduloMovedPct };
  }, [nodeCount, vnodesPerNode]);

  const checks = useMemo(
    () => [
      {
        label: "Scale to ≥ 5 Shards",
        pass: nodeCount >= 5,
        detail: `Current: ${nodeCount} shards`,
      },
      {
        label: "Load Skew ≤ 1.35× Avg",
        pass: sim.skewRatio <= 1.35,
        detail: `Max shard has ${sim.skewRatio.toFixed(2)}× average load`,
      },
      {
        label: "Key Remap ≤ 30%",
        pass: sim.consistentMovedPct <= 30,
        detail: `Consistent: ${sim.consistentMovedPct}% vs Modulo: ${sim.moduloMovedPct}%`,
      },
    ],
    [nodeCount, sim]
  );

  const allPass = checks.every((c) => c.pass);
  useEffect(() => {
    markSolved(allPass);
  }, [allPass, markSolved]);

  const cx = 170;
  const cy = 170;
  const r = 132;
  const pos = (deg: number, radius = r) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  return (
    <div className="space-y-4">
      <SloChecklist title="Challenge: Scale to ≥5 shards with balanced load (skew ≤1.35×) and minimal remapping" checks={checks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Ring Visualizer */}
        <div className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col items-center justify-center space-y-3">
          <div className="w-full flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Consistent Hash Ring (0°–360°)</span>
            <span>60 keys · {sim.ring.length} ring tokens</span>
          </div>
          <svg viewBox="0 0 340 340" className="w-full max-w-[340px]">
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth="3" />
            {/* Keys */}
            {sim.keys.map((k) => {
              const p = pos(k.deg, r - 18);
              return <circle key={k.k} cx={p.x} cy={p.y} r="3.2" fill={NODE_COLORS[k.owner % NODE_COLORS.length]} opacity="0.85" />;
            })}
            {/* Virtual nodes */}
            {sim.ring.map((vn, idx) => {
              const p = pos(vn.deg, r);
              return (
                <circle
                  key={`${vn.node}-${idx}`}
                  cx={p.x}
                  cy={p.y}
                  r={vnodesPerNode > 15 ? 4 : 6.5}
                  fill={NODE_COLORS[vn.node % NODE_COLORS.length]}
                  stroke="#0b0d14"
                  strokeWidth="1.5"
                />
              );
            })}
            <text x={cx} y={cy - 6} textAnchor="middle" fill="var(--foreground)" fontSize="18" fontWeight="700">
              {nodeCount} Shards
            </text>
            <text x={cx} y={cy + 14} textAnchor="middle" fill="var(--muted)" fontSize="12">
              {vnodesPerNode} vnodes / shard
            </text>
          </svg>
        </div>

        {/* Controls + Comparison */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h3 className="text-sm font-semibold border-b border-[var(--border)] pb-2">Cluster Controls</h3>

            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--muted)]">Physical Shards (N)</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setNodeCount((n) => Math.max(2, n - 1))}
                  className="rounded border border-[var(--border)] bg-[var(--background)] p-1.5 hover:bg-[var(--surface-2)] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-bold">{nodeCount}</span>
                <button
                  onClick={() => setNodeCount((n) => Math.min(8, n + 1))}
                  className="rounded border border-[var(--border)] bg-[var(--background)] p-1.5 hover:bg-[var(--surface-2)] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--muted)]">Virtual Nodes per Shard (vnodes)</span>
                <span className="font-mono font-semibold">{vnodesPerNode}</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                value={vnodesPerNode}
                onChange={(e) => setVnodesPerNode(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            {/* Remap Comparison */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-lg border border-emerald-500/40 bg-[var(--background)] p-3">
                <div className="text-[11px] text-[var(--muted)]">Consistent Hashing Moved</div>
                <div className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">{sim.consistentMovedPct}%</div>
                <div className="text-[11px] text-[var(--muted)]">on adding shard #{nodeCount}</div>
              </div>
              <div className="rounded-lg border border-rose-500/40 bg-[var(--background)] p-3">
                <div className="text-[11px] text-[var(--muted)]">Naive Modulo (h % N) Moved</div>
                <div className="mt-1 text-2xl font-bold text-rose-400 tabular-nums">{sim.moduloMovedPct}%</div>
                <div className="text-[11px] text-[var(--muted)]">cache storm risk!</div>
              </div>
            </div>
          </div>

          {/* Per-shard load bars */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold">Key Distribution per Shard</span>
              <span className="font-mono text-[var(--muted)]">Ideal avg: {sim.avg.toFixed(1)} keys · Skew: {sim.skewRatio.toFixed(2)}×</span>
            </div>
            {sim.counts.map((c, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                <span className="w-16 font-mono text-[var(--muted)]">shard-{idx}</span>
                <div className="h-3.5 flex-1 overflow-hidden rounded bg-[var(--background)] border border-[var(--border)]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.min(100, (c / SAMPLE_KEYS.length) * 220)}%`,
                      background: NODE_COLORS[idx % NODE_COLORS.length],
                    }}
                  />
                </div>
                <span className="w-10 text-right font-mono tabular-nums">{c}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
