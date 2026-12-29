import {pageInfo} from "@/app/seo";
import {missionIds} from "@/components/learning/path";
import {ConceptMap} from "@/components/learning/ConceptMap";


export const metadata = pageInfo("/roadmap", "System design roadmap",
  "Explore system design from a first web request to scaling, caching and distributed databases with interactive experiments.");

export default function RoadmapPage() {
  return <ConceptMap missions={missionIds}/>;
}
