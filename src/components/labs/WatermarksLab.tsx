"use client";

import { useEffect, useMemo, useState } from "react";
import { SloChecklist } from "@/components/SloChecklist";

interface StreamEvent {
  id: string;
  eventTime: number; // seconds
  processingTime: number; // seconds
  amount: number;
}

const STREAM: StreamEvent[] = [
  { id: "E1", eventTime: 2, processingTime: 3, amount: 10 },
  { id: "E2", eventTime: 5, processingTime: 6, amount: 15 },
  { id: "E3", eventTime: 8, processingTime: 9, amount: 20 },
  { id: "E4", eventTime: 7, processingTime: 13, amount: 30 }, // late by 6s
  { id: "E5", eventTime: 12, processingTime: 13, amount: 25 },
  { id: "E6", eventTime: 14, processingTime: 15, amount: 10 },
  { id: "E7", eventTime: 6, processingTime: 18, amount: 40 }, // very late (offline mobile)
  { id: "E8", eventTime: 18, processingTime: 19, amount: 50 },
  { id: "E9", eventTime: 22, processingTime: 23, amount: 20 },
  { id: "E10", eventTime: 17, processingTime: 26, amount: 35 }, // late by 9s
];

const TRUE_W0_10 = 10 + 15 + 20 + 30 + 40; // 115
const TRUE_W10_20 = 25 + 10 + 50 + 35; // 120

export function WatermarksLab({ markSolved }: { markSolved: (v: boolean) => void }) {
  const [watermarkLag, setWatermarkLag] = useState(2);
  const [allowedLateness, setAllowedLateness] = useState(0);
  const [clockMode, setClockMode] = useState<"event" | "processing">("event");

  const result = useMemo(() => {
    const windowSize = 10;
    const windows = [
      { id: "W[0–10s)", start: 0, end: 10, onTime: 0, lateAccepted: 0, dropped: 0, expected: TRUE_W0_10 },
      { id: "W[10–20s)", start: 10, end: 20, onTime: 0, lateAccepted: 0, dropped: 0, expected: TRUE_W10_20 },
      { id: "W[20–30s)", start: 20, end: 30, onTime: 0, lateAccepted: 0, dropped: 0, expected: 20 },
    ];

    let maxEventSeen = 0;
    const classified = STREAM.map((ev) => {
      if (clockMode === "processing") {
        const w = windows.find((win) => ev.processingTime >= win.start && ev.processingTime < win.end)!;
        w.onTime += ev.amount;
        return { ...ev, status: "proc" as const, delay: ev.processingTime - ev.eventTime, assignedWindow: w.id };
      }

      const currentWatermark = maxEventSeen - watermarkLag;
      maxEventSeen = Math.max(maxEventSeen, ev.eventTime);
      const w = windows.find((win) => ev.eventTime >= win.start && ev.eventTime < win.end)!;

      let status: "on-time" | "late-accepted" | "dropped";
      if (ev.eventTime >= currentWatermark) {
        status = "on-time";
        w.onTime += ev.amount;
      } else if (ev.eventTime >= currentWatermark - allowedLateness) {
        status = "late-accepted";
        w.lateAccepted += ev.amount;
      } else {
        status = "dropped";
        w.dropped += ev.amount;
      }

      return { ...ev, status, delay: ev.processingTime - ev.eventTime, assignedWindow: w.id };
    });

    const totalExpected = STREAM.reduce((s, e) => s + e.amount, 0);
    const totalDropped = windows.reduce((s, w) => s + w.dropped, 0);
    const capturedPct = Math.round(((totalExpected - totalDropped) / totalExpected) * 100);
    const w0Captured = windows[0].onTime + windows[0].lateAccepted;
    const accurate = clockMode === "event" && w0Captured === TRUE_W0_10 && windows[1].onTime + windows[1].lateAccepted === TRUE_W10_20;
    const stateCostSec = watermarkLag + allowedLateness;

    return { windows, classified, totalDropped, capturedPct, accurate, stateCostSec };
  }, [watermarkLag, allowedLateness, clockMode]);

  const checks = useMemo(
    () => [
      {
        label: "Use Event Time",
        pass: clockMode === "event",
        detail: `Current clock: ${clockMode === "event" ? "Event Time" : "Processing Time"}`,
      },
      {
        label: "100% Revenue Accuracy",
        pass: result.accurate,
        detail: `Captured: ${result.capturedPct}% ($${result.totalDropped} dropped)`,
      },
      {
        label: "Memory Budget ≤ 14s State",
        pass: result.stateCostSec <= 14,
        detail: `Lag + Lateness = ${result.stateCostSec}s buffered`,
      },
    ],
    [clockMode, result]
  );

  const allPass = checks.every((c) => c.pass);
  useEffect(() => {
    markSolved(allPass);
  }, [allPass, markSolved]);

  return (
    <div className="space-y-4">
      <SloChecklist title="Challenge: Capture 100% of out-of-order revenue without exceeding 14s buffered state" checks={checks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h3 className="text-sm font-semibold border-b border-[var(--border)] pb-2">Streaming Semantics</h3>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {(["event", "processing"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setClockMode(m)}
                className={`rounded-md border px-2 py-2 font-medium capitalize cursor-pointer ${
                  clockMode === m
                    ? "border-indigo-500 bg-indigo-500 text-white"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)]"
                }`}
              >
                {m} Time
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted)]">Watermark Lag (bounded out-of-order)</span>
              <span className="font-mono">{watermarkLag}s</span>
            </div>
            <input type="range" min={0} max={12} value={watermarkLag} onChange={(e) => setWatermarkLag(Number(e.target.value))} className="w-full accent-indigo-500" />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted)]">Allowed Lateness (updates / retractions)</span>
              <span className="font-mono">{allowedLateness}s</span>
            </div>
            <input type="range" min={0} max={10} value={allowedLateness} onChange={(e) => setAllowedLateness(Number(e.target.value))} className="w-full accent-emerald-500" />
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Revenue Captured</span>
              <span className={`font-mono font-bold ${result.capturedPct === 100 ? "text-emerald-400" : "text-rose-400"}`}>{result.capturedPct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Dropped Amount</span>
              <span className="font-mono">${result.totalDropped}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">State Retention</span>
              <span className={`font-mono ${result.stateCostSec <= 14 ? "text-emerald-400" : "text-amber-400"}`}>{result.stateCostSec}s</span>
            </div>
          </div>
        </div>

        {/* Window Aggregations + Timeline */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {result.windows.map((w) => {
              const total = w.onTime + w.lateAccepted;
              const match = total === w.expected;
              return (
                <div
                  key={w.id}
                  className={`rounded-xl border bg-[var(--surface)] p-4 space-y-1 ${
                    match ? "border-emerald-500/50" : "border-rose-500/50"
                  }`}
                >
                  <div className="font-mono text-xs text-[var(--muted)]">{w.id}</div>
                  <div className="text-2xl font-bold tabular-nums">${total}</div>
                  <div className="text-[11px] text-[var(--muted)]">
                    Expected ${w.expected} · {w.lateAccepted > 0 ? `+$${w.lateAccepted} late update` : w.dropped > 0 ? `-$${w.dropped} dropped` : match ? "exact" : "shifted"}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 overflow-x-auto">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Event Stream Trace (Arriving in Processing Order)
            </h3>
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                <tr>
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Event Time</th>
                  <th className="py-2 pr-3">Arrival Time</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Window</th>
                  <th className="py-2">Outcome</th>
                </tr>
              </thead>
              <tbody>
                {result.classified.map((ev) => (
                  <tr key={ev.id} className="border-b border-[var(--border)]/50 last:border-b-0">
                    <td className="py-2 pr-3 font-mono font-semibold">{ev.id}</td>
                    <td className="py-2 pr-3 font-mono">t={ev.eventTime}s</td>
                    <td className="py-2 pr-3 font-mono text-[var(--muted)]">p={ev.processingTime}s (+{ev.delay}s)</td>
                    <td className="py-2 pr-3 font-mono">${ev.amount}</td>
                    <td className="py-2 pr-3 font-mono text-[var(--muted)]">{ev.assignedWindow}</td>
                    <td className="py-2">
                      {ev.status === "on-time" && <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-400">On-Time</span>}
                      {ev.status === "late-accepted" && <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-400">Late Update</span>}
                      {ev.status === "dropped" && <span className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-400">Dropped (DLQ)</span>}
                      {ev.status === "proc" && <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-400">Proc-Time Bucket</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
