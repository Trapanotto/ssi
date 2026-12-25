// Tote washing line: a tunnel with prewash, wash, rinse and blow-off. One person
// feeds soiled totes upside down, one stacks the clean ones. A small robot that
// drives under the carts swaps them with the tote store. Every tote is counted.
import {mobilePose,gait} from './crew.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u))
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
export const tote={w:.60,h:.22,d:.40},deck=.38,layers=5,full=layers*2,column=.31
export const beltZ=-52.2,beltY=.88,manZ=-51.22,cartZ=-50.22,laneZ=-48.55
export const inX=47.25,outX=56.05,tunnel=[48.45,54.05],spots=[{x:46.15,dirty:true},{x:47.85,dirty:true},{x:54.15},{x:55.85}]
export const store={x:49.6,z:-44.55,x0:47.0,x1:51.2,z0:-46.2,z1:-42.4},home={x:55.2,z:-47.35}
const speed=.10,pitch=tote.w+.04,carryY=1.02,carryFar=.40

export class Washer{
 constructor(){
  this.time=0;this.carts=[0,1,2,3,4,5,6,7].map(i=>({i,soiled:i<2||i>5,spot:i<4?i:null,x:0,z:cartZ,a:PI,up:0,stack:[[],[]],busy:false}))
  this.totes=[]
  for(const c of this.carts){if(c.spot!==null)c.x=spots[c.spot].x;else{c.x=store.x;c.z=store.z;c.a=0}
   if(c.soiled)for(let k=0;k<layers;k++)for(const s of [0,1]){const t={i:this.totes.length,clean:false,cart:c,col:s,x:null,hand:null};this.totes.push(t);c.stack[s].push(t)}}
  this.belt=[];this.running=true;this.washed=0
  this.robot={x:home.x,z:home.z,a:PI,lift:0,held:null,steps:[],now:null,pace:0,v:0,spin:0,state:'Lädt',wait:2,trips:0}
  this.halt=false;this.door=0;this.want=0;this.swap=0
  this.people=[0,1].map(n=>({n,x:n?55:47,z:manZ,a:0,v:0,step:0,stride:0,ext:0,rise:0,flip:0,busy:0,held:null,steps:[],now:null,t:0}))
 }
 count(c){return c.stack[0].length+c.stack[1].length}
 // ---- Robot
 plan(){
  const m=this.robot,at=i=>this.carts.find(c=>c.spot===i),go=(key,to,speed,more)=>({key,to,speed,...more})
  const ahead=x=>go('a',()=>Math.abs(x-m.x)<.02?m.a:x>m.x?PI/2:-PI/2,1.3),fetch=(x,then)=>[ahead(x),go('x',x,1.35),go('a',PI,1.6),go('z',cartZ,.75),go('lift',.07,.07,{then})]
  const leave=[go('z',laneZ,.8)],put=(i,then)=>[go('x',spots[i].x,1.2),go('a',PI,1.4),go('z',cartZ,.65),go('lift',0,.07,{then}),go('z',laneZ,.8)]
  const take=c=>()=>{m.held=c;c.spot=null},set=i=>()=>{const c=m.held;c.spot=i;c.x=spots[i].x;c.z=cartZ;c.a=PI;c.up=0;c.busy=false;m.held=null}
  const start=m.z>laneZ+.01||m.z<laneZ-.01?leave:[]
  // Every trip is an exchange: an emptied cart for a soiled one, a full clean one for an empty one.
  // What stands still first is served first.
  const jobs=[0,1,2,3].map(i=>({i,c:at(i)})).filter(({i,c})=>c&&!c.busy&&this.count(c)===(i>1?full:0)&&this.pool(i<2))
  const other=({i})=>{const c=at(i^1);return !c||c.busy?0:i>1?full-this.count(c):this.count(c)}
  jobs.sort((a,b)=>other(a)-other(b)||b.i-a.i)
  if(jobs.length){const {i,c}=jobs[0],side=spots[i].x>store.x;c.busy=true
   return [...start,...fetch(spots[i].x,take(c)),...leave,go('a',side?-PI/2:PI/2,1.5),go('x',store.x,1.25),go('a',0,1.5),{door:1},go('z',store.z,.95),go('lift',0,.07,{then:()=>{m.held=null}}),{door:0},{dur:1.5,then:()=>this.exchange()},
    go('lift',.07,.07,{then:()=>{const q=this.pool(i<2);m.held=q;q.a=m.a}}),{door:1},go('z',laneZ,.8),{door:0},go('a',side?PI/2:-PI/2,1.5),...put(i,set(i))]}
  if(Math.abs(m.x-home.x)>.01||Math.abs(m.z-home.z)>.01)return [...start,ahead(home.x),go('x',home.x,.95),go('a',PI,1),go('z',home.z,.3)]
  return null
 }
 // A cart in the store: with soiled totes or empty.
 pool(soiled){return this.carts.find(c=>c.spot===null&&c!==this.robot.held&&c.soiled===soiled&&this.count(c)===(soiled?full:0))}
 // Behind the closed door the clean totes go into use and come back soiled, on the other set of carts.
 exchange(){
  for(const c of this.carts)if(c.spot===null&&c!==this.robot.held&&!c.soiled&&this.count(c)===full){
   const to=this.carts.find(q=>q.spot===null&&q!==this.robot.held&&q.soiled&&!this.count(q));if(!to)continue
   to.stack=c.stack;c.stack=[[],[]];for(const q of to.stack)for(const t of q){t.clean=false;t.cart=to}
  }
 }
 drive(dt,eye){
  const m=this.robot;m.v=m.spin=0
  this.door=Math.max(0,Math.min(1,this.door+Math.sign(this.want-this.door)*Math.min(Math.abs(this.want-this.door),dt/1.2)))
  if(m.wait>0){m.wait-=dt;return}
  if(m.halt){m.pace=0;m.state='Angehalten';return}
  if(!m.now){
   if(!m.steps.length){const s=this.plan();if(!s){m.state='Lädt';m.wait=1;return}m.steps=s;m.trips++}
   const s=m.now=m.steps.shift();m.t=0
   if(s.key){let to=typeof s.to==='function'?s.to():s.to;if(s.key==='a')to-=2*PI*Math.round((to-m.a)/(2*PI));s.goal=to;s.from=m[s.key];s.time=Math.max(.05,Math.abs(to-s.from)/s.speed*1.4)}
   if(s.door!==undefined)this.want=s.door
  }
  const s=m.now;let done=false
  if(s.key){
   const f=s.key==='x'?[Math.sign(s.goal-m.x),0]:[0,Math.sign(s.goal-m.z)]
   let stop=false
   if(eye&&s.key!=='lift'){const dx=eye.x-m.x,dz=eye.z-m.z;stop=s.key==='a'?Math.hypot(dx,dz)<1.15:(dx*f[0]+dz*f[1])>-.2&&dx*f[0]+dz*f[1]<1.9&&Math.abs(dx*f[1]-dz*f[0])<1}
   let limit=1
   if(s.key!=='lift')for(const p of this.people){const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz);if(d<1.75)limit=.5;if(s.key==='z'&&s.goal===cartZ&&Math.abs(dx)<.95&&p.z>manZ+.06&&dz*f[1]>0&&d<1.5||s.key!=='a'&&d<.80&&dx*f[0]+dz*f[1]>0)stop=true}
   m.pace=m.pace>limit?Math.max(limit,m.pace-2.6*dt):Math.min(stop?1:limit,clamp(m.pace+(stop?-2.6:1.8)*dt));if(stop)m.pace=Math.max(0,m.pace-2.6*dt);m.state=stop?'Person erkannt':s.key==='lift'?'Hub':m.held?'Fahrt mit Rollwagen':'Leerfahrt'
   m.t=Math.min(s.time,m.t+dt*m.pace);const old=m[s.key];m[s.key]=m.t>=s.time?s.goal:s.from+(s.goal-s.from)*ease(m.t/s.time)
   const d=(m[s.key]-old)/dt;if(s.key==='a')m.spin=d;else if(s.key!=='lift')m.v=s.key==='x'?d*Math.sin(m.a):d*Math.cos(m.a)
   done=m.t>=s.time
  }else if(s.door!==undefined){done=!s.door||this.door>.99;m.state='Tor'}
  else{m.t+=dt;done=m.t>=s.dur;m.state='Übergabe'}
  if(done){s.then?.();m.now=null}
  if(m.held){const c=m.held;c.x=m.x;c.z=m.z;c.a=m.a;c.up=Math.max(0,m.lift-.035)}
 }
 // ---- Conveyor: one belt through the tunnel, driven rollers with a stop behind it.
 convey(dt){
  if(this.halt){this.running=false;for(const t of this.belt)t.v=0;return}
  const b=this.belt;let limit=outX,jam=false
  for(const t of b){if(t.x>=tunnel[1]+.12){const d=Math.min(.24*dt,Math.max(0,limit-t.x));t.v=d/dt;t.x+=d}else if(t.x+speed*dt>limit)jam=true;limit=t.x-pitch}
  this.running=!jam
  for(const t of b)if(t.x<tunnel[1]+.12){t.v=jam?0:speed;t.x+=t.v*dt;if(!t.clean&&t.x>tunnel[1]-.4){t.clean=true;this.washed++}}
 }
 clear(){const l=this.belt.at(-1);return !l||l.x>inX+pitch}
 place(p,q){// target of the hands: a layer on a cart, or the conveyor
  if(!q)return [p.n?outX:inX,beltY,beltZ,0]
  const s=q.c.stack[q.s],k=p.held?s.length:s.length-1;return [q.c.x-(q.s?1:-1)*column,deck+k*tote.h,cartZ,PI]
 }
 work(p){
  const out=p.n===1,list=this.carts.filter(c=>c.spot!==null&&(c.spot>1)===out&&!c.busy)
  // Feeding starts with the cart that has been opened, stacking fills one cart before the next.
  const c=out?list.filter(c=>this.count(c)<full).sort((a,b)=>this.count(b)-this.count(a)||a.spot-b.spot)[0]:list.filter(c=>this.count(c)).sort((a,b)=>this.count(a)-this.count(b)||a.spot-b.spot)[0]
  if(!c)return null
  const s=out?(c.stack[0].length<=c.stack[1].length?0:1):(c.stack[0].length>=c.stack[1].length?0:1),q={c,s}
  if(out){const t=this.belt[0];if(!t||t.x<outX-1e-6)return null}
  const reach=(q,then)=>[{to:q,back:0},{turned:true},{to:q,back:.29,slow:true,up:1},{to:q,ext:1,dur:.5,then},{to:q,ext:0,dur:.45},{to:q,back:0,slow:true,up:0}]
  return [...reach(out?null:q,()=>{const t=out?this.belt.shift():c.stack[s].pop();t.hand=p;t.cart=null;p.held=t;p.flip=out?1:0}),...(out?[]:[{clear:true}]),
   ...reach(out?q:null,()=>{const t=p.held;p.held=null;t.hand=null;if(out){t.cart=c;t.col=s;t.x=null;c.stack[s].push(t)}else{t.x=inX;t.v=0;this.belt.push(t)}})]
 }
 act(p,dt){
  if(!p.now){if(!p.steps.length){const s=this.work(p);if(s)p.steps=s}p.now=p.steps.shift()||null;p.t=0
   const s=p.now;if(s){if(s.to!==undefined)p.aim=this.place(p,s.to);for(const k of ['ext','rise','flip'])if(s[k]!==undefined)s.from=p[k]}}
  const s=p.now;let ds=0,turning=false,done=false;p.t+=dt
  if(s&&s.back!==undefined){
   const [tx,,,dir]=p.aim,f=dir?1:-1,tz=manZ+f*s.back,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),far=d>.012
   const face=far&&!s.slow&&Math.abs(dx)>.45?Math.atan2(-dx,-dz):dir,off=face-p.a-2*PI*Math.round((face-p.a)/(2*PI))
   const want=!far||!s.slow&&Math.abs(off)>1.1?0:Math.min(s.slow?.75:1.2,Math.sqrt(2.8*d));p.v+=Math.max(-3.4*dt,Math.min(2.6*dt,want-p.v));ds=Math.min(d,p.v*dt);if(d>1e-6){p.x+=dx/d*ds;p.z+=dz/d*ds}
   const r=Math.sign(off)*Math.min(3.1,Math.sqrt(9*Math.abs(off)));p.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;turning=Math.abs(off)>.05;done=!far&&Math.abs(off)<=.05
   if(s.up!==undefined){if(s.up||d<.20)p.rise+=Math.max(-2.6*dt,Math.min(2.4*dt,s.up-p.rise));done=done&&Math.abs(p.rise-s.up)<1e-6}
  }else if(s){p.v=0;for(const k of ['ext','rise','flip'])if(s[k]!==undefined)p[k]=s.from+(s[k]-s.from)*ease(clamp(p.t/s.dur));done=s.clear?this.clear():s.turned?!p.held||p.flip===(p.n?0:1):p.t>=s.dur}
  if(p.held&&p.rise<.02&&p.ext<.02){const g=p.n?0:1;p.flip+=Math.max(-1.05*dt,Math.min(1.05*dt,g-p.flip))}
  const stride=Math.max(Math.min(1,ds/dt/1.05),turning?.3:0);p.stride+=Math.max(-4*dt,Math.min(4*dt,stride-p.stride))
  p.step+=ds*(s?.slow&&!s.back?-1:1)*gait/Math.max(.35,p.stride)+(turning?dt*4.2:0)
  const busy=p.held||p.rise>.02||s?.rise===1?1:0;p.busy+=Math.max(-2.6*dt,Math.min(2.6*dt,busy-p.busy))
  if(done){s.then?.();p.now=null}
 }
 // Tote in front of the person: distance and height of its underside.
 load(p){const q=p.aim;if(!q)return [carryFar,carryY];const over=p.held?.028*(1-ease(clamp(p.ext*4-3))):0;return [carryFar+(Math.abs(q[2]-p.z)-carryFar)*p.ext,carryY+(q[1]+over-carryY)*p.rise]}
 step(dt,eye){if(!(dt>0))return;this.time+=dt;this.drive(dt,eye);this.convey(dt);for(const p of this.people)this.act(p,dt)}
}

export function buildWasher(api){
 const {T,box,steel:metal,tube,glow,group,sign,line,solid,shadow,range,round,cube,employee,texture,plane,binMat,displayBack,K,D,W,S,Y}=api
 const M=new Washer(),steel=0xc3c9cb,plate=0xced4d6,part=(x,y,z,w,h,d,c,p,rz=0,geo=cube,m=c===steel?metal:undefined,rx=0,ry=0)=>box(x,y,z,w,h,d,c,p,rz,geo,m,rx,ry),dark=0x555e63,blue=0x2f5f8c,B=beltZ,[t0,t1]=tunnel,tl=t1-t0,tc=(t0+t1)/2,H=2.02,wide=1.12
 // ---- Tunnel: frame with adjustable feet, tank below, housing with four sections.
 range(300)
 part(tc,.40,B,tl-.10,.50,wide-.16,S);part(tc,.40+.27,B,tl,.05,wide+.02,steel)
 for(let i=0;i<=5;i++)for(const e of sides){const x=t0+.10+(tl-.2)*i/5;part(x,.10,B+e*(wide/2-.09),.06,.14,.06,S);tube(x,.015,B+e*(wide/2-.09),.10,.03,.10,D)}
 // Side walls, roof and end frames; the ends stay open with strip curtains.
 for(const e of sides)part(tc,(.70+H)/2,B+e*(wide/2-.02),tl,H-.70,.04,steel);part(tc,H+.02,B,tl+.06,.05,wide+.06,steel,undefined,0,round)
 for(const x of [t0,t1]){for(const e of sides)part(x,1.10,B+e*.445,.05,.80,.23,S);part(x,1.72,B,.05,.60,wide,S);part(x,.76,B,.05,.16,wide,S)
  for(let i=0;i<9;i++)part(x+(x<tc?-.030:.030)*(i%2?1:1.35),1.20,B-.29+i*.0725,.004,.44,.078,0x8fb3c4)}
 // Doors to the four zones with hinges, lever handles and an inspection pane.
 const zones=[['1  VORWASCHEN','40 °C',0x3f7fae],['2  WASCHEN','60 °C',0xd08a1e],['3  SPÜLEN','80 °C',0xb8382c],['4  ABBLASEN','60 °C',0x4b8f5c],['','',0x4b8f5c]],wide4=[1,1.4,1.1,1.05,1.05],mid=i=>t0+wide4.slice(0,i).reduce((a,b)=>a+b,0)+wide4[i]/2,front=B+wide/2
 zones.forEach(([name,at,c],i)=>{const x=mid(i),dl=wide4[i];range(120)
  part(x,1.33,front+.012,dl-.10,1.12,.030,plate,undefined,0,round);part(x,1.40,front+.030,.52,.34,.010,K,undefined,0,round);part(x,1.40,front+.0365,.44,.26,.004,i>2?0x35444a:0x2b4a58)
  for(const y of [.92,1.74])part(x-dl/2+.075,y,front+.034,.07,.11,.03,S);part(x+dl/2-.11,1.28,front+.045,.035,.20,.035,D);tube(x+dl/2-.11,1.28,front+.030,.06,.03,.06,S,undefined,0,PI/2)
  part(x,1.80,front+.0285,dl-.30,.012,.003,c);if(name)sign(name,x,1.72,front+.030,Math.min(.86,dl-.2),.085,undefined,0,'#f2f4f3','#1c2328');if(at)sign(at,x,1.64,front+.030,.40,.06,undefined,0,'#f2f4f3','#4a565e')
  // Pump with motor and pressure pipe, filter drawer under every washing zone.
  if(i<3){part(x-.25,.44,front-.055,.42,.22,.03,0xb2b9bc);part(x-.25,.44,front-.035,.16,.025,.03,D);const px=x+.30,pz=B-wide/2-.16
   tube(px,.24,pz,.20,.34,.20,blue,undefined,PI/2);tube(px-.22,.24,pz,.24,.10,.24,dark,undefined,PI/2);tube(px-.22,.72,pz,.05,.80,.05,S);part(px-.22,1.12,pz+.08,.05,.05,.24,S);part(px,.085,pz,.42,.11,.24,D);tube(px+.12,.24,B-wide/2-.02,.08,.30,.08,S,undefined,0,PI/2)}
 })
 // Behind: water, drain, chemical supply. On top: blowers, exhaust ducts through the roof.
 range(300)
 for(const x of [t0+.35,t0+3.40]){tube(x,H+.12,B-.10,.34,.16,.34,S);tube(x,8.0,B-.10,.30,11.7,.30,steel);for(const y of [2.45,4.6,7.2,9.8])tube(x,y,B-.10,.33,.05,.33,S)}
 for(const e of [0,1,2]){const x=t0+3.86+e*.60;part(x,H+.24,B,.46,.38,.52,0xd9dddd,undefined,0,round);tube(x,H+.24,B+.30,.30,.10,.30,D,undefined,0,PI/2);part(x,H+.06,B,.30,.06,.30,S)}
 for(const [y,c] of [[2.22,0x3a8a55],[2.32,0xb84a30]]){tube(tc-.8,y,B-wide/2+.06,.05,tl-1.4,.05,S,undefined,PI/2);for(let i=0;i<4;i++)part(t0+.9+i*1.35,2.14,B-wide/2+.06,.03,.40,.03,S);if(y<2.3)part(t0+.12,6.9,B-wide/2+.06,.24,9.5,.10,0xb9c0c2);tube(t0+1.3,y,B-wide/2+.06,.056,.12,.056,c,undefined,PI/2)}
 range(90)
 {const x=t0+.55,z=B-wide/2-.62;part(x,.11,z,1.30,.22,.62,0xe0b400);part(x,.225,z,1.22,.012,.54,D);[0x2f6fb0,0xe9ebe6,0x2f6fb0].forEach((c,i)=>{const q=x-.40+i*.40;part(q,.45,z,.30,.42,.34,c,undefined,0,round);tube(q,.69,z,.07,.06,.07,i===1?0xc02a20:K);part(q,.46,z-.174,.20,.20,.004,W);tube(q,1.02,z+.10,.012,.68,.012,0x9fb4bd,undefined,0,0)});for(let i=0;i<3;i++)tube(x-.40+i*.40,1.35,z+.20,.012,.012,.22,0x9fb4bd);for(const e of sides)part(x+e*.42,.72,z+.335,.05,1.40,.04,S);part(x,1.38,z+.28,1.0,.16,.10,S);sign('REINIGER · KLARSPÜLER',x,1.38,z+.225,.80,.08,undefined,PI,'#f2f4f3','#1c2328');solid(x,z,1.35,.68)}
 // Drain grating and damp floor below the feed end.
 for(const [x,l] of [[t0-.55,1.4],[t1+.75,1.6]]){part(x,.004,B,l,.008,.30,0x7d868a);for(let i=0;i<Math.round(l/.05);i++)part(x-l/2+.025+i*.05,.0085,B,.018,.002,.26,0x23292c)}
 // Fresh water in, waste water out, each with a valve.
 {const z=B-wide/2-.12;for(const [x,w,c,y] of [[t0+2.95,.05,0x3a8a55,1.10],[t0+4.4,.08,0x59636b,.22]]){tube(x,y,z+.06,w,.20,w,S,undefined,0,PI/2);part(x,y,z,w+.05,w+.05,.06,c,undefined,0,round);part(x+.07,y+w/2+.035,z,.14,.018,.02,0xc02a20)}tube(t0+2.95,.57,z-.01,.05,1.10,.05,S);tube(t0+4.4,.09,z-.01,.08,.18,.08,0x59636b);part(t0+4.4,.006,z-.01,.26,.012,.26,0x7d868a);part(t0+2.95,.006,z-.01,.16,.012,.16,0x7d868a)}
 solid(tc,B,tl+.1,wide+.1);shadow(tc,B,tl+1,wide+.9)
 // ---- Feed and take-off conveyor.
 range(110)
 for(const [a,b] of [[inX-.42,t0-.02],[t1+.02,outX+.34]]){const x=(a+b)/2,l=b-a
  for(const e of sides){part(x,beltY-.055,B+e*.33,l,.13,.030,steel);const r0=e>0&&a<t0?inX+.47:a,r1=e>0&&a>t0?outX-.45:b;part((r0+r1)/2,beltY+.095,B+e*.34,r1-r0,.028,.014,S);for(let q=r0+.08;q<r1;q+=.55)part(q,beltY+.04,B+e*.345,.02,.14,.012,S)}
  for(let i=0;i<Math.floor(l/.085);i++)tube(a+.05+i*.085,beltY-.026,B,.05,.62,.05,0xaab2b5,undefined,0,PI/2)
  for(const q of [a+.10,b-.14])for(const e of sides)part(q,(beltY-.12)/2,B+e*.30,.05,beltY-.12,.05,S);part(x,.30,B,l-.3,.04,.05,S);part(x,beltY-.20,B,l-.05,.02,.60,S)
  solid(x,B,l,.72);shadow(x,B,l+.5,1.2)}
 part(outX+.325,beltY+.06,B,.025,.16,.60,S)
 for(const x of [t0-.26,t1+.36]){part(x,beltY+.02,B+.375,.04,.26,.04,S);part(x,1.05,B+.40,.10,.11,.06,Y,undefined,0,round);tube(x,1.05,B+.442,.055,.03,.055,0xc01818,undefined,0,PI/2);sign('NOT-HALT',x,.975,B+.434,.12,.03,undefined,0,'#ffd400','#14181b')}
 // ---- Control cabinet with screen, stack light and main switch.
 const cab=[57.0,B-.42],pic=texture(640,360,()=>{});range(160)
 {const [x,z]=cab;part(x,1.0,z,.80,1.84,.42,0xdadedd,undefined,0,round);part(x,.05,z,.76,.10,.38,D);part(x,1.05,z+.212,.76,1.68,.012,0xe5e8e7);part(x+.32,1.05,z+.224,.025,.16,.02,D);plane(pic,x-.05,1.48,z+.2205,.46,.26,undefined,0);displayBack(x-.05,1.48,z+.214,.48,.28,-1);tube(x-.23,1.14,z+.232,.07,.03,.07,0xc01818,undefined,0,PI/2);part(x-.23,1.14,z+.2215,.10,.10,.004,Y);tube(x+.10,1.14,z+.232,.04,.02,.04,0x2fae62,undefined,0,PI/2)
  sign('BEHÄLTERWASCHANLAGE',x,1.80,z+.2205,.66,.075,undefined,0,'#ffd400','#14181b');solid(x,z,.84,.46);shadow(x,z,1.3,.9);part((x-.4+t1)/2,.03,z-.10,x-.4-t1,.05,.12,S)}
 const lamps=[0x2fae62,0xd08a1e].map((c,i)=>{const x=cab[0]+.30,y=1.99+i*.07;tube(x,y,cab[1],.06,.06,.06,c);const g=group(x,y,cab[1]);glow(0,0,0,.064,.05,.064,i?0xffb020:0x57ffa0,g);return g})
 // Sign above the tunnel, wet floor board.
 for(const e of [-1.9,1.9])part(tc+e,H+.38,front-.10,.05,.72,.05,dark);part(tc,H+.72,front-.10,4.2,.44,.05,0x274f78,undefined,0,round);for(const e of sides)sign('BEHÄLTERWASCHANLAGE',tc,H+.72,front-.10+e*.029,3.6,.30,undefined,e>0?0:PI,'#274f78','#ffffff')
 {const g=group(45.55,0,B+.10);g.rotation.y=.5;for(const e of sides){part(0,.33,e*.11,.28,.62,.018,0xffd21a,g,0,round,undefined,e*-.28);sign('⚠  RUTSCHGEFAHR',0,.40,e*.104,.26,.045,g,e>0?0:PI,'#ffd21a','#14181b',-.28)}shadow(0,0,.6,.6,g);solid(45.55,B+.10,.4,.4)}
 // Mats for the people, lane and places for the carts.
 for(const x of [(spots[0].x+inX)/2+.1,(spots[3].x+spots[2].x)/2+.15]){part(x,.008,manZ+.02,3.0,.016,.80,0x23282b);for(const e of sides)part(x,.0165,manZ+.02+e*.385,3.0,.002,.03,Y)}
 spots.forEach((s,i)=>{for(const e of sides)line(s.x+e*.74,cartZ,.05,.86,i<2?0xb8382c:0x3f9a5c);sign(i<2?'VERSCHMUTZT':'SAUBER',s.x,.006,cartZ+.60,.90,.13,undefined,0,i<2?'#b8382c':'#2f8a50','#ffffff',-PI/2)})
 line((45.2+56.6)/2,laneZ+.86,11.4,.07,Y);sign('FAHRWEG TRANSPORTROBOTER',52.4,.006,laneZ+.62,2.4,.16,undefined,0,'#8b9094','#ffd400',-PI/2)
 // ---- Tote store: a cabin with a fast door.
 const {x0,x1,z0,z1}=store,cx=(x0+x1)/2,cz=(z0+z1)/2,rh=2.75,white=0xe3e6e5,dw=1.72;range(300)
 for(const x of [x0,x1])part(x,rh/2,cz,.08,rh,z1-z0,white);part(cx,rh/2,z1,x1-x0,rh,.08,white);part(cx,rh+.04,cz,x1-x0+.12,.09,z1-z0+.12,0xcfd4d3)
 {const a=store.x-dw/2,b=store.x+dw/2;part((x0+a)/2,rh/2,z0,a-x0,rh,.08,white);part((b+x1)/2,rh/2,z0,x1-b,rh,.08,white);part(store.x,(2.1+rh)/2,z0,dw,rh-2.1,.08,white)
  for(const x of [a,b])part(x,1.08,z0-.05,.09,2.16,.09,dark);part(store.x,2.24,z0-.13,dw+.24,.30,.24,0xb9c0c2,undefined,0,round);sign('BEHÄLTERPOOL',store.x,2.24,z0-.253,1.20,.17,undefined,PI,'#b9c0c2','#14181b')
  for(let x=x0+1.05;x<x1;x+=1.05)part(x,rh/2,z1+.042,.012,rh,.006,0xa9afb0);for(const x of [x0,x1])for(let z=z0+1.05;z<z1;z+=1.05)part(x+(x<cx?-.042:.042),rh/2,z,.006,rh,.012,0xa9afb0)
  part(cx,.06,z1+.05,x1-x0,.12,.02,dark);sign('Saubere und verschmutzte Behälter getrennt lagern',x0+.98,1.60,z0-.043,1.25,.12,undefined,PI,'#ffd400','#14181b')
  solid(x0,cz,.12,z1-z0);solid(x1,cz,.12,z1-z0);solid(cx,z1,x1-x0,.12);solid((x0+a)/2,z0,a-x0,.12);solid((b+x1)/2,z0,x1-b,.12)
  for(const x of [x0,x1])shadow(x,cz,.7,z1-z0+.6);shadow(cx,z1,x1-x0+.6,.7);shadow((x0+a)/2,z0,a-x0+.4,.7);shadow((b+x1)/2,z0,x1-b+.4,.7)}
 // Inside: stacked totes along the back wall, a tube light.
 range(30);for(let i=0;i<5;i++)for(let k=0;k<2+Math.floor(hash(i+3)*5);k++)part(x0+.55+i*.78,.15+k*.23+.11,z1-.36,.60,.215,.40,[0xffd414,0x9aa3a6][i%2],undefined,0,cube,binMat);for(let i=0;i<5;i++)part(x0+.55+i*.78,.08,z1-.36,.62,.06,.42,D)
 const light=group(cx,rh-.06,cz);glow(0,0,0,2.4,.03,.10,0xf6fbff,light)
 // Door curtain: rolls up in slats of cloth with a red foot and a view strip.
 range(120);const curtain=group(store.x,0,z0-.05);part(0,1.05,0,dw-.10,2.10,.012,0x2f5f8c,curtain);part(0,1.35,0,dw-.30,.34,.016,0x9db4bf,curtain);const foot=group(store.x,0,z0-.05);part(0,.05,0,dw-.08,.09,.05,0xc22a20,foot)
 const gate=[0xff3a24,0x57ffa0].map((c,i)=>{const x=store.x+dw/2+.24,y=1.95-i*.12;part(x,y,z0-.07,.11,.11,.06,K);const g=group(x,y,z0-.102);tube(0,0,0,.07,.01,.07,c,g,0,PI/2);glow(0,0,-.006,.066,.066,.004,c,g);return g})
 // ---- Carts: frame with a deck, four castors, room below for the robot.
 const carts=M.carts.map(c=>{const blue=c.soiled?0xa5342b:0x2f7d50,g=group(0,0,0);range(110);part(0,deck-.018,0,1.30,.036,.50,dark,g);for(const e of sides){part(0,deck-.045,e*.24,1.30,.05,.03,blue,g);for(const f of sides){part(e*.62,.235,f*.235,.035,.24,.035,blue,g);tube(e*.62,.055,f*.235,.11,.035,.11,K,g,PI/2);part(e*.62,.115,f*.235,.05,.03,.06,S,g)}part(e*.632,deck+.055,0,.012,.09,.50,blue,g)}part(0,deck+.02,0,.014,.05,.48,blue,g);shadow(0,0,1.7,.95,g);return g})
 // ---- Totes: open boxes. Soiled ones have stains and leftover labels.
 const totes=M.totes.map(t=>{const g=group(0,0,0),i=group(0,tote.h/2,0,g),c=[0xffd414,0xffd414,0x2f5f8c,0x9aa3a6][t.i%4],{w,h,d}=tote;range(70)
  part(0,-h/2+.012,0,w-.03,.02,d-.03,c,i);for(const e of sides){part(e*(w/2-.014),0,0,.018,h-.01,d-.03,c,i,0,cube,binMat);part(0,0,e*(d/2-.014),w-.03,h-.01,.018,c,i,0,cube,binMat);part(e*(w/2-.010),h/2-.020,0,.020,.030,d,c,i);part(0,h/2-.020,e*(d/2-.010),w,.030,.020,c,i);part(e*(w/2-.004),.035,0,.004,.030,.12,K,i)}
  range(26);const soil=group(0,0,0,i);for(const e of sides){for(let k=0;k<4;k++){const u=hash(t.i*13+k+e*3)-.5,v=hash(t.i*7+k*3+e);part(u*w*.8,-.075+v*.09,e*(d/2-.0035),.05+.10*v,.018+.03*hash(k+t.i),.002,[0x6b5a40,0x4a4336,0x7d6a4a][k%3],soil)}part(-.12+.2*hash(t.i+e),.0,e*(d/2-.003),.13,.075,.002,0xe9e5d8,soil)}for(let k=0;k<3;k++)part((hash(t.i+k*5)-.5)*.4,-h/2+.026,(hash(t.i*3+k)-.5)*.24,.10,.006,.07,[0xc9a274,0x8a8f86,0xe6e2d6][k],soil)
  return {t,g,i,soil}})
 // ---- Robot: low platform with lifting deck, scanners at two corners and light strips.
 const bot=group(0,0,0);range(110);part(0,.125,0,.48,.15,.80,0xe9ebea,bot,0,round);part(0,.055,0,.44,.05,.74,K,bot);for(const e of sides){part(e*.236,.125,0,.012,.05,.62,D,bot);tube(e*.20,.055,0,.11,.05,.11,K,bot,PI/2);tube(e*.205,.135,e*.365,.08,.05,.08,0xffd21a,bot);tube(e*.205,.165,e*.365,.07,.015,.07,K,bot)}part(0,.12,.402,.30,.03,.006,K,bot);sign('TR 04',.0,.155,.4035,.20,.045,bot,0,'#e9ebea','#14181b')
 const top=group(0,0,0,bot);part(0,.260,0,.40,.030,.62,D,top,0,round);tube(0,.276,0,.16,.004,.16,Y,top);for(const e of sides)for(const f of sides)tube(e*.13,.215,f*.22,.035,.07,.035,S,bot)
 const blinks=[0x38a8ff,0x57ffa0,0xffa020].map(c=>{const g=group(0,0,0,bot);for(const e of sides)glow(e*.2435,.125,0,.004,.022,.56,c,g);return g});shadow(0,0,.8,1.1,bot)
 {const {x,z}=home;part(x,.30,z+.66,.44,.60,.20,0xdadedd,undefined,0,round);part(x,.13,z+.545,.22,.10,.03,K);sign('LADEN',x,.48,z+.558,.26,.08,undefined,PI,'#ffd400','#14181b');solid(x,z+.66,.5,.26);shadow(x,z+.66,.8,.6);for(const e of sides)line(x+e*.42,z,.05,1.1,Y)}
 // ---- People.
 const crew=M.people.map(p=>{const g=group(p.x,0,p.z);const pose=mobilePose(employee(g,p.n?4:1,undefined,true),false);shadow(0,0,.9,.8,g);return {p,g,pose}})
 // ---- Steam: soft clouds that rise from the curtains and from the washed totes.
 const puff=texture(128,128,(u,w,h)=>{u.clearRect(0,0,w,h);for(let i=0;i<34;i++){const a=hash(i+71)*2*PI,q=Math.sqrt(hash(i+5))*34,r=10+18*hash(i+33),x=w/2+Math.cos(a)*q,y=h/2+Math.sin(a)*q,f=u.createRadialGradient(x,y,0,x,y,r),k=.05+.09*hash(i+17);f.addColorStop(0,`rgba(255,255,255,${k})`);f.addColorStop(1,'rgba(255,255,255,0)');u.fillStyle=f;u.fillRect(0,0,w,h)}}),clouds=[]
 for(let i=0;i<14;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:puff,transparent:true,depthWrite:false,color:0xf6fafb,opacity:0}));m.renderOrder=4;api.scene.add(m);clouds.push(m)}
 let shown=''
 function view(t,eye){
  const d=Math.hypot(eye.x-51,eye.z-B);
  const m=M.robot;bot.position.set(m.x,0,m.z);bot.rotation.y=m.a;top.position.y=m.lift;const stop=m.state==='Person erkannt';blinks[0].visible=!stop&&m.state!=='Lädt';blinks[1].visible=m.state==='Lädt'&&t%3<2.2;blinks[2].visible=(stop||m.halt)&&t%.7<.35
  const o=M.door,shutH=Math.max(.02,1-o);curtain.scale.y=shutH;curtain.position.y=2.1*(1-shutH);foot.position.y=2.06*o;curtain.visible=o<.985;gate[0].visible=o<.97;gate[1].visible=o>=.97;light.visible=o>.01
  lamps[0].visible=M.running;lamps[1].visible=!M.running&&t%1<.5
  const seen=d<90,room=o>.02;M.carts.forEach((c,i)=>{const g=carts[i],hide=c.spot===null&&c!==m.held;g.visible=seen&&!hide&&(room||c.z<z0+.2);g.position.set(c.x,c.up,c.z);g.rotation.y=c.a+PI})
  for(const {t:q,g,i,soil} of totes){
   soil.visible=!q.clean&&d<26;i.rotation.set(0,0,0)
   if(q.hand){const p=q.hand,[far,y]=M.load(p);g.visible=seen;g.position.set(p.x-Math.sin(p.a)*far,y,p.z-Math.cos(p.a)*far);g.rotation.y=p.a;i.rotation.x=PI*ease(clamp(p.flip))}
   else if(q.cart){const c=q.cart,k=c.stack[q.col].indexOf(q),s=c.a+PI,l=(q.col?-1:1)*column;g.visible=carts[c.i].visible;g.position.set(c.x+Math.cos(s)*l,deck+c.up+k*tote.h,c.z-Math.sin(s)*l);g.rotation.y=s}
   else{g.visible=seen&&(q.x<t0+.4||q.x>t1-.4);g.position.set(q.x,beltY,beltZ);g.rotation.y=0;i.rotation.x=PI}
  }
  crew.forEach(({p,g,pose})=>{g.visible=d<80;if(d>46)return;g.position.set(p.x,0,p.z);g.rotation.y=p.a;const [far,y]=M.load(p);pose.life=t+p.n*5;pose.loose=1-p.busy;pose.glance=1-.8*p.busy;pose.bend=clamp((.92-y-.11)*1.5)*p.busy;pose(0,-(far-.04),y+.12,.295,p.step,p.stride,0)})
  clouds.forEach((c,i)=>{const life=3.4+hash(i)*1.6,u=((t/life+hash(i+9))%1+1)%1,out=i>8,x=out?t1+.10:t0-.10;c.visible=d<38;if(!c.visible)return;const s=.20+.50*u,w=hash(i+Math.floor(t/life+hash(i+9))*7);c.position.set(x+(out?1:-1)*(.05+.22*u)+.06*Math.sin(t*.7+i),1.20+.60*u,B+(w-.5)*.42+.10*u);c.scale.set(s*(.8+.5*hash(i+3)),s*1.25,1);c.quaternion.copy(api.cam.quaternion);c.rotateZ(hash(i+20)*6.3+(hash(i)-.5)*.5*t);c.material.opacity=(out?.46:.42)*Math.sin(PI*Math.min(1,u*1.0))*(1-u*.35)})
  const id=d<14?[M.washed,M.running,M.halt,m.state,M.belt.length].join():shown;if(id!==shown){shown=id;const u=pic.image.getContext('2d');u.fillStyle='#10202b';u.fillRect(0,0,640,360);u.fillStyle='#ffd400';u.fillRect(0,0,640,54);const text=(s,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(s,x,y)};text('Behälterwaschanlage',18,38,'bold 30px Arial','#14181b');text(M.halt?'NOT-HALT':M.running?'WASCHEN':'STAU AM AUSLAUF',400,38,'bold 24px Arial','#14181b')
   zones.slice(0,4).forEach(([n,a],i)=>{const x=18+i*155,c=['#3f7fae','#d08a1e','#b8382c','#4b8f5c'][i];u.fillStyle='#1c3444';u.fillRect(x,72,145,104);u.fillStyle=c;u.fillRect(x,72,145,8);text(n.slice(3),x+9,104,'bold 17px Arial','#dbe7ee');text(['41','59','81','62'][i]+' °C',x+9,150,'bold 34px Arial','#ffffff')})
   text('Gewaschen',18,222,'22px Arial','#9fb6c3');text(M.washed+' Behälter',18,262,'bold 36px Arial','#fff');text('In der Anlage',330,222,'22px Arial','#9fb6c3');text(M.belt.length+'',330,262,'bold 36px Arial','#fff');text('Transportroboter TR 04: '+m.state,18,326,'24px Arial','#8fe0b0');pic.needsUpdate=true}
 }
 view(0,{x:tc,z:B+5})
 const reach=[...crew].map(c=>c.p)
 return {washer:M,step:(dt,eye)=>M.step(dt,eye),view,at:[tc,B],panel:cab,store,blocked:(x,z)=>reach.some(p=>Math.hypot(x-p.x,z-p.z)<.45)||Math.hypot(x-M.robot.x,z-M.robot.z)<.55||M.carts.some(c=>(c.spot!==null||c===M.robot.held)&&Math.abs(x-c.x)<.90&&Math.abs(z-c.z)<.52)||M.door<.8&&Math.abs(z-z0)<.3&&Math.abs(x-store.x)<dw/2}
}
