import * as S from './stock.js'

// Separately driven roller and chain sections. The two frames hand over at
// the fixed load datum so an incoming pallet never changes its base height.
const half=Math.PI/2
const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
export function handover(zone,p,start,end){
 const dx=p[0]-zone.x,dz=p[2]-zone.z
 if(Math.abs(dx)>2||Math.abs(dz)>2||Math.abs(zone.h-p[1])>.035)return
 const d=Math.hypot(dx,dz)
 if(d>=zone.nearest)return
 zone.nearest=d
 const x=end[0]-start[0],z=end[2]-start[2]
 const k=Math.abs(x)+Math.abs(z)
 const drive=k<.000001?false:Math.abs(z)/k
 const side=Math.abs(dx)<.11&&(drive||Math.abs(dz)>.13)
 zone.lift=side?(Math.abs(dz)>.11?1:ease(drive)):0
 zone.speed=z
 zone.limit=zone.x===60&&!S.gateZ.includes(zone.z)&&Math.abs(dz)<.51&&dx<=.001&&x>.0005
}
export function junctions(api,inventory,moving){
 const {box,group,tube,glow,D,W,Y,K,S:steel,solid,range}=api
 const zones=[]
 function sample(p,start,end){
   for(const zone of zones)handover(zone,p,start,end)
 }
 moving.push(t=>{
   for(const zone of zones){
     zone.nearest=Infinity;zone.lift=0;zone.limit=false;zone.speed=0
   }
   for(const u of inventory.units){
     if(u.state==='input'&&t>=u.start){
       sample(S.palletPose(u,t),S.palletPose(u,t-.26),S.palletPose(u,t+.26))
     }
     if(u.state!=='output'||t<u.go-.2)continue
     if(!u.l.manual)sample(S.palletPose(u,t),S.palletPose(u,t-.26),S.palletPose(u,t+.26))
     else for(let j=0;j<4;j++)sample(S.casePose(u,t,j),S.casePose(u,t-.26,j),S.casePose(u,t+.26,j))
   }
   for(const q of zones){
     const dt=Math.min(.25,Math.max(0,t-(q.clock??t)))
     q.clock=t
     // A full support stays at the load datum while the other one travels.
     q.level+=Math.max(-dt*4.5,Math.min(dt*4.5,q.lift-q.level))
     q.roller.position.y=q.h-.032*ease(q.level*2-1)
     q.chain.position.y=q.h-.032*(1-ease(q.level*2))
     q.offset=(q.offset+dt*q.speed/.52)% .084
     q.links.position.set(q.x,q.chain.position.y,q.z+(q.offset+.126)%.084-.042)
     q.lamp.visible=q.nearest<1.42
     if(q.stop){
       q.height+=Math.max(-dt*7,Math.min(dt*7,Number(q.limit)-q.height))
       q.stop.position.y=q.h-.089+.191*ease(q.height)
     }
   }
 })
 return (x,z,h,size=1.52)=>{
   const roller=group(x,h,z),chain=group(x,h-.032,z),links=group(x,h-.032,z)
   const lamp=group(x-.687,h+.112,z+.691)
   const zone={x,z,h,roller,chain,links,lamp,level:0,offset:0,height:0}
   zones.push(zone)
   solid(x,z,size,size)
   box(x,h-.246,z,size-.017,.176,size-.017,D)
   for(const s of [-1,1]){
     box(x+.715*s,h-.246,z,.084,.191,size-.059,Y)
     for(const k of [-1,1]){
       const a=x+s*.648,b=z+k*.641
       box(a,(h-.278)/2,b,.091,h-.278,.091,steel)
       box(a,.042,b,.172,.082,.172,K)
       box(a,h-.153,b,.058,.094,.068,steel)
     }
     box(x,h-.264,z+s*.721,size-.18,.093,.085,steel)
     box(x-.687,h+.002,z+s*.691,.059,.24,.062,K)
     box(x-.687,h+.071,z+s*.658,.035,.087,.023,Y)
   }
   glow(0,.001,0,.062,.018,.063,0x23f0ab,lamp)
   // Full-length rollers sit in the gaps between support strands.
   const straps=x===60?[-.474,-.173,0,.173,.474]:[-.474,0,.474]
   for(let i=-5;i<=5;i++){
     const a=i*.12
     if(straps.some(p=>Math.abs(p-a)<.094))continue
     tube(a,-.045,0,.09,1.319,.09,steel,roller,0,half)
   }
   // Narrow roller pitch in the middle supports loose cartons at WA 03 and WA 04.
   if(x===60)for(const a of [-.267,-.088,.088,.267])tube(a,-.026,0,.052,1.311,.052,steel,roller,0,half)
   // Split bearing rails leave the chain sprockets unobstructed.
   for(const s of [-1,1]){
     const boundaries=[-.659,...straps,.659]
     for(let n=1;n<boundaries.length;n++){
       const a=boundaries[n-1],b=boundaries[n]
       box((a+b)/2,-.067,s*.672,b-a-.092,.094,.029,steel,roller)
     }
   }
   if(x===60&&!S.gateZ.includes(z)){
     const stop=zone.stop=group(x+.693,h-.089,z)
     for(const k of [-1,1]){
       box(0,-.074,k*.29,.041,.149,.118,Y,stop)
       tube(0,0,k*.29,.054,.138,.054,K,stop,0,half)
     }
   }
   range(32)
   for(const a of straps){
     box(a,-.053,0,.079,.086,1.395,K,chain)
     for(const s of [-1,1])tube(a,-.063,s*.683,.113,.082,.113,D,chain,half)
     for(let j=-8;j<=8;j++)box(a,-.006,.084*j,.07,.012,.055,steel,links)
   }
   range(300)
 }
}

// Tangency of the free web to the rectangular load, in turntable coordinates.
const corners=[[-.603,-.477],[.603,-.477],[.603,.477],[-.603,.477]]
export const guide=[.238,-1.119]
const tau=Math.PI*2
export function contact(angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 let best=Infinity,index=0
 for(let i=0;i<4;i++){
   const [x,z]=corners[i]
   const a=Math.atan2(x*c+z*s-guide[0],z*c-x*s-guide[1])
   if(a<best){best=a;index=i}
 }
 return index
}
export function webPoint(q,i){
 const a=q*tau,k=1+q*.0019
 const [x,z]=corners[i],c=Math.cos(a),s=Math.sin(a)
 return [(x*c+z*s)*k,(z*c-x*s)*k]
}
export function spiral(T){
 const knots=[{q:0,i:contact(0)}],slices=64
 for(let n=1;n<=S.wrapTurns*slices;n++){
   const i=contact(n*tau/slices)
   if(i===knots.at(-1).i)continue
   let a=(n-1)/slices,b=n/slices
   for(let j=0;j<20;j++){
     const q=.5*(a+b)
     if(contact(q*tau)===i)b=q;else a=q
   }
   knots.push({q:b,i})
 }
 const strip=new T.BufferGeometry(),vertices=[],normals=[],indices=[],tex=[]
 const steps=14,rows=12
 for(let k=1;k<knots.length;k++){
   const {q,i}=knots[k],a=knots[k-1],base=vertices.length/3
   const [x0,z0]=corners[a.i],[x1,z1]=corners[i]
   const nx=x0===x1?Math.sign(x0):0,nz=z0===z1?Math.sign(z0):0
   for(let j=0;j<=steps;j++){
     const t=j/steps,u=a.q+t*(q-a.q),x=x0+t*(x1-x0),z=z0+t*(z1-z0)
     const h=.265+.718*ease((u-1.15)/3.86)
     for(let r=0;r<=rows;r++){
       const v=r/rows,wrinkle=Math.sin(t*9+v*21+q)*Math.sin(t*Math.PI)
       const f=1+u*.0019+.0016*wrinkle
       vertices.push(x*f,h+.41*(v-.5),z*f)
       normals.push(nx,.117*wrinkle,nz)
       tex.push(u,v)
       if(j&&r){
         const id=base+j*(rows+1)+r
         indices.push(id-rows-2,id-1,id,id-rows-2,id,id-rows-1)
       }
     }
   }
 }
 strip.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 strip.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 strip.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 strip.setIndex(indices)
 const at=q=>knots.findLastIndex(a=>a.q<=q)
 return {strip,draw:q=>steps*rows*6*at(q),tangent:q=>webPoint(q,knots[at(q)].i)}
}
