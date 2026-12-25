// Tote washing over two hours: totes are counted, never overlap, nothing jumps,
// carts and robot never meet, people keep clear of the robot, washing goes one way.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './washer.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const w=new M.Washer(),dt=.05,n=w.totes.length;assert.equal(n,40);let past=null,top=0,lost=0,stops=0,last=0,longest=0
for(let t=0;t<7200;t+=dt){
 const eye=t%700>300&&t%700<340?{x:52,z:-48.5}:null
 w.step(dt,eye)
 const m=w.robot,where=w.totes.map(q=>(q.cart?1:0)+(q.hand?1:0)+(w.belt.includes(q)?1:0));assert(where.every(k=>k===1),'a tote in two places at '+t.toFixed(1))
 for(const c of w.carts)for(const s of c.stack){assert(s.length<=M.layers);assert(new Set(s.map(q=>q.clean)).size<2,'clean and soiled on one cart');assert(s.every(q=>q.clean===!c.soiled&&q.cart===c),'soiled tote on a clean cart');if(c.spot!==null)assert.equal(c.soiled,c.spot<2,'cart on the wrong side')}
 assert(m.lift<.035||!m.held||Math.abs(m.lift-.035-m.held.up)<1e-9)
 if(past&&Math.abs(m.x-past[0])>1e-6)assert(Math.abs(Math.cos(m.a))<.01,'robot moves sideways')
 for(const p of w.people)if(Math.abs(m.v)>.05){const c=Math.abs(m.x-p.x),d=Math.max(0,Math.abs(m.z-p.z)-.40);assert(Math.hypot(Math.max(0,c-.25),d)>.42,`robot ${Math.hypot(Math.max(0,c-.25),d).toFixed(2)} m from a person at ${t.toFixed(1)}`)}
 w.belt.forEach((q,i)=>{if(i)assert(w.belt[i-1].x-q.x>M.tote.w+.005,'totes touch at '+t.toFixed(1))})
 // Carts keep apart: centres of standing carts and the moving one.
 for(const c of w.carts)for(const o of w.carts)if(c.i<o.i&&(c.spot!==null||c===m.held)&&(o.spot!==null||o===m.held)){const turned=Math.abs(Math.sin((c===m.held?c:o).a))>.02,dx=Math.abs(c.x-o.x),dz=Math.abs(c.z-o.z);assert(dx>=1.6||dz>(turned?1.02:.64),`carts meet at ${t.toFixed(1)}: ${dx.toFixed(2)} ${dz.toFixed(2)}`)}
 // The door is open whenever the robot stands in it.
 if(Math.abs(m.z-M.store.z0)<.95)assert(w.door>.97,'door on the robot')
 if(eye&&Math.hypot(m.x-eye.x,m.z-eye.z)<.75)assert(Math.abs(m.v)<.05,'robot drives into the visitor')
 if(m.state==='Person erkannt')stops+=dt
 for(const p of w.people){assert(p.z>-51.6&&p.z<-50.85&&p.x>45&&p.x<57.2);const [far,y]=w.load(p);assert(y>.35&&y<1.5);if(p.held&&p.ext<.02&&p.rise<.02)assert(far+M.tote.d/2<=.601)}
 const now=[m.x,m.z,...w.people.flatMap(p=>[p.x,p.z]),...w.people.flatMap(p=>w.load(p))]
 if(past)now.forEach((v,i)=>{const s=Math.abs(v-past[i])/dt;if(i<6)top=Math.max(top,s);assert(s<(i<6?1.6:3.2),`jump ${i} at ${t.toFixed(1)}: ${s.toFixed(2)}`)});past=now
 if(w.washed>last){longest=Math.max(longest,t-(w.since??0));w.since=t;last=w.washed}
}
console.log(w.washed,longest,stops,w.robot.trips);assert(w.washed>300,'washed '+w.washed);assert(longest<150,'standstill '+longest.toFixed(0));assert(stops>1)
console.log(`Tote washing OK: ${w.washed} totes in 2 h, ${w.robot.trips} robot trips, longest pause ${longest.toFixed(0)} s, peak ${top.toFixed(2)} m/s`)
