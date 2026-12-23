import {learning as chat} from "../../app/playground/chat-application/learning.ts";
import {learning as news} from "../../app/playground/news-feed/learning.ts";
import {learning as files} from "../../app/playground/file-storage/learning.ts";

export const intermediatePath=[
  {id:"chat-application",name:"Chat Application",course:chat,goal:"Persist messages → observe queue processing → understand chat outages → learn idempotent sends."},
  {id:"news-feed",name:"News Feed",course:news,goal:"Assemble on read → fan out on write → cache hot feeds → absorb a celebrity post."},
  {id:"file-storage",name:"File Storage",course:null,goal:"Upload an object → chunk and resume → synchronize metadata → resolve concurrent updates."},
  {id:"api-gateway",name:"API Gateway",course:null,goal:"Route requests → authenticate clients → throttle noisy tenants → isolate an unavailable backend."},
  {id:"search-autocomplete",name:"Search Autocomplete",course:null,goal:"Prefix lookup with a trie → cache popular prefixes → refresh the index during traffic."},
];

export const intermediateTotal=intermediatePath.reduce((n,p)=>n+(p.course?.missions.length??0),0);

export function intermediatePathStatus(records:Record<string,string[]>){
  return intermediatePath.map(p=>{
    if(!p.course) return {...p,count:0,complete:false,next:null,href:"/playground/"+p.id};
    const missions=p.course.missions;
    const left=missions.filter(m=>!records[p.id]?.includes(m.id));
    const complete=left.length===0;
    const next=left[0]??missions[0];
    return {...p,count:missions.length-left.length,complete,next,
      href:"/playground/"+p.id+"?mission="+encodeURIComponent(next.id)};
  });
}
