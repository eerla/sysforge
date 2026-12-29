"use client";

import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {measureAction,rememberLink} from "./analytics";

export function VisitAnalytics(){
  const path=usePathname();
  useEffect(()=>{
    measureAction({name:path==="/"?"home_viewed":"visit"});
  },[path]);
  useEffect(()=>{
    function clicked(event:MouseEvent){
      const link=event.target instanceof Element?event.target.closest("a"):null;
      if(!(link instanceof HTMLAnchorElement))return;
      if(link.hasAttribute("data-feedback"))measureAction({name:"feedback_clicked"});
      if(!event.ctrlKey && !event.metaKey && !event.shiftKey)rememberLink(link);
    }
    document.addEventListener("click",clicked,true);
    return ()=>document.removeEventListener("click",clicked,true);
  },[]);
  return null;
}
