import {missionIds} from "@/components/learning/path";
import {HomeBookmarks} from "@/components/learning/HomeBookmarks";
import Link from "next/link";
import {ArrowRight, Cpu, Database, Globe, Network, Server, Trophy, Zap} from "lucide-react";
import {ContinueLab} from "@/components/learning/ContinueLab";
import {HomeDemo} from "@/components/learning/HomeDemo";
import {briefs} from "@/simulation/engineering";
import s from "./home.module.css";

const paths = [
  {
    title: "Learn concepts", href: "/roadmap", action: "Explore the roadmap",
    description: "Try one idea at a time. See how a cache saves a database lookup or how a load balancer shares traffic.",
    icons: [Network, Cpu, Zap],
  },
  {
    title: "Build systems", href: "/practice", action: "Browse all 5 labs",
    description: "Connect servers, caches and databases. Run traffic through your design and see where requests pile up.",
    icons: [Globe, Server, Database],
  },
  {
    title: "Solve challenges", href: "/playground/url-shortener?mode=sandbox&challenge=" + briefs["url-shortener"].slug,
    action: "Try the viral link challenge",
    description: "A link goes viral. Can you handle 3,000 requests a second and stay within budget?",
    icons: [Trophy],
  },
];

export default function HomePage() {
  return <div className={s.home}>
    <HomeBookmarks/>
    <section className={s.hero} aria-labelledby="intro">
      <div>
        <div className={s.label}>System design for developers</div>
        <h1 id="intro">Build it. Break it.<br/><span>Understand it.</span></h1>
        <p>Build a URL shortener from scratch. Connect servers, send traffic and fix the bottleneck when your link goes viral.</p>
        <div className={s.facts}>{Object.keys(missionIds).length} guided labs · No setup or sign-up</div>
        <div className={s.actions}>
          <ContinueLab primary missions={missionIds}/>
        </div>
        <Link className={s.method} href="/methodology">How simulations work <ArrowRight size={13}/></Link>
      </div>
      <HomeDemo/>
    </section>
    <section aria-labelledby="paths">
      <h2 id="paths">Three ways to practice</h2>
      <div className={s.paths}>
        {paths.map(({title, href, action, description, icons}) =>
          <Link key={title} href={href} className={s.path}>
            <div className={s.diagram} aria-hidden="true">
              {icons.map((Icon,i) => <span key={i}><Icon size={19}/></span>)}
            </div>
            <h3>{title}</h3>
            {title==="Solve challenges" && <small>Best after Guided Build</small>}
            <p>{description}</p>
            <strong>{action} <ArrowRight size={16}/></strong>
          </Link>
        )}
      </div>
    </section>
  </div>;
}
