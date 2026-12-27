import type {Instance,Registry} from "./types";

// Relative capacity units, independent of utilization and elapsed simulation time.
export function nodeUnits(node:Instance,registry:Registry){
  if(node.type==="traffic")return 0;
  const base=registry[node.type].defaults.capacity;
  return Math.max(1,(node.config?.capacity??base)/base);
}

export function provisionedUnits(nodes:Instance[],registry:Registry){
  return Number(nodes.reduce((sum,n)=>sum+nodeUnits(n,registry),0).toFixed(9));
}

export function validBudget(value:unknown):value is number{
  return typeof value==="number"&&Number.isFinite(value)&&value>0;
}

export function budgetStatus(cost:number,limit?:number){
  if(limit===undefined)return undefined;
  if(!validBudget(limit))throw Error("Enter a positive budget.");
  const balance=Number((limit-cost).toFixed(9));
  return {limit,balance,within:balance>=0};
}

export function units(value:number){
  return value.toLocaleString("en-US",{maximumFractionDigits:4});
}

export function budgetLabel(cost:number,limit?:number){
  const status=budgetStatus(cost,limit);
  if(!status)return units(cost)+" units";
  if(status.balance===0)return "At budget";
  const difference=Math.abs(status.balance);
  return (difference<0.0001?"<0.0001":units(difference))+(difference===1?" unit":" units")+(status.within?" left":" over");
}
