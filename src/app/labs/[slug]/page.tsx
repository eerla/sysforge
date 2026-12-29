import {pageInfo} from "@/app/seo";
import { notFound } from "next/navigation";
import { ARCHIVED_LAB_SLUGS } from "@/content/catalog";
import { LAB_METADATA } from "@/content/labs";
import { LabDispatcher } from "@/components/labs/LabDispatcher";

export function generateStaticParams() {
  return ARCHIVED_LAB_SLUGS.map((slug) => ({ slug }));
}

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!ARCHIVED_LAB_SLUGS.some(id=>id===slug) || !LAB_METADATA[slug]) {
    notFound();
  }
  return <LabDispatcher slug={slug} />;
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const entry = LAB_METADATA[slug];
  if (!entry) notFound();
  return pageInfo(`/labs/${slug}`, entry.title, entry.subtitle, false);
}
