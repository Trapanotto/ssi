// Two helpers on their rounds: a municipal vehicle that sweeps the west yard, or clears
// snow when it falls, and a drone that counts the pallets of the reserve racks by night
// and day. Both follow fixed tracks and are functions of time and distance.
import * as T from 'three'
import {day} from './daytime.js'
import {mobilePose} from './crew.js'

const PI=Math.PI,sides=[-1,1]
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// Oval between the two lanes of the yard: place and heading at distance s.
export const oval={xa:-117.4,xb:-123.2,z0:-140,z1:-18}
const r=(oval.xa-oval.xb)/2,len=oval.z1-oval.z0,bow=PI*r
export const round_=2*len+2*bow
export function place(s){
 s=((s%round_)+round_)%round_
 if(s<len)return [oval.xa,oval.z1-s,0]
 s-=len;if(s<bow){const a=s/r;return [oval.xa-r+r*Math.cos(a),oval.z0-r*Math.sin(a),a]}
 s-=bow;if(s<len)return [oval.xb,oval.z0+s,PI]
 s-=len;const a=s/r;return [oval.xb+r-r*Math.cos(a),oval.z1+r*Math.sin(a),PI+a]
}
// Flight of the drone: take off, row by row past the pallets, back to its pad.
const pad=[57.6,1.02,60.9],face=60.45
// Rows at the height of the beams, where the labels of the places are.
const beams=[1.811,3.684,5.557]
export const rows=beams.map(y=>y+.06)
const stopsX=[53.475,52.125,50.675,49.325,47.875,46.525,43.475,42.125,40.675,39.325,37.875,36.525]
export const flight=(()=>{
 const p=[{at:[pad[0],pad[1],pad[2]],hold:26},{at:[pad[0],2.4,pad[2]],hold:.8},{at:[57.3,2.4,60.12],hold:.1},{at:[55.0,rows[0]+.3,60.12],hold:.3}]
 rows.forEach((y,k)=>{for(const x of k%2?[...stopsX].reverse():stopsX)p.push({at:[x,y,face],hold:1.1,scan:true})})
 p.push({at:[36.4,rows[2]+.5,60.4],hold:.2},{at:[55.0,rows[2]+.5,60.12],hold:.2},{at:[57.3,2.7,60.12],hold:.1},{at:[pad[0],2.6,pad[2]],hold:1.2})
 let t=0;for(let i=0;i<p.length;i++){const q=p[i],n=p[(i+1)%p.length];q.t0=t;t+=q.hold;q.t1=t;const d=Math.hypot(...q.at.map((v,j)=>v-n.at[j]));q.go=Math.max(.7,d/1.35*1.25);t+=q.go}
 return {points:p,time:t}
})()
export function drone(t){
 const {points:p,time}=flight;t=((t%time)+time)%time
 let i=0;while(i<p.length-1&&p[i+1].t0<=t)i++
 const q=p[i],n=p[(i+1)%p.length],u=smooth((t-q.t1)/q.go)
 return {at:q.at.map((v,j)=>v+(n.at[j]-v)*u),scan:!!q.scan&&t<q.t1,parked:i===0&&t<q.t1-1.4,busy:i!==0||t>q.t1-1.4,u:t>q.t1?(t-q.t1)/q.go:0,dx:n.at[0]-q.at[0]}
}

export function buildService(api){
 const {scene,box,tube,glow,group,sign,line,solid,shadow,range,round,cube,cyl,paint,labelMat,finishOf,employee,machine,daylight,texture,plane,K,D,W,S,Y}=api
 const orange=0xe0701a,dark=0x272d32,grey=0x7d878c,ground=-1.196
 // ---- Municipal vehicle, nose towards -z. Cab floor at .58 m, seat 42 cm above it.
 const g=group(0,ground,0),glass=new T.MeshPhysicalMaterial({color:0x55666e,metalness:0,roughness:.04,opacity:.13,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.5});daylight(glass)
 box(0,.45,.15,.80,.18,3.7,dark,g,0,round);box(0,.565,-1.20,1.38,.04,1.30,dark,g);box(0,.77,-1.87,1.42,.42,.10,orange,g,0,round);box(0,.56,-1.95,1.40,.20,.14,dark,g,0,round);box(0,.82,-.54,1.40,.52,.05,dark,g)
 box(0,.84,-1.925,.62,.10,.012,K,g);for(let i=0;i<4;i++)box(0,.81+i*.02,-1.932,.60,.006,.008,grey,g)
 for(const s of sides){
  // Door with sill, gap, handle and hinges; pillar, mirror on two arms.
  box(s*.70,.90,-1.24,.05,.17,1.16,orange,g,0,round);box(s*.727,.90,-.645,.004,.17,.012,K,g);box(s*.732,.945,-.76,.018,.03,.13,K,g);for(const y of [.86,.95])box(s*.73,y,-1.80,.02,.03,.05,K,g)
  box(s*.70,1.57,-1.80,.06,1.24,.07,orange,g,0,cube,paint,.165);box(s*.70,1.55,-.58,.07,1.24,.09,orange,g);box(s*.70,2.13,-1.15,.05,.05,1.10,orange,g)
  box(s*.88,1.58,-1.84,.05,.34,.20,K,g,0,round);for(const y of [1.46,1.70])box(s*.79,y,-1.79,.18,.02,.02,K,g)
  // Lamps in housings, rear lamps on the tailgate.
  box(s*.52,.79,-1.925,.30,.17,.03,K,g,0,round);box(s*.52,.79,-1.940,.25,.125,.008,0xb9c2c7,g);glow(s*.49,.79,-1.946,.10,.09,.008,0xfff4dc,g);glow(s*.62,.79,-1.946,.05,.09,.008,0xffa030,g)
  box(s*.60,.90,1.935,.15,.30,.03,K,g);glow(s*.60,.97,1.953,.11,.10,.012,0xa01a12,g);glow(s*.60,.85,1.953,.11,.07,.012,0xffa030,g)
  // Curved mudguards.
  for(const z of [-1.20,1.0])for(let i=-3;i<=3;i++){const a=i*.36;if(z<0&&i===0||Math.abs(i)<4)box(s*.61,.36+.425*Math.cos(a),z+.425*Math.sin(a),.29,.022,.165,dark,g,0,cube,paint,a)}
 }
 box(0,2.20,-1.16,1.50,.09,1.42,orange,g,0,round);box(0,1.50,-.53,1.38,.98,.03,dark,g)
 const pane=(...q)=>{const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(q.flat(),3));h.setIndex([0,1,2,0,2,3]);h.computeVertexNormals();g.add(new T.Mesh(h,glass))}
 pane([-.67,.98,-1.90],[.67,.98,-1.90],[.67,2.15,-1.705],[-.67,2.15,-1.705]);for(const s of sides)pane([s*.71,.98,-1.87],[s*.71,.98,-.62],[s*.71,2.12,-.62],[s*.71,2.12,-1.68])
 box(.18,1.22,-1.885,.018,.62,.012,K,g,.5,cube,paint,.165);box(.03,.97,-1.925,.05,.04,.04,K,g)
 // Seat, dashboard with display, steering column.
 box(0,.77,-.86,.40,.30,.42,K,g,0,round);box(0,.955,-.88,.50,.10,.48,0x2c3237,g,0,round);box(0,1.32,-.66,.48,.66,.10,0x2c3237,g,0,round)
 box(0,1.06,-1.76,1.30,.18,.22,dark,g,0,round);tube(0,1.21,-1.42,.05,.40,.05,K,g,0,.47);box(0,1.05,-1.56,.16,.12,.24,K,g,0,round);box(.38,1.24,-1.60,.24,.17,.03,K,g,0,round);glow(.38,1.24,-1.583,.20,.13,.004,0x3f7f9c,g)
 // Hopper with tipping joint, tank, exhaust, warning marks.
 box(0,1.18,.80,1.40,1.04,2.16,0xe7e8e4,g,0,round);box(0,1.73,.80,1.30,.08,2.02,grey,g,0,round);box(0,1.18,1.90,1.34,.90,.05,orange,g,0,round);for(const s of sides){box(s*.706,1.24,.80,.012,.20,1.9,orange,g);sign('HOFDIENST',s*.716,1.24,.80,1.1,.16,g,s*PI/2,'#e0701a','#ffffff');for(const z of [-.18,.34,1.26,1.78])box(s*.702,1.16,z,.02,.88,.035,0xd3d5d1,g)}
 for(let i=0;i<8;i++)box(-.60+i*.172,.59,1.985,.172,.12,.02,i%2?0xf2f2ee:0xc8261c,g);box(0,.56,1.96,1.40,.05,.05,dark,g);tube(.62,1.75,-.40,.07,.9,.07,grey,g)
 const wheels=[];for(const s of sides)for(const z of [-1.20,1.0]){const w=group(s*.60,.36,z,g);tube(0,0,0,.71,.20,.71,0x1a1c1e,w,PI/2);tube(0,0,0,.65,.25,.65,0x1f2224,w,PI/2);tube(s*.012,0,0,.42,.235,.42,0xc6cacb,w,PI/2);tube(s*.014,0,0,.34,.235,.34,0x55595c,w,PI/2);tube(s*.016,0,0,.17,.25,.17,0xc6cacb,w,PI/2);for(let i=0;i<5;i++)tube(s*.139,.057*Math.cos(i*1.257),.057*Math.sin(i*1.257),.02,.02,.02,dark,w,PI/2)
  range(45);for(let i=0;i<22;i++){const a=i/22*2*PI;box((i%2?1:-1)*.055,.355*Math.cos(a),.355*Math.sin(a),.10,.018,.052,0x1a1c1e,w,0,cube,paint,a)}range(300);wheels.push([w,z<0])}
 const beacon=group(.45,2.33,-.90,g);tube(0,0,0,.15,.16,.15,0xf08010,beacon);const flash=group(.45,2.33,-.90,g);glow(0,0,0,.12,.13,.12,0xffb545,flash)
 shadow(0,0,2.2,4.6,g);shadow(0,0,1.7,4.0,g)
 // At night: light of the headlamps and of the beacon on the ground.
 const cast=(w,d,z,draw)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture(128,256,draw),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.rotation.x=-PI/2;m.position.set(0,.03,z);m.renderOrder=3;m.visible=false;g.add(m);return m}
 const beam=cast(8,13,-8.2,u=>{u.fillStyle='#000';u.fillRect(0,0,128,256);u.globalCompositeOperation='lighter';for(const x of [48,80])for(let i=0;i<60;i++){const v=i/59,y=250-v*225,q=u.createRadialGradient(64+(x-64)*(.55+v*.6),y,0,64+(x-64)*(.55+v*.6),y,6+30*v);const a=.17*(1-v)**1.4*Math.min(1,v*9+.25);q.addColorStop(0,'rgba(255,238,205,'+a+')');q.addColorStop(1,'rgba(255,238,205,0)');u.fillStyle=q;u.fillRect(0,0,128,256)}})
 const turnLight=cast(9,9,-.6,u=>{const q=u.createRadialGradient(64,128,10,64,128,64);u.fillStyle='#000';u.fillRect(0,0,128,256);q.addColorStop(0,'rgba(255,140,30,.34)');q.addColorStop(1,'rgba(255,140,30,0)');u.translate(0,-128);u.scale(1,2);u.fillStyle=q;u.fillRect(0,0,128,256);u.setTransform(1,0,0,1,0,0)})
 const seat=group(0,.58,-.92,g),column=group(0,.811,-.406,seat);column.rotation.set(-.47,PI,0,'YXZ');const wheel=machine('Steering',daylight).clone();wheel.position.set(0,0,0);column.add(wheel)
 const drive=mobilePose(employee(seat,3),true)
 // Summer gear: two plate brooms on arms and a suction mouth. Winter gear: blade and spreader.
 const summer=group(0,0,0,g),winter=group(0,0,0,g),brooms=[],blades=[]
 for(const s of sides){
  box(s*.57,.60,-1.98,.14,.16,.10,dark,summer,0,round);box(s*.585,.485,-2.24,.09,.08,.64,dark,summer,0,cube,paint,-.35);tube(s*.585,.615,-2.13,.035,.33,.035,S,summer,0,.85)
  tube(s*.60,.31,-2.52,.15,.20,.15,K,summer);box(s*.60,.41,-2.52,.17,.03,.17,dark,summer)
  const b=group(s*.60,.10,-2.52,summer);tube(0,.12,0,.52,.035,.52,orange,b);tube(0,.06,0,.40,.10,.40,grey,b);range(70)
  for(let i=0;i<46;i++){const a=i/46*2*PI,h=Math.sin(i*12.9)*.5;box(.31*Math.cos(a),.005,.31*Math.sin(a),.030,.21,.042,h>.2?0x4a5054:0x34393d,b,(.46+.05*h)*Math.cos(a),cube,paint,-(.46+.05*h)*Math.sin(a))}range(300);brooms.push([b,s])}
 box(0,.13,-.10,1.05,.16,.30,K,summer,0,round);tube(0,.44,.06,.18,.60,.18,K,summer,0,.4)
 const cover=new T.MeshStandardMaterial({color:orange,roughness:.45,side:T.DoubleSide}),white=new T.MeshStandardMaterial({color:0xdde4ec,roughness:.95,side:T.DoubleSide});for(const q of [cover,white]){finishOf.set(q,false);daylight(q)}
 const noise=(a,b)=>.5*Math.sin(a*3.1+b*2.3)+.3*Math.sin(a*7.7-b*5.1+1)+.2*Math.sin(a*17.3+b*13.7+2)
 // A surface from a function of two parameters.
 const skin=(n,m,f,closed)=>{const p=[],x=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){p.push(...f(i/n,j/m,i,j));if(i<n&&j<m){const a=i*(m+1)+j,b=a+m+1;x.push(a,b,a+1,b,b+1,a+1)}}const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setIndex(x);h.computeVertexNormals();return h}
 {
  // One curved sheet of .56 m radius, ribs on its back, cutting edge, corner poles.
  const blade=group(0,0,-2.72,winter);blade.rotation.y=.38;blades.push(blade)
  const arcs=u=>-.72+1.52*u,sheet=new T.Mesh(skin(1,18,(u,v)=>{const a=arcs(v);return [-1.05+2.1*u,.48+.55*Math.sin(a),-.50+.55*Math.cos(a)]}),cover);sheet.castShadow=sheet.receiveShadow=true;blade.add(sheet)
  for(const x of [-1.03,-.52,0,.52,1.03])for(let i=0;i<6;i++){const a=arcs((i+.5)/6);box(x,.48+.585*Math.sin(a),-.50+.585*Math.cos(a),.022,.152,.06,0xb85814,blade,0,cube,paint,-a)}
  box(0,.075,-.10,2.10,.13,.025,K,blade,0,cube,paint,.5);box(0,.87,-.115,2.10,.035,.035,orange,blade)
  for(const s of sides){box(s*1.03,1.09,-.11,.028,.44,.028,0xf2f2ee,blade);box(s*1.03,1.25,-.11,.032,.10,.032,0xc8261c,blade)}
  box(0,.42,.13,.90,.12,.10,dark,blade,0,round);box(0,.44,-2.24,.50,.12,.56,dark,winter,0,round);for(const s of sides)tube(s*.34,.47,s<0?-2.22:-2.28,.05,s<0?.44:.60,.05,S,winter,0,PI/2)
  box(0,.80,2.26,1.10,.56,.50,Y,winter,0,round);tube(0,.34,2.36,.46,.03,.46,grey,winter);tube(0,.46,2.30,.16,.20,.16,K,winter)
  // Snow rolling in front of the blade: thin at the leading end, thick and spilling at the other.
  const roll=x=>.13+.27*smooth((1.0-x)/2.1),heap=new T.Mesh(skin(64,18,(u,v)=>{const x=1.02-2.42*u,end=Math.min(1,(1-u)*7,u*5+.35),h=roll(x)*Math.sqrt(Math.max(0,end)),a=PI*v,k=1+.16*noise(u*9,v*3)+.10*noise(u*31,v*11)+.06*noise(u*83,v*29);return [x+.02*noise(u*40,v*9),Math.max(0,h*Math.sin(a)*k),-.16-h*.62+h*1.05*Math.cos(a)*k]}),white);heap.castShadow=heap.receiveShadow=true;blade.add(heap)
  const lump=new T.IcosahedronGeometry(1,1);for(let i=0;i<34;i++){const h=n=>{const q=Math.sin(i*41.3+n*17.7)*4375.5;return q-Math.floor(q)},x=1.0-2.5*h(1),o=new T.Mesh(lump,white),z=.012+.030*h(2)**2;o.scale.set(z*1.2,z,z);o.position.set(x,z*.7,-.20-roll(x)*1.7-.22*h(3)**2);o.rotation.set(i,i*2,0);blade.add(o)}
 }
 // Row of snow beside the cleared strip. Both passes cast towards the inside of the oval.
 const windrow=new T.Mesh(skin(1300,6,(u,v)=>{const [x,z,a]=place(u*round_),w=u===1?0:u,n=noise(w*420,0),h=.17+.05*n,e=-1.02-.62*v+.05*noise(w*900,v*4);return [x+e*Math.cos(a),ground+Math.max(-.02,h*Math.sin(PI*v)*(1+.22*noise(w*2600,v*7))),z-e*Math.sin(a)]}),white);windrow.receiveShadow=true;windrow.visible=false;scene.add(windrow)
 const m={s:20,v:0,x:0,z:0,a:0}
 // ---- Drone: carbon frame in a guard ring, four rotors, camera, status light.
 const d=group(pad[0],pad[1],pad[2]);range(60)
 box(0,.06,0,.26,.07,.17,0x23282c,d,0,round);box(0,.105,0,.15,.03,.12,0xffd900,d,0,round);box(0,.02,-.09,.07,.06,.05,K,d,0,round);glow(0,.02,-.118,.03,.03,.006,0x8fd4ff,d)
 const rotors=[],disc=new T.MeshBasicMaterial({color:0x9aa4aa,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),spin=new T.CircleGeometry(.125,24).rotateX(-PI/2)
 for(const a of sides)for(const b of sides){const x=a*.22,z=b*.20;box(x/2,.07,z/2,.30,.020,.026,0x8d979c,d,0,cube,paint,0,-Math.atan2(z,x));tube(x,.085,z,.036,.05,.036,K,d)
  for(let i=0;i<12;i++){const t=i/12*2*PI;box(x+.142*Math.cos(t),.098,z+.142*Math.sin(t),.005,.014,.078,0x59636a,d,0,cube,paint,0,-t)}
  const p=group(x,.118,z,d);box(0,0,0,.24,.004,.018,0x9aa4aa,p);const o=new T.Mesh(spin,disc);o.position.y=.004;p.add(o);rotors.push([p,o,a*b]);box(x,-.012,z,.012,.166,.012,K,d)}
 const green=group(0,0,0,d);glow(0,.07,.09,.05,.014,.006,0x3cff8a,green);const scanner=group(0,0,0,d)
 // Light bar of the camera, and the patch it draws on the pallet.
 glow(0,-.01,-.12,.12,.012,.006,0xffffff,scanner);range(300)
 const patch=new T.Mesh(new T.PlaneGeometry(.62,.34),new T.MeshBasicMaterial({map:texture(128,96,u=>{const q=u.createRadialGradient(64,48,4,64,48,60);q.addColorStop(0,'rgba(210,236,255,.60)');q.addColorStop(.6,'rgba(190,225,255,.22)');q.addColorStop(1,'rgba(190,225,255,0)');u.fillStyle=q;u.fillRect(0,0,128,96);u.strokeStyle='rgba(120,255,170,.9)';u.lineWidth=2;for(const [x,y,a,b] of [[24,20,1,1],[104,20,-1,1],[24,76,1,-1],[104,76,-1,-1]]){u.beginPath();u.moveTo(x+a*14,y);u.lineTo(x,y);u.lineTo(x,y+b*14);u.stroke()}}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));patch.visible=false;patch.renderOrder=5;scene.add(patch)
 // Pad on a cabinet, screen with the running count, marks and cones on the floor.
 {const [x,,z]=pad;box(x,.49,z,.86,.90,.70,0xe3e5e3,scene,0,round);box(x,.955,z,.90,.03,.74,dark);plane(texture(128,128,u=>{u.fillStyle='#23292e';u.fillRect(0,0,128,128);u.strokeStyle='#ffd900';u.lineWidth=5;u.beginPath();u.arc(64,64,46,0,7);u.stroke();u.fillStyle='#ffd900';u.font='bold 50px Arial';u.textAlign='center';u.textBaseline='middle';u.fillText('D',64,67)}),x,.973,z,.62,.62,scene,0,-PI/2)
  sign('DROHNENINVENTUR',x-.436,.70,z,.62,.11,scene,-PI/2,'#274f78','#ffffff');sign('ACHTUNG  FLUGBETRIEB',x-.436,.53,z,.62,.09,scene,-PI/2,'#ffd400','#14181b')
  box(x+.36,1.42,z+.28,.04,.92,.04,dark);box(x+.34,1.86,z+.12,.05,.36,.56,K,scene,0,round);solid(x,z,.92,.76);shadow(x,z,1.6,1.4)
  line(45.5,62.2,21,.08);line(45.5,59.98,21,.05);sign('FLUGZONE  ·  INVENTUR',46,.013,61.2,3.4,.34,scene,0,'transparent','#ffd400',-PI/2)}
 for(const y of beams)for(const x of stopsX)box(x,y,59.5265,.13,.075,.004,W,scene,0,cube,labelMat)
 for(const z of [60.0,62.15]){tube(35.3,.50,z,.05,1.0,.05,0xc8261c);tube(35.3,.02,z,.32,.04,.32,K);solid(35.3,z,.3,.3)}
 for(let i=0;i<22;i++){const u=(i+.5)/22;box(35.3,.92-.62*u*(1-u),60.0+2.15*u,.022,.03,.085,i%2?0xf2f2ee:0xc8261c)}solid(35.3,61.07,.12,1.9)
 sign('FLUGZONE  ·  KEIN ZUTRITT',35.27,.70,61.07,1.0,.17,scene,-PI/2,'#ffd400','#14181b');tube(pad[0]+.36,1.95,pad[2]+.28,.09,.12,.09,0xf08010);const lamp=group(pad[0]+.36,1.95,pad[2]+.28);glow(0,0,0,.075,.10,.075,0xffb040,lamp)
 const screen=texture(256,160,()=>{}),pen=screen.image.getContext('2d');plane(screen,pad[0]+.312,1.86,pad[2]+.12,.52,.325,scene,-PI/2)
 let shown='',clock=0,counted=0
 function step(dt,eye){
  clock+=dt
  const a=place(m.s+3.0),near=eye&&eye.x<-80&&Math.hypot(eye.x-a[0],eye.z-a[1])<3.4&&eye.y<2
  const want=near?0:day.snow.value?1.9:1.45;m.v+=Math.max(-1.6*dt,Math.min(.5*dt,want-m.v));m.s=(m.s+m.v*dt)%round_
  ;[m.x,m.z,m.a]=place(m.s)
 }
 function view(t,eye){
  const outside=eye.x<-77,snow=!!day.snow.value
  windrow.visible=outside&&snow
  g.visible=outside&&Math.hypot(eye.x-m.x,eye.z-m.z)<190
  if(g.visible){
   const p=place(m.s+1.2),q=place(m.s-1.2),yaw=Math.atan2(-(p[0]-q[0]),-(p[1]-q[1]));g.position.set((p[0]+q[0])/2,ground,(p[1]+q[1])/2);g.rotation.y=yaw
   day.cabin.value.set(g.position.x,g.position.z,Math.cos(yaw),Math.sin(yaw))
   summer.visible=!snow;winter.visible=snow;for(const b of blades)b.visible=snow;for(const [b] of brooms)b.visible=!snow;flash.visible=t%.9<.16;beam.visible=!!day.night.value;turnLight.visible=beam.visible&&flash.visible
   const ahead=place(m.s+2.6)[2]-place(m.s-.2)[2],bend=Math.atan2(Math.sin(ahead),Math.cos(ahead))
   for(const [w,front] of wheels)w.rotation.set(-m.s/.36,front?bend*.55:0,0,'YXZ')
   for(const [b,s] of brooms)b.rotation.y=s*t*7
   if(Math.hypot(eye.x-m.x,eye.z-m.z)<60){wheel.rotation.y=bend*1.6;drive.life=t;drive(0,-.406,.811,.144,0,0,.15*Math.sin(t*.4)+bend*.4,bend*1.6)}
  }
  const seen=eye.x>-20&&Math.abs(eye.x)<80&&eye.z>8;d.visible=seen;patch.visible=false
  if(!seen)return
  const f=drone(clock),tilt=f.busy&&f.u>0&&f.u<1?Math.sin(f.u*PI*2):0
  d.position.set(f.at[0]+(f.parked?0:.012*Math.sin(t*2.3)),f.at[1]+(f.parked?0:.015*Math.sin(t*1.7)),f.at[2]+(f.parked?0:.010*Math.sin(t*1.9+1)))
  d.rotation.set(0,0,f.parked?0:-Math.sign(f.dx||0)*.16*tilt+.012*Math.sin(t*3.1),'YXZ')
  for(const [p,o,s] of rotors){o.visible=!f.parked;p.rotation.y=f.parked?.6*s:s*t*41}
  lamp.visible=!f.parked&&t%1<.5;green.visible=f.parked?t%2<1.2:t%.6<.35;scanner.visible=f.scan
  if(f.scan){patch.visible=true;patch.position.set(f.at[0]+.02,f.at[1]-.06,59.56);patch.material.opacity=.75+.25*Math.sin(t*14)}
  const p=flight.points,u=((clock%flight.time)+flight.time)%flight.time;counted=p.filter(q=>q.scan&&q.t1<=u).length
  const text=f.parked?'laden':String(counted);if(text!==shown){shown=text
   pen.fillStyle='#10212f';pen.fillRect(0,0,256,160);pen.fillStyle='#ffe000';pen.font='bold 21px Arial';pen.fillText('INVENTUR  RESERVE',14,32);pen.fillStyle='#d9e6ee';pen.font='17px Arial'
   ;[['Status',f.parked?'lädt':'im Flug'],['Fächer',counted+' / '+rows.length*stopsX.length],['Abweichung','0']].forEach(([a,b],i)=>{pen.fillText(a,14,66+i*28);pen.fillText(b,140,66+i*28)})
   pen.fillStyle='#27435a';pen.fillRect(14,138,228,9);pen.fillStyle='#35c79c';pen.fillRect(14,138,228*counted/(rows.length*stopsX.length),9);screen.needsUpdate=true}
 }
 step(0,null)
 return {m,step,view,get clock(){return clock},
  // For the guided flight, during its black frame: unless enough scanning lies ahead, go to the second label.
  launch(){const s=flight.points.filter(q=>q.scan),u=((clock%flight.time)+flight.time)%flight.time,a=s[1].t1,b=s.at(-1).t1-11;if(u<a||u>b)clock+=a-u},drone:()=>drone(clock)}
}
