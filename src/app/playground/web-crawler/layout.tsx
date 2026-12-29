import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/playground/web-crawler", "Web Crawler lab",
  "Schedule pages, avoid duplicate fetches and retry failures without overwhelming a host.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
