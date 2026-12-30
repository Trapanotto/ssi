// Pocket sorter for textiles and small articles. Pouches and garments hang from an
// overhead rail: filled at two places, buffered in five parallel lanes, called off in
// another order and emptied at two places. Six pouches form an order. On the way through
// a lane they run up to the queue and stand closely packed until the order is called.
// Every position is a function of time, so the system needs no bookkeeping.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {mobilePose} from './crew.js'
import {sees,away} from './sight.js'

const PI=Math.PI,sides=[-1,1]
const LOW=1.85,HIGH=4.6,STEP=.05
export const speed=.30,GROUP=6,LANES=5,pitch=.30,packed=.125
const laneZ=[19.5,17.9,16.3,14.7,13.1],R=.7,west=35.8,east=47.4
// Order in which the lanes are called off, block by block.
const call=[2,0,4,1,3]
// Evenly spaced samples along a line with rounded corners; points without radius only change the height.
function trace(corners){
 const raw=[],unit=(a,b)=>{const x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z);return [x/l,z/l]}
 corners.forEach((c,i)=>{
  const r=c[3];if(!r){raw.push([c[0],c[1],c[2]]);return}
  const u=unit(corners[i-1],c),v=unit(c,corners[i+1])
  for(let k=0;k<=16;k++){const a=k/16*PI/2,p=r*(1-Math.sin(a)),q=r*(1-Math.cos(a));raw.push([c[0]-u[0]*p+v[0]*q,c[1],c[2]-u[1]*p+v[1]*q])}
 })
 const at=[0];for(let i=1;i<raw.length;i++)at.push(at[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][2]-raw[i-1][2]))
 const total=at.at(-1),m=Math.round(total/STEP),flat=[]
 for(let k=0,i=0;k<=m;k++){const s=k*total/m;while(i<raw.length-2&&at[i+1]<s)i++;const f=(s-at[i])/Math.max(1e-9,at[i+1]-at[i]);flat.push(raw[i].map((v,j)=>v+(raw[i+1][j]-v)*f))}
 // Vertical bends are rounded over 1.2 m.
 const w=12;return {length:total,points:flat.map((p,k)=>{let y=0;for(let j=-w;j<=w;j++)y+=flat[Math.max(0,Math.min(m,k+j))][1];return [p[0],y/(2*w+1),p[2]]})}
}
const at=(path,s)=>{
 const m=path.points.length-1,q=Math.max(0,Math.min(1,s/path.length))*m,i=Math.min(m-1,Math.floor(q)),f=q-i,a=path.points[i],b=path.points[i+1]
 return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f,a:Math.atan2(b[0]-a[0],b[2]-a[2])}
}
// Transport rail: from the lane ends past the pickers, back north, past the loaders, up to the switches.
export const chain=trace([[east,HIGH,19.6],[east,HIGH,11.6],[east,LOW,5.9],[east,LOW,5,.8],[34.2,LOW,5,.8],[34.2,LOW,5.9],[34.2,HIGH,11.8],[34.2,HIGH,30.5,1.2],[36.6,HIGH,30.5],[43.6,LOW,30.5],[46.6,LOW,30.5,1.2],[46.6,LOW,28,1.2],[west,LOW,28,1],[west,LOW,27],[west,HIGH,21.2],[west,HIGH,12.3]])
export const lanes=laneZ.map(z=>trace([[west,HIGH,z+R],[west,HIGH,z,R-.001],[east,HIGH,z,R-.001],[east,HIGH,z-R]]))
export const spot=s=>at(chain,s)
const find=(x,z)=>{let best=0,d=1e9;chain.points.forEach((p,i)=>{const q=Math.hypot(p[0]-x,p[2]-z);if(q<d){d=q;best=i}});return best/(chain.points.length-1)*chain.length}
// Work places. Pouch j of every order belongs to the place with own === j.
export const loaders=[{x:43.2,own:0},{x:39.6,own:3}].map(q=>({...q,s:find(q.x,28)}))
export const pickers=[{x:43.0,own:0},{x:39.4,own:3}].map(q=>({...q,s:find(q.x,5)}))
const mod=(a,b)=>((a%b)+b)%b,hash=n=>{const a=Math.sin(n*127.1+3.7)*43758.5453;return a-Math.floor(a)}
export const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}

// A block of five orders, one for each lane, takes 30 s. Block b reaches the switches at
// 30 b and has left the lanes, been emptied and filled again 30 LOOP later.
const BLOCK=LANES*GROUP,LOOP=18,start=find(west,laneZ[0]+R),turnIn=laneZ.map(z=>laneZ[0]-z),turnOut=laneZ.map(z=>19.6-z+R)
const laneLength=lanes[0].length,halt=laneLength-1.35
export const count=BLOCK*LOOP
// When the pouch with number j of the order in lane r passes the start of the transport rail, block b.
const leave=(b,r,j)=>BLOCK*(b+LOOP)+GROUP*call[r]+j-start/speed
const release=(b,r,j)=>leave(b,r,j)+(turnOut[r]-(laneLength-halt))/speed
// Pouches still standing before this one, as a smooth number.
function ahead(b,r,j,t){
 let n=0
 for(let c=b;c>b-LOOP;c--){
  const first=release(c,r,0);if(c<b&&t>first+GROUP+2)break
  for(let i=0;i<(c===b?j:GROUP);i++)n+=1-smooth((t-first-i)/.9)
 }
 return n
}
// Carrier k: block, lane at the start, number in the order. The lane changes with every round.
export function place(k,t){
 const B=Math.floor(k/BLOCK),j=k%GROUP;let q=Math.floor((t-BLOCK*B-j)/(BLOCK*LOOP)),r=Math.floor(k%BLOCK/GROUP)
 const lane=q=>{let v=r;for(let i=mod(q,LANES);i>0;i--)v=call[v];return v}
 if(BLOCK*(B+q*LOOP)+GROUP*lane(q)+j>t)q--
 r=lane(q);const b=B+q*LOOP,u=(t-(BLOCK*b+GROUP*r+j))*speed
 if(u<turnIn[r])return {rail:-1,s:start+u,j,order:b*LANES+r,moving:1}
 const go=release(b,r,j),x=u-turnIn[r]
 if(t<go){const wait=halt-packed*ahead(b,r,j,t),s=Math.min(x,wait);return {rail:r,s,j,order:b*LANES+r,moving:x<wait?1:0}}
 const s=halt+(t-go)*speed;if(s<laneLength)return {rail:r,s,j,order:b*LANES+r,moving:1}
 return {rail:-1,s:(t-leave(b,r,j))*speed,j,order:b*LANES+r,moving:1}
}
export const pose=q=>q.rail<0?at(chain,q.s):at(lanes[q.rail],q.s)
// 0 empty, 1 full, 2 garment on a hanger. The drop falls .15 s after the pouch has passed the middle.
export function content(q){
 const j=q.j;if(j===2)return 2;if(j===1||j===4)return 1;if(j===5)return 0
 const i=j===0?0:1;return q.rail<0&&q.s>=pickers[i].s-.10*speed&&q.s<loaders[i].s+.15*speed?0:1
}

export function buildCarrier(api){
 const {scene,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,texture,plane,employee,daylight,finishOf,K,D,S,Y}=api
 const steel=0xb4babd,navy=0x274f78
 // ---- Rail: an aluminium profile with a slot below, joined every four metres.
 const metal=new T.MeshStandardMaterial({color:0xbfc5c8,roughness:.40,metalness:.55,side:T.DoubleSide});finishOf.set(metal,false);daylight(metal)
 for(const path of [chain,...lanes]){
  const pos=[],idx=[],nor=[],n=path.points.length,faces=[[[-.035,0],[-.009,0],[0,-1]],[[.009,0],[.035,0],[0,-1]],[[.035,0],[.035,.030],[1,0]],[[.029,.030],[.029,.052],[1,0]],[[.035,.052],[.035,.085],[1,0]],[[.035,.085],[-.035,.085],[0,1]],[[-.035,.085],[-.035,.052],[-1,0]],[[-.029,.052],[-.029,.030],[-1,0]],[[-.035,.030],[-.035,0],[-1,0]],[[-.009,.0],[-.009,.03],[1,0]],[[.009,.03],[.009,0],[-1,0]]],F=faces.length
  const picks=[];for(let i=0;i<n-1;i+=4)picks.push(i);picks.push(n-1)
  picks.forEach((i,row)=>{
   const p=path.points[i],a=path.points[Math.max(0,i-1)],q=path.points[Math.min(n-1,i+1)],l=Math.hypot(q[0]-a[0],q[2]-a[2]),tx=(q[0]-a[0])/l,tz=(q[2]-a[2])/l
   for(const [A,B,N] of faces)for(const [u,v] of [A,B]){pos.push(p[0]+tz*u,p[1]+v,p[2]-tx*u);nor.push(tz*N[0],N[1],-tx*N[0])}
   if(row)for(let k=0;k<F;k++){const x=(row-1)*F*2+k*2,y=row*F*2+k*2;idx.push(x,x+1,y,x+1,y+1,y)}
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx)
  const mesh=new T.Mesh(g,metal);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
  range(60);for(let d=2;d<path.length-1;d+=4){const p=at(path,d);if(Math.abs(at(path,d+.1).y-p.y)<.001)box(p.x,p.y+.042,p.z,.082,.060,.16,0x8d9498,scene,0,round,undefined,0,p.a)}range(300)
 }
 // Switches at the head of every lane, stops with a cylinder at its end, lane numbers.
 laneZ.forEach((z,i)=>{
  box(west+.02,HIGH+.17,z+R-.05,.17,.15,.30,navy,scene,0,round);tube(west+.17,HIGH+.17,z+R-.16,.05,.22,.05,S,scene,0,PI/2);box(west+.10,HIGH+.105,z+R-.24,.24,.018,.05,Y,scene,0,undefined,undefined,0,.7);glow(west-.07,HIGH+.17,z+R-.05,.012,.03,.03,0x35d07a)
  const x=east-.70+.05;box(x-.55,HIGH+.16,z,.26,.14,.13,navy,scene,0,round);tube(x-.55,HIGH+.04,z+.075,.035,.20,.035,S);box(x-.55,HIGH-.045,z+.05,.03,.03,.10,Y);glow(x-.55,HIGH+.16,z-.07,.03,.03,.012,0xffa030)
  sign('BAHN '+(i+1),west+1.35,HIGH+.26,z,.62,.17,scene,-PI/2,'#274f78','#ffffff');sign('BAHN '+(i+1),east-1.45,HIGH+.26,z,.62,.17,scene,PI/2,'#274f78','#ffffff')
 })
 box(west,HIGH+.02,12.26,.12,.12,.06,Y);box(east,HIGH+.02,19.66,.12,.12,.06,Y)
 // ---- Steelwork. Buffer frame on six posts, brackets along the low and rising parts.
 const foot=(x,z,h)=>{box(x,h/2,z,.09,h,.09,steel);box(x,.012,z,.22,.024,.22,S);solid(x,z,.2,.2);shadow(x,z,.6,.6)}
 for(const x of [36.72,41.6,46.72]){for(const z of [12.35,20.25])foot(x,z,5.05);box(x,5.06,16.3,.10,.14,8.0,steel);for(const z of [13.1,14.7,16.3,17.9,19.5])box(x,4.84,z,.035,.34,.035,steel)}
 for(const z of [12.35,16.3,20.25]){box(41.6,5.06,z,12.1,.12,.09,steel);for(const x of [west,east])if(z<20||x===west)box(x,4.86,z,.035,.34,.035,steel)}
 for(const x of [39.2,44.2]){box(x,5.06,16.3,.07,.10,8.0,steel);for(const z of laneZ)box(x,4.85,z,.03,.34,.03,steel)}
 const arm=(x,z,px,pz)=>{
  // Post at px, pz carries the rail above x, z.
  const s=find(x,z),h=spot(s).y;foot(px,pz,h+.32);box((x+px)/2,h+.32,(z+pz)/2,Math.abs(x-px)+.07,.07,Math.abs(z-pz)+.07,steel);box(x,h+.20,z,.03,.24,.03,steel)}
 for(const x of [37.4,41.4,45.0])arm(x,28,x,28.46)
 for(const x of [36.4,41.2,45.2])arm(x,5,x,4.54)
 for(const x of [37.6,40.6,43.6])arm(x,30.5,x,31.0)
 for(const z of [7.6,10.9])arm(47.4,z,47.92,z)
 for(const z of [7.4,11.2,15.5,29.0])arm(34.2,z,33.68,z)
 // Double brackets where the rising chain runs beside the return.
 for(const z of [21.4,24.6]){arm(34.2,z,35.0,z);const h=spot(find(35.8,z)).y;box(35.4,h+.32,z,.87,.07,.07,steel);box(35.8,h+.20,z,.03,.24,.03,steel)}
 // Drive with motor above the last buffer lane, cabinet with screen, sign.
 box(46.9,4.95,12.6,.5,.26,.34,navy,scene,0,round);tube(47.2,4.95,12.25,.20,.36,.20,0x5b6468,scene,PI/2)
 {const x=36.4,z=6.9;box(x,.95,z,.62,1.9,.42,0xd8dbda,scene,0,round);box(x,.05,z,.60,.10,.40,K);glow(x+.2,1.97,z,.06,.12,.06,0x35d07a)
  plane(texture(256,160,u=>{u.fillStyle='#10212f';u.fillRect(0,0,256,160);u.fillStyle='#ffe000';u.font='bold 20px Arial';u.fillText('TASCHENSORTER',14,30);u.fillStyle='#d9e6ee';u.font='16px Arial';['Umlauf        '+count+' Träger','Leistung    '+Math.round(speed/pitch*3600*2/GROUP)+' / h','Puffer           5 Bahnen','Störungen         0'].forEach((t,i)=>u.fillText(t,14,62+i*26))}),x,1.42,z+.216,.44,.275)
  logoPlate(x,1.74,z+.216,.36,scene,0);solid(x,z,.7,.5);shadow(x,z,1.3,1.1)}
 for(const s of sides)sign('TASCHENSORTER',41.72,5.36,16.3+s*4.0,3.2,.42,scene,s>0?0:PI,'#fff000','#171b1f')
 for(const x of [40.3,43.1])for(const z of [12.35,20.25])box(x,5.22,z,.05,.30,.05,steel)
 // Floor marks.
 for(const x of [33.2,48.4])line(x,17.6,.08,27.6);for(const z of [3.8,31.4])line(40.8,z,15.2,.08)
 sign('AUFGABE',41.4,.013,26.2,2.2,.36,scene,PI,'transparent','#ffd400',-PI/2);sign('ENTNAHME',41.2,.013,6.9,2.2,.36,scene,0,'transparent','#ffd400',-PI/2)
 // The hanging goods reach down to knee height on the low lines.
 solid(41,28,10.4,.5);solid(40.8,5,13.2,.5);solid(35.8,25.8,.5,3.6);solid(34.2,6.6,.5,3.2);solid(47.4,6.6,.5,3.2);solid(44.6,30.5,4.4,.5);solid(46.6,29.2,.5,2.6)

 // ---- Pouch, article load and garment as instanced shapes.
 const paint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g}
 const block=(x,y,z,w,h,d,c)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c)
 // Neck in the slot, roller block below it. Hooks and labels keep their own colour.
 const hook=[block(0,.004,0,.010,.05,.045,0x9aa3a7),block(0,-.032,0,.050,.034,.070,0x20262a),block(0,-.10,0,.010,.12,.010,0xc9ced0)]
 // Side view of a pouch: straight back panel, front panel sagging into a pocket.
 const bag=(thick,nx=12,ny=18)=>{const g=new T.BoxGeometry(.40,.68,1,nx,ny,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=Math.max(0,.5-p.getY(i)/.68),x=p.getX(i)/.2,rim=1-Math.abs(x)**3*.75,b=(.16+1.05*Math.sin(Math.min(1,v**1.7*1.04)*PI*.86)**1.2)*rim,front=p.getZ(i)<0,crease=.010*Math.sin(x*6.2+v*4.1)*(1-v*.5)+.0065*Math.sin(x*13-v*17+2*Math.sin(x*3+v*5))*rim+.004*Math.sin(x*5+v*31)*rim*v;p.setZ(i,front?-(thick*b+.006)+crease:.012*rim*Math.sin(v*PI)+crease*.6+.004);p.setY(i,p.getY(i)+.035*v**4*x*x-(front&&v<.02?.045:0));p.setX(i,p.getX(i)*(1-.09*Math.max(0,v-.55)-.012*Math.sin(v*9)))}g.translate(0,-.545,0);g.computeVertexNormals();return g}
 const pouch=(thick,nx,ny)=>paint(bag(thick,nx,ny),0xffffff)
 const trim=thick=>mergeGeometries([...hook,block(0,-.180,0,.41,.020,.016,0x9aa3a7),...sides.map(s=>block(s*.198,-.215,-.006,.012,.075,.012+thick*.2,0x9aa3a7)),block(0,-.232,.010,.405,.028,.006,0xc7cdd0),block(.07,-.33,.021,.13,.085,.003,0xf3f3ef),...[0,1,2,3,4,5,6].map(i=>block(.022+i*.015,-.325,.0232,.006+.004*(i%3%2),.045,.001,0x15181a)),block(-.12,-.32,.020,.05,.05,.003,0xffe000)])
 // Cloth as rings around a body and two sleeves; folds grow towards the hem.
 const ring=(n,m,f)=>{const p=[],x=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){p.push(...f(i/n*2*PI,j/m));if(i<n&&j<m){const a=j*(n+1)+i,b=a+n+1;x.push(a,a+1,b,a+1,b+1,b)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);g.computeVertexNormals();return paint(Object.assign(g,{}),0xffffff)}
 const sew=(n,m,a,b)=>mergeGeometries([
  ring(n,m,(a,v)=>{const y=v<.12?-.052*(v/.12)**1.6:-.052-(v-.12)/.88*.69,w=v<.12?.060+.135*(v/.12)**.8:.170+.025*(1-smooth((v-.12)/.12))+.010*v,d=(v<.12?.030:.027)*(1-.35*v),c=Math.cos(a),q=Math.sin(a);return [w*c,-.205+y+.012*c*c*v+(v===0?.0:0)-(v<.05&&q>0?.022*(1-c*c):0),d*q+.013*v*Math.sin(c*8.5+v*2)+.005*v*Math.sin(c*19)]}),
  ...sides.map(s=>ring(a,b,(a,v)=>{const w=.062-.010*v,c=Math.cos(a),q=Math.sin(a),x=.165+.085*v+.012*Math.sin(v*3);return [s*(x+w*c*.92),-.262-.285*v+w*c*.30,.020*q*(1-.2*v)+.006*Math.sin(c*5+v*6)]}))])
 const garment=sew(30,11,14,6),plain=sew(10,6,6,2)
 const wire=[];{const a=[[0,-.125],[.022,-.128],[.030,-.150],[.018,-.170],[0,-.185],[0,-.205]];for(let i=1;i<a.length;i++){const [x,y]=a[i-1],[u,v]=a[i],l=Math.hypot(u-x,v-y),g=new T.BoxGeometry(.006,l+.004,.006);g.rotateZ(Math.atan2(-(u-x),v-y));g.translate((x+u)/2,(y+v)/2,0);wire.push(paint(g,0xb9bfc3))}for(const s of sides){const g=new T.BoxGeometry(.175,.016,.012);g.rotateZ(-s*.27);g.translate(s*.082,-.228,0);wire.push(paint(g,0x2a2f33))}}
 const hanger=mergeGeometries([hook[0],hook[1],block(0,-.085,0,.010,.08,.010,0xc9ced0),...wire,block(.10,-.42,.034,.045,.075,.002,0xf4f3ee)])
 // The trim has no colours of its own. In one material with the rest the renderer would change programs at every turn.
 const [cloth,plainCloth]=[0,1].map(()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});finishOf.set(m,false);daylight(m);return m})
 const make=(g,n)=>{const m=new T.InstancedMesh(g,cloth,n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.setColorAt(0,new T.Color());scene.add(m);return m}
 // Two of each kind: the full shape for up to 13 m, a light one with a twentieth of the triangles beyond.
 const far=thick=>mergeGeometries([hook[1],hook[2],block(0,-.180,0,.41,.020,.016,0x9aa3a7),block(.07,-.33,.021,.13,.085,.003,0xc9cac7),block(-.12,-.32,.020,.05,.05,.003,0xffe000)])
 const pair=(shape,part,n)=>{const mesh=make(shape,n),trim=make(part,n);trim.instanceMatrix=mesh.instanceMatrix;trim.instanceColor=null;trim.material=plainCloth;return {mesh,trim,n:0}}
 const kinds=[pair(pouch(.022),trim(.022),count),pair(pouch(.098),trim(.098),count),pair(garment,hanger,count/GROUP),pair(pouch(.022,4,5),far(.022),count),pair(pouch(.098,4,5),far(.098),count),pair(plain,mergeGeometries([hook[1],hook[2]]),count/GROUP)]
 const shades=[0x66727c,0x5c6872,0x707b83,0x35536f].map(c=>new T.Color(c)),dyes=[0x8f4a45,0x4a6480,0xe2dfd6,0x5c7565,0xb9995a,0x3a3e45,0x75606f,0xa9b9c4,0xa8755a,0xcfc4b2,0x59666b].map(c=>new T.Color(c))

 // ---- People with a table beside them.
 const wares=[0xb8402f,0x2f6b9b,0xe3ddcf,0x3d7f56,0xd7a13a,0x5c4a78]
 const crew=[...loaders.map((q,i)=>({...q,z:27.45,a:PI,load:true,look:[2,6][i]})),...pickers.map((q,i)=>({...q,z:5.55,a:0,load:false,look:[8,1][i]}))].map((q,i)=>{
  const p=group(q.x,0,q.z);p.rotation.y=q.a;solid(q.x,q.z,.5,.5);shadow(q.x,q.z,1,1)
  const pose=mobilePose(employee(p,q.look),false)
  // Table on the right hand: supply in a tote, or an open carton for the order.
  const t=group(.86,0,.10,p);for(const a of sides)for(const b of sides)box(a*.37,.38,b*.30,.05,.76,.05,steel,t);box(0,.77,0,.84,.03,.70,0xc8b28e,t);box(0,.22,0,.76,.02,.62,steel,t)
  const tx=q.x+(q.load?-1:1)*.86,tz=q.z+(q.load?-1:1)*.10;solid(tx,tz,.86,.72);shadow(tx,tz,1.6,1.4)
  range(60)
  if(q.load){for(const s of sides){box(s*.27,.90,.0,.02,.22,.40,Y,t);box(0,.90,s*.19,.55,.22,.02,Y,t)}for(let k=0;k<8;k++)box(-.18+(k%4)*.12,.85+(k>3?.075:0),(k%2?.03:-.02),.112,.07,.30,wares[(k+i*2)%6],t,0,round)}
  else{for(const s of sides){box(s*.25,.92,0,.008,.26,.36,0xb98d5b,t);box(0,.92,s*.18,.50,.26,.008,0xb98d5b,t);box(s*.31,1.045,0,.13,.006,.35,0xc49a68,t,s*-.35)}for(let k=0;k<5;k++)box(-.16+(k%3)*.15,.83+(k>2?.07:0),.02,.14,.07,.28,wares[(k*2+i)%6],t,0,round)}
  // Screen on an arm, reader in front of the place, confirmation light.
  box(.40,1.22,-.36,.04,.92,.04,steel,t);box(.36,1.62,-.32,.42,.27,.03,K,t,0,round,undefined,0,-.5);plane(texture(256,160,u=>{u.fillStyle='#10212f';u.fillRect(0,0,256,160);u.fillStyle='#ffe000';u.font='bold 24px Arial';u.fillText(q.load?'AUFGABE '+(i+1):'ENTNAHME '+(i-1),14,34);u.fillStyle='#d9e6ee';u.font='20px Arial';u.fillText(q.load?'Artikel in Tasche':'Tasche leeren',14,72);u.fillStyle='#35c79c';u.fillRect(14,92,150,44);u.fillStyle='#0b1a24';u.font='bold 26px Arial';u.fillText('OK',70,123)}),.351,1.62,-.304,.38,.235,t,-.5)
  {const r=q.x+(q.load?1:1)*.62;box(r,LOW-.42,(q.load?28.32:4.68),.10,.12,.08,navy,scene,0,round);box(r,LOW-.14,(q.load?28.36:4.64),.03,.60,.03,steel);box(r,LOW+.13,(q.load?28.20:4.80),.03,.03,.36,steel);glow(r,LOW-.42,(q.load?28.275:4.725),.05,.02,.006,0xff3020)}
  range(300)
  const skin=new T.MeshStandardMaterial({roughness:.8});finishOf.set(skin,false);daylight(skin)
  const item=new T.Mesh(round,skin);item.scale.set(.24,.075,.29);item.castShadow=true;p.add(item)
  return {...q,p,pose,item,skin}
 })
 let clock=0
 function step(dt){clock+=dt}
 const m4=new T.Matrix4(),turn=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),v=new T.Vector3()
 // Hands of a person u seconds after the pouch has passed the middle: v, w, height, carrying.
 const cycle=GROUP
 const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
 function hands(q,u){
  const table=[.60,-.13,q.load?1.0:1.04],over=[(q.load?1:-1)*speed*u*(q.a?1:1),-.55,1.70],inside=[over[0],-.55,1.56],rest=[.12,-.36,1.10]
  if(q.load){
   if(u<-1.9)return {at:lerp(rest,table,smooth((u+cycle/2+.1)/(cycle/2-2.0))),has:false}
   if(u<-1.6)return {at:table,has:u>-1.75}
   if(u<-.25)return {at:lerp(table,over,smooth((u+1.6)/1.35)),has:true}
   if(u<.30)return {at:lerp(over,inside,smooth((u+.25)/.4)),has:u<.15}
   return {at:lerp(inside,rest,smooth((u-.30)/1.3)),has:false}
  }
  if(u<-.35)return {at:lerp(rest,inside,smooth((u+1.7)/1.35)),has:false}
  if(u<.25)return {at:lerp(inside,over,smooth((u+.10)/.35)),has:u>-.10}
  if(u<1.75)return {at:lerp(over,table,smooth((u-.25)/1.35)),has:u<1.70}
  return {at:lerp(table,rest,smooth((u-1.8)/1.0)),has:false}
 }
 // Seconds since the last own pouch passed, folded around zero, and which one it was.
 function phase(q,t){const x=t-q.own-(q.s-start)/speed,k=Math.round(x/GROUP);return {u:x-k*GROUP,k:k*GROUP}}
 const meshOn=eye=>Math.abs(eye.x)<80&&eye.z>-62&&Math.hypot(eye.x-41,eye.z-17)<85
 function view(t,eye){
  const on=meshOn(eye);for(const k of kinds)k.mesh.visible=k.trim.visible=on;for(const q of crew)q.item.visible=false;if(!on)return
  for(const k of kinds)k.n=0
  for(let k=0;k<count;k++){
   const w=place(k,clock),p=at(w.rail<0?chain:lanes[w.rail],w.s),c=content(w),h=hash(k)
   if(!sees(p.x,p.y-.6,p.z,.8,16))continue
   // Hanging goods swing a little on the way and come to rest in the queue.
   const free=.25+.75*w.moving;e.set(free*.028*Math.sin(clock*2.1+h*20)+(c===0?.02:0),p.a+(.02+.04*w.moving)*Math.sin(clock*(w.moving?1.3:0)+h*9),free*.018*Math.sin(clock*1.7+h*31),'YXZ')
   const size=c===2?1+(h>.6?.16:0):1;m4.compose(v.set(p.x,p.y,p.z),turn.setFromEuler(e),one.set(1,size,c===2?1:.72+.40*hash(k*7+3)))
   const kind=kinds[away(p.x,p.y,p.z)<169?c:c+3],i=kind.n++;kind.mesh.setMatrixAt(i,m4);kind.mesh.setColorAt(i,c===2?dyes[Math.floor(h*97)%dyes.length]:shades[k%4])
  }
  for(const {mesh,trim,n} of kinds){
   mesh.count=trim.count=n;mesh.visible=trim.visible=n>0;if(!n)continue
   for(const [a,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true}
  }
  crew.forEach((q,i)=>{
   if((q.x-eye.x)**2+(q.z-eye.z)**2>45**2)return
   const {u,k}=phase(q,clock),{at,has}=hands(q,u)
   q.pose.life=t+i*3;q.pose.loose=0;q.pose.glance=0;q.pose.under=has?1:0
   q.pose(at[0],at[1],at[2],.135,0,0,0)
   q.item.visible=has;if(has){q.item.position.set(at[0],at[2]+.015,at[1]-.04);q.item.rotation.x=q.load&&u>-.25?-.9*smooth((u+.25)/.3):0;q.skin.color.set(wares[mod(k,wares.length*GROUP)/GROUP%wares.length|0])}
  })
 }
 return {step,view,crew,hands,phase,cycle,get clock(){return clock}}
}
