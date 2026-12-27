"use client";

import {useRef,useState} from "react";
import {components} from "@/simulation/components";
import type {Instance} from "@/simulation/types";
import {budgetLabel,budgetStatus,nodeUnits,provisionedUnits,units} from "@/simulation/costs";
import s from "./budget.module.css";

type Props={nodes:Instance[];offline:string[];limit?:number;setLimit:(limit?:number)=>void};

export function Budget({nodes,offline,limit,setLimit}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [draft,edit]=useState("");
  const cost=provisionedUnits(nodes,components);
  const active=budgetStatus(cost,limit);
  const preview=Number(draft)>0?Number(draft):undefined;
  const rows=nodes.filter(n=>n.type!=="traffic").map(n=>{
    const root=nodes.find(other=>other.pair?.peer===n.id);
    const mode=root?.pair?.mode??n.pair?.mode;
    const role=mode==="shard"?(root?"Shard B":"Shard A"):mode==="replica"?(root?"Read replica":"Primary"):components[n.type].label;
    return {n,role,amount:nodeUnits(n,components)};
  }).sort((a,b)=>b.amount-a.amount);
  return <>
    <button className={s.trigger} data-over={active&&!active.within} aria-haspopup="dialog"
      title="See costs and set a budget" onClick={()=>{
        edit(limit?.toString()??"");
        dialog.current?.showModal();
      }}>Cost {units(cost)}{limit?"/"+units(limit):" units"}{active&&!active.within?" · Over":""}</button>
    <dialog ref={dialog} className={s.dialog} aria-label="Infrastructure cost">
      <form onSubmit={e=>{
        e.preventDefault();
        setLimit(preview);
        dialog.current?.close();
      }}>
        <h2>Infrastructure cost</h2>
        <p>Try a 4-unit budget. Compare adding a cache with upgrading the database. Which keeps requests faster for the same cost?</p>
        <div className={s.list}>
          {rows.map(({n,role,amount})=><div key={n.id}>
            <span><strong>{n.id}</strong> · {role}{offline.includes(n.id)?" · offline":""}
              <small>{units(n.config?.capacity??components[n.type].defaults.capacity)}/s capacity</small>
            </span>
            <b>{units(amount)} {amount===1?"unit":"units"}</b>
          </div>)}
          {!rows.length&&<p>Add an app or database to see its cost.</p>}
        </div>
        <label>Budget in units (optional)
          <input type="number" step="0.01" min="0.01" placeholder="No limit" value={draft} onChange={e=>edit(e.target.value)}/>
        </label>
        <div className={s.total} data-over={preview!==undefined&&cost>preview} role="status">
          <strong>{units(cost)} units total</strong>
          {preview&&<b>{budgetLabel(cost,preview)}</b>}
        </div>
        {preview&&<div className={s.bar}><i style={{width:Math.min(100,cost/preview*100)+"%",background:cost>preview?"#ffc284":"#7be8ce"}}/></div>}
        <p>Traffic is free. Other components cost 1 unit each up to their default capacity. Double that capacity and the cost doubles. Offline nodes still count.</p>
        <small>These are practice units. Storage size and runtime are excluded. The budget applies to new resilience tests and comparisons. You can keep building over budget.</small>
        <div className={s.actions}>
          {limit!==undefined&&<button type="button" onClick={()=>{setLimit(undefined);dialog.current?.close()}}>Remove budget</button>}
          <button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
          <button type="submit">Apply budget</button>
        </div>
      </form>
    </dialog>
  </>;
}

export function CostPreview({node,total,limit}:{node:Instance;total:number;limit?:number}){
  const [capacity,set]=useState(node.config?.capacity??components[node.type].defaults.capacity);
  const price=nodeUnits({...node,config:{capacity}},components);
  const next=Number((total-nodeUnits(node,components)+price).toFixed(9));
  return <>
    <label>Capacity / sec
      <input name="capacity" type="number" required min="0" max="20000" defaultValue={capacity}
        onChange={e=>set(Number(e.target.value)||0)}/>
    </label>
    <small className={s.preview} data-over={limit!==undefined&&next>limit}>
      {units(price)} {price===1?"unit":"units"} for this node · {units(next)} total{limit?" · "+budgetLabel(next,limit):""}
    </small>
  </>;
}
