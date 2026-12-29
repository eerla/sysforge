import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/replication", "Database replication",
  "Route reads to replicas and see how replication lag can return an old destination.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
