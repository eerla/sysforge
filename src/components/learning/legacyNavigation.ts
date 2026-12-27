// Old level numbers describe groups of lab missions, not concept levels.
const levelTargets=["url-shortener","url-shortener","url-shortener","notifications","intermediate","cases"];
export function legacyLabDestination(hash:string){
  const level=/^#level-([0-5])$/.exec(hash);
  if(level)return "/practice#"+levelTargets[Number(level[1])];
  if(["#intermediate","#cases","#previews","#archive"].includes(hash))return "/practice"+hash;
  return "/practice";
}
