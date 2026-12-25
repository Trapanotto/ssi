const assert=require("node:assert/strict")
const S=(()=>{const module={exports:{}};eval(require("esbuild").buildSync({entryPoints:['stock.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
// Use the exported carriage vertices and both angles of the mast in the
// coordinate system of the pallet. The blades, heel and load must clear
// the dock opening and transfer rollers throughout the whole manoeuvre.
const T=require('three')
const profile=require('./studio/machines.json').parts.Carriage
const vertices=new Int16Array(Uint8Array.from(Buffer.from(profile.p,'base64')).buffer)
const corners=new Map()
for(let i=0;i<vertices.length;i+=3){
 const p=new T.Vector3(vertices[i]*.0001,vertices[i+1]*.0001,vertices[i+2]*.0001)
 corners.set(p.toArray().join(),p)
 // Subdivide the long straight blade edges, whose endpoints can lie
 // outside the pallet footprint even while they support its full length.
 if(p.z>1.47&&Math.abs(p.y-.123)<1e-5)for(let i=0;i<25;i++){
    const v=p.clone();v.z=.27+i*.05
    corners.set(v.toArray().join(),v)
 }
}
let tilt=0,angle=0,before=null
const world=new T.Vector3(),point=new T.Vector3()
for(let n=0;n<=2800;n++){
 const q=n/100,f=S.truckPose(q)
 const p=S.palletPose({state:'input',l:{manual:false,z:2.25},start:0,hold:0},q)
 tilt=Math.max(tilt,Math.abs(f.tilt));angle=Math.max(angle,Math.abs(f.steer))
 const base=new T.Matrix4().makeRotationY(Math.PI/2+f.yaw).setPosition(f.bodyX,f.ground,f.bodyZ)
 const fork=base.multiply(new T.Matrix4().makeRotationX(-f.tilt).setPosition(0,.15,1.115))
   .multiply(new T.Matrix4().makeTranslation(0,f.lift-.15-f.ground,0))
 const local=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,p[3]||0,p[4]||0,'YXZ')).setPosition(...p.slice(0,3)).invert()
 let seated=0
 for(const corner of corners.values()){
   world.copy(corner).applyMatrix4(fork)
   if(world.x>-71.69)assert(world.y>.941,'Fork hits conveyor at '+q)
   if(world.x< -79.52)assert(Math.abs(world.z)<1.2,'Outside trailer '+q)
   if(q>S.forkClear)assert(world.x<-71.69)
   point.copy(world).applyMatrix4(local)
   if(Math.abs(point.x)<=.6){
     assert(point.y<=.1245&&point.y>=.035&&Math.abs(point.z)>.075&&Math.abs(point.z)<.326,'Fork leaves opening at '+q)
     if(Math.abs(point.y-.123)<.0003)seated++
   }
 }
 if(q>4&&q<=S.forkSeat)assert(seated>=4,'Unsupported load at '+q)
 // The rear axle never slides sideways, and nothing jumps.
 if(before){
  const [g,h]=before,ax=[-.753*Math.cos(f.yaw),.753*Math.sin(f.yaw)],bx=[-.753*Math.cos(g.yaw),.753*Math.sin(g.yaw)]
  const dx=f.bodyX-ax[0]-g.bodyX+bx[0],dz=f.bodyZ-ax[1]-g.bodyZ+bx[1]
  assert(Math.abs(dx*Math.sin(g.yaw)+dz*Math.cos(g.yaw))<.0004,'Front axle slides at '+q)
  assert(Math.hypot(dx,dz)<.017&&Math.hypot(...p.slice(0,3).map((v,k)=>v-h[k]))<.035&&Math.abs(f.steer-g.steer)<.04,'Truck jumps at '+q)
 }
 before=[f,p]
 if(p[0]+.6>-71.69)assert(p[1]>=.94-1e-6,'Pallet hits conveyor at '+q)
}
assert(tilt>.04&&angle>.1)
// Separating axes of each oriented load plus the vertical axis.
const sampleOrder={l:{z:0,manual:true},sku:0,out:0,go:Infinity,state:'output'}
let separation=Infinity
for(let k=0;k<3800;k++){
 const t=S.pickAt+k/100
 const poses=Array.from({length:4},(_,i)=>S.casePose(sampleOrder,t,i))
 for(let i=0;i<4;i++)for(let j=0;j<i;j++){
   const a=poses[i],b=poses[j]
   let gap=Math.abs(a[1]-b[1])-.336
   for(const yaw of [a[3],b[3]])for(const axis of [yaw,yaw+Math.PI/2]){
     const support=p=>.288*Math.abs(Math.cos(p[3]-axis))+.226*Math.abs(Math.sin(p[3]-axis))
     const distance=Math.abs(Math.cos(axis)*(a[0]-b[0])-Math.sin(axis)*(a[2]-b[2]))
     gap=Math.max(gap,distance-support(a)-support(b))
   }
   separation=Math.min(separation,gap)
   assert(gap>.005,'Picking collision at '+t)
 }
}
console.log('Fork and pallet clear, minimum case separation in mm',separation*1000)
const inventory=new S.Inventory()
let peak=0,close=1e6,maxUnits=0,checks=0
const seen=new Set(),placed=new Set(),incoming=new Set(),slots=new Set(),states=new Set()
const last=new Map()
for(let i=0;i<34000;i++){
  const t=inventory.time
  maxUnits=Math.max(maxUnits,inventory.units.size)
  const loads=[]
  for(const l of inventory.lanes){
    assert(l.slots.every(s=>!s.blocked||!s.u),'Blocked slot occupied')
    assert(l.queue.length<=4)
    assert.equal(new Set(l.slots.map(s=>s.p.join())).size,l.slots.length)
    const u=l.crane?.u
    if(u){
      const p=S.palletPose(u,t),q=S.cranePose(l,t)
      if(t>l.crane.lift&&t<l.crane.seat)assert.deepEqual(p,q)
      if(l.crane.put)placed.add(u.id)
    }
  }
  function sample(id,p){
    if(last.has(id)){
      const d=Math.hypot(...p.slice(0,3).map((v,k)=>v-last.get(id)[k]))
      const v=d*20
      peak=Math.max(peak,v)
      assert(v<5.55,'Jump '+id+' at '+t+' '+last.get(id)+' '+p+' '+v)
    }
    assert(p.every(Number.isFinite))
    last.set(id,p);checks++
  }
  for(const u of inventory.units){
    const l=u.l,p=S.palletPose(u,t)
    states.add(u.state)
    if(u.state==='input')incoming.add(u.id)
    if(u.state==='stock')slots.add(u.slot.id)
    if(!u.returned)sample(u.carrier,p)
    if(u.order){
      seen.add(u.order.id)
      assert(u.order.sku===u.sku)
    }
    if(!l.manual&&p[0]>54)loads.push([p,u.id,.6,.473])
    if(l.manual)for(let j=0;j<4;j++){
      if(t>=(u.trip?.gone??Infinity))continue
      const a=S.casePose(u,t,j,p)
      sample(u.id+'/'+j,a)
      if(a[0]>54)loads.push([a,u.id+'/'+j,.29,.29])
      const age=S.loadAge(u,t)-j*4.2
      if(age>=0&&age<2.62&&u.state==='input'){
        const grip=S.containerHead(u,t)
        assert(Math.hypot(a[0]-grip[0],a[1]+.336-grip[1],a[2]-grip[2])<1e-6)
      }
      const s=t-u.out-S.pickAt-j*S.pickPeriod
      if(s>=0&&s<3.72)assert.deepEqual(a,S.worker(u,t).item)
    }
  }
  assert.equal(new Set([...inventory.units].filter(u=>u.l.manual&&!u.returned).map(u=>u.carrier)).size,18)
  for(let k=0;k<loads.length;k++)for(let j=0;j<k;j++){
    const [a,id,w,h]=loads[k],[b,id2,x,z]=loads[j]
    const d=Math.max(Math.abs(a[0]-b[0])-w-x,Math.abs(a[2]-b[2])-h-z)
    close=Math.min(d,close)
    assert(d>=0,'Collision at '+t+' '+id+' '+id2+' '+a+' '+b)
  }
  inventory.advance(.05)
}
console.log('Pallet checks',checks,{peak,close,maxUnits,orders:seen.size,slots:slots.size},inventory.stats)
assert(peak>2&&maxUnits<78&&close>.01&&states.size===5)
assert(inventory.stats.shipped>32&&inventory.stats.empties>12&&inventory.stats.delayed>0&&inventory.stats.holds>5)
assert([...incoming].filter(id=>placed.has(id)).length>28)
assert(36+inventory.stats.arrivals-inventory.stats.shipped===[...inventory.units].filter(u=>!u.delivered).length)
console.log('Stock, reservations, gripper contact, merge spacing and replenishment OK')
