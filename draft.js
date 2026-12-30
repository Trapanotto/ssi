// The first picture. The full one needs up to seventy large programs, and on a small laptop the graphics driver works
// on them for a minute. Until they are there the hall is drawn in plain colours with one tiny program in a few
// variants: no pictures, no shadows, no mirror. The visitor walks around in it meanwhile.
import * as T from 'three'
import {atlasOf} from './shaders.js'
const vertexShader=`
uniform vec3 ink,glow;uniform float own,dyed,lit,sunny;varying vec3 tone;varying float far;
#include <common>
#include <skinning_pars_vertex>
void main(){
 vec3 objectNormal=normal,transformed=position;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 mat4 place=modelMatrix;
 #ifdef USE_INSTANCING
 place=place*instanceMatrix;
 #endif
 vec4 at=place*vec4(transformed,1.);
 tone=ink;
 #ifdef USE_COLOR
 tone*=mix(vec3(1.),color,own);
 #endif
 #ifdef USE_INSTANCING_COLOR
 tone*=mix(vec3(1.),instanceColor,dyed);
 #endif
 // Light from the roof, a little from the side, so that edges show.
 vec3 n=normalize(mat3(place)*objectNormal);
 float light=.36+.20*n.y+.08*n.x-.05*n.z;
 tone=tone*mix(1.,light*sunny,lit)+glow;
 at=viewMatrix*at;far=-at.z;gl_Position=projectionMatrix*at;
}`,fragmentShader=`
uniform vec3 air;uniform float thick,see;varying vec3 tone;varying float far;
void main(){
 float f=1.-exp(-thick*thick*far*far);
 vec3 c=mix(tone,air,f)*1.3;
 // The same film curve as the finished picture, without its colour matrices.
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 gl_FragColor=vec4(clamp(c,0.,1.),see);
 #include <colorspace_fragment>
}`
// skip: what is left out. solid: drawn opaque although the finished material is not. thin: share of what covers little.
export function createDraft({r,scene,cam,fog,sunny}){
 const none=new T.MeshBasicMaterial({visible:false}),stands=new Map(),air={value:fog.color},thick={value:0},bright={value:1}
 let out=new Set(),full=new Set(),thin=new Map(),tones=new Map()
 const board=new T.Color(0x2b3138),label=new T.Color(.72,.72,.7),pale=new T.Color(.34,.37,.41)
 const sky=new T.Color()
 const make=(m={},see=1)=>{
  const white=new T.Color(1,1,1),lit=m.isMeshBasicMaterial?0:1
  const s=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,vertexColors:true,transparent:see<1,depthWrite:see===1,
   uniforms:{ink:{value:m.color??white},glow:{value:new T.Color(0,0,0)},own:{value:m.vertexColors?1:0},dyed:{value:1},lit:{value:lit},sunny:bright,air,thick,see:{value:see}}})
  // Lettering and labels carry the number of their picture as colour.
  const said=m.userData?.print?board:atlasOf.has(m)?label:tones.get(m)??(m.map&&!(m.map.image?.width===1)&&m.color?.r+m.color?.g+m.color?.b>2.4?pale:null);if(said)s.uniforms.ink.value=said
  if(m.userData?.print||atlasOf.has(m))s.uniforms.dyed.value=0
  if(m.emissive&&m.emissiveIntensity&&!m.emissiveMap)s.uniforms.glow.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity)
  s.polygonOffset=!!m.polygonOffset;s.polygonOffsetFactor=m.polygonOffsetFactor??0;s.polygonOffsetUnits=m.polygonOffsetUnits??0
  return s
 }
 function stand(m){
  let s=stands.get(m);if(s)return s
  const see=full.has(m)?1:thin.get(m)??(m.transparent?m.opacity:1)
  // Pictures cut out by their transparency would be plain boards.
  s=out.has(m)||m.isShaderMaterial||m.isLineBasicMaterial||m.isPointsMaterial||m.isSpriteMaterial||!full.has(m)&&!thin.has(m)&&(m.alphaTest>0||m.alphaToCoverage||m.transparent&&(m.map||m.alphaMap)||m.blending!==T.NormalBlending)?none:make(m,see)
  stands.set(m,s);return s
 }
 const list=[],kept=[]
 return {
  on:false,
  about(a){out=new Set(a.skip);full=new Set(a.solid);thin=a.thin;tones=a.tones},
  // The variants there are, handed to the driver before everything else.
  programs(){
   const set=new T.Scene(),box=new T.BoxGeometry(),many=m=>{const a=new T.InstancedMesh(box,m,1);a.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3);return a}
   for(const m of [make(),make({},.5)])set.add(new T.Mesh(box,m),many(m))
   const g=box.clone(),n=g.attributes.position.count;g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Array(4*n).fill(0),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(new Array(4*n).fill(0),4))
   const body=new T.SkinnedMesh(g,make()),bone=new T.Bone();body.add(bone);body.bind(new T.Skeleton([bone]));set.add(body)
   const now=r.getRenderTarget(),old=new Set(r.info.programs);r.setRenderTarget(null);r.compile(set,cam);r.setRenderTarget(now)
   this.set=set;return this.mine=r.info.programs.filter(p=>!old.has(p))
  },
  // The first draw with a program is the one that takes time: once with each, then the whole picture.
  start(){const auto=r.shadowMap.autoUpdate,due=r.shadowMap.needsUpdate;r.shadowMap.autoUpdate=r.shadowMap.needsUpdate=false;r.setRenderTarget(null);r.render(this.set,cam);r.shadowMap.autoUpdate=auto;r.shadowMap.needsUpdate=due;this.set=null;this.on=true;this.draw()},
  get ready(){return !!this.mine&&this.mine.every(p=>p.isReady())},
  draw(){
   list.length=kept.length=0
   scene.traverseVisible(o=>{if(o.material)list.push(o)})
   for(const o of list){const m=o.material;kept.push(m);o.material=Array.isArray(m)?m.map(stand):stand(m)}
   thick.value=scene.fog.density;bright.value=sunny()
   const {background,fog}=scene,map=r.shadowMap,due=map.needsUpdate,auto=map.autoUpdate,now=r.getRenderTarget()
   scene.background=sky.copy(air.value).multiplyScalar(1.15);scene.fog=null;map.needsUpdate=map.autoUpdate=false
   try{r.setRenderTarget(null);r.render(scene,cam)}finally{
    r.setRenderTarget(now);scene.background=background;scene.fog=fog;map.needsUpdate=due;map.autoUpdate=auto
    list.forEach((o,i)=>{o.material=kept[i]})
   }
  },
  end(){this.on=false;for(const s of stands.values())s.dispose();stands.clear();none.dispose()}
 }
}
