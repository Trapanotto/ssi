// Vehicles at the ends of hall A: telescopic belts with a loader who stacks every carton,
// and shuttle trailers with a powered roller floor. All motion comes from loading.js.
import * as Load from './loading.js'
import {mobilePose} from './crew.js'
import {axle,climb,footing,stairs,grip,walk} from './changeover.js'
const PI=Math.PI
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
export function dockParts({box,tube,glow,group,rigs,range,round,cube,K,D,W,S,Y,red}){
 const sides=[-1,1],show=(g,on)=>{if(g.visible!==on)g.visible=on}
 // Sectional door inside the hall wall and the signal lamps beside it. With glass, one can look out through the third panel.
 function shutter(s,z,glass){
  const g=group(s*79.30,0,z);range(300)
  for(let k=0;k<6;k++){
   if(k===2&&glass){
    for(const e of sides){box(0,1.53+e*.2475,0,.05,.09,3.3,0xb4babb,g);box(0,1.53,e*1.44,.05,.405,.42,0xb4babb,g);box(0,1.53,e*.45,.05,.405,.24,0xb4babb,g)}
    range(60);for(const m of [-1,0,1])box(0,1.53,m*.9,.012,.405,.66,W,g,0,cube,glass);range(300)
   }else box(0,.33+k*.6,0,.05,.585,3.3,0xb4babb,g)
   range(90);for(const e of sides)box(s*-.029,.33+k*.6,e*1.55,.01,.55,.07,0x8d9599,g);range(300)
   if(k===2&&!glass)for(const m of [-1,0,1])box(s*-.03,1.53,m*.9,.012,.27,.62,0x87b1c7,g)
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
 // Rear doors of a lorry, shut as soon as the door of the hall is down. The open ones come with the dock.
 function rear(key){
  const v=rigs.get(key)[0],g=group(-80.03,0,0,v);for(const e of sides){box(0,1.79,e*.62,.05,3.36,1.22,0xc3c8c9,g);for(const q of [.18,.98]){tube(.05,1.79,e*q,.03,3.3,.03,S,g);box(.06,1.05,e*q,.03,.05,.16,K,g)}box(.03,.28,e*.62,.012,.10,1.16,red,g)}
  return on=>{show(g,on);show(v.userData.doors,!on)}
 }
 return {show,shutter,drive,rollerFloor,slide,nested,rear}
}
// One plastic band around a stack of cartons of the given height, in the frame of its pallet.
export function bands(box,g,x,height){
 for(const e of [-1,1])box(x,.113+(height+.056)/2,e*.475,.016,height+.058,.004,0x1f6b46,g)
 for(const y of [.169+height+.003,.116])box(x,y,0,.016,.004,.95,0x1f6b46,g)
}
export function buildDocks(api){
 const {F,T,scene,box,tube,glow,group,sign,pallet,carcass,employee,rigs,range,cube,round,paperMat,labelMat,glass,K,D,W,S,Y,red}=api,sides=[-1,1],{show,shutter,drive,rollerFloor,slide,nested}=dockParts(api)
 // Closed carton as it comes from the packing line.
 function closed(p,x=0,y=0,z=0){
  const g=group(x,y,z,p);range(80);carcass(0,0,0,g)
  for(const s of sides){box(s*.272,.244,0,.0055,.041,.379,0xbc8b57,g);box(0,.244,s*.187,.538,.041,.0055,0xc59260,g)}
  box(0,.268,0,.55,F.capTop,.379,0xdcb886,g);box(0,.264+F.capTop+.0007,.12,.16,.0014,.133,W,g,0,cube,labelMat)
  return g
 }
 // The same carton on a finished stack, with nothing but the sides that can be seen.
 function stacked(p,x,y,z,top){
  const g=group(x,y,z,p),s=Math.sign(x),v=Math.sign(z);range(80)
  box(s*.264,.1415,0,.005,.245,.357,0xcc9f6a,g,0,cube,paperMat);box(0,.1415,v*.1755,.522,.245,.005,0xc79966,g,0,cube,paperMat)
  box(s*.272,.244,0,.0055,.041,.379,0xbc8b57,g);box(0,.244,v*.187,.538,.041,.0055,0xc59260,g)
  if(top){box(0,.268,0,.55,F.capTop,.379,0xdcb886,g);box(0,.264+F.capTop+.0007,.12,.16,.0014,.133,W,g,0,cube,labelMat)}
  range(22);box(-.12,.17,v*.1782,.17,.05,.0008,0x6d5236,g);box(.17,.10,v*.1782,.045,.055,.0008,0x6d5236,g);box(s*.2645+s*.0022,.1415,0,.0008,.24,.035,0xdcc090,g)
 }
 // ---- WA 09 and WA 11
 // Leveller: the platform rises, the lip folds, the platform comes down flush with the floor.
 function leveller(z){
  const g=group(77,0,z),lip=group(2.62,-.012,0,g);range(300)
  box(1.31,-.05,0,2.62,.1,2.75,D,g);for(const e of sides)box(1.31,-.115,e*1.405,2.62,.23,.06,Y,g)
  box(.25,-.010,0,.50,.022,2.04,0x4a5257,lip);box(.47,.0025,0,.06,.004,2.04,S,lip)
  return b=>{const u=1-b;g.rotation.z=u<.35?.030+.030*smooth(u/.35):.060*(1-smooth((u-.45)/.55));lip.rotation.z=(1-smooth((u-.2)/.4))*(.012-.4*Math.max(0,g.rotation.z-.03))-1.42*smooth((u-.2)/.4);g.position.y=.004}
 }
 // The lorry at a parcel door. Its roller door runs under the roof, so nobody has to climb into the yard to close it.
 // Every other lorry belongs to another haulier: a skin in its colour lies over the first one.
 function lorry(z,tint){
  const v=rigs.get('E'+z)[0],[cab,...liveries]=v.userData.cabs,[tractor,...wheels]=cab.children.filter(o=>/^(Tractor|Wheel)/.test(o.name)),back=group(-80,0,0,v),skin=group(0,0,0,v)
  // These follow their own rule, because one sees them drive away through the door.
  for(const o of [tractor,...wheels])o.name='rig'
  range(300)
  for(const k of sides){
   box(-.016,1.79,k*1.27,.155,3.595,.151,S,back);box(-86.81,1.788,k*1.324,13.632,3.476,.115,tint,skin)
   box(-.20,1.62,k*1.216,.07,3.06,.05,0x8d9599,back);box(.02,-.20,k*1.02,.11,.34,.18,K,back)
  }
  box(-86.81,3.532,0,13.634,.124,2.71,tint,skin);box(-.02,3.36,0,.14,.24,2.39,S,back);box(-.33,3.275,0,.42,.37,2.38,0xb9bfc0,back);box(.0,-.62,0,.10,.13,2.36,0xb9c0c2,back)
  range(120);for(const k of sides){box(.0635,1.79,k*1.27,.004,3.4,.05,red,back);glow(.055,-.62,k*.98,.02,.10,.30,0xff2a1c,back)}box(.0635,3.36,0,.004,.05,2.3,red,back)
  const reverse=group(-79.94,-.62,0,v);for(const k of sides)glow(0,0,k*.68,.02,.09,.16,0xfff6dc,reverse)
  range(40);sign('CH  ·  '+(61204+z*173),.056,-.40,0,.52,.112,back,PI/2,'#ececea','#18232c');range(300)
  const slats=Array.from({length:13},(_,k)=>{const g=group(-80.20,0,0,v);box(0,0,0,.028,.236,2.38,0xd9dcdc,g);box(0,-.12,0,.018,.012,2.38,0x7f898e,g);if(!k)box(.030,-.02,-.42,.035,.035,.26,K,g);return g})
  // The strap reaches from the handle to the hands.
  const strap=group(-80.15,0,-.42,v);range(40);box(0,.5,0,.006,1,.035,0xc4531f,strap);const loop=group(-80.15,0,-.42,v);box(0,0,0,.028,.028,.24,K,loop);range(300)
  return (g,number,u,eye)=>{
   const p=g.rig??{x:axle,z,yaw:0,joint:0,steer:0},c=Math.cos(p.yaw),s=Math.sin(p.yaw),odd=(number%2+2)%2,on=!g.away||!!g.rig||g.docked
   // The batches only ask the group a part hangs on, not the lorry as a whole.
   for(const o of [v,cab,back,strap,loop])show(o,on)
   v.position.set(-p.x+axle*c,0,-(p.z-z)+axle*s);v.rotation.y=-p.yaw;cab.rotation.y=-p.joint
   show(skin,on&&odd===1);show(reverse,on&&g.state==='backing'&&g.moving)
   // Everyone inside sees the tractor only through the window of the closed door.
   const seen=Math.abs(eye.x)>77.5||!g.docked&&Math.hypot(eye.x-79,eye.z-z)<45
   for(const o of [tractor,...wheels])show(o,seen)
   if(seen){tractor.geometry=liveries[odd].geometry;if(g.rig)for(const o of wheels){o.rotation.x=p.d/.54;o.rotation.y=-PI/2-(o.position.x<-2?p.steer:0)}}
   const lift=3.0*g.curtain;slats.forEach((o,k)=>{const y=.21+.24*k+lift;show(o,on&&y<3.24);o.position.y=y})
   const hand=grip(u),top=.19+lift;strap.position.y=Math.min(hand,top);strap.scale.y=Math.max(.01,Math.abs(top-hand));loop.position.y=hand
  }
 }
 const loaders=new Load.Loaders(F.errands)
 const doors=[25,45].map((z,n)=>{
  let bay=F.boxDoor(z),shown=null;const door=shutter(1,z,glass),bridge=leveller(z),rig=lorry(z,[0x2c5a8c,0xd3b04a][n]),booms=nested(1,z,.94,.992)
  // The wall of cartons. Only the number of filled places changes, and with a carton that the annex has turned away the
  // places of those that are still to come.
  const most=23*Load.perWall,m=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color(),v=new T.Vector3(),e=new T.Vector3()
  const layer=(mat,dy,dz,size,tint)=>{
   const mesh=new T.InstancedMesh(cube,mat,most)
   for(let k=0;k<most;k++)mesh.setColorAt(k,c.setHex(tint[k*7%tint.length]))
   mesh.stack=()=>{for(let k=0;k<bay.count;k++){const p=bay.events[k].place;mesh.setMatrixAt(k,m.compose(v.set(p[0],p[1]+dy,z+p[2]+dz),q,e.set(...size)))}mesh.instanceMatrix.needsUpdate=true}
   mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh
  }
  const wall=[layer(paperMat,.132,0,[.534,.262,.357],[0xcc9f6a,0xc79966,0xc39360]),layer(paperMat,.2475,0,[.55,.045,.379],[0xc99a66,0xc59260]),layer(labelMat,.2705,-.12,[.16,.0014,.133],[0xf4f4f0])]
  const view=(t,eye)=>{
   bay=F.boxDoor(z,t);if(bay!==shown){shown=bay;for(const mesh of wall)mesh.stack()}
   const r=bay.rel(t),g=bay.gate(r)
   door(g);bridge(g.bridge);rig(g,bay.lorry(t),bay.since(r),eye);booms(bay.tip(r))
   // Behind the closed roller door nobody sees them any more.
   const seen=g.curtain>0?bay.inTrailer(r):0
   for(const mesh of wall)if(mesh.count!==seen)mesh.count=seen
  }
  // Engine, reversing alarm, door, leveller and roller door. The engine is off while the lorry stands in the dock.
  const sounds=out=>{
   const t=loaders.time,r=bay.rel(t),g=bay.gate(r),o=g.rig,part=(id,kind,u,...at)=>{if(u>.01&&u<.99)out.push([id+z,kind,...at])}
   if(o||g.state==='released'&&bay.since(r)>40)out.push(['cab'+z,'diesel',(o?.x??axle)+11*Math.cos(o?.yaw??0),.6,(o?.z??z)+11*Math.sin(o?.yaw??0),g.moving?.9:.3,g.moving?1.1:.78])
   if(g.state==='backing'&&g.moving&&t%.96<.34)out.push(['back'+z,'alarm',o.x-3,.6,o.z,.3,.95])
   part('gate','motor',g.door,79,3,z,.5,1.1);part('lip','ram',g.bridge,78.4,.5,z,.5,.8);part('slats','clack',g.curtain,80,2.4,z,.25,1.5)
  }
  return {z,get bay(){return bay},view,sounds}
 })
 // The two loaders, each with the carton between the hands. Both work at either door.
 const crew=[0,1].map(k=>{const p=group(0,.09,k?45:25),pose=mobilePose(employee(p,k?4:2),false),load=closed(scene);load.rotation.order='YXZ';return {p,pose,load}})
 const people=t=>crew.forEach(({p,pose,load},k)=>{
  const a=loaders.at(k,t),z=a.z<35?25:45,bay=F.boxDoor(z,t),up=Math.abs(a.x-stairs.x)<.6?a.steep??0:0
  // Up the leveller into the trailer, or up the stairs with a hand on the rail.
  const ramp=a.x>77?Math.min(.09,(a.x-77)*.03)*(a.x>79.7?1:smooth((1.62-Math.abs(a.z-z))/.25)*bay.gate(bay.rel(t)).bridge):0,y=Math.abs(a.x-stairs.x)<.6?climb(a.z)-.09*up:ramp
  p.position.set(a.x,y,a.z);p.rotation.y=-a.yaw-PI/2
  const ahead=Math.sin(a.yaw);pose.ground=up?l=>(footing(a.z-l*ahead)-y)*up:null
  pose.life=t+k*7;pose.only=up?1:a.only;pose.loose=1-(up||a.busy);pose.glance=.7*(1-a.busy)*(1-up);pose.bend=a.busy*Math.min(1.05,Math.max(0,(.92-a.y)*1.5))
  const step=a.phase??a.s*4.9
  if(up)pose(.415,-.30,climb(a.z+.30*ahead)-y+1.13,.10,step,a.walk,0);else pose(0,-a.reach,a.y,a.span,step,a.walk,0)
  show(load,!!a.box);if(a.box){load.position.set(a.box[0],a.box[1],z+a.box[2]);load.rotation.y=-a.box[3]}
 })

 // ---- WA 10
 const out=(()=>{
  const plan=F.palletDoor(),door=shutter(1,35),move=drive('E35',1,31.6),section=slide(1,35);rollerFloor('E35',1)
  const loads=Array.from({length:Load.berths},(_,k)=>{
   const g=group(0,.36,35);range(300);pallet(0,0,0,0,g)
   for(let n=0;n<F.layers;n++)for(const x of [-.293,.293])for(const v of [-.23,.23])stacked(g,x,F.cartonBase-.36+n*F.layerRise,v,n===F.layers-1)
   // Fills the gaps in the middle of the stack.
   range(60);box(0,.169+F.stackHeight/2-.01,0,1.05,F.stackHeight-.03,.78,0x8f6d48,g,0,cube,paperMat)
   for(const s of F.strapAt)bands(box,g,s,F.stackHeight)
   return g
  })
  return t=>{const g=plan.state(t);door(g);move(g.d);section(g.bridge);loads.forEach((l,k)=>{show(l,k<g.count);l.position.x=Load.palletBerth(k)+31.6*g.d})}
 })()

 // ---- WE 07 to WE 09
 const west=[0,1,2].map(k=>{
  const z=F.dockZ(k),door=shutter(-1,z),move=drive('W'+k,-1,Load.inDrive),section=slide(-1,z);rollerFloor('W'+k,-1)
  // The wood only. The articles on it belong to articles.js from here on.
  const loads=Array.from({length:Load.stock},(_,j)=>{
   const g=group(0,F.lowIn,z);range(j<2?70:28);pallet(0,0,0,0,g);return g
  })
  const base=F.supplyBase(k)+F.leaveAt
  return t=>{
   const q=F.mod(t-base,F.palletBeat),g=Load.inbound(Math.round((t-base-q)/F.palletBeat)+3*k,q)
   door(g);move(g.d);section(g.bridge)
   loads.forEach((l,j)=>{show(l,j<g.count);l.position.x=Load.inFront-Load.inPitch*j-g.shift-Load.inDrive*g.d})
  }
 })
 return {doors,crew,loaders,sounds:e=>{const out=[];for(const d of doors)if(Math.hypot(e.x-90,e.z-d.z)<90)d.sounds(out);return out},step:(dt,t,eye)=>loaders.step(dt,t,eye),blocked:(x,z)=>crew.some(({p:{position:a}})=>a.x<78.9&&Math.hypot(x-a.x,z-a.z)<.5),view(t,eye){for(const d of doors)d.view(t,eye);people(t);out(t);for(const v of west)v(t)}}
}

// All articles of an aisle come in the same shipper, only the label on the short side tells them apart. So nobody can see
// that the article of a pallet in a vehicle is only fixed when the one in front of it has been taken.
export const shipper=l=>l.manual?3:l.i,mark=(l,j)=>l.manual?4*j+1:j*j%7,articleLabel=[.583,.62,.12,.004,.105,.21]
// Lorries with pallets for the fork trucks (WE 01-03) and containers with a worker (WE 04-06).
export function buildGoodsIn(inventory,api){
 const {T,scene,box,glow,group,pallet,carton,employee,range,cube,round,paint,labelMat,W,K}=api,{show,shutter,drive,rollerFloor,nested}=dockParts(api)
 const list=inventory.lanes.map(l=>{
  const z=l.z-2.25,door=shutter(-1,z),move=drive('B'+l.i,-1,8.5)
  if(!l.manual){
   rollerFloor('B'+l.i,-1)
   const loads=Array.from({length:Load.lorryStock},(_,n)=>{
    const g=group(0,0,z);g.rotation.y=PI;range(n<2?90:60);pallet(0,0,0,.36,g)
    for(let j=0;j<12;j++){const a=j%4,c=group([.293,-.293,-.293,.293][a],.36+.169+Math.floor(j/4)*.338,[.23,.23,-.23,-.23][a],g);c.no=mark(l,j);carton(0,0,0,.576,.336,.452,c,shipper(l));box(0,.167,-.228,.128,.077,.005,W,c,0,cube,labelMat)}
    return g
   })
   const labels=[0,1,2].map(k=>{const g=group(0,.36,z),[x,y,v,w,h,d]=articleLabel;g.rotation.y=PI;g.no=l.i*3+k;range(40);box(-x,y,v,w,h,d,W,g,0,cube,labelMat);return g})
   return t=>{
    const q=t-(l.swapAt??-1e9),g=Load.swap(q),used=l.trucked%Load.lorryStock||(l.trucked&&!(g.away||q>Load.swapTime)?Load.lorryStock:0)
    // The others move up as soon as the truck has left the vehicle.
    const s=t-(l.truckAt??-1e9),shift=used?Load.lorryPitch-Load.leg(s-9,Load.lorryPitch):0
    door(g);move(g.d)
    loads.forEach((p,n)=>{show(p,n>=used);p.position.x=Load.lorryFront-(n-used)*Load.lorryPitch-shift-8.5*g.d})
    labels.forEach((p,k)=>{show(p,k===l.front&&used<Load.lorryStock);p.position.x=Load.lorryFront-shift-8.5*g.d})
   }
  }
  const booms=nested(-1,z,1.109,.872),total=Load.perContainer
  // Cases of the front walls. Instances run from the back, so the count is what is left.
  let left
  if(l.i===4){
   const all=Array.from({length:total},(_,k)=>{const [x,y,v]=Load.crateAt(k),g=group(-x,y,z+v);range(k<60?60:24);g.no=mark(l,k%4);carton(0,0,0,.576,.336,.452,g,shipper(l));return g})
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
  // Out beside the belt for the change of vehicle and back in to the first case of the new one.
  const [last,front]=[total-1,0].map(k=>Load.unloader(k,-9,1.09)),way=a=>[[a.x,a.z],[a.x,.75],[a.x-.5,1.02],[77.9,1.02],[77.2,1.25]]
  const leave=walk(way(last),last.yaw,-PI/2),enter=walk(way(front).reverse(),-PI/2,front.yaw)
  return t=>{
   const u=l.incoming&&l.incoming.load!==undefined?l.incoming:null,start=j=>u.start+4-Load.fetchTime+4.2*j
   const quit=t-(l.swapAt??-1e9),g=Load.swap(quit-9),fresh=g.away||quit-9>Load.swapTime
   let used=l.trucked*4%total||(l.trucked&&!fresh?total:0),k=Math.min(used,total-1),s=-9,next=-9
   if(u&&t<start(3)+4){
    let j=-1;while(j<3&&t>=start(j+1))j++
    used=u.load*4+j+1;k=u.load*4+Math.max(0,j);s=j<0?t-start(0):t-start(j)
    if(j>=0&&j<3)next=s-4.2
   }
   const out=quit>=0&&quit<9+Load.swapTime+13
   let want=out&&quit<9+Load.swapTime?Load.beltHome:Load.crateDrop(out?0:k)+.3
   tip??=want;const dt=Math.min(9,Math.max(0,t-past));past=t;tip+=Math.max(-1.0*dt,Math.min(1.0*dt,want-tip));booms(tip)
   door(g);move(g.d);left(total-used,g.d)
   let a=Load.unloader(k,s,1.09,next)
   if(out){const w=quit<20?leave.at(quit*1.4):enter.at(quit-8-Load.swapTime);a={...w,reach:.4,y:1.02,busy:0,walk:w.stride,s:w.step/4.9}}
   p.position.set(-a.x,a.x>78.6?.09:0,z+a.z);p.rotation.y=a.yaw+PI/2
   pose.life=t+l.i*5;pose.loose=1-a.busy;pose.glance=.6*(1-a.busy);pose.bend=a.busy*Math.min(1.05,Math.max(0,(.92-a.y)*1.5))
   pose(0,-a.reach,a.y,.225,a.s*4.9,a.walk,0)
  }
 })
 return t=>{for(const f of list)f(t)}
}
