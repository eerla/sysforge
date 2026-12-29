import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/backpressure", "Rate limiting and backpressure",
  "Compare how different overload strategies affect waiting, rejected requests and throughput.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
