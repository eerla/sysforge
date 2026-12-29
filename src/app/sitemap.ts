import {CASE_STUDIES, casePractice} from "@/content/catalog";
import type {MetadataRoute} from "next";
import {origin} from "./seo";

const routes = [
  "/",
  "/practice",
  "/methodology",
  "/roadmap",
  "/playground/url-shortener",
  "/playground/notifications",
  "/playground/pastebin",
  "/playground/rate-limiter",
  "/playground/web-crawler",
  "/experiments/networking",
  "/experiments/throughput",
  "/experiments/bottlenecks",
  "/experiments/scaling",
  "/experiments/load-balancing",
  "/experiments/caching",
  "/experiments/backpressure",
  "/experiments/indexing",
  "/experiments/replication",
  "/experiments/sharding"
];

export default function sitemap(): MetadataRoute.Sitemap {
  const briefs = CASE_STUDIES.filter(item => routes.includes(casePractice(item.slug) ?? "")).map(item => "/problems/" + item.slug);
  return [...routes, ...briefs].map(path => ({url: new URL(path, origin).href}));
}
