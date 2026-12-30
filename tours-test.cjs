// Film wrapper, tour lanes and loading at WA 16: every pallet reaches the right lane and lorry, nothing
// jumps, nothing stands in anything else, stackers keep to the free floor.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './tours.js';export {ToteLine,mid,base,wayD,exitX,lot} from './totes.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const S=load(),{ToteLine,Tours,mid,base}=S,PI=Math.PI,dt=.05
// ---- Site
{
 const rows=Array.from({length:S.full},(_,i)=>S.berth(i));for(const a of rows){assert(Math.abs(a.z-S.dockZ)+.4<1.24&&a.x+.6<87.83&&a.x-.6>80.3,'does not fit into the trailer');for(const b of rows)if(a!==b)assert(Math.abs(a.x-b.x)>1.2||Math.abs(a.z-b.z)>.8)}
 // Unloading from the back: no pallet has to be moved for a shop that comes earlier on the tour.
 rows.forEach((a,i)=>rows.forEach((b,j)=>assert(!(Math.abs(a.z-b.z)<.5&&b.x<a.x-.5&&S.lot(j).stop>S.lot(i).stop),'pallet '+j+' stands in the way of '+i)))
 assert(S.laneZ(5)+.55<101.95&&S.laneZ(0)>90.2&&S.slot>1.2);assert(S.laneOut-S.slot*(S.full-1)-.6>S.laneIn+.6,'no room for 18 pallets behind the entry')
 assert(S.crossX-1.2>S.exitX&&S.wrapX-S.crossX>2.1&&S.pickX-S.wrapX>1.85)
}
// Outline of a stacker: forks and load ahead of the pivot, body behind. n: 2 driverless, 0 with a driver.
const shape=m=>{const w=m.n?.475:.39,back=m.n?-1.95:-2.35;return [[-w,back],[w,back],[w,.30],[-w,.30],[0,back],[0,-1]].map(([u,l])=>[m.x+l*Math.sin(m.a)+u*Math.cos(m.a),m.z+l*Math.cos(m.a)-u*Math.sin(m.a)])}
const half=p=>{const c=Math.abs(Math.cos(p.a)),s=Math.abs(Math.sin(p.a));return [.6*c+.4*s,.6*s+.4*c]}
function run(hours,each){
 const line=new ToteLine(dt,1150),q=new Tours(line),n=Math.round(hours*3600/dt);let fast=0,full=0;const log=[],start={...q.stats},first=line.stats.pallets
 for(let i=0;i<n;i++){
  each?.(i*dt,q,line);const known=new Set(q.pallets);line.step()
  for(const p of q.pallets){
   if(!known.has(p))continue;const d=Math.hypot(p.x-p.x0,p.y-p.y0,p.z-p.z0);fast=Math.max(fast,d/dt);assert(d<(p.x>80?4:2.9)*dt,'pallet jumps '+d.toFixed(3)+' at '+[p.x,p.y,p.z].map(v=>v.toFixed(2)))
  }
  for(const m of q.cars){assert(Math.hypot(m.x-m.x0,m.z-m.z0)<3.2*dt&&Math.abs(m.a-m.a0)<1.4*dt&&Math.abs(m.lift-m.lift0)<.6*dt,'stacker jumps '+[m.x-m.x0,m.a-m.a0])}
  if(i%10===0)check()
  full=Math.max(full,q.lanes.filter(l=>l.state==='voll').length)
 }
 function check(){
  const l=q.pallets;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=Math.abs(a.x-b.x);if(dx>1.5)continue;const [u,v]=half(a),[s,t]=half(b);assert(dx>u+s-.004||Math.abs(a.z-b.z)>v+t-.004||Math.abs(a.y-b.y)>1.3,'pallets in each other at '+[a.x,a.z,b.x,b.z].map(v=>v.toFixed(2)))}
  for(const k of q.lanes){assert(k.pallets.length+k.booked<=S.full);assert(k.pallets.every(p=>p.tour===k.tour),'wrong tour in lane '+k.k);assert(k.state!=='frei'||!k.pallets.length&&k.tour===null);k.pallets.forEach((p,i)=>{assert(p.wrapped);if(i)assert(k.pallets[i-1].s-p.s>1.2&&p.at===k.pallets[i-1].at+1,'order of the stops in lane '+k.k)});if(k.pallets.length&&k.state!=='lädt')assert.equal(k.pallets[0].at,0)}
  const d=q.dock;assert(d.loaded.length<=S.full&&new Set(d.loaded.map(p=>p.tour)).size<=1,'two tours in one lorry');d.loaded.forEach((p,i)=>assert.equal(p.at,i,'order of the stops in the lorry'))
  if(d.door<1||d.bridge<1||d.d>0)assert(q.cars[1].x<77,'stacker in a closed door')
  // Stackers stay off the conveyors, except the forks at the places where they fetch and set down.
  const [w,e]=q.cars;for(const [x,z] of shape(w)){assert(z>88.8&&z<101.95,'driverless stacker leaves its floor '+z);const inLane=x>S.laneIn-.75;assert(!inLane||Math.abs(z-w.z)<.5&&Math.min(...q.lanes.map(l=>Math.abs(l.z-w.z)))<.01,'beside a lane');assert(x>S.pickX+.62||Math.abs(w.z-mid)<.01,'in the wrapper')}
  for(const [x,z] of shape(e)){assert(z>88&&z<102.05,'stacker leaves its floor');assert(x>S.laneOut+.72||q.lanes.some(l=>Math.abs(l.z-e.z)<.01),'in a lane');if(x>79)assert(Math.abs(z-S.dockZ)<1.24,'in the wall of the trailer')}
 }
 return {q,line,fast,full,made:line.stats.pallets-first,done:Object.fromEntries(Object.keys(start).map(k=>[k,q.stats[k]-start[k]])),log}
}
const parts={
 normal(){const {q,line,fast,made,done}=run(2.6);assert(made>=70,'only '+made+' pallets');assert(made-done.wrapped<9&&made-done.wrapped>-5,'pile up before the wrapper '+(made-done.wrapped));assert(done.wrapped-done.stored<=2);assert(done.lorries>=3,'lorries '+done.lorries);assert.equal(done.loaded+5,18*done.lorries+q.dock.loaded.length)
  console.log(`Tours normal OK: ${made} pallets in 2.6 h, ${done.wrapped} wrapped, ${done.stored} stored, ${done.lorries} lorries with 18 pallets, ${q.waiting} in the lanes, fastest ${fast.toFixed(1)} m/s`)},
 // No lorry comes: the lanes fill up, everything waits without trouble and goes on afterwards.
 late(){let most=0,life=null,wait=0;const {done,q}=run(3,(t,q)=>{if(t>=200&&!life){life=q.lives[3];q.lives[3]={next(){}}}if(t>=7600&&!q.back){q.back=true;q.lives[3]=life}most=Math.max(most,q.waiting)})
  assert(most>80,'most '+most);assert(done.lorries>=2);console.log(`Tours without lorries OK: up to ${most} pallets wait, afterwards ${done.lorries} lorries`)},
 // The stop button of the line and the one of each stacker, at any moment.
 halt(){const seen=new Map();const {done}=run(1.2,(t,q,line)=>{line.halt=t%131>104;q.cars[0].halt=t%83>66;q.cars[1].halt=t%59>47;const full=t%131>8&&t%131<104;if(full&&t%83>68)assert(q.cars[0].x===q.cars[0].x0&&q.cars[0].z===q.cars[0].z0&&q.cars[0].a===q.cars[0].a0,'stopped stacker drives');if(full&&t%59>49)assert(q.cars[1].x===q.cars[1].x0&&q.cars[1].z===q.cars[1].z0,'stopped stacker drives');if(line.halt&&t%131>107){const w=q.pallets.map(p=>[p.x,p.z,p.y]).join()+q.cars.map(m=>[m.x,m.z,m.a,m.lift]).join();const k=Math.floor(t/131);if(seen.has(k))assert.equal(seen.get(k),w,'something moves');else seen.set(k,w)}});assert(done.stored>10&&done.loaded>8,JSON.stringify(done));console.log(`Tours stop OK: stands still ${seen.size} times and goes on`)},
 // Somebody stands in the way of both stackers: they brake before they touch.
 person(){
  let near=9,braked=0;const stand=[[30.1,94],[62.9,93],[28.6,96.9],[70,95.4]],fair=[]
  const gap=(m,s)=>{const c=Math.cos(m.a),i=Math.sin(m.a),dx=s[0]-m.x,dz=s[1]-m.z,l=dx*i+dz*c,b=dx*c-dz*i;return Math.hypot(Math.max(0,l-.6,-2.35-l),Math.max(0,Math.abs(b)-.48))}
  const {done}=run(1.2,(t,q,line)=>{const k=Math.floor(t/60)%8,s=stand[k>>1],was=line.eye;line.eye=k%2?null:{x:s[0],z:s[1],dx:0,dz:1};if(!line.eye)return
   q.cars.forEach((m,n)=>{const d=gap(m,s);if(!was)fair[n]=d>1.6;if(fair[n]&&Math.hypot(m.x-m.x0,m.z-m.z0)>.02)near=Math.min(near,d);if(m.state==='Person erkannt')braked++})})
  assert(near>.1,'run over '+near);assert(braked>200&&done.stored>8)
  // Right behind a stacker that has just begun to turn: its rear end does not pass there.
  let rear=9,turns=0,m=null,s=null,until=0;const off=()=>{const c=Math.cos(m.a),i=Math.sin(m.a),x=s[0]-m.x,z=s[1]-m.z,l=x*i+z*c,b=x*c-z*i;return Math.hypot(Math.max(0,l-.3,(m.n?-1.95:-2.35)-l),Math.max(0,Math.abs(b)-(m.n?.475:.39)))}
  run(.8,(t,q,line)=>{if(s){rear=Math.min(rear,off());if(t>until){s=line.eye=null;until=t+9}}else if(t>until&&(m=q.cars.find(m=>m.now==='a'&&Math.abs(m.spin)>.02))){const a=m.a+.5*Math.sign(m.spin);s=[m.x-2.55*Math.sin(a),m.z-2.55*Math.cos(a)];line.eye={x:s[0],z:s[1],dx:0,dz:1};until=t+6;turns++}})
  assert(turns>20&&rear>.3,'turns into somebody '+[turns,rear]);console.log('Tours person in the way OK: moving stackers keep '+near.toFixed(2)+' m, turning ones '+rear.toFixed(2)+' m')}
}
if(process.argv[2])parts[process.argv[2]]()
else{const {spawn}=require('child_process');for(const p of Object.keys(parts))spawn(process.execPath,[__filename,p],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1})}
