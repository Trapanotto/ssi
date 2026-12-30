// Long goods over three hours: bars and cuts are counted, truck, trolleys and person keep apart,
// the truck moves only with retracted forks, nothing jumps.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './longgoods.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const b=new M.LongGoods(),dt=.05;let past=null,top=0,refill=0,emptied=0,given=0
const bars=()=>b.stock.reduce((n,s)=>n+s.n*M.perLayer,0)+(b.truck.load!==null?M.perLayer:0)+b.bars.length,first=bars(),cart0=b.trolleys.reduce((n,q)=>n+q.n,0)
for(let t=0;t<10800;t+=dt){
 if(t%1500<dt&&t>0){const n=bars(),c=b.trolleys.reduce((n,q)=>n+q.n,0);b.collect();refill+=bars()-n;emptied+=c-b.trolleys.reduce((n,q)=>n+q.n,0)}
 const eye=t%900>400&&t%900<430?{x:18.2,z:34}:null,k0={...b.truck};b.step(dt,eye);const m=b.man,k=b.truck
 assert.equal(bars()+b.barsDone,first+refill,'bars lost at '+t.toFixed(1))
 assert.equal(b.cuts,b.placed+(b.piece?1:0)+(m.held?1:0),'pieces lost at '+t.toFixed(1))
 assert.equal(b.trolleys.reduce((n,q)=>n+q.n,0)+emptied,cart0+b.placed)
 if(k.x!==k0.x||k.z!==k0.z)assert(k.reach<1e-6&&k0.reach<1e-6,'truck moves with extended forks')
 const out=(p,w,l,name)=>{const c=Math.cos(p.a||0),s=Math.sin(p.a||0),dx=m.x-p.x,dz=m.z-p.z,u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);assert(u>w||v>l,`person in ${name} at ${t.toFixed(1)}: ${u.toFixed(2)} ${v.toFixed(2)} ${JSON.stringify(b.job)}`)}
 out(k,1.42,1.85,'truck');out({x:16.4,z:40},.70,4.9,'saw line');for(const q of b.trolleys)out(q,.50,.90,'trolley')
 for(const q of b.trolleys){assert(Math.abs(q.x-k.x)>1.9||Math.abs(q.z-k.z)>2.3,'truck touches trolley at '+t.toFixed(1))
  if(k.load!==null)assert(q.x>k.x+1.6||Math.abs(q.z-k.z)>3.6)
  for(const r of b.trolleys)if(r!==q){const hit=(p,o)=>{for(const u of [-.36,0,.36])for(const v of [-.8,-.4,0,.4,.8]){const c=Math.cos(p.a),s=Math.sin(p.a),x=p.x+u*c+v*s-o.x,z=p.z-u*s+v*c-o.z,C=Math.cos(o.a),S=Math.sin(o.a);if(Math.abs(x*C-z*S)<.36&&Math.abs(x*S+z*C)<.8)return true}return false};assert(!hit(q,r),'trolleys touch at '+t.toFixed(1))}}
 const now=[m.x,m.z,...b.trolleys.flatMap(q=>[q.x,q.z]),k.x,k.z,k.reach,k.lift,...b.load(),b.saw.blade,Math.max(b.saw.feed,b.saw.at??0)]
 if(past)now.forEach((v,i)=>{const s=Math.abs(v-past[i])/dt;if(i<14)top=Math.max(top,s);assert(s<(i<2?2.1:i<12?1.6:i<14?1.8:3.8),`jump ${i} at ${t.toFixed(1)}: ${s.toFixed(2)} ${JSON.stringify(b.job)}`)});past=now
}
assert(b.barsDone>120&&b.swaps>12,`bars ${b.barsDone}, trolleys ${b.swaps}`)
console.log(`Long goods OK: ${b.barsDone} bars, ${b.cuts} lengths, ${b.taken} layers, ${b.swaps} trolleys in 3 h, peak ${top.toFixed(2)} m/s`)
// Somebody stays for three hours, close by or some way off: the station still gets its material.
for(const d of [10,40]){const b=new M.LongGoods();let done=0,still=0,worst=0;for(let t=0;t<10800;t+=dt){b.step(dt,null);if(b.due(d))b.collect();if(b.placed!==done){done=b.placed;still=0}else worst=Math.max(worst,still+=dt)}assert(b.collected>=2&&worst<(d>22?300:900),`visitor at ${d} m: stands ${Math.round(worst)} s, ${b.collected} collections`)}
console.log('Long goods with a visitor who stays OK')
