// Test cell for robotic piece picking: a six-axis arm with a suction gripper moves single
// articles from one tote into the other, then back again. The endurance test keeps its stock:
// every article is always in a tote or on the gripper. PickCell is pure logic, buildPickCell
// draws it.
import * as T from 'three'
import {mobilePose} from './crew.js'
const PI=Math.PI,sides=[-1,1],ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(u*(6*u-15)+10)}
const hash=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)}

// All lengths in metres in the frame of the cell: +z faces the operator.
export const totes=[[-.45,.27],[.45,.27]],FLOOR=.838,RIM=.965,TRAVEL=1.16
export const base=[0,.90,-.42],arm=[.70,.66],tool=.36,offset=.10
// Width, height, depth. The gripper sets every article down on its base.
export const kinds=[
 {name:'Faltschachtel 100 g',w:.100,h:.110,d:.080},{name:'Blisterpackung',w:.105,h:.032,d:.075},
 {name:'Dose 250 ml',w:.072,h:.112,d:.072},{name:'Flasche 200 ml',w:.060,h:.130,d:.060},{name:'Beutelbox',w:.095,h:.062,d:.082}]
export const slot=n=>[(n%4-1.5)*.148,(Math.floor(n/4)-1)*.128]
export const count=11,slots=12

// Joint angles for a tool that points down: turn, shoulder and forearm from the vertical.
export function reach(x,y,z){
 const dx=x-base[0],dz=z-base[2],r=Math.hypot(dx,dz)-offset,h=y+tool-base[1],d=Math.hypot(r,h),[A,B]=arm
 const a=Math.atan2(r,h)-Math.acos(Math.min(1,(A*A+d*d-B*B)/(2*A*d)))
 return {turn:Math.atan2(dx,dz),upper:a,fore:Math.atan2(r-A*Math.sin(a),h-A*Math.cos(a)),d}
}

export class PickCell{
 constructor(){
  this.items=Array.from({length:count},(_,i)=>({i,kind:kinds[(i*3+(i>4?1:0))%5],tote:0,slot:i,yaw:(hash(i)-.5)*.5,held:false}))
  this.tip={x:0,y:TRAVEL+.10,z:.20,a:0};this.from={...this.tip};this.steps=[];this.now=null;this.t=0
  this.source=0;this.run=0;this.picks=0;this.tries=0;this.held=null;this.phase='sehen';this.target=null;this.clock=0;this.halt=false;this.pace=1
 }
 left(){return this.items.filter(p=>p.tote===this.source&&!p.held)}
 // Where an article stands: centre of its base.
 place(p){
  if(p.held)return [this.tip.x,this.tip.y-p.kind.h,this.tip.z,this.tip.a]
  const [x,z]=slot(p.slot),[a,b]=totes[p.tote];return [a+x,FLOOR,b+z,p.yaw]
 }
 plan(){
  const go=(dur,to,phase,then)=>this.steps.push({dur,to,phase,then}),left=this.left()
  if(!left.length){
   // The roles change: the full tote becomes the source of the next run.
   go(1.1,{x:0,y:TRAVEL+.10,z:.20,a:0},'wechsel');go(3.2,{},'wechsel',()=>{this.source=1-this.source;this.run++});return
  }
  const n=this.run*count+count-left.length,p=left[Math.floor(hash(n+.5)*left.length)],[x,,z,a]=this.place(p),top=FLOOR+p.kind.h
  const other=1-this.source,taken=new Set(this.items.filter(q=>q.tote===other).map(q=>q.slot)),free=Array.from({length:slots},(_,k)=>k).filter(k=>!taken.has(k)),to=free[Math.floor(hash(n*1.7+9)*free.length)],yaw=(hash(n+77)-.5)*.5
  const [u,v]=slot(to),X=totes[other][0]+u,Z=totes[other][1]+v,slip=hash(n*3.1+4)<.05
  this.target=p
  go(.30,{},'sehen');go(1.3,{x,y:TRAVEL,z,a},'anfahren');go(.60,{y:top},'greifen')
  if(slip){go(.25,{},'greifen',()=>this.tries++);go(.35,{y:top+.05},'nachgriff');go(.45,{y:top},'nachgriff')}
  go(.28,{},'greifen',()=>{this.tries++;p.held=true;this.held=p})
  go(.60,{y:TRAVEL},'heben');go(.75,{x:0,y:1.10+p.kind.h/2,z:.27,a:0},'scannen');go(.30,{},'scannen');go(.75,{x:X,y:TRAVEL,z:Z,a:yaw},'ablegen');go(.62,{y:top},'ablegen')
  go(.18,{},'ablegen',()=>{p.held=false;this.held=null;p.tote=other;p.slot=to;p.yaw=yaw;this.picks++;this.target=null})
  go(.45,{y:TRAVEL},'heben')
 }
 step(dt){
  // Emergency stop: down to rest within a quarter of a second.
  this.pace=Math.max(0,Math.min(1,this.pace+(this.halt?-4:1.2)*dt));dt*=this.pace;if(dt<=0)return
  this.clock+=dt
  while(dt>0){
   if(!this.now){if(!this.steps.length)this.plan();this.now=this.steps.shift();this.from={...this.tip};this.t=0;this.phase=this.now.phase}
   const s=this.now,use=Math.min(dt,s.dur-this.t);this.t+=use;dt-=use
   const u=ease(this.t/s.dur);for(const k in s.to)this.tip[k]=this.from[k]+(s.to[k]-this.from[k])*u
   if(this.t<s.dur-1e-9)break
   s.then?.();this.now=null
  }
 }
}

export const at=[50.4,-34.6]
export function buildPickCell(api){
 const {box,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,texture,plane,employee,displayBack,daylight,K,D,W,S,Y}=api
 const cell=new PickCell(),[cx,cz]=at,g=group(cx,0,cz),dark=0x2c3338,grey=0x59636b,pale=0xd9dddf,blue=0x3f7fae
 // Shallow tote, 600 by 400 by 145 mm, so that the cameras and the gripper reach everything.
 const tray=(x,y,z,c)=>{box(x,y+.009,z,.64,.018,.445,c,g);for(const e of sides){box(x+e*.327,y+.073,z,.014,.145,.455,c,g);box(x,y+.073,z+e*.223,.66,.145,.014,c,g);box(x+e*.336,y+.138,z,.032,.016,.49,c,g);box(x,y+.138,z+e*.232,.69,.016,.032,c,g);box(x+e*.3365,y+.095,z,.006,.032,.13,K,g);for(const f of [-.22,-.075,.075,.22])box(x+f,y+.066,z+e*.232,.012,.13,.010,c,g);box(x+.15,y+.068,z+e*.2375,.13,.062,.003,W,g);for(let i=0;i<9;i++)box(x+.105+i*.011,y+.074,z+e*.2395,i%3?.004:.007,.034,.001,K,g)}}
 // ---- Machine frame with closed base, windows and a service roof.
 const X=1.02,Zf=.82,Zb=-.86,mid=(Zf+Zb)/2,depth=Zf-Zb
 for(const x of [-X,X])for(const z of [Zb,Zf]){box(x,1.21,z,.07,2.30,.07,pale,g);tube(x,.035,z,.09,.07,.09,K,g)}
 for(const y of [.10,.76,2.33])for(const z of [Zb,Zf])box(0,y,z,2*X-.07,.07,.07,pale,g)
 for(const y of [.10,.76,2.33])for(const x of [-X,X])box(x,y,mid,.07,.07,depth-.07,pale,g)
 for(const s of sides){box(s*.485,.43,Zf+.006,.90,.58,.022,W,g,0,round);box(s*.485,.43,Zb-.006,.90,.58,.022,W,g,0,round);box(s*.10,.43,Zf+.028,.016,.16,.02,K,g,0,round);box(s*(X+.006),.43,mid,.022,.58,depth-.12,W,g,0,round)
  for(let i=0;i<6;i++)box(s*(X+.019),.28+i*.022,mid-.45,.004,.010,.34,K,g)}
 box(0,.765,mid,2*X-.09,.03,depth-.09,grey,g)
 box(0,2.44,mid,2*X+.07,.17,depth+.07,W,g,0,round);box(0,2.355,mid,2*X-.07,.012,depth-.07,pale,g)
 for(const s of sides)glow(s*.62,2.345,mid,.05,.008,1.1,0xf4f8ff,g)
 box(0,2.44,Zf+.042,2.02,.10,.008,Y,g);sign('PIECE PICKING   ·   DAUERTEST',0,2.44,Zf+.0475,1.7,.075,g,0,'#ffd400','#14181b')
 // Windows of clear plastic on three sides, sheet metal behind the arm.
 const clear=new T.MeshStandardMaterial({color:0xdfeaee,transparent:true,opacity:.13,roughness:.05,metalness:0,depthWrite:false,side:T.DoubleSide});daylight(clear)
 const pane=(x,y,z,w,h,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),clear);m.position.set(x,y,z);m.rotation.y=ry;m.renderOrder=5;g.add(m)}
 box(0,1.545,Zb,2*X-.07,1.50,.012,pale,g)
 for(const s of sides){box(s*.966,1.545,Zf+.004,.028,1.48,.045,0xb4babd,g);box(0,1.545+s*.728,Zf+.004,1.93,.028,.045,0xb4babd,g);box(-1.0,1.545+s*.55,Zf+.034,.07,.10,.018,K,g,0,round);pane(s*X,1.69,mid,depth-.07,1.21,PI/2);box(s*X,1.10,mid,.05,.03,depth-.07,pale,g)}
 pane(0,1.545,Zf+.004,1.90,1.45,0);box(.966,1.42,Zf+.045,.022,.26,.022,K,g,0,round);box(.93,2.10,Zf+.032,.11,.05,.03,0xc9b01a,g,0,round)
 sign('Schutztür verriegelt  ·  Zutritt nur nach Freigabe',.56,.875,Zf+.0075,.66,.042,g,0,'#f3f3ee','#1c2328')
 // Roller tracks run through the side openings; a waiting tote stands outside on each side.
 const [,tz]=totes[0]
 for(const s of sides){const L=1.72,x=s*(totes[1][0]-.36+L/2)
  for(const e of sides)box(x,.79,tz+e*.262,L,.075,.028,0xaeb5b8,g)
  range(45);for(let i=0;i<22;i++)tube(s*(totes[1][0]-.33)+s*i*.078,.803,tz,.030,.496,.030,S,g,0,PI/2);range(300)
  for(const e of sides){const q=s*1.70;box(q,.38,tz+e*.23,.05,.76,.05,grey,g);box(q,.012,tz+e*.23,.11,.024,.11,K,g)}
  for(const e of sides){box(s*(X+.05),.93,tz+e*.30,.05,.24,.04,K,g,0,round);glow(s*(X+.077),.93,tz+e*.30,.004,.18,.012,0x5a1210,g)}
  tray(s*1.445,.820,tz,s<0?0x2f63a8:Y);box(s*1.805,.86,tz,.02,.09,.40,Y,g)
 }
 totes.forEach(([x,z],i)=>tray(x,.820,z,i?Y:0x2f63a8))
 // Closed side sheets; only the tote itself passes, between the light curtains.
 for(const s of sides){box(s*X,.94,-.437,.03,.285,.775,W,g);box(s*X,.94,.688,.03,.285,.195,W,g)}
 // Code reader between the totes, 3D camera above, waste chute behind.
 for(const e of sides){box(e*.075,1.10,.60,.05,.08,.07,0x3a444b,g,0,round);glow(e*.075,1.10,.5635,.034,.050,.004,0x3a0808,g);box(e*.075,1.10,.637,.030,.03,.006,Y,g);box(e*.075,.94,.62,.025,.30,.025,grey,g)}
 const beam=group(0,0,0,g);glow(0,1.10,.44,.10,.003,.26,0xb01818,beam)
 for(const s of sides){box(s*.45,2.25,.27,.30,.09,.11,D,g,0,round);for(const e of [-.10,0,.10])tube(s*.45+e,2.20,.27,.035,.012,.035,e?0x1d2a36:0x4d6f94,g);box(s*.45,2.31,.27,.06,.08,.06,grey,g)}
 // Pattern that the camera projects into the source tote.
 const pattern=texture(128,96,(u,w,h)=>{u.fillStyle='#000';u.fillRect(0,0,w,h);u.fillStyle='#4aa0ff';for(let i=0;i<16;i++)u.fillRect(i*8+(i*5%3),2,3,h-4)}),lightMat=new T.MeshBasicMaterial({map:pattern,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55}),patch=new T.Mesh(new T.PlaneGeometry(.60,.41).rotateX(-PI/2),lightMat);patch.position.y=FLOOR+.09;patch.renderOrder=4;g.add(patch)
 // ---- Robot. Upper arm beside the forearm, as on light six-axis arms.
 tube(base[0],.80,base[2],.21,.10,.21,dark,g);tube(base[0],.772,base[2],.30,.02,.30,S,g)
 const turn=group(base[0],base[1],base[2],g),joint=(x,y,z,d,l,p,cap=true)=>{tube(x,y,z,d,l,d,pale,p,PI/2);if(cap)for(const e of sides)tube(x+e*(l/2+.006),y,z,d*.86,.014,d*.86,blue,p,PI/2)}
 tube(0,-.04,0,.17,.16,.17,pale,turn);joint(.055,0,0,.165,.25,turn)
 const upper=group(0,0,0,turn),[A,B]=arm;tube(.135,A/2,0,.115,A-.10,.115,pale,upper);tube(.135,.10,0,.135,.03,.135,grey,upper);tube(.135,A-.10,0,.130,.03,.130,grey,upper);joint(.075,A,0,.140,.25,upper)
 const fore=group(0,A,0,upper);tube(0,B/2,0,.092,B-.08,.092,pale,fore);tube(0,.10,0,.108,.025,.108,grey,fore);tube(0,B-.07,0,.100,.025,.100,grey,fore)
 const wrist=group(0,B,0,fore);joint(0,0,0,.095,.15,wrist)
 tube(0,0,.055,.090,.13,.090,pale,wrist,0,PI/2);tube(0,0,.126,.078,.012,.078,blue,wrist,0,PI/2)
 const hand=group(0,0,offset,wrist);tube(0,-.072,0,.082,.070,.082,pale,hand);tube(0,-.112,0,.078,.012,.078,blue,hand);tube(0,-.128,0,.066,.022,.066,dark,hand)
 // Gripper: spring plunger with bellows cup, valve and air hose.
 tube(0,-.205,0,.028,.14,.028,S,hand);tube(0,-.150,0,.044,.030,.044,K,hand);tube(0,-.290,0,.020,.05,.020,K,hand)
 for(let i=0;i<3;i++)tube(0,-.318-i*.014,0,i%2?.024:.032,.012,i%2?.024:.032,0x3a3f45,hand);tube(0,-.354,0,.034,.010,.034,0xb4552d,hand)
 const valve=group(0,-.075,offset-.058,wrist);box(0,0,0,.05,.045,.03,0x1f2326,valve,0,round);const suck=group(.018,.026,0,valve);glow(0,0,0,.008,.005,.008,0x3cff9a,suck)
 {const mat=new T.MeshStandardMaterial({color:0x1b4f86,roughness:.5});daylight(mat);const hose=(pts,p)=>{const h=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),18,.005,6),mat);h.castShadow=true;p.add(h)}
  // From the valve to the wrist axis, where the turn does not pull on it, then along the forearm.
  hose([[0,-.075,offset-.074],[.03,-.10,-.02],[.085,-.06,-.03],[.115,-.01,-.02],[.088,0,0]],wrist);hose([[.088,B,0],[.10,B-.05,0],[.062,B-.13,0],[.054,B*.5,0],[.062,.14,0]],fore);for(const y of [B-.13,B*.5,.15])tube(0,y,0,.122,.012,.122,K,fore)}
 // ---- Articles with their own prints.
 const art=cell.items.map(p=>{
  const o=group(0,0,0,g),{w,h,d}=p.kind,k=kinds.indexOf(p.kind);range(26)
  if(k===0){box(0,h/2,0,w,h,d,0xc9a274,o);box(0,h+.0006,0,w*.24,.0012,d,0xb68e5c,o);box(0,h*.5,d/2+.0007,w*.6,h*.45,.0012,W,o);box(0,h*.62,d/2+.0014,w*.5,.012,.0012,0xb3261f,o)}
  if(k===1){box(0,h/2,0,w,h,d,0xf1f3f3,o);box(-w*.18,h+.0006,0,w*.5,.0012,d*.96,0x2f7fb5,o);box(w*.28,h+.0006,0,w*.28,.0012,d*.5,0xdadfe1,o)}
  if(k===2){tube(0,h/2,0,w,h-.010,w,0x2c7d4f,o);tube(0,h/2,0,w*1.003,h*.42,w*1.003,0xf3ead2,o);tube(0,h-.004,0,w*.96,.008,w*.96,S,o);tube(0,.004,0,w*.96,.008,w*.96,S,o)}
  if(k===3){tube(0,h*.36,0,w,h*.72,w,0xe9eef0,o);tube(0,h*.36,0,w*1.004,h*.40,w*1.004,0xd9742a,o);tube(0,h*.76,0,w*.76,h*.10,w*.76,0xe9eef0,o);tube(0,h*.91,0,w*.66,h*.18,w*.66,0x26405e,o)}
  if(k===4){box(0,h/2,0,w,h,d,[0x7a4a86,0xd99a2b,0x3f7a64][p.i%3],o);box(0,h+.0006,0,w*.72,.0012,d*.5,0xf6f1e4,o);box(0,h*.5,d/2+.0007,w*.7,h*.5,.0012,0xf6f1e4,o)}
  {const round2=k===2||k===3,y=k===1?h*.5:h*.30,z=round2?w/2+.0012:d/2+.0016,hh=Math.min(.020,h*.6);box(0,y,z-.0006,.040,hh+.004,.0012,W,o);for(let i=0;i<8;i++)box(-.015+i*.0043,y,z+.0003,i%3?.0014:.0026,hh,.0008,K,o)}
  range(300);return {p,o}
 })
 // ---- Large monitor on the frame, workplace of the test engineer beside the cell.
 const mx=X+.75,desk=1.84,dz=.30
 let shown='';const pic=texture(640,360,()=>{})
 box(-X-.23,1.72,Zf+.05,.50,.05,.05,K,g,0,round);const wall=group(-X-.47,1.72,Zf+.17,g);wall.rotation.y=.30;box(0,0,0,.78,.46,.045,K,wall,0,round);box(0,0,-.035,.30,.24,.04,D,wall,0,round);const big=plane(pic,0,0,.0245,.74,.416,wall,0)
 box(X+desk-1.0+.15,.98,dz,.02,.02,.02,K,g)
 const tx=2.35;box(tx,1.02,dz+.10,1.0,.035,.62,0xd9c39a,g,0,round);for(const e of sides){box(tx+e*.44,.51,dz+.10,.05,1.0,.50,grey,g);box(tx+e*.44,.012,dz+.10,.06,.024,.60,K,g)}box(tx,.62,dz+.33,.86,.62,.02,W,g)
 tube(tx-.10,1.13,dz+.26,.035,.20,.035,K,g);box(tx-.10,1.40,dz+.25,.60,.36,.032,K,g,0,round);plane(pic,tx-.10,1.40,dz+.2325,.565,.318,g,PI);displayBack(cx+tx-.10,1.40,cz+dz+.2675,.54,.30,1)
 box(tx-.10,1.046,dz+.02,.42,.018,.14,K,g,0,round);box(tx+.18,1.048,dz+.02,.06,.026,.10,K,g,0,round);box(tx+.36,1.07,dz+.18,.15,.07,.20,0x2f5f8c,g,0,round);tube(tx+.38,1.085,dz-.04,.075,.095,.075,W,g);tube(tx+.38,1.128,dz-.04,.064,.006,.064,0x3a2316,g)
 sign('TECHNIKUM  ·  ARTIKELQUALIFIKATION',tx,.72,dz+.342,.80,.075,g,0,'#ffd400','#14181b');logoPlate(tx,.52,dz+.342,.50,g,0)
 // Safety: stop button, lamp column, main switch.
 for(const [x,y,z] of [[.30,.62,Zf+.045],[tx-.42,1.062,dz-.02]]){box(x,y,z,.085,.085,.05,Y,g,0,round);tube(x,y+(z<.5?.035:0),z+(z<.5?0:.038),.045,.028,.045,0xc01818,g,0,z<.5?0:PI/2)}
 tube(X-.12,2.60,Zb+.14,.05,.16,.05,K,g);const lamps=[[0x20ff72,.0],[0xffb020,.075]].map(([c,h])=>{tube(X-.12,2.71+h,Zb+.14,.064,.07,.064,c===0x20ff72?0x1d5c3c:0x7a5a16,g);const l=group(X-.12,2.71+h,Zb+.14,g);glow(0,0,0,.068,.06,.068,c,l);return l})
 tube(X-.12,2.86,Zb+.14,.064,.07,.064,0x7a1814,g);const stopLamp=group(X-.12,2.86,Zb+.14,g);glow(0,0,0,.068,.06,.068,0xff2a16,stopLamp)
 box(-.62,.45,Zf+.022,.13,.13,.010,Y,g,0,round);tube(-.62,.45,Zf+.034,.07,.02,.07,0xc01818,g,0,PI/2);box(-.62,.45,Zf+.052,.018,.075,.022,0xc01818,g,0,round);sign('0',-.665,.496,Zf+.0275,.022,.026,g,0,'#ffd400','#14181b');sign('I',-.575,.496,Zf+.0275,.022,.026,g,0,'#ffd400','#14181b')
 plane(texture(128,112,(u,w,h)=>{u.fillStyle='#e9ebea';u.fillRect(0,0,w,h);const tri=(e,c)=>{u.fillStyle=c;u.beginPath();u.moveTo(64,4+e*1.7);u.lineTo(124-e*1.5,108-e);u.lineTo(4+e*1.5,108-e);u.closePath();u.fill()};tri(0,'#14181b');tri(6,'#ffd400');u.fillStyle='#14181b';u.beginPath();u.moveTo(70,36);u.lineTo(50,72);u.lineTo(64,72);u.lineTo(56,98);u.lineTo(80,62);u.lineTo(66,62);u.lineTo(76,38);u.closePath();u.fill()}),-.62,.31,Zf+.0185,.10,.0875,g)
 solid(cx,cz+mid,2.16,1.80);for(const s of sides)solid(cx+s*1.43,cz+tz,.80,.60);solid(cx+tx,cz+dz+.10,1.05,.68)
 shadow(cx,cz+mid,3.0,2.6);for(const s of sides)shadow(cx+s*1.42,cz+tz,1.2,1.0);shadow(cx+tx,cz+dz+.10,1.5,1.2)
 for(const [x,z,w,d] of [[cx+.5,cz+1.62,5.3,.08],[cx+.5,cz-1.55,5.3,.08],[cx-2.11,cz+.035,.08,3.09],[cx+3.11,cz+.035,.08,3.09]])line(x,z,w,d,Y)
 // The engineer works on the far side of the desk and looks into the cell now and then.
 const man=group(cx+tx-.08,0,cz+dz-.60,undefined),pose=mobilePose(employee(man,3,undefined,true),false);man.rotation.y=PI;solid(cx+tx-.08,cz+dz-.60,.5,.5)
 function paint(){
  const key=[cell.picks,cell.phase==='sehen'||cell.phase==='anfahren',cell.phase==='wechsel',cell.source,cell.halt].join();if(key===shown||!pic.image?.getContext)return;shown=key
  const u=pic.image.getContext('2d'),text=(s,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(s,x,y)}
  u.fillStyle='#0f1f2b';u.fillRect(0,0,640,360);u.fillStyle='#ffe000';u.fillRect(0,0,640,46);text('PIECE PICKING  ·  DAUERTEST',18,32,'bold 26px Arial','#14202a')
  const rate=cell.clock>30?Math.round(cell.picks/cell.clock*3600):0,done=12837+cell.picks,ok=(100*(done)/(done+612+cell.tries-cell.picks)).toFixed(1).replace('.',',')
  text(cell.phase==='wechsel'?'Behälter wechseln':cell.target?cell.target.kind.name:'Nächster Artikel',18,92,'bold 25px Arial','#fff')
  ;[['Griffe je Stunde',rate||'–'],['Griffe gesamt',done.toLocaleString('de-CH')],['Erster Griff sitzt',ok+' %'],['Lauf',cell.run+1168]].forEach(([a,b],i)=>{text(a,18,144+i*46,'22px Arial','#a9c0cf');text(String(b),205,144+i*46,'bold 24px Arial','#fff')})
  if(cell.halt){u.fillStyle='#c3231b';u.fillRect(0,46,310,62);text('NOT-HALT gedrückt',18,88,'bold 28px Arial','#fff')}
  // Camera picture of the source tote with the detected outlines.
  const ox=330,oy=76,k=460;u.fillStyle='#1b3140';u.fillRect(ox,oy,290,206);u.strokeStyle='#5f7a8a';u.lineWidth=3;u.strokeRect(ox+3,oy+3,284,200)
  for(const p of cell.items){if(p.tote!==cell.source||p.held)continue;const [x,z]=slot(p.slot);u.save();u.translate(ox+145+x*k*.94,oy+103+z*k*.98);u.rotate(-p.yaw);const w=p.kind.w*k*.9,d=p.kind.d*k*.9,me=p===cell.target;u.fillStyle=me?'#2b6f5a':'#38505f';u.fillRect(-w/2,-d/2,w,d);u.strokeStyle=me?'#3cff9a':'#8fb0c4';u.lineWidth=me?4:2;u.strokeRect(-w/2,-d/2,w,d);if(me){u.beginPath();u.arc(0,0,7,0,7);u.fillStyle='#3cff9a';u.fill()}u.restore()}
  text('Quelle '+(cell.source?'B':'A')+'   ·   '+cell.left().length+' erkannt',ox,oy+234,'22px Arial','#a9c0cf');for(let i=0;i<count;i++){u.fillStyle=i<count-cell.left().length?'#35c79c':'#27414f';u.fillRect(18+i*55,330,49,14)}
  pic.needsUpdate=true
 }
 function view(t,eye){
  const d=Math.hypot(eye.x-cx,eye.z-cz),seen=d<48;for(const a of art)a.o.visible=seen;turn.visible=d<90;patch.visible=beam.visible=suck.visible=false;if(d>90)return
  const q=cell.tip,j=reach(q.x,q.y,q.z);turn.rotation.y=j.turn;upper.rotation.x=j.upper;fore.rotation.x=j.fore-j.upper;wrist.rotation.x=-j.fore;hand.rotation.y=q.a-j.turn
  if(!seen)return
  for(const {p,o} of art){const [x,y,z,a]=cell.place(p);o.position.set(x,y,z);o.rotation.y=a}
  patch.visible=cell.phase==='sehen';patch.position.x=totes[cell.source][0];patch.position.z=totes[cell.source][1];beam.visible=cell.phase==='scannen';suck.visible=!!cell.held;lamps[0].visible=!cell.halt&&cell.phase!=='wechsel';lamps[1].visible=!cell.halt&&!lamps[0].visible&&t%1<.5;stopLamp.visible=cell.halt&&t%.8<.5
  paint();pose.life=t+2.3;pose.loose=.12;pose.glance=.9;pose(0,-.40,1.09,.16,0,0,0)
 }
 view(0,{x:cx,z:cz});return {cell,step:dt=>cell.step(dt),view,at}
}
