// Deep-freeze store: a cold room to walk into. One person in thermal clothing takes a trolley
// through the fast door, stores eight cartons, picks eight others under a thermal hood and warms up outside.
import {mobilePose,gait} from './crew.js'
import {route} from './baler.js'
import {finishOf} from './lighting.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),wrap=a=>a-2*PI*Math.round(a/(2*PI))
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
export const room={x0:-55,x1:-47,z0:18.6,z1:30.6,h:3.5},gate={x:-55,z:21.7,w:2.2,h:2.5},box_={w:.34,h:.28,d:.40},deck=.50
export const lane=-49.40,racks=[{x:-47.75,front:-48.05,z0:23,n:8,side:1},{x:-51.10,front:-50.75,z0:23.4,n:7,side:-1}],levels=[.45,1.02,1.60],bay=.85
export const slots=racks.flatMap((r,k)=>Array.from({length:r.n*3},(_,i)=>({k,x:r.x,z:r.z0+(i%r.n)*bay,y:levels[Math.floor(i/r.n)]})))
export const road=route([[-56,19.3],[-56,gate.z],[lane,gate.z],[lane,28.3]],1),back=.86,perTrip=8
const stops=[23.3,25,26.7,28.3].map(z=>road.length-(28.3-z)),doorS=(()=>{let s=0;while(road.at(s).x<gate.x)s+=.01;return s})()
const cageX=k=>lane+(k?-.60:.60),shelfX=k=>k?-50.13:-48.70,nearX=k=>k?-50.47:-48.33,hold=1.12

// Bollards in front of the door, clear of the trolley.
export const posts=[-1,1].map(e=>[room.x0-.45,gate.z+e*(gate.w/2+.35)])
export class Freezer{
 constructor(){
  this.time=0;this.cartons=Array.from({length:44},(_,i)=>({i,slot:null,cage:null}))
  const order=slots.map((_,i)=>i).sort((a,b)=>hash(a+3)-hash(b+3));this.cartons.forEach((c,i)=>{if(i<perTrip)c.cage=i;else c.slot=order[i-perTrip]})
  this.cage={s:0,x:0,z:0,a:0};this.put(0,1)
  this.man={x:-56,z:19.3-back,a:PI,v:0,step:0,stride:0,ext:0,rise:0,push:0,busy:0,held:null,aim:{far:.5,y:1}}
  this.door=0;this.hood=1;this.temp=-24;this.trips=0;this.stored=0;this.picked=0;this.steps=[];this.job=null;this.t=0;this.state='';this.opened=0
 }
 put(s,dir){const q=road.at(s);Object.assign(this.cage,{s,x:q.x,z:q.z,a:wrap(q.a+(dir<0?PI:0))})}
 spot(i){const c=Math.cos(this.cage.a);return {x:this.cage.x+c*((i%2)-.5)*.35,z:this.cage.z+c*((i>>1)%2-.5)*.41,y:deck+Math.floor(i/4)*(box_.h+.005)}}
 taken(i){return this.cartons.some(c=>c.slot===i)}
 plan(){
  const S=[],m=this.man,go=(x,z,face)=>S.push({go:[x,z],face}),grab=on=>S.push({grab:on,dur:.4}),end=d=>back*d
  // All steps of a round are worked out one stop after the other, because the free places change.
  const n=this.leg=(this.leg??-1)+1,k=n%10
  if(k===0){this.state='Wärmt sich auf';go(-56,19.3-back,-PI/2);S.push({scan:true,dur:4},{dur:9});go(-56,19.3-back,PI);return S}
  if(k<=4||k>=6){const inward=k<=4,j=inward?k-1:9-k,dir=inward?1:-1,behind=inward?-back:back,s=stops[j]
   this.state=inward?'Lagert ein':'Kommissioniert'
   grab(1);S.push({cage:s,dir});grab(0);if(k===1)S.push({hood:0,dur:2.6});S.push({stop:j,inward,behind});return S}
  // Walk round to the other end of the trolley.
  go(cageX(0),28.3-back,PI);go(cageX(0),28.3+back,PI);go(lane,28.3+back,0);return S
 }
 // Two cartons at one stop of the trolley.
 handle({stop,inward,behind}){
  const S=[],want=stop%2,c=this.cage,z=c.z,go=(x,z,face)=>S.push({go:[x,z],face}),face=k=>k?-PI/2:PI/2,free=new Set(slots.map((_,i)=>i).filter(i=>!this.taken(i)))
  const near=list=>list.sort((a,b)=>Math.abs(slots[a].z-z)-Math.abs(slots[b].z-z)||a-b)
  // At the trolley: out above the load, then down. At the rack: to the height of the shelf, one step in, then level.
  const cart=(far,y,then)=>S.push({aim:{far,y},ext:1,dur:.5},{rise:1,dur:.5,then},{rise:0,dur:.5},{ext:0,dur:.4})
  const shelf=(k,s,then)=>{const f=k?PI/2:-PI/2;go(shelfX(k),s.z,f);S.push({aim:{far:Math.abs(s.x-nearX(k)),y:s.y},rise:1,dur:.6});go(nearX(k),s.z,f);S.push({ext:1,dur:.4,then},{ext:0,dur:.4});go(shelfX(k),s.z,f);S.push({rise:0,dur:.4})}
  const pool=near(inward?[...free]:this.cartons.filter(q=>q.slot!==null&&!(q.fresh===this.trips)).map(q=>q.slot)),same=pool.filter(i=>slots[i].k===want),k=same.length>=2?want:1-want,list=(same.length>=2?same:pool.filter(i=>slots[i].k===k)).slice(0,2)
  const load=this.cartons.filter(q=>q.cage!==null).sort((a,b)=>b.cage-a.cage),gaps=Array.from({length:perTrip},(_,i)=>i).filter(i=>!load.some(q=>q.cage===i))
  go(cageX(k),z+behind,face(k))
  list.forEach((i,j)=>{const s=slots[i]
   if(inward){const q=load[j],p=this.spot(q.cage);go(cageX(k),p.z,k?-PI/2:PI/2);cart(Math.abs(p.x-cageX(k)),p.y,()=>{q.cage=null;this.man.held=q});shelf(k,s,()=>{q.slot=i;q.fresh=this.trips;this.man.held=null;this.stored++})}
   else{const q=this.cartons.find(q=>q.slot===i),to=gaps[j],p=this.spot(to);shelf(k,s,()=>{q.slot=null;this.man.held=q});go(cageX(k),p.z,k?-PI/2:PI/2);cart(Math.abs(p.x-cageX(k)),p.y,()=>{q.cage=to;this.man.held=null;this.picked++})}
  })
  go(cageX(k),z+behind,behind<0?PI:0);go(lane,z+behind,behind<0?PI:0)
  // The last stop on the way out leads through the door and round the trolley.
  if(!inward&&stop===0){S.push({hood:1,dur:2.6},{grab:1,dur:.4},{cage:0,dir:-1},{grab:0,dur:.4});S.push({go:[-56.68,19.3+back],face:0},{go:[-56.68,19.3-back],face:0,then:()=>{this.trips++}})}
  return S
 }
 step(dt,eye){
  if(!(dt>0))return;this.time+=dt;const m=this.man,c=this.cage
  const by=q=>q&&Math.hypot(q.x-gate.x,q.z-gate.z)<2.3,want=by(eye)||by(m)||Math.abs(c.s-doorS)<3?1:0,was=this.door
  this.door+=Math.max(-dt/1.6,Math.min(dt/1.0,want-this.door));if(was<.01&&this.door>=.01)this.opened++
  this.temp+=dt*(this.door*.055-(this.temp+24)*.02)
  if(!this.job){if(!this.steps.length)this.steps=this.plan();let s=this.steps.shift();while(s?.stop!==undefined){this.steps=[...this.handle(s),...this.steps];s=this.steps.shift()}this.job=s;this.t=0;if(!s)return;if(s.aim)m.aim=s.aim;s.from0=m.ext;s.up0=m.rise;s.hood0=this.hood}
  const s=this.job;this.t+=dt;let ds=0,turning=false,done=false,push=0
  const near=(fx,fz)=>{if(!eye)return false;const dx=eye.x-m.x,dz=eye.z-m.z,f=dx*fx+dz*fz;return f>-.3&&f<(m.push>.5?2.4:1.1)&&Math.abs(dx*fz-dz*fx)<.8}
  if(s.go){
   const [tx,tz]=s.go,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz),far=d>.004,face=far&&d>.45?Math.atan2(-dx,-dz):s.face,off=wrap(face-m.a)
   const v=!far||near(dx/d,dz/d)||Math.abs(off)>1.1?0:Math.min(1.15,Math.sqrt(2.6*d));m.v+=Math.max(-3.4*dt,Math.min(2.4*dt,v-m.v));ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=dx/d*ds;m.z+=dz/d*ds}
   const r=Math.sign(off)*Math.min(3.2,Math.sqrt(9*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;turning=Math.abs(off)>.05;done=!far&&Math.abs(wrap(s.face-m.a))<=.008
  }else if(s.cage!==undefined){
   push=1;const f=[-Math.sin(c.a),-Math.cos(c.a)],rest=Math.abs(s.cage-c.s),shut=this.door<.97&&Math.abs(c.s-doorS)<1.9&&Math.abs(c.s+s.dir*.3-doorS)<Math.abs(c.s-doorS),v=near(...f)||shut?0:Math.min(1.0,Math.sqrt(1.5*rest)+.02)
   m.v+=Math.max(-2.2*dt,Math.min(1.0*dt,v-m.v));ds=Math.min(rest,m.v*dt);this.put(c.s+s.dir*ds,s.dir);m.x=c.x+Math.sin(c.a)*back;m.z=c.z+Math.cos(c.a)*back;m.a=c.a;done=rest-ds<1e-6;if(done)m.v=0
  }else{
   m.v=0;const u=ease(clamp(this.t/s.dur));if(s.ext!==undefined)m.ext=s.from0+(s.ext-s.from0)*u;if(s.rise!==undefined)m.rise=s.up0+(s.rise-s.up0)*u;if(s.hood!==undefined)this.hood=s.hood0+(s.hood-s.hood0)*u;push=s.grab===1?1:0;done=this.t>=s.dur
  }
  this.scanning=!!s.scan;this.covering=s.hood!==undefined;m.push+=Math.max(-2.8*dt,Math.min(2.8*dt,push-m.push));const stride=Math.max(Math.min(1,Math.abs(ds)/dt/1.05),turning?.3:0);m.stride+=Math.max(-4*dt,Math.min(4*dt,stride-m.stride));m.step+=ds*gait/Math.max(.35,m.stride)+(turning?dt*4.2:0)
  const busy=m.held||m.ext>.02||m.rise>.02||push||s.scan||s.ext===1||s.rise===1||s.hood!==undefined?1:0;m.busy+=Math.max(-2.8*dt,Math.min(2.8*dt,busy-m.busy));if(done){s.then?.();this.job=null}
 }
 load(){const m=this.man,q=m.aim,lift=m.held?.04*(1-ease(clamp(Math.min(m.ext,m.rise)*4-3))):0;return [.42+(q.far-.42)*m.ext,hold+(q.y+lift-hold)*m.rise]}
}

export function buildFreezer(api){
 const {T,box,tube,glow,group,sign,line,solid,shadow,range,round,cube,employee,texture,plane,paperMat,steel:metal,K,D,W,S,Y}=api
 const skin=new T.MeshStandardMaterial({roughness:.46,metalness:.05});finishOf.set(skin,{slope:.012,rough:.08,dust:.04});api.daylight(skin)
 const M=new Freezer(),{x0,x1,z0,z1,h}=room,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,l=z1-z0,white=0xe6ebee,frost=0xdfeaf2,joint=0xaab4ba,zinc=0xb4bfc6,th=.16
 // ---- Insulated walls of panels, ceiling, plinth. The door stands in the west wall.
 range(300);const a=gate.z-gate.w/2,b=gate.z+gate.w/2,wall=(x,z,dx,dz,y=h/2,hh=h)=>box(x,y,z,dx,hh,dz,white,undefined,0,cube,skin)
 wall(cx,z0,w+th,th);wall(cx,z1,w+th,th);wall(x1,cz,th,l-th);wall(x0,(z0+a)/2,th,a-z0-.0);wall(x0,(b+z1)/2,th,z1-b);wall(x0,gate.z,th,gate.w,(gate.h+h)/2,h-gate.h);box(cx,h+.09,cz,w+th+.10,.18,l+th+.10,0xd3dadd)
 for(let x=x0+1.15;x<x1;x+=1.15)for(const [z,e] of [[z0,-1],[z1,1]])for(const f of sides)box(x,h/2,z+f*(th/2+.002),.010,h,.004,joint)
 for(let z=z0+1.15;z<z1;z+=1.15)for(const x of [x0,x1])for(const f of sides){if(x===x0&&z>a-.1&&z<b+.1)continue;box(x+f*(th/2+.002),h/2,z,.004,h,.010,joint)}
 for(const z of [z0-th/2-.02,z1+th/2+.02])box(cx,.09,z,w+th+.08,.18,.04,D);box(x1+th/2+.02,.09,cz,.04,.18,l+th,D);for(const [p,q] of [[z0,a-.12],[b+.12,z1]])box(x0-th/2-.02,.09,(p+q)/2,.04,.18,q-p,D)
 box(cx,.004,cz,w-th,.008,l-th,0xcfd8dd);box(cx,h-.004,cz,w-th,.008,l-th,0xf4f8fa,undefined,0,cube,skin)
 solid(cx,z0,w+th,th+.04);solid(cx,z1,w+th,th+.04);solid(x1,cz,th+.04,l);solid(x0,(z0+a)/2,th+.04,a-z0);solid(x0,(b+z1)/2,th+.04,z1-b);shadow(cx,z0,w+.6,.9);shadow(cx,z1,w+.6,.9);shadow(x1,cz,.9,l+.6);shadow(x0,(z0+a)/2,.9,a-z0+.3);shadow(x0,(b+z1)/2,.9,z1-b+.3)
 // Fast door with heated frame, traffic light and bollards.
 for(const z of [a-.06,b+.06])for(const f of sides)box(x0+f*(th/2+.05),gate.h/2,z,.12,gate.h,.14,D,undefined,0,round);for(const f of sides)box(x0+f*(th/2+.09),gate.h+.16,gate.z,.24,.32,gate.w+.36,0xb9c0c2,undefined,0,round)
 range(140);const curtain=group(x0-.04,0,gate.z);box(0,gate.h/2,0,.014,gate.h,gate.w-.04,0x2f6fa8,curtain);box(0,1.55,0,.018,.44,gate.w-.4,0xa8c4d4,curtain);for(let i=1;i<6;i++)box(0,i*.42,0,.020,.012,gate.w-.04,0x27608f,curtain);const foot=group(x0-.04,0,gate.z);box(0,.05,0,.06,.10,gate.w-.04,0xc22a20,foot)
 const signals=[0xff3a24,0x57ffa0].map((c,i)=>{const y=1.98-i*.13;box(x0-th/2-.05,y,b+.34,.07,.12,.12,K);const g=group(x0-th/2-.09,y,b+.34);glow(0,0,0,.006,.075,.075,c,g);return g})
 for(const [x,z] of posts){tube(x,.45,z,.14,.90,.14,Y);tube(x,.62,z,.143,.12,.143,K);tube(x,.30,z,.143,.12,.143,K);box(x,.008,z,.26,.016,.26,D);solid(x,z,.18,.18)}
 // Signs, thermometer, warm clothing.
 const fx=x0-th/2;box(x0-.10,4.02,gate.z,.06,.62,4.9,0x1f5fa8);for(const e of sides){box(x0-.04,3.93,gate.z+e*1.7,.05,.56,.05,S);box(x0-.02,3.70,gate.z+e*1.7,.16,.03,.12,S)};sign('TIEFKÜHLLAGER   −24 °C',x0-.134,4.02,gate.z,4.7,.46,undefined,-PI/2,'#1f5fa8','#ffffff')
 {const board=texture(768,400,(u,w,h)=>{u.fillStyle='#fff';u.fillRect(0,0,w,h);u.strokeStyle='#1f5fa8';u.lineWidth=10;u.strokeRect(5,5,w-10,h-10);u.lineCap='round';u.lineJoin='round'
   const disc=x=>{u.fillStyle='#1257a6';u.beginPath();u.arc(x,130,92,0,2*PI);u.fill();u.fillStyle=u.strokeStyle='#fff'}
   disc(130);u.beginPath();u.moveTo(105,78);u.lineTo(155,78);u.lineTo(192,112);u.lineTo(176,134);u.lineTo(160,122);u.lineTo(160,196);u.lineTo(100,196);u.lineTo(100,122);u.lineTo(84,134);u.lineTo(68,112);u.fill();u.beginPath();u.arc(130,66,15,0,2*PI);u.fill()
   disc(384);for(const e of sides){u.lineWidth=17;const x=384+e*38;u.fillRect(x-22,124,44,60);for(let i=0;i<3;i++){u.beginPath();u.moveTo(x-14+i*14,128);u.lineTo(x-14+i*14,86+(i===1?-8:0));u.stroke()}u.beginPath();u.moveTo(x-e*24,150);u.lineTo(x-e*34,122);u.stroke()}
   u.fillStyle='#ffd400';u.strokeStyle='#14181b';u.lineWidth=13;u.beginPath();u.moveTo(638,44);u.lineTo(736,214);u.lineTo(540,214);u.closePath();u.fill();u.stroke();u.lineWidth=8;for(let i=0;i<3;i++){const a=i*PI/3;u.beginPath();u.moveTo(638-38*Math.cos(a),156-38*Math.sin(a));u.lineTo(638+38*Math.cos(a),156+38*Math.sin(a));u.stroke()}
   u.fillStyle='#14181b';u.textAlign='center';u.font='bold 32px Arial';u.fillText('Kälteschutzkleidung tragen · Rutschgefahr',w/2,288);u.font='31px Arial';u.fillText('Aufenthalt begrenzen, danach aufwärmen',w/2,346)});box(fx-.012,2.33,19.62,.02,.60,1.14,S);plane(board,fx-.0245,2.33,19.62,1.12,.583,undefined,-PI/2)}
 const pic=texture(384,240,()=>{});box(fx-.05,1.62,19.75,.08,.34,.48,D,undefined,0,round);plane(pic,fx-.0925,1.62,19.75,.42,.2625,undefined,-PI/2)
 box(fx-.03,1.86,25.6,.05,.06,1.5,S);for(let i=0;i<4;i++){tube(fx-.09,1.82,25.05+i*.36,.02,.10,.02,S,undefined,PI/2);box(fx-.12,1.42,25.05+i*.36,.13,.72,.30,[0x24466f,0x2a5380][i%2],undefined,0,round);for(const e of sides)box(fx-.12,1.36,25.05+i*.36+e*.17,.10,.58,.09,[0x24466f,0x2a5380][i%2],undefined,0,round);box(fx-.19,1.30,25.05+i*.36,.006,.04,.28,0xd8dee0)}
 box(fx-.18,.42,25.6,.32,.05,1.5,0x9a7a52,undefined,0,cube,paperMat);for(const e of sides)box(fx-.18,.20,25.6+e*.68,.28,.40,.05,S);for(let i=0;i<6;i++)box(fx-.18,.51,25.08+i*.21,.26,.13,.09,0x23282d,undefined,0,round);solid(fx-.18,25.6,.36,1.55);shadow(fx-.18,25.6,.7,1.9)
 // Terminal at the warming place.
 box(-55.36,1.24,18.36,.06,2.48,.06,S);box(-55.36,.01,18.36,.24,.02,.24,D);box(-55.41,1.17,18.36,.05,.24,.38,D,undefined,0,round);glow(-55.437,1.17,18.36,.004,.18,.32,0x2f86b8);box(-55.52,2.42,18.36,.42,.07,.62,D,undefined,0,round);box(-55.52,2.381,18.36,.34,.01,.54,0xd9c9b8);for(let i=0;i<4;i++)glow(-55.64+i*.08,2.374,18.36,.022,.006,.50,0xff7a34);sign('AUFWÄRMPLATZ',-55.40,1.86,18.36,.62,.14,undefined,-PI/2,'#2f8a50','#ffffff');solid(-55.36,18.36,.2,.2);line(-56.9,19.3,.05,2.3,0x2f8a50);line(-55.62,19.3,.05,1.35,0x2f8a50)
 // Refrigeration on the roof, evaporators with fans inside.
 for(const z of [21.6,26.6]){box(-50.6,h+.72,z,2.3,.95,1.35,0xc6ccce,undefined,0,round);box(-50.6,h+.22,z,2.1,.10,1.2,D);for(const e of sides){tube(-50.6+e*.55,h+1.21,z,.86,.04,.86,K);tube(-50.6+e*.55,h+1.24,z,.24,.03,.24,S)}for(let i=0;i<9;i++)box(-51.6+i*.25,h+.74,z-.68,.14,.62,.01,D);tube(-52.6,h+.36,z,.07,1.7,.07,0xb4bfc6,undefined,PI/2);tube(-53.4,h+.27,z,.07,.18,.07,0xb4bfc6)}
 const fans=[];for(const z of [25.2,28.6]){box(-53.5,3.02,z,.95,.62,2.1,white,undefined,0,round);box(-53.5,2.69,z,.98,.05,2.12,zinc);for(const e of sides){const g=group(-53.0,3.02,z+e*.5);tube(-.01,0,0,.52,.03,.52,K,g,PI/2);const f=group(.012,0,0,g);for(let i=0;i<4;i++)box(0,.12*Math.cos(i*PI/2),.12*Math.sin(i*PI/2),.012,.10+.11*Math.abs(Math.cos(i*PI/2)),.10+.11*Math.abs(Math.sin(i*PI/2)),zinc,f);tube(0,0,0,.11,.03,.11,S,f,PI/2);fans.push(f);for(let r=1;r<4;r++)for(let k=0;k<12;k++){const u=k*PI/6;box(.035,Math.cos(u)*r*.085,Math.sin(u)*r*.085,.005,.006,.012+r*.034,S,g,0,cube,undefined,-u)}}for(const e of sides){for(const f of sides)tube(-53.5+f*.38,3.42,z+e*.95,.02,.18,.02,S);tube(-54.17,3.12+e*.05,z+.7,.035+.012*e,.40,.035+.012*e,e>0?0x2b3034:0xc9814a,undefined,PI/2)}tube(-54.35,2.60,z,.06,.76,.06,0xe9eef0,undefined,PI/2-.10);box(-54.03,2.64,z,.10,.05,.08,0xe9eef0);for(let i=0;i<9;i++){const len=.05+.13*hash(i+z);tube(-53.86+.09*hash(i*3),2.66-len/2,z-.95+i*.23,.018,len,.018,0xe8f4fb)}}
 // Air curtain and heated strip at the door, relief valve, emergency call inside, horn and beacon outside.
 box(x0+.42,gate.h+.42,gate.z,.42,.34,2.42,0xd5dbde,undefined,0,round);box(x0+.42,gate.h+.246,gate.z,.12,.012,2.26,K);for(const e of sides)box(x0+.42,(gate.h+.59+h)/2,gate.z+e*.9,.04,h-gate.h-.59,.04,S)
 box(x0,.012,gate.z,.30,.012,gate.w-.02,0x8d979c,undefined,0,cube,metal);for(const e of sides)box(x0+e*.10,.0185,gate.z,.012,.002,gate.w-.06,K)
 for(const f of sides){box(x0+f*(th/2+.02),2.86,29.6,.04,.28,.28,0xf1f3f3);for(let i=0;i<5;i++)box(x0+f*(th/2+.045),2.77+i*.045,29.6,.012,.012,.22,D)}
 for(const y of [.32,1.20]){box(x0+th/2+.03,y,20.36,.05,.16,.12,Y,undefined,0,round);tube(x0+th/2+.065,y+.012,20.36,.062,.03,.062,0xd3261c,undefined,PI/2);glow(x0+th/2+.057,y-.055,20.36,.004,.012,.07,0xff5a3c)}sign('NOTRUF',x0+th/2+.004,1.40,20.36,.34,.10,undefined,PI/2,'#c22a20','#ffffff')
 box(x0-th/2-.06,3.02,23.35,.10,.16,.22,0xd3261c,undefined,0,round);tube(x0-th/2-.06,3.17,23.35,.11,.13,.11,0xe8862a);sign('Alarm: Person im Tiefkühllager',x0-th/2-.004,2.82,23.72,1.05,.12,undefined,-PI/2,'#c22a20','#ffffff')
 box(x0+.24,3.30,gate.z,.05,.18,.40,0x1f9a50);sign('NOTAUSGANG',x0+.268,3.30,gate.z,.38,.12,undefined,PI/2,'#1f9a50','#ffffff');box(x0+.15,3.30,gate.z,.16,.03,.03,S)
 // Tube lights and strip of floor marking.
 for(const x of [-53.4,lane])for(const z of [20.4,23.6,26.8,29.6]){if(x<-53&&z>24)continue;box(x,h-.05,z,.16,.05,1.5,S);glow(x,h-.082,z,.12,.012,1.44,0xeef8ff)}
 for(const x of [lane-.95,lane+.95])line(x,25.9,.06,7.4,Y);sign('NOTENTRIEGELUNG',x0+th/2+.004,1.45,b+.52,.5,.09,undefined,PI/2,'#2f8a50','#ffffff');tube(x0+th/2+.03,1.28,b+.52,.10,.05,.10,0x2f9a5a,undefined,PI/2)
 for(const e of sides){line(lane+e*.31,25.2,.045,6.8,0xb9c4ca);line(lane+e*.36,24.6,.03,5.2,0xc2ccd1)}for(const e of sides)line(-52.2,gate.z+e*.31,5.2,.045,0xbac5cb)
 // ---- Racks with rime on the beams.
 range(130);for(const r of racks){const za=r.z0-bay/2,len=r.n*bay,mx=r.x;for(let i=0;i<=r.n;i++)for(const e of sides)box(mx+e*.29,1.12,za+i*bay,.05,2.24,.05,zinc,undefined,0,cube,metal);for(let i=0;i<=r.n;i++){for(const e of sides)box(mx+e*.29,.006,za+i*bay,.11,.012,.09,zinc);if(i%r.n===0)for(const [y0,y1,e] of [[.12,.92,1],[.92,1.72,-1]])box(mx,(y0+y1)/2,za+i*bay,.022,Math.hypot(.54,y1-y0),.012,zinc,undefined,e*Math.atan2(.54,y1-y0))}
  levels.forEach((y,k)=>{box(mx,y-.02,za+len/2,.60,.03,len,0xcfd6d9);for(const e of sides){box(mx+e*.30,y-.045,za+len/2,.03,.08,len,0xd8691f);box(mx+e*.30,y+.001,za+len/2,.034,.012,len,0xf2f8fc)}for(let i=0;i<r.n;i++)box(mx-r.side*.317,y-.045,za+(i+.5)*bay,.003,.05,.16,W)});box(mx,2.235,za+len/2,.60,.02,len,0xe9f1f5)
  sign(r.side>0?'TK 01':'TK 02',mx,2.06,za-.03,.60,.20,undefined,PI,'#1f5fa8','#ffffff');sign('Fachlast 200 kg',mx,1.86,za-.03,.60,.11,undefined,PI,'#ffd400','#14181b');solid(mx,za+len/2,.62,len);shadow(mx,za+len/2,1.1,len+.4)}
 // Frozen pallets along the west wall.
 range(110);for(const [z,n] of [[24.7,4],[26.5,5],[28.9,3]]){for(const e of [-1,0,1])box(-53.75,.05,z+e*.35,1.15,.10,.10,0xa58a63,undefined,0,cube,paperMat);box(-53.75,.125,z,1.18,.03,.80,0xb59a72,undefined,0,cube,paperMat);for(let k=0;k<n;k++)for(const e of sides)for(const f of sides){box(-53.75+e*.29,.145+(k+.5)*.27,z+f*.20,.565,.262,.385,[0xe4edf3,0xc9dbe8,0xd9e2ea][(k+(e>0))%3],undefined,0,cube,paperMat);box(-53.75+e*.29,.145+(k+.5)*.27,z+f*.394,.24,.09,.003,[0x1f5fa8,0x2f8a9a][k%2])}box(-53.75,.155+n*.27,z,1.12,.02,.76,0xf4f9fc,undefined,0,round);solid(-53.75,z,1.25,.90);shadow(-53.75,z,1.7,1.3)}
 // ---- Cartons, trolley, person.
 range(70);const cartons=M.cartons.map(q=>{const g=group(0,0,0),{w,h,d}=box_;box(0,h/2,0,w-.012,h-.006,d-.012,[0xeaf1f5,0xd5e3ec,0xc6d6e2][q.i%3],g,0,cube,paperMat);for(const e of sides){box(e*(w/2-.004),h*.62,0,.003,.07,d-.10,[0x1f5fa8,0x2f8a9a,0x8a3550][q.i%3],g);box(e*(w/2-.0035),h*.28,.08,.003,.07,.11,W,g)}box(0,h-.001,0,.05,.003,d-.012,0xcdb98d,g);return g})
 range(130);const cart=group(0,0,0);box(0,deck-.03,0,.76,.05,.88,zinc,cart,0,cube,metal);for(const e of sides){for(const f of sides){tube(e*.31,.075,f*.36,.15,.045,.15,K,cart,PI/2);box(e*.31,.17,f*.36,.06,.06,.08,S,cart);box(e*.35,.655,f*.43,.035,.93,.035,0x1f5fa8,cart)}box(0,.24,e*.40,.60,.04,.04,zinc,cart);tube(0,1.10,e*.43,.032,.70,.032,0x1f5fa8,cart,PI/2);for(let i=0;i<3;i++)box(0,.64+i*.16,e*.43,.68,.012,.012,zinc,cart)}for(const e of sides)for(const f of sides)box(e*.31,.33,f*.36,.04,.28,.04,zinc,cart);shadow(0,0,1.1,1.3,cart)
 const cover=group(0,1.092,-.418,cart),hood=group(0,0,.418,cover),roll=group(0,1.105,-.485,cart);tube(0,0,0,.10,.74,.10,0xaeb8bf,roll,PI/2);for(const e of sides)tube(e*.2,0,0,.106,.03,.106,0x1f5fa8,roll,PI/2);{const q=.565,c=0xaeb8bf;box(0,-.004,0,.765,.010,.836,c,hood);for(const e of sides){box(e*.380,-q/2,0,.010,q,.836,c,hood);box(0,-q/2,e*.413,.765,q,.010,c,hood);for(let i=1;i<5;i++){box(e*.3855,-i*.113,0,.003,.007,.82,0x7f8a92,hood);box(0,-i*.113,e*.4185,.74,.007,.003,0x7f8a92,hood)}}}
 for(const e of sides)sign('THERMOHAUBE',e*.390,-.29,0,.52,.09,hood,e*PI/2,'#1f5fa8','#ffffff')
 const man=group(0,0,0),pose=mobilePose(employee(man,2,'kalt',true),false);shadow(0,0,.9,.8,man)
 // ---- Cold air: rolls out of the open door along the floor and falls from the evaporators.
 const puff=texture(128,128,(u,w,h)=>{u.clearRect(0,0,w,h);for(let i=0;i<34;i++){const a=hash(i+71)*2*PI,q=Math.sqrt(hash(i+5))*34,r=10+18*hash(i+33),x=w/2+Math.cos(a)*q,y=h/2+Math.sin(a)*q,f=u.createRadialGradient(x,y,0,x,y,r),k=.05+.09*hash(i+17);f.addColorStop(0,`rgba(255,255,255,${k})`);f.addColorStop(1,'rgba(255,255,255,0)');u.fillStyle=f;u.fillRect(0,0,w,h)}}),clouds=[]
 for(let i=0;i<20;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:puff,transparent:true,depthWrite:false,color:0xf2f8fc,opacity:0}));m.renderOrder=4;api.scene.add(m);clouds.push(m)}
 let shown='',haze=0
 const view=(t,eye)=>{
  const d=Math.hypot(eye.x-cx,eye.z-cz),m=M.man,o=M.door,shut=Math.max(.02,1-o);curtain.scale.y=shut;curtain.position.y=gate.h*(1-shut);curtain.visible=o<.985;foot.position.y=(gate.h-.05)*o;signals[0].visible=o<.95;signals[1].visible=o>=.95
  const seen=d<45;fans.forEach((f,i)=>f.rotation.x=t*(11+i)+i)
  cart.position.set(M.cage.x,0,M.cage.z);cart.rotation.y=M.cage.a;{const drop=clamp(M.hood*2-1),slide=clamp(M.hood*2);hood.scale.y=Math.max(.05,drop);cover.scale.z=Math.max(.01,slide);cover.visible=slide>.01;roll.scale.set(1,1-.65*slide,1-.65*slide)}const [far,y]=M.load()
  M.cartons.forEach((q,i)=>{const g=cartons[i];g.visible=seen;if(!seen)return;if(q.slot!==null){const s=slots[q.slot];g.position.set(s.x,s.y,s.z);g.rotation.y=0}else if(q.cage!==null){const p=M.spot(q.cage);g.position.set(p.x,p.y,p.z);g.rotation.y=M.cage.a}else{g.position.set(m.x-Math.sin(m.a)*far,y,m.z-Math.cos(m.a)*far);g.rotation.y=m.a+PI/2}})
  man.visible=d<85;if(d<48){man.position.set(m.x,0,m.z);man.rotation.y=m.a;pose.life=t+12;pose.only=M.scanning?1:0;pose.loose=1-m.busy;pose.glance=1-.8*m.busy
   if(m.push>.3&&!M.covering){pose.bend=0;pose(0,-.40,1.10,.27,m.step,m.stride,0)}else if(M.covering){pose.bend=.45*(1-m.rise)*M.hood*m.busy;pose(0,-.40,1.14-.42*M.hood*(M.job?.hood??1),.27,m.step,m.stride,0)}else if(M.scanning){pose.bend=0;pose(.10,-.48,1.20,0,m.step,m.stride,0)}else{pose.bend=clamp((.90-y-.14)*1.5)*m.busy;pose(0,-(far-.02-.09*m.ext),y+.14,.215,m.step,m.stride,0)}}
  haze+=(o-haze)*.02
  clouds.forEach((c,i)=>{if(!(c.visible=d<30))return;const life=4.2+hash(i)*2.4,u=((t/life+hash(i+9))%1+1)%1,r=hash(i+Math.floor(t/life+hash(i+9))*7);let s,op
   if(i<12){s=.8+1.2*u;c.position.set(x0+.15-1.7*u*(.6+.6*r),.20+.28*s*(1-.45*u),gate.z+(r-.5)*(gate.w-.2)*(1+.5*u));op=.95*haze}
   else if(i<17){const e=i%2?25.2:28.6;s=.45+.8*u;c.position.set(-53.2+.75*u,2.75-1.0*u,e+(r-.5)*1.6);op=.40}
   else{const v=((t/2.9+(i-17)*.09)%1+1)%1;s=.09+.24*v;c.position.set(m.x-Math.sin(m.a)*(.20+.24*v),1.56+.07*v,m.z-Math.cos(m.a)*(.20+.24*v));op=m.x>x0+.3&&v<.6?.42*(1-v/.6):0;c.scale.set(s,s,1);c.quaternion.copy(api.cam.quaternion);c.material.opacity=op;return}
   c.scale.set(s*1.5,s*(i<12?.7:1),1);c.quaternion.copy(api.cam.quaternion);c.rotateZ((hash(i+20)-.5)*.7);c.material.opacity=op*Math.sin(PI*u)})
  const id=d<16?M.temp.toFixed(1)+(o>.05):shown;if(id!==shown){shown=id;const u=pic.image.getContext('2d'),text=(v,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(v,x,y)};u.fillStyle='#0e1d2b';u.fillRect(0,0,384,240);text('TIEFKÜHLLAGER 01',18,38,'bold 24px Arial','#9fc4e0');text(M.temp.toFixed(1).replace('-','−').replace('.',',')+' °C',18,130,'bold 78px Arial','#fff');text(o>.05?'Tor offen':'Tor zu',18,186,'bold 28px Arial',o>.05?'#ffc84a':'#7fe0a8');text('Soll −24 °C',212,186,'24px Arial','#9fb4c4');u.fillStyle='#24394b';u.fillRect(18,204,348,14);u.fillStyle=M.temp>-21?'#ffb02e':'#46b4e8';u.fillRect(18,204,348*clamp((M.temp+27)/9),14);pic.needsUpdate=true}
 }
 view(0,{x:-57,z:21})
 return {store:M,step:(dt,eye)=>M.step(dt,eye),view,at:[cx,cz],door:[x0,gate.z],inside:(x,z)=>x>x0&&x<x1&&z>z0&&z<z1,blocked:(x,z)=>Math.hypot(x-M.man.x,z-M.man.z)<.45||Math.abs(x-M.cage.x)<.66&&Math.abs(z-M.cage.z)<.70||M.door<.8&&Math.abs(x-x0)<.30&&Math.abs(z-gate.z)<gate.w/2}
}
