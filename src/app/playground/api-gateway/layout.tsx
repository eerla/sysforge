import {pageInfo} from "@/app/seo";

export const metadata = pageInfo("/playground/api-gateway", "API Gateway playground",
  "Explore the API Gateway workspace outside the beginner learning path.", false);

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
