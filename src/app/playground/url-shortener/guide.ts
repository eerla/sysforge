import type {Instance,Kind} from "../../../simulation/types";
import {shardIndex} from "../../../simulation/databaseGroups.ts";

import type {GuideAction,Task,GuideState} from "../../../components/learning/course";

export function nextTask(c:GuideState):Task {
  const {nodes,edges,stats,mission,progress:{facts:f,done}}=c;
  const task=(title:string,why:string,label:string,action:GuideAction):Task=>({title,why,label,action});
  const find=(kind:Kind)=>nodes.find(n=>n.type===kind);
  const links=(a:Instance,kind:Kind)=>nodes.filter(n=>n.type===kind&&edges.some(([x,y])=>x===a.id&&y===n.id));
  const connect=(a:Instance,b:Instance,why:string)=>task("Connect "+a.id+" → "+b.id,why,"Connect "+a.id+" → "+b.id,{connect:[a.id,b.id]});
  const restore=(n:Instance)=>task(n.id+" is offline","Bring it back before sending another request.","Bring "+n.id+" online",{online:n.id,value:true});
  const online=(n:Instance)=>stats.metrics[n.id]?.online;
  const complete=(why:string)=>task("Mission complete",why,"Next mission",{next:true});
  const dbLesson=mission==="replica"||mission==="shard";
  const share=mission==="share"||mission==="survive";
  if(c.running)return task("Pause background traffic","Follow one request without other clicks changing the result.","Pause traffic",{pause:true});
  if(done.includes(mission))return complete({
    hit:"Cache miss: "+f.firstMissMs+" ms. Cache hit: "+f.firstHitMs+" ms. The hit skipped the database.",
    fresh:"Fans now see the new venue. The app removed the old copy and read the new address from storage.",
    share:"Two servers handled the same link. Both could reach the same data.",
    survive:"The load balancer routed the fan to the remaining server. The ticket link still worked.",
    replica:"Both database copies sent fans to the same ticket page.",
    shard:"The tour links now live on different shards. Ready to test the ticket rush?"
  }[mission]??"Your request reached its destination.");
  const source=find("traffic");
  if(!source)return task("Simulate visitors","Start with the fans who will open your short link.","Add traffic generator",{add:"traffic"});
  if(!online(source))return restore(source);
  if(nodes.filter(n=>n.type==="traffic").length>1)
    return task("Choose one group of visitors","This guide follows one traffic generator. Remove the extra generator in the inspector, or switch to Sandbox to use both.","Edit design",{tools:true});
  const direct=links(source,"app")[0];
  const lb=links(source,"balancer")[0]??find("balancer");
  if(share){
    if(!lb)return task("More fans are joining the sale","A load balancer can spread ticket requests across servers. Add one, then watch which server gets each click.","Add load balancer",{add:"balancer"});
    if(direct)return task("Make room for the balancer","Remove only the direct wire. The app and its data stay on the canvas.","Disconnect "+source.id+" → "+direct.id,{disconnect:[source.id,direct.id]});
  }
  if(!direct&&lb&&!links(source,"balancer").length)return connect(source,lb,"All new clicks should go through the balancer.");
  const entry=direct?source:lb??source;
  if(!online(entry))return restore(entry);
  const apps=links(entry,"app");
  if(!apps.length || (share&&apps.length<2)){
    const free=nodes.find(n=>n.type==="app"&&!apps.includes(n));
    if(free)return connect(entry,free,"Give incoming clicks a server that can look up the address.");
    return task(apps.length?"Add a second server":"Handle incoming clicks",apps.length?"Two servers can share the work and cover for each other.":"The app translates short codes into destinations.","Add application server",{add:"app"});
  }
  const pair=apps.filter(a=>a.id===f.first||a.id===f.second);
  const down=apps.filter(n=>!online(n));
  const testing=mission==="survive"&&pair.length===2&&down.length===1&&pair.includes(down[0]);
  if(down.length&&!testing)return restore(down[0]);
  const app=apps.find(online)!;
  const db=nodes.find(n=>n.pair)??links(app,"database")[0]??find("database");
  if(!db)return task("Store the links","The server needs a place to save the destination.","Add database",{add:"database"});
  for(const a of apps){
    const stores=links(a,"database");
    if(!stores.length)return connect(a,db,"Each app must be able to read the same links.");
    if(!stores.includes(db))return task("Use shared storage","Reconnect "+a.id+" to "+db.id+" so both servers can find the same links.","Edit connections",{tools:true});
  }
  if(!online(db))return restore(db);
  const peer=nodes.find(n=>n.id===db.pair?.peer);
  if(peer&&!online(peer))return restore(peer);
  if(dbLesson){
    for(const a of apps){
      const cache=links(a,"cache")[0];
      if(cache)return task("Which database answers a fan’s click?","A cache hit would hide which database answered. Keep the database wire.","Disconnect "+a.id+" → "+cache.id,{disconnect:[a.id,cache.id]});
    }
    if(stats.pending)return task("Finish outstanding work","Let requests already in flight finish before changing storage.","Drain requests",{wait:5000});
    if(db.pair?.mode!==mission){
      const replica=mission==="replica";
      const goal=replica?"Can two databases serve the same concert link?":"Can we split the tour’s links across databases?";
      const reason=db.pair?(replica?"Shards split the records. Each code still has just one owner.":"The tour adds more shows. Replicas still store every link. How could each database store just part of the tour?"):"Fans keep checking one show. Choose a layout and see where their clicks go.";
      const change=task(goal,reason,replica?"Add read replica":"Split into shards",{scale:db.id,mode:mission});
      if(!db.pair)change.alternative={label:replica?"Split into shards":"Add read replica",action:{scale:db.id,mode:replica?"shard":"replica"}};
      return change;
    }
    if(db.pair.primaryOnly&&mission==="replica")return task("Allow reads on the copy","Select "+db.id+" and change Reads to Take turns.","Open tools",{tools:true});
    if(mission==="replica"&&stats.metrics[db.id].group?.pending)return task("The replica is catching up","A new record needs time to reach the second copy.","Advance simulated time",{wait:db.pair.lagMs??3000});
  }
  if(mission==="hit"||mission==="fresh"){
    const cache=find("cache");
    if(!cache)return task("Thousands of fans, one ticket link","Why ask the database for the same ticket page on every click? A cache keeps a temporary copy.","Add cache",{add:"cache"});
    for(const a of apps){
      const target=links(a,"cache")[0];
      if(!target)return connect(a,cache,"The app checks the cache first. Keep its database connection for misses.");
      if(!online(target))return restore(target);
    }
  }
  const stored=(k:string)=>k&&c.copies(k).some(r=>r.kind==="database"&&r.value!==undefined);
  const key=[mission==="fresh"?f.pendingChange||f.changed:"",f.created,f.filled,...c.keys].find(stored);
  const create=(name:string,why:string)=>task("Save a link to test",why,"Create sf.test/"+name,{request:"create",key:name,value:"https://example.com/"+name});
  function unused(base:string){
    let key=base;
    for(let i=1;stored(key);i++){
      key=base+i;
      if(shardIndex(key)!==shardIndex(base)) key+="a";
    }
    return key;
  }
  if(!key)return create(unused("summer"),"Use a real record in this simulation. The code will point to the concert page.");
  const open=(title:string,why:string,k=key)=>task(title,why,"Open sf.test/"+k,{request:"redirect",key:k});
  if(mission==="hit"||mission==="fresh"){
    const copies=c.copies(key);
    const warm=apps.every(a=>links(a,"cache").some(n=>copies.some(r=>r.id===n.id&&r.value!==undefined)));
    if(mission==="fresh" && f.pendingChange===key && warm){
      if(f.staleRead===key)return task("A visitor got the old address","The database changed but the cache still served the old venue. Which copy needs to go?","Clear cached copy",{request:"invalidate",key});
      return open("What will visitors see?","The venue changed. Will the next fan see the new address or the cached one?");
    }
    if(mission==="fresh"&&f.changed===key&&copies.some(r=>r.kind==="database"&&r.value===f.destination))
      return open("Check the new address","The database changed and cached copies were invalidated. Follow the next lookup.");
    if(!warm)return open("Start with a cache miss","The code is in storage. Watch the app read it and fill the empty cache.");
    if(mission==="hit"){
      if(f.filled!==key)return task("Start with an empty cache","This link is already cached. Clear its temporary copy to see a miss first.","Clear cached copy",{request:"invalidate",key});
      return open("Now try the same link","The cache has a copy. Will the request still reach the database?");
    }
    const value=copies.some(r=>r.value==="https://example.com/winter")?"https://example.com/spring":"https://example.com/winter";
    return {...task("The concert moved","The link is cached. How should we save "+value+" so the next visitor gets the new address?","Update and invalidate",{request:"update",key,value}),
      alternative:{label:"Update database only",action:{request:"update",key,value,strategy:"database"}}};
  }
  if(share){
    const group=JSON.stringify([entry.id,key,c.copies(key).find(r=>r.kind==="database")?.value]);
    if(mission==="survive"&&f.pair===group&&pair.length===2){
      if(!testing)return {...task("Can fans still get tickets if a server fails?","Choose one to take offline. Predict who will handle the next click.","Take "+pair[0].id+" offline",{online:pair[0].id,value:false}),
        alternative:{label:"Take "+pair[1].id+" offline",action:{online:pair[1].id,value:false}}};
      return open("Can the link survive?","One app is offline. Follow the next fan’s click to see if it reaches the ticket page.");
    }
    return open(f.group===group?"Try another click":"Trace a click through the balancer",f.group===group?"The previous click reached "+f.app+". Watch whether the next one takes a different route.":"Open the same link twice to see which app answers each time.");
  }
  const sameGroup=db.pair&&f.dbGroup===JSON.stringify([db.id,db.pair.peer,db.pair.mode]);
  if(mission==="shard"&&sameGroup&&stored(f.dbKey)){
    const other=[key,f.created,...c.keys].find(k=>stored(k)&&shardIndex(k)!==shardIndex(f.dbKey));
    if(!other)return create(unused(shardIndex(f.dbKey)?"bay":"summer"),"Choose a code that maps to the other shard.");
    return open("Try the other shard",f.dbKey+" was on "+f.dbNode+". This code maps to the other owner.",other);
  }
  return open(mission==="shard"?"Find the owner":sameGroup?"Read the same code again":"Read from the pair",sameGroup?"The last read reached "+f.dbNode+". Watch which database answers next.":"Watch which database answers this lookup.");
}
