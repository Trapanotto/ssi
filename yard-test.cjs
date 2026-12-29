const strict=require('node:assert/strict')
const {S,Y}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"import * as S from './stock.js';import * as Y from './yard.js';export {S,Y}",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const s=new S.Inventory(),y=s.yard
// Oriented rectangles in Three's XZ convention. Positive gap means separated.
function box(x,z,l,w,a=0,off=0){
 const c=Math.cos(a),b=Math.sin(a)
 return {x:x+c*off,z:z-b*off,h:l/2,w:w/2,c,b}
}
function gap(p,q){
 let clearance=-1e4
 for(const b of [p,q]){
   const a=p===b?q:p,dx=b.x-a.x,dz=b.z-a.z
   const c=Math.abs(b.c*a.c+b.b*a.b),k=Math.abs(b.b*a.c-b.c*a.b)
   clearance=Math.max(clearance,Math.abs(b.c*dx-b.b*dz)-b.h-c*a.h-k*a.w,Math.abs(b.b*dx+b.c*dz)-b.w-c*a.w-k*a.h)
 }
 return clearance
}
const fixed=[box(-161,-13.5,32,41),box(-161,153.5,32,229),box(-185,117,4,302)]
for(const x of [-109.25,-130.75])for(let i=0;i<7;i++)fixed.push(box(x-4.93,[-14,20,79,120,165,210,249][i],.19,.19))
for(let i=0;i<9;i++)for(const k of [-1,1])fixed.push(box(-81.25-i*4.5,67.1+k*.863,.28,.28))
for(const l of s.lanes)fixed.push(box(-89,l.z-2.25,18,3.28))
for(const b of [187,197,207])fixed.push(box(-89,b,18,3.28))
for(const dir of [-1,1])fixed.push(box(-120+(10.75-2.515)*dir,dir>0?15.8:81.2,.39,.51))
for(const b of [59.4,78,93,108,124,140,156,178,192,202,214,230,246,262,278,284.6])fixed.push(box(-80.504,b,.318,.318))
let clearance=1e4,moving=1e4,poles=1e4,distance=1e4,slip=0,wraps=0
const seen=new Map(),scanned=new Set(),held=new Set(),back=new Set(),sent=new Set()
let last
// Somebody keeps asking for the next lorry, so many of them come and go within the hour.
for(let n=0;n<64000;n++){
 const t=182+n*.05
 y.call(t)
 s.advance(t-s.time)
 const a=Y.lorry(y.progress)
 if(y.moving)strict(y.reserved&&!y.bridge&&!y.open,'Dock not clear')
 if(y.bridge>0)strict(y.open===1&&a.d===0)
 if(y.open>0)strict(Math.abs(a.x+80.21)<1e-5&&a.yaw===0)
 if(y.picking)strict(y.safe&&y.load===s.lanes[0].incoming)
 const trailer=box(a.x,a.z,12.64,2.7,a.yaw,-6.32)
 const cab=box(a.x-11.42*Math.cos(a.yaw),a.z+11.42*Math.sin(a.yaw),2.92,3.12,a.yaw+a.joint,-3.33)
 const axle=box(a.x,a.z,1,1,a.yaw,-2.89)
 clearance=Math.min(clearance,gap(trailer,cab))
 if(last)slip=Math.max(slip,Math.abs((axle.x-last.x)*(last.b+axle.b)/2+(axle.z-last.z)*(last.c+axle.c)/2))
 last=axle
 const train=[]
 for(let i=0;i<3;i++){
   const [x,z,r]=Y.road(y.tug-i*3.152)
   const p=box(x,z,1.45,2.415,r)
   for(const q of train)strict(gap(p,q)>.39,'Trailer overlap')
   for(const q of [trailer,cab])moving=Math.min(moving,gap(p,q))
   for(const q of fixed)poles=Math.min(poles,gap(p,q))
   train.push(p)
 }
 for(const q of fixed)for(const p of [cab,trailer]){
   const d=gap(p,q)
   if(d<distance)distance=d
   strict(d>.1,'Truck obstruction '+t+' '+JSON.stringify(q)+' '+d)
 }
 for(const u of s.units){
   if(u.rma){
     const q=t-u.start,p=S.palletPose(u,t)
     if(!seen.has(u))seen.set(u,u.carrier)
     strict.equal(seen.get(u),u.carrier)
     if(q<0)strict.deepEqual(p,Y.consignment(y))
     if(q>=0&&q<Y.returnTimes.scan-.07)strict(y.safe&&y.load===u&&y.picking)
     if(q>=Y.returnTimes.scan&&q<Y.returnTimes.scanned){strict.equal(p[0],-72.3);scanned.add(u)}
     if(q>=Y.returnTimes.end+3.6&&q<Y.returnTimes.end+8){strict(scanned.has(u)&&p[2]<69);held.add(u)}
     if(u.state==='stock'){
       strict(held.has(u)&&u.l.i===0&&u.slot.u===u)
       back.add(u)
     }
     if(u.order){strict(back.has(u));sent.add(u)}
   }
   if(!u.l.manual&&u.state==='output'&&t-u.out>=S.wrapStart&&t-u.out<=S.wrapEnd){
     const p=S.palletPose(u,t),w=S.wrapper(t-u.out)
     strict(u.l.output===u&&p[0]===S.wrapperX&&p[3]===w.angle)
     if(t-u.out>=S.wrapEnd-.05&&t-u.out<S.wrapEnd)wraps++
     for(const i of [0,1,2,3]){
       const [x,,z]=S.casePose(u,t,i,p)
       strict(Math.hypot(x-p[0],z-p[2])+Math.hypot(.288,.226)<.815)
     }
   }
 }
}
console.log({clearance,moving,poles,distance,slip,wraps,arrivals:seen.size,restored:back.size,assigned:sent.size,departures:y.completed,waits:y.waits})
strict(clearance>.15&&moving>1&&poles>.09&&distance>.1&&slip<.0001)
strict(s.stats.restored===back.size&&back.size>=6&&sent.size>=3&&y.completed>5&&y.waits>=3&&wraps>18)
strict.equal(S.wrapper(S.wrapEnd).turns,6)
// Left alone, the yard gives way to WE 01: both supply the first aisle all day long.
{const q=new S.Inventory(),own=new Set(),rma=new Set();for(let k=0;k<14400;k++){q.advance(1);for(const u of q.units)if(u.l.i===0&&Number.isFinite(u.start)&&u.start>3600)(u.rma?rma:own).add(u)}
 console.log('First aisle per hour: WE 01 '+(own.size/3).toFixed(1)+', R01 '+(rma.size/3).toFixed(1)+', shipped '+(q.stats.shipped/4).toFixed(1));strict(own.size/3>9&&rma.size/3>4,'WE 01 or R01 without a turn')}
strict(S.wrapper(S.wrapEnd).height+.205>1.185&&S.wrapper(S.wrapStart).height-.205<.075)
