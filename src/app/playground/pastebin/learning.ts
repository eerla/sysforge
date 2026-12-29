import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
const check:Check=(i,{stats},facts,event)=>{
  if(!event) return false;
  const {request,trace}=event;
  const {key}=request;
  if(request.type==="create" && trace.result?.ok) facts[key]=String(request.bytes??0);
  if(i===0){
    if(request.type==="open" && trace.result?.ok && Number(facts[key])<50*1048576) facts.smallRead="yes";
    if(request.type==="create" && (request.bytes??0)>=50*1048576 && trace.result?.ok===false &&
      trace.result.reason.endsWith("/storage-full")){
      facts.largeRejected="yes";
      facts.inspectNode=trace.result.reason.slice(0,-"/storage-full".length);
    }
    return !!facts.smallRead && !!facts.largeRejected;
  }
  if(request.type!=="open" || !Object.hasOwn(facts,key)) return false;
  if(i===1) return !!trace.result?.ok && Number(facts[key])>=50*1048576 &&
    ["database","object"].every(kind=>trace.steps.some(s=>s.kind===kind && s.action==="hit"));
  if(trace.result?.ok && trace.steps.some(h=>h.kind==="cache" && h.action==="hit")){
    const left=trace.steps.at(-1)?.storage?.find(r=>r.kind==="database" && r.value!==undefined)?.remainingMs;
    if(left!=null) facts["deadline-"+key]=String(stats.elapsedMs+left);
  }
  const hit=trace.steps.find(h=>h.kind==="cache" && h.action==="hit");
  if(hit && trace.result?.ok)facts["served-"+key]=hit.node;
  if(facts["served-"+key])facts.inspectNode=facts["served-"+key];
  return trace.result?.ok===false && trace.result.reason==="unknown-paste" && stats.elapsedMs>=Number(facts["deadline-"+key]);
};

export const learning=scenarios("pastebin","Paste editor",[
  {id:"Save",startInPanel:true,title:"Storage budgets",concept:"lessonSave",
    investigate:f=>f.smallRead?"That size fits. Which larger payload might exceed the available space?":f.largeRejected?"The write failed. Can you save and reopen a smaller paste?":"Choose a payload in Paste editor. Can you save it and read it back?",
    inspectResult:{question:"One paste opened and another was rejected. Which store ran out of space?",hint:"Compare the failed payload with each store's space budget."},
    goal:"Find a paste that opens and one too large to save. What limits the size?",
    hints:["Where is the full text stored?","Inspect index after creating a small paste.","Choose Starter, create a small note and open it. Try 50 MiB afterwards."],
    lesson:"The small paste opened, but the large write exceeded the store’s budget."},
  {id:"Split",startInPanel:true,title:"Metadata and objects",concept:"lessonSplit",
    trial:{
      target:"object",locate:"Which component should hold the large body referenced by the index?",
      disconnect:["api","files"],
      prompt:"The app now separates metadata from the body. Will a 50 MiB dump open with the current wiring?",
      prediction:["Yes","No","Unsure"],
      investigate:"In the paste editor choose 50 MiB and Create paste. Follow the request and check which stores received data.",
      question:"What must the small index record contain to retrieve a large paste?",
      choices:["The entire file","A reference to its stored body","The file size alone"],correct:1,
      retry:"The index has only 16 MiB. Which information lets the app find the bytes elsewhere?",
      repair:"Check both storage paths. Create a 50 MiB paste, then open that same ID. Inspect the two storage meters.",
      reflection:"The index stayed small, but reads now depend on two stores. What happens if only the index survives?",
      recoveryHints:["Compare each store’s free space with the file size.","The application needs paths to both the pointer and the bytes.","Select api and Connect to files. Keep api → index. Create a 50 MiB dump and open the new ID."],
      evidence({stats},event){
        if(!event || !event.trace.result) return;
        const {request,trace:{result}}=event;
        if(request.type==="create" && (request.bytes??0)<50*1048576) return;
        if(!result?.ok) return request.type+" failed · "+(result?.reason.endsWith("missing-object")?"the body had no storage destination":result?.reason);
        const sizes=Object.values(stats.metrics).flatMap(({storage})=>{
          if(!storage) return [];
          const size=storage.bytes>=1048576?(storage.bytes/1048576).toFixed(2)+" MiB":storage.bytes+" B";
          return [storage.kind+" "+size];
        });
        return request.type+" succeeded · "+sizes.join(" · ");
      }
    },
    goal:"Save and open a 50 MiB dump using a small database record.",
    hints:["Which store should hold the bytes?","Compare the storage meters with the size of the dump.","The index holds a reference to the body. The app needs a connection to files."],
    lesson:"A small pointer in the database led to the full object."},
  {id:"Expire",startInPanel:true,title:"Shared deadlines",concept:"lessonExpire",
    investigate:f=>f.inspectNode?"A temporary copy answered. Advance past the deadline and try this ID again.":"Choose a lifetime and open the same paste twice. Which store answers the second read?",
    inspectResult:{question:"The same ID now returns 404. Which component answered the earlier read without fetching the body again?",hint:"Look for the temporary copy that answered without reading the index."},
    goal:"Can a cached paste outlive its original? Compare repeated reads before and after its deadline.",
    hints:["Do repeated reads extend the deadline?","Watch the remaining lifetime on all three copies.","Create a small 10 s paste, open twice, advance 10 s and open again."],
    lesson:"The warm copy expired with the original."}
],check);
