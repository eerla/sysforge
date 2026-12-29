import {createRun, initial, type Frame, type Stage} from "./bottlenecks.ts";

export const surge=1200;
export const upgrade=2500;
export type Move="surge"|Stage;
export type Demo={frame:Frame; remaining:number; before?:Frame};

export function startDemo(){
  const run=createRun();
  const demo:Demo={frame:run.tick(),remaining:0};
  return {run,demo};
}

export function recovered(f:Frame){
  return f.config.rate===surge && f.replies===surge && f.app.waiting+f.db.waiting===0 && f.errors===0;
}

// Each frame is one simulated second. Freeze a growing queue for the learner's decision.
export function advance(run:ReturnType<typeof createRun>, state:Demo, move?:Move):Demo{
  const {frame,remaining,before}=state;
  if(move){
    if(remaining || recovered(frame))return state;
    if(move==="surge"){
      if(frame.config.rate!==initial.rate)return state;
      run.edit({...frame.config,rate:surge});
    }else{
      if(frame.config.rate!==surge || frame.config[move]===upgrade)return state;
      run.edit({...frame.config,[move]:upgrade});
    }
  }else if(!remaining)return state;
  const next=run.tick();
  const duration=move==="surge"?5:move==="db"?3:move==="app"?10:remaining;
  return {
    frame:next,
    remaining:recovered(next)?0:duration-1,
    before:move==="app"?frame:before,
  };
}
