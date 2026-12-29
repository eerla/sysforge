import {pageInfo} from "@/app/seo";

export const metadata = pageInfo("/playground/file-storage", "File Storage playground",
  "Explore the File Storage workspace outside the beginner learning path.", false);

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
