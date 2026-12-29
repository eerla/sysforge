import {missionIds} from "@/components/learning/path";
import {ConceptMap} from "@/components/learning/ConceptMap";

export const metadata = {title: "System design roadmap | SysForge"};

export default function RoadmapPage() {
  return <ConceptMap missions={missionIds}/>;
}
