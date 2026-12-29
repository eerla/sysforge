import type { Metadata } from "next";

export const origin = "https://sysforge-ten.vercel.app";
const preview = {
  url: "/sysforge-social.png", width: 1200, height: 630,
  alt: "SysForge system design labs. Incoming traffic exceeds server capacity and a queue forms.",
};

export function pageInfo(path: string, name: string, description: string, indexed = true): Metadata {
  const title = name + " | SysForge";
  return {
    title, description,
    alternates: {canonical: path},
    ...(!indexed && {robots: {index: false, follow: true}}),
    openGraph: {type: "website", siteName: "SysForge", url: path, title, description, images: [preview]},
    twitter: {card: "summary_large_image", title, description, images: [preview]},
  };
}
