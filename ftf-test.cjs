// Quality control with driverless trucks over three hours: no pallet is lost, doubled,
// overlapping or jumping, the trucks never touch each other, the racking or the line.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './amadeus.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
const f=new M.QualityLoop(),dt=.05,AHEAD=.21
const at=(m,d,s=0)=>[m.x+Math.sin(m.a)*d+Math.cos(m.a)*s,m.z+Math.cos(m.a)*d-Math.sin(m.a)*s]
const where=p=>{if(p.truck!==null){const m=f.trucks[p.truck];return [...at(m,-AHEAD),m.lift-.1035]}if(p.slot!==null)return [p.x,M.ZA,M.TABLE];return [p.place.x,M.RZ,M.levels[p.place.k]]}
// Corners of an oriented rectangle and the separating axis test for two of them.
const rect=(m,d0,d1,w)=>[[d0,-w],[d1,-w],[d1,w],[d0,w]].map(([d,s])=>at(m,d,s))
const apart=(A,B)=>[A,B].some(R=>[0,1].some(i=>{const nx=R[i+1][1]-R[i][1],nz=R[i][0]-R[i+1][0],q=P=>P.map(p=>p[0]*nx+p[1]*nz),a=q(A),b=q(B);return Math.max(...a)<Math.min(...b)||Math.max(...b)<Math.min(...a)}))
const block=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
const rack=block(9.85,19.85,M.RZ-.535,M.RZ+.535),table=block(M.stops[0]-.585,M.stops.at(-1)+.585,M.ZA-.53,M.ZA+.53)
// Neighbouring pallets, 0.965 m wide, and the uprights leave room for each other.
for(const a of M.places){for(const b of M.places)if(a!==b&&a.k===b.k)assert(Math.abs(a.x-b.x)>1.03,'places too close');for(const u of M.uprights)assert(Math.abs(a.x-u)>.545,'pallet in the upright')}
assert.equal(M.sscc(41207).length,23)
let last=null,blocked=0,wait=0,peak=0
for(let t=0;t<10800;t+=dt){
 f.step(dt,null)
 const now=f.pallets.map(where);if(last)now.forEach((p,i)=>assert(Math.hypot(...p.map((v,k)=>v-last[i][k]))<.12,`pallet ${i} jumps at ${t.toFixed(1)}`));last=now
 for(const p of f.pallets)assert.equal((p.place?1:0)+(p.slot!==null?1:0)+(p.truck!==null?1:0),1,'a pallet is in one place')
 const used=f.pallets.filter(p=>p.place).map(p=>p.place.id);assert.equal(new Set(used).size,used.length,'two pallets in one place')
 const line=f.pallets.filter(p=>p.slot!==null).map(p=>p.x).sort((a,b)=>a-b);line.forEach((x,i)=>{if(i)assert(x-line[i-1]>1.22,'pallets touch on the line '+(x-line[i-1]))})
 for(const p of f.pallets)if(p.place&&p.state!=='offen'&&!p.booked)assert.equal(p.place.red,p.state==='gesperrt','blocked goods stand apart')
 const bodies=f.trucks.map(m=>rect(m,-1.90,-.84,.48)),whole=f.trucks.map(m=>rect(m,-1.90,m.held?.37:.36,.48))
 assert(apart(whole[0],whole[1]),`trucks collide at ${t.toFixed(1)}`)
 f.trucks.forEach((m,n)=>{assert(apart(bodies[n],rack),`truck ${n} in the racking at ${t.toFixed(1)}`);assert(apart(bodies[n],table),`truck ${n} in the line at ${t.toFixed(1)}`)
  if(m.key==='a'&&m.now){assert(apart(whole[n],rack)&&apart(whole[n],table),`truck ${n} turns too close at ${t.toFixed(1)}`)}
  assert(whole[n].every(p=>p[1]<-58.35),'truck leaves its area '+whole[n]);peak=Math.max(peak,Math.abs(m.v))})
 blocked=Math.max(blocked,f.pallets.filter(p=>p.state==='gesperrt').length);if(f.trucks.some(m=>/Wartet/.test(m.state)))wait+=dt
}
assert(f.checked>60,'too few inspections: '+f.checked);assert(blocked>1);assert(peak<1.8,'faster than the real vehicle '+peak)
// Somebody in the way: the truck brakes and carries on later.
{const m=f.trucks[0];let n=0;while(!(m.now?.key==='x'&&Math.abs(m.v)>.6)&&n++<1e5)f.step(dt,null)
 const s=Math.sign(m.now.to-m.x)*Math.sign(Math.sin(m.a)),eye=()=>({x:m.x+(s>0?1.9:-3.4)*Math.sin(m.a),z:m.z}),e=eye(),x=m.x;for(let i=0;i<200;i++)f.step(dt,e);assert(Math.abs(m.x-x)<1.0&&m.state==='Person erkannt','does not stop for people');for(let i=0;i<1200;i++)f.step(dt,null);assert(Math.abs(m.x-x)>.5||m.z!==M.ZA)}
console.log(`Quality loop OK: ${f.checked} inspections in 3 h, up to ${blocked} blocked, trucks waited ${wait.toFixed(0)} s, peak ${peak.toFixed(2)} m/s`)
