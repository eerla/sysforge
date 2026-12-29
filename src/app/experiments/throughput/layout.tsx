import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/throughput", "Requests, latency and throughput",
  "Increase incoming traffic and see how waiting affects response time and completed requests per second.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
