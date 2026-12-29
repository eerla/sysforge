import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
import {crawlPassed,summarize} from "../../../simulation/crawler.ts";
const check:Check=(i,{stats})=>crawlPassed(i+1,stats);

import type {RunDecision} from "../../../components/learning/completion";
function tuning(retry:boolean):RunDecision{
  return {
    describe:value=>retry?value+" allowed tries":value+" ms gap",
    label:retry?"How many tries should each job get, including the first?":"Choose the gap between visits to one host (ms).",
    options:retry?["1","2","3"]:["100","500","2000"],
    setting:retry?{kind:"queue",field:"maxAttempts"}:{kind:"scheduler",field:"gapMs"},
    matches(stats,choice){
      const r=summarize(stats.activity);
      return retry?Number(choice)>=2 && r.recovered:Number(choice)>=500 && !r.rushed;
    },
    finished:stats=>stats.elapsedMs>=6000,
    feedback(stats){
      const r=summarize(stats.activity);
      if(r.rushed)return r.rushed+" visits started too close together. Increase the gap.";
      if(retry && !r.recovered)return "The guide timed out. Give the same job another try.";
      return r.visited.size+" of 6 pages reached. Check the time left between visits and your wiring.";
    }
  };
}

export const learning=scenarios("web-crawler","Crawl monitor",[
  {id:"Discover",check:{
    decision:{
      describe:value=>"From "+value,
      label:"Where should the crawler start? It can only follow outgoing links.",
      options:["blog.test/","docs.test/guide","docs.test/"],
      generate:key=>()=>({type:"visit",key,depth:0}),
      matches:(stats,choice)=>stats.activity.find(e=>e.action==="queued")?.key===choice &&
        stats.activity.filter(e=>e.action==="queued" && !e.parent).length===1,
      finished:stats=>stats.elapsedMs>=6000,
      feedback(stats){
        const r=summarize(stats.activity);
        if(!r.visited.size)return "Check the path from the seed to the worker.";
        const start=stats.activity.find(e=>e.action==="queued")?.key;
        const children=stats.activity.filter(e=>e.action==="queued" && e.parent===start).map(e=>e.key);
        return (children.length?"The first page led to "+children.join(", ")+". ":"")+"Which starting page links to both sites?";
      }
    },
    prompt:"Can one starting URL lead to several downloads?",
    predictions:["Yes","No"],
    question:"Where did the crawler get the other URLs?",
    answers:["Retries of the first page","Links found on downloaded pages"],correct:1,
    hint:"Inspect the arrows between pages in Crawl monitor.",
    evidence:stats=>{
      const r=summarize(stats.activity);
      return r.visited.size+" pages reached from one starting URL · "+r.starts.length+" downloads started";
    }
  },title:"Link discovery",concept:"lessonDiscover",
    goal:"Reach all six pages from one starting address.",
    hints:["What happens if the worker stops?","Watch which nodes light up after the home page finishes.","Start at docs.test/ with fetch online and connected to jobs."],
    lesson:"One seed led to all six pages."},
  {id:"Pace",check:{
    decision:tuning(false),
    prompt:"Should two pages on the same host start at the same instant?",
    predictions:["Yes","No"],
    question:"Which limit protects a busy host while other hosts can still run?",
    answers:["A gap per host","One global queue size"],correct:0,
    hint:"Compare start times for URLs with the same host.",
    evidence:stats=>{
      const r=summarize(stats.activity);
      return r.visited.size+" pages · "+r.starts.length+" downloads started · "+r.rushed+" host spacing violations · "+r.repeated+" repeats";
    }
  },title:"Host scheduling",concept:"lessonPace",
    goal:"Fetch all six pages with at least 500 ms between starts on each host.",
    hints:["Compare start times on each host.","Check the per-group setting on pace.","Set Group gap on pace to 500 ms, apply and run again."],
    lesson:"A shared clock spaced visits to each host."},
  {id:"Cycle",title:"Deduplication",concept:"lessonCycle",
    trial:{
      requireFault:"This layout already meets the goal. Try disconnecting the seen store first. Use More tools and Starter for the original problem, or edit your wiring and run again.",
      target:"database",locate:"Which component could remember URL claims across discoveries?",
      prompt:"The site has six pages and links back to earlier pages. How many downloads will start?",
      prediction:["Fewer than six","Six","More than six"],
      investigate:"Run the crawl. Compare starts with unique pages, then select a page to trace its discoveries.",
      question:"What should the crawler check before scheduling a link found on two different pages?",
      choices:["Whether the queue is empty","Whether the host is fast","Whether this URL was already claimed"],correct:2,
      retry:"A link can point back to a page long after the queue empties. What information must survive?",
      repair:"Change the wiring and Run again. Fetch all six once, skip duplicate discoveries and keep host visits 500 ms apart.",
      reflection:"Claiming a URL prevents duplicate scheduling. Who should retry if the download times out?",
      recoveryHints:["Follow the links back to docs.test/ in the event log.","Look for a place to remember a URL before a download finishes.","Connect frontier to seen and Run again. Inspect the six records."],
      evidence({stats}){
        if(stats.elapsedMs<6000) return;
        const r=summarize(stats.activity);
        return r.visited.size+" pages · "+r.starts.length+" starts · "+r.repeated+" repeats · "+r.skipped+" skipped · "+r.rushed+" too close";
      }
    },
    goal:"Fetch every page once while skipping links you already discovered.",
    hints:["Which arrow leads back to the home page?","Which component can remember a URL before the fetch finishes?","Connect frontier to seen and run again. Inspect the six records."],
    lesson:"The shared store prevented duplicate work."},
  {id:"Retry",check:{
    decision:tuning(true),
    prompt:"If a claimed URL times out, who should retry it?",
    predictions:["The original job","Every page that links to it"],
    question:"How did the crawler recover without scheduling another discovery?",
    answers:["It removed every claim","It retried the existing job"],correct:1,
    hint:"Look for the attempt number on the guide download.",
    evidence:stats=>{
      const r=summarize(stats.activity);
      return r.visited.size+" pages · "+r.starts.length+" downloads started · "+r.rushed+" host spacing violations · "+r.repeated+" repeats";
    }
  },title:"Retry ownership",concept:"lessonRetry",
    goal:"Recover the guide timeout without repeats or dead letters.",
    hints:["What happened to the guide on attempt one?","Check how many attempts the queue permits.","Set Max attempts on jobs to 2, apply and run again."],
    lesson:"The original job recovered without another discovery."}
],check);
