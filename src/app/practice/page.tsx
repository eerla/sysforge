import {pageInfo} from "@/app/seo";
import {LabMap} from "@/components/learning/BeginnerPath";

export const metadata = pageInfo("/practice", "System design practice labs",
  "Choose from five guided labs and 25 missions. Build a system, explore in Sandbox or test your design against a challenge.");

export default function PracticePage(){
  return <LabMap/>;
}
