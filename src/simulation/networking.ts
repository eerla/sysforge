export type Fault="none"|"dns"|"offline"|"certificate"|"app";
export const stages=["Find address","Connect","Secure","Ask the app","Get a reply"] as const;
export type Hop={
  stage:number;
  direction:"lookup"|"answer"|"handshake"|"send"|"return"|"stop";
  title:string;
  explanation:string;
  detail:string;
  failed?:boolean;
  status?:302|404|500;
};
const links=new Map([["summer","https://example.com/beach"],["winter","https://example.com/snow"]]);

export type Reuse="fresh"|"address"|"connection";
// Only the optional same-site example reuses a successful setup. A fault
// experiment always starts fresh so every prerequisite is tested.
export function visitSteps(code:string,fault:Fault,reuse:Reuse){
  const fresh=traceVisit(code,fault);
  const skip=fault!=="none"?0:reuse==="connection"?3:reuse==="address"?1:0;
  return fresh.filter(h=>h.stage>=skip);
}

// A fresh browser visit, with separate DNS and origin exchanges. Stop at
// the first failed prerequisite. Only HTTP replies carry a status code.
export function traceVisit(code:string,fault:Fault):Hop[]{
  const steps:Hop[]=[{stage:0,direction:"lookup",title:"Where is sf.test?",
    explanation:"The browser asks a name lookup service (DNS) for the site’s address. The short code stays in the browser.",
    detail:"Address for sf.test?"}];
  if(fault==="dns") return [...steps,{stage:0,direction:"answer",failed:true,title:"The name has no address",
    explanation:"DNS couldn’t find sf.test. The browser never reached the server, so there’s no HTTP status. Restore the name record and try again.",detail:"Name not found"}];
  steps.push({stage:0,direction:"answer",title:"The browser gets an address",
    explanation:"The IP address is like a phone number for the server. Now the browser knows where to connect. DNS has finished its job.",detail:"192.0.2.10"});
  if(fault==="offline") return [...steps,{stage:1,direction:"stop",failed:true,title:"Nobody answered",
    explanation:"The browser knows the address, but the server didn’t answer the connection attempt. No web request reached the app. Bring the server back online.",detail:"Connection timed out"}];
  steps.push({stage:1,direction:"handshake",title:"The server answers",
    explanation:"Like a call being answered, both sides confirm they can communicate. TCP keeps the data in order. The browser hasn’t sent the code yet.",detail:"TCP connection ready"});
  if(fault==="certificate") return [...steps,{stage:2,direction:"handshake",failed:true,title:"The browser stops before sending the code",
    explanation:"The server answered, but its certificate belongs to another site. The browser can’t verify sf.test. Fix the certificate to continue safely.",detail:"Certificate name mismatch"}];
  steps.push({stage:2,direction:"handshake",title:"The browser verifies the site",
    explanation:"The browser checks the site’s digital ID (certificate). TLS protects the conversation so eavesdroppers can’t read the code or the reply.",detail:"Secure connection ready"},
    {stage:3,direction:"send",title:"The app receives the short code",
      explanation:"HTTP is the language of web requests and replies. GET asks for the link at /"+code+". The app now looks up that code.",detail:"GET /"+code});
  const destination=links.get(code);
  if(fault==="app") steps.push({stage:4,direction:"return",status:500,failed:true,title:"The app hit an error",
    explanation:"The connection worked and the app received your request. Its lookup failed internally. Fix the app and retry the same code.",detail:"500 · Internal server error"});
  else if(!destination) steps.push({stage:4,direction:"return",status:404,failed:true,title:"The site works, but this link is missing",
    explanation:"The app received /"+code+" and couldn’t find it. Changing DNS won’t help. Try /summer or /winter on the same site.",detail:"404 · Not found"});
  else steps.push({stage:4,direction:"return",status:302,title:"The browser gets a new destination",
    explanation:"The app found /"+code+". A 302 redirect tells the browser where to go next. Opening that address would start another request. We stop here.",detail:"302 · "+destination});
  return steps;
}
