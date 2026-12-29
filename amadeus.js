// Quality control with two driverless pallet trucks, modelled on the AMADEUS classic by
// DS AUTOMOTION (2.21 x 0.95 x 2.36 m, up to 1.8 m/s, support arms below the forks).
// Truck 01 fetches stored pallets for inspection, a roller line carries them past the
// inspector, truck 02 puts them back: released goods on the left, blocked goods into
// the bays marked red. No pallet is ever created or removed.
import * as T from 'three'
import {mobilePose,gait} from './crew.js'

const PI=Math.PI,sides=[-1,1]
// Site coordinates: line and way of truck 01, lane of truck 02, middle of the racking.
export const ZA=-60.6,ZB=-64.2,RZ=-67.6,TABLE=.60
export const levels=[0,1.885]
export const uprights=[9.9,13.2,16.5,19.8],offsets=[.60,1.65,2.70]
// Places of the racking: x, level, blocked bay or not.
export const places=uprights.slice(0,3).flatMap((x,b)=>offsets.flatMap((d,j)=>[0,1].map(k=>({x:x+d,k,red:b===0,id:'14-Q'+(b+1)+'-'+(k+1)+(j+1)}))))
// Stops along the line, the fourth one is the inspection.
export const stops=[21.65,23.1,24.55,27.4,30.6,32.15,33.95],CHECK=3
// The pivot of a truck is the axle of its load wheels, 21 cm ahead of the middle of the load.
const AHEAD=.21,PARK=[8.2,37.7],turnX=36.5,out=19.6
// Fork surface above the pallet's own floor: entering, touching, carrying.
const LOW=.088,TOUCH=.1035,HIGH=.22
const ease=u=>u*u*u*(u*(u*6-15)+10)
export const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}

// Serial shipping container code, 18 digits with its check digit.
export const sscc=n=>{const d='37612345'+String(n).padStart(9,'0'),sum=[...d].reduce((a,c,i)=>a+c*(i%2?1:3),0);return '(00) '+d+(10-sum%10)%10}

export class QualityLoop{
 constructor(){
  this.time=0;this.checked=0;this.aisle=null
  const at=[[6,0],[9,1],[7,2],[12,3],[14,4],[10,5],[17,6],[8,7],[1,8]]
  this.pallets=Array.from({length:11},(_,i)=>({i,place:null,slot:null,truck:null,x:0,go:0,due:i,state:i>8?'offen':'frei',booked:false}))
  for(const [p,i] of at)this.pallets[i].place=places[p]
  this.pallets[8].state='gesperrt';this.pallets[8].due=9
  this.pallets[9].slot=5;this.pallets[9].state='frei';this.pallets[10].slot=2
  for(const p of this.pallets)if(p.slot!==null)p.x=stops[p.slot]
  this.trucks=[0,1].map(n=>({n,x:PARK[n],z:ZA,a:n?-PI/2:PI/2,lift:.2,held:null,steps:[],now:null,pace:0,v:0,spin:0,trips:0,wait:n*2,state:'Lädt',key:''}))
  this.inspector={phase:'warten',t:0,pallet:null}
 }
 // Next pallet for inspection: the one whose last check is longest ago.
 due(){return this.pallets.filter(p=>p.place&&!p.booked).sort((a,b)=>a.due-b.due)[0]}
 free(red){const used=new Set(this.pallets.flatMap(p=>[p.place,p.target]));return places.filter(q=>q.red===red&&!used.has(q))}
 plan(m){
  const go=(key,to,speed,more)=>({key,to,speed,...more}),n=m.n
  if(n===0){
   const line=this.pallets.filter(p=>p.slot!==null).length,p=this.due()
   if(line>4||!p||this.pallets.some(q=>q.slot===0))return m.x>PARK[0]+.01?[go('x',PARK[0],.9)]:null
   const q=p.place,h=levels[q.k];p.booked=true
   return [go('x',q.x,1.15),go('a',PI,.62),go('lift',h+LOW,.24,{need:'aisle'}),go('z',RZ-AHEAD,.62),
    go('lift',h+TOUCH,.05,{then:()=>{p.place=null;p.truck=0;p.state='offen';m.held=p}}),go('lift',h+HIGH,.10),go('z',ZA,.62,{then:()=>{this.aisle=null}}),go('lift',.24,.24),
    go('a',PI/2,.62),go('x',out,.62),go('lift',TABLE+HIGH,.22),go('x',stops[0]+AHEAD,.42),
    go('lift',TABLE+TOUCH,.10,{then:()=>{m.held=null;p.truck=null;p.slot=0;p.x=stops[0];p.go=0;p.booked=false;p.wait=true}}),go('lift',TABLE+LOW,.05),go('x',out,.55,{then:()=>{p.wait=false}}),go('lift',.2,.22)]
  }
  const p=this.pallets.find(p=>p.slot===stops.length-1&&p.x===stops.at(-1)&&!p.booked)
  if(!p)return m.x<PARK[1]-.01?[go('x',PARK[1],.7)]:null
  const list=this.free(p.state==='gesperrt'),q=list[(p.i*5+this.checked*3)%list.length],h=levels[q.k];p.booked=true;p.target=q
  return [go('x',turnX,.7),go('lift',TABLE+LOW,.22),go('x',stops.at(-1)-AHEAD,.42),
   go('lift',TABLE+TOUCH,.05,{then:()=>{p.slot=null;p.truck=1;m.held=p}}),go('lift',TABLE+HIGH,.10),go('x',turnX,.45),go('lift',.24,.22),
   go('a',-PI,.62),go('z',ZB,.7),go('a',-1.5*PI,.62),go('x',q.x,1.2,{need:'aisle'}),go('a',-PI,.62),go('lift',h+HIGH,.24),go('z',RZ-AHEAD,.42),
   go('lift',h+TOUCH,.10,{then:()=>{m.held=null;p.truck=null;p.place=q;p.target=null;p.booked=false;p.due=this.checked+9+(p.state==='gesperrt'?4:0)}}),go('lift',h+LOW,.05),go('z',ZB,.55),
   go('lift',.2,.24),go('a',-PI/2,.62),go('x',turnX,1.25,{then:()=>{this.aisle=null}}),go('a',-PI,.62),go('z',ZA,.7),go('a',-PI/2,.62)]
 }
 // eye: nobody is run over. A truck brakes for people and carries on when the way is clear.
 step(dt,eye){
  this.time+=dt
  for(const m of this.trucks){
   m.v=m.spin=0
   if(m.wait>0){m.wait-=dt;m.pace=0;continue}
   if(m.halt&&!m.now){m.pace=0;m.state='Angehalten';continue}
   if(!m.now){
    if(!m.steps.length){const s=this.plan(m);if(!s){m.wait=1;m.state='Lädt';continue}m.steps=s;m.trips++}
    const s=m.steps[0]
    if(s.need&&this.aisle!==m.n){if(this.aisle!==null){m.state='Wartet auf Gasse';m.pace=0;continue}this.aisle=m.n}
    m.steps.shift();m.now={...s,from:m[s.key],t:0,time:Math.max(.05,Math.abs(s.to-m[s.key])/s.speed*1.35)}
   }
   const q=m.now,stop=m.halt||eye&&q.key!=='lift'&&this.ahead(m,q,eye)
   m.pace=Math.max(0,Math.min(1,m.pace+(stop?-2.4:1.6)*dt));m.state=m.halt?'Angehalten':stop?'Person erkannt':{x:'Fahrt',z:'Fahrt',a:'Drehen',lift:'Hub'}[q.key];m.key=q.key
   const old=m[q.key];q.t=Math.min(q.time,q.t+dt*m.pace);m[q.key]=q.t>=q.time?q.to:q.from+(q.to-q.from)*ease(q.t/q.time)
   const d=(m[q.key]-old)/dt;if(q.key==='a')m.spin=d;else if(q.key!=='lift')m.v=q.key==='x'?d*Math.sin(m.a):d*Math.cos(m.a)
   if(q.t>=q.time){q.then?.();m.now=null}
  }
  this.line(dt);this.inspect(dt)
 }
 ahead(m,q,eye){
  const f=[Math.sin(m.a),Math.cos(m.a)],dx=eye.x-m.x,dz=eye.z-m.z,l=dx*f[0]+dz*f[1],c=Math.abs(dx*f[1]-dz*f[0])
  if(q.key==='a')return Math.hypot(dx,dz)<2.35
  const forward=(q.key==='x'?(q.to-m.x)*f[0]:(q.to-m.z)*f[1])>0
  return c<.85&&(forward?l>-1&&l<2.1:l<0&&l>-3.7)
 }
 line(dt){
  for(let s=stops.length-1;s>=0;s--){
   const p=this.pallets.find(p=>p.slot===s);if(!p)continue
   const next=stops[s+1],taken=this.pallets.some(q=>q.slot===s+1)
   if(p.x<stops[s]){p.go=Math.min(.24,p.go+.3*dt,Math.sqrt(.5*Math.max(1e-4,stops[s]-p.x)));p.x=Math.min(stops[s],p.x+p.go*dt);if(p.x>=stops[s])p.go=0}
   else if(next&&!taken&&!p.wait&&!(s===CHECK&&p.state==='offen'))p.slot=s+1
  }
 }
 inspect(dt){
  const w=this.inspector,p=this.pallets.find(p=>p.slot===CHECK&&p.state==='offen'&&p.x===stops[CHECK])
  w.t+=dt
  if(w.phase==='warten'){if(p){w.pallet=p;w.phase='scannen';w.t=0}}
  else if(w.phase==='scannen'){if(w.t>11){w.phase='erfassen';w.t=0}}
  else if(w.phase==='erfassen'){if(w.t>13){this.checked++;w.phase='kleben';w.t=0}}
  // Every sixth pallet is blocked. Blocked goods are released when they come back.
  else if(w.t>7){const q=w.pallet;q.state=!q.was&&this.checked%6===3&&this.free(true).length>1?'gesperrt':'frei';q.was=q.state==='gesperrt';w.last=q.state;w.pallet=null;w.phase='warten';w.t=0}
 }
}

// The vehicles, for the quality control and for the tour lanes in the annex. A truck has x, z, a, lift, v and
// 'key', the movement it is making.
export function buildStackers(api,trucks){
 const {daylight,box,tube,glow,group,shadow,range,round,texture,plane,K,D,S,Y}=api,dark=0x2c3338,grey=0x59636b,red=0xc8142b,orange=0xd9531e
 // ---- Vehicles. Forks towards +z, the pivot lies in the load wheels.
 const coat=(c,r,coatOf=.5)=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:0,clearcoat:coatOf,clearcoatRoughness:.22});daylight(m);return m}
 const redMat=coat(red,.34),whiteMat=coat(0xd3d7d9,.42),darkMat=coat(0x2a3137,.55,.1),HEEL=-.84
 const profile=(points,x0,x1,bevel=.012,steps=1)=>{
  const s=new T.Shape(points.map(([d,y])=>new T.Vector2(HEEL-d,y))),g=new T.ExtrudeGeometry(s,{depth:x1-x0-2*bevel,steps,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3,curveSegments:8})
  g.rotateY(-PI/2);g.translate(x1-bevel,0,0);return g
 }
 // Nose: bulges forward in plan and draws in towards the top.
 const nose=profile([[.735,.145],[1.0,.145],[1.03,.24],[1.03,.42],[1.005,.68],[.965,.83],[.92,.878],[.855,.888],[.775,.80],[.795,.55]],-.475,.475,.028,10)
 {const a=nose.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),f=Math.max(0,(HEEL-z-.80)/.23);a.setZ(i,z+.075*f*(x/.475)**2);a.setX(i,x*(1-.05*smooth((y-.35)/.55)*f))}nose.computeVertexNormals()}
 const flank=profile([[.29,.145],[.728,.145],[.788,.55],[.768,.80],[.852,.893],[.36,1.245],[.29,1.245]],-.472,.472,.014)
 const tower=profile([[.80,.90],[.46,1.16],[.36,2.05],[.60,2.08]],.14,.462,.012),edge=profile([[.835,.90],[.79,.90],[.595,2.12],[.63,2.12]],.430,.474,.008),wedge=profile([[.475,1.16],[.43,1.19],[.30,2.12],[.40,2.12]],.425,.474,.008),head=profile([[.64,1.99],[.62,2.15],[.31,2.15],[.31,2.05],[.44,1.97]],-.14,.472,.014)
 const font=(str,w,h,c,style)=>texture(w,h,(u,a,b)=>{u.clearRect(0,0,a,b);u.fillStyle=c;u.font=style;u.textAlign='center';u.textBaseline='middle';u.fillText(str,a/2,b*.54,a*.96)})
 const ds=font('DS',256,128,'#e4e7e8','italic 900 124px Arial'),dsRed=font('DS',256,128,'#b5122a','italic 900 124px Arial'),name=font('AUTOMOTION',256,48,'#3a4248','italic 900 38px Arial'),nums=trucks.map(m=>'0'+(m.n+1)).map(n=>font(n,128,64,'#e4e7e8','500 62px Arial')),clear={transparent:true,depthWrite:false}
 // Blade tip: narrower and thinner towards the end, flush on top.
 const tip=new T.BoxGeometry(1,1,1);{const a=tip.attributes.position;for(let i=0;i<a.count;i++)if(a.getZ(i)>0){a.setX(i,a.getX(i)*.6);if(a.getY(i)<0)a.setY(i,.05)}tip.computeVertexNormals()}
 // Lettering and light strips follow the curve of the nose.
 const outline=[[.145,1.0],[.24,1.03],[.42,1.03],[.68,1.005],[.83,.965],[.878,.92]],depthAt=y=>{for(let i=1;i<outline.length;i++)if(y<=outline[i][0]){const [a,b]=outline[i-1],[c,d]=outline[i];return b+(d-b)*(y-a)/(c-a)}return .92}
 const skin=(x,y,w,h,lean=0,lift=.004)=>{
  const g=new T.PlaneGeometry(w,h,14,4),a=g.attributes.position;g.rotateY(PI)
  for(let i=0;i<a.count;i++){const px=x+a.getX(i),py=y+a.getY(i)+lean*a.getX(i),d=depthAt(py),f=Math.max(0,(d-.80)/.23);a.setXYZ(i,px*(1-.05*smooth((py-.35)/.55)*f),py,HEEL-d-lift+.075*f*(px/.475)**2)}
  g.computeVertexNormals();return g
 }
 const printed=t=>{const m=new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});daylight(m);return m}
 const dsMat=printed(ds),numMat=nums.map(printed),lightMat=new T.MeshBasicMaterial({color:new T.Color(4,4,4)}),amberMat=new T.MeshBasicMaterial({color:new T.Color(4,1.5,.15)}),slotMat=new T.MeshStandardMaterial({color:0x14181b,roughness:.4});daylight(slotMat)
 const dsGeo=skin(.02,.655,.40,.20),numGeo=skin(.02,.36,.28,.14),strip=sides.map(s=>[skin(s*.30,.800,.225,.028,s*.16,.002),skin(s*.30,.803,.212,.013,s*.16,.005),skin(s*.30,.792,.212,.006,s*.16,.005)])
 const soft=texture(64,64,u=>{const q=u.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(120,160,255,1)');q.addColorStop(.45,'rgba(50,95,255,.85)');q.addColorStop(1,'rgba(30,70,255,0)');u.clearRect(0,0,64,64);u.fillStyle=q;u.fillRect(0,0,64,64)}),soft2=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),disc=new T.PlaneGeometry(.42,.42).rotateX(-PI/2)
 const cars=trucks.map((m,k)=>{
  const p=group(0,0,0),add=(g,mat)=>{const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;p.add(o);return o}
  add(nose,redMat);add(flank,whiteMat);add(tower,darkMat);add(edge,redMat);add(wedge,redMat);add(head,redMat)
  // Base plate with bumper edge, protective scanners in two corners.
  box(0,.088,HEEL-.52,.945,.095,1.03,dark,p,0,round);box(0,.088,HEEL-1.045,.70,.075,.03,K,p,0,round)
  for(const s of sides){box(s*.420,.165,HEEL-(s>0?.98:.36),.10,.05,.10,K,p,0,round);box(s*.405,.17,HEEL-.045,.085,.07,.08,K,p,0,round);glow(s*.405,.165,HEEL-.0035,.05,.010,.002,0x5a1210,p);glow(s*.478,.088,HEEL-.60,.004,.022,.030,0xeaf4ff,p);glow(s*.17,.088,HEEL-1.062,.05,.018,.004,0xeaf4ff,p)}
  tube(0,.115,HEEL-.62,.23,.09,.23,0xb5642f,p,PI/2);for(const s of sides)tube(s*.36,.065,HEEL-.60,.13,.05,.13,0xb5642f,p,PI/2)
  // Light strips of the nose.
  const flat=(g,mat)=>{const o=new T.Mesh(g,mat);o.receiveShadow=true;p.add(o);return o}
  for(const q of strip)flat(q[0],slotMat);for(const q of strip)flat(q[1],lightMat);const turnLamp=strip.map(q=>flat(q[2],amberMat));flat(dsGeo,dsMat);flat(numGeo,numMat[k])
  box(.02,.225,HEEL-1.022,.080,.056,.02,K,p,0,round);for(const e of [-.09,.09])box(e,.20,HEEL-1.040,.032,.045,.012,0x8f5f3c,p)
  for(const s of sides){plane(dsRed,s*.4735,.33,HEEL-.52,.14,.070,p,s*PI/2,0,clear);plane(name,s*.4735,.275,HEEL-.50,.20,.037,p,s*PI/2,0,clear)
   tube(s*.475,1.02,HEEL-.44,.065,.018,.065,Y,p,0,PI/2);tube(s*.492,1.02,HEEL-.44,.042,.030,.042,0xc01818,p,0,PI/2);tube(s*.474,.84,HEEL-.60,.022,.006,.022,K,p,0,PI/2);box(s*.4735,1.0,HEEL-.62,.004,.006,.30,grey,p,0,undefined,undefined,-.60)}
  // Control panel on the slope: 10 inch touch screen, switches, emergency stop.
  const desk=group(-.10,1.045,HEEL-.638,p);desk.rotation.x=-.622;box(0,.004,-.02,.44,.016,.40,dark,desk,0,round);box(.02,.012,-.07,.245,.006,.165,K,desk);glow(.02,.0155,-.07,.217,.003,.137,0x9cc4d4,desk);box(.02,.018,-.12,.200,.002,.022,red,desk);for(let i=0;i<3;i++)box(-.045+i*.065,.018,-.05,.052,.002,.045,[0x2c9a57,0x355a7d,0x355a7d][i],desk)
  for(let i=0;i<4;i++)tube(-.05+i*.045,.02,.09,.022,.018,.022,[0x2c9a57,S,0x2c9a57,S][i],desk);tube(-.155,.02,.08,.045,.012,.045,Y,desk);tube(-.155,.036,.08,.032,.025,.032,0xc01818,desk)
  plane(nums[k],.285,1.80,HEEL-.6605,.19,.095,p,PI,.158,clear)
  box(.166,2.068,HEEL-.6355,.56,.118,.012,D,p,0,round,undefined,.124);for(const x of [-.03,.36])box(x,2.068,HEEL-.643,.085,.030,.006,K,p,0,round,undefined,.124);for(const x of [-.03,.36])glow(x,2.068,HEEL-.6465,.060,.014,.004,0xeaf4ff,p)
  // Navigation scanner on top, camera and horn below the head.
  tube(.12,2.165,HEEL-.47,.20,.018,.20,K,p);for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])tube(.12+a*.06,2.185,HEEL-.47+b*.06,.014,.03,.014,S,p);tube(.12,2.245,HEEL-.47,.125,.10,.125,dark,p);tube(.12,2.320,HEEL-.47,.108,.052,.108,K,p);tube(.12,2.354,HEEL-.47,.085,.018,.085,dark,p)
  tube(-.08,2.172,HEEL-.42,.055,.05,.055,K,p);for(const x of [-.02,.12,.27])box(x,1.990,HEEL-.52,.075,.05,.05,K,p,0,round);glow(-.02,1.985,HEEL-.547,.026,.026,.004,0xa9d8ff,p)
  // Duplex mast: outer frame, inner frame, chains, lift cylinder.
  const inner=group(0,0,0,p),fork=group(0,0,0,p)
  for(const s of sides){box(s*.315,1.09,HEEL-.185,.075,1.98,.13,dark,p);box(s*.305,1.09,HEEL-.112,.11,1.98,.018,dark,p);box(s*.245,1.10,HEEL-.155,.05,1.94,.09,grey,inner);tube(s*.075,1.15,HEEL-.12,.012,1.75,.012,K,inner)}
  for(const y of [.24,1.30,2.06])box(0,y,HEEL-.235,.70,.08,.03,dark,p);for(const y of [.20,2.04])box(0,y,HEEL-.155,.45,.06,.05,grey,inner);tube(0,1.0,HEEL-.18,.055,1.6,.055,S,inner);tube(0,.62,HEEL-.18,.085,.95,.085,dark,p)
  for(const s of sides){tube(s*.32,2.115,HEEL-.18,.055,.012,.055,S,p,PI/2);box(s*.40,.45,HEEL-.17,.10,.62,.16,dark,p,0,round)}
  // Fork carriage. The forks are caps over the support arms.
  box(0,.28,HEEL-.045,.60,.36,.05,dark,fork);box(0,.50,HEEL-.045,.52,.06,.045,dark,fork)
  for(const s of sides){box(s*.21,.13,HEEL-.012,.17,.24,.045,dark,fork);box(s*.21,-.014,HEEL+.49,.165,.026,1.02,dark,fork);for(const e of sides)box(s*.21+e*.077,-.026,HEEL+.49,.011,.05,1.02,dark,fork);box(s*.21,-.014,HEEL+1.095,.165,.026,.19,dark,fork,0,tip)
   box(s*.21,.052,HEEL+.37,.115,.034,.74,dark,p);for(const e of sides)box(s*.21+e*.052,.050,.005,.012,.050,.25,dark,p,0,round);box(s*.21,.050,.120,.10,.044,.02,dark,p,0,round);for(const z of [-.045,.055])tube(s*.21,.041,z,.080,.080,.080,0xb5642f,p,PI/2)}
  const spot=new T.Mesh(disc,soft2);spot.position.y=.014;spot.renderOrder=4;p.add(spot)
  shadow(0,HEEL-.52,1.5,1.7,p);shadow(0,-.2,.9,1.6,p)
  return {m,p,inner,fork,turnLamp,spot}
 })
 // 'lit': the blue spot on the floor may be shown.
 function show(c,t,lit=true){
  const {m}=c;c.p.position.set(m.x,m.y||0,m.z);c.p.rotation.y=m.a;c.fork.position.y=m.lift;c.inner.position.y=Math.max(0,m.lift-1.42)
  const turning=m.key==='a'&&m.now;for(const o of c.turnLamp)o.visible=(!!turning||!!m.halt)&&t%.8<.4
  const far=m.v<-.05?HEEL-3.1:2.4;c.spot.position.z=far;c.spot.visible=Math.abs(m.v)>.05&&(lit===true||lit(m.x+Math.sin(m.a)*far,m.z+Math.cos(m.a)*far))
 }
 return {cars,show}
}

export function buildAmadeus(api){
 const {goods,scene,daylight,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,texture,plane,pallet,employee,displayBack,K,D,W,S,Y}=api
 const flow=new QualityLoop(),dark=0x2c3338,grey=0x59636b,red=0xc8142b,blue=0x274f78,orange=0xd9531e,zinc=0xa9b0b3
 // Safety markings are renewed and show no wear.
 const mark=(x,z,w,d,c=Y,ry=0)=>box(x,.0065,z,w,.003,d,c,scene,0,undefined,undefined,0,ry)
 // ---- Racking: three bays, two levels, the first bay for blocked goods.
 for(const x of uprights){
  for(const e of sides){box(x,1.85,RZ+e*.50,.09,3.7,.07,blue);box(x,.008,RZ+e*.50,.15,.016,.13,S)}
  for(let i=0;i<5;i++){box(x,.35+i*.75,RZ,.03,.03,.96,blue);if(i<4)box(x,.72+i*.75,RZ,.025,.035,1.2,blue,scene,0,undefined,undefined,(i%2?1:-1)*.66)}
  box(x,.22,RZ+.62,.16,.44,.05,Y,scene,0,round);box(x,.22,RZ+.647,.165,.09,.006,K)
 }
 uprights.slice(0,3).forEach((x,b)=>{
  const mid=x+1.65,c=b?0x1d7a4c:0xb3261f
  for(const e of sides){box(mid,levels[1]-.075,RZ+e*.50,3.21,.12,.05,b?orange:0xb3261f);box(mid,3.50,RZ+e*.50,3.21,.10,.04,blue)}
  for(const d of offsets)for(const e of [-.28,.28])box(x+d+e,levels[1]-.03,RZ,.05,.03,.96,zinc)
  box(mid,3.52,RZ+.54,2.7,.36,.03,c,scene,0,round);sign(b?'QS  FREIGEGEBEN':'QS  GESPERRT',mid,3.52,RZ+.557,2.5,.28,scene,0,b?'#1d7a4c':'#b3261f','#ffffff')
  for(const [e,str] of [[-1,'FACHLAST  3000 kg'],[1,'FELDLAST  6000 kg']])sign(str,mid+e*.525,levels[1]-.075,RZ+.5265,.60,.07,scene,0,'#ffd400','#14181b')
  offsets.forEach((d,j)=>{for(const k of [0,1])sign('14-Q'+(b+1)+'-'+(k+1)+(j+1),x+d,k?levels[1]-.075:.013,k?RZ+.5268:RZ+.78,k?.28:.42,k?.075:.12,scene,0,'#ffffff','#15191f',k?0:-PI/2)})
  mark(mid,RZ+.70,3.0,.06,c)
 })
 solid((uprights[0]+uprights[3])/2,RZ,10.05,1.2);shadow((uprights[0]+uprights[3])/2,RZ,11.1,2.6)
 // ---- Roller line between two transfer tables. At the tables the pallet lies on two
 // chains, so that forks and support arms find room between the legs.
 const x0=stops[0]-.585,x1=stops.at(-1)+.585,a0=x0+1.25,a1=x1-1.25,len=a1-a0,mid=(x0+x1)/2
 for(const e of sides){box((a0+a1)/2,TABLE-.06,ZA+e*.50,len,.15,.05,zinc);box((a0+a1)/2,TABLE+.10,ZA+e*.53,len-.4,.035,.03,Y)
  for(let x=a0+.25;x<a1;x+=1.52){box(x,.26,ZA+e*.48,.07,.52,.06,grey);box(x,.008,ZA+e*.48,.15,.016,.14,S);box(x,TABLE+.05,ZA+e*.53,.03,.10,.03,zinc)}
  for(const x of [x0+.625,x1-.625]){box(x,TABLE-.055,ZA+e*.411,1.25,.09,.07,zinc);box(x,TABLE-.006,ZA+e*.411,1.23,.012,.035,K);for(const f of sides){box(x+f*.54,.27,ZA+e*.47,.07,.54,.06,grey);box(x+f*.54,.008,ZA+e*.47,.15,.016,.14,S);box(x+f*.54,TABLE-.12,ZA+e*.44,.06,.05,.12,grey)}
   // Funnel plates guide the pallet.
   box(x,TABLE+.07,ZA+e*.50,1.1,.10,.012,Y)}
 }
 range(70);for(let x=a0+.06;x<a1;x+=.121)tube(x,TABLE-.030,ZA,.06,.93,.06,S,scene,0,PI/2);range(300)
 box((a0+a1)/2,.34,ZA-.44,len*.96,.05,.05,grey);for(let i=0;i<4;i++)box(stops[i+1]+.2,TABLE-.20,ZA-.40,.34,.16,.20,0x355a7d,scene,0,round)
 solid(mid,ZA,x1-x0,1.12);shadow(mid,ZA,x1-x0+1,2.1)
 for(const [x,str,s] of [[x0+.625,'ANNAHME',1],[x1-.625,'ABHOLUNG',1]])sign(str,x,TABLE-.055,ZA+.4475,.62,.07,scene,0,'#ffd400','#15191f')
 // Light barriers at every stop, lamps show occupied places.
 const lamps=stops.map(x=>{box(x+.55,TABLE+.17,ZA+.56,.05,.10,.05,K);const l=group(x+.55,TABLE+.235,ZA+.56);glow(0,0,0,.035,.03,.035,0x41ffc3,l);return l})
 // ---- Inspection gate: portal with dimensioning bars, camera, scale and result lamps.
 const cx=stops[CHECK]
 for(const x of [cx-.92,cx+.92]){for(const e of sides){box(x,1.35,ZA+e*.68,.09,2.7,.09,W);box(x,.01,ZA+e*.68,.20,.02,.20,S)};box(x,2.66,ZA,.09,.09,1.45,W)}
 for(const e of sides)box(cx,2.66,ZA+e*.68,1.75,.09,.09,W);box(cx,2.52,ZA,.34,.16,.22,D,scene,0,round);glow(cx,2.435,ZA,.18,.008,.10,0xe9f4ff)
 for(const e of sides){box(cx-.92,1.35,ZA+e*.62,.05,1.4,.03,K);glow(cx-.92,1.35,ZA+e*.601,.018,1.3,.006,0xb01818)}
 box(cx,2.92,ZA+.70,2.3,.36,.05,blue,scene,0,round);sign('QUALITÄTSPRÜFUNG',cx,2.92,ZA+.729,2.1,.26,scene,0,'#274f78','#ffffff');sign('QUALITÄTSPRÜFUNG',cx,2.92,ZA+.671,2.1,.26,scene,PI,'#274f78','#ffffff')
 box(cx,TABLE-.17,ZA,1.5,.07,.9,D);sign('WAAGE  3000 kg',cx,TABLE-.06,ZA+.527,.60,.07,scene,0,'#f3f3ee','#1c2328')
 tube(cx+.92,2.80,ZA-.68,.06,.18,.06,K);const good=group(cx+.92,2.94,ZA-.68),bad=group(cx+.92,3.05,ZA-.68);tube(cx+.92,2.94,ZA-.68,.075,.10,.075,0x1d5c3c);tube(cx+.92,3.05,ZA-.68,.075,.10,.075,0x6b1a16);glow(0,0,0,.078,.095,.078,0x3cff9a,good);glow(0,0,0,.078,.095,.078,0xff3a28,bad)
 // Desk with screen, label printer and tray for samples.
 const dx=cx+2.05,dz=-58.62
 box(dx,.93,dz,1.5,.04,.70,0xd9c39a);for(const e of sides){box(dx+e*.68,.46,dz,.05,.92,.60,grey);box(dx+e*.68,.012,dz,.06,.024,.68,K)}box(dx,.55,dz+.30,1.32,.5,.02,grey)
 tube(dx-.25,1.05,dz+.18,.04,.22,.04,K);box(dx-.25,1.34,dz+.17,.62,.38,.035,K,scene,0,round);box(dx-.25,.962,dz-.10,.44,.022,.15,K,scene,0,round);box(dx+.06,.965,dz-.10,.06,.03,.10,K,scene,0,round)
 box(dx+.38,1.03,dz+.10,.24,.17,.28,0xdfe2df,scene,0,round);box(dx+.38,1.01,dz-.05,.13,.006,.08,0xffffff);box(dx+.38,1.05,dz-.042,.16,.014,.006,K)
 box(dx+.38,1.03,dz-.043,.20,.13,.012,D);tube(dx+.38,1.145,dz+.12,.10,.16,.10,W,scene,PI/2);{const c=0x2f5f8c;box(dx+.61,.957,dz-.16,.20,.01,.28,c);for(const e of sides){box(dx+.61+e*.097,.985,dz-.16,.008,.06,.28,c);box(dx+.61,.985,dz-.16+e*.137,.20,.06,.008,c)}box(dx+.58,.985,dz-.10,.09,.045,.07,0xc9a274,scene,0,undefined,undefined,0,.3);box(dx+.64,.98,dz-.21,.06,.035,.10,0xf0f0ec,scene,0,undefined,undefined,0,-.2)};box(dx,1.66,dz+.33,1.5,.03,.03,grey);for(const e of sides)box(dx+e*.72,1.30,dz+.33,.03,.72,.03,grey);glow(dx,1.635,dz+.20,1.1,.012,.05,0xfff4e0);box(dx,1.655,dz+.20,1.2,.03,.09,W)
 for(const [i,str,bg] of [[.3,'FREI','#1d7a4c'],[1.7,'GESPERRT','#b3261f']]){box(dx-.48+i*.48,1.765,dz+.33,.36,.18,.012,W);for(const e of sides)sign(str,dx-.48+i*.48,1.765,dz+.33+e*.0075,.32,.12,scene,e>0?0:PI,bg,'#ffffff')}
 sign('QS  ·  PRÜFPLATZ 1',dx,.60,dz+.312,1.0,.15,scene,0,'#274f78','#ffffff');sign('Muster und Reklamationen bitte hier abgeben',dx,.44,dz+.312,1.0,.07,scene,0,'#f3f3ee','#1c2328');displayBack(dx-.25,1.34,dz+.1885,.56,.32,1)
 solid(dx,dz,1.6,.8);shadow(dx,dz,2.2,1.5)
 // Screen: state of the pallet at the gate. Redrawn only when something changes.
 let screen='';const pic=texture(512,312,()=>{}),show=plane(pic,dx-.25,1.34,dz+.1515,.585,.345,scene,PI)
 function paintScreen(){
  const w=flow.inspector,p=w.pallet,text=[p?sscc(41207+p.i*389):'Warte auf Palette',p?{scannen:'Wiederholprüfung · Scan',erfassen:'Masse · Gewicht · Menge',kleben:'Etikett drucken'}[w.phase]:'Letztes Ergebnis:  '+(w.last||'–'),'Heute geprüft   '+(18+flow.checked),'Gesperrt im Regal   '+flow.pallets.filter(p=>p.place&&p.state==='gesperrt').length]
  const key=text.join();if(key===screen||!pic.image?.getContext)return;screen=key
  const u=pic.image.getContext('2d');u.fillStyle='#0f1f2b';u.fillRect(0,0,512,312);u.fillStyle='#ffe000';u.fillRect(0,0,512,44);u.fillStyle='#14202a';u.font='bold 26px Arial';u.fillText('QS  ·  PRÜFPLATZ 1',18,31)
  u.fillStyle='#fff';u.font='bold 30px Arial';u.fillText(text[0],18,96);u.font='26px Arial';u.fillStyle='#a9c0cf';for(let i=1;i<4;i++)u.fillText(text[i],18,96+i*48)
  const n=p?{scannen:1,erfassen:2,kleben:3}[w.phase]:0;for(let i=0;i<3;i++){u.fillStyle=i<n?'#35c79c':'#27414f';u.fillRect(18+i*160,268,148,22)}
  pic.needsUpdate=true
 }
 // ---- Way markings and chargers.
 for(const e of sides)mark((9+turnX-2)/2,ZB+e*.74,turnX-2-9,.05)
 mark((9+20.4)/2,ZA-.72,11.4,.05)
 for(const [x0,x1,z0] of [[8.9,20.4,ZA-.72],[34.75,39.2,ZB-.74]]){
  const z1=-58.42,w=x1-x0;mark((x0+x1)/2,z1,w,.10);for(const x of [x0,x1])mark(x,(z0+z1)/2,.10,z1-z0)
  for(let x=x0+.45;x<x1-.3;x+=.62)mark(x,z1-.27,.09,.46,Y,.62)
  sign('WENDEBEREICH FTF  ·  NICHT BETRETEN',(x0+x1)/2,.013,z1+.27,Math.min(5,w),.26,scene,0,'transparent','#ffd400',-PI/2)
 }
 // Warning signs and emergency stops.
 const warn=texture(384,512,(u,w,h)=>{u.fillStyle='#f4f5f2';u.fillRect(0,0,w,h);u.fillStyle='#14181b';u.beginPath();u.moveTo(192,28);u.lineTo(356,308);u.lineTo(28,308);u.closePath();u.fill();u.fillStyle='#ffd400';u.beginPath();u.moveTo(192,66);u.lineTo(322,290);u.lineTo(62,290);u.closePath();u.fill()
  u.fillStyle='#14181b';u.fillRect(150,214,56,42);u.fillRect(158,176,10,40);u.fillRect(158,170,44,9);u.fillRect(196,176,9,40);u.fillRect(214,150,9,112);u.fillRect(214,254,54,9);u.fillRect(228,216,36,34);for(const x of [162,196]){u.beginPath();u.arc(x,262,12,0,7);u.fill()}
  u.textAlign='center';u.font='bold 46px Arial';u.fillText('ACHTUNG  FTF',192,376,350);u.font='bold 32px Arial';u.fillText('Fahrweg freihalten',192,430,350);u.fillText('Fahrzeug hat Vortritt',192,474,350)})
 for(const x of [21.35,34.3]){const z=-58.25;tube(x,.95,z,.05,1.9,.05,grey);tube(x,.02,z,.40,.04,.40,D);box(x,1.62,z+.035,.45,.60,.015,W);plane(warn,x,1.62,z+.0440,.43,.573);box(x,1.62,z-.035,.45,.60,.015,W);plane(warn,x,1.62,z-.0440,.43,.573,scene,PI);solid(x,z,.36,.36);shadow(x,z,.7,.7)}
 for(const [x,y,z] of [[x0+1.35,TABLE+.02,ZA+.575],[x1-1.35,TABLE+.02,ZA+.575],[cx+2.05-.66,.80,-58.98]]){box(x,y,z,.09,.12,.07,Y,scene,0,round);tube(x,y,z+(z>-60?-.045:.045),.045,.03,.045,0xc01818,scene,0,PI/2)}
 sign('FAHRERLOSE TRANSPORTFAHRZEUGE',26.5,.013,ZB,5.2,.34,scene,0,'transparent','#ffd400',-PI/2);sign('FAHRERLOSE TRANSPORTFAHRZEUGE',14.2,.013,ZA+.02,4.6,.30,scene,0,'transparent','#ffd400',-PI/2);
 const chargers=[[PARK[0]-2.155,-1],[PARK[1]+2.155,1]].map(([x,s],n)=>{
  box(x+s*.02,.66,ZA,.26,1.20,.56,0x3a434a,scene,0,round);box(x+s*.02,1.275,ZA,.27,.05,.57,Y,scene,0,round);box(x+s*.05,.025,ZA,.40,.05,.70,D);for(const e of sides){for(let i=0;i<5;i++)box(x+s*.02,.36+i*.05,ZA+e*.281,.16,.018,.004,K);sign('LADESTATION',x+s*.02,1.05,ZA+e*.2825,.22,.05,scene,e>0?0:PI,'#ffd400','#15191f');box(x-s*.55,.05,ZA+e*.66,1.3,.10,.09,Y,scene,0,round)};box(x+s*.153,.75,ZA,.012,.72,.40,0x59636b);box(x-s*.16,.20,ZA,.14,.16,.40,K,scene,0,round);for(const e of [-.09,.09])box(x-s*.235,.20,ZA+e,.03,.04,.12,0xb87333);box(x-s*.113,1.05,ZA,.012,.22,.34,K)
  const l=group(x-s*.121,1.05,ZA);glow(0,.05,0,.004,.03,.24,0x35ff9a,l);sign('FTF  0'+(n+1),x-s*.1145,.76,ZA,.36,.11,scene,-s*PI/2,'#274f78','#ffffff');sign('⚡',x-s*.1145,.50,ZA,.18,.18,scene,-s*PI/2,'#ffd400','#15191f');solid(x,ZA,.5,.75);shadow(x,ZA,1.1,1.4);return l})
 const fleet=buildStackers(api,flow.trucks),cars=fleet.cars
 // ---- Pallets with their status label at both ends.
 const kinds=['wrapped','white','sacks','appliance']
 const loads=flow.pallets.map(q=>{
  const g=group(0,0,0),k=goods.pick(q.i+5,3,7,[kinds[q.i%4]]);pallet(0,0,0,0,g);goods.put({...k,light:k.geometry},0,.168,0,g)
  const tag=(c)=>{const t=group(0,0,0,g);range(70);for(const e of sides){box(e*.604,.070,.30,.004,.075,.13,W,t);box(e*.6065,.070,.30,.003,.050,.11,c,t)}for(const e of sides){box(.30*e,.070,e*.484,.13,.075,.004,W,t);box(.30*e,.070,e*.4865,.11,.050,.003,c,t)}range(300);return t}
  return {q,g,free:tag(0x1d9a5b),stop:tag(0xc01f1a),open:tag(0xe0a81c)}
 })
 // ---- Inspector: in front of the pallet with the scanner, then at the desk.
 const man=group(cx,0,ZA+1.14),pose=mobilePose(employee(man,6,undefined,true),false),tool=group(0,1.02,-.37,man),w={x:cx-.1,z:ZA+1.14,a:0,v:0,step:0,stride:0,busy:0}
 range(40);box(0,0,0,.075,.03,.17,Y,tool,0,round);box(0,.017,.01,.06,.004,.10,K,tool);glow(0,.020,-.01,.05,.002,.06,0x9fe8d0,tool);range(300);shadow(0,0,.9,.8,man)
 function walk(dt){
  const f=flow.inspector,desk=f.phase==='erfassen'||f.phase==='warten',tx=desk?dx-.12:f.phase==='kleben'?cx+.30:cx-.45+.9*smooth((f.t-2)/7),tz=desk?dz-.62:ZA+1.02
  const ddx=tx-w.x,ddz=tz-w.z,d=Math.hypot(ddx,ddz),far=d>.12;w.there=!far
  const face=far?Math.atan2(-ddx,-ddz):desk?PI:0,off=face-w.a-2*PI*Math.round((face-w.a)/(2*PI))
  const want=far&&Math.abs(off)>1?0:Math.min(1.1,Math.sqrt(3*d));w.v+=Math.max(-3*dt,Math.min(2.2*dt,want-w.v))
  const ds=Math.min(d,w.v*dt);if(d>1e-6){w.x+=ddx/d*ds;w.z+=ddz/d*ds}
  const r=Math.sign(off)*Math.min(3,Math.sqrt(9*Math.abs(off)));w.a+=Math.abs(off)<Math.abs(r*dt)?off:r*dt
  w.step+=ds*gait/Math.max(.35,w.stride)+(Math.abs(off)>.06?dt*4.5:0);const s=Math.max(Math.min(1,w.v/1.05),Math.abs(off)>.06?.3:0);w.stride+=Math.max(-4*dt,Math.min(4*dt,s-w.stride))
  w.busy+=Math.max(-2*dt,Math.min(2*dt,(w.there&&Math.abs(off)<.1&&f.phase!=='warten'?1:0)-w.busy))
 }
 function step(dt,eye){flow.step(dt,eye);walk(dt)}
 function view(t,eye){
  const cam2=(x,z)=>(x-eye.x)**2+(z-eye.z)**2
  for(const c of cars){
   const {m}=c,seen=cam2(m.x,m.z)<95**2;c.p.visible=seen;if(!seen)continue
   const home=!m.now&&!m.steps.length;fleet.show(c,t,(sx,sz)=>!(Math.abs(sz-ZA)<.8&&sx>x0-.3&&sx<x1+.3)&&sz>RZ+.75)
   chargers[m.n].visible=home&&t%2<1.3
  }
  for(const l of loads){
   const q=l.q
   if(q.truck!==null){const m=flow.trucks[q.truck];l.g.position.set(m.x-Math.sin(m.a)*AHEAD,m.lift-TOUCH,m.z-Math.cos(m.a)*AHEAD);l.g.rotation.y=m.a+PI/2}
   else if(q.slot!==null){l.g.position.set(q.x,TABLE,ZA);l.g.rotation.y=0}
   else{l.g.position.set(q.place.x,levels[q.place.k],RZ);l.g.rotation.y=PI/2}
   l.free.visible=q.state==='frei';l.stop.visible=q.state==='gesperrt';l.open.visible=q.state==='offen'
  }
  const f=flow.inspector,near=cam2(cx,ZA)<60**2;good.visible=f.phase==='warten'&&f.last==='frei'&&f.t<9;bad.visible=f.phase==='warten'&&f.last==='gesperrt'&&f.t<9
  stops.forEach((x,i)=>lamps[i].visible=flow.pallets.some(p=>p.slot===i&&p.x===x))
  if(!near)return
  paintScreen()
  man.position.set(w.x,0,w.z);man.rotation.y=w.a
  const b=smooth(w.busy),scan=f.phase==='scannen'||f.phase==='kleben';pose.life=t+4;pose.loose=1-b;pose.glance=1-.8*b
  const y=scan?1.06+.22*b*Math.sin(t*1.1):1.03;tool.visible=scan&&b>.5
  if(scan)pose(0,-.36,y,.055,w.step,w.stride,0);else pose(0,-.40,y,.16,w.step,w.stride,0)
  tool.position.set(0,y+.035,-.385)
 }
 const near=(x,z,r)=>flow.trucks.some(m=>[-1.55,-1.05,-.5,.05].some(d=>Math.hypot(x-m.x-Math.sin(m.a)*d,z-m.z-Math.cos(m.a)*d)<r))
 view(0,{x:0,z:0})
 return {flow,trucks:flow.trucks,step,view,near,blocked:(x,z)=>near(x,z,.78)||Math.hypot(x-w.x,z-w.z)<.45}
}
