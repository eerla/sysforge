import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/indexing", "Database indexing",
  "Watch a database find a link with and without an index and explore the price of faster reads.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
