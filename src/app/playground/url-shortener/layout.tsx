import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/playground/url-shortener", "URL Shortener lab",
  "Create a short link, follow a redirect and keep a viral link working with caching, load balancing and database scaling.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
