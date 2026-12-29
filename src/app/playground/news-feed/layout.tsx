import {pageInfo} from "@/app/seo";

export const metadata = pageInfo("/playground/news-feed", "News Feed playground",
  "Explore the News Feed workspace outside the beginner learning path.", false);

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
