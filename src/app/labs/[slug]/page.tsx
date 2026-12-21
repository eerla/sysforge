import { notFound } from "next/navigation";
import { LIVE_LAB_SLUGS } from "@/content/catalog";
import { LAB_METADATA } from "@/content/labs";
import { LabDispatcher } from "@/components/labs/LabDispatcher";

export function generateStaticParams() {
  return LIVE_LAB_SLUGS.map((slug) => ({ slug }));
}

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!LAB_METADATA[slug]) {
    notFound();
  }
  return <LabDispatcher slug={slug} />;
}
