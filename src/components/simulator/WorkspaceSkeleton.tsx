import {Network} from "lucide-react";

export function WorkspaceSkeleton({title="lab"}:{title?:string}){
  return <section role="status" aria-busy="true" className="mx-auto w-full max-w-[1800px] p-4 text-sm text-slate-300">
    <div className="flex items-center justify-between gap-4">
      <span>Opening {title}…</span>
      <div aria-hidden className="h-8 w-32 rounded-lg bg-slate-800 motion-safe:animate-pulse"/>
    </div>
    <div aria-hidden className="my-4 space-y-3 rounded-xl border border-slate-800 bg-[#111927] p-5">
      <div className="h-3 w-28 rounded bg-teal-300/20"/>
      <div className="h-4 w-2/3 max-w-md rounded bg-slate-700"/>
    </div>
    <div aria-hidden className="grid min-h-[50dvh] place-items-center rounded-xl border border-slate-800 bg-[#0c111d]"
      style={{backgroundImage:"radial-gradient(#263548 1px, transparent 1px)",backgroundSize:"19px 19px"}}>
      <Network className="text-[#80ecd1] motion-safe:animate-pulse" size={36}/>
    </div>
  </section>;
}
