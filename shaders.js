// The graphics driver translates every program at the first visit, some 0.7 s each. So materials share
// one program wherever they differ in values only: a missing picture becomes a white pixel, a missing
// relief a flat one, and special treatments are chosen by a number.
import * as T from 'three'
import {weak} from './quality.js'
import {apple} from './links.js'

const pixel=(...c)=>{const t=new T.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t}
const white=pixel(255,255,255,255),flat=pixel(128,128,255,255)
// What an attribute is worth in a geometry without it.
const absent={color:[1,1,1],uv:[0,0]}

const grains=`
 if(grain>0){
  vec4 g=texture2D(detailMap,grain==2?fineUv*vec2(.86,.276):fineUv);
  if(grain==1){
   float kraft=g.g,edge=max(abs(fineUv.x-.5),abs(fineUv.y-.5)),folded=smoothstep(.478,.5,edge);
   diffuseColor.rgb*=clamp(.28+kraft*1.29,.64,1.4)*(1.-.22*folded);
   diffuseColor.rgb+=.038*smoothstep(.497,.5,edge);
   roughnessFactor=clamp(.51+.64*kraft,.48,.97);
  }else if(grain==2){diffuseColor.rgb*=clamp(.21+g.r*1.58,.48,1.34);roughnessFactor=.56+.32*g.r;}
  else if(grain==3){roughnessFactor=.30+.22*min(.68,g.g);diffuseColor.rgb*=.985+.03*g.g;}
  else if(grain==4)roughnessFactor=clamp(.232+g.r*.78,.13,.57);
  else{roughnessFactor=clamp(.34+g.g*.67,.236,.718);diffuseColor.rgb*=.961+.186*g.g;}
 }`
// Grain: its number and picture (surfaces.js). Atlas: columns, rows and step of a
// picture with many labels, of which the colour of an instance names one.
export const grainOf=new Map(),atlasOf=new Map()
export function oneForAll(material,s){
 const [grain,picture]=grainOf.get(material)??[0,white],atlas=atlasOf.get(material)??[0,0,0]
 Object.assign(s.uniforms,{grain:{value:grain},detailMap:{value:picture},atlas:{value:new T.Vector3(...atlas)}})
 s.vertexShader='varying vec2 fineUv;uniform vec3 atlas;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfineUv=uv;').replace('#include <color_vertex>',`#include <color_vertex>
  #if defined(USE_COLOR)&&defined(USE_MAP)
  if(atlas.x>0.){
   float cell=vColor.b;cell=cell<=.0031308?cell*12.92:1.055*pow(cell,1./2.4)-.055;
   cell=floor(cell*255./atlas.z+.5);vColor.rgb=vec3(.81);
   vMapUv=vec2((mod(cell,atlas.x)+uv.x)/atlas.x,1.-(floor(cell/atlas.x)+1.-uv.y)/atlas.y);
  }
  #endif`)
 s.fragmentShader='uniform sampler2D detailMap;uniform int grain;varying vec2 fineUv;\n'+s.fragmentShader
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>'+grains)
  .replace('#include <opaque_fragment>','if(grain==3)outgoingLight*=1.-.03*(1.-smoothstep(.2,1.4,1070.*fwidth(hallPos.y)))*(.5+.5*sin(1070.*hallPos.y+17.*sin(11.*hallPos.z)));\n#include <opaque_fragment>')
}
// Before anything is translated. hourly: the treatment of unlit materials.
const tinted=new WeakSet()
export function unify(scene,hourly){
 const users=new Map()
 scene.traverse(o=>{for(const m of [].concat(o.material??[])){if(!users.has(m))users.set(m,[]);users.get(m).push(o)}})
 const untouched=T.Material.prototype.onBeforeCompile
 for(const [m,list] of users){
  if(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)continue
  m.defaultAttributeValues=absent
  // Weak devices do without relief and clear coat.
  if(weak()&&m.isMeshStandardMaterial){m.normalMap=null;if(m.isMeshPhysicalMaterial){m.clearcoat=0;m.defines={STANDARD:''}}}
  if(m.isMeshBasicMaterial&&m.onBeforeCompile===untouched&&!m.envMap)hourly(m,false,0)
  if(m.customProgramCacheKey()!==(m.isMeshStandardMaterial?'daylight':'hourly'))continue
  m.map??=white
  if(m.isMeshStandardMaterial){
   if(!m.normalMap&&!weak()){m.normalMap=flat;m.normalScale.set(0,0)}
   if(m.isMeshPhysicalMaterial&&!m.clearcoat&&!m.transmission&&!m.sheen&&m.ior===1.5)m.defines={STANDARD:''}
  }
  for(const o of list)if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)
  // A shape with colours of its own that the material is not meant to show keeps a separate program.
  const coloured=list.some(o=>o.geometry.attributes.color)
  if(!m.vertexColors&&!coloured){m.vertexColors=true;tinted.add(m)}
  else if(coloured&&tinted.has(m)){m.vertexColors=false;m.needsUpdate=true;tinted.delete(m)}
 }
}
// A program is only finished when it has been drawn with once, and the first draw of each holds up
// everything behind it. So one part per program is drawn before the first picture. Common programs are
// announced while the building is still going up: driver and graphics card work beside it.
export function rehearsal({r,scene,cam,target,hourly}){
 const gl=r.getContext(),rest=ms=>new Promise(done=>setTimeout(done,ms)),queue=[],known=new Set(),played=new Set()
 // One scene for good: the library writes its programs for the lights the scene had the last time.
 const stage=new T.Scene()
 let mark=null
 // Signalled once the graphics card has caught up. Asking does not wait.
 const free=()=>{if(mark&&(gl.isContextLost()||gl.getSyncParameter(mark,gl.SYNC_STATUS)===gl.SIGNALED)){gl.deleteSync(mark);mark=null}return !mark}
 const flag=()=>{if(!mark){mark=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}}
 async function settled(){flag();for(const until=performance.now()+20000;!free()&&performance.now()<until;)await rest(4)}
 // Which program, and in which form it is fed.
 function key(o){
  const m=o.material,feed=Object.entries(o.geometry.attributes).map(([k,a])=>k+a.itemSize+a.array?.constructor.name+a.normalized).sort()
  return [m.type,...Object.keys(m.defines??{}),m.customProgramCacheKey(),m.isShaderMaterial&&m.fragmentShader,...['map','normalMap','roughnessMap','bumpMap','alphaTest','clearcoat','alphaToCoverage','vertexColors','fog'].map(k=>!!m[k]),!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,m.transparent&&m.blending,...feed].join()
 }
 const usable=o=>o.material&&!Array.isArray(o.material)&&(o.isMesh||o.isPoints)
 // The lightest part for every program not drawn yet, or for all of them. which: a choice among the parts.
 function cast(which,all){
  const parts=new Map()
  scene.traverse(o=>{
   if(!usable(o)||which&&!which(o))return
   const k=key(o),size=o.geometry.index?.count??o.geometry.attributes.position.count,old=parts.get(k)
   if((all||!played.has(k))&&(!old||size<old.size))parts.set(k,{o,size})
  })
  return [...parts.values()].map(p=>p.o)
 }
 // Whether a part lies in the view of the visitor.
 function sees(){
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  return o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return !o.frustumCulled||view.intersectsObject(o)}
 }
 // Draws the given parts, and nothing else. shadows: into the shadow map as well.
 function play(list,shadows,to=target){
  const kept=list.map(o=>[o,o.visible,o.frustumCulled,o.count,o.onBeforeRender,o.layers.mask]),map=r.shadowMap,wanted=map.needsUpdate,auto=map.autoUpdate
  stage.matrixWorldAutoUpdate=false;Object.assign(stage,{environment:scene.environment,fog:scene.fog})
  stage.children=[...list,...scene.children.filter(o=>o.isLight)]
  for(const o of list){played.add(key(o));o.visible=true;o.frustumCulled=false;o.layers.mask=cam.layers.mask;if(o.isInstancedMesh)o.count=1;if(o.material.isShaderMaterial)o.onBeforeRender=()=>{}}
  map.autoUpdate=false;map.needsUpdate=!!shadows
  const now=r.getRenderTarget();r.setRenderTarget(to);r.render(stage,cam);r.setRenderTarget(now)
  map.needsUpdate=wanted;map.autoUpdate=auto
  for(const [o,visible,culled,count,before,mask] of kept){o.visible=visible;o.frustumCulled=culled;if(o.isInstancedMesh)o.count=count;if(o.material.isShaderMaterial)o.onBeforeRender=before;o.layers.mask=mask}
  stage.children=[]
 }
 const ready=()=>r.info.programs.every(p=>p.isReady())
 // The programs announced first are enough for a first picture. What needs one that is still missing stays
 // out of sight and comes back, one program after the other, when all of them are there.
 const hidden=new Set(),of=m=>[...r.properties.get(m).programs?.values()??[]]
 function hide(core){
  const shadows=r.info.programs.every(p=>p.type!=='MeshDepthMaterial'||p.isReady()),seen=new Set()
  scene.traverse(o=>{for(const m of [].concat(o.material??[]))if(!seen.has(m)){seen.add(m);if(m.visible&&of(m).some(p=>!core.has(p)&&(!shadows||!p.isReady()))){m.visible=false;hidden.add(m)}}})
  return hidden.size
 }
 function *reveal(){
  while(!ready())yield
  while(hidden.size){
   const first=hidden.values().next().value,mine=new Set(of(first)),same=[...hidden].filter(m=>of(m).some(p=>mine.has(p)))
   for(const m of same){m.visible=true;hidden.delete(m)}
   yield
  }
 }
 // The programs of everything solid that can be seen from here. also: what lets a mirror shine through, but is a floor.
 function solid(...also){
  const seen=sees(),list=new Set();scene.updateMatrixWorld()
  scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.count!==0&&seen(o))for(const m of [].concat(o.material))if(m.visible&&(!m.transparent||also.includes(m)))for(const p of of(m))list.add(p)})
  return list
 }
 return {settled,cast,sees,play,rest,ready,hide,reveal,solid,
  // Hands the programs of these parts to the driver.
  announce(list){
   const set=new T.Scene();set.children=list.filter(o=>usable(o)&&!known.has(key(o)))
   unify(set,hourly);set.children=set.children.filter(o=>{const k=key(o);return !known.has(k)&&known.add(k)})
   r.setRenderTarget(target);r.compile(set,cam,scene);queue.push(...set.children)
   // The same parts as they are drawn into the shadow map.
   set.children=list.filter(usable).flatMap(o=>{
    const cut=o.material.alphaToCoverage?.5:o.material.alphaTest,k=['depth',!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,cut>0,cut>0&&!!o.material.map].join()
    if(known.has(k)||o.material.isShaderMaterial)return []
    known.add(k);return [Object.assign(Object.create(o),{material:new T.MeshDepthMaterial({alphaTest:cut,map:cut>0?o.material.map:null})})]
   })
   // There without fog, which would make it another program.
   const fog=scene.fog;scene.fog=null;r.compile(set,cam,scene);scene.fog=fog;r.setRenderTarget(null);set.children=[]
  },
  // Between two stages of building: start what the driver has finished, never more than the card can take meanwhile.
  // Safari sets up the first draw of a program behind everything that is still being translated, and until
  // then the page waits at the next question. So there nothing is drawn before all of them are finished.
  tick(){
   if(!free()||apple()&&!ready())return
   for(let n=0;n<4&&queue.length;){const i=queue.findIndex(o=>[...r.properties.get(o.material).programs.values()].every(p=>p.isReady()));if(i<0)break;play(queue.splice(i,1));n++}
   flag()
  }}
}
