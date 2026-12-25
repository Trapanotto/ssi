// Mobile shelving over three hours: racks never touch, never travel with somebody inside,
// every box is in one place, nothing jumps, the person never stands in a rack.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './mobilerack.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const r=new M.MobileRacks(),dt=.05;let past=null,at=null,opened=0,open=r.open,asked=null,since=0,granted=0,top=0,halted=0
const n=r.boxes.length;assert(n>20&&n<M.places.length-8,'boxes '+n)
for(let t=0;t<10800;t+=dt){
 // Every ten minutes a visitor walks into the open aisle and stays for 40 seconds.
 const ask=t%900>449&&t%900<530,visit=!ask&&t%600>200&&t%600<240,eye=ask?{x:47.5,z:18}:visit?{x:53,z:r.middle(r.open)}:t%600>300&&t%600<330?{x:47.5,z:18}:null
 // Every quarter of an hour the visitor asks for an aisle; if a stop is latched outside, for its release.
 if(Math.abs(t%900-450)<dt/2){asked=(r.goal+2)%5;if(!r.request(asked))asked=null}
 if(asked!==null&&t%900>529)assert.fail('no aisle for the visitor');if(asked!==null&&r.open===asked&&!r.moving){assert(!r.inside(r.man.x,r.man.z));granted++;asked=null}

 const faulty=r.fault,before=r.z.slice();r.step(dt,eye)
 const v=r.z.map((z,j)=>Math.abs(z-before[j])/dt);top=Math.max(top,...v)
 for(let j=1;j<M.N;j++)assert(r.z[j]-r.z[j-1]>M.deep+M.gap-.012,`racks ${j} and ${j+1} touch at ${t.toFixed(1)}`)
 assert(Math.abs(r.z[0]-M.parked(0,0))<1e-9&&Math.abs(r.z[M.N-1]-M.parked(M.N-1,0))<1e-9,'fixed rack moved')
 const m=r.man,inside=r.inside(m.x,m.z);if(inside)assert(v.every(q=>q<1e-6),'rack travels beside the worker')
 since=eye&&eye.x>50?since+dt:0;if(since>1){assert(v.every(q=>q<1e-6),'rack travels beside the visitor');if(r.moving)halted+=dt}
 if(m.x>M.X0-.2)for(const z of r.z)assert(Math.abs(m.z-z)>M.deep/2+.20,`worker in a rack at ${t.toFixed(1)}`)
 if(faulty&&r.fault)assert(v.every(q=>q<.09)&&(t<1||v.every(q=>q<1e-6)||r.empty===0),'travel without release')
 // The box: clear of the shelf plates, and inside the rack only at the height of its shelf.
 if(r.held){const [far,y]=r.load(),p=r.at,f=[-Math.sin(m.a),-Math.cos(m.a)],tip=[m.x+f[0]*(far+M.box.d/2),m.z+f[1]*(far+M.box.d/2)],k=r.z.findIndex(z=>Math.abs(tip[1]-z)<M.deep/2-.01);if(k>=0&&tip[0]>M.X0){const sh=[0,1,2,3,4].find(q=>y>=M.shelf(q)-1e-6&&y+M.box.h<=M.shelf(q+1)-.046);assert(sh!==undefined&&k===p.r,`box cuts a shelf at ${t.toFixed(1)}`)}if(tip[0]>M.X0-.02&&Math.abs(f[0])>.9&&m.x<M.X0-.3)assert(k<0,'box in the end panel')}
 if(at)assert(Math.hypot(m.x-at[0],m.z-at[1])<.09,'worker jumps');at=[m.x,m.z]
 if(open!==r.open){opened++;open=r.open}
 assert.equal(r.boxes.filter(b=>!b.place).length,r.held?1:0);const used=r.boxes.filter(b=>b.place).map(b=>b.place);assert.equal(new Set(used).size,used.length,'two boxes in one place')
}
assert(top<.1&&opened>60&&r.moves>60&&halted>5&&r.halts>2&&granted>3,`${top} ${opened} ${r.moves} ${halted}`)
console.log(`Mobile racks OK: ${n} boxes on ${M.places.length} places, ${r.moves} moves, ${opened} aisle changes, ${r.halts} protective stops, ${granted} aisles opened for visitors, up to ${(top*100).toFixed(1)} cm/s`)
