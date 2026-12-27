import type {Hop} from "@/simulation/networking";

export const guide={
  Browser:["Browser","You’re the caller. You choose whom to call and what to ask.","Your browser reads the link, finds the server and shows you its reply. It can also follow a redirect by making a new request.","Change /summer to /winter. Which part of the link stays the same?"],
  DNS:["DNS · Domain Name System","Look up a name in your contacts to find a phone number.","You remember sf.test. The network needs an address to deliver data. DNS looks up the name without needing the /summer path.","Remove the DNS record. Can the browser still reach the server on a fresh visit?"],
  IP:["IP · Internet Protocol address","The number you dial tells the phone network where to send your call.","192.0.2.10 is the example network address for sf.test. The browser uses it to contact the server. Several site names can share an address.","Try a different code. Does the address change?"],
  TCP:["TCP · Transmission Control Protocol","Dial the number and wait for the other end to answer.","Both ends confirm they can communicate. TCP puts arriving data in order and resends missing pieces so the app gets a reliable stream of data.","Take the server offline. Does knowing its address guarantee an answer?"],
  TLS:["TLS · Transport Layer Security","Check who answered and make the conversation private.","A certificate is a digital ID for a site. The browser checks that it trusts the ID and that it names sf.test. Encryption hides the request and reply from people listening along the way.","Choose Wrong certificate. Does the browser send the short code?"],
  Server:["Web server","The person answering the phone can look up your question.","The server accepts the connection. The short-link app on it checks the requested code and prepares a reply. A working connection alone can’t guarantee the link exists.","Try /missing. Notice which part of the system knows that the code is missing."],
  HTTP:["HTTP · Hypertext Transfer Protocol","Ask a question using words both sides understand.","HTTP sets the rules for web requests and replies. GET /summer asks for the resource at that path. HTTPS means this exchange is protected by TLS.","Compare /summer and /winter. Watch when the server first learns the code."],
  Reply:["HTTP response · Status codes","Listen to the answer. Even “I couldn’t find it” is a reply.","A status code summarizes the answer. Here 302 gives a new address, 404 means the code is missing and 500 means the app had trouble. A failed connection produces no HTTP reply.","Compare /missing with a missing DNS record. Which one returns a status code?"]
};
export type Term=keyof typeof guide;
export const terms:Term[]=["DNS","TCP","TLS","HTTP","Reply"];

export function exchange(h:Hop){
  switch(h.direction){
    case "lookup":return "Browser → DNS · Where is sf.test?";
    case "answer":return "DNS → Browser · "+h.detail;
    case "stop":return "Browser → Server · Can we connect? No answer.";
    case "handshake":return h.stage===1?"Browser ⇄ Server · Can we connect? Yes.":
      h.failed?"Server → Browser · Certificate for a different site":"Browser ⇄ Server · Verify sf.test and agree on encryption";
    case "send":return "Browser → Server · "+h.detail;
    case "return":return "Server → Browser · HTTP "+h.detail.replace("302 · ","302 · Location: ");
  }
}
