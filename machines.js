import * as T from 'three'
import workshop from './studio/machines.json'

const unpack=(s,t)=>new t(Uint8Array.from(atob(s),v=>v.charCodeAt(0)).buffer)
const cache=new Map()
export function machine(part,daylight){
 if(cache.has(part))return cache.get(part)
 const a=workshop.parts[part],g=new T.BufferGeometry()
 const colour=Object.values(workshop.palette).map(c=>new T.Color(c))
 const ids=unpack(a.c,Uint8Array),rgb=new Float32Array(ids.length*3),finish=new Float32Array(ids.length*3)
 const presets=[
   [.27,.24,0],[.49,.22,0],[.38,.49,0],[.31,.77,0],[.14,.92,0],[.97,.02,0],[.85,.04,0],[.59,.28,0],[.12,.12,2.1],
   [.24,.07,.39],[.22,.14,.48],[.11,.67,.04],[.81,0,0],[.48,.18,0],[.31,.07,.91]
 ]
 for(let i=0;i<ids.length;i++){
   colour[ids[i]].toArray(rgb,3*i)
   finish.set(presets[ids[i]],3*i)
 }
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(unpack(a.p,Int16Array),x=>x/(a.units||10000)),3))
 g.setAttribute('normal',new T.BufferAttribute(unpack(a.n,Int8Array),3,true))
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 g.setAttribute('finish',new T.BufferAttribute(finish,3))
 g.setIndex(new T.BufferAttribute(unpack(a.i,Uint16Array),1))
 const m=new T.MeshStandardMaterial({vertexColors:true})
 daylight(m)
 const prev=m.onBeforeCompile
 m.onBeforeCompile=s=>{
   prev(s)
   s.vertexShader='attribute vec3 finish; varying vec3 trimProps; varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrimProps=finish;localPoint=position;')
   s.fragmentShader='varying vec3 trimProps; varying vec3 localPoint;\n'+s.fragmentShader
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=trimProps.y;')
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float grime=1.-smoothstep(.16,.82,localPoint.y);
       float abrasion=smoothstep(.963,.989,sin(localPoint.y*582.+5.5*sin(dot(localPoint.xz,vec2(18.23,7.62)))))*grime;
       float variation=.5+.5*sin(dot(localPoint,vec3(59.41,66.08,16.47))+2.4*sin(localPoint.z*18.5));
       roughnessFactor=clamp(trimProps.x+.052*variation+grime*.072,0.,1.);
       diffuseColor.rgb*=1.-grime*.109-abrasion*.08;
       totalEmissiveRadiance+=diffuseColor.rgb*trimProps.z;
     `)
 }
 const model=new T.Mesh(g,m)
 model.name=part;model.castShadow=true;model.receiveShadow=true
 cache.set(part,model);return model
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
   steering.rotation.y=f.steer*3.35
   for(const {front,rear,s} of tyres){
     const travel=f.distance+.51*s*f.yaw
     front.rotation.x=travel/.301
     rear.rotation.y=Math.atan2(Math.sin(f.steer),Math.cos(f.steer)+s*.31*Math.sin(f.steer))
     rear.rotation.x=travel/.279
   }
 }
 return {p,chassis,mast,forks,tyres,steering,move}
}
