// Practice ground for lift truck drivers. A learner drives figures of eight round the cones,
// first empty, then with a pallet; the instructor and two others watch.
import * as T from 'three'
import {mobilePose} from './crew.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),wrap=a=>a-2*PI*Math.round(a/(2*PI))
export const C={x:-8.2,z:54.1},R=2.1,reach=1.14,stand={x:C.x,z:50.42},base=1.65
const turn=2*PI*R,run=C.z-stand.z-reach,carry=.08
export const watchers=[{x:-15.75,z:53.6,role:0},{x:-15.85,z:51.6,role:1},{x:-15.8,z:55.3,role:2}]
export const cones=sides.flatMap(e=>{const x=C.x+e*R;return [[x,C.z],...[0,1,2,3].map(k=>[x+.88*Math.cos(k*PI/2+PI/4),C.z+.88*Math.sin(k*PI/2+PI/4)]),...[-.95,0,.95].map(a=>[x+e*3.66*Math.cos(a),C.z+3.66*Math.sin(a)])]})

export class Training{
 constructor(){this.time=0;this.truck={x:C.x,z:C.z,a:-PI/2,v:0,lift:carry,steer:0,distance:0};this.pallet={x:stand.x,z:stand.z,y:0,a:0,on:false};this.legs=[];this.leg=null;this.s=0;this.t=0;this.rounds=0;this.loads=0;this.halt=false;this.state='Einweisung';this.praise=0;this.tilt=0}
 plan(){
  const L=[],eight=v=>{for(const k of [-1,1])L.push({k:k/R,len:turn,v})},go=(len,v)=>L.push({k:0,len,v}),up=(lift,dur=1.6)=>L.push({lift,dur}),say=s=>L.push({say:s,dur:.1}),lean=(tilt,dur=.9)=>L.push({tilt,dur}),call=f=>L.push({then:f,dur:.1})
  say('Achterfahrt ohne Last');eight(1.05);eight(1.25);say('Nimmt die Palette auf');up(-.03);go(run,.7);up(0,.5);call(()=>{this.pallet.on=true});up(carry);lean(.05);go(-run,.6)
  say('Achterfahrt mit Last');eight(.85);say('Setzt die Palette ab');go(run,.5);lean(0);up(-.03,1.8);call(()=>{this.pallet.on=false;this.loads++;this.rounds++});go(-run,.7);up(carry);say('Besprechung');call(()=>{this.praise=5});L.push({dur:14});return L
 }
 step(dt,eye){
  if(!(dt>0))return;this.time+=dt;const m=this.truck,p=this.pallet;this.praise=Math.max(0,this.praise-dt)
  if(!this.leg){if(!this.legs.length)this.legs=this.plan();this.leg=this.legs.shift();this.s=0;this.t=0;this.leg.l0=m.lift;this.leg.t0=this.tilt;if(this.leg.say)this.state=this.leg.say;this.leg.then?.();this.from={x:m.x,z:m.z,a:m.a}}
  const l=this.leg;this.t+=dt;this.halt=false
  if(eye){const dx=eye.x-m.x,dz=eye.z-m.z,f=dx*Math.cos(m.a)+dz*Math.sin(m.a),w=Math.abs(dz*Math.cos(m.a)-dx*Math.sin(m.a)),back=l.len<0;this.halt=back?f>-4.6&&f<2.2&&w<1.1:f>-2.4&&f<4.4&&w<1.35}
  if(l.len!==undefined){
   const total=Math.abs(l.len),dir=Math.sign(l.len),rest=total-this.s,next=this.legs[0]??{},flow=!!(l.k&&next.k),wait=!this.s&&Math.abs(m.steer-Math.atan(base*l.k))>.04&&m.v<.05,want=this.halt||wait?0:Math.min(l.v,Math.sqrt((flow?.25:0)+1.1*rest)+.06,.50+.9*this.s);m.v+=Math.max(-(this.halt?2.6:.9)*dt,Math.min(.55*dt,want-m.v));const ds=Math.min(rest,Math.max(0,m.v)*dt);this.s+=ds;m.distance+=ds*dir
   const s=this.s*dir,f=this.from;if(l.k){m.a=f.a+l.k*s;m.x=f.x+(Math.sin(m.a)-Math.sin(f.a))/l.k;m.z=f.z-(Math.cos(m.a)-Math.cos(f.a))/l.k}else{m.x=f.x+Math.cos(f.a)*s;m.z=f.z+Math.sin(f.a)*s}
   const st=Math.atan(base*(flow&&rest<.22?next.k:l.k));m.steer+=Math.max(-1.6*dt,Math.min(1.6*dt,st-m.steer))
   if(rest-ds<1e-5){this.leg=null;m.a=wrap(m.a);const n=this.legs[0];if(!n||n.len===undefined||Math.sign(n.len)!==dir)m.v=0}
  }else{m.v=0;if(l.lift!==undefined)m.lift=l.l0+(l.lift-l.l0)*ease(clamp(this.t/l.dur));if(l.tilt!==undefined)this.tilt=l.t0+(l.tilt-l.t0)*ease(clamp(this.t/l.dur));if(this.t>=l.dur)this.leg=null}
  if(p.on){p.x=m.x+Math.cos(m.a)*reach;p.z=m.z+Math.sin(m.a)*reach;p.a=PI/2-m.a;p.y=Math.max(0,m.lift)}
 }
}

export function buildTraining(api){
 const {truck,box,tube,glow,group,sign,line,solid,shadow,range,round,cube,employee,texture,plane,paperMat,timber,K,D,W,S,Y}=api
 const M=new Training(),orange=0xe8551f,x0=-14.3,x1=-2.1,z0=49.75,z1=56.95
 range(200)
 for(const x of [x0,x1])line(x,(z0+z1)/2,.07,z1-z0,Y);line((x0+x1)/2,z0,x1-x0,.07,Y);sign('STAPLERSCHULUNG',-11.9,.012,56.35,2.6,.34,undefined,PI,'transparent','#ffd400',-PI/2)
 const tier=Array.from({length:7},(_,i)=>new T.CylinderGeometry(.5*(.230-.027*(i+1))/(.230-.027*i),.5,1,20))
 const cone=(x,z)=>{box(x,.018,z,.30,.036,.30,K,undefined,0,round);for(let i=0;i<7;i++)box(x,.070+i*.068,z,.230-i*.027,.068,.230-i*.027,i===2||i===4?0xf4f4f0:orange,undefined,0,tier[i]);solid(x,z,.28,.28);shadow(x,z,.5,.5)}
 for(const q of cones)cone(...q)
 for(const e of sides)line(stand.x+e*.55,stand.z+.08,.05,1.36,W)
 // Flip chart, bench with helmets, sign.
 {const g=group(-15.5,0,57.0),x=0,z=0;g.rotation.y=PI/2+.35;for(const e of sides)box(x+e*.34,.80,z+.06,.03,1.62,.03,S,g,e*.05);box(x,.62,z-.25,.03,1.30,.03,S,g,0,cube,undefined,.42);box(x,1.42,z+.09,.78,1.04,.03,0xf6f7f6,g);box(x,1.94,z+.10,.78,.05,.06,D,g);solid(-15.5,57.0,.6,.9);shadow(-15.5,57.0,1.0,1.2)
  plane(texture(300,400,(u,w,h)=>{u.fillStyle='#fbfbf8';u.fillRect(0,0,w,h);u.fillStyle='#1f3f7a';u.font='bold 30px Arial';u.fillText('Achterfahrt',26,48);u.strokeStyle='#c8321e';u.lineWidth=5;for(const e of [-1,1]){u.beginPath();u.arc(150+e*52,140,52,0,7);u.stroke();u.fillStyle='#e8551f';u.beginPath();u.moveTo(150+e*52,126);u.lineTo(150+e*52-10,150);u.lineTo(150+e*52+10,150);u.fill()}u.fillStyle='#22282c';u.font='24px Arial';['1  Blick in Fahrtrichtung','2  Gabel 15 cm über Boden','3  Heck schwenkt aus!','4  Schrittgeschwindigkeit','5  Gurt anlegen!'].forEach((q,i)=>u.fillText(q,18,240+i*34))}),x,1.42,z+.1065,.72,.96,g,0)}
 {const g=group(-16.6,0,52.6),x=0,z=0;g.rotation.y=PI/2;box(x,.44,z,1.5,.045,.34,0xb08a58,g,0,cube,timber);for(const e of sides)box(x+e*.6,.21,z,.05,.42,.30,S,g);box(x-.45,.49,z,.21,.05,.297,0xf4f4f0,g,0,cube,paperMat);box(x+.35,.515,z,.26,.10,.20,0x2b5b8c,g,0,round);solid(-16.6,52.6,.36,1.5);shadow(-16.6,52.6,.8,1.9)
  box(-14.75,1.05,50.3,.05,2.1,.05,S);box(-14.75,.012,50.3,.36,.024,.36,D);sign('SCHULUNG',-14.75,1.92,50.27,.62,.17,undefined,PI,'#1257a6','#ffffff');sign('Bitte Abstand halten',-14.75,1.76,50.27,.62,.12,undefined,PI,'#ffd400','#14181b');solid(-14.75,50.3,.2,.2)}
 // Chain barrier between the watchers and the ground.
 const stakes=[51.0,53.4,55.8];for(const z of stakes){box(-14.6,.02,z,.30,.04,.30,K,undefined,0,round);tube(-14.6,.50,z,.045,.94,.045,W);tube(-14.6,.55,z,.047,.16,.047,0xd8331f);tube(-14.6,.98,z,.07,.05,.07,0xd8331f);solid(-14.6,z,.28,.28)}
 for(let k=0;k<2;k++)for(let i=0;i<24;i++){const u=(i+.5)/24;box(-14.6,.90-.16*(1-(2*u-1)**2),stakes[k]+u*2.4,.016,.024,.102,i%4<2?0xd8331f:0xf4f4f0,undefined,0,cube,undefined,-.267*(2*u-1))}
 // ---- Truck with a learner's plate, driver, practice load.
 const model=truck(C.x,C.z,0,true),seat=group(0,.643,-.143,model.p);seat.rotation.y=PI;const drive=mobilePose(employee(seat,2),true);for(const e of sides)box(e*.115,.225,-.155,.24,.045,.012,0xe8551f,seat,-e*.18);box(0,.245,-.163,.05,.06,.016,K,seat)
 sign('L',0,1.16,-1.372,.24,.24,model.p,PI,'#1257a6','#ffffff');box(0,1.16,-1.360,.27,.27,.012,W,model.p);const lamp=group(0,0,0,model.p);glow(.40,2.10,-.62,.09,.07,.09,0xffa020,lamp)
 range(120);const load=group(stand.x,0,stand.z);load.rotation.order='YXZ';for(const e of [-1,0,1]){box(e*.35*0,.022,e*.35,1.2,.022,.10,0xb59a72,load,0,cube,timber);for(const f of [-1,0,1])box(f*.53,.072,e*.35,.12,.078,.10,0xa58a63,load,0,cube,timber)}for(let i=0;i<5;i++)box(0,.133,-.34+i*.17,1.2,.022,.13,0xb59a72,load,0,cube,timber)
 for(let l=0;l<2;l++)for(const e of sides)for(const f of sides)box(e*.29,.146+.17+l*.34,f*.20,.575,.335,.395,[0xc49a6a,0xb98f60][(l+(e>0))%2],load,0,cube,paperMat);box(0,.835,0,1.18,.01,.80,0xe8eef0,load);for(const e of sides)sign('ÜBUNGSLAST 300 kg',0,.48,e*.4005,.62,.11,load,e>0?0:PI,'#ffffff','#1f5fa8');shadow(0,0,1.7,1.3,load)
 // ---- People.
 const crew=watchers.map(q=>{const g=group(q.x,0,q.z);g.rotation.y=-PI/2;const pose=mobilePose(employee(g,[3,0,4][q.role],undefined,true),false);shadow(0,0,.9,.8,g);const pad=group(0,1.13,-.33,g);if(q.role!==1){box(0,0,0,.21,.012,.29,q.role?0x7a5236:K,pad);box(0,.008,0,.19,.004,.26,q.role?0xf7f7f3:0x3a6f94,pad);pad.rotation.x=.5}return {q,g,pose,pad,look:0,up:0}})
 let last=0
 const view=(t,eye)=>{
  const d=Math.hypot(eye.x-C.x,eye.z-C.z),m=M.truck,dt=clamp(t-last)*1;last=t;if(d>95)return
  const c=Math.cos(m.a),s=Math.sin(m.a);model.move({bodyX:m.x-.753*c,bodyZ:-.753*s,ground:0,yaw:-m.a,tilt:M.tilt,lift:m.lift,steer:m.steer,distance:m.distance},m.z)
  lamp.visible=t%1<.45;const p=M.pallet;if(p.on){const q=M.tilt,dx=reach-.362,dy=p.y-.15,f=.362+dx*Math.cos(q)-dy*Math.sin(q);load.position.set(m.x+c*f,.15+dx*Math.sin(q)+dy*Math.cos(q),m.z+s*f);load.rotation.z=-q}else{load.position.set(p.x,p.y,p.z);load.rotation.z=0}load.rotation.y=p.a+PI/2
  const back=M.leg?.len<0,lifting=M.leg?.lift!==undefined;drive.life=t+9;drive.lever=clamp((drive.lever||0)+(lifting?3:-3)*dt);drive.nod=lifting?.12:0;M.view=(M.view||0)+((back?-1.15:-.55*Math.max(-1,Math.min(1,m.steer)))-(M.view||0))*Math.min(1,dt*3);drive(0,-.406,.811,.144,0,0,M.view,-m.steer*3.35)
  for(const k of crew){const {q,g,pose}=k;g.visible=d<85;if(d>48)continue
   const to=Math.atan2(-(m.x-q.x),-(m.z-q.z)),off=wrap(to+PI/2);g.rotation.y=-PI/2+.45*off;const look=Math.max(-.8,Math.min(.8,wrap(to-g.rotation.y)));k.look+=(look-k.look)*Math.min(1,dt*4);k.up+=((M.praise>0&&q.role===0?1:0)-k.up)*Math.min(1,dt*3)
   pose.life=t+q.role*17+3;pose.bend=0;pose.glance=.15;if(q.role===1){pose.loose=1;pose(0,-.30,1.1,.16,0,0,k.look)}else{pose.loose=0;pose.only=k.up>.05?1:0;pose(.02*k.up,-.33-.08*k.up,1.16+.24*k.up,.105,0,0,k.look)}k.pad.visible=!(k.up>.05)}
 }
 view(0,{x:C.x,z:C.z});last=0
 return {practice:M,step:(dt,eye)=>M.step(dt,eye),view,at:[C.x,C.z],blocked:(x,z)=>{const m=M.truck,dx=x-m.x,dz=z-m.z,f=dx*Math.cos(m.a)+dz*Math.sin(m.a),w=Math.abs(dz*Math.cos(m.a)-dx*Math.sin(m.a));return f>-2.0&&f<2.1&&w<.82||watchers.some(q=>Math.hypot(x-q.x,z-q.z)<.45)||!M.pallet.on&&Math.abs(x-M.pallet.x)<.65&&Math.abs(z-M.pallet.z)<.85}}
}
