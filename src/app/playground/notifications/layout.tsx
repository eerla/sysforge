import {pageInfo} from "@/app/seo";
export const metadata = pageInfo("/playground/notifications", "Notification System lab",
  "Send a burst of notifications, scale workers and prevent duplicate deliveries when acknowledgements go missing.");

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
