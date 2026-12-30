// Reach truck over two hours: nothing is lost, doubled, overlapping or jumping. The route train has its own test.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * as T from 'three';export * from './reachtruck.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
const {T}=M,none=()=>{},scene=new T.Group()
const group=(x=0,y=0,z=0,p=scene)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const api={scene,group,box:none,tube:none,glow:none,sign:none,logoPlate:none,line:none,solid:none,shadow:none,range:none,pallet:none,tote:none,machine:()=>new T.Group(),employee:()=>({pose:none,handleRise:0}),goods:{pick:()=>({}),put:none}}
const eye=new T.Vector3(45,1.7,20),P=p=>p.getWorldPosition(new T.Vector3())

// ---- Reach truck
{
 const r=M.buildReachTruck(api),{m,loads}=r;let trips=0,held=null,last=null
 const corners=(d0,d1,w)=>[d0,d1].flatMap(d=>[-w,w].map(s=>[m.x+Math.sin(m.a)*d+Math.cos(m.a)*s,m.z+Math.cos(m.a)*d-Math.sin(m.a)*s]))
 for(let t=0;t<7200;t+=.05){
  r.step(.05,null);r.view(t,eye.set(m.x,1.7,m.z-9))
  // Racking stands at z 54.448-55.552 and 58.448-59.552, uprights included.
  for(const [x,z] of corners(-1.5,-.35,.635))assert(z>55.60&&z<58.40,`truck body in the racking ${z.toFixed(2)} ${m.state} t ${t.toFixed(1)}`)
  if(m.held&&m.reach<.01&&m.key!=='z'&&!(Math.abs(m.a)<.01))for(const [x,z] of corners(-.13,.81,.6))assert(z>55.60&&z<58.44,`load in the racking ${z.toFixed(2)} a ${m.a.toFixed(2)}`)
  // The beams begin at z 58.476. Neither load nor forks may go up or down behind that.
  if(m.key==='lift'&&m.reach<.01&&Math.abs(m.a)<.01)assert(m.z+(m.held?.69:.65)<58.45,`lifts inside the racking, ${(m.z+.69).toFixed(2)}`)
  const at=loads.filter(l=>l.at).map(l=>l.at);assert.equal(new Set(at).size,at.length,'two pallets in one place');assert.equal(at.length+(m.held?1:0),4)
  const now=loads.map(l=>P(l.g)),at0=last;if(last)now.forEach((p,i)=>assert(p.distanceTo(last[i])<.15,`pallet ${i} jumps ${p.distanceTo(last[i]).toFixed(2)} ${m.state} t ${t.toFixed(1)}`));last=now
  if(m.held!==held){now.forEach((p,i)=>assert(p.distanceTo(at0[i])<.012,`pallet ${i} shifts by ${p.distanceTo(at0[i]).toFixed(3)} m when the forks take it or leave it`));if(held)trips++;held=m.held}
 }
 assert(trips>40,'too few pallets moved: '+trips);console.log('Reach truck: '+trips+' pallets moved, none lost')
 const before=m.x;for(let i=0;i<400;i++)r.step(.05,{x:m.x+1,z:m.z});assert(Math.abs(m.x-before)<2.2,'drives on although somebody stands there')
}
// ---- Pocket sorter: orders keep together, wait packed in five lanes and leave in another order
{
 const C=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['carrier.js'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
 let steep=0
 for(const path of [C.chain,...C.lanes])for(let i=1;i<path.points.length;i++){const p=path.points[i-1],q=path.points[i],l=Math.hypot(q[0]-p[0],q[2]-p[2]);assert(l>.03&&l<.07,'gap in the rail '+l);steep=Math.max(steep,Math.abs(q[1]-p[1])/l);assert(p[1]>1.84&&p[1]<4.61)}
 assert(steep<.55,'too steep: '+steep)
 let put=0,taken=0,fullest=0,changed=0,near=9
 const last=[],turns=new Map(),out=[],into=[]
 for(let t=0,n=0;t<700;t+=.15,n++){
  const lanes=C.lanes.map(()=>[]),rail=[]
  for(let k=0;k<C.count;k++){
   const q=C.place(k,t),p=C.pose(q),c=C.content(q),b=last[k]
   if(b){assert(Math.hypot(p.x-b.p.x,p.y-b.p.y,p.z-b.p.z)<.068,'pouch '+k+' jumps at '+t.toFixed(1)+' '+JSON.stringify([b.q,q]))
    if(c!==b.c){assert(Math.abs(p.z-(c?28:5))<.06,'changes away from the work place');c?put++:taken++}
    if(q.rail>=0&&b.q.rail<0&&q.j===0)into.push(q.order);if(q.rail<0&&b.q.rail>=0&&q.j===0)out.push(q.order)}
   last[k]={q,p,c};q.rail<0?rail.push(q.s):lanes[q.rail].push(q.s)
  }
  if(n%4)continue
  for(const l of lanes){l.sort((a,b)=>a-b);fullest=Math.max(fullest,l.length);for(let i=1;i<l.length;i++)near=Math.min(near,l[i]-l[i-1])}
  rail.sort((a,b)=>a-b);for(let i=1;i<rail.length;i++)near=Math.min(near,rail[i]-rail[i-1])
 }
 for(let i=1;i<out.length;i++)if(out[i]<out[i-1])changed++
 assert(near>.10,'pouches touch: '+near);assert(changed>20,'orders are not sorted: '+changed);assert(fullest>30&&fullest<72,'lane fill '+fullest)
 assert(put>150&&Math.abs(put-taken)<=2*C.count/6,'pouches '+put+' '+taken)
 console.log('Pocket sorter: '+C.count+' carriers, '+put+' filled, '+taken+' emptied, up to '+fullest+' in a lane, '+changed+' order changes, gap '+near.toFixed(3))
}
// ---- Inventory drone and yard vehicle: closed tracks without jumps, clear of racking and column
{
 const C=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['service.js'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
 let last=null,scans=0,was=false
 for(let t=0;t<C.flight.time+1;t+=.05){
  const f=C.drone(t),[x,y,z]=f.at;if(last)assert(Math.hypot(x-last[0],y-last[1],z-last[2])<.12,'drone jumps at '+t.toFixed(1));last=f.at
  assert(z>59.60+.37||x>55,'drone in the racking');assert(Math.hypot(Math.max(0,Math.abs(x-56)-.335),Math.max(0,Math.abs(z-61)-.355))>.38,'drone at the column '+f.at);assert(y>1&&y<7.5)
  if(f.scan&&!was)scans++;was=f.scan
 }
 assert.equal(scans,36)
 let p=C.place(0);for(let s=.05;s<C.round_+1;s+=.05){const q=C.place(s);assert(Math.hypot(q[0]-p[0],q[1]-p[1])<.06,'yard vehicle jumps at '+s);p=q}
 console.log(`Drone: ${scans} places in ${C.flight.time.toFixed(0)} s. Yard round ${C.round_.toFixed(0)} m`)
}
