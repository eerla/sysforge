import {pageInfo} from "@/app/seo";
import Link from "next/link";
import {ArrowRight} from "lucide-react";


const measures = [
  ["Throughput", "Successful requests divided by elapsed simulated seconds. The lab average includes quiet periods, so it can differ from the current arrival rate."],
  ["Waiting", "Requests in a component’s queue. A request already being processed can still be pending without waiting in a queue."],
  ["p95 latency", "Sort successful requests from fastest to slowest. The 95th percentile is the time by which at least 95% of them finished. Check failures too. A fast response for a few visitors can hide a bad experience for everyone else."],
  ["Cost units", "In the URL Shortener lab, each server, cache and database costs one unit at default capacity. Doubling its capacity costs two units. Reducing it below the default still costs one. Idle and offline resources count. The traffic generator is free."],
];

export const metadata = pageInfo("/methodology", "How simulations work",
  "Learn how SysForge models capacity, queues, latency and costs, and what the results can tell you about a design.");

export default function Methodology(){
  return <article className="mx-auto max-w-3xl px-5 py-10 leading-relaxed text-slate-300 sm:py-16">
    <Link href="/" className="text-sm text-[#80ecd1] hover:underline">← Home</Link>
    <h1 className="mb-4 mt-6 text-4xl font-bold tracking-tight text-white">How simulations work</h1>
    <p>SysForge runs a model in your browser. Connect components, change one setting and repeat the same workload to see what changed. Simulated requests don’t send traffic to a live service.</p>
    <section className="my-8 rounded-2xl border border-[#304059] bg-[#121b2a] p-5 sm:p-7">
      <h2 className="text-xl font-semibold text-white">Why did the line grow?</h2>
      <p className="mt-2">Imagine one server with an empty queue. Every second, 1,200 clicks arrive and the server can start work on 1,000.</p>
      <div className="my-5 grid grid-cols-3 gap-2 text-center">
        {[["1,200","arrive"],["1,000","start"],["+200","wait"]].map(([n,label])=>
          <div key={label} className="rounded-lg bg-[#0b111e] py-3">
            <strong className="block text-xl text-[#80ecd1] sm:text-3xl">{n}</strong>{label}
          </div>)}
      </div>
      <p>After five seconds, about 1,000 clicks are waiting if the queue has room and nobody gives up. A faster database won’t clear that line. The server still has to handle each click first.</p>
      <Link className="mt-4 inline-flex items-center gap-2 font-semibold text-[#80ecd1] hover:underline" href="/experiments/bottlenecks">Try the bottleneck experiment <ArrowRight size={16}/></Link>
    </section>
    <h2 className="text-2xl font-semibold text-white">What the lab counts</h2>
    <p className="mt-3">In the architecture playground, the engine advances a simulated clock in milliseconds. Each component earns processing slots based on its configured capacity. Requests follow your connections, wait for available slots and incur processing delays. A full queue can reject new work.</p>
    <dl className="my-5 divide-y divide-slate-800">
      {measures.map(([term,text])=><div key={term} className="py-4"><dt className="font-semibold text-white">{term}</dt><dd className="mt-1">{text}</dd></div>)}
    </dl>
    <h2 className="text-2xl font-semibold text-white">What the numbers can tell you</h2>
    <p className="mt-3">Use these results to compare designs under the same assumptions. Individual experiments simplify one mechanism at a time. Timing, routing and failure rules vary by exercise. For example, a notification can be accepted before a worker delivers it.</p>
    <p className="mt-3">The numbers are teaching estimates. Real hardware, network conditions and cloud prices vary. Measure your actual application before choosing production capacity or setting a budget.</p>
    <h2 className="text-2xl font-semibold text-white">How we measure learning activity</h2>
    <p className="mt-3">Vercel Analytics counts pageviews. When enabled, PostHog counts demo actions, lab modes, hints and newly completed missions. A random session ID links these steps and expires after 30 minutes of inactivity. We don’t record your screen. This helps us spot where instructions may be unclear. These events exclude your link destinations, paste text and designs. This browser stores the last activity time and which steps we counted to avoid counting refreshes twice.</p>
    <Link className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#80ecd1] px-4 py-3 font-semibold text-[#09242b]" href="/practice">Explore the labs <ArrowRight size={16}/></Link>
  </article>;
}
