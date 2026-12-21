export function simulate(clicks: number, repeated: number, cache: boolean, capacity: number, merge = false) {
  // One second, one popular link. All other links are distinct.
  const hits = cache && !merge ? repeated : 0;
  const joined = merge ? Math.max(0, repeated - 1) : 0;
  const reads = clicks - hits - joined;
  const waiting = Math.max(0, reads - capacity);
  return { clicks, hits, joined, reads, capacity, waiting, served: clicks - waiting };
}

export const emptyFlow = {
  front: 0, db: 0, arrivals: 0, completed: 0, hits: 0, reads: 0, served: 0,
  loads: [0, 0, 0], saved: [0, 0, 0],
};

export const perServer = 1500;
export const ticks = 4;

// One quarter-second. Round robin dispatch, then cache-aside, then FIFO reads.
// Existing database work stays in that queue even when the cache is connected.
export function advance(prev: typeof emptyFlow, rate: number, servers: number,
  connected: boolean[], popular: number, capacity: number) {
  const arrivals = rate / ticks;
  const offered = prev.front + arrivals;
  const admitted = Math.min(offered, servers * perServer / ticks);
  const loads = connected.map((_, i) => i < servers
    ? Math.floor(admitted / servers) + Number(i < admitted % servers) : 0);
  const saved = loads.map((load, i) => connected[i] ? Math.round(load * popular / 100) : 0);
  const hits = saved.reduce((a,b) => a+b, 0);
  const reads = admitted - hits;
  const served = Math.min(prev.db + reads, capacity / ticks);
  return {
    front: offered - admitted, db: prev.db + reads - served,
    arrivals: prev.arrivals + arrivals, completed: prev.completed + hits + served,
    loads, saved, hits, reads, served,
  };
}
