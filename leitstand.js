import {LOFT,CLOCK,clock} from './plan.js'
import {finishOf} from './lighting.js'
import {blank} from './surfaces.js'
// Control room: eight operator desks, video wall, sideboards and staff.
import {mobilePose} from './crew.js'
export function buildControlRoom(api){
 const {T,scene,daylight,box,tube,glow,group,plane,sign,solid,shadow,employee,texture,round,cube,cyl,paint,timber,K,D,W,S,Y,red,boards,dashboards,annexScreen,sides,rand}=api
 const PI=Math.PI,cloth=0x2b3238,felt=0x53626b,oak=0xc7a679
 const put=(x,y,z,w,h,d,c,r=round,ry=0,rx=0)=>box(x,y,z,w,h,d,c,scene,0,r,paint,rx,ry)
 // Carpet tiles, 50 cm, laid quarter-turned.
 const weave=texture(512,512,(u,w,h)=>{
  const image=u.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const cell=(x>>8)+(y>>8)&1,line=cell?x:y,across=cell?y:x
   let v=66+(line%6<3?7:-5)+(rand()-.5)*26+((across*7+line*3)%23<3?7:0)
   if((x&255)<1||(y&255)<1)v-=13
   image.data.set([v*.86,v*.97,v*1.07,255],4*(y*w+x))
  }
  // By way of a canvas of its own: pixels put down directly ignore the measures of a smaller picture.
  if(typeof document==='undefined')return u.putImageData(image,0,0)
  const c=blank(w,h);c.getContext('2d').putImageData(image,0,0);u.drawImage(c,0,0)
 })
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(41.6,11.8)
 const carpet=new T.MeshStandardMaterial({map:weave,roughness:.98});finishOf.set(carpet,false);daylight(carpet)
 const floor=new T.Mesh(new T.PlaneGeometry(41.6,11.76),carpet)
 floor.rotation.x=-PI/2;floor.position.set(0,.012,56.98);floor.receiveShadow=true;scene.add(floor)
 for(const s of sides)box(s*20.86,.06,56.98,.03,.1,11.8,D)
 box(0,.06,62.83,41.7,.1,.03,D)
 // Suspended ceiling with acoustic baffles and two light lines.
 box(0,4.33,56.98,41.6,.05,11.8,0xd9dcdc)
 for(let x=-20;x<=20;x+=.625)box(x,4.20,59.9,.05,.22,4.6,Math.round(x/.625)%4?felt:0x3c4950)
 for(const z of [54.05,57.25]){
  box(0,4.255,z,38.4,.10,.17,K)
  for(let x=-18;x<=18;x+=2)glow(x,4.20,z,1.96,.02,.12,0xfff6e6)
 }
 for(let x=-17;x<=17;x+=6.8){tube(x,4.285,55.6,.42,.05,.42,W);for(let i=1;i<4;i++)tube(x,4.258,55.6,.11*i,.01,.11*i,0xa9b0b3)}
 for(let x=-15;x<=15;x+=10){tube(x,4.27,58.2,.12,.07,.12,W);tube(x,4.23,58.2,.05,.03,.05,red)}
 // Video wall on a dark acoustic panel, sideboard below.
 box(0,2.36,62.80,39.6,3.0,.07,0x2b353c)
 for(let x=-19.8;x<=19.8;x+=2.2)box(x,2.36,62.755,.02,3.0,.02,0x1b2227)
 for(let x=-18;x<=18;x+=4.5){
  // The annex has the place above the door.
  if(!x){put(0,3.03,62.70,3.08,1.72,.10,K,cube);plane(annexScreen,0,3.03,62.643,3.0,1.65,scene,PI);continue}
  put(x,2.31,62.70,4.24,2.37,.10,K,cube)
  plane(x>0?boards[x/4.5-1]:dashboards[Math.abs(x/4.5)%4],x,2.31,62.643,4.16,2.29,scene,PI)
  for(let i=0;i<3;i++){
   put(x-1.36+i*1.36,.42,62.42,1.34,.70,.52,0xe4e5e2,cube);box(x-1.36+i*1.36,.42,62.155,.006,.66,.01,D)
   box(x-1.36+i*1.36+.12,.66,62.15,.16,.014,.02,D)
  }
  box(x,.785,62.41,4.1,.03,.56,oak,scene,0,cube,timber);solid(x,62.42,4.1,.54)
  // Binders, printer, trays.
  const n=Math.floor(rand()*7)+3
  for(let i=0;i<n;i++)put(x-1.7+i*.082,.96,62.46,.074,.32,.28,[0x26415a,0x8f2c22,0x3b444a,0xd8b11d][Math.floor(i/3)%4],cube)
  if(Math.round(x/4.5)%3===1){put(x+1.1,.95,62.42,.52,.30,.44,0x3a4146);put(x+1.1,1.11,62.42,.46,.03,.36,0x23282c);box(x+1.1,.90,62.19,.3,.02,.1,W)}
 }
 // Wall clock and door in the free centre bay.
 const late=-1.84
 tube(late,3.42,62.74,.62,.05,.62,K,scene,0,PI/2);tube(late,3.42,62.705,.56,.02,.56,W,scene,0,PI/2)
 for(let i=0;i<12;i++){const a=i*PI/6;box(late-.235*Math.sin(a),3.42+.235*Math.cos(a),62.69,.012,.05,.006,K,scene,a)}
 const hands=[[.13,.024],[.21,.015]].map(([l,w],i)=>{const g=group(late,3.42,62.686-i*.004);box(0,l/2-.02,0,w,l+.04,.004,K,g);return g});tube(late,3.42,62.68,.035,.012,.035,K,scene,0,PI/2)
 box(0,1.09,62.76,1.06,2.18,.09,0x8d989d);box(0,1.07,62.70,.94,2.08,.05,oak,scene,0,cube,timber)
 tube(-.36,1.05,62.65,.022,.14,.022,S,scene,PI/2);sign('KEIN DURCHGANG',0,1.55,62.665,.46,.10,scene,PI,'#f2f2ee','#b5201a')
 const people=[]
 const staffed={'-18':1,'-13.5':3,'-4.5':0,'9':2,'13.5':1}
 for(let x=-18;x<=18;x+=4.5){
  if(!x)continue
  const z=56.02
  // Height-adjustable desk with cable tray and screen panel.
  box(x,.735,z,2.9,.028,1.0,oak,scene,0,cube,timber);box(x,.716,z,2.86,.012,.96,D)
  for(const s of sides){
   put(x+s*1.12,.37,z+.12,.10,.70,.075,D);put(x+s*1.12,.022,z+.02,.09,.04,.82,D);put(x+s*1.12,.69,z,.07,.05,.78,D)
   for(const e of sides)tube(x+s*1.12,.012,z+.02+e*.36,.05,.024,.05,K)
  }
  box(x,.60,z+.33,2.1,.05,.18,D);box(x,.55,z+.33,2.1,.008,.24,D)
  put(x,.93,z+.53,2.84,.62,.035,felt,cube);box(x,1.245,z+.53,2.84,.012,.04,S)
  // Two 32-inch displays on gas arms.
  tube(x,.97,z+.38,.045,.46,.045,S);tube(x,.752,z+.38,.13,.018,.13,D)
  for(const s of sides){
   const a=s*.13,mx=x+s*.385,mz=z+.20-.045
   box(x+s*.19,1.17,z+.33,.40,.05,.045,S,scene,0,round,paint,0,s*.22)
   const g=group(mx,1.18,mz);g.rotation.y=PI+a
   box(0,0,-.018,.738,.436,.026,K,g);box(0,-.02,-.045,.34,.22,.035,D,g,0,round)
   plane((x>0?boards:dashboards)[Math.abs(x/4.5+s)%4],0,.004,-.002,.712,.402,g,0)
   box(.30,-.209,-.003,.05,.004,.004,0x3bd16f,g)
  }
  // Keyboard with individual rows, mouse, telephone, paper and personal things.
  const kx=x-.02,kz=z-.30
  put(kx,.757,kz,.44,.016,.14,K);for(let r=0;r<5;r++)for(let i=0;i<14;i++)box(kx-.195+i*.030,.768,kz-.05+r*.025,.024,.008,.020,0x3a4147)
  put(kx-.34,.754,kz,.22,.006,.19,0x22282c);put(kx-.33,.768,kz,.058,.028,.10,K)
  put(x-1.10,.775,z-.02,.20,.045,.21,K,round,.25);put(x-1.15,.808,z-.02,.05,.035,.20,D,round,.25);box(x-1.06,.803,z+.03,.08,.006,.05,0x7ba0a3,scene,0,cube,paint,0,.25)
  const seed=Math.round(x*2)
  if(seed%2===0||staffed[x]!==undefined){
   const mug=[0xffd000,0xe8e8e4,0x2d5575,0xb23a2c][Math.abs(seed)%4]
   tube(x+.62,.798,z-.20,.078,.092,.078,mug);tube(x+.62,.8445,z-.20,.066,.002,.066,0x2b190e);box(x+.67,.80,z-.20,.035,.05,.012,mug)
   for(let i=0;i<4;i++)box(x+.95+rand()*.02,.752+i*.0022,z-.14+rand()*.02,.21,.002,.297,0xf3f3ef,scene,0,cube,paint,0,-.12+rand()*.1)
   tube(x+.90,.763,z-.18,.009,.14,.009,0x1f4e8c,scene,PI/2)
  }
  if(staffed[x]===undefined){put(x+.98,.86,z+.18,.012,.05,.012,K);tube(x+1.12,.86,z+.26,.075,.22,.075,0x9fc4d4)}
  // Mobile pedestal.
  put(x+1.06,.33,z-.05,.40,.54,.56,0xdadcda,cube);for(let i=0;i<3;i++){box(x+1.06,.17+i*.17,z-.335,.37,.15,.012,0xeceeec);box(x+1.06,.225+i*.17,z-.345,.12,.012,.012,D)}
  solid(x,z,2.9,1.0)
  chair(x,z-(staffed[x]===undefined?.62+rand()*.35:.85),staffed[x]===undefined?(rand()-.5)*1.3:0)
  if(staffed[x]!==undefined){
   const p=group(x,.012,z-.85);p.rotation.y=PI
   const model=employee(p,staffed[x],'office');model.typing=true
   const pose=mobilePose(model,true)
   people.push({pose,model,phase:x*1.7,x,habit:people.length})
  }
 }
 function chair(x,z,turn){
  const g=group(x,0,z);g.rotation.y=turn
  const b=(px,py,pz,w,h,d,c,rx=0,ry=0,geo=round)=>box(px,py,pz,w,h,d,c,g,0,geo,paint,rx,ry)
  for(let j=0;j<5;j++){
   const a=PI*2*j/5
   b(.16*Math.sin(a),.085,.16*Math.cos(a),.05,.035,.33,K,-.09,a)
   for(const e of sides)tube(.31*Math.sin(a)+e*.018*Math.cos(a),.034,.31*Math.cos(a)-e*.018*Math.sin(a),.062,.02,.062,K,g,PI/2)
  }
  tube(0,.24,0,.055,.30,.055,K,g);tube(0,.35,0,.032,.16,.032,S,g)
  b(0,.415,-.01,.26,.05,.30,K);b(0,.475,.01,.50,.075,.49,cloth);b(0,.50,.21,.46,.05,.10,cloth)
  b(0,.55,-.27,.07,.30,.03,K,-.12)
  b(0,.80,-.275,.46,.50,.035,0x3a444b,-.13);b(0,.99,-.303,.47,.05,.05,K,-.13);b(0,.60,-.25,.45,.05,.05,K,-.13)
  for(const s of sides){b(s*.225,.80,-.27,.025,.46,.045,K,-.13);b(s*.285,.57,-.02,.03,.20,.05,K);b(s*.285,.68,.02,.075,.03,.25,K);b(s*.25,.46,-.02,.09,.03,.05,K)}
  b(0,1.13,-.335,.27,.13,.045,cloth,-.05);for(const s of sides)b(s*.045,1.045,-.328,.018,.17,.016,S,-.10)
  shadow(0,0,.95,.95,g,0x081321,.6);solid(x,z,.58,.58)
 }
 // Shift supervisor in front of the video wall.
 const chief=group(-1.75,.012,60.2);chief.rotation.y=PI-.42;solid(-1.75,60.2,.5,.5)
 const leader=mobilePose(employee(chief,2,'office'),false)
 const tablet=group(0,1.12,-.375,chief);tablet.rotation.x=.72
 box(0,0,0,.255,.012,.185,K,tablet,0,round);
 const report=texture(512,352,()=>{})
 // Rows of the running plant: name, figure, length of the bar, true for a warning.
 const tell=rows=>{
  const u=report.image.getContext('2d'),w=512,h=352
  u.fillStyle='#0c1c2b';u.fillRect(0,0,w,h);u.fillStyle='#ffe000';u.fillRect(0,0,w,7)
  u.fillStyle='#f2f6f8';u.font='bold 30px Arial';u.fillText('WAMAS  /  Schicht',22,46)
  rows.forEach(([n,v,f,bad],i)=>{const y=92+i*64;u.fillStyle='#b9c8d2';u.font='22px Arial';u.fillText(n,22,y);u.fillStyle='#fff';u.textAlign='right';u.fillText(v,490,y);u.textAlign='left';u.fillStyle='#24394b';u.fillRect(22,y+10,468,13);u.fillStyle=bad?'#f0a63a':'#3ccfb4';u.fillRect(22,y+10,468*f,13)})
  report.needsUpdate=true
 }
 const face=group(0,.0072,0,tablet);face.rotation.x=-PI/2;plane(report,0,0,0,.232,.160,face,0)
 // Whiteboard and pinned layouts at the west wall, filing cabinets opposite.
 box(-20.84,1.75,55.4,.04,1.3,2.6,W);for(const e of sides){box(-20.82,1.75+e*.65,55.4,.05,.03,2.6,S);box(-20.82,1.75,55.4+e*1.3,.05,1.3,.03,S)}
 const plan=texture(1024,512,(u,w,h)=>{
  u.fillStyle='#fbfbf8';u.fillRect(0,0,w,h);u.fillStyle='#1d3c58';u.font='bold 34px Arial';u.fillText('SCHICHTPLAN  KW 51',36,54)
  u.font='22px Arial';const names=['J. Keller','S. Tanaka','D. Mbeki','L. Frei','R01 Retouren','Wartung RBG 04']
  names.forEach((n,i)=>{
   u.fillStyle='#333c42';u.fillText(n,36,112+i*58);u.strokeStyle='#c9ced0';u.beginPath();u.moveTo(30,126+i*58);u.lineTo(w-30,126+i*58);u.stroke()
   for(let j=0;j<5;j++){u.fillStyle=['#4d9f6b','#e4b423','#4d82ad','#d8dcdd'][(i*3+j*2)%4];u.fillRect(300+j*136,90+i*58,122,25)}
  })
 })
 plane(plan,-20.812,1.78,55.4,2.5,1.2,scene,PI/2)
 for(let i=0;i<6;i++){put(20.62,.98,53.0+i*.46,.44,1.94,.445,i%2?0xc6cccd:0xd3d8d8,cube);box(20.39,1.1,53.12+i*.46,.02,.12,.02,D);}
 solid(20.6,54.15,.5,2.8)
 // Meeting table with stools beside the east glazing.
 // Safety stripes on the glass keep the front visible for people walking by.
 for(const s of sides)for(let i=0;i<62;i++)box(s*(1.7+i*.31),1.42,50.972,.17,.05,.004,0xe9edee)
 const pots=[[-19.9,52.0],[19.9,61.3],[-19.9,61.4]]
 for(const [x,z] of pots){put(x,.21,z,.42,.42,.42,0x3b4448);box(x,.415,z,.36,.02,.36,0x2a1f16);solid(x,z,.44,.44)}
 return {pots:pots.map(([x,z])=>[x,z+LOFT[1]]),tell,update(t){
  const now=t+CLOCK+clock.shift;hands[0].rotation.z=now/43200*2*PI;hands[1].rotation.z=now/3600*2*PI
  for(const {pose,model,phase,habit} of people){
   // Everyone works at their own rhythm: typing, using the mouse, leaning back.
   const wave=(rate,offset,edge)=>T.MathUtils.smoothstep(Math.sin((t+phase)*rate+offset),edge,edge+.28)
   model.lap=wave(.11,habit*2.1+.9,.45);model.mouse=wave(.19,habit*1.7+2.2,-.15)*(1-model.lap)
   model.recline=.15*model.lap-.05*wave(.15,habit*2.9,.3)*(1-model.lap)+.012*Math.sin((t+phase)*1.4)
   const q=t+phase,type=Math.sin(q*.23)>-.35?1:0
   const key=.006*Math.sin(q*9.1)*type,shift=.012*Math.sin(q*1.3)*type
   const glance=.42*(T.MathUtils.smoothstep(Math.sin(q*.17),.25,.6)-T.MathUtils.smoothstep(Math.sin(q*.17+2.6),.25,.6))
   pose(.01+shift,-.495+.004*Math.sin(q*.9),.805+key,.118,0,0,glance)
  }
  leader(0,-.365+.004*Math.sin(t*.8),1.085+.004*Math.sin(t*1.1),.142,0,0,.16*Math.sin(t*.21))
 }}
}
