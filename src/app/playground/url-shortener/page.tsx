"use client";

import type {Adapter} from "@/simulation/workload";
import {course} from "./course";
import { LinkConsole } from "./LinkConsole";
import { Playground } from "@/components/simulator/Playground";
import { urlShortener } from "@/simulation/challenges";
import { experiments } from "./experiments";

const traffic:Adapter={
  read:key=>({type:"redirect",key}),
  write:(source,i)=>({type:"create",key:"custom-"+source+"-"+i,value:"/show/"+i})
};

export default function Page() {
  return <Playground traffic={traffic} architectureFirst course={course} challenge={urlShortener} panel={LinkConsole} resilience
    valueLabel="Destination" experiments={experiments}
    siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/pastebin",label:"Pastebin"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"}]}/>;
}
