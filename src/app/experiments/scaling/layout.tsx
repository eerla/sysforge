import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/scaling", "Vertical vs horizontal scaling",
  "Compare a bigger server with more servers under the same traffic and failures.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
