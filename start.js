// States that stations have after their head start. The build works them out and puts them into the page
// (see build.cjs). Without a build the list is empty and every station runs its head start itself.
export const states={}
// A graph of plain objects, arrays, maps and sets as a list, with numbers for references. Functions and
// generators are left out: a state may only be taken while every sequence of the station rests at its beginning.
export function freeze(root){
 const seen=new Map(),out=[]
 const ref=v=>{
  if(v===undefined)return [0]
  if(typeof v==='number'&&(!Number.isFinite(v)||Object.is(v,-0)))return [1,Object.is(v,-0)?'-0':String(v)]
  if(v===null||typeof v!=='object')return v
  if(![Array,Map,Set,Object].includes(v.constructor)&&v!==root)throw Error(v.constructor?.name)
  if(!seen.has(v)){const k=seen.size;seen.set(v,k);out[k]=null
   out[k]=Array.isArray(v)?['a',...v.map(ref)]:v instanceof Map?['m',...[...v].flat().map(ref)]:v instanceof Set?['s',...[...v].map(ref)]:['o',...Object.keys(v).filter(k=>typeof v[k]!=='function'&&!lives(v[k])).flatMap(k=>[k,ref(v[k])])]}
  return [2,seen.get(v)]
 }
 ref(root);return out
}
const lives=v=>Array.isArray(v)&&typeof v[0]?.next==='function'
// Fills 'root', a new station without head start.
export function revive(root,list){
 const made=list.map(([kind],k)=>k?kind==='a'?[]:kind==='m'?new Map():kind==='s'?new Set():{}:root),get=v=>Array.isArray(v)?v[0]===2?made[v[1]]:v[0]?Number(v[1]):undefined:v
 list.forEach(([kind,...q],k)=>{const o=made[k]
  if(kind==='a')for(const v of q)o.push(get(v))
  else if(kind==='s')for(const v of q)o.add(get(v))
  else for(let i=0;i<q.length;i+=2)if(kind==='m')o.set(get(q[i]),get(q[i+1]));else o[q[i]]=get(q[i+1])})
 return root
}
