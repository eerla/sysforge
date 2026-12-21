import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
import {crawlPassed,summarize} from "../../../simulation/crawler.ts";
const check:Check=(i,{stats})=>crawlPassed(i+1,stats);

export const learning=scenarios("web-crawler","Crawl monitor",[
  {id:"Discover",title:"Link discovery",concept:"lessonDiscover",
    goal:"Reach all six pages from one starting address.",
    hints:["What happens if the worker stops?","Watch which nodes light up after the home page finishes.","Choose Starter and Run with fetch online and connected to jobs."],
    lesson:"One seed led to all six pages."},
  {id:"Pace",title:"Host scheduling",concept:"lessonPace",
    goal:"Fetch all six pages with at least 500 ms between starts on each host.",
    hints:["Compare start times on each host.","Check the per-group setting on pace.","Set Group gap on pace to 500 ms, apply and run again."],
    lesson:"A shared clock spaced visits to each host."},
  {id:"Cycle",title:"Deduplication",concept:"lessonCycle",
    trial:{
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
  {id:"Retry",title:"Retry ownership",concept:"lessonRetry",
    goal:"Recover the guide timeout without repeats or dead letters.",
    hints:["What happened to the guide on attempt one?","Check how many attempts the queue permits.","Set Max attempts on jobs to 2, apply and run again."],
    lesson:"The original job recovered without another discovery."}
],check);
