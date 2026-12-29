// Material flow of the supporting areas: small parts picking, returned empties,
// dispatch buffer, lids for the packing lines, battery charging and workshop.
// Pure logic. Every tote, pallet, cage and lid is counted and exists in one place.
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
const shapes={fork:[[1.25,.8],[0,.74],[-1.05,.7]],cage:[[.55,.56],[-.45,.42]],cart:[[.85,.52],[0,.42]],bot:[[0,.72]],walk:[[0,.42]]}
const speeds={fork:[2.3,.8],cage:[1.05,.9],cart:[1.15,1],bot:[1.5,.9],walk:[1.25,1.2]}

// Place of tote n on a pallet (four per layer) or in a roll cage (two per layer).
export const totePlace=(type,n)=>type==='cage'?[(n%2-.5)*.4,.215+.31*Math.floor(n/2),0]:[(n%2-.5)*.6,.17+.31*Math.floor(n/4),(Math.floor(n/2)%2-.5)*.4]
// Two cartons per layer, six layers: the load stays just below the top rail of the 1.88 m cage.
export const perParcel=12,boxPlace=n=>[(n%2-.5)*.385,.21+.268*Math.floor(n/2),0]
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
  this.shape=shapes[kind]
 }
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
const path=(m,legs)=>{const out=[];for(const t of legs)if(t.pivot)out.push([...t.pivot,1.1]);for(const t of legs)for(let i=0;i<t.pts.length;i+=4)for(const [d,r] of m.shape)out.push([t.pts[i][0]+d*Math.cos(t.dir[i]),t.pts[i][1]+d*Math.sin(t.dir[i]),r]);return out}
const clash=(a,b)=>a.some(([x,z,r])=>b.some(([u,v,q])=>(x-u)**2+(z-v)**2<(r+q+.12)**2))

const E=[1,0],W=[-1,0],N=[0,-1]
const spot=(id,x,z,h,extra)=>({id,x,z,h,load:null,...extra})
// Fork trucks and roll cages have separate aisles.
const hub=[73.5,-15.6],walk=[70,-21.2],west=[-33,48.7],aside=[[72.35,9.6],[70,8.4],walk]

export class Ancillary{
 constructor(){
  this.time=0;this.serial=0;this.shipped=0;this.deliveries=0;this.repaired=0;this.picked=0;this.loads=new Set()
  // Pallet side of the dispatch: finished pallets, returned empties, stack of pallets.
  const lanes=(from,cages)=>Array.from({length:4},(_,j)=>{
   const k=j+from,z=-52+k*5.6
   return {k,tour:401+3*k,cages,ready:false,slots:Array.from({length:4},(_,i)=>spot('T'+k+i,62.9+1.5*Math.floor(i/2),z+(i%2?.68:-.68),W,{trunk:[cages?70:73.5,null],hubs:[cages?walk:hub]}))}
  })
  // Roll cages are pushed by hand, so their lanes are the ones closer to the dock.
  this.lanes=lanes(0,false).concat(lanes(4,true))
  const row=(id,x)=>spot(id,x,-21.6,N,{trunk:[null,-15.6],hubs:[hub]})
  const cageRow=(id,x)=>spot(id,x,-27.4,N,{trunk:[null,-24.6],hubs:[[57.3,-24.6],[57.3,-21.2],walk]})
  this.fill=[[17.2,18.9].map((x,i)=>row('B'+i,x)),[41.6,40.4].map((x,i)=>cageRow('C'+i,x))]
  this.empties=[[21.6,23.3,25,26.7].map((x,i)=>row('E'+i,x)),[38,36.8,35.6,34.4].map((x,i)=>cageRow('F'+i,x))]
  this.stack=spot('S',44.54,-20.62,W,{trunk:[51,null],hubs:[[51,-15.6],hub],pile:true})
  this.block=Array.from({length:4},(_,i)=>Array.from({length:5},(_,j)=>spot('R'+i+j,47.6+1.2*i,-41.6+.9*j,N,{trunk:[null,-35],hubs:[[57.3,-35],[57.3,-21.2],walk]}))).flat()
  const dock=(id,z,s,xs,dz,hubs)=>({id,z,s,state:'open',clock:0,door:1,visits:0,slots:xs.flatMap((x,j)=>[-dz,dz].map((d,k)=>spot(id+j+k,s*x,z+d,[s,0],{trunk:[id==='WA 08'?72.35:s>0?73.5:-62,null],hubs})))})
  this.docks={
   pallets:dock('WA 07',5,1,[82.2,83.55],.56,[hub]),
   cages:dock('WA 08',15,1,[81.5,82.5],.43,aside),
   lids:dock('WE 15',45,-1,[82.2,83.55,84.9],.56,[[-62,48.7],west])
  }
  // Chutes behind the sorter with one roll cage each; together they form one tour.
  this.parcel={tour:512,ready:false,slots:F.chuteZ.map((z,k)=>spot('U'+k,70.7,z,W,{trunk:[72.35,null],hubs:aside}))}
  // Beside the dock: returned totes waiting for small parts, and empty cages for the chutes.
  this.near=[9.4,20.6].flatMap((z,r)=>[74.5,75.6,76.7,77.7].map((x,i)=>spot('V'+(4*r+i),x,z,[0,r?1:-1],{trunk:[null,r?18:12],hubs:[[72.35,r?18:12],...aside]})))
  this.chutes=F.chuteZ.map(z=>({z,queue:[],loop:0}));this.handed=null;this.arrived=0;this.parcels=0
  this.docks.pallets.tour=this.docks.cages.tour=null
  // Lids: four storage lanes, one supply place at every packing line.
  this.store=[35.2,36.6,38,39.4].map((z,r)=>Array.from({length:6},(_,j)=>spot('P'+r+j,-49.6+1.32*j,z,W,{trunk:[-33,null],hubs:[west]})))
  this.used=spot('Z',-42,40.9,W,{trunk:[-33,null],hubs:[west],pile:true})
  this.supply=F.packs.map((x,k)=>spot('L'+k,x-2.15,43.2,N,{trunk:[null,48.7],hubs:[west]}))
  this.magazine=F.packs.map((_,k)=>42+7*k)
  this.seals=Array.from({length:F.lanes},()=>null)
  this.lift=[0,1,2,3].map(()=>({shown:1,goal:1,tray:0,calls:0}))
  this.table={height:.1,bot:false}

  const bay1={x:76.8,z:-57,a:PI,trunk:[73.5,-57],hubs:[hub]},bay2={x:-19,z:59.3,a:-PI/2,trunk:[-19,48.7],hubs:[west]}
  this.fork1=new Mover('Stapler 1','fork',bay1.x,bay1.z,bay1.a);this.fork1.bay=this.fork1.at=bay1
  this.fork2=new Mover('Stapler 2','fork',bay2.x,bay2.z,bay2.a);this.fork2.bay=this.fork2.at=bay2
  this.runner=new Mover('Versand','cage',0,0,0)
  this.pickers=[new Mover('Kommissionierung 1','cart',13.6,-23.3,0),new Mover('Kommissionierung 2','cart',44.8,-29,PI)]
  this.pickers.forEach(p=>{p.totes=0;p.filled=0})
  this.handler=new Mover('Packmittel','walk',F.packs[1]-3.6,47.3,-PI/2)
  this.runner2=new Mover('Versand 2','cage',0,0,0)
  this.loader=new Mover('Tourenrutschen','walk',69.42,20,0)
  this.bot=new Mover('FastBot 270','bot',-47.26,13.16,PI/2)
  this.movers=[this.fork1,this.fork2,this.runner,...this.pickers,this.handler,this.bot,this.loader,this.runner2]
  this.stock()
  // The dispatch worker starts behind the cage row.
  for(const [m,s] of [[this.runner,this.fill[1][1]],[this.runner2,this.near[4]]]){this.put(m,this.post(s));m.at=s}
  this.fork1.script=this.dispatch(this.fork1,0);this.runner.script=this.dispatch(this.runner,1)
  this.fork2.script=this.provide();this.pickers.forEach((p,i)=>p.script=this.pick(p,i));this.handler.script=this.refill();this.bot.script=this.service();this.loader.script=this.unload();this.runner2.script=this.deliver(this.runner2)
  this.fork1.soc=.66;this.fork2.soc=.72
 }
 put(m,[x,z,a]){m.x=x;m.z=z;m.a=a}
 create(type,where,fields={}){
  const l={id:++this.serial,type,x:where.x,z:where.z,y:where.y??0,a:Math.atan2(where.h[1],where.h[0]),n:1,totes:0,full:0,lids:0,boxes:0,...fields}
  if(where.dock)l.y=.09
  this.loads.add(l);where.load=l;return l
 }
 stock(){
  for(const d of Object.values(this.docks))for(const s of d.slots){s.y=.09;s.dock=d}
  const amount=[4,3,3,2,4,4,2,4]
  this.lanes.forEach((l,k)=>{const n=l.cages?perCage:perPallet;for(let i=0;i<amount[k];i++)this.create(l.cages?'cage':'pallet',l.slots[i],{full:n,totes:n,tour:l.tour});l.ready=amount[k]===4})
  this.create('pallet',this.fill[0][0],{totes:4,full:4});this.create('pallet',this.fill[0][1])
  this.create('cage',this.fill[1][0],{totes:4,full:4});this.create('cage',this.fill[1][1])
  this.create('pallet',this.empties[0][0],{totes:12});this.create('pallet',this.empties[0][1],{totes:16})
  this.create('cage',this.empties[1][0],{totes:8});this.create('cage',this.empties[1][1],{totes:8})
  this.create('empty',this.stack,{n:7})
  this.block.forEach((s,i)=>{if(i%5>1)this.create('cage',s)})
  this.parcel.slots.forEach((s,k)=>this.create('parcels',s,{boxes:[7,4,9,5][k],tour:this.parcel.tour}))
  for(let i=4;i<8;i++)this.create('cage',this.near[i])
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
   // The carrier returns what there is room for: totes, empty cages or nothing.
   const free=k=>this.near.slice(k,k+4).every(p=>!p.load),totes=free(4)?0:free(0)?perCage:-1
   if(totes>=0)for(const p of s)this.create('cage',p,{totes})
  }
  else for(const p of s)this.create('lids',p,{lids:bundles})
  d.state='open';d.clock=0;d.visits++
 }
 leave(d){d.state='closing';d.clock=0}

 // ---- Driving. A route is one reservation from one working place to the next, so that
 // nobody ever has to wait on a shared aisle.
 reach(m){return m.kind==='fork'?[forkReach,standoff]:[.55,.75]}
 post(s,gap=1){const m=.55+.75*gap;return [s.x-s.h[0]*m,s.z-s.h[1]*m,Math.atan2(s.h[1],s.h[0])]}
 joint(p){return p.a!==undefined?p.trunk:[p.trunk[0]??p.x,p.trunk[1]??p.z]}
 route(m,from,to){
  const fork=m.kind==='fork',r=fork?2.4:.8,tail=fork?3.2:1.6
  const P=this.joint(from),Q=this.joint(to)
  const mid=[P,...from.hubs,...[...to.hubs].reverse(),Q],flat=[]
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
  if(from.a===undefined&&!fork){
   // A cage is pulled straight back to the aisle and turned there on the spot.
   if(Math.hypot(here[0]-P[0],here[1]-P[1])>.05){const back=track([here,P],r,true);back.pivot=P;legs.push(back)}
   start=[P]
  }else if(from.a===undefined){const t=[P[0]-d[0]*tail,P[1]-d[1]*tail];legs.push(track([here,P,t],r,true));start=[t]}
  if(to.a===undefined){
   const [reach,gap]=this.reach(m),end=[to.x-to.h[0]*(reach+gap),to.z-to.h[1]*(reach+gap)]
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
  else{m.load=l;s.load=null}
  if(fork)yield {fork:Math.max(low+.16,.16)};else yield {wait:1.1}
  yield this.straight(m,-this.reach(m)[1])
  if(fork)yield {fork:.25}
 }
 free(type,s,fields){const l={id:++this.serial,type,x:s.x,z:s.z,a:Math.atan2(s.h[1],s.h[0]),totes:0,full:0,lids:0,boxes:0,...fields};this.loads.add(l);return l}
 *drop(m,s){
  const fork=m.kind==='fork',y=s.y??0
  yield* this.goto(m,s)
  const top=y+(s.pile&&s.load?s.load.n*.146:0)
  if(fork)yield {fork:top+.16}
  yield this.straight(m,this.reach(m)[1])
  if(fork)yield {fork:top};else yield {wait:.8}
  const l=m.load;m.load=null
  if(s.pile&&s.load){s.load.n+=l.n;this.loads.delete(l)}
  else{s.load=l;Object.assign(l,{x:s.x,z:s.z,y:top,a:Math.atan2(s.h[1],s.h[0])})}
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

 // ---- Dispatch with a fork truck (pallets) or by hand (roll cages): same rules.
 *dispatch(m,c){
  const kind=c?'cages':'pallets',type=c?'cage':'pallet',size=c?perCage:perPallet
  const fill=this.fill[c],empties=this.empties[c],dock=this.docks[kind],lanes=this.lanes.filter(l=>l.cages===!!c)
  const text=c?'Rollbehälter':'Palette'
  while(true){
   const done=fill.find(s=>s.load?.full>=size),gap=fill.find(s=>!s.load),bare=empties.find(s=>s.load&&!s.load.totes),room=empties.find(s=>!s.load)
   const lane=first(lanes.filter(l=>!l.ready&&l!==dock.lane&&l.slots.some(s=>!s.load)))
   if(m.bay&&m.soc<.22){yield* this.charge(m);continue}
   if(c){
    // An occupied dock comes first: the chutes behind it keep filling.
    const from=dock.state==='open'&&lanes.includes(dock.lane)&&[...dock.lane.slots].reverse().find(s=>s.load)
    if(from){yield* this.stow(m,dock,from,fill[0]);continue}
    const back=dock.state==='open'&&!dock.lane&&dock.slots.find(s=>s.load?.totes),to=back&&this.near.slice(0,4).find(s=>!s.load)
    if(to){m.state='Leergut entladen · '+dock.id;yield* this.take(m,back);yield* this.drop(m,to);continue}
   }
   if(done&&lane){
    const slot=lane.slots.find(s=>!s.load)
    m.state=text+' in Tour '+lane.tour;yield* this.take(m,done);m.load.tour=lane.tour
    yield* this.drop(m,slot);lane.ready=lane.slots.every(s=>s.load);continue
   }
   if(gap){
    const spare=c?bare??this.front():bare??(this.stack.load?.n>1?this.stack:null)
    if(spare){m.state='Leere '+(c?'Rollbehälter':'Palette')+' bereitstellen';yield* this.take(m,spare,c?undefined:1);m.load.type=type;yield* this.drop(m,gap);continue}
   }
   if(dock.state==='open'&&!dock.lane&&!dock.slots.some(s=>s.load)){
    // The lorry of a small parts tour brings empty totes back. It only leaves when the front row has room for
    // them, unless all lanes are full and picking would come to a stop.
    const full=c&&this.near.slice(0,4).some(s=>s.load)&&lanes.some(l=>!l.ready)
    const l=c&&(this.parcel.ready||this.waiting()>26||full)?null:first(lanes.filter(l=>l.ready));if(l){dock.lane=l;dock.tour=l.tour}
   }
   if(dock.state==='open'&&lanes.includes(dock.lane)){
    const from=[...dock.lane.slots].reverse().find(s=>s.load)
    if(from){
     yield* this.stow(m,dock,from,fill[0])
     continue
    }
   }
   if(bare){
    const to=c?this.vacant():this.stack
    if(to&&(c||(to.load?.n??0)<14)){m.state='Leergut abräumen';yield* this.take(m,bare);if(!c)m.load.type='empty';yield* this.drop(m,to);continue}
   }
   if(dock.state==='open'&&!dock.lane){
    const back=dock.slots.find(s=>s.load&&(!c||s.load.totes))
    if(back){
     const to=back.load.type==='empty'?this.stack:c?this.near.slice(0,4).find(s=>!s.load)??room:room
     if(to){m.state='Leergut entladen · '+dock.id;yield* this.take(m,back);yield* this.drop(m,to);continue}
    }
   }
   if(c&&room){const s=this.near.slice(0,4).find(s=>s.load);if(s){m.state='Leerbehälter zur Kleinteilezone';yield* this.take(m,s);yield* this.drop(m,room);continue}}
   if(m.bay&&m.soc<.6){yield* this.charge(m);continue}
   yield* this.goto(m,m.bay??fill[0]);m.state='Wartet auf Auftrag';yield {wait:1.5}
  }
 }
 // Cartons on the chutes and in their cages. A long tour must not block the dock in front of them.
 waiting(){return this.chutes.reduce((n,c,k)=>n+c.queue.length+(this.parcel.slots[k].load?.boxes||0),0)}
 *stow(m,dock,from,fill){
  const to=[...dock.slots].reverse().find(s=>!s.load)
  m.state='Verladen Tour '+dock.tour;yield* this.take(m,from);yield* this.drop(m,to)
  if(!dock.lane.slots.some(s=>s.load)){
   // The door only closes behind the vehicle once it has left the trailer.
   dock.lane.ready=false;dock.lane.tour+=24;dock.clear=m;dock.state='sealed'
   yield* this.goto(m,m.bay??fill);dock.lane=null;this.leave(dock)
  }
 }
 // ---- Tour of the chutes: empty cages in, full cages into the trailer at WA 08.
 *deliver(m){
  const dock=this.docks.cages,lane=this.parcel,spare=this.near.slice(4)
  let calm=0
  while(true){
   const gap=lane.slots.find(s=>!s.load),bare=spare.find(s=>s.load),back=dock.state==='open'&&!dock.lane&&dock.slots.find(s=>s.load&&!s.load.totes&&!s.load.boxes),room=[...spare].reverse().find(s=>!s.load)
   if(dock.lane!==lane&&gap&&bare){m.state='Leerer Rollbehälter an Rutsche '+(lane.slots.indexOf(gap)+1);yield* this.take(m,bare);yield* this.drop(m,gap);continue}
   if(back&&(gap||room)){m.state='Leergut entladen · WA 08';yield* this.take(m,back);yield* this.drop(m,gap??room);continue}
   if(lane.ready&&dock.state==='open'&&!dock.lane&&!dock.slots.some(s=>s.load)){dock.lane=lane;dock.tour=lane.tour;lane.hold=true}
   if(dock.lane===lane&&dock.state==='open'){
    // The colleague at the chutes straps the open side of every cage first.
    yield {until:()=>!this.loader.busy&&lane.slots.every(s=>!s.load?.boxes||s.load.strapped)}
    m.state='Verladen Tour '+lane.tour
    while(lane.slots.some(s=>s.load)){yield* this.take(m,[...lane.slots].reverse().find(s=>s.load));yield* this.drop(m,[...dock.slots].reverse().find(s=>!s.load))}
    lane.ready=lane.hold=false;lane.tour+=24;dock.clear=m;dock.state='sealed'
    yield* this.goto(m,spare[0]);dock.lane=null;this.leave(dock);continue
   }
   yield* this.goto(m,spare[0]);m.state=lane.ready?'Wartet auf WA 08':'Wartet auf volle Tour';yield {wait:1.5}
   // Quiet moments: check wheels, brake and frame of the next empty cage.
   const s=spare[0],[c,d]=s.h
   if(++calm%9===4&&s.load&&m.at===s){const p=[s.x-c*.92,s.z-d*.92],at=(y,v)=>[s.x-c*.40-d*v,y,s.z-d*.40+c*v];m.state='Prüft Rollbehälter';yield {work:4.6,stand:[p,p],from:at(1.36,-.12),to:at(.66,.14),item:'check'}}
  }
 }
 // Cages can only be taken from or added at the open end of a row.
 front(){for(let i=0;i<4;i++)for(let j=4;j>=0;j--)if(this.block[i*5+j].load)return this.block[i*5+j]}
 vacant(){for(let i=0;i<4;i++){let j=4;while(j>=0&&!this.block[i*5+j].load)j--;if(j<4)return this.block[i*5+j+1]}}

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
    yield {until:()=>fill.some(s=>s.load&&s.load.type===(c?'cage':'pallet')&&s.load.totes<=size-4)}
    const s=fill.find(s=>s.load&&s.load.totes<=size-4);p.state='Übergabe an Versand'
    if(Math.abs(p.x-stop(s))>.05)yield go([stop(s),Z])
    const at=rack(s)
    while(p.totes)yield {work:0,near:side(s,s.load.totes),via:via(s,s.load.totes),stand:[by(p.totes-1),side(s,s.load.totes)],from:cart(p.totes-1),to:at(s.load.totes),yaw:[-p.a+PI/2,lie(s)],item:'full',grab:()=>{p.totes--;p.carry='full'},release:()=>{p.carry=null;s.load.totes++;s.load.full++;this.picked++}}
   }
   p.state='Leere Behälter holen'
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
    if(m.op.legs){m.op.k=0;m.op.s=0;m.op.retry=0}
    m.op.t=0
   }
   const o=m.op
   if(o.legs){
    if(!o.cleared){
     o.retry-=left
     if(o.retry>0)return
     // Reserve the whole way at once, otherwise stay at the working place.
     const mine=path(m,o.legs)
     const other=this.movers.find(q=>q!==m&&clash(mine,q.swept()))
     if(other){m.blocker=other.name+' '+other.state.replace(/\d+/g,'#');o.retry=.5;if(!o.blocked){o.blocked=true;m.waits++}m.blocked=true;if(this.yields(m,mine)){m.blocked=false;continue}return}
     o.cleared=true;m.blocked=false
    }
    const t=o.legs[o.k],[top,acc]=speeds[m.kind],rest=t.len-o.s
    if(!o.s&&m.kind!=='fork'&&m.kind!=='bot'){
     // People turn on the spot before they walk off.
     const d=wrap(t.dir[0]-m.a)
     if(Math.abs(d)>.02){
      // A full roll cage weighs a few hundred kilos and takes its time.
      const top=m.load?1.0:m.kind==='walk'?2.4:1.5,ramp=m.load?1.4:4
      m.spin=(m.spin||0)+clip(Math.sign(d)*Math.min(top,Math.sqrt(1.6*ramp*Math.abs(d)))-(m.spin||0),-2*ramp*left,ramp*left)
      m.a+=clip(m.spin*left,-Math.abs(d),Math.abs(d));return
     }
     m.spin=0
    }
    let want=Math.min(o.slow&&m.kind==='fork'?.55:t.rev?top*.42:top,Math.sqrt(2*acc*.8*Math.max(0,rest))+.02)
    // Slower through bends.
    const a=along(t,o.s),b=along(t,o.s+.9),bend=Math.abs(wrap(b[2]-a[2]))
    want=Math.min(want,top/(1+1.5*bend))
    m.yielding=false
    if(visitor)for(const d of [0,.8,1.6,2.4]){
     const [x,z]=along(t,o.s+d)
     if(Math.hypot(visitor.x-x,visitor.z-z)<(m.kind==='fork'?1.7:1.05)){want=0;m.yielding=true}
    }
    m.v+=clip(want-m.v,-2.6*left,acc*left)
    const ds=Math.min(rest,m.v*left);o.s+=ds
    const [x,z,h]=along(t,o.s);m.x=x;m.z=z;m.a=h;m.distance+=t.rev?-ds:ds
    const k=wrap(along(t,o.s+.25)[2]-along(t,o.s-.25)[2])/.5
    m.steer+=clip(Math.atan(1.649*k)*(t.rev?-1:1)-m.steer,-1.6*left,1.6*left)
    m.soc=Math.max(0,m.soc-ds*.0002)
    left=0
    if(t.len-o.s<1e-4){o.s=0;m.v=0;if(++o.k>=o.legs.length)m.op=null}
   }else if(o.fork!==undefined){
    const d=clip(o.fork-m.lift,-.34*left,.34*left);m.lift+=d;left=0
    if(Math.abs(o.fork-m.lift)<1e-6)m.op=null
   }else if(o.until){left=0;if(o.until())m.op=null}
   else{
    // Longer ways between the two places take longer.
    if(o.work===0){const [p,q]=o.stand,v=o.via??p;o.work=Math.max(5,((Math.hypot(p[0]-v[0],p[1]-v[1])+Math.hypot(q[0]-v[0],q[1]-v[1]))/1.2+.6)/.25)}
    if(o.near&&!o.cleared){
     if(this.movers.some(q=>q!==m&&clash([[...o.near,.3]],q.swept())))return
     o.cleared=true
    }
    const end=o.wait??o.work,use=Math.min(left,end-o.t);o.t+=use;left-=use
    if(o.work!==undefined){
     m.work={u:o.t/o.work,from:o.from,to:o.to,item:o.item,stand:o.stand,yaw:o.yaw,via:o.via}
     if(!o.a&&o.t>=o.work*.36){o.a=true;o.grab?.()}
     if(!o.b&&o.t>=o.work*.82){o.b=true;o.release?.()}
    }
    if(o.t>=end-1e-9)m.op=null
   }
  }
 }
 step(dt,fleet,visitor){
  this.time+=dt;this.dt=dt
  if(Math.abs(fleet-(this.fleet??fleet))>30){this.seals.fill(null);this.handed=null}
  this.fleet=fleet
  // Lids leave the magazines exactly when the packing lines close a carton.
  for(let i=0;i<F.lanes;i++){
   const cut=n=>{const o=F.order(i,n);return o.terminal?o.at+o.packAt+o.ticket.delay+F.capPickup:-Infinity}
   if(this.seals[i]===null){let n=Math.floor((fleet-F.order(i,0).at)/12)+2;while(cut(n)>fleet||cut(n)===-Infinity)n--;this.seals[i]=n+1}
   while(cut(this.seals[i])<=fleet){if(F.order(i,this.seals[i]).terminal)this.magazine[i%F.lines]--;this.seals[i]++}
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
   if(d.state==='closing'){d.door=clip(1-d.clock/4);if(!d.door){d.state='away';d.clock=0;for(const s of d.slots)if(s.load){this.shipped+=s.load.full;this.parcels+=s.load.boxes;this.loads.delete(s.load);s.load=null}this.deliveries++}}
   else if(d.state==='away'){if(d.clock>50){this.arrive(kind);d.state='opening';d.clock=0}}
   else{d.door=clip(d.clock/4);if(d.door>=1){d.state='open';d.clock=0}}
  }
  for(const m of this.movers){
   if(m.charging)m.soc=Math.min(1,m.soc+dt*.0016)
   this.advance(m,dt,visitor)
   const l=m.load
   if(l){const d=m.kind==='fork'?forkReach:.55;l.x=m.x+d*Math.cos(m.a);l.z=m.z+d*Math.sin(m.a);l.y=m.kind==='fork'?m.lift:Math.abs(l.x)>80?.09:0;l.a=m.a}
  }
 }
}
