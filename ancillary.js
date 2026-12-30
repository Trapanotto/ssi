// Material flow of the supporting areas: small parts picking, returned empties, route train,
// kitting, dispatch buffer, lids for the packing lines, battery charging and workshop.
// Pure logic. Every tote, pallet, cage, display and lid is counted and exists in one place.
import * as F from './flow.js'

const PI=Math.PI,clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const wrap=a=>a-2*PI*Math.round(a/(2*PI))
// Tours are filled and loaded in the order of their numbers, so none of them is left standing.
const first=tours=>tours.sort((a,b)=>a.tour-b.tour)[0]
export const forkReach=1.236,standoff=1.7,perPallet=16,perCage=8,returned=16,bundle=40,bundles=10

// ---- Tracks: polylines with rounded corners, sampled every 10 cm.
export function track(points,radius,rev=false){
 const p=[]
 for(const a of points){
  const n=p.length
  if(n&&Math.hypot(a[0]-p[n-1][0],a[1]-p[n-1][1])<1e-6)continue
  if(n>1){
   const [u,v]=[p[n-1][0]-p[n-2][0],p[n-1][1]-p[n-2][1]],[s,t]=[a[0]-p[n-1][0],a[1]-p[n-1][1]]
   if(Math.abs(u*t-v*s)<1e-6){p.pop();if(Math.hypot(a[0]-p[n-2][0],a[1]-p[n-2][1])<1e-6)continue}
  }
  p.push(a)
 }
 const raw=[p[0]]
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i],c=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1])
  const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[(c[0]-b[0])/m,(c[1]-b[1])/m]
  const turn=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),half=Math.tan(Math.abs(turn)/2)
  const t=Math.min(radius*half,i===1?l:l/2,i===p.length-2?m:m/2),r=t/half
  const n=Math.max(2,Math.ceil(r*Math.abs(turn)/.08)),side=Math.sign(turn)
  const o=[b[0]-u[0]*t-u[1]*side*r,b[1]-u[1]*t+u[0]*side*r],from=Math.atan2(b[1]-u[1]*t-o[1],b[0]-u[0]*t-o[0])
  for(let j=0;j<=n;j++)raw.push([o[0]+r*Math.cos(from+turn*j/n),o[1]+r*Math.sin(from+turn*j/n)])
 }
 raw.push(p.at(-1))
 // Resample at equal distances.
 const pts=[],at=[0]
 for(let i=1;i<raw.length;i++)at.push(at[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]))
 const len=at.at(-1),n=Math.max(1,Math.round(len/.1))
 for(let i=0,k=1;i<=n;i++){
  const s=len*i/n
  while(k<raw.length-1&&at[k]<s)k++
  const f=at[k]>at[k-1]?(s-at[k-1])/(at[k]-at[k-1]):0
  pts.push([raw[k-1][0]+f*(raw[k][0]-raw[k-1][0]),raw[k-1][1]+f*(raw[k][1]-raw[k-1][1])])
 }
 const dir=pts.map((_,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n,i+1)];return Math.atan2(b[1]-a[1],b[0]-a[0])+(rev?PI:0)})
 return {pts,dir,len,rev}
}
export function along(t,s){
 const n=t.pts.length-1,q=clip(s/Math.max(1e-6,t.len))*n,i=Math.min(n-1,Math.floor(q)),f=q-i,a=t.pts[i],b=t.pts[i+1]
 return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),t.dir[i]+f*wrap(t.dir[i+1]-t.dir[i])]
}

// Footprints as circles along the heading: distance ahead of the reference, radius.
const shapes={fork:[[1.25,.8],[0,.74],[-1.05,.7]],cage:[[.55,.56],[-.45,.42]],cart:[[.85,.52],[0,.42]],bot:[[0,.72]],walk:[[0,.42]],hand:[[-.38,.42]],train:[[.3,.66]]}
const speeds={fork:[2.3,.8],cage:[1.05,.9],cart:[1.15,1],bot:[1.5,.9],walk:[1.25,1.2],hand:[1.25,1.2],train:[1.65,.5]}

// Place of tote n on a pallet (four per layer) or in a roll cage (two per layer).
export const totePlace=(type,n)=>type==='cage'?[(n%2-.5)*.4,.215+.31*Math.floor(n/2),0]:[(n%2-.5)*.6,.17+.31*Math.floor(n/4),(Math.floor(n/2)%2-.5)*.4]
// Two cartons per layer, six layers: the load stays just below the top rail of the 1.88 m cage.
export const perParcel=12,boxPlace=n=>[(n%2-.5)*.385,.21+.268*Math.floor(n/2),0]
// Sales displays stand in a roll cage like totes, a little higher: two per layer, four layers.
export const displayPlace=n=>[(n%2-.5)*.4,.215+.41*Math.floor(n/2),0]
// Six by four packs fill a tote and the tray of one display. Tote, tray and flat blanks on the bench, more blanks beside it.
export const packs=24,packPlace=n=>[(n%6-2.5)*.092,(Math.floor(n/6)-1.5)*.086+.008],crate=[40.6,.91,-10.69],tray=[39.88,.91,-10.76],blankPile=[39.2,.916,-10.72],blankStore=[38.42,.5,-10.84]
// Centre line of a chute from the sorter to its end stop: distance -> x, y, pitch.
export const slide=(()=>{
 const p=[[F.chuteX,F.H],[62.6,F.H],[67.4,1.11],[68.9,1.02]],at=[0]
 for(let i=1;i<p.length;i++)at.push(at[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 const len=at.at(-1)-.30,pitch=p.slice(1).map((q,i)=>Math.atan2(q[1]-p[i][1],q[0]-p[i][0]))
 return {len,p,pose(s){
  let i=1;while(i<p.length-1&&at[i]<s)i++
  const u=(s-at[i-1])/(at[i]-at[i-1])
  // The carton tips over within its own length at every bend.
  let a=pitch[i-1];if(i<pitch.length&&at[i]-s<.28)a+=(pitch[i]-a)*.5*(1-(at[i]-s)/.28);if(i>1&&s-at[i-1]<.28)a+=(pitch[i-2]-a)*.5*(1-(s-at[i-1])/.28)
  return [p[i-1][0]+u*(p[i][0]-p[i-1][0]),p[i-1][1]+u*(p[i][1]-p[i-1][1]),a]
 }}
})()
export const cartPlace=n=>[.62+.44*(n%2),n<2?.86:1.17,0]
export const layer=.15
// Two bundles of blanks side by side in every layer.
export const bundlePlace=n=>[(n%2-.5)*.59,.17+layer*Math.floor(n/2),0]

export class Mover{
 constructor(name,kind,x,z,a){
  Object.assign(this,{name,kind,x,z,a,v:0,lift:.25,load:null,distance:0,steer:0,op:null,state:'Bereit',waits:0,soc:.9,idle:0,work:null,carry:null})
 }
 // Without a cage somebody only needs room for themselves and walks at their own pace.
 get gear(){return this.kind==='cage'&&!this.load?'hand':this.kind}
 get shape(){return shapes[this.gear]}
 circles(){
  const out=this.shape.map(([d,r])=>[this.x+d*Math.cos(this.a),this.z+d*Math.sin(this.a),r])
  if(this.op?.near&&this.op.cleared)out.push([...this.op.near,.3])
  return out
 }
 // Everything the vehicle will still sweep on its reserved way.
 swept(){
  if(!this.op?.legs||!this.op.cleared)return this.circles()
  const out=this.circles()
  this.op.legs.forEach((t,k)=>{
   if(k<this.op.k)return
   if(t.pivot)out.push([...t.pivot,1.1])
   for(let i=k===this.op.k?Math.floor(this.op.s/.1):0;i<t.pts.length;i+=4)for(const [d,r] of this.shape)out.push([t.pts[i][0]+d*Math.cos(t.dir[i]),t.pts[i][1]+d*Math.sin(t.dir[i]),r])
  })
  return out
 }
}
// ---- Route train: a tow tractor and four bridge frames that run exactly in its track, the cages crosswise in the frames.
// A leg from stop to stop is one reservation. The stops lie beside the aisles, so a waiting train is in nobody's way.
const E=[1,0],W=[-1,0],N=[0,-1],S=[0,1]
// Distances behind the centre of the tractor: the four frames, the driver's platform, the end of the train.
export const frames=[1.9,3.45,5,6.55],cab=.3,rear=7.15
// Place of the tractor, side from which the frames are served, and the line on which the driver turns a cage there.
export const stops={
 W:{name:'WA 08',at:[70.4,6.15],h:W,trunk:[72.35,null]},
 D:{name:'Konfektionierung',at:[41.6,-13.9],h:N,trunk:[null,-12]},
 K:{name:'Kleinteilezone',at:[42.9,-23.7],h:S,trunk:[null,-25.7]},
 T:{name:'Tourengassen',at:[68,-17.5],h:E,trunk:[66,null]}
}
const west2=32.2,ways={WK:[[70.4,-15.6],[57.5,-15.6],[53,-13.9],[west2,-13.9],[west2,-23.7]],KT:[[48,-23.7],[55,-27],[68,-27]],TW:[[68,-13.5],[65.6,-7],[65.6,16],[70.4,16]],KD:[[56.8,-23.7],[56.8,-13.9]],DK:[[west2,-13.9],[west2,-23.7]]},legs={}
// Every leg begins at the end of the standing train, so that each part always has track under it.
export const leg=(a,b)=>legs[a+b]??=(()=>{const [x,z]=stops[a].at,[[u,v]]=ways[a+b],d=Math.hypot(u-x,v-z);return track([[x-(u-x)/d*rear,z-(v-z)/d*rear],...ways[a+b],stops[b].at],2.4)})()
export class Train extends Mover{
 constructor(from,to){
  super('Routenzug','train',0,0,0);const t=leg(from,to)
  Object.assign(this,{way:t,s:t.len,stop:to,goal:null,raise:0,tour:null,slots:frames.map((_,k)=>spot('Z'+k,0,0,N)),step:spot('step',0,0,N)});[this.x,this.z,this.a]=along(t,t.len)
 }
 // Centre and heading d metres behind the tractor, carried by two axles on the track.
 pose(d,e=.45){const p=along(this.way,this.s-d+e),q=along(this.way,this.s-d-e);return [(p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(p[1]-q[1],p[0]-q[0])]}
 circles(){const out=[];for(let d=-.3;d<6.6;d+=.75){const [x,z]=d<0?[this.x-d*Math.cos(this.a),this.z-d*Math.sin(this.a)]:along(this.way,this.s-d);out.push([x,z,.66])}return out}
}
const path=(m,legs)=>{const out=[];for(const t of legs)if(t.pivot)out.push([...t.pivot,1.1]);for(const t of legs)for(let i=0;i<t.pts.length;i+=4)for(const [d,r] of m.shape)out.push([t.pts[i][0]+d*Math.cos(t.dir[i]),t.pts[i][1]+d*Math.sin(t.dir[i]),r]);return out}
const clash=(a,b)=>a.some(([x,z,r])=>b.some(([u,v,q])=>(x-u)**2+(z-v)**2<(r+q+.12)**2))

const spot=(id,x,z,h,extra)=>({id,x,z,h,load:null,...extra})
// The same place, entered from another side.
const twin=(s,extra)=>{const t={...s,...extra};for(const k of ['load','booked'])Object.defineProperty(t,k,{get:()=>s[k],set:v=>{s[k]=v}});return t}
const hub=[73.5,-15.6],west=[-33,48.7],reserve=[[47.7,-36.55],[47.7,-25.7]]
const closest=(m,list)=>list.reduce((a,b)=>!a||Math.abs(b.x-m.x)+Math.abs(b.z-m.z)<Math.abs(a.x-m.x)+Math.abs(a.z-m.z)?b:a,null)

export class Ancillary{
 constructor(){
  this.time=0;this.serial=0;this.shipped=0;this.deliveries=0;this.repaired=0;this.picked=0;this.displays=0;this.loads=new Set()
  // Pallet side of the dispatch: finished pallets, returned empties, stack of pallets.
  const lanes=(from,cages)=>Array.from({length:4},(_,j)=>{
   const k=j+from,z=-52+k*5.6
   return {k,tour:401+3*k,cages,ready:false,slots:Array.from({length:4},(_,i)=>spot('T'+k+i,62.9+1.5*Math.floor(i/2),z+(i%2?.68:-.68),W,{trunk:[cages?66:73.5,null],hubs:cages?[]:[hub]}))}
  })
  // The route train brings the roll cages, so their lanes are the ones beside its stop.
  this.lanes=lanes(0,false).concat(lanes(4,true))
  const row=(id,x)=>spot(id,x,-21.6,N,{trunk:[null,-15.6],hubs:[hub]})
  const cageRow=(id,x)=>spot(id,x,-27.4,N,{trunk:[null,-25.7],hubs:[]})
  this.fill=[[17.2,18.9].map((x,i)=>row('B'+i,x)),[41.6,40.4,42.8,44,45.2,46.4].map((x,i)=>cageRow('C'+i,x))]
  this.empties=[[21.6,23.3,25,26.7].map((x,i)=>row('E'+i,x)),[38,36.8,35.6,34.4,33.2,32,30.8].map((x,i)=>cageRow('F'+i,x))]
  this.stack=spot('S',44.54,-20.62,W,{trunk:[51,null],hubs:[[51,-15.6],hub],pile:true})
  this.block=Array.from({length:4},(_,i)=>Array.from({length:5},(_,j)=>spot('R'+i+j,47.6+1.2*i,-41.6+.9*j,N,{trunk:[null,-36.55],hubs:reserve}))).flat()
  const dock=(id,z,s,xs,dz,hubs)=>({id,z,s,state:'open',clock:0,door:1,visits:0,slots:xs.flatMap((x,j)=>[-dz,dz].map((d,k)=>spot(id+j+k,s*x,z+d,[s,0],hubs?{trunk:[s>0?73.5:-62,null],hubs}:{trunk:[76.6,null],hubs:[[72.35,z+d]],gate:[]})))})
  this.docks={
   pallets:dock('WA 07',5,1,[82.2,83.55],.56,[hub]),
   cages:dock('WA 08',15,1,[81.5,82.5,83.5],.43),
   lids:dock('WE 15',45,-1,[82.2,83.55,84.9],.56,[[-62,48.7],west])
  }
  // Chutes behind the sorter with one roll cage each; together they form one tour.
  this.parcel={tour:512,ready:false,slots:F.chuteZ.map((z,k)=>spot('U'+k,70.7,z,W,{trunk:[72.35,null],hubs:[]}))}
  // Beside the dock: empty cages for the chutes, and the yard where the route train changes full cages of a tour against
  // returned ones. The driver works there from the west, the colleague at the dock from the east. The places are so far
  // apart that nobody standing in front of one holds up somebody in the next. The ways between these places and the dock
  // are short (gate), those to the chutes lead round over the aisle (hubs).
  this.near=[74.5,75.6,76.7,77.7].map((x,i)=>spot('V'+(5+i),x,20.6,S,{trunk:[null,18],hubs:[[72.35,18]],gate:[]}))
  this.yard={tour:null,ready:false,slots:[9.1,10.15,11.2,12.25,13.3].map((z,i)=>spot('V'+i,74.8,z,W,{trunk:[76.6,null],hubs:[[76.6,15],[72.35,15]],gate:[[76.6,15]]}))}
  this.back=this.yard.slots.map(s=>twin(s,{h:E,trunk:[72.35,null],hubs:[],gate:null}))
  // Kitting: goods, empty totes and finished displays, each in a cage of its own beside the bench.
  this.kits=[42.9,44.1,45.3].map((x,i)=>spot('D'+i,x,-10.3,S,{trunk:[null,-12],hubs:[]}))
  this.kitting={goods:0,made:0,out:0,tote:null,tray:null,flat:false,blanks:8}
  this.chutes=F.chuteZ.map(z=>({z,queue:[],loop:0}));this.handed=null;this.arrived=0;this.parcels=0
  this.docks.pallets.tour=this.docks.cages.tour=null;this.owed={cages:4,totes:4*perCage}
  // Lids: four storage lanes, one supply place at every packing line.
  this.store=[35.2,36.6,38,39.4].map((z,r)=>Array.from({length:6},(_,j)=>spot('P'+r+j,-49.6+1.32*j,z,W,{trunk:[-33,null],hubs:[west]})))
  this.used=spot('Z',-42,40.9,W,{trunk:[-33,null],hubs:[west],pile:true})
  this.supply=F.packs.map((x,k)=>spot('L'+k,x-2.15,43.2,N,{trunk:[null,48.7],hubs:[west]}))
  this.magazine=F.packs.map((_,k)=>42+7*k)
  this.seals=Array.from({length:F.lanes},()=>null)
  this.zone=this.fill[1].length+this.empties[1].length
  this.lift=[0,1,2,3].map(()=>({shown:1,goal:1,tray:0,calls:0}))
  this.table={height:.1,bot:false}

  const bay1={x:76.8,z:-57,a:PI,trunk:[73.5,-57],hubs:[hub]},bay2={x:-19,z:59.3,a:-PI/2,trunk:[-19,48.7],hubs:[west]}
  this.fork1=new Mover('Stapler 1','fork',bay1.x,bay1.z,bay1.a);this.fork1.bay=this.fork1.at=bay1
  this.fork2=new Mover('Stapler 2','fork',bay2.x,bay2.z,bay2.a);this.fork2.bay=this.fork2.at=bay2
  this.train=new Train('T','W');this.runner=new Mover('Versand','cage',0,0,0)
  // The driver works in and on the train, everybody else keeps clear of it.
  this.runner.mate=this.train;this.train.mate=this.runner
  this.builder=new Mover('Konfektionierung','walk',40.15,-10.16,-PI/2)
  this.pickers=[new Mover('Kommissionierung 1','cart',13.6,-23.3,0),new Mover('Kommissionierung 2','cart',44.8,-29,PI)]
  this.pickers.forEach(p=>{p.totes=0;p.filled=0})
  this.handler=new Mover('Packmittel','walk',F.packs[1]-3.6,47.3,-PI/2)
  this.runner2=new Mover('Versand 2','cage',0,0,0)
  this.loader=new Mover('Tourenrutschen','walk',69.42,20,0)
  this.bot=new Mover('FastBot 270','bot',-47.26,13.16,PI/2)
  this.movers=[this.fork1,this.fork2,this.runner,...this.pickers,this.handler,this.bot,this.loader,this.runner2,this.train,this.builder]
  this.stock()
  this.put(this.runner2,this.post(this.near[0]));this.runner2.at=this.near[0]
  this.berth();this.runner.aboard=true;this.follow()
  this.fork1.script=this.dispatch(this.fork1);this.runner.script=this.haul(this.runner);this.train.script=this.shuttle(this.train);this.builder.script=this.build(this.builder)
  this.fork2.script=this.provide();this.pickers.forEach((p,i)=>p.script=this.pick(p,i));this.handler.script=this.refill();this.bot.script=this.service();this.loader.script=this.unload();this.runner2.script=this.deliver(this.runner2)
  this.fork1.soc=.66;this.fork2.soc=.72
 }
 put(m,[x,z,a]){m.x=x;m.z=z;m.a=a}
 create(type,where,fields={}){
  const l={id:++this.serial,type,x:where.x,z:where.z,y:where.y??0,a:Math.atan2(where.h[1],where.h[0]),n:1,totes:0,full:0,lids:0,boxes:0,displays:0,...fields}
  if(where.dock)l.y=.09
  this.loads.add(l);where.load=l;return l
 }
 stock(){
  for(const d of Object.values(this.docks))for(const s of d.slots){s.y=.09;s.dock=d}
  const amount=[4,3,3,2,4,4,2,4]
  this.lanes.forEach((l,k)=>{const n=l.cages?perCage:perPallet;for(let i=0;i<amount[k];i++)this.create(l.cages?'cage':'pallet',l.slots[i],{full:n,totes:n,tour:l.tour});l.ready=amount[k]===4})
  this.create('pallet',this.fill[0][0],{totes:4,full:4});this.create('pallet',this.fill[0][1])
  for(const [i,n] of [4,0,8,8,0].entries())this.create('cage',this.fill[1][i],{totes:n,full:n})
  this.create('pallet',this.empties[0][0],{totes:12});this.create('pallet',this.empties[0][1],{totes:16})
  for(const [i,n] of [8,8,4,0].entries())this.create('cage',this.empties[1][i],{totes:n})
  // Kitting is in the middle of a delivery of eight totes.
  this.create('cage',this.kits[0],{totes:5,full:5});this.create('cage',this.kits[1],{totes:3});this.create('displays',this.kits[2],{displays:3})
  this.kitting.goods=perCage;this.kitting.made=3
  this.create('empty',this.stack,{n:7})
  this.block.forEach((s,i)=>{if(i%5>1)this.create('cage',s)})
  this.parcel.slots.forEach((s,k)=>this.create('parcels',s,{boxes:[7,4,9,5][k],tour:this.parcel.tour}))
  for(const s of this.near)this.create('cage',s,{spare:true})
  this.arrive('pallets');this.arrive('cages');this.arrive('lids')
  // One trailer stands empty and ready for its tour.
  for(const s of this.docks.pallets.slots)if(s.load){this.loads.delete(s.load);s.load=null}
  for(const r of this.store)for(let j=0;j<3;j++)this.create('lids',r[j],{lids:bundles})
  this.create('empty',this.used,{n:2})
  this.supply.forEach((s,k)=>this.create('lids',s,{lids:[4,2,6,1][k]}))
 }
 arrive(kind){
  const d=this.docks[kind],s=d.slots
  // As many totes and pallets come back as a tour takes along.
  if(kind==='pallets')for(const p of s)this.create('pallet',p,{totes:returned})
  else if(kind==='cages'){
   // Full against empty: the carrier owes every cage and tote that he took along. Cages for the chutes come first, then
   // those for the small parts. One place in the yard stays free, otherwise nothing could be changed there.
   const room=l=>l.filter(p=>!p.load&&!p.booked).length,o=this.owed,{cages,laden}=this.circuit()
   const bare=Math.min(room(this.near),o.cages),small=clip(Math.min(room(this.yard.slots)-1,this.zone-cages,s.length-bare,o.cages-bare),0,4)
   for(let i=0;i<small+bare;i++){const n=i<small&&laden+i<this.empties[1].length-1&&o.totes>=perCage?perCage:0;o.totes-=n;o.cages--;this.create('cage',s[i],{totes:n,spare:i>=small})}
  }
  else for(const p of s)this.create('lids',p,{lids:bundles})
  d.state='open';d.clock=0;d.visits++
 }
 leave(d){d.state='closing';d.clock=0}
 // Cages of the small parts circuit, wherever they are, and those among them with empty totes. The picking zone has a place
 // for every one of them, and one more for the empty totes from kitting. With more of them zone, train and lanes could end up
 // full and wait for each other.
 circuit(){const l=[...this.fill[1],...this.empties[1],...this.train.slots,...this.yard.slots,...this.docks.cages.slots,this.runner,this.runner2].map(s=>s.load).filter(l=>l&&!l.tour&&!l.spare);return {cages:l.length,laden:l.filter(l=>l.totes>l.full).length}}


 // ---- Driving. A route is one reservation from one working place to the next, so that
 // nobody ever has to wait on a shared aisle.
 reach(m){return m.kind==='fork'?[forkReach,standoff]:[.55,.75]}
 post(s,gap=1){const m=.55+.75*gap;return [s.x-s.h[0]*m,s.z-s.h[1]*m,Math.atan2(s.h[1],s.h[0])]}
 joint(p){return p.a!==undefined?p.trunk:[p.trunk[0]??p.x,p.trunk[1]??p.z]}
 route(m,from,to){
  const fork=m.kind==='fork',r=fork?2.4:.8,tail=fork?3.2:1.6
  const P=this.joint(from),Q=this.joint(to)
  const by=from.gate&&to.gate?'gate':'hubs',mid=[P,...from[by],...[...to[by]].reverse(),Q],flat=[]
  for(const a of mid){
   flat.push(a)
   for(let n=flat.length;n>1;n=flat.length){
    const b=flat[n-2],c=flat[n-1]
    if(Math.hypot(b[0]-c[0],b[1]-c[1])<1e-6){flat.pop();continue}
    if(n>2){const o=flat[n-3];if(Math.abs((b[0]-o[0])*(c[1]-b[1])-(b[1]-o[1])*(c[0]-b[0]))<1e-6){flat.splice(n-2,1);continue}}
    break
   }
  }
  const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
  // Neighbouring places on one spur: any direction along the aisle will do.
  const side=p=>Math.abs(p.h?.[0]??Math.cos(p.a))>.5?[0,p.z>0?1:-1]:[1,0]
  const d=flat.length>1?unit(flat[0],flat[1]):side(from),e=flat.length>1?unit(flat.at(-2),flat.at(-1)):[-d[0],-d[1]]
  const legs=[],here=[m.x,m.z]
  let start=[here]
  if(from.a===undefined&&!fork&&m.load){
   // A cage is pulled straight back to the aisle and turned there on the spot. Without one a person just turns round.
   if(Math.hypot(here[0]-P[0],here[1]-P[1])>.05){const back=track([here,P],r,true);back.pivot=P;legs.push(back)}
   start=[P]
  }else if(from.a===undefined&&fork){const t=[P[0]-d[0]*tail,P[1]-d[1]*tail];legs.push(track([here,P,t],r,true));start=[t]}
  if(to.a===undefined){
   const [reach,gap]=this.reach(m),end=[to.x-to.h[0]*(reach+gap),to.z-to.h[1]*(reach+gap)]
   // Between places that face each other there is hardly an aisle to walk along: slantwise over, only the ends straight.
   if(!fork&&from.h&&flat.length===2&&Math.hypot(P[0]-Q[0],P[1]-Q[1])<1.2&&from.h[0]*to.h[0]+from.h[1]*to.h[1]<0){
    flat.splice(0,2,[end[0]-.25*to.h[0],end[1]-.25*to.h[1]])
    if(Math.hypot(start[0][0]-P[0],start[0][1]-P[1])>.5)start.push([here[0]-.25*from.h[0],here[1]-.25*from.h[1]])
   }
   legs.push(track([...start,...flat,end],r))
  }else{
   const t=[Q[0]+e[0]*(tail+.2),Q[1]+e[1]*(tail+.2)]
   legs.push(track([...start,...flat,t],r),track([t,Q,[to.x,to.z]],r,true))
  }
  return legs
 }
 straight(m,d){const c=Math.cos(m.a),s=Math.sin(m.a);return {legs:[track([[m.x,m.z],[m.x+c*d,m.z+s*d]],1,d<0)],slow:true}}
 *goto(m,to){
  if(m.at===to)return
  yield {legs:this.route(m,m.at,to)};m.at=to
 }
 // Enter, take and leave a place. Fork trucks set the height before they move in.
 *take(m,s,n){
  const fork=m.kind==='fork',y=s.y??0
  yield* this.goto(m,s)
  const l=s.load,rest=l.type==='empty'&&n&&n<l.n?l.n-n:0
  const low=y+rest*.146
  if(fork)yield {fork:low+.09-.09}
  yield this.straight(m,this.reach(m)[1])
  if(rest){l.n=rest;m.load=this.free('empty',s,{n,y:low})}
  else{m.load=l;s.load=null;l.turn=Math.abs(wrap(l.a-m.a))>PI/2?PI:0}
  if(fork)yield {fork:Math.max(low+.16,.16)};else yield {wait:1.1}
  yield this.straight(m,-this.reach(m)[1])
  if(fork)yield {fork:.25}
 }
 free(type,s,fields){const l={id:++this.serial,type,x:s.x,z:s.z,a:Math.atan2(s.h[1],s.h[0]),totes:0,full:0,lids:0,boxes:0,displays:0,...fields};this.loads.add(l);return l}
 *drop(m,s){
  const fork=m.kind==='fork',y=s.y??0
  yield* this.goto(m,s)
  const top=y+(s.pile&&s.load?s.load.n*.146:0)
  if(fork)yield {fork:top+.16}
  yield this.straight(m,this.reach(m)[1])
  if(fork)yield {fork:top};else yield {wait:.8}
  const l=m.load;m.load=null
  if(s.pile&&s.load){s.load.n+=l.n;this.loads.delete(l)}
  else{s.load=l;Object.assign(l,{x:s.x,z:s.z,y:top,a:Math.atan2(s.h[1],s.h[0])+(l.turn||0)})}
  yield this.straight(m,-this.reach(m)[1])
  if(fork)yield {fork:.25}
 }
 *charge(m){
  m.state='Fährt zum Laden';yield* this.goto(m,m.bay)
  // Parked trucks rest their forks on the floor.
  if(m.kind==='fork')yield {fork:.02}
  m.state='Lädt';m.charging=true
  const s=this.time
  yield {until:()=>m.soc>=.92||m.soc>.45&&this.time-s>40&&this.urgent(m)}
  m.charging=false
  if(m.kind==='fork')yield {fork:.25}
 }
 urgent(m){return m===this.fork1?this.fill[0].every(s=>!s.load||s.load.full>=perPallet):this.supply.some(s=>!s.load||!s.load.lids)}

 // ---- Dispatch of the pallets with a fork truck.
 *dispatch(m){
  const [fill]=this.fill,[empties]=this.empties,dock=this.docks.pallets,lanes=this.lanes.slice(0,4)
  while(true){
   const done=fill.find(s=>s.load?.full>=perPallet),gap=fill.find(s=>!s.load),bare=empties.find(s=>s.load&&!s.load.totes),room=empties.find(s=>!s.load)
   const lane=first(lanes.filter(l=>!l.ready&&l!==dock.lane&&l.slots.some(s=>!s.load)))
   if(m.soc<.22){yield* this.charge(m);continue}
   if(done&&lane){
    const slot=lane.slots.find(s=>!s.load)
    m.state='Palette in Tour '+lane.tour;yield* this.take(m,done);m.load.tour=lane.tour
    yield* this.drop(m,slot);lane.ready=lane.slots.every(s=>s.load);continue
   }
   if(gap){
    const spare=bare??(this.stack.load?.n>1?this.stack:null)
    if(spare){m.state='Leere Palette bereitstellen';yield* this.take(m,spare,1);m.load.type='pallet';yield* this.drop(m,gap);continue}
   }
   if(dock.state==='open'&&!dock.lane&&!dock.slots.some(s=>s.load)){const l=first(lanes.filter(l=>l.ready));if(l){dock.lane=l;dock.tour=l.tour}}
   if(dock.state==='open'&&dock.lane){
    const from=[...dock.lane.slots].reverse().find(s=>s.load)
    if(from){yield* this.stow(m,dock,from);continue}
   }
   if(bare&&(this.stack.load?.n??0)<14){m.state='Leergut abräumen';yield* this.take(m,bare);m.load.type='empty';yield* this.drop(m,this.stack);continue}
   if(dock.state==='open'&&!dock.lane){
    const back=dock.slots.find(s=>s.load)
    if(back&&room){m.state='Leergut entladen · '+dock.id;yield* this.take(m,back);yield* this.drop(m,room);continue}
   }
   if(m.soc<.6){yield* this.charge(m);continue}
   yield* this.goto(m,m.bay);m.state='Wartet auf Auftrag';yield {wait:1.5}
  }
 }
 // Cartons on the chutes and in their cages. A long tour must not block the dock in front of them.
 waiting(){return this.chutes.reduce((n,c,k)=>n+c.queue.length+(this.parcel.slots[k].load?.boxes||0),0)}
 *stow(m,dock,from){
  const to=[...dock.slots].reverse().find(s=>!s.load)
  m.state='Verladen Tour '+dock.tour;yield* this.take(m,from);yield* this.drop(m,to)
  if(!dock.lane.slots.some(s=>s.load)){
   // The door only closes behind the vehicle once it has left the trailer.
   dock.lane.ready=false;dock.lane.tour+=24;dock.clear=m;dock.state='sealed'
   yield* this.goto(m,m.bay);dock.lane=null;this.leave(dock)
  }
 }
 // From place to place. Both are spoken for as soon as somebody sets out.
 *shift(m,text,from,to){
  m.state=text;m.from=from;to.booked=true;yield* this.take(m,from);m.from=null;yield* this.drop(m,to);to.booked=false
 }
 // ---- The gate at WA 08: empty cages to the chutes, full ones from the chutes and from the yard into the lorry.
 *deliver(m){
  const dock=this.docks.cages,lane=this.parcel,yard=this.yard,spare=this.near
  let calm=0
  while(true){
   const gap=lane.slots.find(s=>!s.load),bare=spare.find(s=>s.load),back=dock.state==='open'&&!dock.lane&&dock.slots.find(s=>s.load),room=[...spare].reverse().find(s=>!s.load)
   if(dock.lane!==lane&&gap&&bare){yield* this.shift(m,'Leerer Rollbehälter an Rutsche '+(lane.slots.indexOf(gap)+1),bare,gap);continue}
   const to=back&&(back.load.spare?gap??room:[...yard.slots].reverse().find(s=>!s.load&&!s.booked))
   if(to){yield* this.shift(m,'Leergut entladen · WA 08',back,to);continue}
   if(dock.state==='open'&&!dock.lane&&!dock.slots.some(s=>s.load)){const l=[lane,yard].find(l=>l.ready);if(l){dock.lane=l;dock.tour=l.tour;l.hold=true}}
   if(dock.lane&&dock.state==='open'){
    const l=dock.lane,next=()=>[...l.slots].reverse().find(s=>s.load&&(l===lane||s.load.tour===l.tour))
    // The colleague at the chutes straps the open side of every cage first.
    if(l===lane)yield {until:()=>!this.loader.busy&&lane.slots.every(s=>!s.load?.boxes||s.load.strapped)}
    while(next())yield* this.shift(m,'Verladen Tour '+l.tour,next(),[...dock.slots].reverse().find(s=>!s.load))
    // The door only closes behind the vehicle once it has left the trailer.
    l.ready=l.hold=false;if(l===lane)lane.tour+=24;dock.clear=m;dock.state='sealed'
    yield* this.goto(m,l===lane?spare[0]:yard.slots[4]);dock.lane=null;this.leave(dock);continue
   }
   yield* this.goto(m,spare[0]);m.state=lane.ready||yard.ready?'Wartet auf WA 08':'Wartet auf volle Tour';yield {wait:1.5}
   // Quiet moments: check wheels, brake and frame of the next empty cage.
   const s=spare[0],[c,d]=s.h
   if(++calm%9===4&&s.load&&m.at===s){const p=[s.x-c*.92,s.z-d*.92],at=(y,v)=>[s.x-c*.40-d*v,y,s.z-d*.40+c*v];m.state='Prüft Rollbehälter';yield {work:4.6,stand:[p,p],from:at(1.36,-.12),to:at(.66,.14),item:'check'}}
  }
 }
 // ---- The driver of the route train. Loads move by hand only between the frames and the places beside a stop.
 *haul(m){
  const t=this.train
  let idle=0
  while(true){
   const job=this.errand(m)
   if(job){
    const [text,from,to,then]=job
    if(m.aboard)yield* this.alight(m)
    yield* this.shift(m,text,from,to);then?.(to.load);idle=0;continue
   }
   const to=this.onward(idle)
   if(to){
    if(!m.aboard)yield* this.board(m)
    m.state='Unterwegs · '+stops[to].name;t.goal=to;yield {until:()=>!t.goal};idle=0;continue
   }
   if(!m.aboard&&idle>4)yield* this.board(m)
   m.state='Wartet · '+stops[t.stop].name;yield {wait:1.5};idle+=1.5
  }
 }
 // Up onto the platform and round to the steering wheel, and down again on the side of the stop.
 *board(m){
  const p=this.train.step,[c,d]=p.h
  m.state='Steigt auf';yield* this.goto(m,p)
  yield {legs:[track([[m.x,m.z],[p.x+.38*c,p.z+.38*d]],1)]};yield {turn:this.train.a,about:[p.x,p.z]};m.aboard=true
 }
 *alight(m){
  const p=this.train.step,[c,d]=p.h
  m.aboard=false;m.state='Steigt ab';yield {turn:Math.atan2(-d,-c),about:[p.x,p.z]};yield {legs:[track([[m.x,m.z],this.joint(p)],1)]};m.at=p
 }
 // The next thing to do at this stop: text, from, to, and what is noted afterwards.
 errand(m){
  const t=this.train,[C,F]=[this.fill[1],this.empties[1]],lanes=this.lanes.slice(4),near=l=>closest(m,l)
  const on=f=>t.slots.filter(s=>s.load&&f(s.load)),free=t.slots.filter(s=>!s.load),bare=s=>s.load?.type==='cage'&&!s.load.totes
  const kit=on(l=>l.kit),empty=on(l=>l.totes&&!l.full&&!l.tour),hull=on(l=>l.type==='cage'&&!l.totes&&!l.tour&&!l.kit)
  if(t.stop==='W'){
   // Full against returned. Cages that are still in the lorry keep their places.
   const back=near(this.back.filter(s=>s.load&&!s.load.tour)),tour=near(on(l=>l.tour)),bays=this.back.filter(s=>!s.load&&!s.booked),due=this.docks.cages.slots.filter(s=>s.load&&!s.load.tour&&!s.load.spare&&this.runner2.from!==s).length
   if(back&&free.length)return [back.load.totes?'Leerbehälter auf den Routenzug':'Leerer Rollbehälter auf den Routenzug',back,closest(back,free)]
   if(tour&&bays.length>due)return ['Tour '+t.tour+' bereitstellen',tour,closest(tour,bays),()=>{if(!on(l=>l.tour).length){this.yard.tour=t.tour;this.yard.ready=true;t.tour=null}}]
  }
  if(t.stop==='K'){
   const room=F.filter(s=>!s.load),gaps=C.filter(s=>!s.load),spare=F.filter(bare),full=C.filter(s=>s.load?.full>=perCage)
   if(room.length&&empty.length){const s=near(empty);return ['Leerbehälter bereitstellen',s,closest(s,room)]}
   // What is on board goes first, so that every full cage that is taken frees a frame again.
   if(gaps.length&&(hull.length||spare.length)){const s=near(hull.length?hull:spare);return ['Leeren Rollbehälter bereitstellen',s,closest(s,gaps)]}
   if(kit.length<2&&full.length&&free.length+kit.length>2&&this.due()){
    // A delivery for kitting: a bare cage for the displays and a full one. Another frame stays free to change there.
    const s=near(kit.length?full:[...C,...F].filter(s=>bare(s)&&s!==this.pickers[1].place))
    if(s)return ['Ware für die Konfektionierung',s,closest(s,free),l=>{l.kit=true}]
   }
   const lane=!kit.length&&this.open()
   if(lane&&full.length&&free.length){const s=near(full);return ['Rollbehälter für Tour '+lane.tour,s,closest(s,free),l=>{l.tour=lane.tour}]}
   if(room.length&&hull.length){const s=near(hull);return ['Leeren Rollbehälter bereitstellen',s,closest(s,room)]}
   // Without any cage to fill, the reserve helps out.
   if(gaps.length&&!C.some(s=>s.load&&s.load.totes<=perCage-4)&&this.circuit().cages<this.zone&&this.front())return ['Leeren Rollbehälter holen',this.front(),near(gaps)]
   // It gets the cage back as soon as there is one too many here.
   if(!gaps.length&&spare.length>1&&this.behind())return ['Leerer Rollbehälter in die Reserve',near(spare),this.behind()]
  }
  if(t.stop==='D'){
   // Finished cages first, then the new delivery takes their places.
   const over=n=>n&&(n>=perCage||this.due()),made=this.kits.find(s=>over(s.load?.displays)),done=this.kits.find(s=>!s.load?.full&&over(s.load?.totes)),spot=this.kits.filter(s=>!s.load),lane=this.open()
   if(made&&free.length&&lane)return ['Displays für Tour '+lane.tour,made,closest(made,free),l=>{l.tour=lane.tour;this.kitting.out+=l.displays}]
   if(done&&free.length)return ['Leerbehälter zur Kleinteilezone',done,closest(done,free)]
   if(kit.length&&spot.length){const s=near(kit);return ['Ware zur Konfektionierung',s,closest(s,spot),l=>{l.kit=false;this.kitting.goods+=l.full}]}
  }
  if(t.stop==='T'){
   const s=near(on(l=>l.tour&&l.tour!==t.tour))
   if(s){const lane=lanes.find(l=>l.tour===s.load.tour);return ['Rollbehälter in Tour '+lane.tour,s,lane.slots.find(s=>!s.load),()=>{lane.ready=lane.slots.every(s=>s.load)}]}
   // Then the oldest finished tour comes along to the lorry.
   const lane=lanes.find(l=>l.out)??(free.length>3&&first(lanes.filter(l=>l.ready)))
   if(lane){const s=[...lane.slots].reverse().find(s=>s.load);return ['Tour '+lane.tour+' auf den Routenzug',s,closest(s,free),()=>{t.tour=lane.tour;lane.out=lane.slots.some(s=>s.load);if(!lane.out){lane.ready=false;lane.tour+=24}}]}
  }
 }
 // Tour that the next full cage belongs to: the oldest one that is still being filled, counting what is on board.
 open(){return first(this.lanes.slice(4).filter(l=>!l.ready&&l.slots.filter(s=>!s.load).length>this.train.slots.filter(s=>s.load?.tour===l.tour).length))}
 // Kitting has used up its goods, and there is room in the lanes for the displays.
 due(){return this.builder.idle&&!this.kits.some(s=>s.load?.full)&&this.open()}
 // Where the train goes next, or nowhere yet. It leaves on demand: a timetable of 12 to 16 minutes moves the same number
 // of totes, but with fewer cages per trip and with stops of up to 19 minutes.
 onward(idle){
  const t=this.train,[C,F]=[this.fill[1],this.empties[1]],full=C.filter(s=>s.load?.full>=perCage).length,left=F.reduce((n,s)=>n+(s.load?.totes||0),0),on=f=>t.slots.filter(s=>s.load&&f(s.load)).length
  if(t.stop==='D')return 'K'
  if(t.stop==='T')return 'W'
  if(t.stop==='W')return !t.tour&&(full>1||left<=12&&on(l=>1)||idle>150)&&'K'
  if(on(l=>l.kit)>1)return 'D'
  // Nothing returned is on board any more: the zone has a place for all of it.
  const n=on(l=>l.tour)
  return (n>3||idle>90&&(n||left<=8)||!this.lanes.slice(4).some(l=>!l.ready))&&'T'
 }
 // At a stop the frames are places like any other, entered from its working side.
 berth(){
  const t=this.train,q=stops[t.stop],set=(s,d)=>{const [x,z]=t.pose(d);Object.assign(s,{x,z,h:q.h,trunk:q.trunk,hubs:[]})}
  t.slots.forEach((s,k)=>set(s,frames[k]));set(t.step,cab)
 }
 // Loads and driver move with the train. The rails first come up to the floor of a cage and then lift it by its edges.
 follow(){
  const t=this.train,m=this.runner
  t.slots.forEach((s,k)=>{const l=s.load;if(!l)return;const [x,z,a]=t.pose(frames[k]);l.side??=wrap(l.a-a);Object.assign(l,{x,z,y:Math.max(0,.055*t.raise-.01),a:a+l.side})})
  if(m.aboard)Object.assign(m,{x:t.x+(.38-cab)*Math.cos(t.a),z:t.z+(.38-cab)*Math.sin(t.a),a:t.a,v:t.v})
 }
 // The train itself: cages up, on to the next stop, cages down. It only moves with its driver on the platform.
 *shuttle(t){
  const lift=h=>()=>{t.raise+=clip(h-t.raise,-this.dt/1.6,this.dt/1.6);return t.raise===h}
  while(true){
   t.state='Halt · '+stops[t.stop].name;yield {until:()=>t.goal}
   t.state='Unterwegs · '+stops[t.goal].name;yield {until:lift(1)}
   yield {legs:[leg(t.stop,t.goal)],from:rear}
   t.stop=t.goal;this.berth();yield {until:lift(0)};t.goal=null
  }
 }
 // ---- Kitting: the packs of one tote make one sales display. Full totes in, displays and empty totes out.
 *build(m){
  const k=this.kitting,bench=[40.15,-10.16],home=[[bench[0],-9.6],[41.2,-9.2]],side=s=>[s.x,s.z+.75],on=([x,y,z],h=.15)=>[x,y+h,z],pack=(p,n)=>[p[0]+packPlace(n)[0],p[1]+.16,p[2]+packPlace(n)[1]]
  const at=(s,[u,y,v])=>{const c=Math.cos(s.load.a),d=Math.sin(s.load.a);return [s.x+u*c-v*d,y+.15,s.z+u*d+v*c]},lie=s=>-s.load.a+PI/2
  // Back out of one place before turning, along the aisle, and straight into the next one.
  const walk=p=>{const here=[m.x,m.z],a=here[1]<-9.8?home:[[here[0],-9.2]],b=p===bench?[...home].reverse():[[p[0],-9.2]];return {legs:[track([here,a[0]],.3,true),track([...a,...b,p],.3)]}}
  // A step to the side at the bench, so that what is handled lies right in front.
  const here=p=>{const q=[m.z<-10?p[0]:m.x,m.z];return [q,q]}
  // The blanks lie some steps away.
  const take=(item,from,grab,turn=0)=>({work:/blank/.test(item)?11:7,take:true,stand:here(from),item,from,yaw:[turn],grab:()=>{grab();m.carry=item}})
  const give=(item,to,done,turn=0)=>({work:7,give:true,stand:here(to),item,to,yaw:[0,turn],release:()=>{m.carry=null;done()}})
  while(true){
   const from=this.kits.find(s=>s.load?.full),bare=this.kits.filter(s=>s.load?.type==='cage'&&!s.load.totes)
   const made=this.kits.find(s=>s.load?.type==='displays'&&s.load.displays<perCage)??bare.shift(),back=this.kits.find(s=>s.load?.totes&&!s.load.full&&s.load.totes<perCage)??bare.shift()
   if(!from||!made||!back){m.idle=true;m.state='Wartet auf Ware';if(m.z>-10)yield walk(bench);yield {wait:1.5};continue}
   m.idle=false;m.state='Holt Ware';yield walk(side(from))
   yield take('full',at(from,totePlace('cage',from.load.totes-1)),()=>{from.load.totes--;from.load.full--},lie(from))
   yield walk(bench);yield give('full',on(crate),()=>{k.tote=packs})
   if(!k.blanks){
    m.state='Füllt Zuschnitte nach';yield take('blanks',blankStore,()=>{});yield give('blanks',on(blankPile,.07),()=>{k.blanks=8})
   }
   m.state='Faltet Tray';yield take('blank',on(blankPile,.022*(k.blanks-1)),()=>{k.blanks--})
   yield give('blank',on(tray,.01),()=>{k.tray=0;k.flat=true})
   yield {work:7,stand:[bench,bench],from:[tray[0]-.1,1.06,tray[2]-.1],to:[tray[0]+.1,1.20,tray[2]-.1],item:'fold',release:()=>{k.flat=false}}
   while(k.tray<packs){
    m.state='Display '+(k.made+1)+' · '+(k.tray+1)+' / '+packs
    yield {work:4.4,stand:[bench,bench],from:pack(crate,k.tote-1),to:pack(tray,k.tray),item:'pack',grab:()=>{k.tote--;m.carry='pack'},release:()=>{m.carry=null;k.tray++}}
   }
   m.state='Stellt Display bereit';yield take('display',on(tray),()=>{k.tray=null})
   yield walk(side(made));yield give('display',at(made,displayPlace(made.load.displays)),()=>{made.load.type='displays';made.load.displays++;k.made++},lie(made))
   m.state='Räumt Leerbehälter ab';yield walk(bench);yield take('empty',on(crate),()=>{k.tote=null})
   yield walk(side(back));yield give('empty',at(back,totePlace('cage',back.load.totes)),()=>{back.load.totes++},lie(back))
  }
 }
 // Cages can only be taken from or added at the open end of a row.
 front(){for(let i=0;i<4;i++)for(let j=4;j>=0;j--)if(this.block[i*5+j].load)return this.block[i*5+j]}
 behind(){for(let i=3;i>=0;i--)for(let j=2;j<5;j++)if(!this.block[i*5+j].load)return this.block[i*5+j]}

 // ---- Lids: goods in, storage lanes, packing lines, return of the pallets.
 *provide(){
  const m=this.fork2,dock=this.docks.lids
  const last=()=>this.store.map(r=>[...r].reverse().find(s=>s.load)).filter(Boolean)
  while(true){
   const bare=this.supply.find(s=>s.load&&!s.load.lids&&!s.busy),gap=this.supply.find(s=>!s.load)
   if(m.soc<.22){yield* this.charge(m);continue}
   const full=last().sort((a,b)=>b.x-a.x)[0]
   if(gap&&full){m.state='Deckel zu '+gap.id.replace('L','Pack 0').replace(/\d$/,d=>+d+1);yield* this.take(m,full);yield* this.drop(m,gap);continue}
   if(bare&&(this.used.load?.n??0)<12){m.state='Leere Palette abholen';yield* this.take(m,bare);m.load.type='empty';yield* this.drop(m,this.used);continue}
   if(dock.state==='open'){
    const next=dock.slots.find(s=>s.load),to=this.store.map(r=>r.find((s,i)=>!s.load&&!r.slice(i).some(q=>q.load))).filter(Boolean).sort((a,b)=>a.x-b.x)[0]
    if(next){if(to){m.state='Wareneingang WE 15';yield* this.take(m,next);yield* this.drop(m,to);continue}}
    else if((this.used.load?.n??0)>=4){
     m.state='Leerpaletten verladen';yield* this.take(m,this.used);yield* this.drop(m,dock.slots[4])
     dock.state='sealed';yield* this.goto(m,m.bay);this.leave(dock);continue
    }
   }
   if(m.soc<.6){yield* this.charge(m);continue}
   yield* this.goto(m,m.bay);m.state='Wartet auf Auftrag';yield {wait:1.5}
  }
 }
 // The line worker carries bundles of lids from the pallet to the magazine.
 *refill(){
  let calm=0
  const m=this.handler,walk=pts=>({pts,legs:[track([[m.x,m.z],...pts],.45)]})
  while(true){
   const k=[0,1,2,3].filter(k=>this.magazine[k]<=60&&this.supply[k].load?.lids>0&&!(this.fork2.op&&this.fork2.at===this.supply[k])).sort((a,b)=>this.magazine[a]-this.magazine[b])[0]
   if(k===undefined){
    // Whoever has nothing to do makes room: the truck that is held up here may bring the very lids to go on with.
    const held=this.movers.filter(q=>q!==m&&q.blocked&&q.op?.legs).map(q=>path(q,q.op.legs)),here=x=>[[x,47.3,.42]]
    if(held.some(p=>clash(p,m.circles()))){
     const to=F.packs.map(x=>x-3.6).filter(x=>Math.abs(x-m.x)>1&&!held.some(p=>clash(p,here(x)))&&!this.movers.some(q=>q!==m&&clash(here(x),q.swept()))).sort((a,b)=>Math.abs(a-m.x)-Math.abs(b-m.x))[0]
     if(to!==undefined){m.state='Macht Platz';yield walk([[m.x,47.3],[to,47.3]]);continue}
    }
    m.state='Kontrolliert Magazine';yield {wait:1}
    // Between two refills: a round to the next magazine, straightening the stack by hand.
    if(++calm%22===9){
     const home=[m.x,m.z],k0=[0,1,2,3].reduce((a,b)=>Math.abs(F.packs[b]-3.6-m.x)<Math.abs(F.packs[a]-3.6-m.x)?b:a),x=F.packs[k0],y=.93+.037*Math.ceil(this.magazine[k0]/10)
     yield walk([[x-3.6,47.3],[x-3.6,38.1],[x-1.85,38.1]])
     yield {work:4.6,stand:[[x-1.62,38.1],[x-1.62,38.1]],from:[x-1.10,y,37.95],to:[x-1.10,y-.08,38.25],item:'check'}
     yield walk([[x-3.6,38.1],home])
    }
    continue
   }
   const s=this.supply[k],x=F.packs[k],aisle=x-3.6
   m.state='Deckel für Pack 0'+(k+1);s.busy=true
   yield walk([[aisle,47.3],[aisle,43.2]])
   yield {work:4.2,stand:[[s.x-.82,s.z+(s.load.lids%2?.295:-.295)],[aisle,s.z]],from:[s.x-.2,bundlePlace(s.load.lids-1)[1]+.07,s.z+(s.load.lids%2?.295:-.295)],to:null,item:'lids',grab:()=>{s.load.lids--;m.carry='lids'}}
   yield walk([[aisle,38.1],[x-1.85,38.1]])
   yield {work:4.2,stand:[[x-1.85,38.1],[x-1.62,38.1]],from:null,to:[x-.93,.99+.037*Math.ceil(this.magazine[k]/10),38.1],item:'lids',release:()=>{m.carry=null;this.magazine[k]+=bundle}}
   yield walk([[aisle,38.1],[aisle,47.3]])
   s.busy=false
  }
 }

 // ---- Tour chutes: cartons are taken off the end stop and stacked in the roll cage.
 *unload(){
  const m=this.loader,X=69.42
  let calm=0
  while(true){
   // Not while the dispatch worker is changing the cage at this chute.
   const free=k=>{const s=this.parcel.slots[k];return !this.parcel.hold&&s.load&&s.load.boxes<perParcel&&this.chutes[k].queue[0]?.rest&&!(this.runner2.at===s&&this.runner2.op)}
   const k=[0,1,2,3].filter(free).sort((a,b)=>this.chutes[b].queue.length-this.chutes[a].queue.length)[0]
   const open=this.parcel.hold?this.parcel.slots.findIndex(s=>s.load?.boxes&&!s.load.strapped):-1
   if(open>=0){
    const z=this.chutes[open].z,s=this.parcel.slots[open],l=s.load
    m.busy=true;m.state='Sichert Rollbehälter '+(open+1)
    if(Math.abs(m.z-z)>.02)yield {legs:[track([[m.x,m.z],[X,z]],.3)]}
    yield {work:4,stand:[[X+.42,z],[X+.42,z]],from:[s.x-.42,1.32,z],to:[s.x-.42,.74,z],item:'strap',grab:()=>{l.strapped=true}}
    m.busy=false;continue
   }
   if(k===undefined){m.busy=false;m.state=this.parcel.hold?'Tour bereit zur Verladung':'Wartet auf Pakete';yield {wait:.8}
    // Quiet moments: push the cartons in the nearest cage flush.
    const j=this.chutes.findIndex(c=>Math.abs(c.z-m.z)<.02),s=j<0?null:this.parcel.slots[j],n=s?.load?.boxes
    if(++calm%14===5&&n&&!this.parcel.hold&&!(this.runner2.at===s&&this.runner2.op)){const top=boxPlace(n-1)[1]+.13;m.busy=true;m.state='Richtet Ladung aus';yield {work:4.4,stand:[[X+.40,m.z],[X+.40,m.z]],from:[s.x-.33,top,m.z-.10],to:[s.x-.33,Math.max(.62,top-.27),m.z+.10],item:'check'};m.busy=false}
    continue}
   const z=this.chutes[k].z,s=this.parcel.slots[k],l=s.load
   m.busy=true;m.state='Rutsche '+(k+1)+' · Rollbehälter '+(l.boxes+1)+' / '+perParcel
   if(Math.abs(m.z-z)>.02)yield {legs:[track([[m.x,m.z],[X,z]],.3)]}
   const [u,y]=boxPlace(l.boxes),e=slide.pose(slide.len)
   yield {work:5.2,stand:[[X,z],[X+.42,z]],from:[e[0],e[1]+.13,z],to:[s.x-u,y+.13,z],item:'box',grab:()=>{this.chutes[k].queue.shift();m.carry='box'},release:()=>{m.carry=null;l.type='parcels';l.boxes++}}
   m.busy=false
  }
 }
 // Gravity on the slide, friction on the rollers, and a queue behind the end stop.
 sliding(dt){
  // A full chute refuses cartons. They go round with the sorter and come back one by one.
  for(const c of this.chutes)if(c.loop&&c.queue.length<9&&!(c.queue.at(-1)?.s<1.2)){c.loop--;c.queue.push({s:0,v:F.speed})}
  for(const c of this.chutes)c.queue.forEach((b,i)=>{
   const stop=i?c.queue[i-1].s-.60:slide.len,gap=Math.max(0,stop-b.s)
   const want=Math.min(b.s<.6?F.speed:b.s<5.4?2.1:1.0,Math.sqrt(2*2.6*gap)+.01)
   b.v+=clip(want-b.v,-6*dt,1.7*dt);const ds=Math.min(gap,b.v*dt);b.s+=ds;b.rest=gap-ds<.004;if(b.rest)b.v=0
  })
  const p=this.parcel,sum=p.slots.reduce((a,s)=>a+(s.load?.boxes||0),0)
  if(!p.ready&&this.docks.cages.lane!==p&&p.slots.every(s=>s.load)&&(sum>=42||this.chutes.some((c,k)=>c.queue.length>2&&p.slots[k].load.boxes>=perParcel)))p.ready=true
 }

 // ---- Small parts: four order totes per round, one tray lift and three shelf bays.
 *pick(p,c){
  const fill=this.fill[c],empties=this.empties[c],size=c?perCage:perPallet
  const Z=c?-29:-23.3,turn=c?PI:0,dir=c?-1:1,aisles=[-43.44,-40.72,-38,-35.28,-32.56]
  const stop=s=>s.x-dir*.55,go=(...pts)=>pts.every(q=>Math.hypot(q[0]-p.x,q[1]-p.z)<.02)?{wait:.01}:({legs:[track([[p.x,p.z],...pts],.55)]})
  const rack=s=>n=>{const [u,y,v]=totePlace(s.load.type,n),e=Math.cos(s.load.a),f=Math.sin(s.load.a);return [s.x+u*e-v*f,y+.15,s.z+u*f+v*e]}
  // Where the picker stands: in front of the load, or beside a pallet for its far row.
  const side=(s,n)=>{if(c)return [s.x,s.z-.66];const [x,,z]=rack(s)(n);return z<s.z?[x,s.z-.97]:[s.x+(x<s.x?-.74:.74),z]}
  const lie=s=>-s.load.a+(s.load.type==='cage'?PI/2:0)
  // Round the corner of the pallet, not through it.
  const via=(s,n)=>!c&&rack(s)(n)[2]>=s.z?[side(s,n)[0],s.z-.97]:undefined
  const by=(n,z)=>[cart(n)[0],z??Z+.66]
  const cart=n=>{const [u,y]=cartPlace(n);return [p.x+u*Math.cos(p.a),y+.15,p.z+u*Math.sin(p.a)]}
  let round=c*3
  // From the handle only the near totes are in reach, the far ones are filled standing beside the cart.
  const next=()=>(c?[1,3,0,2,0]:[0,2,0,1,3])[p.filled%5],put=()=>{p.has|=1<<next();p.carry=null;p.filled++}
  while(true){
   round++
   // Deliver.
   if(p.totes){
    p.state='Wartet auf Ablageplatz'
    // A cage that the driver is about to fetch is no longer a place to fill.
    const fits=s=>s.load&&s.load.type===(c?'cage':'pallet')&&s.load.totes<=size-4&&this.runner.from!==s
    yield {until:()=>fill.some(fits)}
    const s=p.place=fill.find(fits);p.state='Übergabe an Versand'
    if(Math.abs(p.x-stop(s))>.05)yield go([stop(s),Z])
    const at=rack(s)
    while(p.totes)yield {work:0,near:side(s,s.load.totes),via:via(s,s.load.totes),stand:[by(p.totes-1),side(s,s.load.totes)],from:cart(p.totes-1),to:at(s.load.totes),yaw:[-p.a+PI/2,lie(s)],item:'full',grab:()=>{p.totes--;p.carry='full'},release:()=>{p.carry=null;s.load.totes++;s.load.full++;this.picked++}}
   }
   p.place=null;p.state='Leere Behälter holen'
   yield {until:()=>empties.some(s=>s.load?.totes>=4)}
   const s=empties.find(s=>s.load?.totes>=4),at=rack(s)
   yield go([stop(s),Z])
   while(p.totes<4)yield {work:0,near:side(s,s.load.totes-1),via:via(s,s.load.totes-1),stand:[side(s,s.load.totes-1),by(p.totes)],from:at(s.load.totes-1),to:cart(p.totes),yaw:[lie(s),-p.a+PI/2],item:'empty',grab:()=>{s.load.totes--;p.carry='empty'},release:()=>{p.carry=null;p.totes++}}
   p.filled=0;p.has=0
   const a=aisles[(round*2+c)%4],b=aisles[4],shelf=function*(self,z,x){
    yield go([x,z]);p.state='Greift Artikel · Regal'
    const up=(round+Math.round(x))%2?1:-1,h=[.55,1.0,1.45][(round+Math.round(x*3))%3]
    yield {work:4.2,stand:[[p.x,z+up*.12],[p.x,z]],from:[p.x,h,z+up*.62],to:cart(next()),item:'article',grab:()=>{p.carry='article'},release:put}
   }
   const tray=function*(self,n,x,z){
    const l=self.lift[n]
    p.state='Vertikallift '+(n+1)+' · Tablar angefordert';l.goal=0;l.want=n+round
    yield go(...x)
    yield {until:()=>l.shown>=1&&l.tray===l.want}
    p.state='Greift Artikel · Lift '+(n+1)
    for(let j=0;j<2;j++)yield {work:j?5.6:6.6,stand:[[18.2+3.62*n+(j-.5)*.7,-52.78],by(next(),-51.76)],from:[18.2+3.62*n+(j-.5)*.7,1.2,-53.62],to:cart(next()),item:'article',grab:()=>{p.carry='article'},release:put}
   }
   if(!c){
    p.state='Rundgang'
    yield go([28.3,Z],[28.3,-27.6]);yield go([28.3,a],[24.4,a]);yield* shelf(this,a,24.4);yield* shelf(this,a,20.9);yield* shelf(this,a,17.1)
    const n=round%2,x=18.2+3.62*n
    yield* tray(this,n,[[13.1,a],[13.1,-51.1],[x-.4,-51.1]])
    p.state='Zur Übergabe'
    const place=fill.find(s=>s.load&&s.load.totes<=size-4)??fill[0]
    // The last stretch crosses the fork trucks' working places: reserve it separately.
    yield go([28.3,-51.1],[28.3,-27.6]);yield go([28.3,-25.7],[13.1,-25.7],[13.1,Z],[stop(place),Z])
   }else{
    yield* tray(this,3,[[29.5,Z],[29.5,-51.1],[30.0,-51.1]])
    p.state='Rundgang'
    yield go([44.8,-51.1],[44.8,a],[39.7,a]);yield* shelf(this,a,39.7);yield* shelf(this,a,33.3)
    yield go([29.5,a],[29.5,b],[34.6,b]);yield* shelf(this,b,34.6)
    p.state='Zur Übergabe'
    const place=fill.find(s=>s.load&&s.load.totes<=size-4)??fill[0]
    yield go([44.8,b],[44.8,Z],[stop(place),Z])
   }
  }
 }

 // ---- Workshop: a FastBot leaves its charging place for maintenance and returns.
 *service(){
  const m=this.bot,home=[-47.26,13.16],y=11.3,gate=[-22.3,42],out=[[-57.6,y],[-57.6,32],[-22.3,32]]
  let hours=0
  while(true){
   m.state='Lädt';m.charging=true;yield {wait:hours++?170:12};m.charging=false
   m.state='Fährt zur Werkstatt'
   yield {legs:[track([home,[home[0],y],[home[0]+1.4,y]],.8,true),track([[home[0]+1.4,y],...out,gate],.9)]}
   yield {legs:[track([gate,[-22.3,48.7],[19.6,48.7],[19.6,53.9],[14.6,53.9]],.9)]}
   m.state='Hebebühne';this.table.bot=true;yield {until:()=>this.lifting(.70)}
   m.state='Wartung läuft';yield {wait:55}
   yield {until:()=>this.lifting(.1)};this.table.bot=false
   m.state='Fährt zur Ladestation';this.repaired++
   yield {legs:[track([[14.6,53.9],[19.6,53.9],[19.6,55.7]],.8,true),track([[19.6,55.7],[19.6,48.7],[-22.3,48.7],gate],.9)]}
   yield {legs:[track([gate,...[...out].reverse(),[home[0],y],home],.9)]}
  }
 }
 lifting(h){const t=this.table,d=clip(h-t.height,-.09*this.dt,.09*this.dt);t.height+=d;return Math.abs(h-t.height)<1e-6}

 // Two who stand in each other's way would wait for ever. The person on foot steps back into the aisle between the
 // pallets, lets the truck out and then goes on as planned.
 yields(m,mine){
  const o=m.op;if(m!==this.handler||!o.pts||o.aside||Math.abs(m.z-47.3)>.1)return false
  if(!this.movers.some(q=>q!==m&&q.blocked&&q.op?.legs&&clash(path(q,q.op.legs),m.circles())&&clash(mine,q.circles())))return false
  const back=track([[m.x,47.3],[m.x,43.2]],.45);if(this.movers.some(q=>q!==m&&clash(path(m,[back]),q.swept())))return false
  m.later={pts:[[m.x,47.3],...o.pts]};m.op={legs:[back],aside:true,k:0,s:0,t:0,retry:0};return true
 }

 advance(m,dt,visitor){
  let left=dt
  for(let guard=0;left>1e-9&&guard<8;guard++){
   if(!m.op){
    // After stepping aside the interrupted way starts again from here.
    if(m.later){m.op={pts:m.later.pts,legs:[track([[m.x,m.z],...m.later.pts],.45)]};m.later=null}else m.op=m.script.next().value
    m.work=null
    if(m.op.legs){m.op.k=0;m.op.s=m.op.from??0;m.op.retry=0}
    m.op.t=0
   }
   const o=m.op
   if(o.legs){
    if(!o.cleared){
     o.retry-=left
     if(o.retry>0)return
     // Reserve the whole way at once, otherwise stay at the working place.
     const mine=path(m,o.legs)
     const other=this.movers.find(q=>q!==m&&q!==m.mate&&clash(mine,q.swept()))
     if(other){m.blocker=other.name+' '+other.state.replace(/\d+/g,'#');o.retry=.5;if(!o.blocked){o.blocked=true;m.waits++}m.blocked=true;if(this.yields(m,mine)){m.blocked=false;continue}return}
     o.cleared=true;m.blocked=false;m.way=o.legs[0]
    }
    const t=o.legs[o.k],[top,acc]=speeds[m.gear],rest=t.len-o.s
    if(!o.s&&m.kind!=='fork'&&m.kind!=='bot'){
     // People turn on the spot before they walk off.
     const d=wrap(t.dir[0]-m.a)
     if(Math.abs(d)>.02){this.swing(m,d,left);return}
     m.spin=0
    }
    let want=Math.min(o.slow&&m.kind==='fork'?.55:t.rev?top*.42:top,Math.sqrt(2*acc*.8*Math.max(0,rest))+.02)
    // Slower through bends.
    const turned=d=>Math.abs(wrap(along(t,o.s+.9-d)[2]-along(t,o.s-d)[2])),bend=m.kind==='train'?Math.max(...[0,...frames].map(turned)):turned(0)
    want=Math.min(want,top/(1+1.5*bend))
    m.yielding=false
    if(visitor)for(const d of [0,.8,1.6,2.4]){
     const [x,z]=along(t,o.s+d)
     if(Math.hypot(visitor.x-x,visitor.z-z)<(m.kind==='fork'?1.7:m.kind==='train'?1.3:1.05)){want=0;m.yielding=true}
    }
    // Nor does the train drive on while somebody stands right beside its frames.
    if(visitor&&m.kind==='train'&&m.circles().some(([x,z])=>Math.hypot(visitor.x-x,visitor.z-z)<.95)){want=0;m.yielding=true}
    m.v+=clip(want-m.v,-2.6*left,acc*left)
    const ds=Math.min(rest,m.v*left);o.s+=ds;m.s=o.s
    const [x,z,h]=along(t,o.s);m.x=x;m.z=z;m.a=h;m.distance+=t.rev?-ds:ds
    const k=wrap(along(t,o.s+.25)[2]-along(t,o.s-.25)[2])/.5
    m.steer+=clip(Math.atan(1.649*k)*(t.rev?-1:1)-m.steer,-1.6*left,1.6*left)
    m.soc=Math.max(0,m.soc-ds*.0002)
    left=0
    if(t.len-o.s<1e-4){o.s=0;m.v=0;if(++o.k>=o.legs.length)m.op=null}
   }else if(o.fork!==undefined){
    const d=clip(o.fork-m.lift,-.34*left,.34*left);m.lift+=d;left=0
    if(Math.abs(o.fork-m.lift)<1e-6)m.op=null
   }else if(o.turn!==undefined){
    // Turning round on the platform: the feet stay where they are.
    const d=wrap(o.turn-m.a);this.swing(m,d,left);left=0
    m.x=o.about[0]+.38*Math.cos(m.a);m.z=o.about[1]+.38*Math.sin(m.a)
    if(Math.abs(d)<.02){m.spin=0;m.op=null}
   }else if(o.until){left=0;if(o.until())m.op=null}
   else{
    // Longer ways between the two places take longer.
    if(o.work===0){const [p,q]=o.stand,v=o.via??p;o.work=Math.max(5,((Math.hypot(p[0]-v[0],p[1]-v[1])+Math.hypot(q[0]-v[0],q[1]-v[1]))/1.2+.6)/.25)}
    if(o.near&&!o.cleared){
     if(this.movers.some(q=>q!==m&&clash([[...o.near,.3]],q.swept())))return
     o.cleared=true
    }
    // Only the first or the second half, where somebody walks in between.
    if(o.give&&!o.t){o.t=.62*o.work;o.a=true}else if(o.take&&!o.t)o.t=.18*o.work
    const end=o.wait??(o.take?.48*o.work:o.work),use=Math.min(left,end-o.t);o.t+=use;left-=use
    if(o.work!==undefined){
     m.work={u:o.t/o.work,from:o.from,to:o.to,item:o.item,stand:o.stand,yaw:o.yaw,via:o.via}
     if(!o.a&&o.t>=o.work*.36){o.a=true;o.grab?.()}
     if(!o.b&&o.t>=o.work*.82){o.b=true;o.release?.()}
    }
    if(o.t>=end-1e-9)m.op=null
   }
  }
 }
 // A full roll cage weighs a few hundred kilos and takes its time.
 swing(m,d,left){
  const top=m.load?1.0:m.kind==='walk'?2.4:1.5,ramp=m.load?1.4:4
  m.spin=(m.spin||0)+clip(Math.sign(d)*Math.min(top,Math.sqrt(1.6*ramp*Math.abs(d)))-(m.spin||0),-2*ramp*left,ramp*left)
  m.a+=clip(m.spin*left,-Math.abs(d),Math.abs(d))
 }
 step(dt,fleet,visitor){
  this.time+=dt;this.dt=dt
  if(Math.abs(fleet-(this.fleet??fleet))>30){this.seals.fill(null);this.handed=null}
  this.fleet=fleet
  // Lids leave the magazines exactly when the packing lines close a carton.
  for(let i=0;i<F.lanes;i++){
   const cut=n=>{const o=F.order(i,n);return o.terminal?o.at+o.packAt+o.ticket.delay+F.capPickup:-Infinity}
   if(this.seals[i]===null){let n=Math.floor((fleet-F.order(i,0).at)/12)+2;while(cut(n)>fleet||cut(n)===-Infinity)n--;this.seals[i]=n+1}
   while(cut(this.seals[i])<=fleet){const o=F.order(i,this.seals[i]);if(o.terminal&&!o.cross)this.magazine[i%F.lines]--;this.seals[i]++}
  }
  // Cartons change over from the sorter to a chute at the moment their order ends there.
  {const due=(i,n)=>{const o=F.order(i,n);return o.at+o.end},line=[2,6,10]
   this.handed??=line.map(i=>{let n=Math.floor((fleet-F.order(i,0).at)/12)+2;while(due(i,n)>fleet)n--;return n+1})
   line.forEach((i,j)=>{for(let n=this.handed[j];n<this.handed[j]+24;n++){
    const o=F.order(i,n);if(!o.terminal||o.chute<0)continue
    if(due(i,n)>fleet)break
    if(due(i,n)>fleet-dt-1e-9){
     const c=this.chutes[o.chute];this.arrived++
     if(c.queue.length>10||c.loop)c.loop++;else c.queue.push({s:(fleet-due(i,n))*F.speed,v:F.speed})
    }
    this.handed[j]=n+1
   }})}
  this.sliding(dt)
  for(const l of this.lift){
   if(l.goal===0){l.shown=Math.max(0,l.shown-dt/12);if(!l.shown){l.tray=l.want;l.goal=1;l.calls++}}
   else l.shown=Math.min(1,l.shown+dt/14)
  }
  for(const [kind,d] of Object.entries(this.docks)){
   if(d.state==='open'||d.state==='sealed')continue
   d.clock+=dt
   if(d.state==='closing'){d.door=clip(1-d.clock/4);if(!d.door){d.state='away';d.clock=0;for(const s of d.slots)if(s.load){const l=s.load;this.shipped+=l.full;this.parcels+=l.boxes;this.displays+=l.displays;if(kind==='cages'){this.owed.cages++;this.owed.totes+=l.totes}this.loads.delete(l);s.load=null}this.deliveries++}}
   else if(d.state==='away'){if(d.clock>50){this.arrive(kind);d.state='opening';d.clock=0}}
   else{d.door=clip(d.clock/4);if(d.door>=1){d.state='open';d.clock=0}}
  }
  for(const m of this.movers){
   if(m.charging)m.soc=Math.min(1,m.soc+dt*.0016)
   this.advance(m,dt,visitor)
   const l=m.load
   if(l){const d=m.kind==='fork'?forkReach:.55;l.x=m.x+d*Math.cos(m.a);l.z=m.z+d*Math.sin(m.a);l.y=m.kind==='fork'?m.lift:Math.abs(l.x)>80?.09:0;l.a=m.a+(l.turn||0);l.side=null}
  }
  this.follow()
 }
}
