"use client";

import {useLayoutEffect,useRef,useState,type ReactNode} from "react";

type Stop={node:string;label:string;error?:boolean;lostReply?:boolean};
type Player={index:number;playing:boolean;iteration:number};
const idle={index:0,playing:false,iteration:0};

// This cursor only consumes immutable presentation frames. It never runs the engine.
export function useRequestReplay<T extends Stop>(frames:T[],duration=750,autoplay=false,controlSuffix=""){
  const [cursor,set]=useState<Player>(()=>({...idle,playing:autoplay && typeof window!=="undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches}));
  const {index,playing,iteration}=cursor;
  const last=frames.length-1;
  const busy=index<last;
  const current=frames[index];
  const next=frames[index+1];
  function start(){set(old=>({...idle,playing:true,iteration:old.iteration+1}));}
  function seek(i:number){set({index:i,playing:false,iteration:iteration+1});}
  const elapsed=useRef(0);
  useLayoutEffect(()=>{elapsed.current=0;},[iteration,index]);
  useLayoutEffect(()=>{
    if(!playing||!busy)return;
    const begin=performance.now();
    const timer=setTimeout(()=>set(old=>old===cursor?{...old,index:index+1,playing:index+1<last}:old),
      Math.max(0,duration-elapsed.current));
    return ()=>{clearTimeout(timer);elapsed.current+=performance.now()-begin;};
  },[cursor,busy,playing,index,last,duration]);
  const controls=current&&<>
    {busy?<button onClick={()=>set({...cursor,playing:!playing})}>{playing?"Pause":"Play"}{controlSuffix}</button>:
      <button onClick={start}>Replay</button>}
    <button disabled={!index} onClick={()=>seek(index-1)}>Back</button>
    <button disabled={!busy} onClick={()=>seek(index+1)}>Step</button>
    {busy&&<button onClick={()=>seek(last)}>Finish</button>}
    <small>Step {index+1} of {frames.length} · Slow motion</small>
  </>;
  return {start,controls,busy,current,next,index,playing,iteration,duration};
}

type Point={x:number;y:number};
type Segment={a:string;b:string;start:Point;end:Point};
type Motion=Pick<ReturnType<typeof useRequestReplay>,"current"|"next"|"index"|"playing"|"iteration"|"duration">;

// The caller owns the responsive layout. Mark each endpoint with data-node.
export function RequestReplay({motion,edges,children,className}:{
  motion:Motion;edges:readonly (readonly [string,string])[];children:ReactNode;className:string
}){
  const root=useRef<HTMLDivElement>(null);
  const [lines,update]=useState<Segment[]>([]);
  useLayoutEffect(()=>{
    const parent=root.current!;
    const nodes=Array.from(parent.querySelectorAll<HTMLElement>("[data-node]"));
    function measure(){
      const box=parent.getBoundingClientRect();
      const rects=new Map(nodes.map(n=>[n.dataset.node,n.getBoundingClientRect()]));
      const center=(r:DOMRect)=>({x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2});
      // Start and end on the card borders, keeping text unobstructed.
      function border(r:DOMRect,other:DOMRect){
        const p=center(r),q=center(other);
        const t=0.5/Math.max(Math.abs(q.x-p.x)/r.width,Math.abs(q.y-p.y)/r.height,1);
        return {x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y)};
      }
      update(edges.flatMap(([a,b])=>{
        const x=rects.get(a),y=rects.get(b);
        return x&&y?[{a,b,start:border(x,y),end:border(y,x)}]:[];
      }));
    }
    const observer=new ResizeObserver(measure);
    [parent,...nodes].forEach(n=>observer.observe(n));
    measure();
    return ()=>observer.disconnect();
  },[edges]);
  const {current,next,index,playing,iteration,duration}=motion;
  return <div ref={root} className={className} style={{position:"relative"}}>
    <svg aria-hidden="true" width="100%" height="100%" style={{position:"absolute",inset:0,pointerEvents:"none"}}>
      {lines.map(({a,b,start,end})=>{
        const reverse=current?.node===b&&next?.node===a;
        const active=reverse||(current?.node===a&&next?.node===b);
        const from=reverse?end:start,to=reverse?start:end;
        const target=next?.lostReply?{x:(from.x+to.x)/2,y:(from.y+to.y)/2}:to;
        const color=current?.error||next?.error?"#ff9188":"#81e9ce";
        return <g key={a+"-"+b}>
          <line x1={from.x} y1={from.y} x2={to.x} y2={to.y}
            stroke={active?color:"#536783"} strokeWidth={active?2:1.5} strokeDasharray={active?undefined:"4 4"}/>
          {active&&<Packet key={iteration+"-"+index} {...{from,to:target,color,playing,duration}}/>}
        </g>;
      })}
    </svg>
    {children}
  </div>;
}

function Packet({from,to,color,playing,duration}:{from:Point;to:Point;color:string;playing:boolean;duration:number}){
  const ref=useRef<SVGCircleElement>(null);
  const animation=useRef<Animation|null>(null);
  useLayoutEffect(()=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const move=ref.current!.animate([{transform:"translate(0,0)",offset:0.22},
      {transform:"translate("+(to.x-from.x)+"px,"+(to.y-from.y)+"px)"}],{duration,fill:"both"});
    animation.current=move;
    return ()=>move.cancel();
  },[duration,from.x,from.y,to.x,to.y]);
  useLayoutEffect(()=>{
    if(playing)animation.current?.play();
    else animation.current?.pause();
  });
  return <circle ref={ref} cx={from.x} cy={from.y} r={6} fill={color} stroke="#0c121f" strokeWidth={2}/>;
}
