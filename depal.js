// Case picking: two robots take cartons from the pallets of the channel store and put two of them into each
// tote. Empty totes that the shops sent back come one by one from the destacker in the west (empties.js), run past
// both robots, up and over the aisle into the lift of the tote conveyor (totes.js).
//
// Every stack of four totes holds one tote of each class, the heavy articles at the bottom. So the four
// pallets are used up equally: the calls differ by six totes at most. The pallets start six totes apart, not
// counting what the stacks already begun still need. Across the belt from every pallet lies a buffer place for the
// next one of the same class: some twelve minutes of work in case the channel store stands still.
// Reaches, speeds and times are assumptions for the demo.
import {ChannelStore,articles,base,beltZ,buildChannel,crossZ,outX,tintOf,units,wood} from './channel.js'
import {palletizer} from './palletizer.js'
import {deck,high,inX,mid} from './totes.js'
import {Empties,emptyX,stackMax,startX} from './empties.js'
const PI=Math.PI,smooth=u=>u*u*(3-2*u),need=(d,v,a)=>Math.max(1.5*d/v,Math.sqrt(6*d/a),.05)
// ---- Way of the totes: from the destacker along x, up a slope, across the aisle, down.
export const wayX=-55.0,up=3.35,riseX=[-42.4,-35.2]
const points=[[startX,deck,mid],[-58,deck,mid],[wayX,deck,mid],[riseX[0],deck,mid],[riseX[1],up,mid],[inX,up,mid],[inX,deck,mid]]
const long=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,k)=>v-points[i][k]))),start=long.reduce((a,l)=>[...a,a.at(-1)+l],[0])
export const total=start.at(-1)
export function where(s){let i=0;while(i<long.length-1&&s>start[i+1])i++;const u=(s-start[i])/long[i],a=points[i],b=points[i+1];return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,z:a[2]+(b[2]-a[2])*u,leg:i}}
export const slope=Math.atan2(up-deck,riseX[1]-riseX[0])
// Two totes: .59 m apart along z, .39 m along x, .32 m high. Around the corners of the lifts both count.
const gap=(t,o)=>t.s<start[5]&&o.s>start[5]?.74:.52
// ---- Robots and their pallets. Place k serves class k, robot k mod 2.
export const robots=[{x:-50.8,z:95.0},{x:-45.4,z:95.0}],placeZ=92.75,waitZ=2*beltZ-placeZ,places=[0,1,2,3].map(k=>({k,robot:k%2,x:robots[k%2].x+(k<2?.72:-.72),z:placeZ}))
export const stopS=robots.map(r=>start[2]+r.x-wayX),holdX=-42.05
export {emptyX,stackMax}
// The chains at the places stand 15 mm above the rollers of the belt. Those between the rollers rise to the same
// height to carry a pallet across.
export const step=.015
// Four pairs of cartons per layer, two cartons side by side. Order: far from the robot last.
export const pairs=[[-.29,.18],[.29,.18],[-.29,-.18],[.29,-.18]],pair={w:.35,d:.54}
export const layerOf=left=>Math.ceil(left/4)-1,spotOf=left=>pairs[(units-left)%4]
// The gripper hangs .46 m below the wrist. 'size' is the height it is set to, smaller cartons hang higher.
export const size=.22,rise=.46+size,carry=1.95
// Seconds between two totes at the start at normal demand: base and random share. What a full belt held back is
// made up for, but no more than half an hour of it.
export const beat=[5.5,3],owed=1800

export class CasePick{
 constructor(line,seed=11){
  this.line=line;this.store=new ChannelStore();this.seed=seed;this.dt=line.tick;this.time=0;this.number=0;this.due=0;this.pace=1
  this.stats={totes:0,cartons:0,pallets:0,empties:0};this.totes=[];this.last=1
  this.places=places.map((p,k)=>({...p,pallet:null,next:null,up:0,left:0,called:false,state:'belegt'}));this.belt=[];this.moving=this.going=null
  this.places.forEach((p,k)=>{const own=articles.filter(a=>a.kind===k),q=this.store.pallet(own[k*2].i);p.next=Object.assign(this.store.pallet(own[k*2+1].i),{x:p.x,y:base+step,z:waitZ});this.store.settle(p.next);Object.assign(q,{x:p.x,y:base+step,z:p.z,left:(6*k+line.open.filter(g=>g.ranks.some(r=>r.rank===k)).length+units-1)%units+1});this.store.settle(q);p.pallet=q;p.left=q.left+units})
  this.arms=robots.map((r,k)=>({k,x:0,z:-carry,h:2.1,a:0,turn:0,load:null,fault:false,state:'Bereit'}));this.keep()
  // Fill the way as it looks after a while: every 5.7 m a tote, filled ones behind their robot.
  line.upstream=this;line.open=line.open.filter(g=>g.ranks.length);line.line=line.line.slice()
  for(let s=total-2;s>1;s-=5.7){const t=this.issue();if(!t)break;t.s=s;t.full=s>stopS[t.robot]+.3;if(t.full){const p=this.places[t.rank];t.goods=this.goodsOf(p.pallet);p.pallet.left--}this.totes.push(t)}
  for(const t of this.totes){Object.assign(t,where(t.s));this.settle(t)}
  for(const p of this.places)if(!p.pallet.left)p.state='leer'
  this.back=new Empties(this)
  this.lives=[...this.arms.map(m=>this.picking(m)),this.porter()]
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 settle(t){t.x0=t.x;t.y0=t.y;t.z0=t.z}
 keep(){for(const m of this.arms)for(const k of ['x','z','h','a'])m[k+'0']=m[k];for(const p of this.places)p.up0=p.up}
 goodsOf(p){return {article:p.article,h:articles[p.article].h}}
 *wait(s){for(let t=0;t<s-1e-9;t+=this.dt)yield}
 *ease(s,f){for(let t=this.dt;t<s-1e-9;t+=this.dt){f(smooth(t/s));yield}f(1);yield}

 // ---- A tote gets its order at the start: a stack and a place in it. Only classes that have cartons left.
 issue(){
  // The colour of the empty totes decides for which tour the next pallet is picked.
  const l=this.line,e=this.back?.ready;if(this.back&&!e)return null
  while(l.waiting.length<2){const n=l.waiting.length;if(this.back){if(!this.back.plan.length)break;l.next=this.back.plan[0]}l.order();if(l.waiting.length===n)break;this.back?.plan.shift()}
  l.open=l.open.filter(g=>g.ranks.length);while(l.open.length<6&&l.waiting.length)l.open.push(l.waiting.shift())
  const list=l.open.filter(g=>!e||g.job.tour===e.tour).flatMap(g=>g.ranks.filter(r=>this.places[r.rank].left>0).map(r=>({g,r})));if(!list.length)return null
  // Both robots in turn whenever possible.
  const other=list.filter(o=>o.r.rank%2!==this.last),from=other.length?other:list,{g,r}=from[Math.floor(this.rand()*from.length)]
  g.ranks.splice(g.ranks.indexOf(r),1);this.places[r.rank].left--;this.last=r.rank%2
  if(e){this.back.ready=null;this.back.stats.totes++}return Object.assign(e??{id:++this.number},{group:g,rank:r.rank,kg:r.kg,robot:r.rank%2,full:false,taken:false,s:0,v:0,a:0})
 }
 flow(){
  this.due-=this.dt/this.pace;const l=this.totes
  if(this.due<=0&&(!l.length||l.at(-1).s>.75)){const t=this.issue();if(t){Object.assign(t,where(0));this.settle(t);l.push(t);this.due=Math.max(this.due,-owed)+beat[0]+beat[1]*this.rand();this.stats.totes++}}
  // One belt after the other. A tote stops at its robot until two cartons are in it.
  let ahead=null;for(const t of l){
   let to=t.full||t.s>stopS[t.robot]+.02?total:stopS[t.robot];if(ahead)to=Math.min(to,ahead.s-gap(t,ahead));const d=to-t.s
   t.v=d<=0?0:Math.min(.8,Math.sqrt(3*d),t.v+1.6*this.dt);t.s+=Math.min(Math.max(0,d),t.v*this.dt);if(d>0&&to-t.s<2e-4)t.s=to;Object.assign(t,where(t.s));ahead=t
  }
  const t=l[0];if(t?.s>=total-1e-6&&this.line.receive(t))l.shift()
 }

 // ---- Robots. Polar motion: x, z of the load from the axis, h its lower edge.
 hold(m){const c=m.load;if(c){const r=robots[m.k];c.x=r.x+m.x;c.z=r.z+m.z;c.y=m.h+size-c.h;c.a=m.a}}
 *move(m,x,z,h,a=m.a,v=1.5){const f=[m.x,m.z,m.h,m.a];yield* this.ease(need(Math.hypot(x-f[0],z-f[1],h-f[2]),v,3.6),u=>{m.x=f[0]+(x-f[0])*u;m.z=f[1]+(z-f[1])*u;m.h=f[2]+(h-f[2])*u;m.a=f[3]+(a-f[3])*u;this.hold(m)})}
 // Swing around the axis from the pallet to the belt or back, on the side of the pallet.
 *swing(m,x,z,h,side){
  const r0=Math.hypot(m.x,m.z),r1=Math.hypot(x,z),h0=m.h,a0=m.a,way=(X,Z)=>Math.atan2(X*side,-Z),p0=way(m.x,m.z),p1=way(x,z),a1=z>0?-side*PI/2:0
  yield* this.ease(need(Math.hypot(Math.abs(p1-p0)*(r0+r1)/2,h-h0,r1-r0),4.0,5.5),u=>{const p=p0+(p1-p0)*u,r=(r0+(r1-r0)*u)*(1-.16*Math.sin(PI*u));m.x=side*r*Math.sin(p);m.z=-r*Math.cos(p);m.h=h0+(h-h0)*u;m.a=a0+(a1-a0)*u;this.hold(m)})
 }
 *picking(m){
  const r=robots[m.k],free=2.02,drop=mid-r.z
  for(;;){
   const t=this.totes.find(t=>t.robot===m.k&&!t.full&&!t.taken),p=t&&this.places[t.rank],q=p?.pallet
   if(!t||!q||p.state!=='belegt'||!q.left){m.state=t?'Wartet auf Palette':'Bereit';yield;continue}
   t.taken=true;const a=articles[q.article],[u,w]=spotOf(q.left),x=p.x+u-r.x,z=p.z+w-r.z,y=q.y+wood+(layerOf(q.left)+1)*a.h-size,side=Math.sign(p.x-r.x)
   m.state='Greift '+a.name;yield* this.swing(m,x,z,free,side);yield* this.move(m,x,z,y,0,2.0);yield* this.wait(.35)
   q.left--;m.load={article:q.article,h:a.h,x:0,y:0,z:0,a:0};this.hold(m);Object.assign(m.load,{x0:m.load.x,y0:m.load.y,z0:m.load.z,a0:m.load.a});yield* this.move(m,x,z,free,0,2.0)
   m.state='Legt in Behälter';yield* this.swing(m,0,drop,deck+.62,side);while(t.s<stopS[t.robot]-1e-6)yield
   yield* this.move(m,0,drop,deck+.03+a.h-size,m.a,1.5);yield* this.wait(.2);m.load=null;t.goods=this.goodsOf(q);this.stats.cartons+=2;yield* this.move(m,0,drop,deck+.36,m.a,1.4);t.full=true
   if(!q.left){p.state='leer';this.stats.pallets++}
   yield* this.swing(m,side*.8,-1.6,free,side)
  }
 }

 // ---- Pallets: one belt, the places of the robots on one side of it, a buffer place across from each on the other.
 // A pallet is called when the buffer place of its class is free and no other of its class is on the way. So every
 // pallet on the belt has a free place to go to and none ever keeps another class waiting.
 refill(){for(const p of this.places)if(!p.next&&!p.called){p.called=true;this.store.call(p.k)}}
 *drive(p,k,to,v){let u=0;for(let d;(d=Math.abs(to-p[k]))>1e-9;){u=Math.min(v,u+.8*this.dt,Math.sqrt(1.6*d));p[k]+=Math.sign(to-p[k])*Math.min(d,u*this.dt);yield}p[k]=to}
 // Sideways, at the column of place q. What lies on the belt is lifted off the rollers or set down on them.
 *raise(q,p,to){const from=q.up;yield* this.ease(.5,u=>{q.up=from+(to-from)*u;if(Math.abs(p.z-beltZ)<.01)p.y=base+step*q.up})}
 *cross(q,p,z,there){yield* this.raise(q,p,1);yield* this.drive(p,'z',z,.35);there?.();yield* this.raise(q,p,0)}
 *fetch(q){const n=this.moving=this.belt.shift();n.fetched=true;yield* this.drive(n,'x',q.x,.6);n.fetched=false;return n}
 *porter(){
  for(;;){
   const first=this.belt[0],at=first&&first.s>=this.holdS-1e-6?this.places[first.kind]:null
   // An empty pallet leaves when the next one is there, in the buffer place or, after a failure, on the belt, and the
   // pile has room for it. The pallets that come go on to their buffer places in any case.
   const p=this.empties>=stackMax||this.back.swap.under?null:this.places.find(p=>p.state==='leer'&&p.next)||(at?.state==='leer'?at:null)
   if(p){
    const e=this.going=p.pallet;p.state='wechselt';yield* this.cross(p,e,beltZ);p.pallet=null
    // The next one follows as soon as the empty pallet has cleared the place.
    const away=this.drive(e,'x',emptyX,.6),bring=function*(){const near=p.next,n=near||(yield* this.fetch(p));this.moving=n;p.next=null;yield* this.cross(p,n,p.z,()=>{p.pallet=n;p.state='belegt';this.moving=null;if(!near)p.called=false})}.call(this);let a=true,b=true
    while(a||b){if(a&&away.next().done){a=false;this.going=null;e.x=emptyX;this.back.swap.under=e;this.stats.empties++}if(b&&(!a||e.x<p.x-1.5)&&bring.next().done)b=false;if(a||b)yield}
   }else if(at){const n=yield* this.fetch(at);yield* this.cross(at,n,waitZ,()=>{at.next=n;at.called=false;this.moving=null})}
   else yield
  }
 }
 get holdS(){return beltZ-crossZ+outX-holdX}
 carry_(){
  const S=this.store,q=S.leaving;if(q?.ready&&(!this.belt.length||this.belt.at(-1).s>1.0)){q.s=0;q.v=0;q.ready=false;this.belt.push(q);S.leaving=null
   // From now on orders may count on its cartons.
   this.places[q.kind].left+=q.left}
  const c=beltZ-crossZ;const n=this.moving,last=Math.min(this.holdS,n?.fetched?c+outX-n.x-1.35:1e9);S.run(this.belt,.40,()=>last,(p,o)=>p.s<c-1e-6&&o.s>c?2.2:p.s<c?.95:1.35)
  for(const p of this.belt){p.x=p.s<c?outX:outX-(p.s-c);p.z=p.s<c?crossZ+p.s:beltZ;p.y=base}
 }
 get pallets(){return [...this.places.flatMap(p=>[p.pallet,p.next]),...this.belt,this.moving,this.going].filter((p,i,l)=>p&&l.indexOf(p)===i)}
 // Empty pallets that wait for the lorry (empties.js).
 get empties(){return (this.back.swap.pile?.list.length??0)}
 get waits(){return this.places.filter(p=>p.state!=='belegt').length}
 get ready(){return this.places.filter(p=>p.next).length}
 // Minutes of work without another pallet from the channel store.
 get reserve(){return Math.min(...this.places.map(p=>p.left))*4*(beat[0]+beat[1]/2)*this.pace/60}
 // Totes that should have started by now.
 get late(){return Math.floor(Math.max(0,Math.min(owed,-this.due))/(beat[0]+beat[1]/2))}
 step(){
  const dt=this.dt=this.line.dt;this.time+=dt;for(const t of this.totes)this.settle(t);for(const p of this.pallets)this.store.settle(p);this.keep();for(const m of this.arms)if(m.load)for(const k of ['x','y','z','a'])m.load[k+'0']=m.load[k]
  this.store.step(dt);this.back.step();if(dt<1e-9)return;this.flow();this.refill();this.lives.forEach((l,k)=>{if(!this.arms[k]?.fault)l.next()});this.carry_()
 }
}

// ---- Drawing
export function buildDepal(api){
 const {T,scene,line,belt,box,tube,glow,group,sign,solid,shadow,fence,range,round,cube,texture,plane,paperMat,palletWood,crates,daylight,finish,K,D,S,Y,red}=api
 const M=new CasePick(line),channel=buildChannel({...api,store:M.store}),{parts,conveyor,chains}=channel,sides=[-1,1],grey=0x59636b,pale=0xd9dddd,violet=0x5d3a8c,label='#5d3a8c',{put}=belt,clamp=u=>Math.max(0,Math.min(1,u))
 const post=(x,z,y,at=.02)=>{box(x,(y-at)/2,z,.10,y-at,.10,grey);box(x,.012,z,.30,.024,.30,D);solid(x,z,.16,.16)}
 // A roller conveyor for totes along z or x at the height y, half: half the width between the rails.
 const run=(along,at,a,b,half,y,o={})=>{
  const l=b-a,c=(a+b)/2,bar=(u,h,v,p,q,w,col)=>along?box(at+v,h,u,w,q,p,col):box(u,h,at+v,p,q,w,col)
  for(const s of sides)bar(c,y-.05,s*half,l,.17,.045,o.tone??grey);if(o.high)for(const s of sides){bar(c,y+.36,s*(half+.02),l,.03,.03,S);for(let j=.4;j<l;j+=1.6)bar(a+j,y+.19,s*(half+.02),.03,.34,.03,S)}bar(c,y-.14,0,l,.012,2*half,D)
  range(o.high?26:36);const step=o.high?.16:.095;for(let j=step/2;j<l;j+=step)tube(along?at:a+j,y-.026,along?a+j:at,.05,2*half-.05,.05,S,undefined,along?PI/2:0,along?0:PI/2);range(300)
  if(o.legs){const n=Math.max(1,Math.round(l/2.2));for(let k=0;k<=n;k++){const j=a+.2+(l-.4)*k/n;for(const s of sides){bar(j,(y-.13)/2,s*half,.05,y-.13,.05,grey);bar(j,.012,s*half,.13,.024,.13,D)}bar(j,.24,0,.04,.04,2*half,grey)}}
 }
 // ---- From the destacker past both robots, up the slope, across the aisle into the lift of the tote conveyor.
 {
  const a=startX-.35,b=riseX[0];run(false,mid,a,b,.335,deck,{legs:true});solid((a+b)/2,mid,b-a,.8);shadow((a+b)/2,mid,b-a+.6,1.5)
  for(const r of robots){for(const s of sides){box(r.x,deck+.17,mid+s*.36,.9,.05,.03,Y);box(r.x+s*.44,deck+.05,mid+.36,.04,.24,.04,Y)}box(r.x+.215,deck+.02,mid,.02,.05,.4,violet)}
  const l=Math.hypot(riseX[1]-b,up-deck),x=(b+riseX[1])/2,y=(deck+up)/2,g=group(x,y,mid);g.rotation.z=slope
  for(const s of sides){box(0,-.05,s*.335,l+.1,.20,.045,violet,g);box(0,.30,s*.355,l,.03,.03,S,g);for(let k=-3;k<=3;k++)box(k*l/6.4,.13,s*.355,.03,.34,.03,S,g)}box(0,-.018,0,l,.022,.60,0x22282c,g);box(0,-.13,0,l,.012,.62,D,g);for(const s of sides)tube(s*l/2,-.05,0,.10,.62,.10,S,g,PI/2);box(-l/2+.9,-.30,0,.5,.26,.34,0x2c3338,g,0,round)
  for(const u of [.42,.72])for(const s of sides)post(b+(riseX[1]-b)*u,mid+s*.42,deck+(up-deck)*u-.12);solid(b+1.7,mid,3.4,.85);shadow(b+2,mid,4.4,1.5)
  run(false,mid,riseX[1],inX-.72,.335,up,{high:true,tone:violet});for(const x of [-34.9,-31.4,-28.3]){for(const s of sides)post(x,mid+s*.42,up-.08);box(x,up-.18,mid,.09,.08,.9,grey)}
  for(const s of sides)sign('CASE PICKING  →  BEHÄLTERTECHNIK',-31.6,up-.42,mid+s*.40,4.4,.26,undefined,s>0?0:PI,label,'#ffffff');for(const x of [-33.7,-29.5])box(x,up-.24,mid,.04,.16,.8,grey)
 }
 // ---- Pallets: down from the channel store, along the places, empty ones at the far end.
 conveyor(true,outX,crossZ+.68,beltZ-.44,.62);const pitch=.17,west=emptyX-.66;conveyor(false,beltZ,west,outX+.64,.42,{solid:false,step:pitch});chains(false,beltZ,outX-.55,outX+.55,[-.30,0,.30]);box(outX+.70,base+.06,beltZ,.05,.34,.9,Y)
 solid((outX+holdX)/2-.2,beltZ,2.6,1.0);solid(-56.6,beltZ,5.6,1.0);solid(outX,beltZ,1.4,1.0);shadow((emptyX+outX)/2,beltZ,outX-emptyX+2,1.6)
 // Places at the robots and buffer places across the belt, on three chains each with a drive of its own. They are in
 // line with the chains of the belt, which lie in the gaps between its rollers.
 const rails=places.map(p=>[-.42,0,.42].map(e=>west+pitch*Math.round((p.x+e-west)/pitch)))
 for(const p of places)for(const [z,s] of [[p.z,1],[waitZ,-1]]){
  for(const x of rails[p.k]){box(x,base-.05,z,.06,.10,.92,grey);box(x,base+.008,z,.035,.014,.90,K);for(const f of sides)box(x,(base-.1)/2,z+f*.38,.05,base-.1,.05,grey)}box(p.x,base+.07,z+s*.45,1.2,.05,.04,Y)
  tube(p.x,base-.13,z+s*.30,.04,.90,.04,S,undefined,PI/2);tube(p.x+.55,base-.13,z+s*.30,.12,.20,.12,Y,undefined,PI/2)
  sign(s>0?'PLATZ '+(p.k+1):'PUFFER '+(p.k+1),p.x,.013,z+(s>0?.72:-.57),.7,.14,undefined,s>0?0:PI,'transparent','#ffd400',-PI/2)
 }
 for(const r of robots)shadow(r.x,waitZ,3.2,1.5)
 // The pile grows from below, the truck takes it from the west (empties.js).
  for(const e of sides)for(const f of sides){box(emptyX+e*.68,1.63,beltZ+f*.50,.08,3.26,.08,Y);box(emptyX+e*.68,.012,beltZ+f*.50,.2,.024,.2,D)}for(const f of sides)box(emptyX,3.22,beltZ+f*.50,1.44,.08,.08,Y);sign('LEERPALETTEN',emptyX,3.02,beltZ+.545,1.2,.18,undefined,0,'#ffd400','#15191f');sign('LEERPALETTEN',emptyX,3.02,beltZ-.545,1.2,.18,undefined,PI,'#ffd400','#15191f')
 // ---- Robots with a suction gripper for two cartons.
 const arms=robots.map(r=>{
  const m=palletizer(T,daylight,group,tube,box,K,r.x,r.z),g=m.tool;g.remove(g.children[0])
  box(0,-.03,0,.30,.06,.30,D,g,0,round);tube(0,-.09,0,.22,.08,.22,S,g);box(0,-.17,0,.50,.09,.31,violet,g,0,round);for(const s of sides){box(s*.135,-.235,0,.25,.04,.31,0xc7cdd0,g);box(s*.135,-.28,0,.24,.055,.30,0x20262a,g);tube(s*.17,-.10,.06,.05,.05,.05,K,g);box(s*.262,-.17,0,.03,.12,.10,K,g)}
  shadow(r.x,r.z,2.2,2.2);return m
 })
 // ---- Fence. Openings where pallets and totes pass.
 const F={x0:-53.75,x1:-42.9,z0:90.1,z1:97.85};{
  const c=(F.x0+F.x1)/2,w=F.x1-F.x0;for(const z of [F.z0,F.z1])fence(c,z,w,2.2)
  for(const x of [F.x0,F.x1]){for(const [a,b] of [[F.z0,91.15],[92.55,96.35],[97.42,F.z1]]){const g=group(x,0,(a+b)/2);g.rotation.y=PI/2;fence(0,0,b-a,2.2,g)}for(const z of [F.z0,91.15,92.55,96.35,97.42,F.z1])box(x,1.12,z,.09,2.24,.09,Y);box(x,2.2,beltZ,.07,.07,1.40,Y);box(x,2.2,96.88,.07,.07,1.07,Y);const o=x===F.x0?-.09:.09;for(const z of [91.24,92.46]){box(x+o,.95,z,.05,1.5,.05,K);glow(x+o,1.74,z,.05,.05,.05,0xffb52a)}}
  solid(c,(F.z0+F.z1)/2,w+.1,F.z1-F.z0+.1);for(const [x,z,a] of [[-48.1,F.z0-.05,PI],[c-3.4,F.z1+.05,0]])sign('⚠  ROBOTERBEREICH',x,1.72,z,.90,.25,undefined,a,'#ffd400','#15191f')
  for(const [z,s] of [[F.z0,-1],[F.z1,1]]){box(c,2.62,z,5.6,.46,.06,violet,undefined,0,round);for(const e of [-2.4,2.4])box(c+e,2.3,z,.05,.5,.05,grey);sign('CASE PICKING  ·  DEPALETTIERER',c,2.62,z+s*.034,5.3,.34,undefined,s>0?0:PI,label,'#ffffff')}
  // What the four classes are, for those who look at the buffer places from the aisle.
  for(const p of places){box(p.x,1.98,F.z0-.035,1.24,.20,.02,violet);sign('PUFFER '+(p.k+1)+'  ·  '+['SCHWER','MITTELSCHWER','MITTELLEICHT','LEICHT'][p.k],p.x,1.98,F.z0-.047,1.16,.145,undefined,PI,label,'#ffffff')}
  // Door with a lock on the south side and both control cabinets beside it.
  const x=F.x1-1.6;box(x,1.1,F.z1+.05,.95,2.0,.04,0xc9ced1);box(x-.40,1.1,F.z1+.10,.08,.24,.05,K);for(const k of [0,1]){box(-39.9+k*.92,1.05,99.7,.88,2.1,.5,pale);box(-39.9+k*.92,1.5,99.96,.30,.22,.012,K);sign(k?'ROBOTER 2':'ROBOTER 1',-39.9+k*.92,1.82,99.957,.6,.11,undefined,0,label,'#ffffff')}solid(-39.44,99.7,1.9,.6);shadow(-39.44,99.7,2.6,1.2)
 }
 // ---- Screen and stop button.
 const screen=texture(512,320,()=>{}),panel=[-47.0,99.1];{
  const [x,z]=panel;box(x,.85,z-.06,.07,1.7,.07,S);box(x,.012,z-.06,.28,.024,.28,D);box(x,1.16,z-.02,.10,.10,.10,S);box(x,1.72,z,.78,.50,.05,K,undefined,0,round);plane(screen,x,1.72,z+.0265,.72,.45,undefined,0);box(x,1.16,z+.05,.20,.26,.12,Y,undefined,0,round);tube(x,1.17,z+.125,.075,.05,.075,red,undefined,0,PI/2);sign('CASE PICKING',x,1.255,z+.112,.17,.04,undefined,0,'#29323d','#ffffff');solid(x,z,.5,.3)}
 // ---- Moving things as instances.
 const ball=new T.Sphere(new T.Vector3(-45,2.5,86),30),fields=[],field=(...q)=>{const f=belt.field(...q);f.boundingSphere.copy(ball);fields.push(f);return f}
 const one=finish(new T.MeshStandardMaterial({map:parts.single,roughness:.86})),shells=field(crates.material,80,true,crates.geometry),goods=field(one,520,true,cube),woods=field(palletWood,40,true,parts.boards),loads=field(channel.card,16,true,parts.load),strands=field(finish(new T.MeshStandardMaterial({roughness:.7})),12,false,cube)
 // Remaining cartons of a pallet that is being emptied, pair by pair in the order of the robot.
 const cartons=(p,x,y,z,a)=>{const h=articles[p.article].h,n=units-p.left,c=Math.cos(a),s=Math.sin(a);for(let k=0;k<p.left;k++){const left=p.left-k,[u,w]=spotOf(left),q=layerOf(left);for(const e of sides){const X=u*.925+e*.135,Z=w;put(goods,x+X*c+Z*s,y+wood+(q+.5)*h,z-X*s+Z*c,.266,h-.003,.346,tintOf(p.article),a)}}}
 let key='';function write(){
  const s=M.stats,left=Math.floor(M.reserve),k=[s.cartons,M.ready,left,M.store.car.state,line.halt,...M.arms.map(m=>m.state)].join();if(k===key)return;key=k
  const u=screen.image.getContext('2d');u.fillStyle='#1b1428';u.fillRect(0,0,512,320);u.fillStyle=line.halt?'#b3261e':label;u.fillRect(0,0,512,56);u.fillStyle='#fff';u.font='bold 32px Arial';u.fillText(line.halt?'Anlage angehalten':'Case Picking',18,39)
  ;[['Kartons gegriffen',s.cartons],['Paletten im Puffer',M.ready+' von 4'],['Vorrat ohne Lagergerät',left+' min']].forEach(([a,b],i)=>{const y=98+i*42;u.font='26px Arial';u.fillStyle='#c3b4da';u.fillText(a,18,y);u.textAlign='right';u.font='bold 28px Arial';u.fillStyle='#fff';u.fillText(String(b),494,y);u.textAlign='left'})
  u.font='21px Arial';u.fillStyle='#d9c3ff';M.arms.forEach((m,i)=>u.fillText('Roboter '+(i+1)+': '+m.state,18,232+i*30));u.fillText('Lift&Run: '+M.store.car.state,18,300);screen.needsUpdate=true
 }
 let awake=true
 function view(t,eye){
  const f=clamp(line.real/line.tick);channel.view(t,eye,f)
  const near=eye.z>54||Math.hypot(eye.x+50,eye.z-92)<44;if(near!==awake){awake=near;for(const q of fields)q.visible=near}if(!near)return
  for(const q of fields)q.count=0;const mix=(o,k)=>o[k+'0']+(o[k]-o[k+'0'])*f
  for(const q of M.totes){const x=mix(q,'x'),y=mix(q,'y'),z=mix(q,'z');put(shells,x,y,z,1,1,1,api.colours[q.group.job.tour]);if(q.goods)for(const e of sides)put(goods,x,y+.025+q.goods.h/2,z+e*.135,.345,q.goods.h,.262,tintOf(q.goods.article))}
  for(const p of M.pallets){const x=mix(p,'x'),y=mix(p,'y'),z=mix(p,'z'),a=mix(p,'a');if(p.left===units)channel.full([woods,loads],p,x,y,z,a);else{put(woods,x,y,z,1,1,1,0xd9b182,a);if(p.left)cartons(p,x,y,z,a)}}
  for(const p of M.places)for(const x of rails[p.k])put(strands,x,base-.017+.025*mix(p,'up'),beltZ,.035,.014,.80,0x15191d)
  M.arms.forEach((m,k)=>{const x=mix(m,'x'),z=mix(m,'z'),h=mix(m,'h'),a=mix(m,'a'),turn=Math.atan2(-z,x),c=m.load;arms[k].pose(turn,Math.hypot(x,z),h+rise,a-turn)
   if(c){const X=robots[k].x+x,Z=robots[k].z+z,y=h+size-c.h,u=Math.cos(a),v=Math.sin(a);for(const e of sides)put(goods,X+u*e*.135,y+c.h/2,Z-v*e*.135,.266,c.h,.346,tintOf(c.article),a)}})
  for(const q of fields)q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;if(Math.hypot(eye.x-panel[0],eye.z-panel[1])<24)write()
 }
 view(0,{x:-45,y:2,z:88})
 return {pick:M,store:M.store,view,panel:[panel[0],panel[1]+.12],at:[-48,94.5],storeAt:channel.at,channel,arms,goods,strands}
}
