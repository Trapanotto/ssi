// Heavy goods bay over three hours: every piece has one place, the operator keeps away from the
// hanging load, nothing jumps, the crane stops for visitors.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './heavylift.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const b=new M.HeavyLift(),dt=.05;let past=null,closest=9,swing=0,halts=0
for(let t=0;t<10800;t+=dt){
 const eye=t%1300>300&&t%1300<330?{x:M.X,z:41}:null;b.step(dt,eye);const m=b.man,c=b.crane,at=b.items
 assert.equal(at.filter(q=>q.place!==null).length+(b.load?1:0),5);assert.equal(new Set(at.filter(q=>q.place!==null).map(q=>q.place)).size,at.filter(q=>q.place!==null).length)
 for(const q of at){const dx=Math.abs(m.x-q.x)-q.hx,dz=Math.abs(m.z-q.z)-q.hz;assert(Math.max(dx,dz)>.24,`operator in ${q.name} at ${t.toFixed(1)} ${JSON.stringify([m.x,m.z,q.x,q.z])}`)
  if(q===b.load&&q.y>M.rest+.05)closest=Math.min(closest,Math.hypot(m.x-q.x,m.z-q.z))
  for(const p of at)if(p.i>q.i)assert(Math.abs(p.x-q.x)>p.hx+q.hx+.1||Math.abs(p.z-q.z)>p.hz+q.hz+.1,'pieces collide at '+t.toFixed(1))}
 if(b.load)assert(b.hooked.every(v=>v===1),'lifted with loose chains');swing=Math.max(swing,Math.hypot(b.sway.x,b.sway.z));if(b.halt)halts++
 const now=[m.x,m.z,c.x,c.z,c.h,...at.flatMap(q=>[q.x,q.z,q.y])];if(past)now.forEach((v,i)=>{const s=Math.abs(v-past[i])/dt;assert(s<(i<2?1.6:.75),`jump ${i} at ${t.toFixed(1)}: ${s.toFixed(2)}`)});past=now
}
assert(closest>1.9,'operator '+closest);assert(swing<.16&&swing>.01,'swing '+swing);assert(halts>0);assert(b.weighings>=25,'weighings '+b.weighings);assert(b.items.every(q=>q.weighed===q.kg))
console.log(`Heavy goods crane OK: ${b.weighings} weighings in 3 h, operator at least ${closest.toFixed(2)} m from the load, swing ${(swing*100).toFixed(0)} cm`)
