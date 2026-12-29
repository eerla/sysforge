import {pageInfo} from "@/app/seo";

export const metadata = pageInfo("/playground/chat-application", "Chat Application playground",
  "Explore the Chat Application workspace outside the beginner learning path.", false);

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
