import * as T from 'three'
import workshop from './studio/machines.json'
import {finishOf} from './lighting.js'
import {unpack} from './parcel.js'

const cache=new Map()
const spread=(a,by)=>{const f=new Float32Array(a.length);for(let i=0;i<f.length;i++)f[i]=a[i]/by;return f}
export function machine(part,daylight,livery){
 const key=part+(livery??'')
 if(cache.has(key))return cache.get(key)
 const a=workshop.parts[part],g=new T.BufferGeometry()
 const colour=Object.entries(workshop.palette).map(([k,c])=>new T.Color(k==='paint'&&livery!==undefined?livery:c))
 const ids=unpack(a.c,Uint8Array),rgb=new Float32Array(ids.length*3),finish=new Float32Array(ids.length*3)
 const presets=[
   [.27,.24,0],[.49,.22,0],[.38,.49,0],[.31,.77,0],[.14,.92,0],[.97,.02,0],[.85,.04,0],[.59,.28,0],[.12,.12,2.1],
   [.24,.07,.39],[.22,.14,.48],[.11,.67,.04],[.81,0,0],[.48,.18,0],[.31,.07,.91]
 ]
 for(let i=0;i<ids.length;i++){
   colour[ids[i]].toArray(rgb,3*i)
   finish.set(presets[ids[i]],3*i)
 }
 g.setAttribute('position',new T.BufferAttribute(spread(unpack(a.p,Int16Array),a.units||10000),3))
 g.setAttribute('normal',new T.BufferAttribute(unpack(a.n,Int8Array),3,true))
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 g.setAttribute('finish',new T.BufferAttribute(finish,3))
 if(part==='Tractor'){
  // The coarse cab shell bulges through the thin mask around the windscreen: draw it in.
  const p=g.attributes.position,n=g.attributes.normal,paint=Object.keys(workshop.palette).indexOf('paint')
  for(let i=0;i<ids.length;i++)if(ids[i]===paint&&p.getY(i)>1.12&&p.getY(i)<2.34&&n.getX(i)<-.2)p.setXYZ(i,p.getX(i)+.022,p.getY(i),p.getZ(i)*.99)
 }
 g.setIndex(new T.BufferAttribute(unpack(a.i,Uint16Array),1))
 const m=new T.MeshStandardMaterial({vertexColors:true})
 finishOf.set(m,{slope:.02,rough:.07,tiles:5,dust:.16});daylight(m)
 const prev=m.onBeforeCompile
 m.onBeforeCompile=s=>{
   prev(s)
   s.vertexShader='attribute vec3 finish; varying vec3 trimProps; varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrimProps=finish;localPoint=position;')
   // Glass and mirrors are flat, everything else keeps its fine relief.
   s.fragmentShader='varying vec3 trimProps; varying vec3 localPoint;\n'+s.fragmentShader
     .replaceAll('surf.x*2.','surf.x*2.*(1.-sheet)').replace('float vary=surf.y;','float vary=surf.y*(1.-sheet);').replace('if(fineOn>.5){','float sheet=smoothstep(.55,.66,trimProps.y)*(1.-smoothstep(.2,.3,trimProps.x));\n  if(fineOn>.5){')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=trimProps.y;')
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float grime=1.-smoothstep(.16,.82,localPoint.y);
       float abrasion=grime*smoothstep(.72,.95,.5+.25*sin(localPoint.x*41.+3.*sin(localPoint.y*23.))+.25*sin(localPoint.y*57.+4.*sin(localPoint.z*19.)));
       float variation=.5+.25*sin(localPoint.x*3.1+2.*sin(localPoint.y*2.3))+.25*sin(localPoint.y*4.7+1.7*sin(localPoint.z*3.9));
       roughnessFactor=clamp(trimProps.x+(trimProps.y>.6&&trimProps.x<.2?0.:.052*variation)+grime*.072,0.,1.);
       diffuseColor.rgb*=1.-grime*.109-abrasion*.08;
       totalEmissiveRadiance+=diffuseColor.rgb*trimProps.z;
     `)
 }
 // All parts share one compiled program.
 m.customProgramCacheKey=()=>'machine'
 const model=new T.Mesh(g,m)
 model.name=part;model.castShadow=true;model.receiveShadow=true
 cache.set(key,model);return model
}
export function counterbalance(p,daylight){
 const part=(key,parent,x,y,z)=>{
   const mesh=machine(key,daylight).clone()
   parent.add(mesh);mesh.position.set(x,y,z);return mesh
 }
 const chassis=part('Chassis',p,0,0,0)
 const mast=part('Mast',p,0,.15,1.115)
 const forks=part('Carriage',mast,0,-.15,0)
 const steering=part('Steering',p,0,1.454,.263)
 steering.rotation.order='XYZ';steering.rotation.x=-.47
 const tyres=[]
 for(const s of [-1,1]){
   const front=part('Wheel'+s,p,s*.516,.301,.753)
   const rear=part('Wheel'+s,p,s*.487,.279,-.896)
   rear.scale.set(.95,.927,.927);rear.rotation.order='YXZ'
   tyres.push({front,rear,s})
 }
 function move(f,z){
   p.position.set(f.bodyX,f.ground,z+f.bodyZ)
   p.rotation.y=Math.PI/2+f.yaw
   mast.rotation.x=-f.tilt
   forks.position.y=f.lift-.15-f.ground
   steering.rotation.y=-f.steer*3.35
   for(const {front,rear,s} of tyres){
     const travel=f.distance+.51*s*f.yaw
     front.rotation.x=travel/.301
     rear.rotation.y=Math.atan2(Math.sin(f.steer),Math.cos(f.steer)+s*.31*Math.sin(f.steer))
     rear.rotation.x=travel/.279
   }
 }
 return {p,chassis,mast,forks,tyres,steering,move}
}
