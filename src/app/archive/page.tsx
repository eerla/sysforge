import {LabMap} from "@/components/learning/BeginnerPath";
import {pageInfo} from "../seo";

export const metadata = pageInfo("/archive", "Other labs and archive",
  "Browse earlier labs, system design briefs and topic outlines.", false);

export default function Archive() {
  return <LabMap archive/>;
}
