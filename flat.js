import {walled} from './sight.js'
// The scene holds several thousand nodes, most of them bones and empty groups, and the renderer walks
// through all of them for the picture, the mirror and the shadows alike. Here everything that can be
// drawn stands in one list, parents first. Each pass gets only what is switched on and touches its
// view; sorting and drawing stay with the renderer, so the picture is the same.
export function createFlat({T,r,scene,sun}){
 const nodes=[],none=[],picked=[]
 // hold: the places are those of the last picture, so whoever is switched on or off meanwhile waits as well.
 const flat={on:true,hold:false}
 let up,kind,shown,kept,wild,placed,made,span,X,Y,Z,R,stale=true,own=scene.children,busy=false,pass=0,depth=0
 // Whatever is hung up or taken off later renews the list before the next pass.
 const P=T.Object3D.prototype
 for(const k of ['add','remove','attach']){const old=P[k];P[k]=function(...a){stale=true;return old.apply(this,a)}}
 Object.defineProperty(scene,'children',{configurable:true,get:()=>busy?picked:own,set(v){own=v;stale=true}})
 // The few parts that carry others stand in the list next to them. While the renderer walks they have no children.
 function alone(o){
  if(Object.getOwnPropertyDescriptor(o,'children').get)return
  let kids=o.children;Object.defineProperty(o,'children',{configurable:true,enumerable:true,get:()=>busy?none:kids,set(v){kids=v;stale=true}})
 }
 function build(){
  stale=false;nodes.length=0;const parents=[],kinds=[],useful=new Set()
  const draws=o=>o.isMesh||o.isLine||o.isPoints||o.isSprite||o.isLight
  const look=o=>{let any=!!draws(o);for(const c of o.children)if(look(c))any=true;if(any)useful.add(o);return any}
  const put=(o,p)=>{
   if(!useful.has(o))return
   const i=nodes.length,d=draws(o);nodes.push(o);parents.push(p);kinds.push(!d?0:o.isMesh&&o.frustumCulled?1:2);if(d&&o.children.length)alone(o)
   for(const c of o.children)put(c,i)
  }
  for(const o of own){look(o);put(o,-1)}
  const n=nodes.length;up=Int32Array.from(parents);kind=Uint8Array.from(kinds);shown=new Uint8Array(n);kept=Uint8Array.from(nodes,o=>o.visible?1:0);wild=Uint8Array.from(nodes,o=>o.isInstancedMesh?1:0);placed=new Int32Array(n);made=new Int32Array(n).fill(-1);span=new Float64Array(n)
  X=new Float64Array(n);Y=new Float64Array(n);Z=new Float64Array(n);R=new Float64Array(n)
 }
 // World sphere as the renderer computes it. Answers false while there is none yet.
 function place(o,i){
  const own=o.boundingSphere,s=own!==undefined?own:o.geometry.boundingSphere;if(!s)return false
  // What has not moved keeps its sphere. The version is counted where the matrices are made.
  const {x,y,z}=s.center,v=o.version,own2=x+y*3+z*7+s.radius*11;placed[i]=pass;if(v!==undefined&&v===made[i]&&span[i]===own2)return true;made[i]=v??-1;span[i]=own2
  const e=o.matrixWorld.elements
  X[i]=e[0]*x+e[4]*y+e[8]*z+e[12];Y[i]=e[1]*x+e[5]*y+e[9]*z+e[13];Z[i]=e[2]*x+e[6]*y+e[10]*z+e[14]
  R[i]=s.radius*Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
  return true
 }
 const f=new Float64Array(24)
 function pick(frustum,mask,shadow){
  if(stale)build()
  for(let k=0;k<6;k++){const {normal:n,constant:c}=frustum.planes[k];f[k*4]=n.x;f[k*4+1]=n.y;f[k*4+2]=n.z;f[k*4+3]=c}
  let n=0
  walk:for(let i=0;i<nodes.length;i++){
   const p=up[i],o=nodes[i],own=flat.hold&&!wild[i]?kept[i]===1:o.visible,on=(p<0||shown[p]===1)&&own;kept[i]=own?1:0;shown[i]=on?1:0
   if(!on)continue;const t=kind[i];if(t===0||(shadow?!o.castShadow||o.isLight:!(o.layers.mask&mask)))continue
   if(t===1&&(placed[i]===pass||place(o,i))){const x=X[i],y=Y[i],z=Z[i],q=-R[i]-1e-6;for(let k=0;k<24;k+=4)if(f[k]*x+f[k+1]*y+f[k+2]*z+f[k+3]<q)continue walk;if(!shadow&&walled(x,y,z,R[i]))continue}
   picked[n++]=o
  }
  picked.length=n;busy=true
 }
 const view=new T.Frustum(),m=new T.Matrix4()
 scene.onBeforeRender=(_,s,camera)=>{if(!depth++)pass++;if(flat.on)pick(view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)),camera.layers.mask,false)}
 scene.onAfterRender=()=>{depth--}
 const map=r.shadowMap,render=map.render
 map.render=function(lights,s,camera){
  busy=false;const mine=flat.on&&s===scene&&lights.length&&(map.autoUpdate||map.needsUpdate)
  if(mine){sun.shadow.updateMatrices(sun);pick(sun.shadow.getFrustum(),0,true)}
  render.call(map,lights,s,camera);busy=false
 }
 return flat
}
