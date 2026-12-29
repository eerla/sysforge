import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/caching", "Caching",
  "Follow a cache hit and a miss, change expiry times and discover how stale data reaches visitors.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
