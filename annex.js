// What the supporting areas look like: loads, trucks and people follow the state
// of ancillary.js. Nothing here has a clock of its own.
import {Ancillary,totePlace,cartPlace,bundlePlace,layer,bundles,boxPlace,slide,perParcel,perCage,displayPlace,packPlace,packs,crate,tray,blankPile,blankStore,cab} from './ancillary.js'
import {mobilePose,gait} from './crew.js'


const PI=Math.PI,clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clip(x);return x*x*(3-2*x)}
const wrap=a=>a-2*PI*Math.round(a/(2*PI)),facing=a=>Math.atan2(-Math.cos(a),-Math.sin(a))

export function buildAnnex(api){
 const {T,scene,box,tube,glow,group,plane,sign,line,solid,openBin,pallet,truck,robot,employee,lineMonitor,texture,range,round,cube,cyl,flat,softMat,paperMat,labelMat,binMat,K,D,W,S,Y,B,red,sides,F}=api
 const flow=new Ancillary(),zinc=0xa9b0b3,blue=0x274f78,ink=0x081321
 const show=(g,on)=>{if(g.visible!==on)g.visible=on}
 const soft=(g,w,d)=>{range(300);box(0,.014,0,w,1,d,ink,g,0,flat,softMat)}

 // ---- Pools. Each model owns every part it can ever show.
 const goods=[0xc9a274,0x2f5f8c,0xd7d8d2,0x9f2f25,0x86684a]
 function tote(p,x,y,z,turn,c){
  const g=group(x,y,z,p);g.rotation.y=turn
  range(70);openBin(0,.012,0,.584,.285,.384,c,g)
  range(24);for(const s of sides){box(s*.301,.262,0,.012,.045,.15,K,g);box(s*.12,.15,.2025,.13,.08,.005,W,g,0,cube,labelMat)}
  return g
 }
 function fill(p,k){
  const g=group(0,0,0,p);range(42)
  box(-.14,.12,.02,.25,.2,.31,goods[k%5],g,0,cube,k%5?api.paint:paperMat);box(.13,.10,-.07,.23,.16,.19,goods[(k+2)%5],g);box(.14,.11,.11,.2,.18,.13,goods[(k*2+1)%5],g,0,cube,paperMat)
  return g
 }
 // Totes with a visible filling on the topmost full one of every column.
 function totes(p,type,columns,levels,c){
  const list=[],top=[],turn=type==='cage'?PI/2:0
  for(let n=0;n<columns*levels;n++){const [x,y,z]=totePlace(type,n);list.push(tote(p,x,y,z,turn,c))}
  for(let k=0;k<columns;k++){const g=fill(p,k+levels);const [x,,z]=totePlace(type,k);g.position.set(x,0,z);g.rotation.y=turn;top.push(g)}
  return l=>{
   list.forEach((g,n)=>show(g,n<l.totes))
   top.forEach((g,k)=>{let j=-1;for(let n=k;n<l.full;n+=columns)j=n;show(g,j>=0);if(j>=0)g.position.y=totePlace(type,j)[1]})
  }
 }
 // The closed carton as it leaves the packing line, origin at the middle of its base.
 function carton(p,tone=0){
  const g=group(0,0,0,p);g.rotation.order='YXZ';range(90)
  box(0,.132,0,.534,.264,.357,[0xcc9f6a,0xc79966,0xc39360][tone%3],g,0,cube,paperMat);box(0,.262,0,.55,.006,.379,0xdcb886,g,0,cube,paperMat)
  range(45);for(const s of sides){box(s*.272,.244,0,.0055,.041,.379,0xbc8b57,g);box(0,.244,s*.187,.538,.041,.0055,0xc59260,g)}
  box(0,.2662,.12,.16,.0014,.133,W,g,0,cube,labelMat);return g
 }
 // Sales display: a tray whose back and side walls carry the next one, filled with the packs of one tote.
 const prints=[0xb8402f,0x2f7a86,0xd39a2e]
 function pack(p,n){const [x,z]=packPlace(n),g=group(x,.10,z,p);range(45);box(0,0,0,.086,.17,.080,prints[Math.floor(n/6)%3],g,0,cube,paperMat);box(0,.03,.0405,.060,.05,.002,W,g);range(20);box(0,-.035,.0405,.05,.014,.002,0x24292c,g);return g}
 function display(p,filled){
  const g=group(0,0,0,p);range(110)
  box(0,.008,0,.58,.016,.37,0xe7e3d8,g,0,cube,paperMat);box(0,.20,-.179,.58,.40,.012,prints[0],g,0,cube,paperMat);for(const s of sides)box(s*.284,.20,0,.012,.40,.346,prints[0],g,0,cube,paperMat)
  box(0,.036,.179,.58,.072,.012,0xe7e3d8,g,0,cube,paperMat);sign('ALBA',0,.30,-.172,.34,.12,g,0,'transparent','#ffffff')
  // In the cage a row of packs is one piece.
  if(filled)for(let k=0;k<4;k++){const z=packPlace(k*6)[1];range(110);box(0,.10,z,.546,.17,.080,prints[k%3],g,0,cube,paperMat);range(30);for(let i=0;i<5;i++)box((i-2)*.092,.10,z+.0005,.005,.171,.081,0x3a2f28,g)}
  return g
 }
 const blank=(p,x=0,y=0,z=0)=>{const g=group(x,y,z,p);range(60);box(0,0,0,.62,.02,.42,0xd6b184,g,0,cube,paperMat);box(0,.0105,0,.56,.001,.36,prints[0],g,0,cube,paperMat);return g}
 function frame(){
  const g=group();range(75)
  box(0,.19,0,.80,.03,.72,zinc,g)
  for(const s of sides)for(const e of sides){tube(e*.34,.08,s*.30,.14,.04,.14,K,g,0,PI/2);box(e*.39,1.035,s*.35,.028,1.70,.028,zinc,g)}
  for(const s of sides)box(0,1.87,s*.35,.80,.028,.028,zinc,g)
  for(const h of [.75,1.35])box(-.395,h,0,.006,.035,.70,0x2f63a8,g)
  range(48);for(const s of sides){for(let k=0;k<8;k++)box(0,.3+k*.2,s*.35,.78,.009,.009,zinc,g);for(let k=-3;k<4;k++)box(k*.098,1.035,s*.35,.007,1.65,.007,zinc,g)}
  soft(g,1.4,1.3);return g
 }
 const makers={
  pallet(){const g=group();range(90);pallet(0,0,0,0,g);soft(g,2.2,1.8);return {g,set:totes(g,'pallet',4,4,Y)}},
  cage(){const g=frame();return {g,set:totes(g,'cage',2,4,Y)}},
  parcels(){const g=frame(),strap=group(0,0,0,g),list=Array.from({length:perParcel},(_,n)=>{const q=carton(g,n*7%5);q.position.set(...boxPlace(n));q.rotation.y=PI/2+(n*29%7-3)*.008;return q})
   for(const h of [.72,1.32]){box(.405,h,0,.005,.045,.72,0xe0662a,strap);box(.41,h,.12,.014,.06,.05,K,strap)}
   return {g,set:l=>{list.forEach((q,n)=>show(q,n<l.boxes));show(strap,!!l.strapped)}}},
  displays(){const g=frame(),list=Array.from({length:perCage},(_,n)=>{const q=display(g,true);q.position.set(...displayPlace(n));q.rotation.y=PI/2;return q});return {g,set:l=>list.forEach((q,n)=>show(q,n<l.displays))}},
  empty(){
   const g=group(),list=[];range(80)
   for(let k=0;k<14;k++){const p=group((k*37%11-5)*.004,k*.168,(k*53%13-6)*.004,g);pallet(0,0,0,0,p);list.push(p)}
   soft(g,2.2,1.8);return {g,set:l=>list.forEach((p,k)=>show(p,k<l.n))}
  },
  lids(){
   const g=group(),list=[];range(90);pallet(0,0,0,0,g)
   for(let k=0;k<bundles;k++){
    const p=group(bundlePlace(k)[0]+(k*29%7-3)*.002,bundlePlace(k)[1],(k*17%7-3)*.003,g);range(80)
    box(0,layer/2-.002,0,.57,layer-.006,.76,[0xcfa877,0xc39b69,0xd6b184][k%3],p,0,cube,paperMat)
    range(34);for(const s of sides){box(0,layer/2,s*.2,.578,layer,.013,0xe9ebe6,p);for(let j=1;j<5;j++){box(0,j*.03-.003,s*.3805,.56,.0035,.003,0x8c6a45,p);box(s*.2855,j*.03-.003,0,.003,.0035,.75,0x8c6a45,p)}}
    list.push(p)
   }
   soft(g,2.2,1.8);return {g,set:l=>list.forEach((p,k)=>show(p,k<l.lids))}
  }
 }
 const pools={},size={pallet:29,cage:50,parcels:9,displays:6,empty:7,lids:35}
 for(const type in size){pools[type]=Array.from({length:size[type]},()=>{const m=makers[type]();m.g.position.y=-9;m.free=true;m.parts=[];m.g.traverse(o=>m.parts.push(o));return m})}
 const worn=new Map()
 // Every part has its own visibility, so a free model sinks out of sight instead.
 function loads(){
  for(const [l,m] of worn)if(!flow.loads.has(l)||m.type!==l.type){m.free=true;m.g.position.y=-9;worn.delete(l)}
  for(const l of flow.loads){
   let m=worn.get(l)
   if(!m){m=pools[l.type].find(q=>q.free);if(!m)throw new Error('No model left for '+l.type);m.free=false;m.type=l.type;m.key='';worn.set(l,m)}
   const p=m.g.position;p.set(l.x,l.y,l.z);m.g.rotation.y=-l.a
   const key=l.n+'/'+l.totes+'/'+l.full+'/'+l.lids+'/'+l.boxes+'/'+l.displays+'/'+!!l.strapped
   if(m.key!==key){m.key=key;m.set(l)}
  }
 }

 // ---- Fork trucks with their drivers.
 const forks=[flow.fork1,flow.fork2].map((m,i)=>{
  const model=truck(m.x,m.z,0,true),seat=group(0,.643,-.143,model.p);seat.rotation.y=PI
  const drive=mobilePose(employee(seat,i+4),true)
  range(300)
  // Charging cable, plugged in only while the truck stands in its bay.
  const cable=group(0,0,0),a=i?[-18.38,1.45,62.55]:[79.45,1.45,-56.4],b=i?[-18.7,.98,60.55]:[78.02,.98,-56.75]
  let last=a
  for(let k=1;k<=12;k++){
   const u=k/12,p=a.map((v,j)=>v+(b[j]-v)*u-(j===1?1.7*u*(1-u):0)),d=p.map((v,j)=>v-last[j]),h=Math.hypot(d[0],d[2]),len=Math.hypot(h,d[1])
   box((p[0]+last[0])/2,(p[1]+last[1])/2,(p[2]+last[2])/2,.036,len+.012,.036,0x2c3236,cable,0,cyl,api.paint,Math.atan2(h,d[1]),Math.atan2(d[0],d[2]));last=p
  }
  box(...b,.10,.16,.12,red,cable)
  let look=0
  return dt=>{
   const c=Math.cos(m.a),s=Math.sin(m.a),x=m.x-.753*c,out=Math.abs(m.x-.2*c),ground=.09*smooth((out-77)/2.4)
   model.move({bodyX:x,bodyZ:-.753*s,ground,yaw:-m.a,tilt:0,lift:Math.max(m.lift,ground),steer:m.steer,distance:m.distance},m.z)
   const leg=m.op?.cleared&&m.op.legs?.[m.op.k],lifting=m.op?.fork!==undefined
   // Looks over the shoulder in reverse and up the mast while lifting.
   look+=clip((leg?.rev?-1.15:0)-look,-2.2*dt,2.2*dt)
   drive.lever=clip((drive.lever||0)+(lifting?3:-3)*dt);drive.nod=lifting?.10:0
   drive(0,-.406,.811,.144,0,0,look+(leg?.10*Math.sin(flow.time*.7+i):.16*Math.sin(flow.time*.3+i)),-m.steer*3.35)
   show(cable,!!m.charging)
  }
 })
 // Wall charger of the bay at the east wall.
 box(79.42,1.1,-57,.42,1.36,.82,blue,scene,0,round);box(79.42,.21,-57,.36,.42,.7,D);box(79.2,1.42,-57,.02,.28,.5,K);glow(79.186,1.44,-57,.006,.1,.16,0x1c8c78)
 sign('L 07',79.2,1.92,-57,.36,.17,scene,-PI/2);box(78.72,.06,-57,.16,.12,1.4,Y);solid(79.2,-57,.8,.9)
 for(const e of sides)line(77.2,-57+e*1.5,4.4,.09)
 sign('BATTERIELADEN',79.62,3.1,-56.1,2.4,.36,scene,-PI/2,'#ffffff','#1c2328')

 // ---- People. A picker walks from the cart to the load and back; hands and load share one point.
 // Height of the low platform on the route train under the feet of whoever steps up or down.
 const deck=(x,z)=>{const t=flow.train,c=Math.cos(t.a),s=Math.sin(t.a),u=x-t.x+cab*c,v=z-t.z+cab*s;return Math.abs(u*c+v*s)<.45?.14*smooth((.68-Math.abs(v*c-u*s))/.24):0}
 function person(m,variant,reach,handle){
  const p=group(m.x,0,m.z),pose=mobilePose(employee(p,variant),false),carry=group(0,0,0)
  const full=tote(carry,0,-.15,0,0,Y),inside=fill(full,variant),article=group(0,0,0,carry),lid=group(0,0,0,carry),parcel=carton(carry);parcel.position.y=-.13
  range(60);box(0,0,0,.24,.17,.19,0xc9a274,article,0,cube,paperMat);box(0,0,0,.76,layer,.57,0xcfa877,lid,0,cube,paperMat);for(let j=1;j<8;j++){box(0,(j/8-.5)*layer,0,.763,.0025,.573,0x8c6a45,lid)}for(const s of sides)box(s*.2,0,0,.013,layer+.004,.576,0xe9ebe6,lid)
  let x=m.x,z=m.z,a=m.a,pace=0,spin=0,glance=0,side2=0,step=0,stride=0,loose=0,under=0,hand=[.42,1],before=m.distance,bend=0
  // Without a load the arms hang down; the handle is taken when moving in.
  const relaxed=()=>!m.aboard&&(m.kind==='walk'||m.kind==='cage'&&!m.load&&!m.op?.slow)
  let span=handle[2],side=.2
  carry.rotation.order='YXZ';p.userData.carry=carry
  const parts=[full,inside,article,lid,parcel]
  // Kitting: the finished display, one pack held near its top, flat blanks.
  let flat=null
  if(m===flow.builder){const q=display(carry),one=pack(carry,0);q.position.y=-.15;for(let n=0;n<packs;n++)pack(q,n);one.position.set(0,-.06,0);flat=blank(carry);parts.push(q,one,flat)}
  return (dt,eye)=>{
   const w=m.work,c=Math.cos(m.a),s=Math.sin(m.a),grab=m.aboard?[.41,.98,.20]:handle
   let tx=m.x-reach*c,tz=m.z-reach*s,ta=m.a,far=relaxed()?.13:grab[0],height=relaxed()?.80:grab[1],item=null,free=false,more=0
   let at=0,q=null,grip=/article|pack/.test(m.carry||w?.item)?0:.12,lift=0
   const small=(m.carry||w?.item)==='pack'
   if(w?.stand){
    // Walk to the load, reach, take it, draw it in, turn and walk, put it down.
    const u=w.u,first=u<.46,goal=w.stand[first?0:1]
    q=first?w.from:w.to
    tx=goal[0];tz=goal[1];free=true
    if(w.via){const e=w.via[1]+.12;if((tz>e)!==(z>e)&&(tz>e?Math.abs(x-w.via[0])>.06:true)||z>e&&Math.abs(tx-x)>.3){more=Math.hypot(tx-w.via[0],tz-w.via[1]);[tx,tz]=w.via}}
    if(q)ta=Math.atan2(q[2]-z,q[0]-x)
    if(q)at=first?smooth((u-.21)/.13)*(1-smooth((u-(w.item==='box'?.39:.37))/(w.item==='box'?.07:.09))):smooth((u-.66)/.14)*(1-smooth((u-.84)/.11))
    // A carton is lifted over the end stop before it is drawn in, and stays above it until the turn has carried it past.
    if(w.item==='box')lift=(.33+.18*(1-at))*smooth((u-.36)/.045)*(1-smooth((u-.54)/.12))
   }
   if(w?.stand||m.carry){far=.38;height=small?1.36:/blank/.test(m.carry||w?.item)?1.22:m===flow.builder?1.10:1.03}   // at the kitting bench the base stays above the top
   // 0: resting or carrying in front of the body, 1: hands at the place itself.
   // The load follows one path between the two, so it can never jump.
   const e=far+grip,ca=Math.cos(a),sa=Math.sin(a)
   let px=x+e*ca,py=height,pz=z+e*sa,aside=0
   // Packs go in and out over the rim: first across, then down.
   if(at){const u=small?smooth(at*1.4):at,v=small?smooth((at-.35)/.65):at;px+=(q[0]-px)*u;py+=(q[1]-py)*v;pz+=(q[2]-pz)*u}
   py+=lift
   if(at||m.carry){
    const u=(px-x)*ca+(pz-z)*sa
    far=clip(u-grip,.16,.80);aside=clip((pz-z)*ca-(px-x)*sa,-.30,.30);height=py
   }
   if(m.carry)item=[px,py,pz]
   // Body: speed and turning rate build up and die down.
   const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz),rest=d+more,want=Math.min(free?1.35:Math.max(1.35,m.v+.4),(free?0:m.v)+Math.sqrt(2*2.4*Math.max(0,rest-.004)))
   pace+=clip(want-pace,-5*dt,2.6*dt);let ds=d>3?d:Math.min(d,pace*dt)
   const off=wrap(ta-a);spin+=clip(Math.sign(off)*Math.min(2.9,Math.sqrt(2*6*Math.abs(off)))-spin,-9*dt,9*dt)
   // On the platform the feet stand still and the train moves.
   if(m.aboard){x=tx;z=tz;a=ta;ds=spin=pace=0}
   else{
    if(d>1e-6){x+=dx/d*ds;z+=dz/d*ds}
    if(d>3){a=ta;spin=pace=0}else if(Math.abs(off)<=Math.abs(spin*dt)){a=ta}else a+=spin*dt
   }
   p.position.set(x,Math.abs(x)>80?.09:m===flow.runner?deck(x,z):0,z);p.rotation.y=facing(a)
   const v=dt?Math.min(1.6,ds/dt):0,round=Math.abs(off)>.04&&!m.aboard?Math.abs(spin):0
   stride+=clip(Math.max(clip(v/1.1),.38*clip(round/1.2))-stride,-4*dt,4*dt)
   step+=(ds>1?0:ds)*(Math.cos(Math.atan2(dz,dx)-a)<-.3?-1:1)*gait/Math.max(.35,stride)+round*dt*1.9
   const quick=m.carry||at>.9?9:2.6
   hand[0]+=clip(far-hand[0],-quick*dt,quick*dt);hand[1]+=clip(height-hand[1],-quick*dt,quick*dt);side2+=clip(aside-side2,-quick*dt,quick*dt)
   bend+=clip((w?.stand||m.carry?clip((.92-hand[1])*1.5,0,1.05):0)-bend,-2.4*dt,2.4*dt)
   span+=clip((m.carry?/article|pack/.test(m.carry)?.07+.03*(m.carry==='article'):m.carry==='lids'?.295-.085*under:m.carry==='box'?side:.29:relaxed()?.27:grab[2])-span,-.8*dt,.8*dt)
   parts.forEach((g,k)=>show(g,!!item&&[m.carry==='full'||m.carry==='empty',m.carry==='full',m.carry==='article',m.carry==='lids',m.carry==='box',m.carry==='display',m.carry==='pack',/blank/.test(m.carry)][k]))
   if(item){
    // Totes are held by the handles at their short ends and swing into line with their place.
    const held=-a+(m.carry==='lids'?0:/blank|display/.test(m.carry)?-PI/2:PI/2),place=w?.yaw?.[w.u<.46?0:1]
    carry.position.set(...item);carry.rotation.y=held
    if(flat)flat.scale.y=m.carry==='blanks'?8:1
    if(place!==undefined&&at){let o=place-held;o-=PI*Math.round(o/PI);carry.rotation.y+=o*at}
    // A carton comes off the slope lengthwise and goes across into the roll cage.
    if(m.carry==='box'){const turned=smooth((w.u-.50)/.24);carry.rotation.y=PI-a+PI/2*turned;carry.rotation.z=slide.pose(slide.len)[2]*(1-smooth((w.u-.36)/.06));side=.20+.085*turned}
   }
   if((x-eye.x)**2+(z-eye.z)**2>75**2)return
   loose+=clip((relaxed()&&!m.carry&&!w?.stand?1:0)-loose,-2.2*dt,2.2*dt);pose.loose=smooth(loose)
   // A flat bundle rests on the open hands until it is put down.
   under+=clip((m.carry==='lids'&&!(w?.stand&&w.u>.64)?1:0)-under,-3*dt,3*dt);pose.under=under
   pose.bend=bend
   const holding=!!m.carry
   pose.life=flow.time+variant*5.3;glance+=clip((!w?.stand&&!holding&&m.v<.05?1:0)-glance,-1.5*dt,.6*dt);pose.glance=smooth(glance)
   pose.grasp=m.kind==='cage'&&!w?.stand&&(!!m.load||!!m.aboard)
   pose(side2,-hand[0],hand[1]-under*(layer/2+.022),span,step,stride,holding?0:.12*Math.sin(flow.time*.4+variant))
  }
 }
 const people=[...flow.pickers.map((m,i)=>person(m,i?5:3,0,[.40,.99,.2])),person(flow.runner,7,.38,[.50,1.06,.33]),person(flow.handler,6,0,[.27,.92,.2]),person(flow.loader,1,0,[.27,.92,.2]),person(flow.runner2,0,.38,[.50,1.06,.33]),person(flow.builder,11,0,[.27,.92,.2])]
 // Picking carts with four order totes.
 const carts=flow.pickers.map((m,i)=>{
  const g=group(0,0,0),list=[],full=[];range(70)
  for(const y of [.24,.83])box(.85,y,0,.94,.03,.50,zinc,g)
  for(const s of sides)for(const e of sides){box(.85+s*.45,.50,e*.235,.03,.80,.03,blue,g);tube(.85+s*.38,.07,e*.2,.12,.035,.12,K,g,0,PI/2)}
  box(.40,1.0,0,.03,.03,.46,K,g);for(const e of sides)box(.40,.92,e*.22,.03,.18,.03,blue,g)
  box(.46,1.17,.0,.03,.2,.28,K,g,.25,round);glow(.443,1.175,0,.004,.15,.23,0x2a6f8c,g)
  for(let n=0;n<4;n++){const [x,y]=cartPlace(n);list.push(tote(g,x,y,0,PI/2,Y));const f=fill(g,n+i);f.position.set(x,y,0);f.rotation.y=PI/2;full.push(f)}
  range(300);box(.85,.014,0,1.6,1,1.1,ink,g,0,flat,softMat)
  return ()=>{g.position.set(m.x,0,m.z);g.rotation.y=-m.a;list.forEach((t,n)=>show(t,n<m.totes));full.forEach((t,n)=>show(t,n<m.totes&&m.has>>n&1&&(n>1||m.totes<=n+2)))}
 })

 // ---- Tour chutes: transfer strip, sheet metal slide, gravity rollers, end stop.
 const chutes=flow.chutes.map((c,k)=>{
  const z=c.z,[,p1,p2,p3]=slide.p,run=(a,b,y,w,h,color,v=0,m)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),r=Math.atan2(b[1]-a[1],b[0]-a[0]);box((a[0]+b[0])/2-y*Math.sin(r),(a[1]+b[1])/2+y*Math.cos(r),z+v,l,h,w,color,scene,r,cube,m)}
  range(300)
  box(62.545,F.H-.04,z,.10,.05,.62,K);tube(62.545,F.H-.032,z,.055,.62,.055,S,scene,0,PI/2)
  run(p1,p2,-.012,.64,.02,S,0,api.steel);for(const s of sides){run(p1,p2,.05,.03,.20,Y,s*.335);run(p2,p3,.035,.03,.17,Y,s*.335)}
  range(120);for(let u=.12;u<1;u+=.22)run([p1[0]+(p2[0]-p1[0])*u,p1[1]+(p2[1]-p1[1])*u],[p1[0]+(p2[0]-p1[0])*u+.05,p1[1]+(p2[1]-p1[1])*u-.0257],-.055,.66,.06,D)
  range(45);const L=Math.hypot(p3[0]-p2[0],p3[1]-p2[1]),n=Math.round(L/.083)
  for(let q=0;q<n;q++){const u=(q+.5)/n;tube(p2[0]+(p3[0]-p2[0])*u,p2[1]+(p3[1]-p2[1])*u-.026,z,.05,.63,.05,S,scene,0,PI/2)}
  range(300);box(68.93,1.10,z,.04,.24,.70,D);box(68.905,1.12,z,.012,.17,.62,K)
  for(const s of sides){
   box(68.7,.50,z+s*.33,.06,.98,.06,S);box(68.7,.012,z+s*.33,.16,.024,.13,S);box(67.0,.63,z+s*.33,.06,1.22,.06,S);box(67.0,.012,z+s*.33,.16,.024,.13,S)
   box(64.9,1.16,z+s*.33,.06,2.32,.06,S);box(64.9,.012,z+s*.33,.16,.024,.13,S)
  }
  box(68.7,.35,z,.05,.05,.62,S);box(67.0,.35,z,.05,.05,.62,S);box(64.9,1.2,z,.05,.05,.62,S)
  range(40);box(68.55,1.20,z+.37,.05,.06,.03,K);glow(68.55,1.205,z+.353,.012,.012,.004,0x55ff88);range(300)
  sign('STOPP '+(k+1),68.957,1.10,z,.54,.2,scene,PI/2,'#ffd400','#14202a')
  api.shadow(67.9,z,2.4,1.1)
  const list=Array.from({length:12},(_,q)=>carton(undefined,q))
  return ()=>list.forEach((g,q)=>{const b=c.queue[q];show(g,!!b);if(b){const [x,y,r]=slide.pose(b.s);g.position.set(x,y,z);g.rotation.z=r}})
 })
 solid(66.9,20.8,4.2,5.8)
 {
  // Frame across the chute ends with the board of the tour, end of the sorter line.
  range(300);for(const z of [17.55,24.08]){box(68.2,1.45,z,.10,2.9,.10,S);box(68.2,.012,z,.24,.024,.24,S);solid(68.2,z,.3,.3)}
  box(61.42,1.7,17.6,.10,3.4,.10,S)
  box(68.2,2.86,20.815,.10,.12,6.62,S);box(62.58,1.7,17.6,.10,3.4,.10,S);box(62,3.40,17.6,1.26,.10,.10,S);for(const x of [61.545,62.455])box(x,F.H-.085,17.77,.06,.16,.30,S)
  for(const x of [61.42,62.58]){box(x,.55,17.6,.16,1.1,.16,Y);for(const y of [.25,.65,1.05])box(x,y,17.6,.165,.11,.165,K);solid(x,17.6,.3,.3)}
  sign('TOURENRUTSCHEN  ·  WA 08',68.262,2.62,19.0,2.5,.3,scene,PI/2,'#233449','#ffffff')
  for(const c of flow.chutes){line(70.7,c.z-.62,1.5,.06);line(70.7,c.z+.62,1.5,.06)}
  for(const e of sides)line(76.8,20.6+e*.62,4.9,.07);for(const x of [74.35,79.25])line(x,20.6,.07,1.31);sign('ROLLBEHÄLTER LEER',76.8,.013,19.6,2.6,.26,scene,0,'transparent','#ffd400',-PI/2)
 }
 {
  // Places of the route train: the yard at WA 08, more room in the picking zone, three cages at the kitting bench.
  const box4=(x,z,w,d)=>{for(const e of sides){line(x,z+e*d/2,w,.07);line(x+e*w/2,z,.07,d)}}
  box4(74.8,11.2,1.16,5.3);for(let k=0;k<4;k++)line(74.8,9.625+1.05*k,1.16,.05);sign('VOLL GEGEN LEER',75.62,.013,11.2,2.6,.26,scene,PI/2,'transparent','#ffd400',-PI/2)
  for(const x of [42.8,44,45.2,46.4,33.2,32,30.8])box4(x,-27.4,1.06,1.16)
  for(const q of flow.kits)box4(q.x,q.z,1.06,1.16)
  // The flat blanks in reserve stand beside the bench.
  const [x,y,z]=blankStore;range(110);box(x,.24,z,.72,.03,.52,zinc);for(const s of sides)for(const e of sides)box(x+s*.32,.12,z+e*.22,.04,.24,.04,blue)
  box(x,y-.11,z,.68,.27,.48,0xc9a274,scene,0,cube,paperMat);blank(scene,x,y,z).scale.y=8;solid(x,z,.72,.52);api.shadow(x,z,1.1,.9);range(300)
 }
 // ---- Kitting bench: the tote that is being emptied, the tray that is folded and filled, the blanks.
 const bench=(()=>{
  const box=tote(scene,crate[0],crate[1],crate[2],0,Y),left=Array.from({length:packs},(_,n)=>pack(box,n)),shown=group(tray[0],tray[1],tray[2]),q=display(shown),set=Array.from({length:packs},(_,n)=>pack(q,n)),sheets=Array.from({length:8},(_,n)=>blank(scene,blankPile[0]+.012*(n%3-1),blankPile[1]+n*.022,blankPile[2]))
  return ()=>{const k=flow.kitting,w=flow.builder.work;q.scale.y=k.flat?.06+.94*(w?.item==='fold'?smooth((w.u-.2)/.55):0):1;sheets.forEach((g,n)=>show(g,n<k.blanks));show(box,k.tote!==null);left.forEach((g,n)=>show(g,n<k.tote));show(shown,k.tray!==null);set.forEach((g,n)=>show(g,n<k.tray))}
 })()
 const tourBoard=(()=>{
  const tex=texture(512,128,()=>{});let old;range(300);box(68.23,2.46,21.9,.08,.62,2.3,D);plane(tex,68.274,2.46,21.9,2.2,.55,scene,PI/2)
  return ()=>{
   const p=flow.parcel,n=p.slots.reduce((s,q)=>s+(q.load?.boxes||0),0),t='TOUR '+p.tour,u2=flow.docks.cages.lane===p?'WIRD VERLADEN  WA 08':p.ready?'BEREIT':'SAMMELT',key=t+u2+n+flow.chutes.some(c=>c.loop);if(key===old)return
   old=key;const u=tex.image.getContext('2d');u.fillStyle='#14202a';u.fillRect(0,0,512,128);u.fillStyle='#fff';u.font='bold 54px Arial';u.fillText(t,20,58);u.textAlign='right';u.fillText(n+' / '+4*perParcel,492,58);u.textAlign='left'
   u.fillStyle=u2==='SAMMELT'?'#9fc0d4':p.ready&&u2==='BEREIT'?'#60f0c4':'#ffd400';u.font='bold 32px Arial';u.fillText(u2,20,106);if(flow.chutes.some(c=>c.loop)){u.textAlign='right';u.fillStyle='#ffb63b';u.fillText('RUTSCHE VOLL',492,106);u.textAlign='left'};tex.needsUpdate=true
  }
 })()

 // ---- Vertical lifts: the tray retracts behind the shutter and another one arrives.
 const trays=flow.lift.map((l,n)=>{
  const x=18.2+n*3.62,front=-53.49,g=group(x,0,front-.32),door=group(x,0,front-.02);range(60)
  box(0,1.02,0,2.63,.05,.78,zinc,g)
  const sets=[0,1,2].map(k=>{
   const q=group(0,0,0,g)
   for(let i=0;i<9;i++)for(let j=0;j<2;j++){
    if((i*5+j*3+k*7+n)%8===0)continue
    const a=-1.13+i*.283,b=-.23+j*.36
    box(a,1.13,b,.262,.17,.33,[Y,0x2f5f8c,0xb8bcbc][(i+j*2+n+k)%3],q,0,cube,binMat);box(a,1.17,b+.02,.22,.10,.26,[0x4b5257,0x86684a,0x2b3034][(i*3+j+k)%3],q)
   }
   return q
  })
  range(80);for(let k=0;k<5;k++)box(0,-.09-k*.18,0,2.6,.172,.03,k%2?0xb9bfbf:0xc4c9c9,door)
  return ()=>{g.position.z=front-.32-1.0*(1-smooth(l.shown));door.position.y=1.93+.94*smooth((l.shown-.45)/.3)-.0;show(door,l.shown<.98);sets.forEach((q,k)=>show(q,k===((l.tray%3)+3)%3))}
 })

 // ---- Dock doors: the trailer changes behind the closed sectional door.
 const doors=Object.values(flow.docks).map(d=>{
  const g=group(d.s*79.30,0,d.z);range(300)
  for(let k=0;k<6;k++){
   box(0,.33+k*.6,0,.05,.585,3.3,0xb4babb,g);range(90);for(const s of sides)box(d.s*-.029,.33+k*.6,s*1.55,.01,.55,.07,0x8d9599,g);range(300)
   if(k===2)for(const m of [-1,0,1])box(d.s*-.03,1.53,m*.9,.012,.27,.62,0x87b1c7,g)
  }
  box(d.s*79.36,1.98,d.z+2.71,.94,.4,.18,K)
  const lamp=[0,1].map(k=>{const q=group(d.s*78.87,1.9+.16*k,d.z+2.71);glow(0,0,0,.03,.10,.10,k?0x2dff86:0xff3a22,q);return q})
  return ()=>{g.position.y=3.62*smooth(d.door);show(lamp[1],d.state==='open');show(lamp[0],d.state!=='open')}
 })

 // ---- Lid erectors beside the magazines, filled by hand with flat blanks.
 const hoppers=F.packs.map((x,k)=>{
  const a=x-.93,z=38.1;range(300)
  box(a,.42,z,.72,.84,1.0,W,scene,0,round);box(a,.05,z,.76,.10,1.04,D);box(a,.885,z,.70,.05,.98,D)
  for(const s of sides)for(const e of sides)box(a+s*.335,1.14,z+e*.36,.03,.5,.05,S)
  box(a+.363,.55,z,.012,.4,.6,0xcfd4d3);sign('DECKELAUFRICHTER',a-.364,.62,z,.62,.09,scene,-PI/2,'#29323d','#ffffff')
  box(a,.80,37.45,.5,.06,.36,S);for(const s of sides)box(a+s*.26,.86,37.45,.03,.10,.36,Y)
  solid(a,z,.8,1.1);api.shadow(a,z,1.5,1.8)
  const list=[];range(60)
  for(let j=0;j<11;j++){const g=group(a,.915+j*.037,z);box(0,.018,0,.60,.035,.80,j%2?0xcfa877:0xc7a070,g,0,cube,paperMat);list.push(g)}
  return ()=>list.forEach((g,j)=>show(g,flow.magazine[k]>j*10))
 })

 // ---- Workshop: scissor table with ramp, FastBot 270, technician.
 const X=14.6,Z=53.9,top=group(X,0,Z),arms=[];range(300)
 box(X,.02,Z,1.7,.04,1.1,Y);box(0,0,0,1.7,.05,1.1,0x59646b,top);for(const e of sides)box(0,0,e*.56,1.7,.06,.02,Y,top)
 for(const e of sides)for(const s of sides){const g=group(X,0,Z+e*.46);box(0,0,0,1.42,.045,.035,D,g);arms.push([g,s])}
 box(X+1.2,.055,Z,.74,.02,1.0,S,scene,-.12);api.shadow(X,Z,2.6,1.9)
 const bot=robot(200,false),tech=group(X-.25,0,52.98);tech.rotation.y=PI
 const work=mobilePose(employee(tech,2),false);solid(X-.25,52.98,.6,.5);solid(X,Z,1.7,1.1)
 function workshop(eye){
  const m=flow.bot,h=flow.table.height
  top.position.y=h+.01;for(const [g,s] of arms){g.position.y=h/2+.02;g.rotation.z=s*Math.asin(clip((h-.02)/1.42))}
  const inside=Math.abs(m.z-Z)<.5&&m.x<X+2.2,y=inside?Math.abs(m.x-X)<.5?h+.035:.135*(1-smooth((m.x-X-.7)/.9)):0
  bot.position.set(m.x,y,m.z);bot.rotation.y=facing(m.a)
  if((X-eye.x)**2+(Z-eye.z)**2>75**2)return
  const busy=smooth((h-.4)/.25),t=flow.time
  work.loose=1-smooth(busy*2)
  work(.10*busy*Math.sin(t*.9),-.30-.26*busy,.96+.10*busy+.03*busy*Math.sin(t*1.7),.2-.05*busy,0,0,(1-busy)*.5*Math.sin(t*.23)+.1*busy*Math.sin(t*.37))
 }

 // ---- Tour boards and monitors.
 const boards=flow.lanes.map(l=>{
  const z=-52+l.k*5.6,tex=texture(256,88,()=>{});let old
  range(300);box(64.1,4.7,z,.05,.56,1.6,D);for(const e of sides)box(64.1,10.9,z+e*.6,.018,11.9,.018,K)
  for(const s of sides)plane(tex,64.1+s*.031,4.7,z,1.5,.5,scene,s*PI/2)
  return ()=>{
   const dock=Object.values(flow.docks).find(d=>d.lane===l),state=dock?'WIRD VERLADEN  '+dock.id:l.out?'AUF DEN ROUTENZUG':l.ready?'BEREIT':'SAMMELT  '+l.slots.filter(s=>s.load).length+' / 4',key=l.tour+state
   if(key===old)return
   old=key;const u=tex.image.getContext('2d');u.fillStyle='#14202a';u.fillRect(0,0,256,88);u.fillStyle='#fff';u.font='bold 38px Arial';u.fillText('TOUR '+l.tour,14,42)
   u.fillStyle=dock||l.out?'#ffd400':l.ready?'#60f0c4':'#9fc0d4';u.font='bold 19px Arial';u.fillText(state,14,73);tex.needsUpdate=true
  }
 })
 function stand(x,z,ry,name){
  const m=lineMonitor(name),g=group(x,0,z);g.rotation.y=ry;range(300)
  box(0,.03,0,.7,.06,.5,D,g);box(0,.85,-.06,.09,1.65,.09,S,g);box(0,1.82,0,1.18,.71,.07,K,g,0,round);plane(m.tex,0,1.82,.038,1.1,.62,g);solid(x,z,.7,.7)
  return m
 }
 const screens=[stand(30.9,-20.4,0,'KLEINTEILE'),stand(61.3,-9.6,-PI/2,'VERSANDPUFFER'),stand(-34.6,33.4,PI,'PACKMITTEL'),stand(17.4,50.4,PI,'INSTANDHALTUNG')]
 const sum=(list,f)=>list.reduce((a,b)=>a+f(b),0),held=(slots,k)=>sum(slots,s=>s.load?.[k]||0)
 let next=-1
 function monitors(){
  if(Math.abs(flow.time-next)<.5&&flow.time>=next-.5)return
  next=flow.time+.5
  const [p,q]=flow.pickers,f=flow.fork1,g=flow.fork2,d=flow.docks
  screens[0].draw('Behälter fertig     '+flow.picked,['K1   '+p.state,'K2   '+q.state,'Leerbehälter     '+(held(flow.empties[0],'totes')+held(flow.empties[1],'totes'))])
  screens[1].draw('Versendet     '+flow.shipped+' Behälter',['Stapler   '+f.state,'Routenzug   '+flow.runner.state,'Rutschen   '+flow.runner2.state,'Akku Stapler     '+Math.round(f.soc*100)+' %'])
  const low=Math.min(...flow.magazine)
  screens[2].draw('Zuschnitte     '+flow.magazine.join('  /  '),['Lager     '+sum(flow.store.flat(),s=>s.load?.lids||0)*40+' Stück','Stapler   '+g.state,'Akku Stapler     '+Math.round(g.soc*100)+' %'],low<25)
  screens[3].draw('FastBot 270',[flow.bot.state,'Hebebühne     '+flow.table.height.toFixed(2)+' m','Wartungen     '+flow.repaired])
 }
 range(300)
 const parts=[...chutes,tourBoard,bench,...trays,...doors,...hoppers,...boards,...carts]
 return {
  flow,
  // Short steps also at eightfold speed.
  step(dt,fleet,visitor){const n=Math.ceil(dt/.06);for(let k=1;k<=n;k++)flow.step(dt/n,fleet-dt*(1-k/n),visitor)},
  view(dt,eye){loads();for(const f of forks)f(dt);for(const f of people)f(dt,eye);for(const f of parts)f();workshop(eye);monitors()},
  // The visitor cannot walk through loads, trucks or people.
  blocked(x,z,from){
   for(const m of flow.movers)for(const [u,v,r] of m.circles()){const d=Math.hypot(u-x,v-z);if(d<r+.12&&d<=Math.hypot(u-from.x,v-from.z))return true}
   for(const l of flow.loads)if(l.y<1&&Math.abs(l.x-x)<.82&&Math.abs(l.z-z)<.82&&Math.hypot(l.x-x,l.z-z)<=Math.hypot(l.x-from.x,l.z-from.z))return true
   return false
  }
 }
}
