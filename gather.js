import {walled} from './sight.js'
// Resting parts are built in cells of 16 m, several thousand of them. Drawing every visible cell on
// its own costs more time than anything else in the picture. Here all visible cells of one shape and
// one material are collected into a single draw call. The choice is a little wider than the view and
// is renewed when the viewer has moved or turned noticeably. Shadows have a choice of their own,
// following the light, and need no colours or materials.
export function createGather({T,r,scene,sun,statics}){
 const groups=new Map(),casters=new Map(),still=new T.Scene()
 const put=(map,key,mesh,far)=>{
  if(!map.has(key))map.set(key,{list:[],total:0,last:[],n:0});const g=map.get(key)
  g.list.push({c:mesh.boundingSphere.center,r:mesh.boundingSphere.radius,far,n:mesh.count,at:mesh.instanceMatrix.array,tint:mesh.instanceColor.array,mesh});g.total+=mesh.count
 }
 for(const [mesh,far] of statics){
  const m=mesh.material;if(!mesh.boundingSphere)mesh.computeBoundingSphere()
  put(groups,[mesh.geometry.id,m.id,mesh.layers.mask,mesh.renderOrder,mesh.receiveShadow].join(),mesh,far)
  if(mesh.castShadow)put(casters,[mesh.geometry.id,m.side,m.shadowSide,m.alphaTest?m.id:0].join(),mesh,far)
 }
 for(const [key,g] of groups){
  const a=g.list[0].mesh,mesh=g.mesh=new T.InstancedMesh(a.geometry,a.material,g.total)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(g.total*3),3)
  mesh.layers.mask=a.layers.mask;mesh.renderOrder=a.renderOrder;mesh.receiveShadow=a.receiveShadow;mesh.castShadow=false
 }
 for(const g of casters.values()){const a=g.list[0].mesh,mesh=g.mesh=new T.InstancedMesh(a.geometry,a.material,g.total);mesh.castShadow=true}
 for(const g of [...groups.values(),...casters.values()]){g.mesh.frustumCulled=false;g.mesh.count=0;g.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);g.mesh.instanceColor?.setUsage(T.DynamicDrawUsage);(g.mesh.castShadow?still:scene).add(g.mesh)}
 for(const [mesh] of statics)scene.remove(mesh)
 // Copies the chosen cells one after the other, from the first one that differs. 'wanted' answers 2
 // for what the mirror in the floor shows too. Those cells come first, so the mirror can stop early.
 const choice=[]
 function fill(g,wanted){
  let n=0,k=0,from=-1;const last=g.last,out=g.mesh.instanceMatrix.array,tint=g.mesh.instanceColor?.array
  for(let i=0;i<g.list.length;i++)choice[i]=+wanted(g.list[i])
  for(let level=2;level;level--){
  for(let i=0;i<g.list.length;i++){
   if(choice[i]!==level)continue;const c=g.list[i]
   if(from<0&&last[k]!==i)from=n
   if(from>=0){out.set(c.at,n*16);tint?.set(c.tint,n*3)}
   last[k++]=i;n+=c.n
  }
  if(level===2)g.mirrored=n
  }
  last.length=k;g.mesh.count=n;g.mesh.visible=n>0
  if(from<0||from>=n)return
  for(const [a,size] of [[g.mesh.instanceMatrix,16],[g.mesh.instanceColor,3]])if(a){
   // What an earlier choice changed may still wait for its upload: small prints are not drawn in every picture.
   let lo=from*size,hi=n*size;for(const u of a.updateRanges){lo=Math.min(lo,u.start);hi=Math.max(hi,u.start+u.count)}
   a.clearUpdateRanges();a.addUpdateRange(lo,hi-lo);a.needsUpdate=true}
 }
 const eye=new T.Vector3(1e9,0,0),turn=new T.Quaternion(),now=new T.Quaternion(),wide=new T.PerspectiveCamera(),seen=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere()
 let lens='',calls=0
 function look(cam,detail,all){
  cam.getWorldQuaternion(now);const key=[detail,cam.fov,cam.aspect.toFixed(3),!!all].join()
  if(key===lens&&eye.distanceToSquared(cam.position)<2.2&&Math.abs(now.dot(turn))>.9988)return
  lens=key;eye.copy(cam.position);turn.copy(now);calls++
  wide.fov=Math.min(150,cam.fov+16);wide.aspect=cam.aspect*1.08;wide.near=.02;wide.far=cam.far;wide.updateProjectionMatrix()
  wide.position.copy(cam.position);wide.quaternion.copy(now);wide.updateMatrixWorld();seen.setFromProjectionMatrix(m.multiplyMatrices(wide.projectionMatrix,wide.matrixWorldInverse))
  const wanted=({c,r,far})=>{
   const reach=far*detail+1.5;if(c.distanceToSquared(eye)>=reach*reach)return false;if(all)return 2
   if(walled(c.x,c.y,c.z,r,1.5))return false
   // The polish of the floor loses small parts from 24 m on.
   ball.center.copy(c);ball.radius=r+1.5;const real=seen.intersectsSphere(ball)
   if(far<Infinity&&c.distanceToSquared(eye)>(24+r)**2)return real
   ball.center.y=-c.y;return seen.intersectsSphere(ball)?2:real
  }
  for(const g of groups.values())fill(g,wanted)
 }
 // Shadows of resting parts are drawn once into a depth picture of their own. It is renewed when the
 // light moves on or other cells come into reach. Every shadow pass starts with a copy of it and adds
 // only what moves.
 const map=r.shadowMap,render=map.render,light=new T.Matrix4(),lit=new T.Vector3(1e9,0,0),depth={map:null,size:0,passes:0};let sharp=0,part=1
 light.elements[0]=NaN
 function copyDepth(){
  const gl=r.getContext(),own=r.properties.get(depth.map).__webglFramebuffer,now=r.properties.get(sun.shadow.map).__webglFramebuffer,n=depth.size
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,own);r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,now)
  gl.disable(gl.SCISSOR_TEST);gl.blitFramebuffer(0,0,n,n,0,0,n,n,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);r.state.bindFramebuffer(gl.FRAMEBUFFER,now)
 }
 map.render=function(lights,s,camera){
  if(s!==scene||!sun.castShadow||!lights.length||!map.autoUpdate&&!map.needsUpdate)return render.call(map,lights,s,camera)
  sun.shadow.updateMatrices(sun);const e=sun.shadow.matrix,size=sun.shadow.mapSize.x,wanted=map.needsUpdate
  if(!light.equals(e)||sharp!==part||depth.size!==size||lit.distanceToSquared(eye)>16){
   light.copy(e);sharp=part;lit.copy(eye);const f=sun.shadow.getFrustum()
   for(const g of casters.values())fill(g,({c,r,far})=>{ball.center.copy(c);ball.radius=r;const reach=far*part+4;return c.distanceToSquared(eye)<reach*reach&&f.intersectsSphere(ball)})
   const main=sun.shadow.map;sun.shadow.map=depth.map;map.needsUpdate=true
   render.call(map,lights,still,camera)
   depth.map=sun.shadow.map;depth.size=size;depth.passes++;sun.shadow.map=main;map.needsUpdate=wanted
  }
  const clear=r.clear;r.clear=()=>{r.clear=clear;copyDepth()}
  render.call(map,lights,s,camera);r.clear=clear
 }
 return {mirror(on){for(const g of groups.values()){if(on){g.full=g.mesh.count;g.mesh.count=g.mirrored||0}else g.mesh.count=g.full;g.mesh.visible=g.mesh.count>0}},
  look(cam,detail,all){part=detail;look(cam,detail,all)},get stats(){return {groups:groups.size,casters:casters.size,calls,shadows:depth.passes,drawn:[...groups.values()].reduce((a,g)=>a+g.mesh.count,0)}}}
}
