// Reach truck and route train over two hours: nothing is lost, doubled, overlapping or jumping.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * as T from 'three';export * from './reachtruck.js';export {buildRouteTrain,at,ring,round_} from './routetrain.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text);return module.exports})()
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
  const at=loads.filter(l=>l.at).map(l=>l.at);assert.equal(new Set(at).size,at.length,'two pallets in one place');assert.equal(at.length+(m.held?1:0),4)
  const now=loads.map(l=>P(l.g));if(last)now.forEach((p,i)=>assert(p.distanceTo(last[i])<.15,`pallet ${i} jumps ${p.distanceTo(last[i]).toFixed(2)} ${m.state} t ${t.toFixed(1)}`));last=now
  if(m.held!==held){if(held)trips++;held=m.held}
 }
 assert(trips>40,'too few pallets moved: '+trips);console.log('Reach truck: '+trips+' pallets moved, none lost')
 const before=m.x;for(let i=0;i<400;i++)r.step(.05,{x:m.x+1,z:m.z});assert(Math.abs(m.x-before)<2.2,'drives on although somebody stands there')
}
// ---- Route train
{
 const r=M.buildRouteTrain(api),{m,totes,people,spots}=r;let last=null,stops=0,state='',away=[0,0],where=totes.map(t=>t.on.join())
 for(let t=0;t<7200;t+=.05){
  r.step(.05,null);r.view(t,eye.set(m.x+4,1.7,m.z))
  const seat=totes.filter(q=>!q.roll).map(q=>q.on[0]==='hand'||q.on[0]==='rack'?q.on.join():q.on.join()+','+(q.on[0]==='train'?q.f:q.slot));assert.equal(new Set(seat).size,seat.length,'two totes in one slot: '+seat)
  const now=totes.map(q=>P(q.p));if(last)now.forEach((p,i)=>assert(p.distanceTo(last[i])<.16||totes[i].on[0]==='rack'&&totes[i].u>.95,`tote ${i} jumps ${p.distanceTo(last[i]).toFixed(2)} ${totes[i].on} t ${t.toFixed(1)}`));last=now
  for(let i=0;i<9;i++)for(let j=0;j<i;j++)if(Math.abs(now[i].y-now[j].y)<.09)assert(Math.hypot(now[i].x-now[j].x,now[i].z-now[j].z)>.40,`totes ${j} and ${i} overlap at t ${t.toFixed(1)} ${totes[i].on} ${totes[j].on}`)
  // Trailers stay clear of the decks of the stops and of the people.
  for(const d of [0,2.95,5.95])for(const e of [-.9,0,.9]){const p=r.at(m.s-d-e);for(const pair of spots)for(const c of pair)assert(Math.abs(p[0]-c.x)>1.0+.46||Math.abs(p[1]-c.z)>.36+.47,'trailer touches a stop');for(const q of people)assert(Math.hypot(p[0]-q.x,p[1]-q.z)>.80,'somebody is run over')}
  if(m.state!==state){if(m.state==='Halt')stops++;state=m.state}
  totes.forEach((q,i)=>{const w=q.on.join();if(w!==where[i]){if(q.on[0]==='train'){assert.equal(q.full,q.on[1]===0,'wrong content on the trailer');away[q.on[1]]++}where[i]=w}})
 }
 assert(stops>100,'train stops: '+stops);assert(away[0]>150&&Math.abs(away[0]-away[1])<=6,'totes moved: '+away);console.log(`Route train: ${stops} stops, ${away[0]} full and ${away[1]} empty totes carried`)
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
