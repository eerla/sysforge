import type {Context} from "./types";

export type Pair={peer:string;mode:"replica"|"shard";lagMs?:number;primaryOnly?:boolean};
type Store=Context["store"];
type Row=Store extends Map<string,infer T>?T:never;
type Member={id:string;kind:string;store:Store;online:boolean;inputs:string[];pair?:Pair};
type Copy={key:string;row?:Row;due:number};
export function shardIndex(key:string){
  let sum=0;
  for(const char of key)sum+=char.charCodeAt(0);
  return sum%2;
}

// A group is an explicit pair of real database nodes with identical app connections.
export function validatePairs(nodes:Map<string,Member>){
  const used=new Set<string>();
  for(const n of nodes.values()){
    const p=n.pair;
    if(!p)continue;
    const other=nodes.get(p.peer);
    if(n.kind!=="database"||other?.kind!=="database"||other===n||used.has(n.id)||used.has(other.id)||
      !["shard","replica"].includes(p.mode)||![1000,3000,5000].includes(p.lagMs??3000))
      throw Error("Invalid database pair");
    if(n.inputs.length!==other.inputs.length||n.inputs.some(id=>!other.inputs.includes(id)))
      throw Error("Connect the same apps to both databases.");
    used.add(n.id);used.add(other.id);
  }
}

export function databaseGroups(nodes:Map<string,Member>){
  const changes=new Map<string,Copy[]>();
  const turns=new Map<string,number>();
  const parents=new Map<string,string>();
  function arrange(root:Member,peer:Member,mode:Pair["mode"]){
    if(mode==="replica"){
      peer.store.clear();
      for(const [key,row] of root.store)peer.store.set(key,row);
    }else{
      for(const [key,row] of root.store)if(shardIndex(key)){
        peer.store.set(key,row);
        root.store.delete(key);
      }
    }
  }
  function index(){
    parents.clear();
    for(const n of nodes.values())if(n.pair)parents.set(n.pair.peer,n.id);
  }
  function merge(root:Member,peer:Member){
    for(const [key,row] of peer.store){
      if(root.store.has(key))throw Error("Duplicate shard key "+key);
      root.store.set(key,row);
    }
    peer.store.clear();
  }
  for(const n of nodes.values())if(n.pair){
    const peer=nodes.get(n.pair.peer)!;
    if(n.pair.mode==="shard")merge(n,peer);
    arrange(n,peer,n.pair.mode);
  }
  index();
  function migrate(next:Map<string,Member>,busy:boolean){
    const changed=[...new Set([...nodes.keys(),...next.keys()])].filter(id=>{
      const a=nodes.get(id)?.pair,b=next.get(id)?.pair;
      return a?.mode!==b?.mode||a?.peer!==b?.peer;
    });
    for(const id of changed){
      const root=nodes.get(id),old=root?.pair,pair=next.get(id)?.pair;
      if(busy)throw Error("Pause traffic and drain outstanding requests before moving records.");
      if(old&&!next.has(id))throw Error("Merge the databases before removing the primary.");
      if(root&&!root.online||old&&!nodes.get(old.peer)?.online)throw Error("Bring both databases online first.");
      if(pair&&pair.peer!==old?.peer&&nodes.has(pair.peer))throw Error("Create a new database for this pair.");
    }
    for(const id of changed){
      const root=nodes.get(id)??next.get(id)!;
      const old=root.pair,pair=next.get(id)?.pair;
      if(old){
        const peer=nodes.get(old.peer)!;
        if(old.mode==="shard")merge(root,peer);
        else peer.store.clear();
        changes.delete(peer.id);
      }
      turns.delete(id);
      if(pair)arrange(root,nodes.get(pair.peer)??next.get(pair.peer)!,pair.mode);
    }
  }
  function route(id:string,key:string,read:boolean){
    const root=nodes.get(parents.get(id)??id)!;
    const pair=root.pair;
    if(!pair)return id;
    if(pair.mode==="shard")return shardIndex(key)?pair.peer:root.id;
    if(!read||pair.primaryOnly||!nodes.get(pair.peer)!.online)return root.id;
    if(!root.online)return pair.peer;
    const turn=turns.get(root.id)??0;
    turns.set(root.id,turn+1);
    return turn%2?pair.peer:root.id;
  }
  function publish(root:Member,key:string,now:number){
    const p=root.pair;
    if(p?.mode!=="replica")return;
    const queue=changes.get(p.peer)??[];
    queue.push({key,row:root.store.get(key),due:Math.max(now+(p.lagMs??3000),queue.at(-1)?.due??0)});
    changes.set(p.peer,queue);
  }
  function apply(n:Member,now:number,slots:number){
    const queue=changes.get(n.id);
    if(!queue)return 0;
    let count=0;
    while(count<slots&&queue[count]?.due<=now){
      const {key,row}=queue[count++];
      if(row)n.store.set(key,row);
      else n.store.delete(key);
    }
    if(count)queue.splice(0,count);
    if(!queue.length)changes.delete(n.id);
    return count;
  }
  function status(n:Member,now:number){
    const parent=parents.get(n.id);
    const pair=n.pair??(parent?nodes.get(parent)?.pair:undefined);
    if(!pair)return;
    const queue=changes.get(pair.peer);
    return {primary:parent??n.id,role:pair.mode==="shard"?(parent?"Shard B":"Shard A"):(parent?"Read replica":"Primary"),
      records:n.store.size,pending:queue?.length??0,remaining:queue?Math.max(0,queue[0].due-now):0};
  }
  function isReplica(id:string){
    const parent=parents.get(id);
    return parent!==undefined&&nodes.get(parent)?.pair?.mode==="replica";
  }
  return {route,publish,apply,status,migrate,index,isReplica,changes};
}
