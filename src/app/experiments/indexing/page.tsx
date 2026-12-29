"use client";

import Link from "next/link";
import {useEffect,useRef,useMemo,useState} from "react";
import {Database,ListOrdered,RotateCcw,Search as SearchIcon} from "lucide-react";
import {RequestReplay,useRequestReplay} from "@/components/simulator/RequestReplay";
import {buildFrames,writeFrames,costs,type Frame,createIndexLab,sizes,type Size,type Search} from "@/simulation/indexing";
import s from "./page.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US");
const keys=["summer","bay","missing"];
const slots=13;
const edges=[["index","table"]] as const;
type Lab=ReturnType<typeof createIndexLab>;
type Write=ReturnType<Lab["insert"]>;

function windowAt<T>(rows:T[],focus:number){
  const start=Math.max(0,Math.min(focus-5,rows.length-slots));
  return {start,end:Math.min(start+slots,rows.length),items:rows.slice(start,start+slots)};
}

export default function Indexing(){
  const [size,resize]=useState<Size>(12);
  const [version,reset]=useState(0);
  return <Experiment key={size+"-"+version} size={size} resize={resize} reset={()=>{resize(12);reset(version+1);}}/>;
}

function Experiment({size,resize,reset}:{size:Size;resize:(size:Size)=>void;reset:()=>void}){
  const [lab]=useState(()=>createIndexLab(size));
  const [view,show]=useState(()=>lab.view());
  const {rows,indexed}=view;
  const [frames,setFrames]=useState<Frame[]>([]);
  const [slow,slowDown]=useState(false);
  const [target,select]=useState("summer");
  const [search,setSearch]=useState<Search|null>(null);
  const [write,setWrite]=useState<Write|null>(null);
  const [past,save]=useState<Search|null>(null);
  const player=useRequestReplay(frames,slow?2200:search&&!indexed?750:1150);
  const {current:step,busy}=player;
  const board=useRef<HTMLElement>(null);
  useEffect(()=>{
    const rect=board.current?.getBoundingClientRect();
    if(frames.length&&rect&&(rect.top<0||rect.bottom>window.innerHeight))
      board.current?.scrollIntoView({block:"start"});
  },[frames]);
  const directory=step?.entries??view.directory;
  const scanned=step?.node==="table"&&!indexed&&search;
  const pointer=step?.node==="index"?step:search?.steps.at(-2);
  const linked=pointer?.found?directory[pointer.position]?.row:undefined;
  const focus=linked??step?.focusRow??(search&&step?.node==="table"?step.position:undefined);
  const table=windowAt(rows,focus??0);
  const index=windowAt(directory,pointer?.position??0);
  const finished=!!search&&!busy;
  const narrowing=pointer&&!!search&&!pointer.found;
  const earlier=narrowing&&target<(directory[pointer.position]?.key??"");
  const low=narrowing?(earlier?pointer.low:pointer.position+1):linked!==undefined?pointer!.position:0;
  const high=narrowing?(earlier?pointer.position:pointer.high):linked!==undefined?low+1:directory.length;
  const cost=useMemo(()=>costs(rows,target),[rows,target]);
  const extra=rows.length-size;
  const newKey=extra?"spring-"+(extra+1):"spring";
  const range=(start:number,end:number,count:number)=>fmt(start+1)+"–"+fmt(end)+" of "+fmt(count);

  function find(){
    setWrite(null);
    const result=lab.find(target);
    setSearch(result);
    setFrames(result.steps);
    player.start();
  }
  function toggle(){
    if(search)save(search);
    setSearch(null);
    setWrite(null);
    const next=lab.useIndex(!indexed);
    show(next);
    setFrames(indexed?[]:buildFrames(next));
    if(!indexed)player.start();
  }
  function insert(){
    const result=lab.insert(newKey);
    setWrite(result);
    setFrames(writeFrames(view,result));
    player.start();
    show(lab.view());
    select(newKey);
    setSearch(null);
    save(null);
  }
  const scan=indexed?past:search;
  const lookup=indexed?search:past;
  const comparison=finished&&scan&&!scan.indexed&&lookup?.indexed&&scan.target===lookup.target;
  function insight(){
    if(busy)return step.label;
    if(write)return indexed?
      <>Saved <b>/{write.key}</b> in row {fmt(write.row+1)}. Finding its place in the index took {write.comparisons} comparisons. We added one pointer and shifted {fmt(write.moved)} entries. Try finding the new link.</>:
      <>Saved <b>/{write.key}</b> in row {fmt(write.row+1)}. No index to maintain. Add an index and insert another link to see the extra work.</>;
    if(!step||!search)return indexed?
      <>The index is a sorted list of short codes and row numbers. The table stayed in its original order. Find <b>/{target}</b> to try it.</>:
      <>Start with <b>Find /{target}</b>. Without an index, the database checks one row at a time.{size>12&&" Long scans play in batches."}</>;
    if(comparison)return <><b>{fmt(scan.comparisons)} table checks vs {fmt(lookup.comparisons)} index checks.</b> {scan.comparisons<lookup.comparisons?
      "The scan got lucky. The record was near the start. Try /summer.":
      !search.value?"Both searches agree the link is missing. The index ruled it out without reading a table row.":
      "Both found the same destination. The index used extra storage to avoid scanning the table."}</>;
    if(!indexed)return <>{search.value?"Found it in row "+fmt(search.reads)+".":"No match after checking every row."} <b>Add index</b> and repeat the same search.</>;
    return <>{step.label} Remove the index to compare a scan, or insert a link to see what the index costs.</>;
  }
  return <div className={s.page}>
    <Link href="/roadmap#concept-8">← Roadmap</Link> <small> / Data &amp; storage · 08</small>
    <h1>Database indexing</h1>
    <p>There’s no cached copy of <b>sf.test/summer</b>. How does the database find <b>example.com/beach</b> among thousands of links?</p>
    <section ref={board} className={s.board}>
      <div className={s.toolbar}>
        <button className={s.primary} disabled={busy} onClick={find}><SearchIcon size={16}/> Find /{target}</button>
        <button disabled={busy} aria-pressed={indexed} onClick={toggle}>{indexed?"Remove index":"Add index"}</button>
        <label>Table size <select disabled={busy} value={size} onChange={e=>resize(Number(e.target.value) as Size)}>
          {sizes.map(n=><option key={n} value={n}>{fmt(n)} links</option>)}
        </select></label>
        <button onClick={reset}><RotateCcw size={14}/> Reset</button>
      </div>
      {frames.length>0&&<div className={s.toolbar}>{player.controls}
        <button aria-pressed={slow} onClick={()=>slowDown(!slow)}>½ speed</button>
        {finished&&<b>{search.value?"302 → "+search.value.replace("https://",""):"404 · Link not found"}</b>}
      </div>}
      <div className={s.note} role="status">{insight()}</div>
      <RequestReplay key={linked??"idle"} motion={player} edges={edges} className={s.scene}>
        
        <article>
          <h2><Database size={18}/> Link table <small>{range(table.start,table.end,rows.length)}</small></h2>
          <div className={s.grid}>
            <div className={s.head}><span>Row</span><span>Code</span><span>Destination · example.com</span></div>
            {table.items.map(({key,value},offset)=>{
              const i=offset+table.start;
              return <div key={key} data-current={focus===i}
                data-out={!!scanned&&step.position>i}>
                <small>#{fmt(i+1)}</small><span>/{key}</span><span title={value}>{value.replace("https://example.com","")}</span>
                {linked===i&&<i data-node="table"/>}
              </div>;
            })}
          </div>
        </article>
        <article>
          <h2><ListOrdered size={18}/> Sorted index <small>{indexed?directory.length?range(index.start,index.end,directory.length):"Building…":"Off"}</small></h2>
          {!indexed?<div className={s.empty}>
            <ListOrdered size={30}/><b>No shortcut yet</b>
            <p>Imagine looking up a name in an unsorted list. How many rows will you check before finding /{target}?</p>
          </div>:<>
            <div className={s.grid}>
              <div className={s.head}><span>Slot</span><span>Code</span><span>Table row</span></div>
              {index.items.map((entry,offset)=>{
                const i=index.start+offset;
                return <div key={entry?.key??"gap"} data-current={pointer?.position===i}
                  data-out={!!search&&(i<low||i>=high)&&pointer?.position!==i}>
                  <small>{fmt(i+1)}</small><span>{entry?"/"+entry.key:"Open slot"}</span>
                  <small>{entry?"→ #"+fmt(entry.row+1):"↓"}</small>
                  {linked!==undefined&&pointer?.position===i&&<i data-node="index"/>}
                </div>;
              })}
            </div>
            <div className={s.range} aria-hidden="true">
              {high>low&&<i style={{left:100*low/directory.length+"%",width:100*(high-low)/directory.length+"%"}}/>}
            </div>
            <small>{linked!==undefined?"Match → table row "+fmt(linked+1):narrowing?
              fmt(pointer.high-pointer.low)+" candidates → "+fmt(high-low)+" left after this check":"Each arrow points to a table row."}</small>
          </>}
        </article>
      </RequestReplay>
      <div className={s.metrics}>
        <div>Key comparisons<b>{step?fmt(step.comparisons):"—"}</b></div>
        {write?<div>Entries shifted<b>{fmt(step?.shifted??0)}</b></div>:<div>Table rows read<b>{step?fmt(step.reads):"—"}</b></div>}
        <div>Extra index entries<b>{fmt(directory.length-(step?.shifted&&busy?1:0))}</b></div>
      </div>
    </section>
    <section className={s.panel}>
      <h2>What if the link is first, missing or new?</h2>
      <div className={s.options}>
        <label>Short code <select disabled={busy} value={target} onChange={e=>{
          setFrames([]);select(e.target.value);setSearch(null);setWrite(null);save(null);
        }}>
          {[...keys,...rows.slice(size).map(row=>row.key)].map(key=><option key={key} value={key}>/{key}</option>)}
        </select></label>
        <button disabled={busy} onClick={insert}>Insert /{newKey}</button>
      </div>
      <p>Try /bay in the first row, or /missing. Insert a link to see what changes on a write. Changing table size starts a fresh example.</p>
    </section>
    {!busy&&(search||write)&&<section className={s.panel}>
      <h2>What does the shortcut cost?</h2>
      <div className={s.compare}>
        <span>Same {fmt(rows.length)} links</span><b>Scan</b><b>With index</b>
        <span>Check /{target}</span><span>{fmt(cost.scan)} {cost.scan===1?"code":"codes"}</span><span>{cost.checks} {cost.checks===1?"code":"codes"}</span>
        <span>Rows read</span><span>{fmt(cost.scan)}</span><span>{cost.reads}</span>
        {write&&<><span>Insert /{target}</span><span>1 new row</span><span>1 new row + 1 pointer<br/>{cost.writeChecks} checks · {fmt(cost.moves)} shifts</span></>}
      </div>
      <div className={s.bytes}><span style={{width:100*cost.table/(cost.table+cost.extra)+"%"}}/></div>
      <p>Table · {fmt(cost.table)} bytes <b> + Index · {fmt(cost.extra)} bytes ({Math.round(100*cost.extra/cost.table)}% extra storage)</b></p>
      <small>Estimate using UTF-8 text and 4 bytes per row number, excluding database overhead. {write?"Shifts are specific to this sorted array.":"Insert a link to compare write work."}</small>
    </section>}
    <p><b>A cache</b> can skip the database by keeping a copy of the answer. <b>An index</b> helps the database find the row that holds it.</p>
    <details><summary>How does the index skip so much work?</summary>
      <p>Binary search checks the middle of a sorted list. If your code comes later alphabetically, everything through the middle can be ruled out. Repeat until you find its row number or run out of candidates.</p>
      <p>This lesson uses a sorted array. Inserting in the middle shifts entries. Many real databases use trees with different maintenance costs. Counts measure work in this model, not disk reads or elapsed time.</p>
      <p>The cache from the earlier experiment can answer directly. This index points to the row that holds the answer. Keeping those pointers costs space and work on writes.</p>
    </details>
    <nav><Link href="/experiments/backpressure">← Rate limiting &amp; backpressure</Link><Link href="/experiments/replication">Replication →</Link></nav>
  </div>;
}
