import type {Challenge,Request} from "./types";

export type Pattern="steady"|"spike"|"growth";
export type Mix={pattern:Pattern;reads:number;hot:string};
export const standard:Mix={pattern:"steady",reads:95,hot:""};
export function validMix(m?:Mix):m is Mix{
  return !!m&&["steady","spike","growth"].includes(m.pattern)&&Number.isInteger(m.reads)&&
    m.reads>=0&&m.reads<=100&&typeof m.hot==="string";
}

// Repeating spikes and a stepped ramp keep a five-second comparison meaningful.
export function multiplier(pattern:Pattern,ms:number){
  if(pattern==="spike")return ms%10000>=2000&&ms%10000<4000?3:1;
  if(pattern==="growth")return 1+Math.min(4,Math.floor(ms/1000))/2;
  return 1;
}

export type Adapter={
  read:(key:string)=>Request;
  write:(source:string,i:number)=>Request;
};

export function customLoad(m:Mix,adapter:Adapter){
  if(!validMix(m))throw Error("Invalid traffic mix");
  return {
    name:"Custom · "+m.pattern+" · "+m.reads+"% reads",
    description:"Reads rotate over available keys. Empty stores start with writes."+ (m.hot?" 80% of reads target /"+m.hot+" when available.":""),
    factor:(ms:number)=>multiplier(m.pattern,ms),
    generate(i:number,source:string,keys:readonly string[]){
      const before=Math.floor(i*m.reads/100);
      if(!keys.length||Math.floor((i+1)*m.reads/100)===before)return adapter.write(source,i);
      if(m.hot&&keys.length>1&&keys.includes(m.hot)){
        if(before%5!==4)return adapter.read(m.hot);
        const other=Math.floor(before/5)%(keys.length-1);
        return adapter.read(keys[other+(other>=keys.indexOf(m.hot)?1:0)]);
      }
      return adapter.read(keys[before%keys.length]);
    }
  };
}

export function withLoad(c:Challenge,m:Mix,adapter?:Adapter):Challenge{
  return adapter?{...c,workloads:[...c.workloads??[],customLoad(m,adapter)]}:c;
}
