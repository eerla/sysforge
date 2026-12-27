import {Suspense,type ReactNode} from "react";
import {ExperimentPractice} from "@/components/learning/PracticeLinks";

export default function ExperimentLayout({children}:{children:ReactNode}){
  return <>{children}<Suspense fallback={null}><ExperimentPractice/></Suspense></>;
}
