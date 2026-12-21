"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, Sparkles, BookOpen, FlaskConical, HelpCircle } from "lucide-react";
import type { LabMetadata } from "@/types/lab";
import { getLabProgress, saveLabProgress } from "@/lib/progress";

interface LabShellProps {
  meta: LabMetadata;
  children: (ctx: { markSolved: (solved: boolean) => void }) => ReactNode;
  defaultTab?: "primer" | "lab" | "quiz";
}

const TONE_CLASSES: Record<string, string> = {
  primary: "text-indigo-400",
  info: "text-sky-400",
  warn: "text-amber-400",
  danger: "text-rose-400",
  success: "text-emerald-400",
};

export function LabShell({ meta, children, defaultTab = "lab" }: LabShellProps) {
  const [tab, setTab] = useState<"primer" | "lab" | "quiz">(defaultTab);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    const existing = getLabProgress(meta.slug);
    if (existing) {
      setSolved(existing.challengeSolved);
    }
  }, [meta.slug]);

  const markSolved = (val: boolean) => {
    setSolved(val);
    if (val) {
      saveLabProgress(meta.slug, { challengeSolved: true });
    }
  };

  const handleAnswer = (qIdx: number, optIdx: number) => {
    const next = { ...answers, [qIdx]: optIdx };
    setAnswers(next);
    const score = meta.quiz.filter((q, i) => next[i] === q.answerIndex).length;
    saveLabProgress(meta.slug, { quizScore: score, quizTotal: meta.quiz.length });
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = meta.quiz.filter((q, i) => answers[i] === q.answerIndex).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to 14-Track Roadmap
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-medium text-[var(--foreground)]">
              {meta.trackLabel}
            </span>
            <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[var(--muted)]">
              {meta.engineLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--muted)]">
              <Clock className="h-3 w-3" /> {meta.estimatedMinutes} min
            </span>
            {meta.free ? (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-400">
                <Sparkles className="h-3 w-3" /> Free Lab
              </span>
            ) : (
              <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-medium text-indigo-300">
                Pro Preview
              </span>
            )}
            {solved && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> Solved
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{meta.title}</h1>
          <p className="max-w-3xl text-sm text-[var(--muted)]">{meta.subtitle}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[var(--border)] overflow-x-auto whitespace-nowrap">
        {[
          { id: "primer", label: "1. Visual Primer", icon: BookOpen },
          { id: "lab", label: "2. Interactive Lab", icon: FlaskConical },
          { id: "quiz", label: `3. Trade-off Quiz (${correctCount}/${meta.quiz.length})`, icon: HelpCircle },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as "primer" | "lab" | "quiz")}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                active
                  ? "border-indigo-500 text-[var(--foreground)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "primer" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {meta.primerCards.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2"
              >
                <div
                  className={`text-xs font-semibold uppercase tracking-wide ${
                    TONE_CLASSES[card.tone ?? "primary"]
                  }`}
                >
                  {card.label}
                </div>
                <h3 className="text-base font-semibold">{card.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">{card.body}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[var(--muted)]">
              <strong className="text-[var(--foreground)]">When NOT to use:</strong> {meta.whenNotToUse}
            </p>
            <button
              onClick={() => setTab("lab")}
              className="shrink-0 rounded-md bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400 cursor-pointer"
            >
              Launch Interactive Lab →
            </button>
          </div>
        </div>
      )}

      {tab === "lab" && <div>{children({ markSolved })}</div>}

      {tab === "quiz" && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-base font-semibold">Staff-Level Trade-off Quiz</h2>
              <p className="text-xs text-[var(--muted)]">
                Focus on architectural reasoning and production failure modes.
              </p>
            </div>
            <span className="rounded bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs">
              {answeredCount}/{meta.quiz.length} answered · {correctCount} correct
            </span>
          </div>

          <div className="space-y-6">
            {meta.quiz.map((q, qi) => {
              const chosen = answers[qi];
              const isAnswered = chosen !== undefined;
              return (
                <div key={q.question} className="space-y-2.5 border-b border-[var(--border)] pb-5 last:border-b-0 last:pb-0">
                  <p className="text-sm font-medium">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, oi) => {
                      let border = "border-[var(--border)] hover:border-indigo-400/50";
                      if (isAnswered) {
                        if (oi === q.answerIndex) border = "border-emerald-500 bg-emerald-500/10 font-medium";
                        else if (oi === chosen) border = "border-rose-500 bg-rose-500/10";
                      }
                      return (
                        <button
                          key={opt}
                          onClick={() => handleAnswer(qi, oi)}
                          className={`rounded-lg border px-3.5 py-2.5 text-left text-xs transition cursor-pointer bg-[var(--background)] ${border}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
                      <strong
                        className={
                          chosen === q.answerIndex ? "text-emerald-400" : "text-rose-400"
                        }
                      >
                        {chosen === q.answerIndex ? "Correct: " : "Not quite: "}
                      </strong>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
