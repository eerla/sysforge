export type ResumePoint={mission:string;guided:boolean;profile:number;challenge?:string};

// A direct mission or Sandbox link wins over the last workspace.
export function resolveVisit(params:URLSearchParams,missions:string[],saved?:ResumePoint){
  const explicit=missions.indexOf(params.get("mission")??"");
  const index=explicit>=0?explicit:Math.max(0,missions.indexOf(saved?.mission??""));
  const guided=params.get("mode")==="sandbox"?false:explicit>=0 || params.get("mode")==="guided" || saved?.guided!==false;
  return {index,guided,profile:explicit>=0 && missions[index]!==saved?.mission?0:saved?.profile??0};
}

export function draftKey(id:string){
  return "sysforge.playground."+id+".draft.v1";
}

// Scenarios can share a graph while running different workload profiles.
export function scenarioKey(course:string,workspace:string){
  return draftKey(course)+".layout."+workspace;
}

export function workspaceUrl(url:URL,point:ResumePoint){
  const next=new URL(url);
  next.searchParams.set("mission",point.mission);
  if(point.guided) next.searchParams.delete("mode");
  else next.searchParams.set("mode","sandbox");
  return next.pathname+next.search+next.hash;
}

export const lastLabKey="sysforge.lastLab.v1";
