import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { getTrackById, TRACKS } from "@/content/catalog";

export function generateStaticParams() {
  return TRACKS.map((track) => ({ trackId: track.id }));
}

export default async function TrackPage({ params }: { params: Promise<{ trackId: string }> }) {
  const { trackId } = await params;
  const track = getTrackById(trackId);
  if (!track) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to 14-Track Roadmap
      </Link>

      <div className="space-y-2 border-b border-[var(--border)] pb-5">
        <div className="flex items-center gap-2 text-xs">
          <span className={`font-mono font-bold ${track.accent}`}>Track {String(track.number).padStart(2, "0")}</span>
          <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[var(--muted)]">{track.tag}</span>
          <span className="text-[var(--muted)]">{track.topics.length} topics</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{track.title}</h1>
        <p className="text-sm text-[var(--muted)]">{track.description}</p>
      </div>

      <div className="space-y-2">
        {track.topics.map((topic, idx) => {
          const isLive = topic.status === "live" && topic.labSlug;
          const card = (
            <div
              className={`flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between transition ${
                isLive
                  ? "border-emerald-500/40 bg-[var(--surface)] hover:border-emerald-400"
                  : "border-[var(--border)] bg-[var(--surface)]/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-[var(--muted)] w-6 shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium">{topic.title}</div>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--muted)] mt-0.5">
                    <span className="font-mono rounded bg-[var(--background)] px-1.5 py-0.5 border border-[var(--border)]">
                      {topic.engine}
                    </span>
                    <span>Roadmap: {topic.phase}</span>
                  </div>
                </div>
              </div>

              {isLive ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Open Lab <ArrowRight className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)] shrink-0">
                  <Clock className="h-3 w-3" /> Planned ({topic.phase})
                </span>
              )}
            </div>
          );

          return isLive ? (
            <Link key={topic.slug} href={`/labs/${topic.labSlug}`} className="block">
              {card}
            </Link>
          ) : (
            <div key={topic.slug}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
