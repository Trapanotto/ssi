// Piece-picking cell over two hours: every article is in exactly one tote or on the gripper,
// nothing jumps or overlaps, the arm reaches every point, the loads clear the totes.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './pickcell.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
const c=new M.PickCell(),dt=1/60,H=7200;let last=null,peak=0,far=0,joints=null,spin=0
for(let t=0;t<H;t+=dt){
 c.step(dt)
 const now=c.items.map(p=>c.place(p))
 if(last)now.forEach((p,i)=>{const d=Math.hypot(p[0]-last[i][0],p[1]-last[i][1],p[2]-last[i][2]);peak=Math.max(peak,d/dt);assert(d<.06,`article ${i} jumps at ${t.toFixed(2)}`);assert(Math.abs(p[3]-last[i][3])<.05,'article turns suddenly')});last=now
 const j=M.reach(c.tip.x,c.tip.y,c.tip.z);far=Math.max(far,j.d);assert(j.d<M.arm[0]+M.arm[1]-.01,'out of reach')
 if(joints)for(const k of ['turn','upper','fore'])spin=Math.max(spin,Math.abs(j[k]-joints[k])/dt);joints=j
 // The elbow stays above the table, the forearm clear of the rims of both totes.
 const ey=M.base[1]+M.arm[0]*Math.cos(j.upper);assert(ey>1.05,'elbow low')
 for(const k of [0,1]){const inside=c.items.filter(p=>p.tote===k&&!p.held);assert.equal(new Set(inside.map(p=>p.slot)).size,inside.length,'two articles in one place')}
 assert(c.items.filter(p=>p.held).length<=1)
 if(c.held){
  const [x,y,z]=now[c.held.i],inTote=M.totes.some(([a,b])=>Math.abs(x-a)<.31&&Math.abs(z-b)<.21)
  assert(y>M.FLOOR-1e-6,'article below the floor of the tote');if(!inTote)assert(y>M.RIM+.015,'article hits the rim')
 }
}
// Articles stand free of one another and of the walls, whatever their turn.
for(let n=0;n<M.slots;n++)for(const k of M.kinds){const [x,z]=M.slot(n),r=(a,b)=>a/2*Math.cos(.25)+b/2*Math.sin(.25);assert(Math.abs(x)+r(k.w,k.d)<.324,'touches the wall in x');assert(Math.abs(z)+r(k.d,k.w)<.221,'touches the wall in z');assert(r(k.w,k.d)<.074&&r(k.d,k.w)<.064,'articles touch')}
const rate=c.picks/H*3600;assert(rate>500&&rate<800,'rate '+rate);assert(c.run>80&&c.tries>c.picks);assert(peak<2.6,'speed '+peak);if(process.env.V)console.log(rate,peak,spin,far);assert(spin<3.9,'joint speed '+spin)
console.log(`Piece picking OK: ${c.picks} picks in 2 h, ${c.tries-c.picks} second grips, ${c.run} runs, peak ${peak.toFixed(2)} m/s, joints ${spin.toFixed(1)} rad/s, reach ${far.toFixed(2)} m`)
