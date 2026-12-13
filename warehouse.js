import * as F from './flow.js'
import {makeCrew} from './crew.js'
import {counterbalance} from './machines.js'
import {finishes,surface} from './surfaces.js'
import {hallSound} from './acoustics.js'
import * as T from 'three'
import {Transit} from './transit.js'
import * as Stock from './stock.js'
import {lorry,RMA} from './yard.js'
import {gate} from './outbound.js'
import {operations} from './operations.js'
import {buildWing} from './wing.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

import grain from './concrete.json'
import logo from './logo.json'
const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}), scene=new T.Scene(),cam=new T.PerspectiveCamera(64,1,.133,286)
document.body.append(r.domElement)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color(0xe3f4ff);scene.fog=new T.FogExp2(0x94a5bc,.0063)
scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.025).texture
scene.environmentIntensity=.289
scene.add(new T.HemisphereLight(0xe3efff,0xa29589,.756))
let sun=new T.DirectionalLight(0xffd59b,7.68)
scene.add(sun,sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:105})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.017;sun.shadow.bias=-.00009;sun.shadow.radius=3.2
const PI=Math.PI,Y=0xffd000,D=0x35383f,K=0x15191f,W=0xe8e9e9,S=0xb6bdc4,B=0x3c576c,red=0xca311a
const ease=T.MathUtils.smoothstep,mix=T.MathUtils.lerp,sides=[-1,1],num=i=>String(i).padStart(2,'0')
let seed=31
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const steel=new T.MeshStandardMaterial({metalness:.66,roughness:.26}),paint=new T.MeshStandardMaterial({roughness:.42,metalness:.13}),lit=new T.MeshBasicMaterial()
const palletWood=new T.MeshStandardMaterial({roughness:.728}),largeCylinder=new T.CylinderGeometry(.5,.5,1,48)
const emit=new T.MeshBasicMaterial({color:new T.Color(4,4,4)})
const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,1,.095),cyl=new T.CylinderGeometry(.5,.5,1,12)
const glove=new RoundedBoxGeometry(1,1,1,3,.29)
const smallParts=[],signs={},batches=new Map(),tmp=new T.Object3D(),blocks=[],updates=[],dynamic=[],cells=[]
let cast=true,range=300
function group(x=0,y=0,z=0,p=scene){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function box(x,y,z,w,h,d,c,p=scene,rz=0,geo=cube,m=c===S?steel:paint,rx=0,ry=0){
 const mobile=p!==scene
 const gate=range===300&&p===scene&&Math.max(w,h,d)<5?(Math.min(w,h,d)<.051?35:73):range
 const cell=!mobile&&gate<230?Math.floor(x/16)+':'+Math.floor(z/16):''
 let key=geo.id+'-'+m.id+'-'+cell+'-'+gate+'-'+cast+'-'+mobile
 if(!batches.has(key))batches.set(key,{mobile,geo,m,cast,range:gate,list:[]})
 tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
 batches.get(key).list.push([tmp.matrix.clone(),c,p])
}
function assemble(){
 for(let {mobile,geo,m,cast,range,list} of batches.values()){
  let mesh=new T.InstancedMesh(geo,m,list.length)
  list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
  mesh.castShadow=cast&&m!==lit&&m!==emit&&geo!==cyl&&m!==labelMat;mesh.receiveShadow=true;scene.add(mesh)
  if(mobile){
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   dynamic.push({mesh,list,range,colors:mesh.instanceColor.array.slice()})
  }else if(range<230){
   mesh.computeBoundingSphere()
   cells.push([mesh,mesh.boundingSphere.center,range+mesh.boundingSphere.radius])
  }
 }
 batches.clear()
}
const matrix=new T.Matrix4(),pos=new T.Vector3()
function animate(t){
 updates.forEach(fn=>fn(t))
 scene.updateMatrixWorld()
 const eye=cam.position
 for(const {model,p} of workforce)model.cull(pos.setFromMatrixPosition(p.matrixWorld).distanceToSquared(eye))
 for(const [mesh,c,dist] of cells)mesh.visible=c.distanceToSquared(eye)<dist*dist
 for(const [mesh,dist] of smallParts)mesh.visible=pos.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(eye)<dist*dist
 for(const {mesh,list,range,colors} of dynamic){
   let count=0
   const dest=mesh.instanceColor.array
   for(let i=0;i<list.length;i++){
     const [local,,parent]=list[i]
     if(!parent.visible||pos.setFromMatrixPosition(parent.matrixWorld).distanceToSquared(eye)>=range*range)continue
     dest[count*3]=colors[i*3];dest[count*3+1]=colors[i*3+1];dest[count*3+2]=colors[i*3+2]
     mesh.setMatrixAt(count++,matrix.multiplyMatrices(parent.matrixWorld,local))
   }
   mesh.count=count
   for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
     attribute.clearUpdateRanges()
     if(count)attribute.addUpdateRange(0,count*attribute.itemSize)
     attribute.needsUpdate=true
   }
 }
 let x=Math.round((eye.x-7*Math.sin(yaw))/4)*4,z=Math.round((eye.z-7*Math.cos(yaw))/4)*4
 sun.target.position.set(x,0,z);sun.position.set(x-50,17.15,z-9)
}
function solid(x,z,w,d){blocks.push([x,z,w,d])}
function texture(w,h,draw){
 let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h)
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function plane(t,x,y,z,w,h,p=scene,ry=0,rx=0,opts={}){
 let a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2,...opts}))
 a.position.set(x,y,z);a.rotation.set(rx,ry,0,'YXZ');p.add(a);return a
}

function sign(str,x,y,z,w,h,p=scene,ry=0,bg='#fff000',fg='#171b1f',rx=0){
 let key=[str,bg,fg,w/h].join(),size=w>1.5?1024:w>.5?512:256
 let t=signs[key]??=texture(size,Math.round(size*h/w),(u,a,b)=>{
 u.fillStyle=bg;u.fillRect(0,0,a,b)
 if(str==='SSI SCHÄFER'){
   u.scale(a/198.43,b/42.43)
   for(const [color,path] of logo){
    u.fillStyle=bg==='transparent'?fg:color;u.fill(new Path2D(path),'evenodd')
   }
 }else{
 u.fillStyle=fg;u.font='bold '+b*.66+'px Arial';u.textAlign='center';u.textBaseline='middle';u.fillText(str,a/2,b*.54,a*.91)}})
 let label=plane(t,x,y,z,w,h,p,ry,rx,{transparent:bg==='transparent',depthWrite:bg!=='transparent'})
 if(w<2)smallParts.push([label,w*32+8])
 return label
}
let shade=texture(128,128,u=>{let g=u.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'white');g.addColorStop(1,'transparent');u.fillStyle=g;u.fillRect(0,0,128,128)})
function shadow(x,z,w,d,p=scene,color=0x081321,opacity=.77){
 let a=plane(shade,x,.014,z,w,d,p,0,-PI/2,{transparent:true,opacity,color,depthWrite:false,blending:color===0x081321?T.NormalBlending:T.AdditiveBlending});a.renderOrder=3
}

function post(x,z,h=1.1){
 box(x,h/2,z,.145,h,.145,Y,scene,0,cyl)
 for(let y of [.46,.78])box(x,y*h,z,.15,.12,.15,K,scene,0,cyl)
 box(x,.045,z,.245,.09,.245,D);shadow(x,z,.68,.68);solid(x,z,.2,.2)
}
function tube(x,y,z,w,h,d,c=S,p=scene,rz=0,rx=0){box(x,y,z,w,h,d,c,p,rz,w>.35?largeCylinder:cyl,c===S?steel:paint,rx)}
function glow(x,y,z,w,h,d,c,p=scene){box(x,y,z,w,h,d,c,p,0,cube,emit)}
function logoPlate(x,y,z,w,p=scene,angle=0){
 sign('SSI SCHÄFER',x,y,z,w,w*.214,p,angle)
}
function lamp(x,y,z,p=scene){
 box(x,y,z,.053,.44,.053,D,p)
 for(let i=0;i<3;i++)box(x,y+.2+i*.085,z,.09,.078,.09,[0x00ff89,0x9e7113,0x792128][i],p,0,cyl,lit)
}

function openBin(x,y,z,w,h,d,c,p){
 box(x,y,z,w,.02,d,c,p)
 for(let s of [-1,1]){
 box(x+s*w/2,y+h/2,z,.017,h,d,c,p)
 box(x,y+h/2,z+s*d/2,w,h,.019,c,p)
 box(x,y+h,z+s*d/2,w,.025,.036,c,p)}
}



// Analytic sunlight through roof glazing and the high western window band.
const apertures=`
const vec3 solar=vec3(-1.,.343,-.18);
float arc(float x,float halfwidth,float aa){return 1.-smoothstep(halfwidth-aa,halfwidth+aa,abs(x));}
float sunlit(vec3 p){
 if(p.x< -80.1||p.x>80.1||p.z>159.1||p.z< -63.1)return 1.;
 float reach=(19.88-p.y)/solar.y;
 vec2 roof=p.xz+solar.xz*reach;
 vec2 cell=mod(roof-vec2(0.,3.5),vec2(10.,8.))-vec2(5.,4.);
 float skylight=arc(cell.x,1.77,.105)*arc(cell.y,3.14,.093);
 skylight*=(1.-.86*arc(cell.x,.085,.058))*(1.-.91*arc(mod(cell.y+1.,2.)-1.,.074,.046));
 float wallDist=min(p.x+79.9,(p.z+62.9)/.18);
 float y=p.y+solar.y*wallDist;
 float mullion=mod(p.z-.18*wallDist+1.,2.)-1.;
 float windowLight=arc(y-11.8,1.76,.09)*(1.-arc(mullion,.068,.055))*(1.-arc(y-11.8,.071,.044));
 float opening=mix(windowLight,skylight,step(reach,wallDist));
 // Prevent light shafts extending through the dense rack core or control room.
 vec3 mid=p+solar*max(0.,min(reach,wallDist))*.28;
 if(mid.z< -8.&&mid.z> -56.&&mid.x> -55.&&mid.x<44.&&mid.y<14.5)opening*=.032;
 if(p.z>51.&&p.z<63.&&abs(p.x)<21.&&p.y<4.53)opening=0.;
 return opening;
}
`
function daylight(material){
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 hallPos;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nhallPos=worldPosition.xyz;')
  s.fragmentShader=apertures+'\nvarying vec3 hallPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float beam=sunlit(hallPos);
   float stock=(1.-smoothstep(-8.,-7.,hallPos.z))*smoothstep(-56.4,-55.,hallPos.z)*(1.-smoothstep(14.2,15.,hallPos.y))*step(-55.5,hallPos.x)*step(hallPos.x,44.9);
   vec3 localIrradiance=vec3(.887,.91,.965);
   float nearRack=(1.-smoothstep(-7.,-3.,hallPos.z))*smoothstep(-61.,-57.,hallPos.z);
   float baseBounce=.92+.08*smoothstep(.03,1.68,hallPos.y);
   float ceiling=1.-.29*smoothstep(11.5,20.,hallPos.y);
   vec3 bounce=localIrradiance*(1.-stock*.347)*baseBounce*ceiling;
   bounce+=vec3(.112,.071,.014)*smoothstep(52.,80.,abs(hallPos.x));
   float lampFalloff=.93+.07*cos(hallPos.x*.629-3.14)*cos(hallPos.z*.785-3.14);
   vec3 direct=reflectedLight.directDiffuse+reflectedLight.directSpecular;
   outgoingLight=(outgoingLight-direct)*bounce*lampFalloff+direct*(.042+beam*.958);
   ${material===slab.material?`
   float wear=texture2D(roughnessMap,vRoughnessMapUv).g;
   float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
   diffuseColor.a=clamp(.845+wear*.18-.14*fresnel-.08, .66,.949);
   float marks=abs(mod(hallPos.z+2.,4.)-2.);
   outgoingLight*=1.-.085*arc(marks-1.69,.057,.022)*step(-3.,hallPos.z)*step(hallPos.z,10.)*(1.-wear);
   `:''}
   ${material===steel?`
   outgoingLight*=.976+.024*sin(1070.*hallPos.y+17.*sin(11.*hallPos.z));
   `:''}
   #include <opaque_fragment>
  `)
 }
 material.customProgramCacheKey=()=>String(material.id)
}

// HDR render with depth-derived ambient occlusion, soft glare and a filmic shoulder.
const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
const occlusion=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
quad.frustumCulled=false
const uniforms={eye:{value:cam.position},rotCam:{value:new T.Matrix3()},rgb:{value:target.texture},depth:{value:target.depthTexture},ao:{value:occlusion.texture},px:{value:new T.Vector2()},aspect:{value:1}}
function pass(fragment){
 return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 uv0;
 uniform vec3 eye; uniform mat3 rotCam;
 ${apertures}
 uniform sampler2D rgb,depth,ao;
 uniform vec2 px;
 uniform float aspect;
 float distanceAt(vec2 uv){return (.133*286.)/(286.-texture2D(depth,uv).r*(286.-.133));}
 vec3 viewAt(vec2 uv){return vec3((uv-.5)*vec2(aspect,1.)*1.24974,-1.)*distanceAt(uv);}
 `+fragment})
}
const contact=pass(`
 void main(){
 vec3 p=viewAt(uv0);
 vec3 a=viewAt(uv0+vec2(px.x,0.))-p,b=p-viewAt(uv0-vec2(px.x,0.));
 vec3 c=viewAt(uv0+vec2(0.,px.y))-p,d=p-viewAt(uv0-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float rot=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec2 dir=vec2(cos(rot),sin(rot));float occ=0.;
 for(int j=0;j<20;j++){
  dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
  float f=(float(j)+.7)/20.;
  vec2 shift=dir*vec2(1./aspect,1.)*(1.6*px.y+min(.22,1./-p.z)*f*f);
  vec3 v=viewAt(uv0+shift)-p;
  float len=length(v);
  occ+=max(0.,dot(n,v)/max(.0001,len)-.075)*(1.-smoothstep(.0,1.45,len));
 }
 vec3 ray=rotCam*normalize(p);
 float phase=pow(max(0.,dot(ray,normalize(solar))),6.);
 float haze=0.,end=min(94.,length(p));
 float noise=fract(rot*1.414);
 for(int i=0;i<36;i++){
  float d=(float(i)+noise)*end/36.;
  vec3 point=eye+d*ray;
  haze+=sunlit(point)*mix(.14,1.,(1.-smoothstep(80.,83.,abs(point.x))))*exp(-.021*d)*(1.-.61*smoothstep(16.,20.,point.y));
 }
 haze*=end/36.*(.0081+.071*phase);
 gl_FragColor=vec4(1.-min(.74,occ*.145),min(haze,1.),0.,1.);
 }`)
const finish=pass(`
 void main(){
 vec3 col=texture2D(rgb,uv0).rgb;
 float fog=0.,shade=0.,sum=0.,z=distanceAt(uv0);
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
 vec2 q=uv0+vec2(float(j),float(k))*px*1.6;
 float w=1./(1.+abs(distanceAt(q)-z)*30.);
 sum+=w;vec2 sampleAO=texture2D(ao,q).rg;shade+=w*sampleAO.r;fog+=w*sampleAO.g;
 }
 col*=shade/sum;
 vec2 ray=vec2(.0,1.);
 vec3 glare=vec3(0.);
 for(int i=1;i<=16;i++){
 ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
 glare+=max(texture2D(rgb,uv0+ray*px*float(i)*1.43).rgb-1.,vec3(0.));
 }
 col+=glare*.0036;
 col+=vec3(1.,.726,.409)*fog/sum;
 // Soft roll-off keeps the detail in white helmets and the window mullions.
 vec2 l=uv0-.5;
 float vignette=1.-.41*dot(l,l);
 col*=vec3(1.032,1.007,.986)*1.09*vignette;
 float luminance=dot(col,vec3(.2126,.7152,.0722));
 col=mix(vec3(luminance),col,1.035);
 col=max(vec3(.0002),col-.008);
 col=col*(1.65*col+.139)/(col*(1.516*col+.832)+.127);
 col+=vec3(.004,.006,.011)*(1.-smoothstep(.0,.28,luminance));
 col+=.0021*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`)
function draw(){
 cam.updateMatrixWorld()
 uniforms.rotCam.value.setFromMatrix4(cam.matrixWorld);
 r.setRenderTarget(target);r.render(scene,cam)
 quad.material=contact;r.setRenderTarget(occlusion);r.render(quad,ortho)
 quad.material=finish;r.setRenderTarget(null);r.render(quad,ortho)
}
// Polished concrete. Filter the reflected image with a widening footprint.
const shader={...Reflector.ReflectorShader,
 vertexShader:'varying vec2 stoneUV;\n'+Reflector.ReflectorShader.vertexShader.replace('vUv = textureMatrix','stoneUV=uv;vUv = textureMatrix'),
 fragmentShader:'uniform sampler2D stone; varying vec2 stoneUV;\n'+Reflector.ReflectorShader.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv=vUv.xy/vUv.w;
 vec4 base=vec4(0.);
 vec2 off=vec2(.0,.00012+.0011*texture2D(stone,stoneUV*vec2(26.,21.)).g);
 for(int j=1;j<=12;j++){
 off=mat2(-.7374,.6755,-.6755,-.7374)*off;
 base+=texture2D(tDiffuse,uv+off*vec2(.62,1.)*float(j));
 }
 base/=12.;`)}
let floor=new Reflector(new T.PlaneGeometry(161,223),{textureWidth:1280,textureHeight:720,multisample:0,color:0xbcbcbc,shader})
floor.position.y=-.018;floor.position.z=48;floor.rotation.x=-PI/2;scene.add(floor)
const reflection=floor.onBeforeRender
floor.onBeforeRender=function(...args){
 const skip=[]
 for(const [m,c,d] of cells)if(m.visible&&c.distanceTo(cam.position)>24){m.visible=false;skip.push(m)}
 for(const [m] of smallParts)if(m.visible){m.visible=false;skip.push(m)}
 reflection.apply(this,args)
 for(const m of skip)m.visible=true
}
const [baseData,roughData]=grain.map(x=>atob(x))
let concrete=texture(1024,1024,(u,w,h)=>{
 const data=u.createImageData(w,h),pix=data.data,g=Float32Array.from({length:65536},()=>rand()-.5)
 function noise(x,y,n){
  let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const f=(s,t)=>g[(s%n)+(t%n)*256]
  return mix(mix(f(i,j),f(i+1,j),a),mix(f(i,j+1),f(i+1,j+1),a),b)
 }
 for(let i=0;i<w*h;i++){
  let x=i%w,y=i>>10,v=165+(rand()-.5)*17
  for(let n=4;n<=256;n*=2)v+=noise(x*n/w,y*n/h,n)*8
  if(rand()<.018)v-=rand()*38
  v+=.73*(baseData.charCodeAt(Math.floor(x*1.5)+1536*Math.floor(y*1.5))-60)
  if(x===0||y===0)v*=.52
  pix.set([v,v+1,v+2,255],i*4)
 }
 u.putImageData(data,0,0)
})
concrete.wrapS=concrete.wrapT=T.RepeatWrapping;concrete.repeat.set(26,37)
const wear=texture(1024,1024,(u,w,h)=>{
 const pixels=u.createImageData(w,h)
 for(let j=0;j<w*h;j++){
   const v=128+(roughData.charCodeAt(j)-173)*1.94
   pixels.data.set([v,v,v,255],j*4)
 }
 u.putImageData(pixels,0,0)
})
wear.colorSpace=T.NoColorSpace;wear.wrapS=wear.wrapT=T.RepeatWrapping;wear.repeat.set(26,37)
floor.material.uniforms.stone={value:wear}
let slab=new T.Mesh(new T.PlaneGeometry(160,222),new T.MeshStandardMaterial({map:concrete,bumpMap:concrete,bumpScale:.003,transparent:true,opacity:.85,roughness:.886,roughnessMap:wear}))
slab.position.z=48;slab.rotation.x=-PI/2;slab.position.y=.002;slab.receiveShadow=true;slab.renderOrder=-2;scene.add(slab)
const marking=paint.clone()
Object.assign(marking,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
function line(x,z,w,d,c=Y){box(x,c===W?.009:c===Y?.007:.005,z,w,.003,d,c,scene,0,cube,marking)}
function fence(x,z,w,h=2.4,p=scene,base=0){
 const n=Math.ceil(w/2)
 for(let j=0;j<=n;j++)box(x-w/2+j*w/n,base+h/2,z,.058,h,.06,S,p)
 for(let y of [.08,h-.05])box(x,base+y,z,w,.05,.05,S,p)
 const old=range;range=24
 for(let i=.065;i<w;i+=.065)box(x-w/2+i,base+h/2,z,.004,h,.004,B,p)
 for(let y=.16;y<h;y+=.105)box(x,base+y,z,w,.005,.005,B,p)
 range=old
}
function rail(x,z,w,base=0,h=1.1){
 for(let j=0;j<=Math.ceil(w/2);j++)box(x-w/2+w*j/Math.ceil(w/2),base+h/2,z,.062,h,.06,D)
 for(let y of [.52,1])box(x,base+y*h,z,w,.064,.067,Y)
 box(x,base+.085,z,w,.17,.044,D)
}
// Envelope, northlights, roof trusses, ducts, service lines
cast=false
for(const s of sides){
 for(let [y,h,c] of [[5,10,0xd9dbdd],[11.8,3.6,0xffedc8],[16.8,6.4,W],[.64,1.28,0x939a9d]]){
 const m=y===11.8?emit:paint
 if(y<10){
  let start=-63
  for(const end of [...gates(s).map(v=>v-2),159]){
   box(s*(y===.64?79.92:80),y,(start+end)/2,.21,h,end-start-(y===.64?.022:0),c)
   if(y===5&&end<159)box(80*s,7.25,end+2,.21,5.5,4,c)
   start=end+4
  }
 }else box(s*80,y,48,.21,h,222,c,scene,0,cube,m)
 box(0,y,48+s*(y===.64?110.92:111),y===.64?159.97:160,h,.21,c,scene,0,cube,m)
 }
 for(let y of [3,6,9,10,11.8,13.6,16.6,19.6]){
  if(y>4)box(s*79.86,y,48,.11,.069,222,S);box(0,y,48+s*110.86,159.968,.069,.11,S)
 }
 for(let x=-79;x<=79;x+=2)box(x,10,48+s*110.83,.064,20,.09,S)
 for(let z=-62;z<=158;z+=2)if(!gates(s).some(a=>Math.abs(z-a)<2))box(s*79.83,10,z,.09,20,.064,S)
}
box(0,20.13,48,160,.24,222,0xbfc5c9,scene,0,cube,lit)
for(let x=-79;x<80;x+=.62)box(x,19.92,48,.12,.14,222,0x959da1,scene,0,cube,lit)
for(let z=-60;z<=156;z+=8){
 for(let y of [16.91,19.69]){
  box(0,y,z,160,.28,.116,S)
  for(let s of sides)box(0,y+s*.144,z,159.96,.051,.36,W)
 }
 for(let j=0;j<64;j++)box(-78.75+j*2.5,18.3,z,.123,3.68,.16,W,scene,j%2?.732:-.732)
 for(let x=-75;x<=75;x+=10){
  box(x,19.84,z+3.5,3.55,.12,6.42,0xfff1cb,scene,0,cube,emit)
  box(x,19.742,z+3.5,.132,.131,6.446,D)
  for(let step of [-2,0,2])box(x,19.742,z+3.5+step,3.614,.12,.115,D)
  for(let s of sides)box(x+s*1.81,19.75,z+3.5,.086,.24,6.52,S)
  box(x,16.25,z,4.4,.14,.36,D)
  glow(x,16.17,z,4.32,.052,.33,0xfffef6)
  for(let dx of [-1.9,1.9])box(x+dx,16.56,z,.023,.52,.023,K)
 }
 tube(0,16.59,z+.74,.089,160,.089,red,scene,PI/2)
 for(let x=-78;x<79;x+=4)tube(x,16.45,z+.74,.048,.24,.048,red)
}
for(let x=-70;x<=70;x+=20){
 tube(x,16.41,48,.19,222,.19,red,scene,0,PI/2)
 tube(x+2,17.93,48,.89,222,.89,S,scene,0,PI/2)
 for(let z=-61;z<=157;z+=3)tube(x+2,17.93,z,.94,.083,.94,D,scene,0,PI/2)
}
cast=true
for(let x of [-79,-56,56,79,-28,0,28])for(let z of [-60,-32,-7,25,50,61,81,96,111,127,142,157]){
 if(z>61&&(x===56||x===-56)||Math.abs(x)<50&&z<0&&z>-60||z===61&&x===0||Math.abs(x)===79)continue
 box(x,8.5,z,.5,17,.54,0xc1c6cc);box(x,.72,z,.62,1.44,.66,Y)
 for(let h of [.47,1.08])box(x,h,z,.626,.19,.668,K)
 solid(x,z,.67,.71);shadow(x,z,2.4,2.4)
}

// Reusable moulded bins, cartons, transport trays
const binSkin=texture(256,160,(u,w,h)=>{
 u.fillStyle='#efefef';u.fillRect(0,0,w,h)
 for(const x of [7,23,211,227]){
  let grad=u.createLinearGradient(x,0,x+17,0)
  grad.addColorStop(0,'#ccc');grad.addColorStop(.25,'white');grad.addColorStop(.48,'#999');grad.addColorStop(1,'#eee')
  u.fillStyle=grad;u.fillRect(x,12,17,148)
 }
 u.fillStyle='#bcbcbc';u.fillRect(0,12,w,6)
 u.fillStyle='#fff';u.fillRect(0,0,w,12);u.fillRect(87,33,82,21)
 u.fillStyle='#454545';u.fillRect(86,32,84,17);u.fillStyle='#242424';u.fillRect(88,34,80,10)
})
const paperSkin=texture(256,192,(u,w,h)=>{
 u.fillStyle='#eee';u.fillRect(0,0,w,h)
 for(let i=0;i<8700;i++){u.fillStyle=rand()<.5?'#38250016':'#fff4';u.fillRect(rand()*w,rand()*h,2,1)}
 u.fillStyle='#fff';u.fillRect(115,0,26,53);u.fillRect(115,163,26,29)
 u.fillStyle='#888';u.fillRect(0,1,w,2);u.font='bold 20px Arial';u.fillText('↑↑',17,162)
})
const binMat=new T.MeshStandardMaterial({map:binSkin,roughness:.35}),paperMat=new T.MeshStandardMaterial({map:paperSkin,roughness:.79})
const labelTex=texture(256,125,(u,w,h)=>{
 u.fillStyle='white';u.fillRect(0,0,w,h);u.fillStyle='#121821'
 u.font='bold 18px Arial';u.fillText('CH    041 / 0800     ZRH',12,22)
 for(let i=13;i<241;i+=2+Math.floor(rand()*4))u.fillRect(i,34,Math.ceil(rand()*3),55)
 u.font='16px monospace';u.fillText('00 452814 00652245',20,112)
})
function carton(x,y,z,w,h,d,p=scene){
 box(x,y+h/2,z,w,h,d,rand()<.5?0xd4ae7d:0xc59b68,p,0,cube,paperMat)
 box(x,y+h,z,w*.104,.004,d-.009,0xeedfc0,p)
 const old=range;range=26
 box(x+w*.255,y+h*.53,z+d/2,.14,.072,.006,W,p,0,cube,labelMat)
 range=old
}
const labelMat=new T.MeshStandardMaterial({map:labelTex})
function tote(x,y,z,p=scene,c=Y,product=0){
 openBin(x,y+.018,z,.666,.305,.461,c,p)
 box(x,y+.01,z,.64,.024,.445,c,p)
 for(let s of sides){
  box(x,y+.303,z+s*.239,.694,.039,.03,c,p)
  box(x,y+.26,z+s*.245,.169,.037,.011,K,p,0,round)
  box(x+.155,y+.129,z+s*.246,.141,.075,.009,W,p,0,cube,labelMat)
  for(let dx of [-.314,-.282,.282,.314])box(x+dx,y+.161,z+s*.241,.014,.29,.025,c,p)
  box(x+s*.342,y+.279,z,.024,.086,.495,c,p)
  box(x+s*.356,y+.245,z,.01,.05,.147,K,p)
 }
 if(product){
  for(let k=0;k<3;k++)for(let j=0;j<4;j++){
   box(x+(j-1.5)*.148,y+.141,z+(k-1)*.139,.141,.241,.129,product,p)
   box(x+(j-1.5)*.148,y+.264,z+(k-1)*.139,.088,.007,.055,W,p,0,cube,labelMat)
  }
 }
}

function conveyor(x,z,len,y=.65,end=y){
 const tilt=-Math.atan2(end-y,len)
 for(let s of sides){
  box(x+s*.416,(y+end)/2-.077,z,.071,.159,Math.hypot(len,end-y),S,scene,0,cube,steel,tilt)
  box(x+s*.416,(y+end)/2+.009,z,.046,.027,Math.hypot(len,end-y)-.012,K,scene,0,cube,paint,tilt)
  for(let j=.19;j<len;j+=1.46){
   const h=mix(y,end,j/len),a=x+s*.388,b=z-len/2+j
   box(a,h/2,b,.062,h,.062,S);box(a,.065,b,.076,.13,.076,D)
   box(a,.018,b,.151,.036,.15,K)
   box(a,h-.305,b,.082,.056,.52,B)
  }
 }
 range=33
 for(let j=.043;j<len;j+=.074)tube(x,mix(y,end,j/len)-.034,z-len/2+j,.065,.77,.065,S,scene,PI/2)
 range=300
 box(x,(y+end)/2-.074,z,.77,.012,Math.hypot(len,end-y),D,scene,0,cube,paint,tilt)
 solid(x,z,.912,len)
 shadow(x,z,2.41,len*1.5)
}
const aisles=Array.from({length:18},(_,i)=>-53.2+i*5.6),stations=aisles.map(x=>x+11.2)
const levelHeight=l=>.56+l*.65
function shuttle(x,i,l){
 const g=group(x,levelHeight(l),-9)
 box(0,-.101,0,1.26,.143,1.27,D,g)
 if(F.levels.includes(l)){
  // Pass-through deck on the active levels. No end wall in the load path.
  for(let s of sides){
    for(let d of sides)box(s*.546,.046,d*.497,.201,.193,.281,D,g)
    box(0,-.064,s*.612,1.22,.061,.076,Y,g)
    glow(0,-.061,s*.656,.199,.019,.012,0x6ffebb,g)
  }
  for(let j=-6;j<=6;j++)tube(0,-.02,.095*j,.04,.885,.04,S,g,PI/2)
  return g
 }
 for(let s of sides){
  box(0,.048,s*.517,1.295,.269,.292,0x313339,g)
  box(0,.045,s*.52,1.306,.041,.303,Y,g)
  box(0,.151,s*.514,1.27,.08,.238,D,g)
  box(0,-.014,s*.284,1.29,.024,.08,S,g)
 }
 if(l<5||F.levels.includes(l)){
  for(let s of sides){
   box(0,.08,s*.343,1.41,.135,.049,S,g)
   for(let j of sides)tube(j*.509,-.124,s*.581,.132,.096,.132,K,g,PI/2)
   glow(0,.087,s*.67,.27,.012,.008,0x6ffebb,g)
  }
 }
 return g
}
function rack(x,i){
 const level=5+i%11
 for(let s of sides){
  let a=x+s*1.454
  solid(a,-32,1.473,48)
  for(let j=0;j<=24;j++){
   let z=-56+j*2
   for(let dx of [-.68,.68]){
    box(a+dx,7.3,z,.081,14.6,.081,S)
    box(a+dx,.094,z,.165,.188,.168,D)
   }
   if(j%3===0)for(let k=0;k<10;k++){
    box(a,.74+k*1.448,z,.045,1.982,.054,S,scene,k%2?.75:-.75)
   }
  }
  for(let l=0;l<22;l++){
   const y=levelHeight(l)
   if(i===9&&s<0&&l>=1&&l<=4){for(let [mid,size] of [[-38,36],[-11,6]])box(a,y-.059,mid,1.422,.088,size,0x888e92)}else box(a,y-.059,-32,1.422,.088,48,0x888e92)
   box(x+s*.607,y-.205,-32,.147,.09,48,S)
   if(i===9&&s<0&&l>=1&&l<=4){for(let [mid,size] of [[-38,36],[-11,6]])box(x+s*2.132,y-.05,mid,.096,.137,size+.021,S)}else box(x+s*2.132,y-.05,-32,.096,.137,48.021,S)
   box(a,y-.067,-7.974,1.44,.099,.048,S)
   range=38
   for(let j=0;j<72;j++){
    const z=-8-(j+.5)*2/3
    if(!F.levels.includes(l)&&(l+i)%3===0&&Math.abs(z-(s===1?-13-2*(l%4):-47-2*(i%3)))<.45)continue
    if(i===9&&((s<0&&l>=1&&l<=4&&z> -20&&z< -14)||(s>0&&l===2&&z> -19&&z< -14)))continue
    if(rand()<[.055,.167,.115][Math.floor(i/6)]||(s===1&&F.levels.includes(l)&&(Math.abs(z-F.bayAt(i))<.48||Math.abs(z-F.bayAt(i,4))<.48)))continue
    let v=rand()+[.042,0,-.138][Math.floor(i/6)],h=.281+Math.floor(rand()*3)*(v>=.74?.087:.049)
    let col=v<.39?0xffd414:v<.67?0xbebfc0:v<.74?(i<6?0x466379:0x484f5a):[0xe0c7a5,0xb18b66,0xd5b88f][(i+j)%3]
    range=(j<3||i===0||i===17)?130:38
    box(a,y+h/2,z,1.254,h,.586,col,scene,0,cube,v<.74?binMat:paperMat)
    if(j%3===0||j===1){
     range=27
     box(a,y+h-.011,z,.022,.035,.595,v<.74?col:W)
     box(a+s*.632,y+.088,z,.007,.077,.138,W,scene,0,cube,labelMat)
     range=38
    }
   }
   range=300
  }
  for(let j=0;j<8;j++)shadow(a,-11-j*6,3.9,11)
  box(a,.23,-7.91,1.5,.46,.18,Y)
  if(s===1){
   box(a,3.38,-7.906,1.38,1.19,.112,D)
   sign('A'+num(i+1),a,3.38,-7.845,1.22,.866,scene,0,'#25292e','#fff')
   box(a,2.86,-7.84,1.22,.083,.022,Y)
  }
 }
 for(let l=0;l<22;l++){
  if(F.levels.includes(l))continue
  const g=shuttle(x,i,l)
  if(i===9&&l===2){
   const guide=group(0,0,0,g),cargo=group()
   for(let s of sides)box(0,.074,s*.299,1.368,.073,.032,S,guide)
   tote(0,0,0,cargo,Y,0x39566a)
   updates.push(t=>{
     const f=10-Math.abs((t+2)%20-10)
     g.position.z=-16.969+1.927*(ease(f,2.42,4.97)-ease(f,7.408,9.98))
     guide.position.x=.943*(ease(f,0,1.16)-ease(f,1.19,2.41)+ease(f,5,6.207)-ease(f,6.24,7.405))
     cargo.position.set(x+1.293*(1-ease(f,1.19,2.41)+ease(f,5,6.207)),levelHeight(2),f<6.21?g.position.z:-15.042)
     
   })
   continue
  }
  // Local replenishment moves run between two reserved slots on one level.
  if((l+i)%3!==0){
   g.position.z=-11-((i*7+l*13)%41)
   continue
  }
  const rebin=group(),arm=group(0,0,0,g)
  for(let s of sides)box(0,.051,s*.29,1.19,.082,.051,S,arm)
  box(0,.155,0,.674,.31,.483,l%2?Y:S,rebin,0,cube,binMat)
  box(0,.313,0,.601,.014,.424,D,rebin)
  const a=-13-2*(l%4),b=-47-2*(i%3)
  updates.push(t=>{
   const q=24-Math.abs((t+i*8.37+l*3.15)%48-24)
   const u=ease(q,2,3.45),v=ease(q,17.5,19)
   g.position.z=mix(a,b,ease(q,3.5,17.42))
   arm.position.x=1.33*(ease(q,.53,1.94)-u-v+ease(q,19.05,20.55))
   rebin.position.set(x+1.394*(1-u-v),levelHeight(l),g.position.z)
  })
 }
 // Counterweighted lift, guide shoes and the charging interface
 for(let s of sides){
  box(x+s*.643,7.38,-7.08,.124,14.76,.42,S)
  for(let z of [-7.27,-6.88])box(x+s*.65,7.38,z,.237,14.76,.036,S)
  box(x+s*.644,7.34,-6.843,.081,14.64,.025,K)
  box(x+s*.759,7.38,-7.073,.055,14.72,.114,Y)
  tube(x+s*.648,14.64,-7.08,.379,.16,.379,D,scene,PI/2)
  box(x+s*.63,.44,-6.79,.27,.88,.22,Y)
  for(let l=0;l<22;l++)box(x+s*.751,levelHeight(l),-7.41,.123,.071,.164,D)
 }
 box(x,14.73,-7.07,1.67,.486,.75,D)
 sign('SSI FLEXI   /   '+num(i+1),x,14.73,-6.688,1.6,.337)
 const lift=group(x,0,-7.08)
 box(0,-.118,0,1.182,.186,1.205,Y,lift)
 for(let j=-6;j<=6;j++)tube(0,-.038,j*.085,.071,.938,.071,S,lift,PI/2)
 for(let s of sides){
  box(s*.538,.067,0,.139,.472,1.22,D,lift)
  box(s*.537,.251,0,.131,.052,1.23,Y,lift)
 }
 solid(x,-7.042,1.686,1.61)
 handover(x,-3.52,1)
 shadow(x,-4.66,2.16,4.65)
 connectRack(i,x,lift)
}
// FastBot body profiles. Each ring is an eight-sided cross section.
function bodyShape(rings){
 const geo=new T.BufferGeometry(),v=[],idx=[]
 for(let j=0;j<rings.length;j++){
  let [y,w,d,c]=rings[j]
  for(let [a,b] of [[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c],[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c]])v.push(a,y,b)
  for(let k=0;k<8&&j;k++){
   let a=(j-1)*8+k,b=(j-1)*8+(k+1)%8
   idx.push(a,a+8,b,b,a+8,b+8)
  }
 }
 for(let j=1;j<7;j++){let n=rings.length*8-8;idx.push(n,n+j+1,n+j)}
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx)
 const flat=geo.toNonIndexed();flat.computeVertexNormals();return flat
}
// FastBot reference study, 00:59-01:05 and 01:14-01:16. Local +Z is
// the nose, -Z the recessed control panel. Dimensions in metres.
const casing=new T.MeshPhysicalMaterial({metalness:.28,roughness:.38,clearcoat:.26,clearcoatRoughness:.32})
const tyre=new T.MeshStandardMaterial({roughness:.81,metalness:.015})
const enamel=new T.MeshPhysicalMaterial({clearcoat:.5,roughness:.27,metalness:.08})
const dark=0x353638, graphite=0x4d4e51,ink=0x121416,gold=0xffcf00
const shellProfile=[[.049,.291,.384,.059],[.054,.316,.406,.073],[.062,.323,.414,.078],[.14,.324,.421,.083],[.321,.309,.419,.086],[.388,.301,.409,.087],[.407,.295,.403,.086],[.415,.285,.391,.085]]
const chassis=bodyShape(shellProfile)
const sealRing=bodyShape([[.405,.299,.406,.086],[.411,.294,.402,.085],[.42,.28,.385,.08]])
// Rounded high-friction fingers, spaced so the cantilever tines enter from
// either end without intersecting the moving deck.
function fingerShape(w){
 const p=new T.Shape()
 p.moveTo(-.394,-.16);p.lineTo(.394,-.16);p.lineTo(.394,-.094)
 p.lineTo(.355,-.019);p.quadraticCurveTo(.349,-.005,.33,-.005)
 p.lineTo(-.33,-.005);p.quadraticCurveTo(-.349,-.005,-.355,-.019)
 p.lineTo(-.394,-.094);p.closePath()
 const geo=new T.ExtrudeGeometry(p,{depth:w-.007,bevelThickness:.0035,bevelSize:.003,bevelSegments:2,curveSegments:3})
 geo.translate(0,0,-(w-.007)/2);geo.rotateY(Math.PI/2);return geo
}
const outerFinger=fingerShape(.038),innerFinger=fingerShape(.032)
function bandGeometry(side){
 // Folded yellow strip follows the side panel and wraps the chamfer.
 const points=[
  [.378,-.395,.342,-.4],[.378,-.324,.342,-.33],
  [.378,.287,.342,.261],[.321,.305,.321,.269],
  [.212,.338,.212,.301],[.14,.308,.14,.271],[.062,.278,.062,.241]
 ]
 function width(y,z){
   const j=shellProfile.findIndex(row=>row[0]>=y)
   const p=shellProfile[j-1],q=shellProfile[j]
   const dim=k=>mix(p[k],q[k],(y-p[0])/(q[0]-p[0]))
   return dim(1)+.0036-Math.max(0,Math.abs(z)-dim(2)+dim(3))
 }
 const v=[],index=[]
 for(let i=0;i<points.length;i++){
   const [y,z,b,c]=points[i]
   v.push(side*width(y,z),y,z,side*width(b,c),b,c)
   if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(index)
 const geo=g.toNonIndexed();geo.computeVertexNormals();return geo
}
const strips=sides.map(bandGeometry)
const stripeMat=new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.06,roughness:.31,emissive:0x684800})
const bots=[],fleetUpdates=[],operators=[]
let fleetTime=10.86
const transit=new Transit(fleetTime)
function advanceFleet(dt,person=null){
 if(Math.abs(fleetTime-transit.time)>1e-7)transit.reset(fleetTime)
 fleetTime=transit.step(dt,person)
 fleetUpdates.forEach(fn=>fn(fleetTime))
}
function transferAge(o,now){
 const q=now-o.at
 return transit.age(o,q)
}
function robot(n,moving=true){
 const g=group(),deck=group(0,.615,0,g),stop=group(0,0,0,g)
 const motors=[]
 if(moving)bots.push(g)
 shadow(0,0,1.55,1.89,g,0x081321,.77)
 shadow(0,0,.997,1.276,g,0x081321,1)
 box(0,0,0,1,1,1,graphite,g,0,chassis,casing)
 box(0,0,0,1,1,1,ink,g,0,sealRing,tyre)
 box(0,.428,0,.528,.025,.71,ink,g,0,round,tyre)
 box(0,.061,0,.561,.064,.626,ink,g,0,round,tyre)
 // Telescopic lift runs through the spine, below the comb fingers.
 for(let k of [-1,1]){
   box(0,.463,k*.212,.461,.071,.197,dark,g,0,round,casing)
   box(0,-.219,k*.212,.371,.1,.173,S,deck,0,round,steel)
   box(0,-.183,k*.212,.461,.028,.178,ink,deck,0,round,casing)
 }
 box(0,-.155,0,.699,.024,.805,0x525457,deck,0,round,casing)
 for(let k=-2.5;k<=2.5;k++){
   const edge=Math.abs(k)===2.5
   box(.126*k,0,0,1,1,1,edge?0x454749:0x35373a,deck,0,edge?outerFinger:innerFinger,casing)
   box(.126*k,-.003,0,edge?.035:.031,.007,.647,0x141517,deck,0,round,tyre)
 }
 const old=range
 range=42
 for(const s of sides){
   box(0,0,0,1,1,1,gold,g,0,strips[s===-1?0:1],stripeMat)
   range=15
   box(.354*s,-.101,0,.007,.051,.745,0x303235,deck,0,round,tyre)
   for(let j of [-1,0,1])tube(.359*s,-.103,j*.314,.012,.006,.012,ink,deck,PI/2)
   // Recessed hub and rubber running surface behind the body skirt.
   const wheel=group(.255*s,.097,0,g);motors.push(wheel)
   tube(0,0,0,.194,.061,.194,0x222326,wheel,PI/2)
   tube(.031*s,0,0,.157,.004,.157,0x898c91,wheel,PI/2)
   tube(.034*s,0,0,.121,.007,.121,0x45474a,wheel,PI/2)
   for(let j=0;j<6;j++)tube(.039*s,.049*Math.sin(j*PI/3),.049*Math.cos(j*PI/3),.009,.006,.009,S,wheel,PI/2)
   for(let d of sides){
     tube(.213*s,.045,.317*d,.09,.033,.09,0x3e4044,g,PI/2)
     tube(.232*s,.045,.317*d,.054,.009,.054,S,g,PI/2)
     tube(.237*s,.045,.317*d,.025,.009,.025,ink,g,PI/2)
     box(.321*s,.167,d*.042,.003,.207,.003,ink,g,-s*.086,cube,tyre)
     for(let y of [.117,.29])tube(s*(.335-y*.079),y,.278*d,.011,.006,.011,ink,g,PI/2)
   }
   // White wordmark and an inset side marker within the yellow film.
   sign('SSI SCHÄFER',s*.322,.205,.148,.193,.042,g,s*PI/2,'transparent','#f5f6f7')
   box(.311*s,.36,-.221,.004,.009,.145,W,g,0,round,emit)
   box(.314*s,.36,-.221,.006,.014,.156,0xffa000,stop,0,round,emit)
   range=42
 }
 range=15
 // Service fascia, ID tag, key switch, indicator lenses and palm button.
 box(0,.263,-.419,.452,.173,.022,0x43454a,g,0,round,casing)
 box(0,.269,-.434,.331,.084,.014,0x101114,g,0,round,tyre)
 box(0,.269,-.443,.304,.071,.007,0x27292b,g,0,round,casing)
 for(let k=-2;k<=2;k++){
   const col=[0xffc405,0xe8e9e5,0xe8e9e5,0xffe225,0x5ded88][k+2]
   tube(k*.059,.274,-.449,.048,.012,.048,0x111217,g,0,PI/2)
   tube(k*.059,.274,-.457,.038,.009,.038,col,g,0,PI/2)
   if(k!==-2)box(k*.059,.274,-.463,.028,.028,.004,col,g,0,cyl,emit,PI/2)
 }
 tube(-.118,.274,-.474,.023,.028,.023,0x8b2918,g,0,PI/2)
 box(-.118,.274,-.493,.051,.017,.051,0xe5170b,g,0,cyl,enamel,PI/2)
 sign('FB0'+String(10035021+n),0,.21,-.432,.129,.021,g,PI,'#e3e2da','#141414')
 sign('FASTBOT',.107,.106,-.423,.187,.045,g,PI,'transparent','#ececec')
 box(0,.213,.42,.359,.041,.009,0x161a1d,g,0,round,casing)
 box(0,.211,.427,.262,.009,.006,0xffa223,stop,0,round,emit)
 range=old
 const pools=[]
 for(let s of sides){
   const color=s>0?0x00d4a6:0x245aff
   glow(0,.042,s*.364,.171,.012,.027,color,g)
   for(let j=0;j<2;j++){
     const a=plane(shade,0,.015,s*.415,j?.393:.867,j?.354:.67,g,0,-PI/2,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,color,opacity:j?.96:.48})
     a.renderOrder=4;pools.push(a)
   }
 }
 stop.visible=false
 g.userData={deck,stop,motors,pools}
 return g
}
function positionRobot(g,id,t,x){
 const a=transit.vehicles[id],live=Math.abs(t-transit.time)<1e-6
 const f=F.mod((live?a.clock:t)+a.offset,36)
 F.traffic(f,g,x)
 const {deck,stop,motors,pools}=g.userData
 deck.position.y=F.deckHeight(f)
 stop.visible=live&&(a.blocked||a.waiting)
 for(let j=0;j<4;j++)pools[j].material.color.setHex(stop.visible?0xff8500:j<2?0x2550ff:0x03c488)
 const heading=g.rotation.y+2*PI*Math.floor(((live?a.clock:t)+a.offset-4.78)/36)
 motors.forEach((m,j)=>m.rotation.x=a.angle+(j?-1:1)*heading*.255/.097)
}
const bladeSide=(()=>{
 const shape=new T.Shape()
 shape.moveTo(-.756,.629);shape.lineTo(-.732,.647);shape.lineTo(.379,.647)
 shape.lineTo(.82,.7055);shape.lineTo(.82,.604);shape.lineTo(-.337,.592)
 shape.lineTo(-.733,.6);shape.lineTo(-.756,.613);shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:.073,bevelThickness:.002,bevelSize:.002,bevelSegments:2})
 geo.translate(0,0,-.0365);geo.rotateY(-PI/2)
 return geo
})()
// A cantilevered comb, then an unobstructed drive-under section. The
// fingers take the weight while the six ribs disappear into the gaps.
function handover(x,z,d){
 const old=range
 const pickup=d>0
 range=57
 function band(a,b,y0,y1){
   const length=Math.hypot(b-a,y1-y0),pitch=d*Math.atan2(y1-y0,b-a)
   const mid=z-d*(a+b)*.5,y=(y0+y1)*.5
   box(x,y-.022,mid,.695,.044,length,0x282a2a,scene,0,cube,tyre,pitch)
   for(const s of sides){
     box(x+s*.361,y-.023,mid,.033,.059,length,S,scene,0,cube,steel,pitch)
     box(x+s*.381,y-.014,mid,.009,.021,length,0x40464a,scene,0,cube,paint,pitch)
   }
   tube(x,y0-.032,z-d*a,.062,.716,.062,ink,scene,PI/2)
   for(const s of sides)tube(x+s*.384,y0-.032,z-d*a,.027,.012,.027,S,scene,PI/2)
 }
 // Five satin metal tines with rounded noses and recessed belts.
 for(let k=-2;k<=2;k++){
   const u=x+.126*k
   if(pickup)box(u,.622,z+d*.187,.079,.046,1.103,S,scene,0,round,steel)
   else box(u,0,z,1,1,1,S,scene,0,bladeSide,steel)
   tube(u,.623,z+d*.733,.044,.078,.044,S,scene,PI/2)
   box(u,.647,z+d*.185,.072,.006,1.097,0xa3a5a6,scene,0,round,steel)
   for(const s of sides)box(u+.038*s,.632,z+d*.171,.004,.015,1.095,0x656a6e)
   if(!pickup){
     const angle=-Math.atan2(.0585,.44)
     box(u,.676,z+.59,.072,.006,.457,0xa3a5a6,scene,0,cube,steel,angle)
   }else{
     box(u,.624,z-.59,.078,.046,.46,S,scene,0,round,steel)
     box(u,.648,z-.59,.072,.004,.46,0xa3a5a6,scene,0,cube,steel)
   }
 }
 if(pickup)band(.82,2.96,.65,.65)
 else{
   band(.82,4.59,.7085,1.21)
   band(4.59,5.154,1.21,1.21)
 }
 // One upright on the camera side. The returning vehicle uses the
 // adjacent open lane, leaving clearance for the far side of the turn.
 const postZ=z-d*.799
 box(x-.515,.58,postZ,.122,1.16,.127,S)
 box(x-.515,.029,postZ,.208,.058,.214,S)
 box(x-.515,1.166,postZ,.128,.023,.133,K)
 box(x-.432,.823,postZ,.046,.119,.084,K)
 glow(x-.404,.832,postZ,.012,.015,.03,0x00fb98)
 box(x-.431,.616+(pickup?0:.06),postZ,.168,.078,.139,S)
 for(const s of sides){
   for(const v of sides)tube(x-.515+s*.079,.062,postZ+v*.081,.024,.012,.024,D)
   // The two parallel registration strips flare at the mouth.
   line(x+s*.051,z+d*.575,.015,2.594,0x737d81)
   box(x+s*.051,.008,z+d*.575,.007,.002,2.59,0xc0c6c5,scene,0,cube,marking)
   box(x+s*.094,.009,z+d*1.962,.014,.006,.21,0x8c9398,scene,0,cube,steel,0,d*s*.432)
   const a=x+s*.546,b=z-d*(pickup?2.894:4.499),h=pickup?.615:1.129
   box(a,h/2,b,.116,h,.136,S)
   box(a,.03,b,.209,.06,.214,S)
   box(x+s*.449,pickup?.603:1.123,b,.201,.107,.178,S)
 }
 solid(x-.515,postZ,.187,.205)
 solid(x,z-d*(pickup?1.183:2.041),.792,pickup?3.81:5.745)
 range=old
}
function connectRack(i,x,lift){
 const rear=group(x,0,-57.09)
 for(let s of sides){
  box(x+s*.56,3.97,-57.09,.099,7.94,.29,S)
  box(x+s*.572,3.97,-57.286,.091,7.94,.083,Y)
  box(s*.48,.03,0,.061,.264,1.05,D,rear)
 }
 box(0,-.073,0,1,.145,1.09,Y,rear)
 solid(x,-57.09,1.24,1.11)
 sign('IN   '+num(i+1),x,7.664,-57.314,1.16,.394,scene,PI)
 const cars=F.levels.map(l=>{
  const g=shuttle(x,i,l),fork=group(0,0,0,g)
  for(let s of sides)box(0,.045,s*.284,1.185,.068,.042,S,fork)
  for(const [mid,len] of [[-56.17,.75],[-7.91,.374]]){
   box(x,levelHeight(l)-.082,mid,.98,.098,len,D)
   for(let j=.045;j<len;j+=.09)tube(x,levelHeight(l)-.034,mid-len/2+j,.068,.842,.068,S,scene,PI/2)
  }
  return {g,fork}
 })
 const vehicles=Array.from({length:3},(_,j)=>robot(i*3+j))
 fleetUpdates.push(t=>{
  const elapsed=t+F.phase(i),n=Math.floor(elapsed/12),q=F.mod(elapsed,12)
  const top=k=>levelHeight(F.levels[F.mod(k,4)])
  lift.position.y=mix(top(n),.65,ease(q,0,3.14))+(top(n+1)-.65)*ease(q,5.39,10.6)
  rear.position.y=F.H+(top(n+3)-F.H)*(ease(q,1.25,5.75)-ease(q,8.15,11.83))
  cars.forEach(({g,fork},k)=>{
    const at=F.mod(elapsed-12*k,48)-48
    g.position.z=F.activeRail(i,elapsed,k)
    fork.position.x=F.forkX(at)
    fork.position.y=-.085*(1-ease(at,-27.99,-27.58)+ease(at,-1.91,-1.4))
  })
  vehicles.forEach((g,j)=>positionRobot(g,i*3+j,t,x))
 })
}
aisles.forEach(rack)
for(let x of [-47.6,-14,42]){
 box(x,15.43,-6.769,5.824,1.261,.202,D)
 logoPlate(x,15.43,-6.663,5.81)
}
for(let z of [-2.97,10.97])line(-.1,z,111,.057,W)
for(let x=-54;x<55;x+=2.8)for(let z of [0,4,8])line(x,z,.06,.06,D)
for(let s of sides){
 line(s*59.3,0,2.26,122,0x477774)
 for(let k of sides)line(s*59.3+k*1.13,0,.091,122,W)
 for(let j=-55;j<60;j+=9)sign('↑',s*59.3,.012,j,.85,.89,scene,0,'transparent','#ffffff',-PI/2)
}
for(let i=0;i<11;i++){
 const x=-54.6+i*1.049
 box(x,.014,13.4,.793,.027,1.371,D)
 box(x,1,13.94,.514,1.903,.481,K)
 box(x,1.839,13.94,.545,.223,.502,Y)
 box(x,1.39,13.68,.328,.496,.047,D)
 glow(x,1.386,13.65,.119,.038,.021,0x00f585)
 solid(x,13.41,.912,1.6)
 if(i%3!==1)robot(i+70,false).position.set(x,0,13.16)
}
for(let i=0;i<11;i++){
 const x=-54.6+i*1.049
 for(let s of sides){
  box(x+s*.363,.096,13.452,.071,.155,1.244,K)
  box(x+s*.319,1.04,13.92,.129,1.987,.48,D)
  box(x+s*.317,1.862,13.624,.131,.296,.156,Y)
  box(x+s*.317,1.983,13.816,.134,.081,.517,Y)
  box(x+s*.317,1.61,13.634,.139,.074,.136,S)
  box(x+s*.263,.543,13.653,.058,.417,.125,0xc89c46)
 }
 box(x,1.375,13.635,.186,.315,.034,K)
 for(let j=0;j<5;j++)glow(x,1.261+.053*j,13.611,.12,.031,.009,j<=i%5?0x10ff4f:0x112217)
 sign('C  '+num(i+1),x,1.811,13.671,.252,.089,scene,PI)
}
fence(-49.15,14.32,11.79)
sign('FASTBOTS   /   CHARGING',-49.15,2.11,14.25,3.11,.4,scene,PI)

// Screens redraw on a process change, independently of the viewer's selection.
function stationDisplay(i){
 const screen=texture(512,288,()=>{})
 let previous=''
 fleetUpdates.push(t=>{
  const n=F.totesAt(t,i,21),q=t-F.arrival(i,n)
  const stage=q<24.8?0:q<F.releaseTime?1:2,key=n+'/'+stage
  if(key===previous)return
  previous=key
  const u=screen.image.getContext('2d'),o=F.order(i,n),filled=F.filled(o,q)
  u.fillStyle='#f3f5f8';u.fillRect(0,0,512,288)
  u.fillStyle='#152e43';u.fillRect(0,0,512,49)
  u.fillStyle='white';u.font='bold 20px Arial';u.fillText('WAMAS    /    APS '+num(i+1),16,32)
  u.fillStyle='#65ffda';u.fillText(o.id,332,32)
  u.fillStyle='#122a40';u.font='bold 30px Arial'
  u.fillText(['Zuführung','1 ×  Artikel '+o.article,o.terminal?'Auftrag komplett':'Nächster Behälter'][stage],16,95)
  const step=480/o.count
  for(let j=0;j<o.count;j++){
    const a=F.order(i,o.first+j)
    u.fillStyle=j<filled?'#129067':j===o.part?'#ffe31b':'#cfdae1'
    u.fillRect(16+step*j,122,step-5,65)
    u.fillStyle=j<filled?'white':'#132b41';u.font='bold 24px Arial';u.fillText(String(a.article),30+step*j,163)
  }
  u.font='bold 21px Arial';u.fillStyle='#223c56'
  u.fillText('Ziel 003      '+filled+' / '+o.count+' im Karton',16,230)
  u.fillStyle='#d5e1e7';u.fillRect(16,252,475,12);u.fillStyle='#179669';u.fillRect(16,252,475*filled/o.count,12)
  screen.needsUpdate=true
 })
 return screen
}
const timber=new T.MeshStandardMaterial({roughness:.54,map:texture(512,128,(u,w,h)=>{
 u.fillStyle='#fbe7c2';u.fillRect(0,0,w,h)
 for(let i=0;i<400;i++){u.fillStyle=rand()<.4?'#9851280c':'#ffffff14';u.fillRect(w*rand()-115,rand()*h,rand()*345,1)}
})})
function station(x,i){
 conveyor(x,18.62,2.12,1.21)
 handover(x,11.42,-1)
 const turntable=group(x,1.21,17.062)
 tube(0,-.021,0,.737,.036,.737,0x41464a,turntable)
 for(let a=-2;a<=2;a++)box(.119*a,-.005,0,.079,.009,.511,S,turntable)
 fleetUpdates.push(t=>{
   const n=F.totesAt(t,i,14),o={i,at:F.arrival(i,n),bot:i*3+F.mod(-n,3)}
   const q=transferAge(o,t),p=F.stationPose(x,Math.max(q,F.transferOut))
   turntable.rotation.y=p[4]+Math.PI/2*ease(q,22.91,24.42)
   turntable.position.y=1.21+.036*Math.sin(PI*ease(p[2],16.53,17.64))
 })
 for(let s of sides){
  box(x+s*.48,.958,16.159,.081,1.916,.084,S)
  box(x+s*.48,1.6,16.159,.086,.266,.168,K)
  const go=group(x+s*.48,1.624,16.066),hold=group(x+s*.48,1.624,16.066)
  glow(0,0,0,.051,.092,.022,0x39ff8c,go)
  glow(0,0,0,.051,.092,.022,0xff961a,hold)
  fleetUpdates.push(t=>{const f=F.lineTime(t,i);go.visible=f>2.69&&f<7.9;hold.visible=!go.visible})
 }
 box(x,1.924,16.159,1.039,.096,.084,S)
 tube(x,.588,17.062,.451,1.171,.451,S)
 solid(x,16.8,1.034,1.58)
 box(x,1.059,19.81,4.65,.28,.704,S)
 for(let a of [-1.47,-.659,.674,1.471])box(x+a,.611,19.81,.074,1.19,.084,D)
 box(x-1.35,1.63,19.75,.801,.088,.922,S)
 box(x-1.25,1.333,20.17,1.331,.418,.061,D)
 solid(x,20.293,4.68,1.746);shadow(x,20.49,6.8,3.97)
 for(let s of sides){
  let a=x+s*1.958
  if(s===-1)continue
  box(a,1.066,20.527,.758,2.041,1.218,D,scene,0,round)
  box(a,1.012,21.113,.737,1.941,.081,D)
  box(a,.446,21.159,.732,.109,.018,Y)
  box(a,.127,21.163,.732,.182,.021,K)
  for(let b of [-.297,.297])for(let y of [.32,1.895])tube(a+b,y,21.164,.017,.012,.017,S,scene,0,PI/2)
  box(x+s*1.572,1.715,20.192,.067,1.938,.067,S)
  for(let k of sides)box(x+s*1.593,1.81,20.188+k*.029,.009,1.638,.013,B)
 }
 box(x,2.677,20.195,3.206,.103,.12,S)
 glow(x,2.61,20.19,3.04,.042,.094,0xffffff)
 box(x,.373,20.213,3.2,.746,.613,D)
 box(x+.629,.286,20.816,1.371,.088,.531,D)
 box(x-.98,.286,20.816,.61,.088,.531,D)
 const feed=group(x+F.sourceX,0,F.cartonZ)
 box(0,-.046,0,.555,.09,.382,S,feed)
 box(0,-.33,0,.138,.57,.138,D,feed)
 fleetUpdates.push(t=>{
  const n=F.totesAt(t,i,22),q=t-F.arrival(i,n),item=F.lineItem(i,n)
  feed.position.y=F.cartonFeed(q+item.part*12)-1.094*ease(q-item.lag,30.83,33.97)
 })
 box(x-.728,.731,20.861,1.628,.134,.413,D)
 box(x+1.12,.731,20.861,.875,.134,.413,D)
 for(let j=0;j<25;j++)tube(x-1.51+j*.065,.788,F.cartonZ,.051,.359,.051,S,scene,0,PI/2)
 box(x,.308,21.102,3.2,.589,.09,D)
 box(x,.796,21.108,3.206,.406,.129,W,scene,0,cube,timber)
 box(x,.446,21.159,3.21,.109,.023,Y)
 sign('ergonomics@work!',x-1.066,.896,21.176,.75,.091,scene,0,'transparent','#222933')
 logoPlate(x+1.958,1.461,21.16,.569)
 sign('⚠',x-1.958,1.065,21.283,.138,.132)
 tube(x-1.958,1.237,21.286,.09,.062,.09,K,scene,0,PI/2)
 tube(x-1.958,1.237,21.325,.068,.04,.068,red,scene,0,PI/2)
 box(x,1.144,20.65,3.192,.09,.104,D)
 for(let k=0;k<4;k++){
  let a=x+(k-1.5)*.761
  let tilted=group(a,F.pickY,F.pickZ);tilted.rotation.x=F.pickAngle
  range=34
  for(let j=-4;j<=4;j++)tube(.077*j,-.035,0,.061,.527,.061,S,tilted,0,PI/2)
  for(let s of sides)box(s*.352,-.056,0,.026,.103,.514,D,tilted)
  range=300
  if(k===2)fleetUpdates.push(t=>{
    const q=22+F.mod(t+F.phase(i)-22,12)
    place(tilted,F.stationPose(x,Math.max(23.14,q)))
  })
  if(k!==2)tote(0,0,0,tilted,0xc6c8c8,[0x394351,0x459451,0xe7e6de,0x26344a][k])
  if(k===3)openBin(a,.797,20.86,.56,.257,.352,0xc49d72,scene)
  let grid=group(a,.837,20.86)
  for(let j=-2;j<=2;j++){
   glow(j*.096,0,0,.004,.003,.323,0xff1515,grid)
   glow(0,0,j*.073,.503,.003,.004,0xff1515,grid)
  }
  const light=F.pickPose(x,26)
  const spot=plane(shade,a,light[1]+.067,light[2]+.047,.205,.21,scene,0,-PI/2+F.pickAngle,{color:0xff291c,transparent:true,opacity:.89,blending:T.AdditiveBlending,depthWrite:false})

  sign('00'+(k+1),a+.114,1.17,20.709,.153,.069,scene,0,'#121922','#ff3931')
  sign('< 1 >',a-.09,1.17,20.709,.165,.069,scene,0,'#121922','#ff2921')
  box(a+.252,1.17,20.714,.05,.05,.02,W)
  fleetUpdates.push(t=>{const q=F.lineTime(t,i);grid.visible=k===2&&q>1.22&&q<F.releaseTime-24;spot.material.opacity=k===2&&q>.87&&q<2?.9:0})
 }
 box(x+.89,2.04,20.334,.714,.44,.068,K)
 plane(stationDisplay(i),x+.89,2.04,20.372,.67,.387)
 box(x+.89,2.401,20.31,.049,.425,.051,S)
 box(x,.073,21.811,4.66,.146,1.287,W)
 box(x,.147,21.811,4.604,.019,1.241,K)
 for(let j=-2;j<=2;j++)box(x+j*1.134,.682,22.431,.052,1.069,.052,W)
 for(let y of [.684,1.189])box(x,y,22.431,4.6,.054,.058,W)
 solid(x,22.431,4.61,.07)
 box(x,3.593,20.196,4.349,.483,.067,D)
 sign('ADVANCED PICK STATION   /   '+num(i+1),x,3.593,20.234,4.348,.481,scene,0,'#262b30','white')
 sign('APS   '+num(i+1),x,3.593,20.157,1.498,.474,scene,PI)
 for(let dx of [-1.42,1.42])box(x+dx,10.27,20.196,.021,13.006,.021,K)
}
stations.forEach(station)

// Elevated observation deck and steel access stair
box(0,5.474,9.6,108,.252,2.28,S)
box(0,5.594,9.6,107.96,.023,2.24,D)
for(let x=-53.5;x<54;x+=1)box(x,5.607,9.6,.01,.005,2.2,S)
for(let x=-50;x<54;x+=4){
 box(x,5.248,9.6,.157,.157,2.14,S)
 glow(x,5.156,9.6,.099,.028,1.543,0xfffbef)
}
for(let s of sides)box(0,5.103,9.6+s*.82,108,.061,.091,S)
for(let z of [8.49,10.71]){
 rail(0,z,108,5.6)
 box(0,5.282,z,108,.32,.102,D)
 for(let j=0;j<34;j++){
  let x=64.05-j*.3,y=(j+1)*5.6/34
  if(z<9)box(x,y-.088,9.6,.3,.176,2.27,S)
  if(j%2===0)box(x,y+.43,z,.061,1.195,.054,D)
  if(j%4===0)box(x,y+.004,9.6,.052,.006,2.215,Y)
 }
 box(59.1,2.567,z,11.66,.345,.144,D,scene,-.502)
 for(let h of [.57,1.13])box(59.1,2.83+h,z,11.665,.052,.072,Y,scene,-.502)
}
for(let x of [-53.88,-37.8,-21,-4.2,12.6,29.4,46.2,53.88]){
 solid(x,9.61,.28,.36)
 box(x,2.69,9.61,.21,5.38,.28,S)
 box(x,.51,9.61,.28,1.02,.36,Y)
 shadow(x,9.61,1.6,2.26)
}
for(let h of [.58,1.09])box(-53.98,5.6+h,9.6,.061,.06,2.18,Y)


// Receiving and dispatch
function pallet(x,z,n=3,y=0,p=scene){
 for(let j of [-1,0,1]){
  box(x+j*.474,y+.018,z,.147,.035,.939,0x916947,p,0,cube,palletWood)
  for(let b of [-1,0,1])box(x+j*.474,y+.076,z+b*.399,.148,.099,.142,0xb48962,p,0,cube,palletWood)
 }
 for(let j=-2;j<=2;j++)box(x,y+.146,z+j*.193,1.2,.043,.169,0xe6c18e,p,0,cube,palletWood)
 if(n>0){
  for(let k=0;k<n;k++)for(let dx of [-.293,.293])for(let dz of [-.23,.23])
   carton(x+dx,y+.169+k*.34,z+dz,.576,.336,.452,p)
  if(n>2&&rand()>.44)for(let a of [-.33,.33])box(x+a,y+.17+n*.17,z,.018,n*.34+.003,.929,0x345345,p)
 }
 if(p===scene&&y===0){solid(x,z,1.21,.99);shadow(x,z,2.44,2.3)}
}
function truck(x,z,yaw,live=false){
 const p=group(x,0,z)
 p.rotation.y=yaw
 const model=counterbalance(p,daylight)
 shadow(0,0,2.62,4.29,p)
 logoPlate(0,.748,-1.353,.583,p,PI)
 for(const s of sides){
   sign('E  25',s*.622,.761,-.26,.255,.099,p,PI/2*s,'#222a32','#eeeeed')
   logoPlate(.593*s,.887,-.752,.522,p,PI/2*s)
   for(let j=0;j<2;j++)shadow(.516*s,j?.753:-.896,.62,.85,p,0x081321,.95)
 }
 if(live)return model
 solid(x,z,1.69,2.65)
 solid(x+Math.sin(yaw)*1.83,z+Math.cos(yaw)*1.83,1.09,1.11)
}
for(let s of sides){
 for(let j=0;j<12;j++){
  const z=-55+j*10,x=79.55*s
  if(isGate(s,z)){openDock(z,s)}else{
  box(x,2.356,z,.447,4.715,4.821,D)
  for(let k=0;k<13;k++){
   box(x-.245*s,.18+k*.341,z,.085,.326,4.223,0xa5abad)
   if(k===5)for(let m=-1;m<=1;m++){
    box(x-.304*s,1.89,z+1.263*m,.075,.318,1.112,D)
    box(x-.348*s,1.89,z+1.263*m,.032,.267,1.035,0x87b1c7)
   }
  }
  box(s*78.365,.012,z,1.71,.022,3.168,B)}
  box(x-s*.522,5.352,z,.124,.991,2.692,D)
  sign((s<0?'WE   ':'WA   ')+num(j+1),x-s*.589,5.352,z,2.544,.835,scene,-s*PI/2,'#252b33','white')
  for(let d of sides){
   post(s*78.46,z+d*2.365)
   line(s*74.13,z+d*2.21,8.98,.083)
  }
  box(s*79.07,1.33,z+2.71,.35,.521,.275,K)
  for(let k=0;k<3;k++)box(s*78.891,1.199+k*.143,z+2.71,.035,.068,.068,k===2?red:Y)
  for(let a=0;a<4;a++)for(let b=0;b<4;b++){
   if(rand()<.221||isGate(s,z)||s<0&&z===-5)continue
   pallet(s*(64.04+a*1.416),z+b*1.17,1+Math.floor(rand()*5))
  }
  for(let dz of [-.777,4.277])line(s*66.184,z+dz,5.676,.067,W)
  if(!isGate(s,z)&&j%3===0&&!(s<0&&z===-5))truck(s*73.674,z+1.489,j%2?PI:-.225)
  if(!isGate(s,z)&&j%4===1)for(let n=0;n<4;n++)pallet(s*74,z-1.01+n*1.1,4)
  if(j%4===2){
   sign(s<0?'WARENEINGANG':'VERSAND',s*79.41,8.062,z,10.221,1.411,scene,-s*PI/2)
   logoPlate(s*79.43,8.062,z+9.62,5.514,scene,-s*PI/2)
  }
 }
 for(let z=-59;z<=58;z+=3.1)line(s*71.572,z,.106,1.4,W)
 for(let z of [-32,-1,19,47]){
  for(let k=-3;k<=3;k++)line(s*59.3,z+k*.386,2.109,.184,W)
 }
}
// Elevated parcel spine, measurement portals and packing lines
const overhead=F.H
function portal(x,z,y){
 for(let s of sides){
  box(x,y+.416,z+s*.581,.64,1.105,.174,W)
  box(x,y+.378,z+s*.482,.28,.433,.044,K)
 }
 box(x,y+.993,z,.636,.223,1.326,W)
 box(x,y+.87,z,.283,.059,.697,K)
 glow(x,y+.83,z,.023,.017,.701,0xff3021)
 logoPlate(x,y+.993,z+.669,.538)
 lamp(x,y+1.289,z)
}
for(let s of sides){
 box(-13.5,overhead-.138,27+s*.478,67,.245,.1,S)
 if(s<0)box(-12.5,overhead+.093,27+s*.478,64,.046,.052,D)
 for(let x=-44;x<=19;x+=5.5){
  box(x,overhead/2,27+s*.478,.142,overhead,.131,S)
  box(x,.443,27+s*.478,.236,.886,.246,Y)
  box(x,overhead-.588,27+s*.478,.091,1.287,.086,S,scene,PI/4)
  solid(x,27+s*.478,.264,.273)
  shadow(x,27+s*.478,1.251,1.23)
 }
}
box(-13.5,overhead-.082,27,67,.131,.886,K)
range=33
for(let x=-46.5;x<19.5;x+=.092)tube(x,overhead-.042,27,.082,.859,.082,S,scene,0,PI/2)
range=300
for(let x of [-41,-21,0,8,15])portal(x,27,overhead)
const packMonitors=[],cellMonitors=[]
function lineMonitor(name){
 const tex=texture(512,288,()=>{})
 let previous
 return {tex,draw(title,rows,warning=false){
   const key=[title,...rows,warning].join('|')
   if(previous===key)return
   previous=key
   const u=tex.image.getContext('2d')
   u.fillStyle='#132c3c';u.fillRect(0,0,512,288)
   u.fillStyle='#ffe526';u.font='bold 23px Arial';u.fillText('WAMAS     /     '+name,18,37)
   u.fillStyle=warning?'#ffb63b':'#60f0c4';u.font='bold 31px Arial';u.fillText(title,18,93)
   tex.needsUpdate=true
   rows.forEach((line,index)=>{
    u.fillStyle='#214256';u.fillRect(16,115+index*55,480,48)
    u.fillStyle='white';u.font='bold 21px Arial';u.fillText(line,30,146+index*55)
   })
 }}
}
// Preformed telescoping covers. The cross slide, Z slide and jaws have
// separate drives. Their reference surface is the underside of the cups.
function lidder(x,i,display){
 const steelBlue=0x285f94,ally=0xa6adb2
 const glass=new T.MeshStandardMaterial({color:0xbedbec,transparent:true,opacity:.084,depthWrite:false,roughness:.21,metalness:.16})
 const left=x-1.387,right=x+.54,mid=(left+right)/2,span=right-left
 for(const side of sides){
  const col=side===1?right:left
  for(const d of sides){
    const z=36+1.008*d
    tube(col,.056,z,.128,.078,.128,K)
    tube(col,.142,z,.047,.162,.047,S)
    box(col,1.251,z,.088,2.166,.096,S)
    for(const u of sides){
     box(col+.044*side,1.251,z+u*.022,.002,2.16,.009,D)
     box(col+u*.022,1.251,z+d*.0487,.009,2.16,.002,D)
    }
    for(const y of [.214,.819,2.173])box(col,y,z,.104,.123,.104,D)
    box(col,.511,36+d*.48,.075,.555,.948,W)
    box(col+side*.046,.572,36+d*.087,.027,.187,.031,K)
    for(const y of [.331,.706])box(col+side*.05,y,36+d*.91,.03,.068,.042,S)
    for(let j=0;j<6;j++)box(col+side*.038,.289+j*.021,36+d*.43,.003,.009,.374,D)
  }
  for(const y of [.197,.809,2.163])box(col,y,36,.078,.081,2.022,D)
  box(col,1.489,36,.009,1.284,1.927,W,scene,0,cube,glass)
  box(col,2.28,36,.094,.192,2.105,W)
  box(col+side*.048,2.204,36,.006,.031,2.093,Y)
  const z=36+side*1.008
  box(mid,2.274,z,span,.201,.088,W)
  box(mid,2.16,z,span,.044,.09,K)
  box(mid,2.199,z+.045*side,span,.026,.004,Y)
  box(x-.907,.501,z,.866,.656,.083,W)
  box(x-.907,1.484,z,.866,1.314,.009,W,scene,0,cube,glass)
  box(x-.458,1.167,z,.041,1.979,.055,S)
  box(x+.02,1.735,z,.912,.793,.009,W,scene,0,cube,glass)
  box(x+.023,1.304,z,.924,.085,.081,D)
  for(let j=-6;j<=6;j++)box(x+.023+j*.067,1.304,z+side*.043,.032,.078,.004,Y,scene,-.29)
  // Twin linear bearings and belt, driven from the magazine side.
  const railZ=36+side*.265
  box(mid,1.955,railZ,span,.107,.065,S)
  box(mid,1.973,railZ+side*.034,span,.013,.006,D)
  box(mid,1.91,railZ+side*.037,span,.019,.008,K)
  box(left+.145,2.05,railZ,.238,.095,.156,K)
  for(const u of sides){
    box(mid+span*u*.475,1.955,railZ,.077,.133,.074,D)
    box(mid+span*u*.475,1.955,36,.105,.121,1.987,S)
  }
  glow(mid,2.117,36+.761*side,1.64,.018,.045,0xfff8e7)
 }
 logoPlate(x-.87,2.293,37.054,.649)
 sign('PACK  /  '+num(i+1),x+.147,2.293,37.054,.546,.127,scene,0,'#29323d','#fff')
 sign('DECKELMAGAZIN',x-.911,.624,37.06,.55,.08,scene,0,'#29323d','#fff')
 sign('SSI SCHÄFER',right+.049,2.288,36.534,.527,.112,scene,PI/2)
 sign('PACK  /  '+num(i+1),right+.049,2.288,35.36,.463,.11,scene,PI/2,'#29323d','#fff')
 box(right+.095,1.477,36.985,.104,.161,.124,D)
 box(right+.171,1.498,36.932,.075,.302,.462,K,scene,0,round)
 plane(display.tex,right+.211,1.52,36.932,.415,.233,scene,PI/2)
 box(right+.206,1.26,36.997,.078,.129,.142,Y)
 tube(right+.274,1.26,36.997,.074,.079,.074,red,scene,PI/2)
 lamp(right,2.543,37.008)
 shadow(mid,36,span+1,3.5);solid(mid,36,span+.098,2.142)
 const magazine=x+F.magazineX
 box(magazine,.451,36,.785,.796,1.051,D)
 for(const s of sides)for(const u of sides){
   box(magazine+s*.304,.991,36+u*.17,.037,.951,.08,S)
   box(magazine+s*.264,.991,36+u*.219,.1,.951,.033,S)
   box(magazine+s*.303,1.454,36+u*.17,.043,.03,.088,K)
 }
 const bridge=group(x,1.952,36),head=group(x,1.6,36)
 box(0,0,0,.334,.096,.436,D,bridge)
 tube(0,.163,0,.118,.306,.118,S,bridge)
 box(0,.257,0,.135,.128,.136,K,bridge,0,round)
 box(.138,.076,0,.079,.106,.219,steelBlue,bridge)
 box(0,.134,0,.285,.035,.212,D,head)
 tube(0,.485,0,.062,.698,.062,S,head)
 box(0,.064,0,.322,.042,.11,S,head)
 box(0,.104,0,.207,.04,.108,Y,head)
 for(const s of sides){
   box(0,0,s*.254,.302,.158,.124,S,bridge)
   box(0,0,s*.321,.222,.087,.023,D,bridge)
   box(0,.006,s*.335,.173,.032,.006,Y,bridge)
   tube(s*.108,.495,0,.025,.726,.025,S,head)
   tube(s*.108,0,0,.048,.178,.048,K,bridge)
   box(s*.164,.074,0,.061,.051,.292,ally,head)
   box(.153,.482,s*.08,.013,.785,.013,steelBlue,head)
   for(const u of sides){
     const a=s*.164,b=u*.111
     tube(a,.058,b,.032,.071,.032,S,head)
     tube(a,.099,b,.025,.024,.025,steelBlue,head)
     for(let j=0;j<3;j++)tube(a,.004+j*.009,b,.059-.006*j,.008,.059-.006*j,K,head)
     tube(a,.114,b,.021,.009,.021,K,head)
     tube(a,.142,b,.032,.014,.032,S,head)
     box(a,.128,b,.022,.035,.022,S,head)
   }
 }
 const jaws=sides.map(s=>{
   const jaw=group(x,.971,36)
   box(0,0,0,.026,.092,.297,Y,jaw)
   box(-s*.015,0,0,.004,.076,.281,K,jaw)
   for(const d of sides){
     tube(.093*s,0,d*.102,.019,.17,.019,S,jaw,PI/2)
     box(x+s*.465,.971,36+d*.102,.104,.068,.065,D)
   }
   return jaw
 })
 // Print-and-apply roller. Lower tangent is the lid top at belt height.
 const roll=group(x+.12,1.191,38.3)
 tube(0,0,0,.118,.185,.118,K,roll,PI/2)
 tube(0,0,0,.039,.443,.039,S,roll,PI/2)
 box(0,.056,0,.171,.009,.018,D,roll)
 for(const s of sides){
   box(x+.12+s*.145,1.359,38.3,.028,.345,.068,S)
   tube(x+.12+s*.112,1.55,38.1,.26,.009,.26,D,scene,PI/2)
   tube(x+.12+s*.13,1.55,38.1,.056,.059,.056,S,scene,PI/2)
   box(x+.12+s*.148,1.563,38.276,.027,.103,.501,D)
 }
 tube(x+.12,1.55,38.1,.225,.197,.225,W,scene,PI/2)
 box(x+.12,1.373,38.214,.167,.34,.005,W,scene,0,cube,paint,.15)
 box(x+.12,1.389,38.305,.262,.138,.152,D)
 box(x+.12,1.389,38.385,.208,.042,.01,Y)
 box(x-.382,1.145,38.316,.079,.903,.094,S)
 box(x-.038,1.595,38.316,.765,.076,.086,S)
 return {head,bridge,jaws,roll,update(a,clamp,distance){
   bridge.position.x=head.position.x=x+a.x
   head.position.y=a.y+F.capTop
   jaws.forEach((jaw,j)=>jaw.position.x=x+sides[j]*(.284+.088*(1-clamp)))
   roll.rotation.x=-distance/.059
 }}
}
function packLine(x,i){
 const display=lineMonitor('PACK '+num(i+1))
 const sensors=[31,32.6,34.2,36].map(z=>{
   const light=group(x,0,z)
   for(const s of sides){
     box(x+s*.416,.926,z,.069,.204,.114,D)
     box(x+s*.416,1.035,z,.059,.014,.092,0x186040)
     glow(s*.416,1.047,0,.059,.012,.092,0x41ffc3,light)
   }
   return light
 })
 const hold=group(x+.54,2.828,37.008)
 glow(0,0,0,.116,.08,.116,0xff9c1a,hold)
 packMonitors.push({display,sensors,hold,machine:lidder(x,i,display)})
 conveyor(x,34.58,11.27,.863)
 conveyor(x,43.13,5.852,.863)
 box(x+.71,2.272,28.53,.311,4.539,1.985,W)
 box(x,2.067,29.536,1.313,1.093,.046,D)
 solid(x,28.53,1.764,1.986)
 sign('PACK   '+num(i+1),x,2.609,29.533,1.255,.378,scene,0,'#29323d','#fff')

 for(let s of sides){
  box(x+s*.39,1.413,44.97,.104,1.302,.142,D)
  box(x+s*.39,1.813,44.97,.164,.329,.246,K)
 }
 box(x,2.112,44.97,.925,.121,.244,Y)
 glow(x,2.046,44.97,.788,.03,.113,0xfff4d6)
 for(let j=-1;j<=1;j++)pallet(x+1.817,42.44+j*1.465,j+2)
 for(let k of [-1,1]){
  const a=x+k*1.474
  box(a,.894,32.194,1.655,.071,2.372,W,scene,0,cube,timber)
  for(let b of sides)for(let c of sides)box(a+.66*b,.442,32.194+c,.067,.884,.067,D)
  box(a,1.344,31.431,.091,.884,.078,S)
  box(a,1.558,31.496,.763,.452,.083,K)
  plane(display.tex,a,1.558,31.55,.714,.399)
  box(a,.958,31.988,.519,.055,.215,D)
  carton(a,.937,32.805,.56,.39,.521)
  solid(a,32.194,1.655,2.372)
 }
}
;[-16,-9,-2,5,12,19].forEach(packLine)
// Palletising cells. Solve the two shoulder joints in the robot's radial plane.
function cell(x,i){
 const z=39.4
 for(let s of sides){
  if(x<0)fence(x,z+3.25*s,7.89);else {const opening=x+2.15*(s<0?1:-1);for(let [l,r] of [[x-3.945,opening-.77],[opening+.77,x+3.945]])fence((l+r)/2,z+3.25*s,r-l)}
  const side=group(x+s*3.94,0,z);side.rotation.y=PI/2
  fence(0,0,6.5,2.4,side)
  for(let k of sides)box(x+s*3.94,1.217,z+k*3.25,.139,2.432,.126,Y)
 }
 solid(x,z,7.93,6.53)
 box(x,.375,z,1.21,.75,1.163,D)
 tube(x,.853,z,.912,.206,.912,Y)
 tube(x,.962,z,.771,.094,.771,K)
 const root=group(x,1.283,z)
 tube(0,-.161,0,.615,.369,.615,Y,root)
 const upper=group(0,0,0,root),lower=group(0,0,0,root),wrist=group(0,0,0,root)
 const len=1.547
 for(let a of [upper,lower]){
  tube(0,0,0,.558,.512,.558,Y,a,0,PI/2)
  tube(0,0,0,.383,.562,.383,D,a,0,PI/2)
  tube(0,0,0,.268,.578,.268,Y,a,0,PI/2)
  box(len/2,0,0,len,.343,.337,Y,a,0,round)
  box(.64,.179,.071,1.336,.06,.091,K,a)
  box(.402,-.21,0,.775,.177,.259,D,a,0,round)
 }
 tube(0,0,0,.311,.379,.311,Y,wrist,0,PI/2)
 tube(0,-.164,0,.19,.315,.19,K,wrist)
 const suction=group(0,0,0,wrist)
 box(0,-.347,0,.512,.083,.352,S,suction)
 for(let a of sides)for(let b of sides)tube(.19*a,-.426,.121*b,.081,.083,.081,K,suction)
 const active=x>0, lane=active?5+6*(i-3):5
 if(active){
   conveyor(x-2.15,42.82,6.84,.815)
   solid(x-2.15,46.24,1.23,1.21)
 }else{
   conveyor(x-2.15,34.64,9.531,.811)
   pallet(x+2.15,z,2)
 }
 fleetUpdates.push(t=>{
  const task=F.cellTask(lane,t+F.phase(lane)-F.gripTime(lane))
  const f=active?(task.age<6?task.age:Math.max(6,12-task.until)):7
  const [,y,,,,,angle,dist]=F.armPose(x,f,task.slot)
  const h=y+.274+.467-1.283
  const theta=Math.atan2(h,dist),delta=Math.acos(Math.hypot(h,dist)/(2*len))
  root.rotation.y=angle;suction.rotation.y=-angle;upper.rotation.z=theta+delta
  lower.position.set(len*Math.cos(theta+delta),len*Math.sin(theta+delta),0)
  lower.rotation.z=theta-delta;wrist.position.set(dist,h,0)
 })
 if(!active)sign('STANDBY',x,1.688,z+3.293,1.533,.284,scene,0,'#1e2730','#ffe901')
 box(x+2.264,1.23,z+3.99,1.463,2.46,.91,W)
 box(x+2.264,1.514,z+4.452,.854,.582,.041,K)
 const display=lineMonitor('ROB '+num(i+1))
 if(active)cellMonitors.push(display)
 else display.draw('Bereitschaft',['Reservezelle','Fahraufträge     0'])
 plane(display.tex,x+2.264,1.514,z+4.477,.821,.511)
 logoPlate(x+2.264,.823,z+4.452,.738)
 solid(x+2.264,z+3.99,1.464,.915)
 lamp(x+2.603,2.691,z+4.144)
 sign('ROB   '+num(i+1),x-2.97,2.121,z+3.291,1.411,.383)
}
;[-48,-39,-30,30,39,48].forEach(cell)
// Pallet reserve, maintenance aisles and the glazed control room
for(let a of [-50,-40,-30,30,40,50]){
 for(let z of [51,55,59]){
  for(let d=-3;d<=3;d++){
   let x=a+d*1.291
   if(rand()>.16)pallet(x,z,1+Math.floor(rand()*4))
   for(let k=1;k<=3;k++){
    if(rand()<.09)continue
    let y=k*1.873
    box(x,y+.686,z,1.176,1.356,.94,rand()<.5?0xd4b082:0xbda37f,scene,0,cube,paperMat)
    box(x,y+.046,z,1.196,.094,.965,0xaa8560)
    box(x,y+.982,z-.477,.21,.112,.014,W,scene,0,cube,labelMat)
   }
  }
  for(let s of sides){
   for(let k=1;k<=3;k++)box(a,k*1.873-.062,z+s*.483,9.173,.146,.082,0xd46223)
   for(let j=-2;j<=2;j++)box(a+j*2.274,3.41,z+s*.52,.086,6.82,.102,B)
  }
  solid(a,z,9.179,1.104)
 }
}
const glass=new T.MeshPhysicalMaterial({color:0x9cc8dc,metalness:.26,roughness:.13,opacity:.197,transparent:true,depthWrite:false})
box(0,2.19,62.93,42,4.38,.14,W)
solid(0,62.93,42,.14)
box(0,4.52,56.99,42,.31,12.04,W)
box(0,5.056,51.12,42.05,1.13,.329,D)
logoPlate(-16.744,5.066,50.949,4.451,scene,PI)
sign('WAMAS     /     LEITSTAND',0,5.05,50.949,7.382,.859,scene,PI,'#2a323b','#fff')
for(let s of sides){
 box(s*21,2.19,56.99,.196,4.38,12.04,W)
 solid(s*21,56.89,.196,11.8)
 box(s*11.21,2.18,51,19.48,4.333,.036,W,scene,0,cube,glass)
 box(s*11.21,.328,51,19.53,.656,.181,D)
 solid(s*11.21,51,19.53,.19)
 for(let j=0;j<11;j++)box(s*(1.435+j*1.95),2.18,51,.073,4.36,.133,D)
 for(let y of [.676,3.37])box(s*11.21,y,51,19.53,.069,.147,D)
}
const dashboards=Array.from({length:4},()=>texture(768,432,()=>{}))
const control=operations(texture)
let boardTime=-Infinity
function updateBoards(t){
 if(Math.floor(t)===boardTime)return
 boardTime=Math.floor(t)
 const series=dashboards.map(()=>Array(12).fill(0))
 const values=dashboards.map(()=>[0,0,0])
 function record(n,delta){
  if(delta>=0&&delta<60)series[n][11-Math.floor(delta/5)]++
 }
 for(const {o,age:q,cart,bin} of orders){
  record(0,q-F.releaseTime)
  record(1,q-16.2)
  record(2,q-F.putTime)
  if(o.terminal)record(3,q-o.end)
  if(q>=o.start&&q<o.start+60)values[0][0]++
  if(q>=F.releaseTime&&q<F.releaseTime+60)values[0][1]++
  if(o.terminal&&q>=o.end&&q<o.end+60)values[0][2]++
  if(q>=5.24&&q<16.2)values[1][0]++
  if(bin.visible&&q>=F.releaseTime)values[1][2]++
  if(q>=F.putTime&&q<F.fetchTime)values[2][0]++
  if(q>=-76&&q<F.putTime)values[2][1]++
  if(q>=F.fetchTime&&q<0)values[2][2]++
  if(cart.visible&&q>=o.packAt&&q<o.packAt+22.8+o.ticket.delay)values[3][0]++
  if(o.terminal&&q>=o.end&&q<o.end+60){
    if(!o.pallet)values[3][1]++
    else if(o.slot===3)values[3][2]++
  }
 }
 values[1][1]=bots.length-values[1][0]
 const labels=[['Eingänge','Picks','Aufträge'],['Beladen','Leer','Leergut auf Bahn'],['Im Wechselfach','Einlagerung','Auslagerung'],['In Packlinien','Pakete / 60 s','Paletten / 60 s']]
 dashboards.forEach((tex,n)=>{
  const u=tex.image.getContext('2d')
  u.fillStyle='#0e202d';u.fillRect(0,0,768,432);u.fillStyle='#ffdf00';u.fillRect(0,0,768,6)
  u.font='bold 24px Arial';u.fillText('WAMAS    /    '+['Durchsatz in 60 s','FastBots','SSI Flexi','Versand'][n],25,47)
  u.font='bold 20px Arial';u.fillStyle='#61e8c9';u.fillText('LIVE',681,47)
  for(let i=0;i<3;i++){
   u.fillStyle='#1b3546';u.fillRect(24+i*245,74,230,104)
   u.font='19px Arial';u.fillStyle='#b0cbd8';u.fillText(labels[n][i],42+i*245,110)
   u.fillStyle='white';u.font='bold 35px Arial';u.fillText(String(values[n][i]),42+i*245,155)
  }
  u.font='21px Arial';u.fillText(['Picks','Ankünfte an der APS','Einlagerungen','Verladene Aufträge'][n]+'   /   letzte 60 s in 5-s-Intervallen',24,223)
  const scale=120/Math.max(...series[n],1)
  series[n].forEach((v,j)=>{
   u.fillStyle=j===11?'#ffdf00':'#45d6bb';u.fillRect(25+60*j,399-v*scale,51,v*scale)
   u.font='bold 17px Arial';u.fillText(String(v),40+60*j,391-v*scale)
  })
  tex.needsUpdate=true
 })
}
for(let x=-18;x<=18;x+=4.5){
 glow(x,4.286,56.31,3.3,.043,.363,0xfffbe4)
 if(!x)continue
 box(x,2.31,62.684,4.211,2.339,.121,D)
 plane(x>0?control.boards[x/4.5-1]:dashboards[Math.abs(x/4.5)%4],x,2.31,62.605,4.12,2.233,scene,PI)
 box(x,.794,56.042,3.464,.099,1.351,W,scene,0,cube,timber)
 solid(x,56.042,3.464,1.351)
 for(let s of sides){
  box(x+s*1.57,.404,56.042,.107,.809,1.267,S)
  box(x+s*.631,1.283,56.32,1.156,.697,.071,D)
  box(x+s*.631,.934,56.32,.097,.21,.083,S)
  plane((x>0?control.boards:dashboards)[Math.abs(x/4.5+s)%4],x+s*.631,1.283,56.278,1.104,.628,scene,PI)
 }
 box(x,.862,55.755,.554,.041,.181,K)
 tube(x,.26,54.649,.112,.51,.112,S)
 for(let j=0;j<5;j++){
  const a=PI*2*j/5
  box(x+.151*Math.sin(a),.118,54.649+.151*Math.cos(a),.044,.041,.346,D,scene,0,cube,paint,0,a)
  box(x+.305*Math.sin(a),.061,54.649+.305*Math.cos(a),.064,.118,.101,K,scene,0,round)
 }
 box(x,.525,54.649,.56,.113,.564,D,scene,0,round)
 box(x,.913,54.407,.547,.779,.104,D,scene,0,round)
 solid(x,54.649,.561,.57)
}
for(let x of [-52,-24,0,24,52]){
 for(let s of sides){
  box(x,1.331,48+s*110.721,2.364,2.66,.176,B)
  box(x,1.277,48+s*110.611,.026,2.554,.054,K)
  for(let k of sides){
   box(x+k*.599,1.668,48+s*110.609,.672,.693,.047,0x9ab4c4)
   box(x+k*.599,1.094,48+s*110.603,.857,.09,.104,S)
  }
  sign('EXIT    ↗',x,2.948,48+s*110.608,1.136,.381,scene,s>0?PI:0,'#038758','#fff')
 }
}
for(let x of [-54,54]){
 for(let z of [-56,-38,-19]){
  rail(x,z,2.772);solid(x,z,2.78,.064)
  box(x,.96,z+.23,.56,1.827,.322,red)
  sign('F',x,1.283,z+.396,.379,.322,scene,0,'#ce311d','#fff')
 }
}
// Shift operators. Elliptic profiles for garments, joint targets for the picking cycle.
function profile(rows){
 const g=new T.BufferGeometry(),p=[],ix=[],n=20
 rows.forEach(([y,w,d,offset=0],j)=>{
  for(let k=0;k<n;k++){
   const angle=2*PI*k/n
   p.push(w*Math.sin(angle),y,d*Math.cos(angle)+offset)
   const v=j*n+k,b=j*n+(k+1)%n
   if(j)ix.push(v-n,b-n,v,v,b-n,b)
  }
 })
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g
}
// The armature and the APS collision probes share the same target transforms.
const upAxis=new T.Vector3(0,1,0)
const workforce=[]
const cap=profile([[0,.104,.131,-.023],[.005,.113,.154,-.041],[.012,.115,.154,-.041],[.02,.106,.137,-.028],[.032,.105,.132,-.019],[.072,.093,.117,-.01],[.099,.075,.093,-.008],[.114,.044,.069],[.12,.002,.003]])
const oval=new T.SphereGeometry(.5,24,14)
function helmet(bone,top,index){
 const hat=group(0,top-.073,0,bone)
 const color=[Y,W,0xffac13,W][index%4]
 const save=range;range=70
 box(0,0,0,1,1,1,color,hat,0,cap)
 box(0,.087,-.02,.047,.081,.22,color,hat,0,oval)
 range=19
 box(0,.004,.083,.142,.034,.055,K,hat,0,glove)
 box(0,-.011,.104,.061,.033,.022,D,hat,0,glove)
 tube(0,-.016,.113,.027,.019,.027,K,hat,Math.PI/2,Math.PI/2)
 for(const s of sides){
    box(.099*s,.031,-.024,.007,.014,.062,0x35404c,hat,0,glove)
    box(.059*s,.092,0,.017,.036,.143,color,hat,0,oval)
    for(let j=0;j<3;j++)box(.092*s,.065,-.056+j*.031,.012,.009,.02,0x714c20,hat,0,oval)
 }
 logoPlate(0,.052,-.151,.084,hat,PI)
 range=save
}
function employee(p,i){
 const model=makeCrew(p,i,daylight,helmet)
 workforce.push({model,p})
 return model
}
function picker(x,i){
 const g=group(x,.155,21.39),body=group(0,.882,0,g)
 operators.push(g)
 solid(x+.155,21.421,.69,.429)
 const stance=group(x+.155,.155,21.413)
 const face=group(0,.683,-.043,body)
 const worker=employee(g,i)
 const arms=[]
 function solve(){
   const hip=new T.Vector3(0,.928,.008)
   const legs=sides.map(s=>{
     const foot=new T.Vector3(s*.147+stance.position.x-g.position.x,.095,.023*s+stance.position.z-g.position.z)
     return {foot,knee:foot.clone().lerp(hip,.49).add(new T.Vector3(s*.06,0,-.056)),ankle:new T.Quaternion().setFromAxisAngle(upAxis,-s*.09)}
   })
   worker.pose({hip,spine:body.quaternion,face:face.quaternion,arms,legs})
 }
 for(let s of sides){
  const arm=group(0,0,0,g),fore=group(0,0,0,g),hand=group(0,0,0,g)
  const fingers=[group(0,0,0,hand),group(0,0,0,hand)]
  const shoulder=new T.Vector3(),goal=new T.Vector3(),reach=new T.Vector3(),bend=new T.Vector3()
  const tip=new T.Vector3(),twist=new T.Quaternion()
  const grip={shoulder,elbow:arm.position,wrist:goal,tip,twist,curl:0}
  arms.push(grip)
  if(s===1)g.userData={hand,arm,fore,shoulder,goal,fingers,body,stance,worker}
  fleetUpdates.push(t=>{
   const q=24+F.lineTime(t,i)
   const offset=F.lineItem(i,F.totesAt(t,i,24)).offset
   const pose=F.grasp(q,offset)
   g.position.set(x+pose.x,.155,pose.z)
   const lean=pose.lean
   body.rotation.x=-lean
   face.rotation.x=-.204-.31*(ease(q,26.14,26.84)-ease(q,27.47,28.1))
   face.rotation.y=-.197-.17*(ease(q,24.46,25.13)-ease(q,27.6,28.22))
   shoulder.set(.189*s,.882+.537*Math.cos(lean)-.025*Math.sin(lean),-.537*Math.sin(lean)-.025*Math.cos(lean))
   const [hx,hy,hz]=pose.palm
   hand.rotation.x=s===1?pose.rx:1.21
   if(s===1)hand.position.set(hx-pose.x,hy-.155,hz-pose.z)
   else hand.position.set(-.26,.885,-.124)
   fingers.forEach((finger,j)=>finger.position.x=(j?-1:1)*(.0765+.005*(1-pose.closed)))
   goal.set(0,.067,.07).applyQuaternion(hand.quaternion).add(hand.position)
   reach.subVectors(goal,shoulder)
   // The sloped tray brings the article to the wrist. Resolve the
   // elbow towards the floor and slightly outside the torso.
   bend.set(s*.49,-1,.23)
   bend.addScaledVector(reach,-bend.dot(reach)/reach.lengthSq()).normalize()
   bend.multiplyScalar(Math.sqrt(Math.max(0,.294**2-reach.lengthSq()*.25)))
   arm.position.copy(shoulder).addScaledVector(reach,.5).add(bend)
   arm.quaternion.setFromUnitVectors(upAxis,shoulder.clone().sub(arm.position).normalize())
   fore.position.copy(goal)
   fore.quaternion.setFromUnitVectors(upAxis,arm.position.clone().sub(goal).normalize())
   if(s===1){
     tip.set(.034,.014,-.021).applyQuaternion(hand.quaternion).add(hand.position)
     twist.copy(hand.quaternion);grip.curl=pose.closed;grip.top={at:hand.position}
     solve()
   }else{
     tip.copy(goal).add(new T.Vector3(-.017,-.095,-.045))
     twist.setFromAxisAngle(new T.Vector3(1,0,0),-1.07);grip.curl=.38
   }
  })
  if(s===1)g.userData.update=fleetUpdates.at(-1)
 }
}
stations.forEach((x,i)=>{picker(x,i)})
function gates(s){return s<0?[-35,-25,-15,63.15,...Stock.rows.map(z=>z-2.25)]:[25,35,45,Stock.mergeZ]}
function isGate(s,z){return gates(s).includes(z)}
function openDock(z,s,sea=false){
 const g=group(0,0,z);if(s>0)g.rotation.y=PI
 const col=sea?0x225082:0xe1e3e1,depth=sea?12.19:13.62
 const end=-80-depth,mid=-80-depth/2
 // Trailer floor is level with the loading bridge. The yard is 1.2 m lower.
 box(mid,3.532,0,depth,.112,2.704,col,g)
 box(end,1.79,0,.131,3.59,2.654,0x536573,g)
 box(mid,.014,0,depth,.152,2.698,0x56585a,g)
 box(mid,-.24,0,depth,.36,2.18,D,g)
 box(-79.67,4.07,0,.692,1.134,4.482,D,g)
 box(-79.645,.034,0,.89,.112,3.39,S,g)
 for(const k of sides){
   box(mid,1.788,k*1.324,depth,3.473,.103,col,g)
   box(-79.807,1.798,k*1.659,.56,3.596,.718,K,g)
   for(let j=0;j<(sea?47:16);j++)box(-80.14-j*(sea?.252:.83),1.766,k*1.269,sea?.118:.056,3.38,.054,sea?0x416699:S,g)
   for(const y of [.29,.84,1.73,2.66])box(mid,y,k*1.224,depth,.087,.04,sea?0x244669:S,g)
   for(const x of [-81.62,-82.94,-84.26,end-.5,end-3.37]){
     tube(x,-.655,k*1.027,1.071,.476,1.071,K,g,0,PI/2)
     tube(x,-.655,k*1.262,.608,.056,.608,S,g,0,PI/2)
     tube(x,-.655,k*1.303,.292,.074,.292,D,g,0,PI/2)
   }
   for(const y of [.047,3.501])box(mid,y,k*1.389,depth,.164,.153,D,g)
   box(-80.752,1.793,k*1.513,1.379,3.35,.102,col,g)
   for(let n=0;n<2;n++)tube(-80.369-n*.65,1.793,k*1.581,.048,3.247,.048,S,g)
   box(-80.016,1.79,1.27*k,.155,3.595,.151,sea?0x1e4775:S,g)
   for(let y of [.186,.754,2.69,3.396])box(-79.918,y,k*1.27,.058,.141,.171,S,g)
   box(-79.01,2.036,k*1.88,.25,4.092,.257,Y,g)
   for(let j=0;j<7;j++)box(-78.875,.185+j*.279,k*1.88,.014,.116,.26,K,g)
   glow(-78.9,2.49,k*2.214,.094,.13,.14,0x18e761,g)
   for(let i=0;i<9;i++)glow(-80.333-i*1.46,-.091,1.334*k,.124,.083,.041,0xff9c2a,g)
 }
 box(end-1.88,.54,0,2.612,3.064,2.548,W,g,0,round)
 box(end-1.961,1.11,0,2.584,.951,2.566,0x304455,g,0,round)
 box(end-2.872,-.285,0,.798,.744,2.584,D,g,0,round)
 box(-78.499,.045,0,3.012,.093,2.81,D,g)
 for(let k=0;k<5;k++)glow(-81-k*2.57,3.444,0,1.26,.029,.15,0xffebc3,g)
 sign(sea?'CHSU  6271'+Math.floor(z)+'   45G1':'CH   •   '+(s<0?'INBOUND':'OUTBOUND'),-79.304,3.891,0,2.43,.379,g,PI/2,sea?'#21568c':'#32434f','#fff')
 if(sea){
   for(let k of sides)for(let x=-88;x>-91.5;x-=.646)for(let j=0;j<6;j++){
     box(x,.256+.333*j,.724*k,.601,.321,.847,0x546878,g)
     box(x,.399+.333*j,.724*k,.611,.047,.864,0x9bacb8,g)
   }
 }else if(s<0){
   for(let x=-90;x>end+1;x-=1.4)for(const k of sides)pallet(x,.582*k,4,.09,g)
 }
}
for(let k=0;k<3;k++){
 const a=-39.2+k*33.6
 // Cable tray and numbered suspension brackets
 for(let side of sides)box(a,5.582,-6.122+side*.224,33.52,.123,.05,S)
 for(let j=0;j<111;j++)box(a-16.526+.298*j,5.551,-6.122,.051,.041,.43,S)
 for(let j=0;j<4;j++)tube(a,5.635,-6.276+.093*j,.067,33.48,.067,j?K:red,scene,PI/2)
 for(let j=-2;j<=2;j++)box(a+j*5.6,5.398,-6.671,.096,.157,1.31,S)
 const x=a+5.6
 box(x,6.806,-5.798,3.212,1.652,.12,D)
 sign('FLEXI   /   '+num(k+1),x,6.831,-5.728,3.123,.876,scene,0,'#232730','#fafbfb')
 box(x,6.108,-5.721,3.212,.14,.021,Y)
 for(let s of sides)box(x+1.337*s,11.967,-5.826,.067,8.827,.071,S)
 for(let j of [-2,0,2]){
  const p=x+j*5.6-1.446
  box(p,1.031,-7.214,1.02,2.05,.669,W)
  box(p,.111,-7.215,1.037,.223,.687,D)
  box(p,1.105,-6.876,.019,1.84,.018,D)
  box(p+.106,1.099,-6.851,.045,.219,.056,K)
  for(let l=0;l<9;l++)box(p-.261,.451+l*.031,-6.868,.272,.01,.024,B)
  sign('⚠',p+.217,1.669,-6.862,.17,.145)
  sign('MCC    '+num(k+1)+' / '+num(j+3),p-.261,1.87,-6.862,.416,.081,scene,0,'#282d37','#fff')
  for(let t of [.567,.636,.705]){
   tube(p+t,3.818,-7.12,.052,3.424,.052,D)
   tube(p+t,5.531,-6.599,.052,1.082,.052,D,scene,0,PI/2)
   tube(p+(t+.27)*.5,2.103,-7.12,.052,t-.27,.052,D,scene,PI/2)
   tube(p+.27,2.063,-7.12,.052,.095,.052,D)
  }
  solid(p,-7.214,1.039,.687);shadow(p,-7.201,2.07,1.491)
 }
}
// Forklift turning arc and worn loading-bay paint
const markings=texture(1536,1536,(u,w,h)=>{
 u.scale(96,96)
 u.lineCap='round'
 for(let pass=0;pass<7;pass++){
  const d=(rand()-.5)*.491
  for(let a of [-.491,.491]){
   u.strokeStyle='rgba(30,30,25,.038)';u.lineWidth=.159
   u.beginPath();u.moveTo(1,8+a+d);u.bezierCurveTo(7.5,8+a+d,7.13+a+d,8.93,7.13+a+d,15.33);u.stroke()
  }
 }
 u.fillStyle='#f5dc45';u.fillRect(6.03,5.8,.112,4.4)
 u.save();u.translate(8.44,8);u.rotate(-PI/2);u.fillStyle='rgba(255,255,251,.79)';u.font='bold 1.21px Arial';u.textAlign='center';u.fillText('WE 05',0,0);u.restore()
 for(let k=0;k<24483;k++)u.clearRect(5+rand()*4,6+rand()*4,rand()*.024,rand()*.014)
})
const groundPaint=plane(markings,-70.68,.015,-15,16,16,scene,0,-PI/2,{transparent:true,depthWrite:false})
groundPaint.renderOrder=2

// Physical links between dock, rear lifts, picking, packing and dispatch.
function routeBed(x,z,x2,z2,y,end=y,width=.87,legs=false){
 const alongX=x!==x2,length=Math.hypot(x2-x,z2-z)
 const a=(x+x2)/2,b=(z+z2)/2,h=(y+end)/2
 const span=Math.hypot(length,end-y)

 const pitch=(alongX?Math.sign(x2-x):Math.sign(z2-z))*Math.atan2(end-y,length)
 function beam(offset,w,height,dy,c){
  if(alongX)box(a,h+dy,b+offset,span-(offset?.013:0),height,w,c,scene,pitch)
  else box(a+offset,h+dy,b,w,height,span-(offset?.013:0),c,scene,0,cube,c===S?steel:paint,-pitch)
 }
 const palletLine=legs&&Math.min(z,z2)>60
 const old=range
 beam(0,width,palletLine?.041:.109,palletLine?-.119:-.064,0x37414a)
 for(let s of sides){
   beam((width/2+(palletLine?.021:.02))*s,.061,.161,-.085,S)
   if(palletLine){
     beam((width/2+.053)*s,.019,.063,-.093,0x465361)
     beam((width/2+.025)*s,.079,.023,-.166,D)
   }
 }
 range=palletLine?32:19
 const rolls=palletLine?Math.max(1,Math.round(length/.124)):Math.ceil((length-.061)/.124)
 for(let j=0;j<rolls;j++){
  const v=palletLine?(j+.5)/rolls:(j*.124+.061)/length
  const l=mix(x,x2,v),d=mix(y,end,v),m=mix(z,z2,v)
  tube(l,d-(palletLine?.0455:.044),m,.091,width,.091,S,scene,alongX?0:PI/2,alongX?PI/2:0)
  if(palletLine&&j%2===0){
    range=14
    for(const s of sides){
      const v=(width/2+.065)*s
      tube(l+(alongX?0:v),d-.048,m+(alongX?v:0),.029,.018,.029,K,scene,alongX?0:PI/2,alongX?PI/2:0)
    }
    range=32
  }
 }
 if(palletLine&&length>1.75&&h>.64){
   // Place the geared drive below the upper race. The low empty-pallet
   // return passes under it along the manual pick lanes.
   const bays=Math.max(1,Math.round(length/6.15))
   range=29
   for(let j=0;j<bays;j++){
     const v=(j+.525)/bays
     const l=mix(x,x2,v),d=mix(y,end,v),m=mix(z,z2,v)
     const side=width/2-.096
     const px=l+(alongX?0:side),pz=m+(alongX?side:0)
     function part(a,b,w,r,c){
       box(px+(alongX?a:0),d-.294,pz+(alongX?0:a),alongX?w:r,b,alongX?r:w,c)
     }
     part(-.19,.185,.156,.204,D)
     part(.029,.154,.294,.164,0x42617d)
     part(.208,.181,.066,.19,K)
     part(-.159,.29,.041,.136,S)
     for(let k=0;k<7;k++)part(-.082+k*.036,.178,.013,.176,0x314a61)
     part(.061,.117,.114,.21,0x597586)
     for(const s of sides){
       const offset=s*(width/2+.077)
       const x0=l+(alongX?-.19:offset),z0=m+(alongX?offset:-.19)
       box(x0,d-.069,z0,alongX?.149:.053,.102,alongX?.053:.149,0x202931)
       box(x0,d-.062,z0,alongX?.113:.058,.047,alongX?.058:.113,Y)
     }
   }
 }
 range=old
 if(legs)solid(a,b,alongX?length:width+.09,alongX?width+.09:length)
 for(let j=legs?.62:1.25;j<length;j+=legs?2.18:6.54){
  const v=j/length,d=mix(y,end,v)
  for(let s of sides){
   let l=mix(x,x2,v)+(alongX?0:s*width/2),m=mix(z,z2,v)+(alongX?s*width/2:0)
   if(!legs&&alongX){
    const feeds=z===18.3?stations.map(a=>a+1.19):z===24.2?stations.map((_,i)=>F.liftX(i)):z===47.8?[...F.packs,...F.cells.map(a=>a-2.15)]:aisles
    if(feeds.some(a=>Math.abs(l-a)<.62))l+=1.24
   }
   if(legs){
    if(palletLine){
      // The upper deck on the paired lines must straddle the returning empties.
      const leg=d-.175
      box(l,leg/2,m,.073,leg,.073,D)
      box(l,.027,m,.159,.052,.159,K)
      box(l,.085,m,.063,.069,.063,S)
      box(l,leg-.061,m,.094,.122,.094,S)
      if(s===1){
        box(mix(x,x2,v),leg-.044,mix(z,z2,v),alongX?.061:width,.071,alongX?width:.061,D)
      }
    }else{
      box(l,d/2,m,.07,d,.07,S);box(l,.064,m,.141,.128,.141,D)
    }
   }else{
    box(l,(d+16.75)/2,m,.027,16.75-d,.027,S)
   }
  }
 }
}
function vertical(x,z,y,width=.95,zDepth=.85,sideEntry=0){
 const carriage=group(x,0,z)
 for(let s of sides){
  const offset=s===sideEntry?sideEntry*(zDepth/2+.14):0
  box(x+s*(width+.12)/2,y/2,z+offset,.084,y,.131,S)
  box(x+s*(width+.12)/2,y/2,z+.084+offset,.047,y,.044,D)
  if(s!==sideEntry)box(s*(width/2-.017),.057,0,.041,.212,zDepth,D,carriage)
 }
 box(0,-.06,0,width,.12,zDepth,Y,carriage)
 box(x,y,z,width+.27,.096,.227,D)
 solid(x,z,width+.19,zDepth)
 return carriage
}
// WE 03-05. The pallet and the empty tote travel on different levels.
function dockLift(x,z,bottom,top){
 const bed=group(x,0,z)
 box(0,-.127,0,1.368,.155,1.171,D,bed)
 for(let j=-5;j<=5;j++)tube(j*.118,-.038,0,.077,1.058,.077,S,bed,0,PI/2)
 for(const s of sides){
   box(x,(top+1.37)/2,z+s*.77,.187,top+1.37,.136,S)
   box(x+.101,(top+1.37)/2,z+s*.77,.024,top+1.37,.091,D)
   box(0,-.021,s*.671,.335,.454,.115,Y,bed)
   box(0,-.136,s*.615,1.372,.208,.048,Y,bed)
 }
 box(x,top+1.322,z,.33,.116,1.643,D)
 box(x,bottom-.25,z,1.451,.15,1.66,K)
 solid(x,z,1.558,1.697)
 return bed
}
function receivingCell(k){
 const z=F.dockZ(k),a=F.inlet(k),x=F.fillX
 routeBed(-86,z,F.liftIn-.687,z,.94,.94,1.258,true)
 routeBed(F.liftIn+.687,z,F.liftOut-.687,z,F.H,F.H,1.235,true)
 const up=dockLift(F.liftIn,z,.94,F.H),out=dockLift(F.liftOut,z,F.H,F.bridgeY)
 const head=group(),slider=group(),beam=group()
 for(let s of sides){
   const v=x+s*1.269
   for(const e of [z-.96,a+.97]){
     box(v,2.787,e,.128,5.574,.132,S)
     box(v,.499,e,.161,.997,.157,Y)
     box(v,5.478,e,.196,.23,.184,D)
   }
   box(v,5.331,z+.828,.133,.124,3.758,S)
   box(v,5.404,z+.828,.068,.036,3.731,K)
   box(s*1.26,.024,0,.215,.125,.256,Y,beam)
   box(0,0,s*.103,.26,.113,.06,S,slider)
   tube(s*.081,.408,0,.021,.687,.021,S,head)
 }
 box(0,.013,0,2.52,.109,.136,D,beam)
 box(0,.181,0,.221,.291,.194,Y,slider,0,round)
 tube(0,-.15,0,.081,.412,.081,D,slider)
 tube(0,.424,0,.05,.687,.05,S,head)
 box(0,.131,0,.127,.051,.162,B,head)
 for(const s of sides)tube(0,.094,s*.047,.056,.025,.056,K,head)
 const display=lineMonitor('WARENEINGANG   /   WE 0'+(k+3))
 const sx=x+1.342
 box(sx,4.352,a+.994,1.17,.721,.087,D)
 plane(display.tex,sx,4.352,a+1.04,1.106,.622)
 sign('UMPACKEN   /   WE 0'+(k+3),x-.41,5.681,a+.995,2.63,.397)
 box(x-.41,5.681,a+.966,2.637,.397,.048,D)
 for(const s of sides)box(x-.41+s*1.016,5.692,a+.619,.054,.051,.737,D)
 portal(-63.93,a,F.H)
 routeBed(F.splitX,a,-61.6,a,F.H)
 for(let j=0;j<5;j++)box(F.splitX+j*.192,F.H-.011,a,.073,.036,.701,Y)
 sign('WE 0'+(k+3),F.splitX,4.46,a-.689,.884,.253)
 const base=F.supplyBase(k)
 fleetUpdates.push(t=>{
   const q=F.mod(t-base+22,96)-22
   up.position.y=.94+(F.H-.94)*(ease(q,-12,-8)-ease(q,-4,.5))
   out.position.y=F.H+(F.bridgeY-F.H)*(ease(q,1,5)-ease(q,8,12))
   const [hx,hy,hz]=F.decanter(k,t)
   head.position.set(hx,hy,hz);slider.position.set(hx,5.009,hz);beam.position.set(x,5.188,hz)
   const n=Math.floor((t-base)/2),m=F.mod(n,48)
   display.draw('Behälter befüllen',['Eingangspalette   '+(10000+Math.floor(n/48)),'Umgepackt     '+(m+1)+' / 48','Leerpalette   →   PAL 0'+(k+1)])
 })
}
for(let k=0;k<3;k++)receivingCell(k)
routeBed(F.splitX,-5,F.splitX,F.inlet(0),F.H)
routeBed(-61.6,F.inlet(2),-61.6,-58.5,F.H)
routeBed(-61.6,-58.5,42.5,-58.5,F.H)
routeBed(-61.6,-5,-61.6,18.3,4.85)
routeBed(-61.6,-5,-62.21,-5,4.85)
routeBed(-62.21,-5,-73.59,-5,4.85,F.H)
routeBed(-73.59,-5,F.splitX,-5,F.H)
portal(-72.738,-5,F.H+.096)
sign('LEERBEHÄLTER   →   WE 03 – 05',-71.045,5.093,-4.464,3.273,.468)
for(const s of sides)box(-71.045+1.27*s,10.986,-4.549,.034,11.63,.034,D)
for(let j=0;j<3;j++)routeBed(F.liftOut+.689,F.dockZ(j),F.bridgeX,F.dockZ(j),F.bridgeY,F.bridgeY,1.37)
routeBed(F.bridgeX,F.dockZ(0),F.bridgeX,F.bridgeZ,F.bridgeY,F.bridgeY,1.37)
routeBed(F.bridgeX,F.bridgeZ,50.15,F.bridgeZ,F.bridgeY,F.bridgeY,1.37)
for(const x of F.cells)routeBed(x+2.15,F.bridgeZ,x+2.15,42.05,F.bridgeY,F.bridgeY,1.37)
routeBed(-61.6,18.3,54.72,18.3,4.85)
for(let x of aisles)routeBed(x,-58.5,x,-57.52,F.H)
routeBed(-46,24.2,51.65,24.2,F.H)
routeBed(-46,24.2,-46,27,F.H)
routeBed(-16.33,47.8,62,47.8,F.H)
routeBed(62,47.8,62,25,F.H)
for(let z of [25,45]){
 routeBed(62,z,62.86,z,F.H,F.H,.992)
 routeBed(62.86,z,78.65,z,F.H,.94,.992,true)
 routeBed(78.65,z,86,z,.94,.94,.992,true)
 portal(80.4,z,.94)
}
routeBed(31.36,35,86,35,.36,.36,1.34,true)
for(let x of [35,52,75]){for(let s of sides)box(x,1.063,35+s*.811,.083,2.126,.083,S);box(x,2.126,35,.141,.116,1.74,Y)}
for(let [i,x] of stations.entries()){
 const a=F.liftX(i)
 const out=vertical(a,20.86,4.289,.735,.649,1)
 const empty=vertical(x+1.19,19.68,5.51,.82,.743,-1)
 box(a,.757,21.225,.767,1.412,.041,D)
 box(a,.49,21.256,.767,.078,.032,Y)
 routeBed(a,21.18,a,24.2,F.H)
 routeBed(x+1.19,19.323,x+1.19,18.3,4.85)
 fleetUpdates.push(t=>{
  const r=F.lineTime(t,i)
  const q=24+r

  // The discharge platform descends after the carton clears the bridge.
  const n=F.totesAt(t,i,24)
  const current=F.lineItem(i,n).terminal,previous=F.lineItem(i,n-1).terminal
  out.position.y=.814+(F.H-.814)*((current?ease(q,31,34.27)-ease(q,35.53,38.5):0)+(previous?1-ease(q+12,35.53,38.5):0))
  empty.position.y=F.emptyLift(q)-(4.85-1.21)*ease(q,34.58,37.54)+(4.85-1.21)*(1-ease(q+12,34.58,37.54))
 })
}
for(let [k,x] of F.packs.entries()){
 const lower=vertical(x,28.53,4.213,.95,.65),upper=vertical(x,46.45,4.24,.95,.65)
 routeBed(x,27,x,28.205,F.H)
 routeBed(x,46.775,x,47.8,F.H)
 fleetUpdates.push(t=>{
  const [a,b]=F.packingHeights(t+F.phase(k)-F.packTime(k),k)
  lower.position.y=a
  upper.position.y=b
 })
}
for(let [j,x] of F.cells.entries()){
 const i=5+j*6,drop=vertical(x-2.15,46.24,4.24)
 routeBed(x-2.15,46.66,x-2.15,47.8,F.H)
 routeBed(x+2.15,41.46,x+2.15,35,.36,.36,1.243,true)
 const receiver=group(x+2.15,0,42.05)
 box(0,-.076,0,1.362,.151,1.146,D,receiver)
 for(let s of sides){
  box(x+2.15+s*.77,3.68,42.05,.108,7.36,.182,S)
  box(x+2.15+s*.771,.619,42.05,.151,1.234,.222,Y)
  box(s*.691,.044,0,.078,.436,.312,Y,receiver)
 }
 box(x+2.15,7.361,42.05,1.652,.143,.22,Y)
 sign('PAL   /   '+num(j+1),x+2.15,7.379,41.931,.927,.167,scene,PI)
 solid(x+2.15,42.05,1.671,1.192)
 fleetUpdates.push(t=>{
   const phase=F.mod(t-F.loadEpoch(j),96)
   receiver.position.y=F.bridgeY-(F.bridgeY-.36)*(ease(phase,0,6)-ease(phase,11,18))
 })
 fleetUpdates.push(t=>{
  const q=F.cellTask(i,t+F.phase(i)-F.sortTime(i)).age
  drop.position.y=F.H-(F.H-.815)*(ease(q,1.15,3.22)-ease(q,5.7,8.12))
 })
 for(let m=0;m<6;m++){
  const p=group();pallet(0,0,0,0,p)
  fleetUpdates.push(t=>{
   const elapsed=t+F.phase(i)-F.gripTime(i)
   const pose=F.palletCarrier(x,elapsed,m)
   p.visible=!!pose
   if(pose)p.position.set(...pose)
  })
 }
}
// Reuse rendering slots only after their shipment has left the trailer.
// The job key (lane, cycle) is unique, even across display-buffer wraparound.
const orders=[],carriers=[],inactiveBin={visible:false}
function place(g,p){
 g.position.set(p[0],p[1],p[2])
 g.rotation.set(p[3]||0,p[4]||0,p[5]||0,'YXZ')
}
// Physical totes are shared by successive orders. Only their contents change.
for(let slot=0;slot<F.toteCount;slot++){
  const bin=group()
  bin.userData.number=1001+slot
  carriers.push(bin)
  // Moulded carrier and one boxed sales unit, separate from the shipping carton.
  box(0,.018,0,.677,.036,.476,K,bin)
  box(0,(F.insert+.036)/2,0,.628,F.insert-.036,.433,0x444c55,bin)
  for(const s of sides)box(s*.128,F.insert+.019,0,.015,.038,.43,0x697178,bin)
  box(0,F.insert+.012,.212,.238,.024,.012,0x697178,bin)
  for(let s of sides){
   const col=slot%3===1?0x9ca1a3:0xffcb00
   box(0,.166,s*.231,.685,.269,.02,col,bin)
   box(s*.331,.166,0,.021,.269,.453,col,bin)
   box(0,.306,s*.234,.694,.035,.031,col,bin)
   box(s*.332,.306,0,.035,.035,.456,col,bin)
   box(0,.232,s*.242,.157,.038,.009,K,bin)
   box(.15,.137,s*.244,.146,.082,.009,W,bin,0,cube,labelMat)
   const save=range;range=12
   // Reinforced corners, stacking edges and moulded webs on both faces.
   for(const a of sides){
    box(s*.337,.157,a*.221,.021,.268,.037,col,bin)
    box(s*.343,.157,a*.117,.015,.262,.012,col,bin)
    box(a*.307,.158,s*.244,.014,.264,.015,col,bin)
    box(a*.096,.158,s*.244,.012,.264,.015,col,bin)
   }
   box(0,.047,s*.244,.681,.016,.014,col,bin)
   box(.342*s,.047,0,.013,.016,.474,col,bin)
   box(.342*s,.247,0,.009,.034,.136,ink,bin)
   box(.344*s,.132,.02,.009,.065,.114,W,bin,0,cube,labelMat)
   range=save
  }
}
for(let i=0;i<18;i++){
 for(let slot=0;slot<F.poolSize;slot++){
  const sku=group(),cart=group(),lid=group(),tag=group()
  box(0,0,0,.142,.152,.186,[0x219581,0x354c70,0xd87532,0x60767f][(slot+i*7)%4],sku)
  box(0,.077,0,.103,.005,.089,W,sku,0,cube,labelMat)
  box(0,-.022,.093,.112,.028,.003,W,sku,0,cube,labelMat)
  box(0,.0095,0,.534,.019,.357,0xb0895d,cart)
  for(const s of sides){
    box(s*.264,.1415,0,.006,.245,.357,0xcc9f6a,cart)
    box(0,.1415,s*.1755,.522,.245,.006,0xc79966,cart)
    box(s*.272,-.020,0,.0055,.041,.379,0xbc8b57,lid)
    box(0,-.020,s*.187,.538,.041,.0055,0xc59260,lid)
  }
  box(0,.004,0,.55,F.capTop,.379,0xdcb886,lid)
  box(0,.0007,0,.16,.0014,.133,W,tag,0,cube,labelMat)
  const row={i,slot,bin:inactiveBin,sku,cart,lid,tag}
  orders.push(row)
 }
}
function updateOrders(t){
 const queues=F.packs.map(()=>[]),loads=F.cells.map(()=>[])
 const magazines=F.packs.map(()=>[]),active=[]
 for(const r of orders){
  const {i,slot,sku,cart,lid,tag}=r
  const n=slot+F.poolSize*Math.floor(((t+F.phase(i)-F.startAt(i))/12-slot)/F.poolSize)
  if(!r.o||n!==r.o.n)r.o=F.order(i,n)
  const o=r.o,q=transferAge(o,t)
  r.age=q
  const bin=r.bin=q>=F.fillAt(i)&&q<F.emptyEnd(i)?carriers[F.toteID(i,n)]:inactiveBin
  sku.visible=q>=o.start&&q<o.end
  // One rendering slot owns the physical carton for every line of this order.
  cart.visible=o.terminal&&q>=o.cartStart&&q<o.end
  const seal=r.seal=q-o.packAt-o.ticket.delay
  lid.visible=tag.visible=false
  if(o.terminal&&q<o.end){
    if(seal<F.capPickup)magazines[i%6].push(r)
    if(seal>=7.32&&seal<11.31)active[i%6]=r
  }
  if(bin.visible)place(bin,F.totePose(o,q))
  if(sku.visible)place(sku,F.articlePose(o,q))
  if(cart.visible){
   const pose=F.cartonPose(o,q)
   place(cart,pose)
   if(q>=o.packAt&&seal<22.8)queues[i%6].push(r)
   if(o.pallet&&q>=o.sortAt&&q<o.loadedAt+10)loads[Math.floor(i/6)].push(r)
   if(seal>=F.capPickup){
    lid.visible=true
    place(lid,F.capPose(o,q,pose))
    const covered=seal>=20?1:F.clamp((pose[2]-38.3+.0665)/.133)
    if(covered>0){
     tag.visible=true
     place(tag,F.above(pose,.264+F.capTop,.12))
     tag.scale.z=covered
     tag.position.z+=.0665*(1-covered)
    }
   }
  }
 }
 packMonitors.forEach(({display,sensors,hold,machine},k)=>{
   const queue=queues[k].sort((a,b)=>b.cart.position.z-a.cart.position.z)
   const station=queue.find(r=>Math.abs(r.cart.position.z-36)<.01)
   const s=active[k]?.seal??7,a=F.closer(s)
   const seated=station?ease(station.age-station.o.packAt-station.o.ticket.d,0,.215)-ease(station.seal,10.32,10.56):0
   const printing=queue.find(r=>Math.abs(r.cart.position.z-38.3)<.187)
   const circumference=.059*2*PI
   machine.update(a,seated,printing?F.clamp(.5+(printing.cart.position.z-38.3)/circumference)*circumference:0)
   // The next cover keeps its height as the one above it departs.
   // Lower covers enter the visible stack inside the feeder cabinet.
   const feed=s>=F.capPickup?1-a.feed:0
   const stack=magazines[k].sort((a,b)=>b.seal-a.seal)
   for(let j=0;j<Math.min(12,stack.length);j++){
     const r=stack[j]
     r.lid.visible=true
     place(r.lid,[r.o.pack+F.magazineX,F.magazineY-F.capPitch*(j+feed),36])
   }
   const waiting=queue.filter(r=>F.packState(r.o,r.age-r.o.packAt)==='Warten auf Freigabe')
   const current=station||waiting[0]||queue[0]
   const state=current?F.packState(current.o,current.age-current.o.packAt):'Bereit'
   hold.visible=state==='Kontrollwägung'||waiting.length>0
   sensors.forEach((light,j)=>light.visible=queue.some(r=>Math.abs(r.cart.position.z-[31,32.6,34.2,36][j])<.19))
   display.draw(state,[current?'Auftrag     '+current.o.id:'Kein Auftrag in der Linie','Auf Band     '+queue.length,'Im Puffer     '+waiting.length+' / 3'],hold.visible)
 })
 cellMonitors.forEach((display,k)=>{
   const queue=loads[k]
   const placed=queue.filter(r=>r.age>=r.o.gripAt+3.5).length
   const current=queue.find(r=>r.age<r.o.gripAt+3.5)
   display.draw(placed===4?'Palette voll':current?'Übernahme':'Bereit',['WA 10     /     Palette','Belegt     '+placed+' / 4',current?current.o.id:''])
 })
 updateBoards(t)
}


// Observation mode only changes the camera. Selecting a job never resets the plant.
let tracked=null,follow=false,rate=1,paused=false,previousView=null,returnView=false,rideBot=false
const statusBox=document.querySelector('#shipment'),phaseLabel=document.querySelector('#phase'),meter=document.querySelector('#progress'),pin=document.querySelector('#pin')
const routeLabel=document.querySelector('#route'),simLabel=document.querySelector('#simTime')
const subject=new T.Vector3(),ndc=new T.Vector3()
function guideCamera(enable){
 if(enable===follow)return
 if(enable){
   previousView={eye:cam.position.clone(),yaw,pitch,deck}
   if(document.pointerLockElement)document.exitPointerLock()
 }else{
   cam.position.copy(previousView.eye)
   yaw=previousView.yaw;pitch=previousView.pitch;deck=previousView.deck
 }
 keys={};drag=false;follow=enable;hud.classList.toggle("following",enable)
}
const chips=[0,1,2].map(j=>document.querySelector('#item'+j))
// Freight observation never moves the stock clock. The selected object
// survives empty return and case dispatch independently of the camera.
let freight=null
function observeFreight(mode){
 const t=inventory.time
 if(mode==='shipping'){
   if(tracked)stopWatch()
   freight={mode,u:Array.from(inventory.units).find(o=>o.trip===inventory.shipping.active)||inventory.units.values().next().value}
   statusBox.hidden=false;hud.hidden=false;setPlan(false);guideCamera(true)
   document.querySelector('#start').textContent='T   Verfolgung beenden'
   return
 }
 let dock=mode==='truck'||mode==='container'||mode==='wrap'||mode==='yard'?mode:null
 const manual=dock==='container'
 if(dock)mode='pallet'
 const pool=Array.from(inventory.units).filter(u=>dock?u.l.manual===manual&&!u.returned&&(dock!=='truck'||!u.rma):mode==='pallet'?!u.l.manual&&!u.delivered:mode==='case'?u.l.manual&&!u.delivered:!!u.order&&!u.delivered)
 const cost=u=>{
   if(dock==='wrap')return u.out===undefined?u.state==='get'?120:300:t-u.out<31?Math.abs(t-u.out-18):250
   if(dock)return u.state==='input'?Math.abs(t-u.start-(manual?11:6)):300+(u.out===undefined?140:Math.abs(t-u.out-101))
   if(mode==='order')return isFinite(u.sent)?Math.abs(u.sent-t-8):180+Math.abs(t-(u.buffer??t+34))
   if(mode==='pallet')return u.l.crane?.u===u?Math.abs(u.l.crane.lift-t):u.state==='input'?25:u.state==='stock'?60:40
   return u.out===undefined?u.state==='get'?80:240:Math.abs(t-u.out-16)
 }
 pool.sort((a,b)=>cost(a)-cost(b))
 const u=(dock==='yard'&&inventory.yard.load)||pool.find(u=>u!==freight?.u)||pool[0]
 if(!u)return
 if(tracked)stopWatch()
 const waiting=dock==='yard'?(!inventory.yard.load?'yard':null):dock==='wrap'?(u.out===undefined||t-u.out>=31?'wrap':null):dock&&u.state!=='input'?dock:null
 freight={u,mode,part:0,waiting}
 statusBox.hidden=false;hud.hidden=false;setPlan(false);guideCamera(true)
 document.querySelector('#start').textContent='T   Verfolgung beenden'
}
function shippingView(t){
 const station=inventory.shipping,f=station.active,g=gate(f,t)
 let nearest=f.cursor,selected
 for(const u of inventory.units)if(u.trip===f&&!u.delivered&&u.go<=t){
   for(let j=0;j<(u.l.manual?4:1);j++){
     const [x,,z]=u.l.manual?Stock.casePose(u,t,j):Stock.palletPose(u,t)
     if(Math.abs(z-Stock.mergeZ)<.1&&x>68&&x<nearest){nearest=x;selected=u}
   }
 }
 if(follow){
   const z=Stock.mergeZ
   if(g.d>0||t>=f.close+2){
     const x=88.44+Math.min(g.d,13)
     cam.position.set(Math.min(100.5,x-1.15),5.812,z-14.258)
     cam.lookAt(x,1.19,z)
   }else if(g.bridge<1||!selected){
     cam.position.set(76.69,2.247,z+.49)
     cam.lookAt(83,1.48,z)
   }else{
     const x=T.MathUtils.clamp(nearest-3.821,65.43,85.18)
     cam.position.set(x,2.269,z+.966)
     cam.lookAt(nearest,1.48,z)
   }
   document.querySelector('#zone').textContent='Halle A    /    WA 19'
   document.querySelector('#place').textContent='LKW-Verladung'
 }
 document.querySelector('#bill').textContent='WA 19   /   TOUR '+String(f.number).padStart(4,'0')
 phaseLabel.textContent=g.bridge===1&&selected?'Verladung · '+selected.order.id:g.state
 routeLabel.textContent=f.loaded+' von '+f.booked+' Ladeeinheiten verladen    ·    '+f.orders+' Aufträge'
 document.querySelector('#unit').textContent=station.departures+' Touren abgefahren    ·    '+station.orders+' Aufträge ausgefahren'
 meter.style.width=100*f.loaded/Math.max(1,f.booked)+'%'
 document.querySelector('#swap').textContent=''
 pin.hidden=true;chips.forEach(el=>el.hidden=true)
}
function focusFreight(){
 const t=inventory.time
 if(freight.mode==='shipping')return shippingView(t)
 if(freight.waiting){
   const manual=freight.waiting==='container'
   const wrap=freight.waiting==='wrap'
   const yard=freight.waiting==='yard'
   const next=yard?inventory.yard.load:inventory.lanes.find(l=>l.manual===manual&&(wrap?l.output&&t-l.output.out<31:l.incoming&&!l.incoming.rma))
   if(!next){
     const l=freight.u.l
     subject.set(-72,1,l.z-2.25)
     if(follow){cam.position.set(-68,2.419,l.z+1.394);cam.lookAt(-76,1.183,l.z-2.25)}
     if(wrap&&follow){subject.set(Stock.wrapperX,1.312,l.z+2.25);cam.position.set(45.671,2.461,l.z+5.118);cam.lookAt(subject)}
     document.querySelector('#bill').textContent=wrap?'H01 – H03  /  Folienwickler':manual?'WE 16 – 18  /  Seefracht':'WE 13 – 15  /  LKW'
     phaseLabel.textContent=wrap?'Warten auf Vollpalette':manual?'Warten auf Leerpalette':'Warten auf Nachschubauftrag'
     if(follow){
       document.querySelector('#zone').textContent=yard?'Westhof   /   R01':wrap?'Halle A   /   H01 – H03':'Halle A   /   Wareneingang'
       document.querySelector('#place').textContent=yard?'Retouren':wrap?'Folienwickler':manual?'Seefracht':'LKW-Entladung'
     }
     routeLabel.textContent='Nächsten Auftrag automatisch verfolgen'
     document.querySelector('#unit').textContent='V    Zeitraffer'
     document.querySelector('#swap').textContent=''
     if(yard){
       subject.set(-88,1.34,RMA)
       if(follow){cam.position.set(-93,5.21,58);cam.lookAt(-109,1.14,49)}
       document.querySelector('#bill').textContent='R01   /   Retourenannahme'
       phaseLabel.textContent='Nächste Anlieferung erwartet'
     }
     pin.hidden=true;meter.style.width='0%';chips.forEach(el=>el.hidden=true)
     return
   }
   freight.u=yard?next:wrap?next.output:next.incoming;freight.waiting=null
 }
 if(freight.mode==='pallet'&&freight.u.returned){
   const next=Array.from(inventory.units).find(v=>!v.returned&&v.carrier===freight.u.carrier)
   if(next)freight.u=next
 }
 const {u,mode,part}=freight
 const l=u.l,p=Stock.palletPose(u,t),j=mode==='order'?3:part
 const item=mode!=='pallet'&&l.manual
 const done=mode==='pallet'&&l.manual?u.returned:u.trip?t>=u.trip.gone:u.delivered
 const a=item?Stock.casePose(u,t,j,p):p
 const [x,y,z]=a
 subject.set(x,y+(item?.16:mode==='pallet'&&l.manual&&t>u.out+26?.08:l.manual?.32:.65),z)
 if(follow&&!done){
   if(u.rma&&t-u.start<24.6){
     if(x< -81.94&&u.yard.open<.93){
       const a=lorry(u.yard.progress)
       const v=T.MathUtils.smoothstep(a.x,-142,-96)
       cam.position.set(a.x+8.7-v*17.5,6.67-v*1.32,a.z-15.45+v*2.71-3.7*Math.sin(v*PI))
     }else if(x< -76.43)cam.position.set(-76.17,2.143,z+.993)
     else if(x< -68.1)cam.position.set(x-2.52,2.45,z+3.011)
     else cam.position.set(-64.422,3.804,z-1.991)
   }else if(u.state==='get'||u.state==='put'){
     const direction=Math.sign(z-l.z)
     cam.position.set(x+2.86,Math.min(14,y+1.921),l.z-(direction||1)*.979)
   }else if(l.manual&&u.state==='input'&&t-u.start<27&&(!item||x>=-74)){
     cam.position.set(-68.347,2.451,l.z-.084)
   }else if(!l.manual&&!u.rma&&u.state==='input'&&t-u.start<16.75){
    if(x< -77.61)cam.position.set(-77.41,2.202,z+.984)
     else cam.position.set(x+.31,2.041,z+3.502)
   }else if(!l.manual&&t>=u.out+10&&t<u.out+32){
     cam.position.set(45.793,2.312,l.z+4.784)
   }else if(l.manual&&t>=u.out&&t<u.out+47.5&&(item||t<u.out+35)){
     const a=Stock.worker(u,t)
     cam.position.set(a.x+2.37,2.279,l.z+4.974)
     if(t-u.out<10&&x<a.x-3.8)cam.position.set(x+2.35,2.497,l.z+5.511)
     else if(t>=u.out+35)cam.position.x+=1.197
   }else if(mode==='pallet'&&l.manual&&t>u.out+35){
     cam.position.set(Math.max(-78.43,x-1.811),1.291,z+1.39)
   }else if(x>=76&&u.trip){
     if(t>=u.trip.close)cam.position.set(90.583+Math.min(12,gate(u.trip,t).d*.62),5.742,Stock.mergeZ-14.35)
     else cam.position.set(Math.max(73.11,x-3.41),2.345,z+.798)
   }else if(Math.abs(x)>76)cam.position.set(Math.sign(x)*78.34,2.394,z+.93)
   else cam.position.set(x+2.313,y+2.063,z+2.281)
   if(item&&t>=u.out+10&&t<u.out+47.5){
     const a=Stock.worker(u,t)
     cam.lookAt(a.x+(t>=u.out+35?1.22:0),1.095,l.z+3.401)
   }else cam.lookAt(subject)
 }
 const label=mode==='pallet'?'Palette':mode==='case'?'Artikel':'Auftrag'
 if(follow){
   document.querySelector('#zone').textContent='Halle A    /    '+l.name
   document.querySelector('#place').textContent=u.rma&&t-u.start<24.6?'R01 · Retouren':l.manual?'Manuelles Lager':'SSI Exyz'
 }
 document.querySelector('#bill').textContent=label+'   /   '+u.carrier+'   /   '+(u.order?.id||u.restock||'Bestand')
 const empty=mode==='pallet'&&l.manual&&t>u.out+32.4
 phaseLabel.textContent=done?'Ziel erreicht':u.trip&&!empty&&t>=u.sent?(t>=u.trip.close?gate(u.trip,t).state:'Verladen · Tour '+u.trip.number):empty?'Leerpalette → Containerentladung':item&&t>=u.go?'Sammelstrecke → WA 19':Stock.status(u,t)
 const count=l.slots.filter(s=>s.u?.state==='stock'&&s.u.sku===u.sku).length
 routeLabel.textContent=(u.rma?'R01':'WE '+(13+l.i))+'   →   '+l.name+'   →   '+(empty?'WE '+(l.i+13):'WA 19')+'     ·     '+l.queue.length+' Aufträge offen'
 document.querySelector('#unit').textContent=u.code+'   ·   '+count+' PL verfügbar   ·   '+(l.incoming?.restock||'Kein offener Nachschub')
 if(u.trip&&!empty&&t>=u.go)document.querySelector('#unit').textContent='WA 19   ·   Tour '+u.trip.number+'   ·   '+u.trip.loaded+' / '+u.trip.booked+' Ladeeinheiten'
 document.querySelector('#swap').textContent=l.manual?'J   Artikel wechseln':''
 for(let n=0;n<3;n++){
   const el=chips[n]
   el.hidden=false;el.disabled=n===1&&!l.manual||n===2&&!u.order
   el.textContent=['Palette',l.manual?'Artikel '+(part+1)+' / 4':'Vollpalette','Auftrag'][n]
   el.classList.toggle('selected',n===['pallet','case','order'].indexOf(mode));el.classList.toggle('done',false)
   el.title='Ansicht wechseln'
 }
 meter.style.width=(done?100:u.state==='input'?12:u.state==='put'?26:u.state==='stock'?38:u.state==='get'?51:t<u.go?72:91)+'%'
 ndc.copy(subject).project(cam)
 pin.hidden=done||plan||ndc.z< -1||ndc.z>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1
 pin.style.left=((ndc.x+1)*50)+'%';pin.style.top=((1-ndc.y)*50)+'%'
 if(done&&follow)guideCamera(false)
}
function selectLoad(o){
 rideBot=false
 freight=null
 returnView=false
 tracked=o
 document.querySelector("#start").textContent="T   Verfolgung beenden";statusBox.hidden=false
 hud.hidden=false;setPlan(false);guideCamera(true)
 document.querySelector('#bill').textContent=tracked.id+'   /   APS '+num(tracked.i+1)+'   /   '+tracked.count+' Artikel'
 tracked.parts=Array.from({length:o.count},(_,j)=>F.order(o.i,o.first+j))
 const path=[]
 for(let t=tracked.start;t<tracked.end;t+=.35){
  const [x,,z]=F.articlePose(tracked,t);path.push([x,z])
 }
 tracked.path=path
 tracked.back=[]
 for(let t=F.releaseTime;t<F.emptyEnd(tracked.i);t+=.25){
  const [x,,z]=F.totePose(tracked,t);tracked.back.push([x,z])
 }
}
function watch(route=0){
 // Only switch observation targets. Never seek or rewind the plant clock.
 if(route===6){
   const r=orders.filter(r=>r.bin.visible&&r.age>=F.releaseTime)
     .sort((a,b)=>Math.abs(a.age-F.splitAt(a.i)+2)-Math.abs(b.age-F.splitAt(b.i)+2))[0]
   if(r){selectLoad(r.o);returnView=true}
   return
 }
 if(route===5){
   const running=orders.filter(r=>r.cart.visible&&r.seal<9.5&&r.age>r.o.packAt)
   const score=r=>Math.abs(6.9-r.seal)+(r.o.id===tracked?.id?5:0)
   running.sort((a,b)=>score(a)-score(b))
   if(running.length)selectLoad(running[0].o)
   return
 }
 if(route===4){
   const age=r=>transit.vehicles[r.o.bot].clock-r.o.at
   const ready=orders.filter(r=>r.o&&age(r)>-2.2&&age(r)<.29)
   ready.sort((a,b)=>Math.abs(age(a)+.55)-Math.abs(age(b)+.55))
   if(ready.length){selectLoad(ready[0].o);rideBot=true}
   return
 }
 const atPick=route===3
 const candidates=orders.filter(({o,age})=>o&&(atPick?
    o.count>1&&age>=14&&age<26:
    age>=o.start&&age<F.fillAt(o.i)&&(!route||(route===1?o.pallet:!o.pallet))))
 const score=({o,age})=>atPick?Math.abs(24-age)+o.part*3-(o.count-2)*2+(o.id===tracked?.id?30:0):
    Math.abs(age-o.start-3)+o.part*2-o.count
 candidates.sort((a,b)=>score(a)-score(b))
 if(candidates.length)selectLoad(candidates[0].o)
}
chips.forEach((button,j)=>button.onclick=()=>{
 if(freight){
   if(j===1&&freight.mode==='case')freight.part=(freight.part+1)%4
   freight.mode=['pallet','case','order'][j]
   guideCamera(true)
   return
 }
 if(!tracked||j>=tracked.count)return
 const o=tracked.parts[j],row=orders[o.i*F.poolSize+F.mod(o.n,F.poolSize)]
 if(row.o.n===o.n&&row.sku.visible)selectLoad(row.o)
})
function paintParts(o){
 for(let j=0;j<chips.length;j++){
  const el=chips[j],part=o.parts[j]
  el.hidden=!part
  if(!part)continue
  const t=transferAge(part,fleetTime),done=t>=F.releaseTime
  const state=t<part.start?'Avisiert':t<F.putTime?'Zulauf':t<F.fetchTime?'Im Fach':t<16.2?'Transport':t<26?'An der APS':t<F.dropTime?'Im Griff':!done?'Abwurf':t<part.end?'Im Karton':'Verladen'
  const text='Art. '+part.article+'\n'+state
  if(el.textContent===text&&el.current===o.n)continue
  el.textContent=text;el.current=o.n
  el.classList.toggle('done',done);el.classList.toggle('selected',j===o.part)
  el.disabled=t<part.start||t>=part.end
  el.title='Artikel '+part.article+' aus Behälter B-'+part.unit+' verfolgen'
 }
}
function stopWatch(){
 rideBot=false
 freight=null
 guideCamera(false);tracked=null;rate=1;paused=false;returnView=false
 document.querySelector("#start").textContent="T   Auftrag verfolgen";statusBox.hidden=true;pin.hidden=true
}
function focusLoad(){
 const o=tracked,t=transferAge(o,fleetTime)
 const robotTime=transit.vehicles[o.bot].clock-o.at
 if(rideBot&&(robotTime>22.15||returnView))rideBot=false
 if(returnView&&t>=F.emptyEnd(o.i)){
   const next=F.nextJob(o),row=orders[next.i*F.poolSize+F.mod(next.n,F.poolSize)]
   if(row.o.n===next.n&&row.sku.visible){selectLoad(row.o);focusLoad();return}
   returnView=false
 }
 const empty=returnView&&t>=F.releaseTime
 const [x,y,z]=empty?F.totePose(o,t):F.articlePose(o,Math.min(t,o.end))
 subject.set(x,y,z)
 if(!follow)return
 let eye=[x+1.86,y+1.43,z+2.29]
 let aim=subject
 if(rideBot){
   const vehicle=bots[o.bot]
   subject.copy(vehicle.position).y=.448
   if(robotTime<6.25){
     const wide=1-ease(robotTime,3.08,4.49)
     cam.position.set(o.x+1.584+1.611*wide,1.049+1.554*wide,-2.22)
     cam.lookAt(o.x+.66*wide,.502,-3.52-1.108*wide+Math.max(0,subject.z+3.52))
     return
   }
   if(robotTime>=14.46){
     const wide=ease(robotTime,17.26,18.74)
     cam.position.set(o.sx+1.676+1.575*wide,1.032+1.611*wide,Math.min(10.245,subject.z-1.229))
     cam.lookAt(o.sx+.789*wide,.525,Math.min(11.42,subject.z)+1.228*wide)
     return
   }
 }
 if(empty){
  if(t<31.22)eye=[o.sx+.14,2.537,18.117]
  else if(t>F.emptyEnd(o.i)-3.3)eye=[F.fillX+1.101,5.207,F.inlet(F.nextLane(o.i))+1.219]
  else if(x< -77.4)eye=[-77.11,2.17,z+.84]
  else if(t<34.5)eye=[x-1.91,y+1.53,z-1.45]
  else eye=[x+1.403,y+1.332,z-2.06]
 }else if(t<F.fillAt(o.i)+.74&&t+o.at>o.receipt-7){
  eye=[F.fillX+1.11,5.194,F.inlet(o.i)+1.286]
  aim=subject.clone().lerp(new T.Vector3(F.fillX,4.02,F.dockZ(o.i)+.81),.64)
 }else if(t< -36-F.dwellCycle){
  if(x< -78)eye=[-77.55,2.01,z+.83]
  else if(z< -56.5)eye=[x+1.53,y+1.7,-61.31]
  else eye=[x+1.86,y+1.48,z+2.33]
 }else if(t< -28.4-F.dwellCycle)eye=[x+.91,Math.max(y+1.38,5.83),-58.22]
 else if(t< -1.4)eye=[o.x-.39,o.top+.414,z+1.171-.936*ease(x-o.x,0,1.35)]
 else if(t<3.42)eye=[o.x+1.24,y+1.01,z+2.66]
 else if(t<6.46)eye=[o.x-1.68,.804,z+1.09]
 else if(t<14.47)eye=[x-1.58,.948,z-1.586]
 else if(t<18.8)eye=[o.sx+1.43,.932,10.445]
 else if(t<19.75)eye=[x+1.76,y+1.181,z-2.512]
 else if(t<23.97)eye=[o.sx-.98,2.511,z-1.675]
 else if(t<29.93+o.lag){
   eye=[o.sx+1.56,2.079,21.626]
   aim=subject.clone().lerp(new T.Vector3(o.sx+.349,1.324,20.879),.76)
 }
 else if(t<35.23+o.lag)eye=[o.sx-2.736,y+1.277,21.456]
 else if(t<o.packAt)eye=[x+.593,y+2.09,z+1.351]
 else if(t<o.packAt+22.8+o.ticket.delay){
   const window=ease(z,32.6,35.9)-ease(z,36.25,37.99)
   eye=[mix(x+1.953,o.pack+1.337,window),mix(y+1.64,1.606,window),z+mix(.799,-.887,window)]
   aim=subject.clone().lerp(new T.Vector3(o.pack-.285,1.436,36),window)
 }
 else if(t<o.sortAt)eye=[x-.97,y+1.385,z+1.994]
 else if(o.pallet&&t<o.loadedAt+10)eye=t<o.gripAt-.21?[x+1.827,y+1.45,z+.882]:[o.cell-2.404,3.792,42.054]
 else if(x>=77)eye=[78.79,1.982,z+.68]
 else eye=[x-1.726,y+1.305,z+1.644]
 cam.position.set(...eye);cam.lookAt(aim)
}
function showProgress(){
 simLabel.textContent=paused?'Pause':transit.backpressure?'Rückstau':rate+'×'
 const stopLabel=document.querySelector('#yielding')
 const id=follow||deck?-1:transit.vehicles.findIndex(a=>a.blocked)
 stopLabel.hidden=id<0
 if(id>=0)stopLabel.textContent='FastBot '+(201+id)+'  ·  '+(transit.backpressure?'Übergabe blockiert':transit.vehicles[id].rate<.01?'Wartet auf freien Weg':'Bremst')
 if(freight)return
 if(!tracked)return
 const o=tracked,t=transferAge(o,fleetTime),finished=t>=o.end
 const progress=F.clamp((t-o.start+12*o.part)/(o.end-o.start+12*o.part))
 paintParts(o)
 const empty=returnView&&t>=F.releaseTime
 phaseLabel.textContent=empty?F.returnPhase(o,t):finished?'Verladung abgeschlossen':F.milestone(o,t)
 if(rideBot){
   const f=transit.vehicles[o.bot].clock-o.at
   phaseLabel.textContent='FastBot '+(201+o.bot)+' · '+(f<3.35?'Einfahrbogen':f<5.24?'Übernahme':f<15.5?'Transport':f<17?'Abgabe':'Ausfahrbogen')
 }
 document.querySelector('#swap').textContent=returnView?'B  Artikel':t<F.emptyEnd(o.i)?'B  Leergut':''
 meter.style.width=progress*100+'%'
 const gate=o.door===25?'09':o.door===35?'10':'11'
 routeLabel.textContent='WE 0'+(3+o.i%3)+'   →   Pack '+num(1+o.i%6)+'   →   WA '+gate+'    ·    '+Math.floor(progress*100)+' %'
 if(follow){
  document.querySelector('#zone').textContent='Auftragsverfolgung'
  document.querySelector('#place').textContent=empty?'Leerbehälter':finished?'Versand':t<26?'Lagerbehälter':t<F.releaseTime?'Artikelübergabe':o.pallet&&t>o.gripAt+3.5?'Versandpalette':'Versandkarton'
 }
 const returnStatus=t<F.releaseTime?'':t<F.emptyEnd(o.i)?'   ·   Behälter im Rücklauf':'   ·   Behälter wiederbefüllt'
 const unit=t<26?'Behälter B-'+o.unit:t<F.releaseTime?'Artikel '+o.article:'Karton K'+o.id.slice(2)
 document.querySelector('#unit').textContent=empty?'Behälter B-'+o.unit+'   ·   nächster Artikel '+F.nextJob(o).article:t<F.fillAt(o.i)?'Palette WE 0'+(3+o.i%3)+'   ·   Pos. '+(o.unitIndex+1)+' / 48   →   B-'+o.unit:unit+(returnView?'   ·   Leergut ab Pick':returnStatus)
 if(empty){
   routeLabel.textContent='APS '+num(o.i+1)+'   →   Leerkontrolle   →   WE 0'+(3+F.nextLane(o.i)%3)+'   →   Flexi'
   meter.style.width=100*F.clamp((t-F.releaseTime)/(F.emptyEnd(o.i)-F.releaseTime))+'%'
 }
 if(follow&&t<F.fillAt(o.i))document.querySelector('#place').textContent='Wareneingang'
 ndc.copy(subject).project(cam)
 pin.hidden=finished||plan||ndc.z< -1||ndc.z>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1
 pin.style.left=((ndc.x+1)*50)+'%';pin.style.top=((1-ndc.y)*50)+'%'
 if(finished&&t>=o.end+4)guideCamera(false)
}
function flowMap(){
 if(freight?.mode==='shipping'){map.fillStyle='#ffdc18';map.fillRect(60,109.871,34,2.258);return}
 if(freight){
   const {l}=freight.u
   map.strokeStyle='#53ebd6';map.lineWidth=1.23;map.beginPath()
   const pickX=l.manual?Stock.pickX(freight.u):38
   for(const [x,z] of [...(freight.u.rma?[[-80,RMA],[-67.75,RMA],[-67.75,l.z-2.25]]:[[-80,l.z-2.25]]),[-52,l.z-2.25],[-52,l.z],[26,l.z],[26,l.z+2.25],[pickX,l.z+2.25],[pickX,Stock.stageZ(l)],[60,Stock.stageZ(l)],[60,111],[80,111]])map.lineTo(x,z)
   if(l.manual){
     map.stroke();map.strokeStyle='#ffcf1f';map.beginPath()
     map.moveTo(pickX,l.z+2.25);map.lineTo(-70,l.z+2.25);map.lineTo(-70,l.z-2.25)
   }
   map.stroke();map.beginPath();map.arc(subject.x,subject.z,2.3,0,2*PI);map.fillStyle='#ffdd44';map.fill()
   return
 }
 if(!tracked)return
 map.lineWidth=.68;map.strokeStyle='#5cf2dd';map.beginPath()
 tracked.path.forEach(([x,z],i)=>i?map.lineTo(x,z):map.moveTo(x,z));map.stroke()
 const t=fleetTime-tracked.at
 if(tracked.back&&t>=F.releaseTime&&t<F.emptyEnd(tracked.i)){
    map.strokeStyle='#ffe910';map.beginPath()
    tracked.back.forEach(([x,z],i)=>i?map.lineTo(x,z):map.moveTo(x,z));map.stroke()
    const [x,,z]=F.totePose(tracked,t)
    map.beginPath();map.arc(x,z,1.42,0,2*PI);map.fillStyle='#ffe910';map.fill()
 }
 map.beginPath();map.arc(subject.x,subject.z,2.05,0,2*PI);map.fillStyle='#23fcd4';map.fill()
}

for(const m of [slab.material,paint,palletWood,steel,binMat,paperMat,timber,labelMat,casing,tyre,enamel,stripeMat])daylight(m)
finishes({slab:slab.material,steel,paperMat,timber,palletWood,casing,binMat,paint,tyre})
const inventory=new Stock.Inventory()
const wing=buildWing(inventory,{T,scene,daylight,employee,box,tube,glow,group,fence,rail,pallet,carton,line,solid,sign,logoPlate,openDock,truck,routeBed,plane,lineMonitor,shadow,post,range:v=>range=v,
 D,W,Y,K,S,B,red,round,cube,paint,paperMat,labelMat,rand})
assemble()
let ultra=true,deck=false,keys={},yaw,pitch,steps=0,drag=false
const spots=[
 [-5.55,-16.756,-1.451,.072], [6.8,8.04,.89,.098], [3.79,22.034,.542,-.544],
 [-63,-9,1.214,-.021],[60.8,30,-1.351,-.05],
 [28.958,45.435,-.226,.071],[-48.6,10.7,2.96,-.223],[-.148,52.66,-2.293,-.045],
 [28,9.22,1.166,-.195],[-21,37.45,-.914,.139],
 [29.57,72.441,1.689,.142],[40.071,123.993,1.098,-.21],[56.684,110.11,-1.856,-.117],[-99.22,66.51,-1.195,-.491]
]
function ground(x,z){
 if(x< -80)return 4.61
 if(deck&&z>=8.46&&z<=10.74&&x>=-54&&x<=64.2)return Math.min(5.6,(64.2-x)*5.6/10.2)
 if(z>21.156&&z<22.51&&stations.some(a=>Math.abs(x-a)<2.33))return .157
 return 0
}
let plan=false,helpTimer
const hud=document.querySelector("#hud"),hint=document.querySelector("#hint")
let highView=false,closeView=false
let logistics=false
function visit(i){
 guideCamera(false)
 logistics=i===7&&!logistics
 closeView=i===2&&!closeView
 highView=i===8&&!highView
 let target=spots[i]
 if(i===7&&!logistics)target=[15.72,58.44,PI,.113]
 if(i===8&&!highView)target=[-52.343,10.215,-2.048,-.234]
 if(i===2&&!closeView)target=[-18.097,24.551,.354,-.078]
 const [x,z,a,b]=target
 setPlan(false);deck=i===8
 cam.position.set(x,ground(x,z)+1.67,z);yaw=a;pitch=b;steps=0
}
visit(1)
const el=r.domElement,map=document.querySelector('#map').getContext('2d')
function setPlan(show){
 plan=show;keys={};drag=false
 hud.classList.toggle('expanded',plan)
 if(show){
  hud.hidden=false
  if(document.pointerLockElement)document.exitPointerLock()
 }
}
for(let j=0;j<spots.length;j++)document.querySelector('#dest'+j).onclick=()=>visit(j)
function toggleWatch(){if(tracked||freight)stopWatch();else watch(1)}
document.querySelector('#pallet').onclick=()=>observeFreight('pallet')
document.querySelector('#case').onclick=()=>observeFreight('case')
document.querySelector('#dispatch').onclick=()=>observeFreight('order')
document.querySelector('#truck').onclick=()=>observeFreight('truck')
document.querySelector('#wrap').onclick=()=>observeFreight('wrap')
document.querySelector('#rma').onclick=()=>observeFreight('yard')
document.querySelector('#shipping').onclick=()=>observeFreight('shipping')
document.querySelector('#apron').onclick=()=>visit(13)
document.querySelector('#container').onclick=()=>observeFreight('container')
document.querySelector('#reuse').onclick=()=>watch(6)
document.querySelector('#start').onclick=toggleWatch
document.querySelector('#pickNow').onclick=()=>watch(3)
document.querySelector('#ride').onclick=()=>watch(4)
document.querySelector('#lids').onclick=()=>watch(5)
const sound=hallSound(document.querySelector('#sound'))
onkeydown=e=>{
 keys[e.code]=true
 if(e.repeat)return
 if(e.code==='KeyT')toggleWatch()
 if(e.code==='KeyP')watch(3)
 if(e.code==='KeyR')watch(4)
 if(e.code==='KeyL')watch(5)
 if(e.code==='KeyX')visit(10)
 if(e.code==='KeyC')visit(11)
 if(e.code==='KeyU')visit(12)
 if(e.code==='KeyI')observeFreight('pallet')
 if(e.code==='KeyJ'){
   if(freight?.mode!=='shipping'&&freight?.u.l.manual&&!freight.u.delivered)chips[1].onclick()
   else observeFreight('case')
 }
 if(e.code==='KeyO')observeFreight('order')
 if(e.code==='KeyE')observeFreight('truck')
 if(e.code==='KeyY')observeFreight('wrap')
 if(e.code==='F2'||e.code==='F3'){e.preventDefault();if(e.code==='F2')observeFreight('yard');else visit(13)}
 if(e.code==='F4'&&!e.altKey){e.preventDefault();observeFreight('shipping')}
 if(e.code==='KeyZ')sound.toggle()
 if(e.code==='KeyK')observeFreight('container')
 if(e.code==='KeyG'&&(tracked||freight))guideCamera(!follow)
 if(e.code==='KeyB'){
  if(!tracked||!returnView&&fleetTime>=tracked.at+F.emptyEnd(tracked.i))watch(6)
  else{ returnView=!returnView;guideCamera(true) }
 }
 if(e.code==='KeyN')watch(tracked?.pallet?2:1)
 if(e.code==='KeyV')rate=rate===1?3:rate===3?8:1
 if(e.code==='Space'){e.preventDefault();paused=!paused}
 if(follow&&['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code))guideCamera(false)
 if(/^Digit[0-9]$/.test(e.code))visit((+e.code[5]+9)%10)
 if(e.code==='KeyM')setPlan(!plan)
 if(e.code==='Escape')setPlan(false)
 if(e.code==='KeyH'&&plan)setPlan(false)
 if(e.code==='KeyH')hud.hidden=!hud.hidden
 if(e.code==='KeyQ'){ultra=!ultra;onresize();document.querySelector('#mode').textContent=ultra?'Ultra':'Flüssig'}
 if(e.code==='KeyF')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false}
function dragHelp(){hint.textContent='Ziehen oder mit Pfeiltasten umsehen'}
el.onmousedown=()=>{
 if(plan){setPlan(false);return}
 if(follow)guideCamera(false)
 drag=true
 try{if(!el.requestPointerLock)return dragHelp();el.requestPointerLock()?.catch(dragHelp)}catch{dragHelp()}
}
onmouseup=()=>drag=false
document.onpointerlockerror=dragHelp
document.onpointerlockchange=()=>{
 clearTimeout(helpTimer)
 const active=!!document.pointerLockElement
 document.body.classList.remove('play')
 hint.textContent=active?'Esc gibt die Maus frei':'Klicken zum Umsehen'
 if(active)helpTimer=setTimeout(()=>document.body.classList.add('play'),3600)
}
onmousemove=e=>{if(!plan&&(document.pointerLockElement||drag)){yaw-=e.movementX*.002;pitch-=e.movementY*.002}}
onresize=()=>{
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 r.setPixelRatio(ultra?Math.max(1,Math.min(devicePixelRatio,2880/innerWidth)):Math.min(.85,1600/innerWidth));r.setSize(innerWidth,innerHeight)
 const {width:w,height:h}=el
 uniforms.px.value.set(1/w,1/h);uniforms.aspect.value=cam.aspect
 target.setSize(w,h);const quality=ultra?.72:.5;occlusion.setSize(Math.round(w*quality),Math.round(h*quality))
}
onresize()
function free(x,z){
 if(cam.position.x< -80)return x>=-117.98&&x<=-80.64&&z>=66.43&&z<=67.77
 if(Math.abs(x)>78.19||z< -62.38||z>158.38)return false
 if(deck)return z>=8.73&&z<=10.47&&x>=-53.76
 if(x>54&&x<64.2&&z>8.24&&z<10.96&&!(x>63.63&&z>=8.73&&z<=10.47))return false
 // A bot may have stopped at the stored camera position during a follow
 // shot. In that case, allow steps away from it but never towards it.
 if(z>=-6.78&&z<=14.7&&bots.some(({position:p})=>{
   const gap=Math.hypot(p.x-x,p.z-z)
   return gap<.758&&gap<=Math.hypot(p.x-cam.position.x,p.z-cam.position.z)
 }))return false
 return !blocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.21&&Math.abs(z-b)<d/2+.21)
}
function move(dt){
 if(plan||follow)keys={}
 let a=+!!keys.KeyD-!!keys.KeyA,b=+!!keys.KeyW-!!keys.KeyS
 yaw+=dt*1.55*(+!!keys.ArrowLeft-!!keys.ArrowRight)
 pitch=T.MathUtils.clamp(pitch+dt*(+!!keys.ArrowUp-!!keys.ArrowDown),-1.42,1.42)
 let speed=dt*(keys.ShiftLeft||keys.ShiftRight?8:3.37)/Math.max(1,Math.hypot(a,b))
 let p=cam.position,dx=speed*(a*Math.cos(yaw)-b*Math.sin(yaw)),dz=-speed*(b*Math.cos(yaw)+a*Math.sin(yaw))
 const pieces=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.118))
 const sx=p.x,sz=p.z
 for(let i=0;i<pieces;i++){
  if(free(p.x+dx/pieces,p.z))p.x+=dx/pieces
  if(free(p.x,p.z+dz/pieces))p.z+=dz/pieces
 }
 steps+=Math.hypot(sx-p.x,sz-p.z)*3.3

 if(p.x>=64.2)deck=false
 else if(p.x>63.63&&p.z>=8.73&&p.z<=10.47)deck=true
 p.y=1.67+Math.sin(steps)*.016+ground(p.x,p.z)
 cam.rotation.set(pitch,yaw,0,'YXZ')
 let id=p.y>2.05?8:p.x< -57?3:p.x>57?4:p.z< -1?0:p.z>=10&&p.z<16&&p.x< -43?6:p.z<11?1:p.z<24.9?2:p.z>49&&Math.abs(p.x)<23?7:p.z<31||Math.abs(p.x)<24?9:5
 if(p.z>=63)id=p.x>53?12:p.z<111?10:11
 if(p.x< -80)id=13
 document.querySelector('#zone').textContent='Halle A    /    Zone '+num(id+1)
 document.querySelector('#place').textContent=['SSI Flexi','FastBots','Advanced Pick Station','Wareneingang','Versand','Palettierung','Ladestationen','Leitstand','Besuchergalerie','Sortierung','SSI Exyz','Manuelles Lager','Versand · WA 19','Besuchersteg · Westhof'][id]
 map.clearRect(0,0,640,504);map.save();map.translate(320,252);map.scale(2.125,2.125);map.translate(0,-48)
 map.fillStyle='#63717e'
 for(let [x,z,w,d] of blocks)map.fillRect(x-w/2,z-d/2,w,d)
 map.strokeStyle='#acc4d4';map.lineWidth=.6;map.strokeRect(-80,-63,160,222)
 map.fillStyle='#bfc9ce';map.fillRect(-54,8.46,118,2.28)
 map.fillStyle='#fff';map.font='bold 5px Arial'
 spots.forEach(([x,z],i)=>map.fillText(i<10?(i+1)%10:i===13?'F3':'XCU'[i-10],x+1,z))
 flowMap()
 map.translate(p.x,p.z);map.rotate(-yaw);map.fillStyle='#ffea00';map.beginPath();map.moveTo(0,-4.52);map.lineTo(3.08,3.12);map.lineTo(0,1.85);map.lineTo(-3.08,3.12);map.fill();map.restore()
}
let last=performance.now(),time=10.86
function frame(now){
 let dt=Math.min(.08,(now-last)/1000);last=now;time+=dt
 const visitor=!follow&&!deck&&cam.position.z>-7&&cam.position.z<15?cam.position:null
 inventory.advance(paused?0:dt*rate);wing.update();control.update(inventory)
 advanceFleet(paused?0:dt*rate,visitor);updateOrders(fleetTime)
 move(dt)
 if(tracked)focusLoad()
 if(freight)focusFreight()
 animate(fleetTime);draw();showProgress()
 sound.frame(cam,bots,transit,inventory,fleetTime,steps,paused,follow,!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD))
 requestAnimationFrame(frame)
}
fleetUpdates.forEach(fn=>fn(fleetTime));frame(last)



