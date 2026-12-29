// The parts of the drawing that decide what is left out: collected cells, line of sight, shared signs.
const assert=require('node:assert/strict'),{buildSync}=require('esbuild')
const load=(code)=>{const m={exports:{}};new Function('module','exports','require',buildSync({stdin:{contents:code,resolveDir:__dirname},bundle:true,format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text)(m,m.exports,require);return m.exports}
const {T,createGather,look,sees,createPrints}=load("import * as T from 'three';export {T};export {createGather} from './gather.js';export {look,sees} from './sight.js';export {createPrints} from './prints.js'")
let seed=7;const rand=()=>(seed=seed*16807%2147483647)/2147483647
const part={
 // Every part the viewer can see must be among the drawn ones, with its own place and colour.
 cells(){
  const scene=new T.Scene(),geo=new T.BoxGeometry(),mats=[0,1].map(()=>new T.MeshBasicMaterial()),statics=[],all=[],m=new T.Matrix4(),c=new T.Color()
  for(let k=0;k<260;k++){
   const n=1+Math.floor(rand()*30),mesh=new T.InstancedMesh(geo,mats[k%2],n),x=(rand()-.5)*200,z=(rand()-.5)*200,far=k%5?35+rand()*40:Infinity;mesh.castShadow=k%3>0
   for(let i=0;i<n;i++){const p=[x+rand()*16,rand()*8,z+rand()*16];mesh.setMatrixAt(i,m.makeTranslation(...p));mesh.setColorAt(i,c.setRGB(rand(),rand(),rand()));all.push({p,far,mat:k%2,cast:mesh.castShadow,tint:[...mesh.instanceColor.array.slice(i*3,i*3+3)]})}
   mesh.computeBoundingSphere();statics.push([mesh,far+mesh.boundingSphere.radius]);scene.add(mesh)
  }
  const sun=new T.DirectionalLight();sun.position.set(20,40,10);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:105});sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);scene.updateMatrixWorld(true)
  let still=null,passes=0,copies=0
  const gl={getContext:()=>new Proxy({},{get:()=>()=>{copies++}}),properties:{get:()=>({})},state:{bindFramebuffer(){}},clear(){},shadowMap:{autoUpdate:false,needsUpdate:true,render(l,s){if(s!==scene){still=s;passes++;sun.shadow.map={}}else gl.clear();this.needsUpdate=false}}}
  const gather=createGather({T,r:gl,scene,sun,statics}),cam=new T.PerspectiveCamera(60,1.5,.02,900),f=new T.Frustum(),drawn=()=>scene.children.filter(o=>o.isInstancedMesh)
  assert.equal(drawn().length,2,'one draw call per material')
  let looks=0,least=1
  const check=()=>{
   cam.updateMatrixWorld();gather.look(cam,1,false);looks++
   f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const have=new Map();for(const o of drawn())for(let i=0;i<o.count;i++){const a=o.instanceMatrix.array,q=o.instanceColor.array;have.set([mats.indexOf(o.material),...a.slice(i*16+12,i*16+15)].join(),[...q.slice(i*3,i*3+3)])}
   let seen=0;for(const e of all){const v=new T.Vector3(...e.p);if(v.distanceTo(cam.position)<e.far&&f.containsPoint(v)){seen++;const got=have.get([e.mat,...new Float32Array(e.p)].join());assert(got,'a visible part is missing');assert.deepEqual(got,e.tint,'wrong colour')}}
   least=Math.min(least,have.size/all.length);return seen
  }
  for(let i=0;i<300;i++){cam.position.set(60*Math.sin(i*.021),1.7,60*Math.cos(i*.013));cam.rotation.set(.2*Math.sin(i*.05),i*.043,0,'YXZ');check()}
  assert(gather.stats.calls<looks*.75,'the choice is renewed too often');assert(least<.35,'hardly anything is left out')
  // Mirror: the first cells of each draw call hold everything close by that hangs above the picture.
  cam.position.set(0,1.7,0);cam.rotation.set(-.5,.3,0,'YXZ');check();const full=drawn().map(o=>o.count);gather.mirror(true);const low=drawn().map(o=>o.count)
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const have=new Set();for(const o of drawn())for(let i=0;i<o.count;i++)have.add([...o.instanceMatrix.array.slice(i*16+12,i*16+15)].join())
  let n=0;for(const e of all){const v=new T.Vector3(e.p[0],-e.p[1],e.p[2]);if(v.distanceTo(cam.position)<24&&f.containsPoint(v)){n++;assert(have.has([...new Float32Array(e.p)].join()),'a mirrored part is missing')}}
  assert(n>5);gather.mirror(false);assert.deepEqual(drawn().map(o=>o.count),full);assert(low.reduce((a,b)=>a+b)<full.reduce((a,b)=>a+b))
  // Shadows: one picture of what rests, as long as the light stays.
  sun.shadow.mapSize.set(1024,1024)
  for(let k=0;k<5;k++){gl.shadowMap.needsUpdate=true;gl.shadowMap.render([sun],scene,cam);assert(!gl.shadowMap.needsUpdate)}
  assert.equal(passes,1);assert(copies>=5);const set=new Set();for(const o of still.children)for(let i=0;i<o.count;i++)set.add([...o.instanceMatrix.array.slice(i*16+12,i*16+15)].join())
  const lit=sun.shadow.getFrustum();for(const e of all)if(e.cast&&lit.containsPoint(new T.Vector3(...e.p))&&Math.hypot(e.p[0],e.p[1]-1.7,e.p[2])<e.far)assert(set.has([...new Float32Array(e.p)].join()),'a shadow is missing')
  sun.position.x+=4;sun.target.position.x+=4;scene.updateMatrixWorld(true);gl.shadowMap.needsUpdate=true;gl.shadowMap.render([sun],scene,cam);assert.equal(passes,2)
  sun.shadow.mapSize.set(2048,2048);gl.shadowMap.needsUpdate=true;gl.shadowMap.render([sun],scene,cam);assert.equal(passes,3)
  return all.length+' parts in 2 draw calls, '+gather.stats.calls+' choices for '+looks+' pictures, at best '+Math.round(least*100)+' % drawn'
 },
 sight(){
  assert(sees(1e6,0,0,.1),'without a viewer everything is in sight')
  const cam=new T.PerspectiveCamera(60,1.6,.02,900),f=new T.Frustum(),m=new T.Matrix4(),s=new T.Sphere();let out=0,n=0
  for(let i=0;i<200;i++){
   cam.position.set((rand()-.5)*80,1+rand()*6,(rand()-.5)*80);cam.rotation.set((rand()-.5)*1.4,rand()*7,0,'YXZ');cam.updateMatrixWorld();look(cam,false);f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(let k=0;k<100;k++){s.center.set((rand()-.5)*160,rand()*10,(rand()-.5)*160);s.radius=rand()*2;const {x,y,z}=s.center,on=sees(x,y,z,s.radius);n++;if(!on)out++;if(f.intersectsSphere(s))assert(on);s.center.y=-y;if(f.intersectsSphere(s))assert(on,'the mirror shows it');if(Math.hypot(x-cam.position.x,z-cam.position.z)<9)assert(sees(x,y,z,.1,9))}
  }
  look(cam,true);assert(sees(1e6,0,0,.1));assert(out>n*.5);return Math.round(out/n*100)+' % left out'
 },
 signs(){
  const made=[],canvas=()=>{const a={width:0,height:0};a.getContext=()=>new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(9)})},{get:(q,k)=>q[k]||(()=>{})});made.push(a);return a}
  let drawn=0;const prints=createPrints({T,canvas,standard:o=>new T.MeshStandardMaterial(o),plain:o=>new T.MeshBasicMaterial(o)}),put=(k,a=256,b=64)=>prints.place('paper',k,a,b,()=>{drawn++})
  const a=put('A'),b=put('B'),again=put('A');assert.deepEqual(a,again,'the same sign twice');assert.notDeepEqual(a,b);prints.finish();assert.equal(drawn,2);return 'same text drawn once'
 }
}
const only=process.argv[2]
if(only)console.log(only+' OK:',part[only]());else for(const k in part)console.log(k+' OK:',part[k]())
