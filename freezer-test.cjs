// Deep-freeze store over three hours: cartons are counted, one per place, the door is open before
// the trolley passes, nobody walks through racks, trolley or walls, nothing jumps.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './freezer.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const b=new M.Freezer(),dt=.05,{room:R,gate:G}=M;let past=null,top=0,cold=-24
for(let t=0;t<10800;t+=dt){
 const eye=t%900>400&&t%900<425?{x:-52,z:21.7}:null;b.step(dt,eye);const m=b.man,c=b.cage,at=b.cartons
 for(const q of at)assert.equal((q.slot!==null)+(q.cage!==null)+(m.held===q),1,'carton in two places at '+t.toFixed(1))
 assert.equal(new Set(at.filter(q=>q.slot!==null).map(q=>q.slot)).size,at.filter(q=>q.slot!==null).length);assert.equal(new Set(at.filter(q=>q.cage!==null).map(q=>q.cage)).size,at.filter(q=>q.cage!==null).length)
 {const C=Math.cos(c.a),S=Math.sin(c.a),dx=m.x-c.x,dz=m.z-c.z;assert(Math.abs(dx*C-dz*S)>.56||Math.abs(dx*S+dz*C)>.70,`person in the trolley at ${t.toFixed(1)} ${JSON.stringify(b.job)}`)}
 for(const [p,r] of [[m,.25],[c,.45]]){if(Math.abs(p.x-R.x0)<r)assert(b.door>.9&&Math.abs(p.z-G.z)<G.w/2-.3,'through a wall or closed door at '+t.toFixed(1)+' '+b.door.toFixed(2));if(p.x>R.x0-r)assert(p.z>R.z0+r&&p.z<R.z1-r&&p.x<R.x1-r)}
 for(const [x,z] of M.posts){const C=Math.cos(c.a),S=Math.sin(c.a),dx=x-c.x,dz=z-c.z;assert(Math.hypot(Math.max(0,Math.abs(dx*C-dz*S)-.386),Math.max(0,Math.abs(dx*S+dz*C)-.446))>.12,'trolley touches a bollard at '+t.toFixed(1))}
 if(b.hood<.97)assert(c.x>R.x0+.5,'goods uncovered in the warm hall at '+t.toFixed(1))
 // The carton in the hands clears posts, beams, cartons on the shelves and on the trolley.
 if(m.held){const [far,y]=b.load(),fx=-Math.sin(m.a),fz=-Math.cos(m.a),x=m.x+fx*far,z=m.z+fz*far,hx=(.17*Math.abs(fx)+.20*Math.abs(fz))-.004,hz=(.17*Math.abs(fz)+.20*Math.abs(fx))-.004,hit=(X,Y,Z,w,h,d)=>Math.abs(x-X)<hx+w/2&&Math.abs(z-Z)<hz+d/2&&y+.27>Y&&y+.004<Y+h
  for(const r of M.racks)for(const v of M.levels)assert(!hit(r.x,v-.085,r.z0+(r.n-1)*M.bay/2,.63,.08,r.n*M.bay),'carton in a beam at '+t.toFixed(2)+' '+JSON.stringify([x,y,z]))
  for(const r of M.racks)for(let i=0;i<=r.n;i++)assert(!hit(r.x,0,r.z0+(i-.5)*M.bay,.63,2.24,.05),'carton in a post at '+t.toFixed(2)+' '+JSON.stringify([x,y,z,m.x,m.z,m.a,b.job]))
  for(const q of at)if(q!==m.held){const s=q.slot!==null?M.slots[q.slot]:b.spot(q.cage);assert(!hit(s.x,s.y,s.z,.33,.274,.39),'carton in a carton at '+t.toFixed(2)+' '+JSON.stringify([x,y,z,s]))}}
 for(const r of M.racks){const a=r.front,far=r.x+r.side*.35;if(m.z>r.z0-.6&&m.z<r.z0+r.n*M.bay)assert(m.x<Math.min(a,far)-.24||m.x>Math.max(a,far)+.24,'person in a rack at '+t.toFixed(1))}
 const now=[m.x,m.z,c.x,c.z,...b.load(),b.door];if(past)now.forEach((v,i)=>{const s=Math.abs(v-past[i])/dt;if(i<4)top=Math.max(top,s);assert(s<(i<2?1.9:i<4?1.4:3.2),`jump ${i} at ${t.toFixed(1)}: ${s.toFixed(2)} ${JSON.stringify(b.job)}`)});past=now;cold=Math.max(cold,b.temp)
}
assert(b.trips>=12&&b.stored>=b.trips*8&&Math.abs(b.stored-b.picked)<=8,`trips ${b.trips} ${b.stored} ${b.picked}`);assert(cold<-20)
console.log(`Deep-freeze store OK: ${b.trips} rounds, ${b.stored} cartons in, ${b.picked} out in 3 h, warmest ${cold.toFixed(1)} °C, peak ${top.toFixed(2)} m/s`)
