import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/playground/rate-limiter", "Rate Limiter lab",
  "Compare request limits across time windows and share a single allowance across application servers.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
