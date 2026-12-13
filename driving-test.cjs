// Check the deformed fingertips on the actual tilted steering circle at full lock.
const assert=require('node:assert/strict'),T=require('three')
const crew=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['crew.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const v=new T.Vector3(),w=new T.Vector3()
let worst=-10,best=1,maxRoof=-1,wrist=0
for(let i=0;i<3;i++){
 const worker=crew.makeCrew(new T.Group(),i,()=>{},()=>{}),draw=crew.mobilePose(worker,true)
 const skin=worker.draw.find(m=>m.name==='skin'),mesh=skin.geometry,ids=[[],[]]
 for(let n=0;n<mesh.attributes.position.count;n++){
   const k=mesh.attributes.skinIndex.getX(n)
   if(k>=23&&k<=52)ids[(k-23)%2].push(n)
 }
 for(let turn=-36;turn<=36;turn++){
   const steer=turn*.0195
   draw(0,-.406,.811,.144,0,0,turn<0?-1.027:0,steer)
   worker.rig.parent.updateMatrixWorld(true)
   const head=worker.skeleton.bones[22]
   v.set(0,require('./studio/crew.json').variants[i].tail[22][1]-require('./studio/crew.json').variants[i].head[22][1]+.055,0)
   maxRoof=Math.max(maxRoof,v.applyMatrix4(head.matrixWorld).y+.643)
   for(let j=0;j<2;j++){
     let distance=1e4
     for(const id of ids[j]){
       skin.getVertexPosition(id,v)
       v.y-=.811;v.z+=.406
       v.z=-v.z;v.x=-v.x
       v.applyAxisAngle(w.set(1,0,0),.47).applyAxisAngle(w.set(0,1,0),-steer)
       const gap=Math.hypot(v.y,Math.hypot(v.x,v.z)-.144)-.014
       if((j===0?v.x:-v.x)>.106)distance=Math.min(distance,gap)
       best=Math.min(best,gap)
     }
     worst=Math.max(worst,distance)
     wrist=Math.max(wrist,worker.p[j?19:16].distanceTo(worker.p[j?20:17]))
   }
 }
}
console.log({best,worst,maxRoof,wrist})
assert(best>-.0035&&worst<.003)
assert(maxRoof<=2.187&&wrist<.34)
