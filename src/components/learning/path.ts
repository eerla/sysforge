import {course} from "../../app/playground/url-shortener/course.ts";
import {learning as paste} from "../../app/playground/pastebin/learning.ts";
import {learning as rate} from "../../app/playground/rate-limiter/learning.ts";
import {learning as notifications} from "../../app/playground/notifications/learning.ts";
import {learning as crawler} from "../../app/playground/web-crawler/learning.ts";

export const path=[
  {id:course.id,name:"URL Shortener",course,goal:"Build a concert link and keep it fast when ticket sales go viral."},
  {id:paste.id,name:"Pastebin",course:paste,goal:"Store large files and expire every cached copy."},
  {id:rate.id,name:"Rate Limiter",course:rate,goal:"Share a request budget across servers."},
  {id:notifications.id,name:"Notification System",course:notifications,goal:"Deliver a burst of messages and retry failures."},
  {id:crawler.id,name:"Web Crawler",course:crawler,goal:"Explore a site without fetching pages twice."},
];
// Send only the creditable IDs to client-side progress indicators.
export const missionIds:Record<string,string[]>=Object.fromEntries(
  path.map(({id,course})=>[id,course.missions.map(m=>m.id)])
);
export const total=path.reduce((n,p)=>n+p.course.missions.length,0);
export function pathStatus(records:Record<string,string[]>){
  return path.map(p=>{
    const missions=p.course.missions;
    const left=missions.filter(m=>!records[p.id]?.includes(m.id));
    const complete=left.length===0;
    const next=left[0]??missions[0];
    return {...p,count:missions.length-left.length,complete,next,
      href:"/playground/"+p.id+"?mission="+encodeURIComponent(next.id)};
  });
}
