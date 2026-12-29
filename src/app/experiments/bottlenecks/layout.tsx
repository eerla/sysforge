import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/experiments/bottlenecks", "Bottlenecks and capacity",
  "Overload a service and test which upgrade actually clears the queue.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
