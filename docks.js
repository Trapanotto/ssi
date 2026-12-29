// Vehicles at the ends of hall A: telescopic belts with a loader who stacks every carton,
// and shuttle trailers with a powered roller floor. All motion comes from loading.js.
import * as Load from './loading.js'
import {mobilePose} from './crew.js'
const PI=Math.PI
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
export function dockParts({box,tube,glow,group,rigs,range,round,K,D,S,Y,red}){
 const sides=[-1,1],show=(g,on)=>{if(g.visible!==on)g.visible=on}
 // Sectional door inside the hall wall and the signal lamps beside it.
 function shutter(s,z){
  const g=group(s*79.30,0,z);range(300)
  for(let k=0;k<6;k++){
   box(0,.33+k*.6,0,.05,.585,3.3,0xb4babb,g);range(90);for(const e of sides)box(s*-.029,.33+k*.6,e*1.55,.01,.55,.07,0x8d9599,g);range(300)
   if(k===2)for(const m of [-1,0,1])box(s*-.03,1.53,m*.9,.012,.27,.62,0x87b1c7,g)
  }
  box(s*79.36,1.98,z+2.71,.94,.4,.18,K)
  const lamp=[0,1].map(k=>{const q=group(s*78.87,1.9+.16*k,z+2.71);glow(0,0,0,.03,.10,.10,k?0x2dff86:0xff3a22,q);return q})
  return q=>{g.position.y=3.62*q.door;show(lamp[1],q.state==='open');show(lamp[0],q.state!=='open')}
 }
 const drive=(key,s,reach)=>{const list=(rigs.get(key)||[]).map(g=>[g,g.position.x]);return d=>{for(const [g,x] of list)g.position.x=x+(g.userData.turned?-1:s)*d*reach}}
 // Rollers on the trailer floor, in the frame of the vehicle.
 function rollerFloor(key,s){
  // The origin lies in the middle, because visibility is judged by its distance.
  const g=group(-86.95,0,0,rigs.get(key)[0]);range(60)
  for(const e of sides){box(0,.27,e*.72,13.2,.16,.06,S,g);box(0,.13,e*.72,13.2,.10,.10,D,g);box(0,.50,e*.80,13.2,.07,.03,Y,g)}
  box(0,.20,0,13.2,.02,1.38,0x2f363b,g);range(34)
  for(let x=6.5;x>-6.55;x-=.165)tube(x,.315,0,.09,1.38,.09,S,g,0,PI/2)
 }
 // Roller section that slides over the leveller into the vehicle.
 function slide(s,z){
  const at=s*78.55,g=group(at,0,z);range(80)
  for(const e of sides){box(0,.285,e*.645,3.4,.11,.05,0xe4e7e6,g);box(0,.285,e*.672,3.3,.03,.006,0x7f898e,g)}
  range(32);for(let u=76.95;u<80.2;u+=.13)tube(s*u-at,.312,0,.088,1.22,.088,S,g,0,PI/2)
  for(const e of sides)for(const u of [78.1,80.1])tube(s*u-at,.16,e*.60,.13,.05,.13,K,g,0,PI/2)
  return bridge=>{g.position.x=at-s*3.25*(1-bridge)}
 }
 // Four nested belt booms. The returned function moves their front end to the given place.
 function nested(s,z,y,w){
  const length=3.85
  const booms=[0,1,2,3].map(k=>{
   const g=group(0,0,z);g.rotation.y=s>0?0:PI;const width=w-.045*(k+1),side=w/2+.088-.024*k,h=.36-.055*(k+1);range(300)
   box(-length/2,y-.012,0,length,.028,width-.02,0x23282b,g)
   for(const u of [-length+.05,-.05])tube(u,y-.047,0,.094,width-.02,.094,0x2d3337,g,0,PI/2)
   for(const e of sides){
    const inner=width/2-.012,outer=side-.015
    box(-length/2,y-.034,e*(inner+outer)/2,length-.02,.016,outer-inner,0x8b9498,g)
    box(-length/2-.2,y-.028-h/2,e*side,length+.4,h,.034,k%2?0xe4e7e6:0xc9cfd0,g)
    box(-length/2,y-.028-h*.5,e*(side+.0185),length-.2,.03,.006,0x7f898e,g)
    box(-.035,y-.03-h/2,e*(side+.022),.07,h+.04,.03,K,g)
   }
   box(-length/2-.2,y-.05-h*.72,0,length+.4,.055,w*.5,D,g)
   if(k===3){
    const under=y-.14;box(.035,under,0,.07,.15,w*.94,K,g,0,round);box(.073,under,0,.008,.05,w*.9,Y,g)
    for(const e of sides){
     const v=e*(w/2+.075);box(-.24,y-.13,v,.42,.13,.05,K,g,0,round);tube(-.12,y-.12,v+e*.035,.055,.03,.055,red,g,PI/2)
     for(const [u,c] of [[.24,0x23a35a],[.32,0xe8ecea]])tube(-u,y-.12,v+e*.03,.035,.02,.035,c,g,PI/2)
     glow(.04,y-.15,e*(w/2-.09),.03,.05,.11,0xfff6dc,g)
    }
   }
   return g
  })
  return tip=>booms.forEach((b,k)=>{b.position.x=s*(76.72+(k+1)/4*(tip-76.72));b.position.y=-.007*(k+1)})
 }
 // Rear doors of a lorry, shut as soon as the door of the hall is down. Only the closed ones are drawn.
 function rear(key){
  const g=group(-80.03,0,0,rigs.get(key)[0]);for(const e of sides){box(0,1.79,e*.62,.05,3.36,1.22,0xc3c8c9,g);for(const q of [.18,.98]){tube(.05,1.79,e*q,.03,3.3,.03,S,g);box(.06,1.05,e*q,.03,.05,.16,K,g)}box(.03,.28,e*.62,.012,.10,1.16,red,g)}
  return on=>show(g,on)
 }
 return {show,shutter,drive,rollerFloor,slide,nested,rear}
}
export function buildDocks(api){
 const {F,T,scene,box,group,pallet,carcass,article,employee,range,cube,paperMat,labelMat,W}=api,sides=[-1,1],{show,shutter,drive,rollerFloor,slide,nested}=dockParts(api)
 // Closed carton as it comes from the packing line.
 function closed(p,x=0,y=0,z=0){
  const g=group(x,y,z,p);range(80);carcass(0,0,0,g)
  for(const s of sides){box(s*.272,.244,0,.0055,.041,.379,0xbc8b57,g);box(0,.244,s*.187,.538,.041,.0055,0xc59260,g)}
  box(0,.268,0,.55,F.capTop,.379,0xdcb886,g);box(0,.264+F.capTop+.0007,.12,.16,.0014,.133,W,g,0,cube,labelMat)
  return g
 }
 // ---- WA 09 and WA 11
 const doors=[25,45].map((z,n)=>{
  const bay=F.boxDoor(z),door=shutter(1,z),move=drive('E'+z,1,31.6),booms=nested(1,z,.94,.992)
  // The wall of cartons. A place never changes, only the number of filled places.
  const most=bay.count,m=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color(),v=new T.Vector3(),e=new T.Vector3()
  const layer=(mat,dy,dz,size,tint)=>{
   const mesh=new T.InstancedMesh(cube,mat,most)
   for(let k=0;k<most;k++){const p=Load.berth(k);mesh.setMatrixAt(k,m.compose(v.set(p[0],p[1]+dy,z+p[2]+dz),q,e.set(...size)));mesh.setColorAt(k,c.setHex(tint[k*7%tint.length]))}
   mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh
  }
  const wall=[layer(paperMat,.132,0,[.534,.262,.357],[0xcc9f6a,0xc79966,0xc39360]),layer(paperMat,.2475,0,[.55,.045,.379],[0xc99a66,0xc59260]),layer(labelMat,.2705,-.12,[.16,.0014,.133],[0xf4f4f0])]
  // The loader, with the carton between the hands.
  const p=group(0,.09,z),pose=mobilePose(employee(p,n?4:2),false),load=closed(scene);load.rotation.order='YXZ'
  const view=t=>{
   const r=bay.rel(t),g=bay.gate(r),tip=bay.tip(r)
   door(g);move(g.d)
   booms(tip)
   const count=bay.inTrailer(r),seen=g.d<.001?count:0
   for(const mesh of wall)if(mesh.count!==seen)mesh.count=seen
   const a=bay.loader(r);p.position.set(a.x,a.x>78.6?.09:0,z+a.z);p.rotation.y=-a.yaw-PI/2
   pose.life=t+n*7;pose.loose=1-a.busy;pose.glance=.7*(1-a.busy);pose.bend=a.busy*Math.min(1.05,Math.max(0,(.92-a.y)*1.5))
   pose(0,-a.reach,a.y,.20,a.s*4.9,a.walk,0)
   show(load,!!a.box);if(a.box){load.position.set(a.box[0],a.box[1],z+a.box[2]);load.rotation.y=-a.box[3]}
  }
  return {z,bay,view}
 })

 // ---- WA 10
 const out=(()=>{
  const plan=F.palletDoor(),door=shutter(1,35),move=drive('E35',1,31.6),section=slide(1,35);rollerFloor('E35',1)
  const loads=Array.from({length:Load.berths},(_,k)=>{
   const g=group(0,0,35);range(300);pallet(0,0,0,.36,g)
   for(const x of [-.293,.293])for(const v of [-.23,.23])closed(g,x,.529,v)
   range(60);for(const s of F.strapAt){for(const e of sides)box(s,.36+.279,e*.475,.016,.332,.004,0x1f6b46,g);box(s,.36+.444,0,.016,.004,.95,0x1f6b46,g)}
   return g
  })
  return t=>{const g=plan.state(t);door(g);move(g.d);section(g.bridge);loads.forEach((l,k)=>{show(l,k<g.count);l.position.x=Load.palletBerth(k)+31.6*g.d})}
 })()

 // ---- WE 07 to WE 09
 const kinds=k=>{const at=[];for(const i of [k,k+3,k+6,k+9])for(let n=0;n<8;n++)at[F.order(i,n).unitIndex]=n+i*7;return at}
 const west=[0,1,2].map(k=>{
  const z=F.dockZ(k),door=shutter(-1,z),move=drive('W'+k,-1,8.5),section=slide(-1,z),seeds=kinds(k);rollerFloor('W'+k,-1)
  const loads=Array.from({length:Load.stock},(_,j)=>{
   const g=group(0,0,z);range(j<2?70:28);pallet(0,0,0,F.lowIn,g)
   for(let u=0;u<F.palletSize;u++){const [x,y,v]=F.packed(u),a=group(x,F.lowIn+y,v,g);article(a,seeds[u])}
   return g
  })
  const base=F.supplyBase(k)-22
  return t=>{
   const q=F.mod(t-base,96),g=Load.inbound(k,Math.round((t-base-q)/96),q)
   door(g);move(g.d);section(g.bridge)
   loads.forEach((l,j)=>{show(l,j<g.count);l.position.x=Load.inFront-Load.inPitch*j-g.shift-8.5*g.d})
  }
 })
 return {doors,view(t){for(const d of doors)d.view(t);out(t);for(const v of west)v(t)}}
}

// Lorries with pallets for the fork trucks (WE 01-03) and containers with a worker (WE 04-06).
export function buildGoodsIn(inventory,api){
 const {T,scene,box,glow,group,pallet,carton,employee,range,cube,round,paint,labelMat,W,K}=api,{show,shutter,drive,rollerFloor,nested}=dockParts(api)
 const list=inventory.lanes.map(l=>{
  const z=l.z-2.25,door=shutter(-1,z),move=drive('B'+l.i,-1,8.5)
  if(!l.manual){
   rollerFloor('B'+l.i,-1)
   // Pallet n of the lorry carries article n mod 3, seen from both sides of the hand-over.
   const loads=Array.from({length:Load.lorryStock},(_,n)=>{
    const g=group(0,0,z);g.rotation.y=PI;range(n<2?90:60);pallet(0,0,0,.36,g)
    for(let j=0;j<12;j++){const a=j%4,c=group([.293,-.293,-.293,.293][a],.36+.169+Math.floor(j/4)*.338,[.23,.23,-.23,-.23][a],g);carton(0,0,0,.576,.336,.452,c,(n%3+l.i)%5);box(0,.167,-.228,.128,.077,.005,W,c,0,cube,labelMat)}
    return g
   })
   return t=>{
    const q=t-(l.swapAt??-1e9),g=Load.swap(q),used=l.trucked%Load.lorryStock||(l.trucked&&!(g.away||q>Load.swapTime)?Load.lorryStock:0)
    // The others move up as soon as the truck has left the vehicle.
    const s=t-(l.truckAt??-1e9),shift=used?Load.lorryPitch-Load.leg(s-9,Load.lorryPitch):0
    door(g);move(g.d)
    loads.forEach((p,n)=>{show(p,n>=used);p.position.x=Load.lorryFront-(n-used)*Load.lorryPitch-shift-8.5*g.d})
   }
  }
  const booms=nested(-1,z,1.109,.872),total=Load.perContainer
  // Cases of the front walls. Instances run from the back, so the count is what is left.
  let left
  if(l.i===4){
   const all=Array.from({length:total},(_,k)=>{const [x,y,v]=Load.crateAt(k),g=group(-x,y,z+v);range(k<60?60:24);carton(0,0,0,.576,.336,.452,g,(Math.floor(k/4)%3+l.i)%5);return g})
   left=(n,d)=>all.forEach((g,k)=>{show(g,k>=total-n&&d<.001)})
  }else{
   const m=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color(),v=new T.Vector3(),e=new T.Vector3()
   const meshes=[[.157,0,0,[.553,.307,.428],0x506879],[.316,0,0,[.574,.04,.448],0x95abb5],[.171,.267,0,[.017,.284,.447],0x607b90],[.179,.282,0,[.008,.065,.146],0x15191f],[.034,0,0,[.56,.051,.436],0x3a4c58]].map(([dy,dx,dz,size,tint])=>{
    const mesh=new T.InstancedMesh(cube,paint,total)
    for(let k=0;k<total;k++){const p=Load.crateAt(total-1-k);mesh.setMatrixAt(k,m.compose(v.set(-p[0]+dx,p[1]+dy,z+p[2]+dz),q,e.set(...size)));mesh.setColorAt(k,c.setHex(tint))}
    mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh
   })
   left=(n,d)=>{for(const mesh of meshes)mesh.count=d<.001?n:0}
  }
  const p=group(0,.09,z),pose=mobilePose(employee(p,l.i),false);let tip=null,past=0
  return t=>{
   const u=l.incoming&&l.incoming.load!==undefined?l.incoming:null,start=j=>u.start+4-Load.fetchTime+4.2*j
   const quit=t-(l.swapAt??-1e9),g=Load.swap(quit-9),fresh=g.away||quit-9>Load.swapTime
   let used=l.trucked*4%total||(l.trucked&&!fresh?total:0),k=Math.min(used,total-1),s=-9
   if(u&&t<start(3)+3){
    let j=-1;while(j<3&&t>=start(j+1))j++
    used=u.load*4+j+1;k=u.load*4+Math.max(0,j);s=j<0?t-start(0):t-start(j)
    // Reaches for the next case in time.
    if(j>=0&&j<3&&s>4.2-1.0){k++;s-=4.2}
   }
   const out=quit>=0&&quit<9+Load.swapTime+13
   let want=out&&quit<9+Load.swapTime?Load.beltHome:Load.crateDrop(out?0:k)+.3
   tip??=want;const dt=Math.min(9,Math.max(0,t-past));past=t;tip+=Math.max(-1.0*dt,Math.min(1.0*dt,want-tip));booms(tip)
   door(g);move(g.d);left(total-used,g.d)
   let a=Load.unloader(k,s,1.09)
   if(out){
    const inside=Load.crateStand(quit<20?total-1:0),pts=[[inside,0],[inside-.5,1.02],[77.9,1.02],[77.2,1.25]]
    a={yaw:-PI/2,reach:.4,y:1.02,busy:0,...(quit<20?Load.stroll(pts,quit*1.9):Load.stroll(pts.reverse(),(quit-9-Load.swapTime+1)*1.3))};a.walk=a.walk?1:0;if(!a.walk&&quit<9+Load.swapTime)a.yaw=-PI/2
   }
   p.position.set(-a.x,a.x>78.6?.09:0,z+a.z);p.rotation.y=a.yaw+PI/2
   pose.life=t+l.i*5;pose.loose=1-a.busy;pose.glance=.6*(1-a.busy);pose.bend=a.busy*Math.min(1.05,Math.max(0,(.92-a.y)*1.5))
   pose(0,-a.reach,a.y,.225,a.s*4.9,a.walk,0)
  }
 })
 return t=>{for(const f of list)f(t)}
}
