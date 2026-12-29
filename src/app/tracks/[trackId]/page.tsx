import {pageInfo} from "@/app/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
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
      <Link href="/roadmap" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to roadmap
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

      <section aria-labelledby="outline">
        <h2 id="outline" className="mb-3 text-lg font-semibold">Topic outline</h2>
        <ol className="list-decimal divide-y divide-[var(--border)] pl-8 text-sm marker:text-[var(--muted)]">
          {track.topics.map(topic => (
            <li key={topic.slug} className="py-3 pl-2">{topic.title}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export async function generateMetadata({params}: {params: Promise<{trackId: string}>}) {
  const {trackId} = await params;
  const entry = getTrackById(trackId);
  if (!entry) notFound();
  return pageInfo(`/tracks/${trackId}`, entry.title, entry.description, false);
}
