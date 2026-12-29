import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/sharding", "Database sharding",
  "Split links across databases and see how popular keys can overload one shard.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
