import type {Instance,Kind} from "../../simulation/types";

const labels:Record<Kind,string>={
  traffic:"Visitors",app:"App",database:"Database",cache:"Cache",balancer:"Load balancer",
  queue:"Queue",worker:"Worker",scheduler:"Scheduler",object:"Object store",limiter:"Rate limiter",
};

export function guidedNames(nodes:Instance[],lab:string){
  const used=new Set(nodes.map(n=>n.id.toLowerCase()));
  const aliases=new Map<string,string>();
  function next(kind:Kind){
    const base=kind==="traffic" && lab!=="url-shortener"?"Traffic":labels[kind];
    let name=base;
    for(let i=2;used.has(name.toLowerCase());i++)name=base+" "+i;
    return name;
  }
  // Older drafts used the global insertion order (e.g. cache4). Keep their engine IDs.
  for(const {id,type} of nodes){
    if(!new RegExp("^"+type+"[0-9]+$").test(id))continue;
    const label=next(type);
    used.add(label.toLowerCase());
    aliases.set(id,label);
  }
  const display=(id:string)=>aliases.get(id)??id;
  const instruction=(text:string)=>aliases.size?text.replace(/\b[a-z]+[0-9]+\b/g,display):text;
  return {next,display,instruction};
}
