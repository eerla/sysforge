import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/load-balancing", "Load balancing",
  "Try round robin, weighted routing and least connections with uneven server capacity.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
