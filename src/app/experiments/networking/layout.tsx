import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/networking", "Networking and request lifecycle",
  "Follow a browser request through DNS, TCP, TLS and HTTP. Compare a first visit with a repeat visit.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
