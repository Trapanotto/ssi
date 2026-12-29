// Cardboard loop: flattened cartons that the shops sent back slide into a trolley. One
// person swaps the trolleys, feeds the vertical baler, ties the bale and sets it aside.
// Every sheet is counted from the chute to the bale.
import {mobilePose,gait} from './crew.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),wrap=a=>a-2*PI*Math.round(a/(2*PI))
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
export const sheet={w:.60,d:.88,t:.033},grip=4,load=24,baleSheets=120,deck=.24
export const press={x:-79.15,z:20,front:-78.55,w:1.9},slotsX=[-69.86,-68.94],chuteEnd=-7.25,slotZ=-6.3,outZ=-4.3
export const parkT={x:-76.6,z:17.9},bales=[23.55,25,26.45,29.9,31.35].map(z=>[-79.22,z]),wagon={x:-78.55,z:22.05}
const standX=-77.72,reach=1.05,every=8,slideTime=3.4,phases={gate:1.5,down:7,hold:1.5,up:6,lift:1.5}

// Polyline with rounded corners as a function of the travelled length.
export function route(points,r=1.5){
 const out=[points[0]]
 for(let i=1;i<points.length-1;i++){const [a,b,c]=[points[i-1],points[i],points[i+1]],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,la*.48,lc*.48),p0=[b[0]+(a[0]-b[0])*q/la,b[1]+(a[1]-b[1])*q/la],p1=[b[0]+(c[0]-b[0])*q/lc,b[1]+(c[1]-b[1])*q/lc]
  for(let k=0;k<=24;k++){const t=k/24;out.push([0,1].map(j=>(1-t)*(1-t)*p0[j]+2*t*(1-t)*b[j]+t*t*p1[j]))}}
 out.push(points.at(-1));const at=[0];for(let i=1;i<out.length;i++)at.push(at[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]))
 const point=s=>{let i=1;while(i<out.length-1&&at[i]<s)i++;const u=(s-at[i-1])/Math.max(1e-9,at[i]-at[i-1]);return [0,1].map(j=>out[i-1][j]+(out[i][j]-out[i-1][j])*u)}
 return {length:at.at(-1),at:s=>{const [x,z]=point(s),a=point(s-.12),b=point(s+.12);return {x,z,a:Math.atan2(a[0]-b[0],a[1]-b[1])}}}
}
export const roads=slotsX.map(x=>route([[x,slotZ],[x,-3.1],[-71.2,1.4],[-71.2,12.0],[-76.6,14.9],[parkT.x,parkT.z]],2))
const startS=outZ-slotZ

export class Baler{
 constructor(){
  this.time=0;this.serial=0
  // Trolley 0 waits full below the chute, trolley 1 stands at the baler.
  this.trolleys=[{i:0,x:slotsX[0],z:slotZ,a:0,slot:0,sheets:[]},{i:1,x:parkT.x,z:parkT.z,a:PI,slot:null,sheets:[]}]
  const fill=(t,n)=>{while(t.sheets.length<n)t.sheets.push(++this.serial)};fill(this.trolleys[0],9);fill(this.trolleys[1],load)
  this.sliding=[];this.next=every;this.outlet=0
  this.loose=0;this.mass=72;this.start=72;this.fed=0;this.bales=[{i:1,at:0},{i:2,at:1}];this.made=2;this.bale=null
  this.phase='offen';this.clock=0;this.gate=1;this.ram=0;this.door=0;this.cycles=0
  this.cart={x:wagon.x,z:wagon.z,a:PI/2,bale:null,lift:0};this.tied=false;this.out=0
  this.man={x:standX,z:parkT.z,a:-PI/2,v:0,step:0,stride:0,ext:0,rise:0,busy:0,push:0,held:null}
  this.steps=[];this.now=null;this.t=0;this.aim=null;this.pull=0;this.rounds=0;this.state='Beschickt die Presse'
 }
 get level(){return .06+Math.min(baleSheets,this.mass)*.0062}
 get full(){return this.mass>=baleSheets}
 // ---- Chute: a carton every few seconds as long as a trolley stands below.
 slide(dt){
  const t=this.trolleys.find(t=>t.slot!==null&&t.sheets.length+this.sliding.filter(s=>s.to===t).length<load)
  this.next-=dt;if(this.next<=0){if(t){this.sliding.push({id:++this.serial,to:t,lane:t.slot,t:0});this.next=every}else this.next=0}
  if(t)this.outlet=t.slot
  for(const s of this.sliding)s.t+=dt/slideTime
  while(this.sliding.length&&this.sliding[0].t>=1){const s=this.sliding.shift();s.to.sheets.push(s.id)}
 }
 // ---- Baler: the ram moves only behind a closed gate and a closed door.
 machine(dt){
  if(this.halt)return
  this.clock+=dt;const T=phases,go=p=>{this.phase=p;this.clock=0},low=clamp((2.13-(.06+Math.min(baleSheets,this.mass+this.loose)*.0062))/2.1)
  if(this.phase==='zu'){this.gate=1-ease(clamp(this.clock/T.gate));if(this.clock>=T.gate)go('presst')}
  else if(this.phase==='presst'){this.ram=low*ease(clamp(this.clock/T.down));if(this.clock>=T.down){this.mass+=this.loose;this.loose=0;go('hält')}}
  else if(this.phase==='hält'){this.ram+=(low-this.ram)*Math.min(1,dt*4);if(this.clock>=T.hold)go(this.full?'binden':'hebt')}
  else if(this.phase==='hebt'){this.ram=Math.max(0,this.ram-dt/T.up);if(!this.ram)go(this.full?'frei':'auf')}
  else if(this.phase==='auf'){this.gate=ease(clamp(this.clock/T.lift));if(this.clock>=T.lift){this.cycles++;go('offen')}}
 }
 press(){if(this.phase!=='offen')return false;this.phase='zu';this.clock=0;return true}
 // ---- Work of the person
 plan(){
  const m=this.man,here=this.trolleys.find(t=>t.slot===null),S=[]
  const walk=(x,z,face)=>S.push({go:[x,z],face}),aim=q=>({q}),hands=(q,then)=>S.push({aim:q,go:[standX,q.z],face:q.face},{aim:q,go:[standX+(q.face>0?-1:1)*(q.near||.20),q.z],face:q.face,slow:true,up:1},{aim:q,ext:1,dur:.55,then},{aim:q,ext:0,dur:.5},{aim:q,go:[standX,q.z],face:q.face,slow:true,up:0})
  if(here.sheets.length){
   this.state='Beschickt die Presse';S.push({ready:true})
   hands({z:parkT.z,face:-PI/2,far:Math.abs(parkT.x-standX),y:()=>deck+(here.sheets.length)*sheet.t},()=>{m.held=here.sheets.splice(-grip)})
   hands({z:press.z,face:PI/2,near:.38,far:Math.abs(-78.95-standX),y:()=>1.06},()=>{this.loose+=m.held.length;this.fed+=m.held.length;m.held=null})
   return S
  }
  if(this.loose){walk(-77.98,21.28,PI/2);S.push({button:true,dur:1.2,then:()=>this.press()});return S}
  if(this.phase==='binden'&&!this.bale){
   const free=bales.findIndex((_,i)=>!this.bales.some(b=>b.at===i));if(free<0){this.state='Ballenlager voll';return [{dur:4}]}
   this.state='Bindet den Ballen ab';const c=this.cart,grab=on=>S.push({grab:on,dur:.4}),fwd=(d)=>S.push({cart:c,d}),turn=a=>S.push({cart:c,turn:a})
   walk(-78.0,21.15,.69);S.push({door:1,dur:2.4});walk(-78.1,press.z,PI/2);S.push({tie:true,dur:16,then:()=>{this.tied=true}});walk(-77.98,21.28,PI/2);S.push({button:true,dur:1.2,then:()=>{this.phase='hebt';this.clock=0}})
   walk(-77.2,21.4,PI);walk(wagon.x+reach,wagon.z,PI/2);grab(1);fwd(-1.55);turn(0);fwd(wagon.z-press.z);turn(PI/2);fwd(-(press.front+.52-(wagon.x+1.55)));S.push({lift:.0725,dur:2.4});grab(0);walk(-77.0,21.2,PI/2);walk(-77.98,21.28,PI/2)
   S.push({free:true},{eject:true,button:true,dur:4.2,then:()=>{c.bale=this.bale={i:++this.made};this.mass=0;this.start=0;this.tied=false}});walk(-77.0,21.2,PI);walk(press.front+.52+reach,press.z,PI/2);grab(1);fwd(-1.50);turn(PI);const [bx,bz]=bales[free];fwd(bz-press.z);turn(PI/2);fwd(press.front+.52+1.50-bx);S.push({lift:0,dur:1.6,then:()=>{c.bale=null;this.bales.push({i:this.bale.i,at:free});this.bale=null}})
   fwd(-(wagon.x+1.55-bx));turn(0);fwd(bz-wagon.z);turn(PI/2);fwd(1.55);grab(0);walk(-77.2,21.1,0);walk(-77.45,18.5,.9);S.push({door:0,dur:2.4});walk(-78.0,21.15,.69);S.push({latch:true,dur:.9,then:()=>{this.phase='auf';this.clock=0}});return S
  }
  if(this.phase==='zu'||this.phase==='presst'||this.phase==='hält')if(this.mass+this.loose>=baleSheets){this.state='Wartet auf die Presse';return [{dur:1}]}
  // Empty trolley back to the chute, the filled one to the baler.
  const other=this.trolleys.find(t=>t!==here),to=other.slot===0?1:0,L=roads[to].length;this.state='Tauscht die Sammelwagen'
  walk(parkT.x-.80,parkT.z+1.0,0);walk(parkT.x,parkT.z+reach,0);S.push({grab:1,dur:.4},{trolley:here,road:to,from:L,to:0,dir:-1,then:()=>{here.slot=to}},{grab:0,dur:.4})
  S.push({full:other});walk(slotsX[other.slot],slotZ+reach,0);S.push({grab:1,dur:.4,then:()=>{this.pull=other.slot;other.slot=null}},{trolley:other,road:other.slot,from:0,to:startS,dir:-1,back:true},{grab:0,dur:.4})
  const side=other.slot===0?-.80:.80,x=slotsX[other.slot];walk(x+side,outZ+.98,0);walk(x+side,outZ-1.0,0);walk(x,outZ-reach,PI);S.push({grab:1,dur:.4},{trolley:other,road:other.slot,from:startS,to:roads[other.slot].length,dir:1,then:()=>{this.rounds++}},{grab:0,dur:.4});walk(parkT.x-.85,parkT.z-1.0,PI);walk(standX,parkT.z,-PI/2)
  return S
 }
 step(dt,eye){
  if(!(dt>0))return;this.time+=dt;this.slide(dt);this.machine(dt)
  const m=this.man;if(!this.now){if(!this.steps.length)this.steps=this.plan();this.now=this.steps.shift();this.t=0;const s=this.now;if(s.aim)this.aim=s.aim;if(s.ext!==undefined)s.from0=m.ext;if(s.lift!==undefined)s.from0=this.cart.lift
   if(s.cart){s.x=s.cart.x;s.z=s.cart.z;s.a=s.cart.a;s.turn=s.turn===undefined?undefined:wrap(s.turn-s.a);s.u=0;s.len=s.turn===undefined?Math.abs(s.d):Math.abs(s.turn)*reach}
   if(s.trolley){s.u=0;s.len=Math.abs(s.to-s.from)}}
  const s=this.now;this.t+=dt;let ds=0,turning=false,done=false,push=0
  const near=(fx,fz)=>{if(!eye)return false;const dx=eye.x-m.x,dz=eye.z-m.z,f=dx*fx+dz*fz;return f>-.3&&f<(m.push>.5?2.5:1.15)&&Math.abs(dx*fz-dz*fx)<.85}
  if(s.go){
   const [tx,tz]=s.go,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz),far=d>.012,face=far&&!s.slow&&d>.45?Math.atan2(-dx,-dz):s.face,off=wrap(face-m.a)
   const want=!far||near(dx/d,dz/d)||!s.slow&&Math.abs(off)>1.0?0:Math.min(s.slow?.7:1.2,Math.sqrt(2.6*d));m.v+=Math.max(-3.4*dt,Math.min(2.4*dt,want-m.v));ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=dx/d*ds;m.z+=dz/d*ds}
   const r=Math.sign(off)*Math.min(3,Math.sqrt(9*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;turning=Math.abs(off)>.05;done=!far&&Math.abs(wrap(s.face-m.a))<=.05
   if(s.up!==undefined){if(s.up||d<.14)m.rise+=Math.max(-2.6*dt,Math.min(2.4*dt,s.up-m.rise));done=done&&Math.abs(s.up-m.rise)<1e-6}
  }else if(s.cart||s.trolley){
   push=1;const c=s.cart||s.trolley,f=[-Math.sin(c.a),-Math.cos(c.a)],back=s.back||s.d<0
   const rest=s.len-s.u,want=near(back?-f[0]:f[0],back?-f[1]:f[1])?0:Math.min(back?.6:s.cart?.75:1.05,Math.sqrt(1.5*rest)+.02);m.v+=Math.max(-2.2*dt,Math.min(1.0*dt,want-m.v));ds=Math.min(rest,m.v*dt);s.u+=ds
   if(s.trolley){const q=roads[s.road].at(s.from+Math.sign(s.to-s.from)*s.u);c.x=q.x;c.z=q.z;c.a=wrap(q.a+(s.dir<0?PI:0))}
   else if(s.turn!==undefined)c.a=wrap(s.a+s.turn*(s.len?s.u/s.len:1))
   else{c.x=s.x+f[0]*Math.sign(s.d)*s.u;c.z=s.z+f[1]*Math.sign(s.d)*s.u}
   if(back)ds=-ds
   m.x=c.x+Math.sin(c.a)*reach;m.z=c.z+Math.cos(c.a)*reach;m.a=c.a;done=s.len-s.u<1e-6
  }else{
   m.v=0
   if(s.ext!==undefined)m.ext=s.from0+(s.ext-s.from0)*ease(clamp(this.t/s.dur))
   if(s.door!==undefined)this.door=s.door?ease(clamp(this.t/s.dur)):1-ease(clamp(this.t/s.dur))
   if(s.lift!==undefined)this.cart.lift=s.from0+(s.lift-s.from0)*ease(clamp(this.t/s.dur))
   this.tie=s.tie?clamp(this.t/s.dur):0
   push=s.grab===1||s.grab===undefined&&m.push>.5&&!s.eject?1:0
   if(s.eject)this.out=ease(clamp(this.t/s.dur));else this.out=0
   done=s.free?this.phase==='frei':s.ready?this.phase==='offen':s.full?s.full.sheets.length>=load:this.t>=s.dur
  }
  this.idle=!!(s.ready||s.full||s.free);m.push+=Math.max(-2.8*dt,Math.min(2.8*dt,push-m.push))
  const stride=Math.max(Math.min(1,Math.abs(ds)/dt/1.05),turning?.3:0);m.stride+=Math.max(-4*dt,Math.min(4*dt,stride-m.stride));m.step+=ds*(s.slow&&s.up===0?-1:1)*gait/Math.max(.35,m.stride)+(turning?dt*4.2:0)
  this.pressing=!!s.button&&this.t>.15&&this.t<s.dur-.15;this.tying=!!s.tie||!!s.latch||s.door!==undefined&&this.t<1.3
  const busy=m.held||m.rise>.02||s.up===1||push||this.pressing||this.tying?1:0;m.busy+=Math.max(-2.8*dt,Math.min(2.8*dt,busy-m.busy))
  if(done){s.then?.();this.now=null}
 }
 // The dealer collects the bales while nobody is around. A full store is emptied even if somebody stays: soon when
 // they are some way off, otherwise after ten minutes.
 due(d){const m=this,wait=m.state==='Ballenlager voll';if(!wait)m.stuck=m.time;return d>75?m.bales.length>3&&m.time-(m.last??0)>60:m.time-(m.stuck??m.time)>(d>22?60:600)}
 collect(){this.last=this.time;if(this.bales.length>3&&!this.cart.bale){this.bales=[];this.stuck=undefined}}
 load(){const m=this.man,q=this.aim;if(!q)return [.42,1.02];if(!m.held&&!m.rise)return [.42,1.02];const y=q.y()+(m.held?.03*(1-ease(clamp(m.ext*4-3))):0);const far=q.far-(Math.abs(m.x-standX));return [.42+(far-.42)*m.ext,1.02+(y-1.02)*m.rise]}
}

export function buildBaler(api){
 const {box,tube,glow,group,sign,line,solid,shadow,range,round,cube,employee,texture,plane,paperMat,displayBack,steel:metal,panel:mesh,K,D,W,S,Y}=api
 const C=press.x+.06,M=new Baler(),green=0x2f6b4a,grey=0x59636b,card=[0xc9a274,0xb58c5f,0xd3b184,0xbd9566],kraft=(x,y,z,w,h,d,c,p,ry=0)=>box(x,y,z,w,h,d,c,p,0,cube,paperMat,0,ry)
 const {x:px,z:pz,front:pf,w:pw}=press,half=pw/2,cz=(chuteEnd-12.6)/2,cx=(slotsX[0]+slotsX[1])/2
 // ---- Chute from the repacking level: two lanes with a divider, on three trestles.
 range(260);const top=[-12.6,3.74],end=[chuteEnd,1.20],len=Math.hypot(top[0]-end[0],top[1]-end[1]),tilt=Math.atan2(top[1]-end[1],end[0]-top[0])
 {const g=group(cx,(top[1]+end[1])/2,(top[0]+end[0])/2);g.rotation.x=tilt;box(0,-.02,0,1.80,.03,len,0xc3c9cb,g,0,cube,metal);for(const e of [-1,0,1])box(e*.91,.11,0,.03,.27,len,e?green:0xc3c9cb,g,0,cube,e?undefined:metal);for(let i=0;i<7;i++)box(0,-.065,-len/2+.4+i*(len-.8)/6,1.84,.06,.05,grey,g)}
 for(const z of [-12.2,-10.3,-8.4]){const y=top[1]+(z-top[0])/(end[0]-top[0])*(end[1]-top[1])-.10;for(const e of sides){box(cx+e*.98,y/2,z,.07,y,.07,grey);box(cx+e*.98,.008,z,.18,.016,.18,D);solid(cx+e*.98,z,.16,.16)}box(cx,y-.03,z,2.02,.07,.06,grey);if(y>1.9)box(cx,.45,z,1.90,.05,.05,grey)}
 for(const e of sides){box(cx+e*1.06,2.35,-13.2+1.0,.05,.05,1.2,Y)}sign('KARTONAGEN AUS DEN FILIALEN',cx,3.35,-11.92,1.7,.20,undefined,0,'#ffd400','#14181b')
 // Diverter flap at the top of the lanes, moved by a small cylinder.
 const flap=group(cx,top[1]-.30,top[0]+.85);box(0,.02,.36,.02,.20,.74,Y,flap);tube(0,.0,0,.05,.26,.05,S,flap)
 // Places for the trolleys.
 slotsX.forEach((x,i)=>{for(const e of sides)line(x+e*.43,slotZ,.05,1.35,0x2f8a50);sign('SAMMELWAGEN '+(i+1),x,.006,slotZ+.84,.74,.10,undefined,0,'#2f8a50','#ffffff',-PI/2)})
 for(const e of sides)line(parkT.x+e*.45,parkT.z,.05,1.4,0x2f8a50);line(parkT.x,parkT.z-.72,.95,.05,0x2f8a50)
 // ---- Baler: frame, hopper with sliding gate, bale door, press cylinder above.
 range(260);const zinc=0xb4bbbd,L=press.x-.60
 box(L+.02,1.34,pz,.05,2.60,pw,green);for(const e of sides)box(px,1.34,pz+e*(half-.17),1.12,2.60,.34,green);box(px,.09,pz,1.16,.14,pw,D);box(px,2.68,pz,1.20,.20,pw,green,undefined,0,round)
 for(const e of sides){box(pf-.06,1.34,pz+e*(half-.14),.12,2.66,.28,green,undefined,0,round);for(let i=0;i<4;i++)box(pf+.0015,.55+i*.5,pz+e*(half-.14),.003,.10,.20,i%2?K:Y)}
 box(pf-.05,2.44,pz,.10,.40,pw-.5,green);box(pf-.05,1.03,pz,.08,.05,1.28,grey)
 tube(C,3.34,pz,.27,1.12,.27,zinc);tube(C,3.90,pz,.31,.07,.31,D);tube(C,2.80,pz,.36,.06,.36,D);box(px+.02,2.92,pz+.62,.55,.34,.46,0x3b454c,undefined,0,round);tube(px+.02,3.13,pz+.62,.22,.16,.22,0x2f5f8c);tube(px+.02,3.05,pz+.32,.035,.035,.30,K,undefined,0,PI/2)
 sign('BALLENPRESSE',pf+.0025,2.52,pz,1.15,.17,undefined,PI/2,'#2f6b4a','#ffffff');sign('KARTON UND PAPIER  ·  KEINE FOLIE',pf+.0025,2.34,pz,1.15,.07,undefined,PI/2,'#ffd400','#14181b')
 solid(px,pz,1.24,pw);shadow(px,pz,2.1,pw+.9)
 box(pf-.05,2.02,pz,.10,.44,1.30,green);sign('⚠  QUETSCHGEFAHR',pf+.0025,2.06,pz,.80,.13,undefined,PI/2,'#ffd400','#14181b');for(const e of sides)box(px,1.30,pz+e*.60,1.0,2.1,.008,0x3b4348);box(C-.392,1.30,pz,.008,2.24,1.2,0x3b4348)
 const gate=group(pf-.128,0,pz);box(0,1.42,0,.030,.80,1.28,zinc,gate);for(const y of [1.12,1.72])box(.017,y,0,.012,.05,1.20,grey,gate);sign('⚠  QUETSCHGEFAHR',.0175,1.42,0,.72,.12,gate,PI/2,'#ffd400','#14181b')
 const door=group(pf-.01,0,pz-.64);box(.012,.60,.64,.040,.80,1.26,green,door);box(-.075,.58,.64,.13,.70,1.16,0x3b4348,door);for(let i=0;i<4;i++)box(.036,.60,.22+i*.28,.022,.74,.09,0x3f8460,door);tube(.075,.62,1.18,.24,.03,.24,D,door,PI/2);for(let i=0;i<2;i++)box(.095,.62,1.18,.03,i?.40:.035,i?.035:.40,Y,door);for(const y of [.32,.88])tube(0,y,0,.06,.16,.06,D,door)
 const ram=group(C,0,pz);box(0,.05,0,.75,.10,1.16,grey,ram);const rod=group(C,0,pz);tube(0,.5,0,.12,1,.12,0xc9d0d3,rod);const rod2=group(C,0,pz);tube(0,.5,0,.19,1,.19,0xb9c1c5,rod2)
 // What lies inside: pressed layers below, loose cartons on top.
 range(60);const pile=group(C,.16,pz);for(let i=0;i<18;i++)kraft(.004*Math.sin(i*3),(i+.5)/18,.006*Math.sin(i*5),.75,.9/18,1.14,card[i%4],pile);const loose=group(C,0,pz);for(let i=0;i<9;i++)kraft((hash(i)-.5)*.06,.03+i*.028,(hash(i+4)-.5)*.16,.60,.022,.88,card[i%4],loose,(hash(i+8)-.5)*.12)
 const band=(g,x)=>{for(const e of sides)box(x,.40,e*.390,.014,.80,.004,W,g);box(x,.804,0,.014,.004,.784,W,g)},bands=[0,1,2,3].map(i=>{const g=group(C,.16,pz);g.rotation.y=PI/2;band(g,-.42+i*.28);return g})
 // Panel on its own post: screen, start, emergency stop.
 const bz=pz+half+.33,pic=texture(384,240,()=>{});range(140);box(pf+.02,.72,bz,.06,1.44,.06,S);box(pf+.02,.01,bz,.22,.02,.22,D);box(pf+.03,1.38,bz,.10,.46,.36,0xdadedd,undefined,0,round);plane(pic,pf+.0825,1.48,bz,.28,.175,undefined,PI/2);tube(pf+.09,1.27,bz-.08,.045,.02,.045,0x2fae62,undefined,PI/2);tube(pf+.095,1.27,bz+.08,.055,.03,.055,0xc01818,undefined,PI/2);box(pf+.0825,1.27,bz+.08,.004,.09,.09,Y);solid(pf+.02,bz,.24,.36);shadow(pf+.02,bz,.6,.7)
 sign('BETRIEBSANWEISUNG',pf+.056,1.02,bz,.30,.06,undefined,PI/2,'#1f5fa8','#ffffff');box(pf+.052,.90,bz,.006,.30,.30,W);for(let i=0;i<6;i++)box(pf+.056,.96-i*.035,bz-.03*(i%3===2),.002,.010,i%3===2?.18:.24,0x7f878c);
 tube(-79.80,.95,18.35,.15,.46,.15,0xc01818);tube(-79.80,1.21,18.35,.06,.07,.06,K);box(-79.74,1.26,18.35,.16,.03,.035,K);box(-79.90,.95,18.35,.06,.30,.10,S);sign('FEUERLÖSCHER',-79.80,1.75,18.35,.42,.14,undefined,PI/2,'#c01818','#ffffff')
 const beacon=group(pf-.10,2.86,pz-half+.16);tube(pf-.10,2.83,pz-half+.16,.09,.05,.09,K);glow(0,.04,0,.085,.07,.085,0xffa020,beacon);tube(pf-.10,2.90,pz-half+.16,.088,.075,.088,0x8a4b10)
 // Strapping band on reels beside the machine.
 {const z=pz-half-.22;box(px+.10,.62,z,.05,1.2,.05,S);box(px+.10,.012,z,.36,.024,.30,D);for(let i=0;i<4;i++){tube(px+.10,.34+i*.24,z-.10,.20,.09,.20,W,undefined,0,PI/2);tube(px+.10,.34+i*.24,z-.10,.07,.094,.07,D,undefined,0,PI/2);tube(px+.10,.34+i*.24,z-.08,.025,.17,.025,S,undefined,0,PI/2)}solid(px+.10,z-.06,.34,.34)}
 // ---- Store for the bales and signs on the wall.
 bales.forEach(([x,z],i)=>{for(const e of sides){line(x+.05,z+e*.70,1.05,.05,Y);kraft(x,.05,z+e*.52,.80,.10,.08,0x9a7a52)}sign('B'+(i+1),pf+.10,.006,z,.26,.16,undefined,PI/2,'#8b9094','#ffd400',-PI/2)})
 for(const z of [23.8,26.2])box(-79.84,2.05,z,.32,.04,.04,S);sign('BALLENLAGER KARTON  ·  ABHOLUNG AB 4 BALLEN',-79.67,2.05,25,3.6,.22,undefined,PI/2,'#2f6b4a','#ffffff')
 // Containers for the other materials, with an open lid for film.
 for(const [z,c,t] of [[14.6,0x2f5f8c,'FOLIE'],[15.95,0x59636b,'RESTMÜLL']]){range(140);const g=group(-79.15,0,z);for(const e of sides){box(e*.40,.66,0,.05,.90,1.16,c,g);box(0,.66,e*.57,.80,.90,.05,c,g);for(const f of sides)tube(e*.32,.08,f*.46,.15,.05,.15,K,g,0,PI/2);box(e*.42,1.12,0,.06,.05,1.22,c,g)}box(0,.22,0,.80,.05,1.12,c,g);if(c===0x59636b)box(0,1.17,0,.92,.06,1.24,c,g,0,round);else for(let i=0;i<7;i++)box((hash(i+2)-.5)*.4,.98+.10*hash(i),(hash(i+6)-.5)*.7,.30,.16,.36,0xd6dfe3,g,.5*hash(i+3),round,undefined,.6*hash(i),i);sign(t,.4265,.80,0,.62,.13,g,PI/2,c===0x59636b?'#59636b':'#2f5f8c','#ffffff');solid(-79.15,z,.95,1.25);shadow(-79.15,z,1.5,1.8)}
 // ---- Trolleys, bale wagon, sheets and bales.
 const trolleys=M.trolleys.map(()=>{const g=group(0,0,0);range(130);box(0,deck-.025,0,.70,.05,1.20,0x9a7a52,g,0,cube,paperMat);for(const e of sides){box(e*.34,deck-.03,0,.03,.07,1.22,grey,g);box(0,deck-.03,e*.60,.70,.07,.03,grey,g);for(const f of sides){box(f*.31,.62,e*.60,.03,.80,.03,Y,g);tube(f*.27,.075,e*.46,.15,.045,.15,K,g,PI/2);box(f*.27,.17,e*.46,.06,.05,.09,S,g)}tube(0,1.02,e*.60,.032,.65,.032,Y,g,PI/2);box(0,.60,e*.60,.60,.025,.02,Y,g)}
  range(60);const layers=Array.from({length:load},(_,i)=>{const l=group(0,deck+(i+.5)*sheet.t,0,g);kraft((hash(i+3)-.5)*.03,0,(hash(i+9)-.5)*.10,sheet.w,sheet.t-.007,sheet.d,card[i%4],l,(hash(i+30)-.5)*.06);return l});shadow(0,0,1.1,1.6,g);return {g,layers}})
 range(60);const flying=Array.from({length:3},(_,i)=>{const g=group(0,0,0);kraft(0,0,0,sheet.w,.026,sheet.d,card[i%4],g);return g}),bundle=group(0,0,0);for(let i=0;i<grip;i++)kraft(.008*Math.sin(i*4),(i+.5)*sheet.t,.012*Math.sin(i*7),sheet.w,sheet.t-.007,sheet.d,card[i%4],bundle)
 const makeBale=()=>{const g=group(0,0,0);range(150);for(let i=0;i<18;i++)kraft(.012*Math.sin(i*3.1),(i+.5)*.0444,.010*Math.sin(i*5.7),1.14+.02*Math.sin(i*9),.045,.74+.02*Math.sin(i*6.1),card[(i*3+(i>>2))%4],g);for(let i=0;i<4;i++)band(g,-.42+i*.28);shadow(0,0,1.7,1.3,g);return g},stock=bales.map(makeBale),moving=makeBale()
 const wag=group(0,0,0),fork=group(0,0,0,wag);range(130);for(const e of sides){box(e*.25,.065,-.05,.12,.045,.86,Y,fork);tube(e*.42,.10,.36,.20,.05,.20,K,wag,PI/2);tube(e*.25,.045,-.40,.08,.10,.08,K,wag,PI/2);box(e*.25,.60,.44,.05,1.05,.05,Y,wag)}box(0,.12,.40,.86,.07,.07,Y,wag);box(0,.20,.415,.62,.10,.03,Y,fork);tube(0,.38,.50,.07,.46,.07,0xb9c1c5,wag);box(0,.20,.53,.13,.14,.12,0x3b454c,wag,0,round);box(.05,.24,.68,.05,.025,.24,K,wag);for(const y of [.45,.85])box(0,y,.44,.50,.04,.04,Y,wag);tube(0,1.02,.56,.032,.62,.032,K,wag,PI/2);for(const e of sides)box(e*.25,1.05,.50,.035,.035,.14,Y,wag);shadow(0,0,1,1.3,wag)
 const man=group(0,0,0),pose=mobilePose(employee(man,2,undefined,true),false);shadow(0,0,.9,.8,man)
 let shown=''
 const view=(t,eye)=>{
  const d=Math.min(Math.hypot(eye.x-px,eye.z-pz),Math.hypot(eye.x-cx,eye.z-slotZ)),m=M.man;if(M.due(d))M.collect()
  gate.position.y=.80*M.gate;door.rotation.y=-2.85*M.door;const lv=M.level,y=2.30-2.1*M.ram;ram.position.y=y;rod.position.y=y+.1;{const l=Math.max(.02,2.78-y-.1);rod.scale.y=l;rod2.position.y=y+.1+l*.52;rod2.scale.y=l*.48}
  pile.visible=M.mass>0;bands.forEach((g,i)=>g.visible=(M.tie||0)*4.4>i+1);pile.scale.y=lv;const over=Math.min(.03+M.loose*.011,Math.max(.012,y-.17-lv));loose.visible=M.loose>0;loose.position.y=.16+lv;loose.scale.y=over/.28
  flap.rotation.y=M.outlet?.55:-.55;beacon.visible=['zu','presst','hält','hebt'].includes(M.phase)&&t%.9<.45
  const seen=d<70;M.trolleys.forEach((q,i)=>{const {g,layers}=trolleys[i];g.position.set(q.x,0,q.z);g.rotation.y=q.a;layers.forEach((l,k)=>l.visible=seen&&k<q.sheets.length)})
  flying.forEach((g,i)=>{const s=M.sliding[i];g.visible=seen&&!!s;if(!s)return;const u=s.t,x=slotsX[s.lane],land=deck+s.to.sheets.length*sheet.t+.02
   if(u<.80){const f=(u/.8)**1.6,l=.45+f*(len-.75),k=l/len;g.position.set(x,top[1]+(end[1]-top[1])*k+.022,top[0]+(end[0]-top[0])*k);g.rotation.x=tilt}
   else{const f=(u-.8)/.2,z0=top[0]+(end[0]-top[0])*(1-.30/len),y0=top[1]+(end[1]-top[1])*(1-.30/len)+.022;g.position.set(x,y0+(land-y0)*f*f+.10*f*(1-f),z0+(slotZ-z0)*(1-(1-f)**2));g.rotation.x=tilt*(1-f)}})
  wag.position.set(M.cart.x,0,M.cart.z);wag.rotation.y=M.cart.a;fork.position.y=M.cart.lift
  stock.forEach((g,i)=>{const b=M.bales.find(b=>b.at===i);g.visible=!!b;if(b){g.position.set(bales[i][0],.10,bales[i][1]);g.rotation.y=PI/2}})
  const c=M.cart.bale||M.tied;moving.visible=!!c;if(c){const u=M.cart.bale?1:M.out;moving.position.set((1-u)*C+u*M.cart.x,M.cart.bale?Math.max(.10,.0875+M.cart.lift):.16,(1-u)*pz+u*M.cart.z);moving.rotation.y=M.cart.bale?M.cart.a:PI/2;if(M.tied)pile.visible=false}
  bundle.visible=seen&&!!m.held;man.visible=d<85;if(d<48){man.position.set(m.x,0,m.z);man.rotation.y=m.a;const [far,y]=M.load();if(m.held){bundle.position.set(m.x-Math.sin(m.a)*far,y,m.z-Math.cos(m.a)*far);bundle.rotation.y=m.a+PI/2}
   pose.life=t+3;pose.only=M.pressing?1:0;pose.loose=1-m.busy;pose.glance=1-.8*m.busy
   if(m.push>.3){pose.bend=0;pose(0,-.40,1.02,.24,m.step,m.stride,0)}
   else if(M.pressing){pose.bend=0;pose(.08,-.44,1.27,0,m.step,m.stride,0)}
   else if(M.tying){pose.bend=.35*m.busy;pose(.12*Math.sin(t*.9),-.47,.82+.20*Math.sin(t*1.35),.16,m.step,m.stride,0)}
   else{pose.bend=clamp((.92-y-.11)*1.5)*m.busy;pose(0,-(far-.02),y+.05,.43,m.step,m.stride,0)}}
  const id=d<12?[M.mass,M.loose,M.phase,M.made].join():shown;if(id!==shown){shown=id;const u=pic.image.getContext('2d');u.fillStyle='#10202b';u.fillRect(0,0,384,240);u.fillStyle='#ffd400';u.fillRect(0,0,384,40);const text=(s,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(s,x,y)};text('BALLENPRESSE',14,29,'bold 24px Arial','#14181b');text({offen:'Bereit zum Befüllen',zu:'Klappe schliesst',presst:'Presst',hält:'Hält Druck',hebt:'Stempel fährt hoch',frei:'Ballen ausstossen',auf:'Klappe öffnet',binden:'Ballen fertig'}[M.phase],14,78,'bold 24px Arial','#8fe0b0');const kg=Math.round(Math.min(baleSheets,M.mass+M.loose)*2);text(kg+' kg',14,140,'bold 46px Arial','#fff');text('Ballen '+(M.made+1),230,136,'24px Arial','#b9c8d2');u.fillStyle='#24394b';u.fillRect(14,170,356,34);u.fillStyle='#46d28a';u.fillRect(14,170,356*Math.min(1,(M.mass+M.loose)/baleSheets),34);pic.needsUpdate=true}
 }
 view(0,{x:px+4,z:pz})
 const hit=(q,x,z,w,l)=>{const c=Math.cos(q.a),s=Math.sin(q.a),dx=x-q.x,dz=z-q.z;return Math.abs(dx*c-dz*s)<w&&Math.abs(dx*s+dz*c)<l}
 return {baler:M,step:(dt,eye)=>M.step(dt,eye),view,at:[px,pz],panel:[pf+.05,bz],blocked:(x,z)=>Math.hypot(x-M.man.x,z-M.man.z)<.45||M.trolleys.some(q=>hit(q,x,z,.58,.86))||hit(M.cart,x,z,.65,.72)||M.bales.some(b=>Math.abs(x-bales[b.at][0])<.62&&Math.abs(z-bales[b.at][1])<.82)}
}
