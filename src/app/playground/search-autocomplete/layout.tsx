import {pageInfo} from "@/app/seo";

export const metadata = pageInfo("/playground/search-autocomplete", "Search Autocomplete playground",
  "Explore the Search Autocomplete workspace outside the beginner learning path.", false);

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
