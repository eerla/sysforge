import {nextTask} from "./guide.ts";
import {problemMessage} from "./explainFailure.ts";
import {dependencies,type Course,type Context,type BuildStep} from "../../../components/learning/course.ts";

function routing(c:Context){
  const sources=c.nodes.filter(n=>n.type==="traffic");
  const routers=sources.flatMap(n=>dependencies(c,n.id,"balancer"));
  const apps=[...sources,...routers].flatMap(n=>dependencies(c,n.id,"app"));
  return {sources,routers,apps,ready:apps.some(n=>dependencies(c,n.id,"database").length)};
}

// Only guide the simple path. Preserve the full editor for custom or unhealthy layouts.
export function firstBuild(c:Context):BuildStep|undefined {
  if(c.stage!==2 && routing(c).ready && c.nodes.every(n=>c.stats.metrics[n.id]?.online)){
    return {step:6,title:"Your request path is ready",detail:"Fans can reach the app, and the app can reach the database. Try a request in the simulation.",ready:true};
  }
  const types=new Set(c.nodes.map(n=>n.type));
  if(types.size!==c.nodes.length || c.nodes.some(n=>!["traffic","app","database"].includes(n.type)
    || !c.stats.metrics[n.id].online)) return;
  const source=c.nodes.find(n=>n.type==="traffic");
  const app=c.nodes.find(n=>n.type==="app");
  const db=c.nodes.find(n=>n.type==="database");
  if(!source) return {step:1,title:"Your concert link is about to go viral",detail:"Fans will click /summer when tickets go on sale. Add a traffic generator to simulate those clicks.",add:"traffic"};
  if(!app) return {step:2,title:"Who handles the click?",detail:"The app handles each click. It needs to find the ticket page for /summer.",add:"app"};
  if(!dependencies(c,source.id,"app").length) return {step:3,title:"Send clicks to the app",detail:`Which way does a click travel? Draw a wire from ${source.id} to ${app.id}, or use Connect.`,connect:[source.id,app.id]};
  if(!db) return {step:4,title:"Where will the link be saved?",detail:"If the app restarts, how will it remember where /summer leads? A database keeps that record.",add:"database"};
  if(!dependencies(c,app.id,"database").length) return {step:5,title:"Give the app access to storage",detail:"The app needs to save new links and look up existing ones. Connect it to storage.",connect:[app.id,db.id]};
  return {step:6,title:"Your request path is ready",detail:"All three components are connected.",ready:true};
}

export const course:Course={
  firstBuild,nextTask,
  hasPath(c,store){
    return routing(c).apps.some(app=>dependencies(c,app.id,"database").some(db=>!store || db.id===store));
  },
  id:"url-shortener",
  milestones:[
    {start:0,title:"Build the link"},
    {start:3,title:"Speed up redirects"},
    {start:6,title:"Handle failures and scale storage"}
  ],
  finalChallenge:"Can /summer handle 3,000 requests/s on 5 units?",
  coach(c,node,progress){
    const m=c.stats.metrics[node.id];
    const mission=course.missions[c.stage??0].id;
    const active=progress.diagnosis;
    const outgoing=dependencies(c,node.id,"app").filter(n=>c.stats.metrics[n.id].online);
    const capacity=m.capacity.toLocaleString("en-US")+"/s";
    if(!m.online) return {metric:"Offline",tip:"Watch where the next request goes. Bring this node online to restore its capacity."};
    if(mission==="load"){
      const incident=active?.incident;
      const diagnosing=incident && active.answer!==incident.id;
      if(active?.recovered && incident?.id===node.id) return {metric:m.backlog+" waiting · "+capacity,
        tip:m.backlog?"The queue has started growing again. Compare demand with capacity.":"The queue drained while requests kept arriving. What gave this component room to catch up?"};
      if(node.type==="traffic") return {metric:capacity+" incoming",tip:diagnosing?
        "This is demand. Compare the waiting counts on the nodes receiving it.":
        "Requests / sec controls incoming demand. Press Apply to change it, then Run."};
      return {metric:m.backlog+" waiting · "+capacity,tip:diagnosing?
        "At the pause, this node has "+m.backlog+" waiting. Compare that with the 20-request threshold.":
        incident?.id===node.id?"Peak queue "+m.peakQueue+". To drain it, service must outpace arrivals. Apply a change and Run.":
        "Capacity is the maximum service rate. Watch the waiting count when demand increases."};
    }
    const count=c.edges.filter(e=>e.includes(node.id)).length;
    if(mission==="wire") return {metric:count+(count===1?" connection":" connections"),
      tip:node.type==="traffic"?"Select an application under Connect to.":node.type==="app"?"Check that the app can receive traffic and reach storage.":"The app needs a path to this store. Connect from the app’s green output."};
    if(node.type==="cache") return {metric:m.hits+" hits · "+m.misses+" misses",
      tip:mission==="fresh"?"Compare this copy with the database after changing the destination.":"Open the same code twice in Requests. Which open reaches storage?"};
    if(node.type==="database") return {metric:m.finished+" operations",
      tip:mission==="link"?"Create a link in Requests and find its code in this store.":"Compare reads here before and after opening the same code again."};
    if(node.type==="balancer") return {metric:outgoing.length+" online apps",tip:"Watch which application receives each open. Only connected, healthy apps can serve it."};
    if(node.type==="app" && (mission==="share" || mission==="survive"))
      return {metric:m.finished+" processed",tip:"Compare both app counts after each open. Check the remaining route when one goes offline."};
    return {metric:m.finished+" processed",tip:"Open Requests for a single trace. Run generates background traffic."};
  },
  failure:problemMessage,
  missions:[
    {id:"wire",requiresConnection:true,title:"Wire a service",concept:"path",add:["traffic","app","database"],
      goal:"Fans need a short link for a concert. Build a path that receives a request, handles it and remembers the destination.",
      hints:["Who sends the request? Which component keeps a record?","Tap components to add them. Select a node and use Connect to, or drag green to blue.","Connect Traffic generator → Application server → Database. Starter leaves the final connection for you."],
      lesson:"The client can reach an app with storage. Now prove the path works."},
    {id:"link",title:"Create and open",concept:"persistence",
      goal:"Save a concert address and open the same short code. Use Requests for individual actions. Run generates background traffic.",
      hints:["A record has two parts, a short code and its destination.","Open Requests. Keep the example address or enter your own. A blank code generates one.","Choose Create link, then Open link. Inspect the database to see the saved pair."],
      lesson:"You created a record and used it in a separate request."},
    {id:"load",title:"Find the limit",concept:"capacity",
      goal:"Ticket sales open. Fans report slow redirects. Reproduce the delay and get links opening smoothly again.",
      exercise:{
        target:"database",demand:1200,threshold:20,
        prompt:"At 1,200 requests/s, where will fans start waiting?",
        prediction:["Application server","Database","Neither"],
        investigate:"Use Default load and the original three components. If nothing backs up, check capacities or try Starter before predicting again.",
        repair:"Change one setting, then Run. Clear this queue without shifting the bottleneck. Keep requests succeeding for one simulated second.",
        reflection:"Reducing demand gives the store time to catch up but serves fewer fans. Extra capacity costs more. Which would you choose if sales stayed busy?",
        recoveryHints:["Compare requests per second entering the system with the rate the busy node can handle.",
          "To drain existing work, processing must temporarily outpace arrivals. Which side can you change?",
          "Set the database Capacity / sec to 1,500 or lower the generator to 500/s. Apply and Run. Keep the original wiring online."]
      },
      hints:["Select the traffic generator. Use Requests / sec and Apply to change demand.",
        "Compare the capacity on each node with incoming traffic. Look for a growing queue.",
        "With Starter and Default load, set the generator to 1,200/s, Apply and Run. The database handles 1,000/s, so select its name when the run pauses."],
      lesson:"Recovery verified. The queue stayed clear while the database processed work and requests succeeded."},
    {id:"hit",title:"Reuse a read",concept:"cache",add:["cache"],
      goal:"Make a repeated open skip the database. Observe a cache fill followed by a hit for the same code.",
      hints:["Which component can keep a temporary copy close to the app?","Connect a cache directly to the app. Keep the database wire.","Pause traffic. In Requests, create a fresh code and open it twice. Compare the two replays."],
      lesson:"The second open used the saved copy and avoided a database read."},
    {id:"fresh",title:"Change venue",concept:"freshness",
      goal:"Change the destination of a cached link. Remove its old copy and verify that a new open reaches the new venue.",
      hints:["Open a link first so the cache contains its address.","Edit Destination URL. Look at the update strategies below the stored copies.","With a warm cache, enter https://example.com/winter, choose Database + invalidate caches, Update destination, then Open link."],
      lesson:"Removing the old copy forced the next read to fetch the new address."},
    {id:"share",title:"Share traffic",concept:"scale",add:["balancer"],
      goal:"Route successful opens of one code through two different app servers behind the same load balancer.",
      hints:["A second app needs both incoming traffic and access to the same data.","Select the traffic generator. Remove its direct app wire using ×. Put a load balancer in between.","Wire traffic → balancer → both apps. Connect both apps to the same database. Open the same code twice."],
      lesson:"Two apps answered for the same link. The database is still shared."},
    {id:"survive",title:"Lose a server",concept:"failover",
      goal:"Take one of the two serving apps offline and confirm the same short link still opens through the survivor.",
      hints:["Choose an app that handled a successful open, not the database.","Keep both balancer wires. Use Take offline on one app.","Open the same link again through the balancer. Watch which app handles it. Bring the other app back online afterwards."],
      lesson:"The healthy server took over. Try a database outage in Sandbox to find a remaining dependency."},
    {id:"replica",title:"Share database reads",concept:"replica",
      goal:"Select a database and add a read replica. Open the same link from both databases with matching answers.",
      hints:["Use Starter for a fresh path or disconnect the cache so opens reach storage.","In the database inspector choose Add read replica. Leave Reads on Take turns.","In Requests, open gig7 twice on Starter. For a new link, advance the copy first."],
      lesson:"Both copies served the same link. Update it and open twice before the next copy to expose lag."},
    {id:"shard",title:"Divide the links",concept:"shard",
      goal:"Select a database and split it into shards. Open two different codes, one from each shard.",
      hints:["Use a path without a cache. Paused traffic can be drained in the database inspector.","Choose Split into shards. Each record moves to one database.","In Requests create custom codes bay and summer. Open both and watch which database responds."],
      lesson:"Each code reached one writable database. Try concentrating traffic on one link and watch its shard."}
  ],
  observe(previous,c,event){
    const done=new Set(previous.done);
    const facts={...previous.facts};
    if(routing(c).ready) done.add("wire");
    if(event?.trace.result?.ok){
      const {request:{type,key},trace:{steps,result}}=event;
      if(type==="create") facts.created=key;
      if(type==="update" && event.request.strategy==="database"){
        const warm=steps[0].storage?.some(r=>r.kind==="cache" && r.value!==undefined && r.value!==event.request.value);
        if(warm){
          facts.pendingChange=key;
          facts.newAddress=event.request.value!;
          delete facts.staleRead;
          delete facts.changed;
        }
      }
      if(type==="invalidate" && facts.pendingChange===key && steps.some(h=>h.kind==="cache" && h.action==="invalidated")){
        facts.changed=key;
        facts.destination=facts.newAddress;
        delete facts.pendingChange;
        delete facts.staleRead;
      }
      if(type==="update" && steps.some(h=>h.kind==="cache" && h.action==="invalidated")){
        const old=steps[0].storage?.find(r=>r.kind==="cache" && r.value!==undefined);
        if(old && old.value!==event.request.value){
          delete facts.pendingChange;
          delete facts.staleRead;
          facts.changed=key;
          facts.destination=event.request.value!;
        }
      }
      if(type==="redirect"){
        if(facts.pendingChange===key && result.value!==facts.newAddress && steps.some(h=>h.kind==="cache" && h.action==="hit")){
          facts.staleRead=key;
        }
        const hit=steps.find(h=>h.kind==="database"&&h.action==="hit");
        if(hit){
          const root=c.nodes.find(n=>n.pair&&(n.id===hit.node||n.pair.peer===hit.node));
          if(root?.pair){
            const group=JSON.stringify([root.id,root.pair.peer,root.pair.mode]);
            const replica=root.pair.mode==="replica";
            if(facts.dbGroup===group&&facts.dbNode!==hit.node&&
              (replica?facts.dbKey===key&&facts.dbValue===result.value:facts.dbKey!==key))
              done.add(root.pair.mode);
            facts.dbGroup=group;facts.dbNode=hit.node;facts.dbKey=key;facts.dbValue=result.value??"";
          }
        }
        if(facts.created===key) done.add("link");
        if(steps.some(h=>h.kind==="cache" && h.action==="stored")){
          facts.filled=key;
          facts.missMs=String(event.trace.elapsedMs);
        }
        if(facts.filled===key && steps.some(h=>h.kind==="cache" && h.action==="hit")){
          if(!done.has("hit")){
            facts.firstMissMs=facts.missMs;
            facts.firstHitMs=String(event.trace.elapsedMs);
          }
          done.add("hit");
        }
        if(facts.changed===key && result.value===facts.destination && steps.some(h=>h.kind==="database" && h.action==="hit")) done.add("fresh");
        const router=steps.find(h=>h.kind==="balancer")?.node;
        const app=steps.find(h=>h.kind==="app" && h.from===router)?.node;
        if(router && app){
          const peers=dependencies(c,router,"app");
          const group=JSON.stringify([router,key,result.value]);
          if(facts.group===group && facts.app!==app && peers.some(p=>p.id===facts.app && c.stats.metrics[p.id].online)){
            done.add("share");
            facts.pair=group;
            facts.first=facts.app;
            facts.second=app;
          }
          const pair=[facts.first,facts.second];
          if(facts.pair===group && pair.includes(app) && peers.some(p=>pair.includes(p.id)&&!c.stats.metrics[p.id].online)) done.add("survive");
          facts.group=group; facts.app=app;
        }
      }
    }
    return {...previous,done:[...done],facts};
  },
  advise(c){
    const {sources,routers,apps,ready}=routing(c);
    if(!sources.length) return "Start with a traffic generator. It represents the fans.";
    if(!c.nodes.some(n=>n.type==="app")) return "Add an application server to handle clicks.";
    if(!apps.length) return routers.length?"The balancer needs an application server to receive requests.":"The client has no destination. Select it and use Connect to to choose a server.";
    if(!c.nodes.some(n=>n.type==="database")) return "If the app restarts, how will it remember where /summer leads? A database keeps that record.";
    if(!ready) return "The app can receive requests but has nowhere to save links. Connect it to a database.";
    const busy=c.nodes.find(n=>c.stats.metrics[n.id]?.backlog>=20);
    if(busy && course.missions[c.stage??0]?.id!=="load") return busy.id+" has "+c.stats.metrics[busy.id].backlog+" waiting. Lower traffic or increase its capacity to help it catch up.";
    const down=c.nodes.find(n=>!c.stats.metrics[n.id]?.online);
    if(down) return down.id+" is offline. Check whether another connected component can take over.";
    return "";
  }
};
