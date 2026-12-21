"use client";

import { LabShell } from "@/components/LabShell";
import { LAB_METADATA } from "@/content/labs";
import { RagHybridLab } from "@/components/labs/RagHybridLab";
import { ConsistentHashingLab } from "@/components/labs/ConsistentHashingLab";
import { WatermarksLab } from "@/components/labs/WatermarksLab";
import { RateLimiterLab } from "@/components/labs/RateLimiterLab";
import { UrlShortenerLab } from "@/components/labs/UrlShortenerLab";
import { LlmLatencyCostLab } from "@/components/labs/LlmLatencyCostLab";

export function LabDispatcher({ slug }: { slug: string }) {
  const meta = LAB_METADATA[slug];
  if (!meta) return null;
  if (slug === "url-shortener") return <UrlShortenerLab />;

  return (
    <LabShell meta={meta}>
      {({ markSolved }) => {
        switch (slug) {
          case "rag-hybrid-search":
            return <RagHybridLab markSolved={markSolved} />;
          case "consistent-hashing":
            return <ConsistentHashingLab markSolved={markSolved} />;
          case "watermarks-windowing":
            return <WatermarksLab markSolved={markSolved} />;
          case "rate-limiter":
            return <RateLimiterLab markSolved={markSolved} />;

          case "llm-latency-cost":
            return <LlmLatencyCostLab markSolved={markSolved} />;
          default:
            return null;
        }
      }}
    </LabShell>
  );
}

