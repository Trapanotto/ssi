// Exercise the actual scene and controls offline without a GPU or browser.
const fs=require('fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('warehouse.js','utf8')
 .replace(/new T.WebGLRenderer\(.*?\), scene/,'{shadowMap:{},setSize(){},setPixelRatio(){},setRenderTarget(){},render(){},domElement:{width:1920,height:1080}}, scene')
 .replace(/scene.environment=skyLight.*/,'')
const setup=`
class Path2D{};const devicePixelRatio=1;let onkeydown,onkeyup,onblur,onmouseup,onmousemove,onresize
const dummy=new Proxy({},{get:(o,k)=>k==='data'||k==='classList'?dummy:k==='textContent'?o[k]:()=>dummy})
const controls=Object.fromEntries(['#item0','#item1','#item2','#pickNow','#phase','#unit','#start','#bill'].map(id=>[id,{classList:dummy}]))
const document={body:dummy,createElement:()=>dummy,querySelector:id=>controls[id]||dummy}
const innerWidth=1920,innerHeight=1080,requestAnimationFrame=()=>{}
`
const test=`
require('./mechanics.cjs')({F,T,assert,operators})
let total=0
scene.traverse(o=>{if(o.isInstancedMesh){total+=o.count;o.computeBoundingSphere();assert(Number.isFinite(o.boundingSphere.radius))}})
console.log(total,'instances')
{
 // The guided flight runs to its end, moves smoothly within a shot and gives the view back.
 visit(4);const eye=cam.position.clone();onkeydown({code:'Enter',key:'Enter'});assert(tour.on&&follow);let shot=0,past=null,shots=1
 for(let k=0;k<6000&&tour.on;k++){tour.step(.05);if(!tour.on)break;if(tour.i!==shot){shot=tour.i;shots++;past=null}if(past)assert(past.distanceTo(cam.position)<.16,'Flight jumps in shot '+shot);past=cam.position.clone()}
 assert(!tour.on&&!follow&&shots===26,'Flight ends '+shots);assert(eye.distanceTo(cam.position)<.001,'View is not restored')
 onkeydown({code:'Enter',key:'Enter'});onkeydown({code:'KeyT',key:'t'});assert(!tour.on,'An order ends the flight');onkeydown({code:'KeyT',key:'t'});console.log('Guided flight OK',shots)
}
{const R=mobileRacks.racks;visit(23);cam.position.set(48.6,1.67,R.z[0]+.24);cam.rotation.set(0,-Math.PI/2,0,'YXZ');for(let i=0;i<9000&&(R.moving||R.open===0);i++)mobileRacks.step(.05,null);operate.update(true);assert.equal(operate.now?.text,'Gasse 1 öffnen');onkeydown({code:'Semicolon',key:'ö'});operate.update(true);assert.equal(operate.now?.text,null);assert(operate.press(),'A press while the racks travel is answered');for(let i=0;i<4000&&(R.open!==0||R.moving);i++)mobileRacks.step(.05,cam.position);assert.equal(R.open,0,'The visitor gets the aisle')
 {let n=0;for(const v of ride.vehicles){const [x,z]=v.pose();cam.position.set(x+1,1.67,z);ride.board(v);yaw=0;move(.02);assert(ride.on);let past=cam.position.clone(),way=0;for(let i=0;i<6000&&(i<200||way<2);i++){advanceFleet(.05);move(.05);const d=past.distanceTo(cam.position);assert(d<.35,'Ride jumps '+v.name+' '+d);way+=d;past=cam.position.clone()}assert(way>1,'Ride stands still '+v.name);assert.equal(ride.controls().length,1);assert.equal(ride.leave(),'Abgestiegen.');assert(!ride.on&&cam.position.y<1.7&&Math.hypot(cam.position.x-v.pose()[0],cam.position.z-v.pose()[1])<7.5);n++}console.log('Ride along OK',n)}
 visit(22);cam.position.set(50.7,1.67,-32.4);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Not-Halt drücken');operate.press();for(let i=0;i<20;i++)pickCell.step(.05);const p={...pickCell.cell.tip};for(let i=0;i<40;i++)pickCell.step(.05);assert.deepEqual({...pickCell.cell.tip},p,'The robot stands');operate.update(true);assert.equal(operate.now?.text,'Not-Halt entriegeln');operate.press()
 const m=amadeus.trucks[0];m.halt=true;for(let i=0;i<40;i++)amadeus.step(.05,null);const q=[m.x,m.z,m.a,m.lift];for(let i=0;i<40;i++)amadeus.step(.05,null);assert.deepEqual([m.x,m.z,m.a,m.lift],q,'The truck stands');cam.position.set(-40,1.67,8);operate.update(true);assert(!m.halt);console.log('Visitor controls OK')}
{let seen=0;for(const g of insight.tags){const q=insight.read(g);assert(q.name&&q.state&&['ok','warn','idle'].includes(q.tone)&&q.values.length===2,q.name);for(const [l,v] of q.values)assert(l&&v!==undefined&&!/NaN|undefined|Infinity/.test(v),q.name+' '+l+' '+v);seen++}
 insight.toggle(true);for(const i of [0,4,12,23,24]){visit(i);cam.updateMatrixWorld(true);insight.update(.6,1600,900,false);assert(insight.count<=9)}insight.toggle(false);console.log('Live figures OK '+seen)}
// Nobody who only looks at a station from its viewpoint may bring the plant to a halt.
for(const i of [0,1,2,8,18,19]){const [x,z]=spots[i],q=new transit.constructor(10.86);let held=0;for(let k=0;k<600;k++){q.step(.1,{x,z});if(q.backpressure)held++}assert.equal(held,0,'Viewpoint '+i+' blocks the FastBots')}console.log('Viewpoints clear of the lanes OK')
for(const i of [18,19,20,21,22,23,24,25,26,27,28,29]){visit(i);assert(free(cam.position.x,cam.position.z),'Destination '+i+' is blocked')}
for(let j=1;j<=10;j++){
 onkeydown({code:'Digit'+(j%10),key:String(j)})
 const p=cam.position, start=p.clone()
 move(0);assert.equal(dummy.textContent,["SSI Flexi","FastBots","Pick Station","Wareneingang","Versand","Palettierung","Ladestationen","Leitstand","Besuchergalerie","Sortierung"][j-1]);assert(free(p.x,p.z),'Start '+j)
 onkeydown({code:'KeyW'})
 for(let k=0;k<90;k++){move(1/60);assert(free(p.x,p.z))}
 onkeyup({code:'KeyW'})
 assert(p.distanceTo(start)>.1,"walk "+j)
 console.log(j,p.distanceTo(start))
}
visit(2);visit(2);move(0);assert.equal(dummy.textContent,"Pick Station")
visit(8);visit(8);move(0);assert.equal(dummy.textContent,"Besuchergalerie");assert(free(cam.position.x,cam.position.z))
setPlan(true);let fixed=cam.position.clone();keys.KeyW=true;move(.1);assert(cam.position.equals(fixed));setPlan(false)
deck=false;let min=Infinity
for(let t=0;t<36;t+=.05){
 fleetUpdates.forEach(f=>f(t))
 for(let i=0;i<bots.length;i++){
  for(let j=i+1;j<bots.length;j++)min=Math.min(min,bots[i].position.distanceTo(bots[j].position))
 }
}
console.log('Min. centre distance',min)
assert(min>1.15)
cam.position.copy(bots[0].position);assert(!free(cam.position.x,cam.position.z))

cam.position.set(57.8,1.67,9.57);deck=false;yaw=Math.PI/2;keys={KeyW:true}
for(let j=0;j<234;j++)move(1/60)
assert(deck&&cam.position.y>7)
yaw=-Math.PI/2
for(let j=0;j<234;j++)move(1/60)
assert(!deck&&cam.position.y<1.8)
console.log('Gallery ascent and descent OK')
// Exercise the same pooled objects and the live tracking controls throughout both routes.
for(const key of ['KeyT','KeyN']){
 const before=fleetTime
 onkeydown({code:key})
 assert(follow && (tracked.pallet === (key==='KeyT')))
 assert.equal(fleetTime,before)
 const row=orders.find(r=>r.o===tracked)
 const sku=row.sku
 const o=tracked
 const owner=orders[o.i*F.poolSize+F.mod(o.last,F.poolSize)]
 onkeydown({code:'KeyB'})
 assert(returnView&&tracked===o&&fleetTime===before)
 for(let q=row.age;q<o.end;q+=.5){
  fleetTime=o.at+q
  if(q>=F.emptyEnd(o.i)&&returnView)onkeydown({code:'KeyB'})
  advanceFleet(0);updateOrders(fleetTime);focusLoad()
  assert.equal(row.o,o)
  assert.equal(row.sku,sku);assert(sku.visible)
  assert.equal(row.bin.visible,q>=F.fillAt(o.i)&&q<F.emptyEnd(o.i))
  assert(subject.distanceTo((q>=F.releaseTime&&q<F.emptyEnd(o.i)?row.bin:sku).position)<1e-5)
  assert.equal(row.cart.visible,o.terminal&&q>=o.cartStart)
  if(q>=o.cartStart){
   assert.equal(owner.o.id,o.id)
   assert(owner.cart.visible)
  }
  if(q>5.24&&q<16.2)assert(row.bin.position.distanceTo(bots[o.bot].position.clone().setY(bots[o.bot].userData.deck.position.y))<.0001)
  const on=(carrier,h)=>carrier.position.clone().add(new T.Vector3(0,h,0).applyQuaternion(carrier.quaternion))
  if(q>=F.fillAt(o.i)&&q<24.21)assert(sku.position.distanceTo(on(row.bin,F.stockHeight))<.0001)
  if(q>=F.releaseTime)assert(sku.position.distanceTo(owner.cart.position.clone().add(new T.Vector3(o.offset,.095,0).applyQuaternion(owner.cart.quaternion)))<.0001)
  if(q>=o.packAt+o.ticket.delay+10.46)assert(owner.lid.position.distanceTo(on(owner.cart,.264))<.0001)
 }
 fleetTime=o.at+o.end+.02;updateOrders(fleetTime)
 assert(!sku.visible && !row.cart.visible && !row.bin.visible)
 console.log('Shipment',o.id,'delivered to WA',o.door===35?10:o.door===25?9:11)
}
const beforePick=fleetTime
onkeydown({code:'KeyP'})
assert.equal(fleetTime,beforePick)
assert(tracked.count>1&&fleetTime-tracked.at<26)
const sampling=tracked
const worldTime=fleetTime
const nextPart=(sampling.part+1)%sampling.count
chips[nextPart].onclick()
assert.equal(tracked.part,nextPart)
assert.equal(tracked.id,sampling.id)
assert.equal(fleetTime,worldTime)
chips[sampling.part].onclick()
assert.equal(tracked,sampling)
fleetTime=sampling.at+sampling.lag+28.7
advanceFleet(0);updateOrders(fleetTime);focusLoad();showProgress()
const groupRows=orders.filter(row=>row.o.id===sampling.id)
assert.equal(groupRows.length,sampling.count)
assert.equal(groupRows.filter(row=>row.cart.visible).length,1)
assert(groupRows.every(row=>row.sku.visible))
assert.equal(new Set(groupRows.map(row=>row.sku.position.x.toFixed(3))).size,sampling.count)
for(let j=0;j<sampling.count;j++)assert(chips[j].textContent.includes('Im Karton'))
console.log('Consolidated',sampling.id,sampling.count,'distinct articles in one carton')
const waiting=F.order(7,42)
fleetTime=waiting.at+waiting.packAt+11
advanceFleet(0);updateOrders(fleetTime)
selectLoad(orders[7*F.poolSize+42].o)
focusLoad();showProgress()
assert(packMonitors[3].hold.visible&&packMonitors[3].sensors[2].visible)
assert(phaseLabel.textContent.includes('Warten'))
const queued=subject.clone()
fleetTime+=2
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(queued.equals(subject))
fleetTime+=4
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(subject.z>queued.z&&subject.z<36)
fleetTime=waiting.at+waiting.packAt+waiting.ticket.d
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(Math.abs(subject.z-36)<1e-6)
console.log('Queue released in sequence, time preserved on camera changes')
const atL=fleetTime
onkeydown({code:'KeyL'})
assert(follow&&tracked.terminal&&fleetTime===atL&&fleetTime>tracked.at+tracked.packAt)
for(const n of [41,42]){
 const o=F.order(7,n),row=orders[7*F.poolSize+n]
 const {head,bridge,jaws,roll}=packMonitors[3].machine
 const scheduled=o.at+o.packAt+o.ticket.delay
 let last,tagged=0
 for(let j=0;j<=340;j++){
   const s=7+j/50
   fleetTime=scheduled+s
   advanceFleet(0);updateOrders(fleetTime)
   assert.equal(row.o.n,n)
   assert(row.cart.visible&&row.lid.visible)
   const p=row.lid.position,b=row.cart.position
   if(last)assert(p.distanceTo(last)<.054,'Cover position jump')
   last=p.clone()
   if(s<F.capPickup)assert(Math.hypot(p.x-o.pack-F.magazineX,p.y-F.magazineY,p.z-36)<1e-6)
   if(s>=F.capPickup&&s<F.capRelease){
     assert.equal(head.position.x,bridge.position.x)
     assert(Math.hypot(p.x-head.position.x,p.y+F.capTop-head.position.y,p.z-head.position.z)<1e-6,'Suction lost')
     assert(head.position.y+.834>=bridge.position.y)
   }
   if(s>9.74&&s<10.32){
     assert(Math.abs(b.z-36)<1e-6)
     for(const jaw of jaws)assert(Math.abs(Math.abs(jaw.position.x-b.x)-.284)<1e-6)
   }
   if(s>F.capSeat)assert(p.distanceTo(b.clone().add(new T.Vector3(0,.264,0)))<1e-6)
   if(b.z<38.2335)assert(!row.tag.visible)
   if(row.tag.visible){
     tagged++
     assert(row.tag.scale.z>0&&row.tag.scale.z<=1)
     if(row.tag.scale.z<1)assert(Math.abs(row.tag.position.z-.0665*row.tag.scale.z-roll.position.z)<1e-6)
   }
 }
 assert(tagged>5&&row.tag.scale.z===1)
}
console.log('Magazine, vacuum contact, centring, pressure, release and rolling label OK')
stopWatch()
onkeydown({code:'KeyB'})
assert(tracked&&returnView&&follow)
const oldBin=orders.find(r=>r.o===tracked).bin,prior=tracked
const changeAt=prior.at+F.emptyEnd(prior.i)
for(let dt of [-.08,-.001,.001,.08]){
 fleetTime=changeAt+dt;advanceFleet(0);updateOrders(fleetTime);focusLoad()
 const current=orders.find(r=>r.o===tracked)
 assert.equal(current.bin,oldBin)
 assert(current.bin.visible)
 assert.equal(tracked.unit,prior.unit)
 assert.equal(tracked===prior,dt<0)
}
stopWatch()
console.log('Live tote retained across refill and job switch')
// A pedestrian crosses a loaded trip at floor level, using the real WASD mover.
fleetTime=8;advanceFleet(0);updateOrders(fleetTime)
onkeydown({code:'KeyR'})
assert(follow&&tracked&&fleetTime-tracked.at<5.05)
stopWatch()
cam.position.set(-48,1.67,5.04);deck=false;yaw=0;pitch=0
const carrier=bots[0],driver=transit.vehicles[0],load=orders[0]
assert.equal(load.o.n,0)
function pedestrianStep(){
 advanceFleet(1/50,cam.position);updateOrders(fleetTime)
 move(1/50)
 assert(Math.hypot(cam.position.x-carrier.position.x,cam.position.z-carrier.position.z)>.758)
 if(load.age>=5.24&&load.age<=16.2){
   const expected=carrier.position.clone().setY(carrier.userData.deck.position.y)
   assert(load.bin.position.distanceTo(expected)<1e-6)
   assert(load.sku.position.distanceTo(expected.add(new T.Vector3(0,F.stockHeight,0)))<1e-6)
 }
}
onkeydown({code:'KeyW'})
for(let j=0;j<45;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<52;j++)pedestrianStep()
assert(driver.blocked&&driver.rate===0&&carrier.userData.stop.visible)
const held=carrier.position.clone(),heldBin=load.bin.position.clone()
const other=transit.vehicles[33].clock
for(let j=0;j<80;j++)pedestrianStep()
assert(held.equals(carrier.position)&&load.bin.position.equals(heldBin))
assert(transit.vehicles[33].clock>other+1.5)
onkeydown({code:'KeyW'})
for(let j=0;j<49;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<83;j++)pedestrianStep()
assert(!driver.blocked&&held.distanceTo(carrier.position)>.9)
for(let j=0;j<380;j++)pedestrianStep()
assert(load.age>F.transferOut&&load.bin.position.z>11.42)
console.log('WASD crossing, independent stop, loaded restart and delivery OK')
for(const [key,id] of [['KeyX',10],['KeyC',11],['KeyU',12]]){
 onkeydown({code:key});move(0)
 assert(free(cam.position.x,cam.position.z),'Pallet area spawn '+id)
 assert.equal(cam.position.x,spots[id][0])
}
for(const [key,mode] of [['KeyI','pallet'],['KeyJ','case'],['KeyO','order']]){
 const now=inventory.time
 onkeydown({code:key});assert(follow&&freight.mode===mode)
 assert.equal(now,inventory.time)
 for(let j=0;j<50;j++){
   inventory.advance(.1);wing.update();focusFreight()
   assert(Number.isFinite(cam.position.z))
   const {u,part}=freight
   const g=wing.used.get(u)
   if(g&&follow){
     const pos=mode==='pallet'||!u.l.manual?g.base.position:g.cases[mode==='case'?part:3].position
     assert(Math.hypot(subject.x-pos.x,subject.z-pos.z-NORTH)<1e-5)
   }
 }
 stopWatch()
}
console.log('Pallet store navigation and order, article and pallet tracking OK')
onkeydown({code:'F3',preventDefault(){}})
move(0)
assert(cam.position.x<-80&&Math.abs(cam.position.y-6.28)<.03)
onkeydown({code:'KeyW'})
for(let i=0;i<100;i++)move(.02)
onkeyup({code:'KeyW'})
assert(cam.position.z>=66.43+NORTH&&cam.position.z<66.56+NORTH&&free(cam.position.x,cam.position.z))
const saved=cam.position.clone()
onkeydown({code:'F2',preventDefault(){}})
assert(follow&&freight.u===inventory.yard.load)
const rma=freight.u
let base=wing.used.get(rma).base
for(let n=0;n<340;n++){
 inventory.advance(.25);wing.update();focusFreight()
 assert(freight.u===rma&&wing.used.get(rma).base===base)
 assert(Number.isFinite(cam.position.x)&&base.visible)
 assert(Math.hypot(base.position.x-subject.x,base.position.z+NORTH-subject.z)<.001)
}
stopWatch()
assert(cam.position.distanceTo(saved)<.001)
onkeydown({code:'KeyY'})
focusFreight()
assert(follow&&freight.mode==='pallet'&&!freight.u.l.manual)
for(let n=0;n<800&&(freight.waiting||inventory.time-freight.u.out<Stock.wrapStart);n++){
 inventory.advance(.5);wing.update();focusFreight()
}
assert(!freight.waiting&&Math.abs(subject.x-Stock.wrapperX)<.01)
stopWatch()
console.log('West yard, guardrail, R01 load identity, follow and wrapping station OK')
onkeydown({code:'F4',preventDefault(){}})
assert(freight.mode==='shipping'&&follow)
let crossings=0,loaded=0,dispatched=0
const retained=new Map()
for(let n=0;n<1400;n++){
 inventory.advance(.25);wing.update();focusFreight()
 assert(Number.isFinite(cam.position.x))
 const t=inventory.time
 for(const u of inventory.units){
   if(!u.trip||t<u.go||t>=u.trip.gone)continue
   const g=wing.used.get(u)
   for(let k=0;k<(u.l.manual?4:12);k++){
     const c=g.cases[k],key=u.id+'-'+k
     if(c.position.x<73)continue
     if(retained.has(key))assert(retained.get(key)===c)
     retained.set(key,c)
     assert(c.visible)
     if(c.position.x<81)crossings++
     if(u.delivered)loaded++
     if(t>u.trip.close+5)dispatched++
   }
 }
}
assert(crossings>0&&loaded>0&&dispatched>0)
stopWatch()
console.log('WA19 trailer, load continuity and departure OK',retained.size)
// Twenty-five minutes of the supporting areas inside the finished building: every
// way is free of fixtures and every load finds a model.
assert(workforce.length>=31)
{
 const A=annex.flow,hits=new Set(),slack={fork:.10,cage:.10,cart:.16,bot:.28,walk:.12}
 const fixed=blocks.filter(([x,z,w,d])=>!(Math.abs(x+47.257)<.1&&Math.abs(z-13.41)<.1)&&!(Math.abs(x-14.6)<.1&&Math.abs(z-53.9)<.1))
 for(let k=0;k<15000;k++){
  annex.step(.1,A.fleet+.1,null)
  if(k%20===0)annex.view(2,cam.position)
  if(k%3===0)for(const m of A.movers)for(const [x,z,r] of m.circles())for(const [a,b,w,d] of fixed){
   if(Math.abs(x-a)>w/2+r||Math.abs(z-b)>d/2+r)continue
   if(Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-d/2))<r-slack[m.kind])hits.add(m.name+' '+[a,b,w,d].map(v=>v.toFixed(1)))
  }
 }
 assert.deepEqual([...hits],[])
 assert(A.shipped>0&&A.repaired>1)
 console.log('Supporting areas: free ways, models for',A.loads.size,'loads OK')
}
require('./verify-static.cjs')(scene,F,T,assert)
scene.updateMatrixWorld()
scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
`
eval(require('esbuild').buildSync({stdin:{contents:setup+source+test,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)




