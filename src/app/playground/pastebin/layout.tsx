import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/playground/pastebin", "Pastebin lab",
  "Store small notes and large files, separate metadata from content and expire cached copies.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
