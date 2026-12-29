import type {Quota,QuotaDecision} from "./quota";
export type Kind = "traffic" | "balancer" | "app" | "cache" | "database" | "queue" | "worker" | "limiter" | "object" | "scheduler";
export type Settings = {
  capacity: number;
  delayMs: number;
  queueLimit: number;
  entries?: number;
  ttlMs?: number;
  maxAttempts?:number;
  retryMs?:number;
  limit?:number;
  windowMs?:number;
  burst?:number;
  gapMs?:number;
};
export type Instance = {
  pair?:import("./databaseGroups").Pair;
  id: string;
  type: Kind;
  config?: Partial<Settings>;
  seed?: Record<string,string>;
  userKeys?: readonly string[];
};
export type Fault = "temporary"|"permanent"|"lost-ack";
export type Request = { bytes?:number; parent?:string; depth?:number; ttlMs?:number; type: string; strategy?: string; key: string; value?: string; fault?:Fault; awaitWork?: boolean };
export type Origin = "Sample" | "You" | "Traffic";
export type Call = { bytes?:number; expires?:number; origin?:Origin; via?: string; target: Kind; action: "schedule" | "claim" | "get" | "put" | "insert" | "update" | "delete" | "enqueue" | "consume" | "check"; key: string; value?: string };
export type Schedule = {
  once?:boolean;
  stopMs:number; endMs:number;
  rate?:(kind:Kind,ms:number)=>number;
  emit?:(ms:number)=>boolean;
  outage?:{kind:Kind;start:number;end:number};
};
type Generate = (sequence:number,source:string,keys:readonly string[])=>Request;
export type Result = { ok: true; value?: string } | { ok: false; reason: string };
export type Workflow = Generator<Call, Result, string | undefined>;
export interface Challenge {
  databasePairs?:boolean;
  costs?:boolean;
  id: string;
  name: string;
  description: string;
  difficulty: string;
  available: Kind[];
  nodes: Instance[];
  edges: [string,string][];
  requestTypes: string[];
  schedule?:Schedule;
  workloads?: {receiverKey?:import("./broker").ReceiverKey;name:string; description:string; generate:Generate;factor?:(elapsedMs:number)=>number;schedule?:Schedule}[];
  storage?:Partial<Record<Kind,StorageModel>>;
  followups?:(request:Request)=>Request[];
  generate: Generate;
  workflow: (request: Request, connected: (kind: Kind) => boolean, peers: (dependency:Kind, shared:Kind)=>string[], now:()=>number) => Workflow;
  goals: { durationMs: number; successFraction: number; p95Ms: number };
}

export type Metrics = {
  received: number; started: number; finished: number; rejected: number;
  hits: number; misses: number; evictions: number; peakQueue: number;
};
export type StorageModel={capacityMiB:number;transferMiBps:number;costPerGiB:number};
export type Context = {
  storage?:StorageModel;
  quota?:Quota;
  targets: string[];
  healthy: (id: string) => boolean;
  outstanding?: (id:string)=>number;
  call?: Call;
  now: number;
  config: Settings;
  metrics: Metrics;
  store: Map<string,{ bytes?:number; value: string; expires: number; origin:Origin }>;
  cursor: number;
};
export type Decision =
  | { route: string }
  | { startWorkflow: true }
  | { enqueue:true }
  | { consume:true }
  | { reply: string | undefined; check?:QuotaDecision }
  | { error: string };
export type ComponentGuide = {
  purpose:string;
  without:string;
  scaling:string;
  tradeoff:string;
  example:string;
  experiment:string;
  settings:{[K in keyof Settings]:{label:string;help:string}};
};
export type Component = {
  guide:ComponentGuide;
  label: string;
  category: string;
  defaults: Settings;
  outputs: Kind[];
  process: (context: Context) => Decision;
};
export type Registry = Record<Kind,Component>;
