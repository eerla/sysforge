"use client";

import {course} from "./course";
import { LinkConsole } from "./LinkConsole";
import { Playground } from "@/components/simulator/Playground";
import { urlShortener } from "@/simulation/challenges";
import { experiments } from "./experiments";

export default function Page() {
  return <Playground architectureFirst course={course} challenge={urlShortener} panel={LinkConsole} resilience
    original="/labs/url-shortener" valueLabel="Destination" experiments={experiments}
    siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/pastebin",label:"Pastebin"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"}]}/>;
}

