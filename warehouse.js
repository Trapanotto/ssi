// First, so that every sign is already painted in the chosen language.
import * as English from './english.js'
import {buildDocks,dockParts,bands} from './docks.js'
import {buildArticles} from './articles.js'
import * as F from './flow.js'
import {makeCrew,reel} from './crew.js'
import {counterbalance,machine} from './machines.js'
import {palletizer,toolDepth} from './palletizer.js'
import {finishes,surface} from './surfaces.js'
import {texturesReady,useCard,fillGaps,textureJobs,inTurns,postpone,later,due} from './parcel.js'
import {probes,stations as probePoints,photograph,detailTexture,skyLight,announcePhoto,applyFinish,finishOf} from './lighting.js'
import {createPost} from './post.js'
import {apple,hurry,paceLinks,plainCanvas} from './links.js'
import {oneForAll,unify,atlasOf,rehearsal} from './shaders.js'
import {hallSound} from './acoustics.js'
import * as T from 'three'
import {Transit} from './transit.js'
import * as Stock from './stock.js'
import {lorry,returnTimes,RMA} from './yard.js'
import {NORTH,southDocks,LOFT,hall,yard,fireWall,room as loftSpace,nextSeed} from './plan.js'
import {gate} from './outbound.js'
import {paintSky,skyCube,buildLandscape,growSpray,haze} from './landscape.js'
import {day,times,applyTime,lampsGLSL,lampSide,buildWeather} from './daytime.js'
import {operations} from './operations.js'
import {picture,stopwatch,levels,handheld,weak,settledGovernor,remember,alive} from './quality.js'
import {noiseGLSL} from './landscape.js'
import {buildControlRoom} from './leitstand.js'
import {buildWing} from './wing.js'
import {buildNightlights} from './nightlights.js'
import {buildSupport,buildWear} from './support.js'
import {createGoods} from './goods.js'
import {buildExtras} from './extras.js'
import {buildReachTruck,places} from './reachtruck.js'
import {buildAmadeus,buildStackers} from './amadeus.js'
import {buildPickCell} from './pickcell.js'
import {buildMobileRacks} from './mobilerack.js'
import {buildWasher} from './washer.js'
import {buildInsight,stationFigures} from './insight.js'
import {buildBaler} from './baler.js'
import {buildLongGoods} from './longgoods.js'
import {buildRide} from './ride.js'
import {buildFreezer} from './freezer.js'
import {buildHeavyLift} from './heavylift.js'
import {buildTraining} from './training.js'
import {buildOperate} from './operate.js'
import {buildRouteTrain} from './routetrain.js'
import {leg as trainLeg} from './ancillary.js'
import {buildCarrier} from './carrier.js'
import {buildTour} from './tour.js'
import {streamKey,streamSheet} from './flowmap.js'
import {buildWaySigns} from './waysigns.js'
import {Fair,photoSize,readLink,slug,writeLink} from './show.js'
import {Journey,Parcel,Carton,Joined,buildJourney} from './journey.js'
import {Cockpit,Shift,buildCockpit,paintWall} from './cockpit.js'
import {buildService,oval as ovalWay} from './service.js'
import {buildAnnex} from './annex.js'
import {buildSouth} from './south.js'
import {buildAutoStore} from './autostore.js'
import {buildPutWall} from './putwall.js'
import {buildRelief} from './relief.js'
import {buildTotes,colours as tourColours} from './totes.js'
import {buildTours} from './tours.js'
import {buildDepal} from './depal.js'
import {buildEmpties} from './empties.js'
import {createPrints} from './prints.js'
import {createGather} from './gather.js'
import {look,sees,walled,away as away3} from './sight.js'
import {closerS,merged,wallZ,highY,full as overHall} from './packline.js'
import {fromZ,gapZ,joinS,readX,tourOf} from './spur.js'
import {climb,down as liftAt,fromZ as crossFrom,upY,place as toWall,leave as wallEnd,joinS as wallJoin,tourOf as wallTour} from './combine.js'
import {stays} from './transfer.js'
import {labelOf} from './cartons.js'
import {tours as parcelTours,docks as parcelDocks} from './sorter.js'
import {createFlat} from './flat.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

import {buildStone} from './stone.js'
import {createDraft} from './draft.js'
import logo from './logo.json'
// The last pass is one flat picture: multisampling the canvas would only take memory.
if(apple())plainCanvas()
const r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'}), scene=new T.Scene(),cam=new T.PerspectiveCamera(64,1,.133,286)
document.body.append(r.domElement)
weak(r.getContext?.());useCard(r);postpone()
paceLinks(r.getContext?.(),apple()?5:10)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
// A browser, that is: neither a test nor a picture calculated without a page.
const live=!!r.getContext&&!globalThis.studioImage
if(live)r.debug.checkShaderErrors=false
if(live)growSpray()
cam.layers.enable(1);const firstSky=paintSky(r,undefined,live);scene.fog=new T.FogExp2(haze,.0052)
// The sky lights the first picture. Probes captured in the finished building follow.
scene.environment=skyLight(r,firstSky,live)
const skyNow={value:null}
if(!live)scene.background=skyNow.value=skyCube(r,firstSky)
probes.envYard.value=probes.envRoom.value=scene.environment;probes.fineMap.value=detailTexture()
const skylight=new T.HemisphereLight(0xe3efff,0xa29589,.756)
scene.add(skylight)
// Multisampling averages before the tone curve. A sunlit pixel edge next to a dark
// machine would stay white, so colours are stored range-compressed until 'finish'.
const pack='gl_FragColor.rgb/=1.+.25*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));'
const unpack='vec3 unpack(vec3 c){float m=min(3.7,max(c.r,max(c.g,c.b)));return c/(1.-.25*m);}\n'
T.ShaderChunk.fog_fragment+='\n'+pack
for(const name of ['background','backgroundCube','equirect'])T.ShaderLib[name].fragmentShader=T.ShaderLib[name].fragmentShader.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+pack)
// Twelve filtered shadow taps. The five of the library leave a visible dot pattern. Weak devices keep them.
if(!weak())T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5[\s\S]*?\) \* 0\.2;/g,`shadow=0.;
 for(int i=0;i<12;i++)shadow+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,12,phi)*radius,shadowCoord.z));
 shadow/=12.;`)
let sun=new T.DirectionalLight(0xffd59b,7.68)
scene.add(sun,sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:105})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.017;sun.shadow.bias=-.00009;sun.shadow.radius=3.2
const PI=Math.PI,Y=0xffd000,D=0x35383f,K=0x15191f,W=0xe8e9e9,S=0xb6bdc4,B=0x3c576c,red=0xca311a
const ease=T.MathUtils.smoothstep,mix=T.MathUtils.lerp,sides=[-1,1],num=i=>String(i).padStart(2,'0')
let seed=31
function rand(){seed=nextSeed(seed);return seed/2147483647}
const steel=new T.MeshStandardMaterial({metalness:.66,roughness:.26}),paint=new T.MeshStandardMaterial({roughness:.42,metalness:.13}),lit=new T.MeshBasicMaterial()
hourly(lit,true)
const palletWood=new T.MeshStandardMaterial({roughness:.728}),largeCylinder=new T.CylinderGeometry(.5,.5,1,48)
const guardPane=new T.MeshStandardMaterial({color:0xcfe0e4,transparent:true,opacity:.13,depthWrite:false,roughness:.18,metalness:.05})
const emit=new T.MeshBasicMaterial({color:new T.Color(4,4,4)})
// Glazing: every pane differs a little, the sky fades from a bright warm horizon to
// a cooler blue, dust gathers at the lower edge and trees stand 90 m behind it.
const pane=new T.MeshBasicMaterial()
pane.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{solar:day.solar,night:day.night,paneSky:day.paneSky})
 s.vertexShader='varying vec3 paneAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npaneAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader='varying vec3 paneAt;uniform vec3 solar,paneSky;uniform float night;\n'+noiseGLSL+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 g=paneAt,look=g-cameraPosition;bool top=g.y>15.;bool side=abs(g.x)>79.;
  float along=side?g.z:g.x,depth=max(.02,abs(side?look.x:look.z));
  vec2 id=top?floor(vec2(g.x/1.77,(g.z+.5)/2.)):vec2(floor((along+1.)*.5),step(11.8,g.y));
  float kind=hash(id+vec2(3.7,9.1)),edge=top?fract((g.z+.5)/2.):fract((g.y-10.)/1.8);
  vec3 sky;
  if(top)sky=vec3(.90,.97,1.06)*2.75;
  else{
   float high=g.y+look.y/depth*90.,far=along+(side?look.z:look.x)/depth*90.;
   sky=mix(vec3(1.06,.96,.82),vec3(.80,.92,1.08),smoothstep(8.,120.,high))*mix(2.9,2.3,smoothstep(20.,160.,high));
   if(g.x*solar.x>79.&&night<.5)sky*=vec3(1.22,1.13,1.);
   float wood=6.+7.*vnoise(vec2(far*.045,2.))+3.*vnoise(vec2(far*.17,7.));
   sky=mix(vec3(.62,.68,.66),sky,smoothstep(wood-2.5,wood+2.5,high));
  }
  sky*=.86+.20*kind;sky=mix(sky,sky*vec3(.93,1.,.97),step(.72,fract(kind*7.3)));
  sky*=paneSky;
  // After dark the lit hall shows from the yard, and the panes mirror it faintly inside.
  if(night>.5){if(abs(cameraPosition.x)>80.)sky=vec3(1.25,1.18,1.02)*(.55+.35*kind);else sky+=vec3(.030,.031,.033)*(.6+.8*vnoise(vec2(along*.35,g.y*.8)));}
  float film=exp(-edge*7.)*(.5+.8*vnoise(vec2(along*1.7,g.y*2.)));
  outgoingLight=sky*(1.-.20*film)*(1.-.07*vnoise(vec2(along*.9,g.y*.35+g.z*.6)));
  #include <opaque_fragment>`)
}
// Welded wire mesh as one sheet. Its lines are filtered analytically: they thin out
// into an even veil with distance instead of flickering.
const wireMat=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.5,metalness:.2})
const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,1,.095),cyl=new T.CylinderGeometry(.5,.5,1,12),roller=new T.CylinderGeometry(.5,.5,1,22)
const glove=new RoundedBoxGeometry(1,1,1,3,.29)
const blobs=[],decals=[],smallParts=[],distant=[],batches=new Set(),drawers=new Map(),tmp=new T.Object3D(),blocks=[],updates=[],dynamic=[],cells=[],statics=[]
let cast=true,range=300
const tone=new T.Color(),shift=new T.Color(),fraction=v=>{const a=Math.sin(v)*43758.5453;return a-Math.floor(a)}
// Pallet building and control room are written in frames of their own. Inside one,
// static parts are placed on the site and moving groups hang on the root of the frame.
const north=new T.Group();north.position.z=NORTH;scene.add(north)
const loft=new T.Group();loft.position.set(0,...LOFT);scene.add(loft)
const upper=[]
let origin=scene,zone=0,raise=0
function enter(frame){origin=frame;zone=frame.position.z;raise=frame.position.y}
// Vehicles that are exchanged during operation, by door. Their first group is the trailer.
const rigs=new Map()
function group(x=0,y=0,z=0,p=scene){if(p===scene)p=origin;let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function box(x,y,z,w,h,d,c,p=scene,rz=0,geo=cube,m=c===S?steel:paint,rx=0,ry=0){
 if(p===scene||p===origin){p=scene;y+=raise;z+=zone}
 const mobile=p!==scene
 const gate=range===300&&p===scene&&Math.max(w,h,d)<5?(Math.min(w,h,d)<.051?35:73):range
 const wide=m.userData.cell||(m.userData.print?32:16),side=gate<230?wide:48,cx=mobile?0:Math.floor(x/side),cz=mobile?0:Math.floor(z/side)
 if(m===paperMat||m===palletWood){const k=.86+.26*fraction(x*12.9898+y*78.233+z*37.719+w*7.1);c=tone.set(c).multiply(shift.setRGB(k,k*(.985+.02*k),k*(.955+.05*k))).getHex()}
 // The colour of a label carries its number, one of 32. Parts of one carrier share it. A load that is drawn in two
 // places brings its own number, so that it looks the same in both.
 if(m===labelMat)c=0xffff00|8*(mobile?(p.no??p.id*7)%32:Math.floor(32*fraction(Math.round(x*1.6)*12.9898+Math.round(y*2.9)*78.233+Math.round(z*1.9)*37.719)))
 if(m===binMat&&geo===cube)geo=crate
 // Moving parts of one shape and material share a draw call whatever their range is: each looks at its own.
 // Found by numbers: a text put together for each part took longer than all the rest.
 const kind=geo.id*1048576+m.id,reach=mobile?!!m.userData.print&&gate<230:gate,spot=((cx+4096)*8192+cz+4096)*4+(cast?2:0)+(mobile?1:0)
 let near=drawers.get(kind);if(!near)drawers.set(kind,near=new Map())
 let drawer=near.get(reach);if(!drawer)near.set(reach,drawer=new Map())
 let b=drawer.get(spot);if(!b){b={mobile,geo,m,cast,range:gate,x,z,at:new Float32Array(64),color:[],parent:[],far:[]};drawer.set(spot,b);batches.add(b)}
 const n=16*b.color.length;if(n===b.at.length){const more=new Float32Array(2*n);more.set(b.at);b.at=more}
 // Nearly all parts stand upright and need no turn.
 if(rx||ry||rz){tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();b.at.set(tmp.matrix.elements,n)}
 else{const e=b.at;e[n]=w;e[n+5]=h;e[n+10]=d;e[n+12]=x;e[n+13]=y;e[n+14]=z;e[n+15]=1}
 b.color.push(c);b.parent.push(p);b.far.push(gate)
}
// The same few hundred colours over and over.
const palette=new Map(),paintOf=c=>{let p=palette.get(c);if(!p)palette.set(c,p=new T.Color(c));return p}
function assemble(){
 prints.finish(globalThis.studioImage||!r.getContext?null:r)
 if(blobs.length){
  // All static contact shadows in one draw call.
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shade,color:0x081321,opacity:.77,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2}),blobs.length)
  blobs.forEach(([x,z,w,d,y],i)=>{tmp.position.set(x,y,z);tmp.rotation.set(-PI/2,0,0,'YXZ');tmp.scale.set(w,d,1);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix)})
  mesh.renderOrder=3;mesh.layers.set(1);mesh.frustumCulled=false;scene.add(mesh);blobs.length=0
 }
 // A cell with only a handful of parts costs as much to submit as a full one. Such
 // parts share a cell three times as wide.
 const joined=new Map()
 for(const b of [...batches]){
  if(b.mobile||b.range>=230||b.color.length>9)continue
  const wide=[b.geo.id,b.m.id,b.range,b.cast,Math.floor(b.x/48),Math.floor(b.z/48)].join('/'),a=joined.get(wide)
  batches.delete(b);if(!a){batches.add(b);joined.set(wide,b);continue}
  const n=16*a.color.length,more=new Float32Array(n+16*b.color.length);more.set(a.at.subarray(0,n));more.set(b.at.subarray(0,16*b.color.length),n);a.at=more
  for(const k of ['color','parent','far'])a[k].push(...b[k])
 }
 for(let {mobile,geo,m,cast,range,at,color,parent,far} of batches){
  // Made empty and then given its places: the library would first write an identity for each.
  const n=color.length,tint=new Float32Array(3*n),mesh=new T.InstancedMesh(geo,m,0)
  mesh.instanceMatrix=new T.InstancedBufferAttribute(at.slice(0,16*n),16);mesh.instanceColor=new T.InstancedBufferAttribute(tint,3);mesh.count=n
  for(let i=0;i<n;i++){const c=paintOf(color[i]);tint[i*3]=c.r;tint[i*3+1]=c.g;tint[i*3+2]=c.b}
  mesh.castShadow=cast&&m!==lit&&m!==emit&&m!==pane&&m!==wireMat&&geo!==cyl&&geo!==roller&&m!==labelMat;mesh.receiveShadow=true;scene.add(mesh)
  // The mirror in the floor does without small lettering.
  if(m.userData.print&&range<230)mesh.layers.set(1)
  if(m===softMat){mesh.layers.set(1);mesh.renderOrder=3;mesh.castShadow=mesh.receiveShadow=false}
  if(mobile){
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   // One run per moving parent, so distance and matrix are evaluated once.
   const runs=new Map()
   for(let i=0;i<n;i++){
    let own=runs.get(parent[i]);if(!own)runs.set(parent[i],own=new Map())
    let run=own.get(far[i]);if(!run)own.set(far[i],run={parent:parent[i],far:far[i],list:[]});run.list.push(i)
   }
   dynamic.push({mesh,at,tint,runs:[...runs.values()].flatMap(own=>[...own.values()])})
  }else if(r.getContext&&m!==goods.material){mesh.computeBoundingSphere();statics.push([mesh,range<230?range+mesh.boundingSphere.radius:Infinity])}
  else if(range<230){
   mesh.computeBoundingSphere()
   cells.push([mesh,mesh.boundingSphere.center,range+mesh.boundingSphere.radius])
  }
 }
 batches.clear();drawers.clear()
}
const matrix=new T.Matrix4(),pos=new T.Vector3()
// Affine product of one parent with n local matrices.
function transfer(a,b,out,o,n,i=0){
 for(const end=i+n*16;i<end;i+=4,o+=4){
  const x=b[i],y=b[i+1],z=b[i+2],w=b[i+3]
  out[o]=a[0]*x+a[4]*y+a[8]*z+a[12]*w
  out[o+1]=a[1]*x+a[5]*y+a[9]*z+a[13]*w
  out[o+2]=a[2]*x+a[6]*y+a[10]*z+a[14]*w
  out[o+3]=w
 }
}
// Replaces the full matrix update. Most of the 17000 objects stand still, so
// only changed transforms are composed and passed on to their children.
scene.matrixWorldAutoUpdate=false
// On the simplest level the work of two pictures is shared out: in one the plant moves on (part 1), in the next all
// places are taken (part 2). What moves is shown half way in the second and arrives in the first, so it runs evenly in
// every picture, one picture late. part 0: everything in every picture. Stations with buffers of their own run on in all.
const relay={part:0,owed:0,list:[],
 // Half way between two placings. What has jumped does not travel, what spins fast only travels.
 mix(a,i,b,j,out){
  const far=Math.abs(a[i+12]-b[j+12])+Math.abs(a[i+13]-b[j+13])+Math.abs(a[i+14]-b[j+14])>1.2
  let turn=far;for(let c=0;c<12&&!turn;c+=4){const x=b[j+c],y=b[j+c+1],z=b[j+c+2];turn=a[i+c]*x+a[i+c+1]*y+a[i+c+2]*z<.8*(x*x+y*y+z*z)}
  for(let k=0;k<12;k++)out[k]=turn?b[j+k]:(a[i+k]+b[j+k])/2
  for(let k=12;k<15;k++)out[k]=far?b[j+k]:(a[i+k]+b[j+k])/2
  out[15]=1;return out
 },
 half:new Float32Array(16),
 group(k){return this.mix(loose.past,k*16,loose.now,k*16,this.half)},
 // Everything stands where it was going to.
 arrive(){for(const o of this.list){o.matrixWorld.copy(o.goal);o.version++}this.list.length=0},
 leave(){for(const o of this.list){(o.goal??=new T.Matrix4()).copy(o.matrixWorld);this.mix(o.was.elements,0,o.goal.elements,0,o.matrixWorld.elements)}},
 // Bones are kept per person and mixed as a whole.
 people(list){for(const {model} of list){
  const s=model.skeleton,take=s.update;let before=null,goal=null,at=-1,picture=-1
  s.update=()=>{
   if(!relay.part){at=-1;take.call(s);return}
   if(picture===frames)return;picture=frames
   if(relay.part===1&&at===reel.at){s.boneMatrices.set(goal);if(s.boneTexture)s.boneTexture.needsUpdate=true;return}
   const known=at===reel.at-1;if(goal?.length!==s.boneMatrices.length){goal=s.boneMatrices.slice();before=goal.slice()}
   before.set(goal);take.call(s);const m=s.boneMatrices;goal.set(m);at=reel.at
   if(relay.part===2&&known&&Math.abs(before[12]-goal[12])+Math.abs(before[14]-goal[14])<1.2)for(let i=0;i<m.length;i++)m[i]=(before[i]+goal[i])/2
  }
 }}}
function locate(o){
 let moved=false
 const up=o.parent,above=up?up.version||0:0
 if(o.matrixAutoUpdate){
  const p=o.position,q=o.quaternion,s=o.scale,c=o.seen
  if(!c||c[0]!==p.x||c[1]!==p.y||c[2]!==p.z||c[3]!==q.x||c[4]!==q.y||c[5]!==q.z||c[6]!==q.w||c[7]!==s.x||c[8]!==s.y||c[9]!==s.z){
   if(c){c[0]=p.x;c[1]=p.y;c[2]=p.z;c[3]=q.x;c[4]=q.y;c[5]=q.z;c[6]=q.w;c[7]=s.x;c[8]=s.y;c[9]=s.z}
   else o.seen=[p.x,p.y,p.z,q.x,q.y,q.z,q.w,s.x,s.y,s.z]
   o.updateMatrix();moved=true
  }
 }else if(o.matrixWorldNeedsUpdate)moved=true
 if(!moved&&o.home===up&&o.above===above)return false
 if(relay.part===2&&o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh){(o.was??=new T.Matrix4()).copy(o.matrixWorld);relay.list.push(o)}
 if(up)o.matrixWorld.multiplyMatrices(up.matrixWorld,o.matrix)
 else o.matrixWorld.copy(o.matrix)
 if(o.isSkinnedMesh)o.bindMatrixInverse.copy(o.matrixWorld).invert()
 o.home=up;o.above=above;o.matrixWorldNeedsUpdate=false;o.version=(o.version||0)+1
 return true
}
// The version of the parent tells an object when it was carried along. Returns whether anything moved.
function refresh(o){
 if(o.doze)return false
 let any=locate(o)
 // Nobody sees the bones of a person far away or behind the camera.
 if(!o.asleep)for(let i=0,list=o.children;i<list.length;i++)if(refresh(list[i]))any=true
 return any
}
// Things that hang directly on the scene. Batched parts are placed once. What has been at rest
// for a while and is not close by is looked at every fourth picture only, like the groups below.
const floorLevel={list:[],rest:[],size:-1,tick:0}
function refreshScene(all){
 reel.at++
 const {list,rest}=floorLevel,count=scene.children.length,turn=floorLevel.tick++,ex=cam.position.x,ez=cam.position.z
 locate(scene)
 if(floorLevel.size!==count||all){
  list.length=rest.length=0
  for(const o of scene.children)if(!o.settled){if(o.isInstancedMesh){refresh(o);o.settled=true}else{list.push(o);rest.push(0)}}
  floorLevel.size=count
 }
 for(let i=0;i<list.length;i++){
  const o=list[i]
  // A person who wakes up is looked at every time: resting every second picture as well could miss each of these turns.
  if(rest[i]>90&&(i+turn&3)&&o.asleep!==false){const e=o.matrixWorld.elements;if((e[12]-ex)**2+(e[14]-ez)**2>400)continue}
  if(refresh(o))rest[i]=0;else rest[i]++
 }
}
// Groups that only carry positions, parents first. Those at rest and more than
// 30 m away are looked at every fourth picture, so they start 50 ms late at most.
const loose={list:[],up:null,rest:null,shown:null,x:null,y:null,z:null,version:null,now:null,past:null,moved:null,tick:0,ex:1e9,ez:0}
function refreshLoose(){
 const {list,up,rest,shown,x,y,z,version,now,past,moved,idle,mute,calls}=loose,ex=cam.position.x,ez=cam.position.z,turn=loose.tick++
 // Phones and weak computers follow what is out of sight in every eighth picture only. Whether it comes into sight is
 // still asked every time, so nothing is missing; after a jump all places are taken anew at once.
 const lazy=governor.thrifty&&!globalThis.studioImage&&(ex-loose.ex)**2+(ez-loose.ez)**2<4,apart=lazy?144:900,rare=relay.part?3:7;loose.ex=ex;loose.ez=ez
 for(let i=0;i<list.length;i++){
  if(mute[i])continue
  if(lazy&&(i+turn&rare)&&idle[i]&&shown[i]&&(up[i]<0||idle[up[i]]))continue
  if(rest[i]>90&&(i+turn&3)&&(x[i]-ex)**2+(z[i]-ez)**2>apart)continue
  const j=up[i],was=shown[i],on=(j<0||shown[j])&&list[i].visible?1:0
  shown[i]=on
  // What is hidden needs no place, but is looked at every time: when it shows up it must not be missing in any picture.
  if(!on){rest[i]=0;mute[i]=calls[i];continue}
  const o=list[i]
  if(locate(o)||version[i]!==o.version){rest[i]=0;const e=o.matrixWorld.elements;x[i]=e[12];y[i]=e[13];z[i]=e[14];version[i]=o.version;for(let k=0,q=i*16;k<16;k++,q++){past[q]=now[q];now[q]=e[k]}moved[i]=was?turn:-1}
  else if(rest[i]<100)rest[i]++
 }
}
// Whether a group is in sight, once for all parts it carries. 2: in the picture or right here, 1: only its shadow may be.
function judge(ex,ey,ez){
 const {shown,x:X,y:Y,z:Z,sight,gap,span,reach,idle,up}=loose
 for(let k=0;k<sight.length;k++){
  if(!shown[k]||span[k]===0){sight[k]=0;continue}
  const x=X[k]-ex,z=Z[k]-ez,d=x*x+z*z,far=gap[k]=d+(Y[k]-ey)**2
  sight[k]=far>=span[k]?0:sees(X[k],Y[k],Z[k],reach[k],3)?2:d<100||d<900&&!walled(X[k],Y[k],Z[k],reach[k])?1:0
 }
 // Who carries something in sight is needed as well. Parents stand before their children.
 idle.fill(1);for(let k=sight.length-1;k>=0;k--)if(sight[k]||!idle[k]){idle[k]=0;if(up[k]>=0)idle[up[k]]=0}
}
let wide=false,detail=1
// The offset has to grow with the size of a shadow texel, otherwise flat faces show stripes.
function shadowBias(){
 const coarse=3072/sun.shadow.mapSize.x
 sun.shadow.normalBias=(wide?.052:.017)*coarse;sun.shadow.bias=-.00009*Math.max(1,coarse*(wide?1:1.25))
}
// Lorries stand behind walls and closed doors for everyone inside the hall.
let lorries=null
const indoorAir=scene.fog.density
function hideLorries(eye){
 // Clear winter air outside, dust in the hall.
 scene.fog.density=T.MathUtils.lerp(indoorAir,.0026,T.MathUtils.smoothstep(Math.abs(eye.x),79,83))
 if(!lorries){lorries=[];scene.traverse(o=>{if(o.isMesh&&/^(Tractor|Wheel)/.test(o.name)&&Math.abs(pos.setFromMatrixPosition(o.matrixWorld).x)>82)lorries.push([o,o.layers.mask])})}
 const inside=Math.abs(eye.x)<77.5
 for(const [o,mask] of lorries)o.layers.mask=inside?0:mask
}
// Whether the distances have to be looked at again: always on strong computers, on weak ones after a step or every eighth picture.
const paced=new T.Vector3(1e9,0,0);let pacedAt=0
function near(eye){
 if(governor.thrifty&&!probing&&!globalThis.studioImage&&++pacedAt&7&&paced.distanceToSquared(eye)<.25)return false
 paced.copy(probing?far0:eye);return true
}
const far0=new T.Vector3(1e9,0,0)
let annexAt=null
function animate(t){
 look(cam,probing||globalThis.studioImage)
 relay.arrive()
 const settled=relay.part===1
 if(!settled)updates.forEach(fn=>fn(t))
 annex.view(annexAt===null?0:Math.max(0,annex.flow.time-annexAt),cam.position);annexAt=annex.flow.time
 extras.view(cam.position,true);reachTruck.view(fleetTime,cam.position);amadeus.view(fleetTime,cam.position);pickCell.view(fleetTime,cam.position);mobileRacks.view(fleetTime,cam.position);autoStore.view(fleetTime,cam.position);putWall.view(fleetTime,cam.position);toteLine.view(fleetTime,cam.position);tourLanes.view(fleetTime,cam.position);casePick.view(fleetTime,cam.position);washer.view(fleetTime,cam.position);baler.view(fleetTime,cam.position);freezer.view(fleetTime,cam.position);heavyLift.view(fleetTime,cam.position);training.view(fleetTime,cam.position);longGoods.view(fleetTime,cam.position);routeTrain.view(fleetTime,cam.position);pocketSorter.view(fleetTime,cam.position);service.view(fleetTime,cam.position)
 empties.view(fleetTime,cam.position)
 nightlights.view(!!day.night.value,Math.abs(cam.position.x)>77.5)
 if(!settled){refreshScene();refreshLoose();if(relay.part)relay.leave()}
 if(roll)roll.hold=settled
 paintSigns()
 hideLorries(cam.position)
 const eye=cam.position,ex=eye.x,ey=eye.y,ez=eye.z
 const lookX=-Math.sin(yaw??0),lookZ=-Math.cos(yaw??0)
 let turns=0
 if(!settled)for(const {model,p} of workforce){turns++
  const d=pos.setFromMatrixPosition(p.matrixWorld).distanceToSquared(eye),ahead=(pos.x-ex)*lookX+(pos.z-ez)*lookZ
  model.cull(d,governor.thrifty&&!globalThis.studioImage);p.asleep=model.asleep=d>=72**2||d>26**2&&!probing&&!globalThis.studioImage&&ahead<-.2*Math.sqrt(d)||walled(pos.x,1,pos.z,1.8)
  // On phones a person further off moves in every second picture, half of them in turn with the others. The whole figure
  // rests with all it carries, so nothing slips in its hands. Drivers go along with their vehicle.
  p.doze=model.doze=!model.asleep&&governor.thrifty&&!relay.part&&!probing&&!globalThis.studioImage&&d>400&&p.parent===scene&&(turns+loose.tick&1)===0
 }
 goods.follow(eye);gather?.look(cam,detail,probing)
 // What only depends on the distance changes slowly while somebody walks.
 if(near(eye)){
 for(const [mesh,c,dist] of cells)mesh.visible=c.distanceToSquared(eye)<(dist*detail)**2
 for(const [mesh,dist] of smallParts)mesh.visible=pos.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(eye)<(dist*Math.max(detail,.85))**2
 for(const [mesh,far] of decals)mesh.layers.set(pos.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(eye)<far*Math.max(detail,.6)?1:2)
 for(const q of distant){const o=q[0];if(q[2]<0)q[2]=o.layers.mask;o.layers.mask=pos.setFromMatrixPosition(o.matrixWorld).distanceToSquared(eye)<q[1]?q[2]:0}
 }
 softSpots.view(eye,detail)
 judge(ex,ey,ez)
 // Only groups in sight hand their runs on, all the others cost nothing here.
 for(let k=0,{sight,gap,from,hung}=loose;k<sight.length;k++){
  const s=sight[k];if(s)for(let j=from[k];j<from[k+1];j+=2){
   const d=dynamic[hung[j]],i=hung[j+1],far=d.runs.far[i]
   if(d.runs.at[i]<0&&s>=(d.mesh.castShadow?1:2)&&gap[k]<(far*(far<230?detail:1))**2)d.fresh.push(i)
  }
 }
 for(const {mesh,runs,fresh} of dynamic){
   if(!runs.live&&!fresh.length){mesh.count=0;mesh.visible=false;continue}
   let count=0,from=-1,to=-1,dyed=-1,till=-1
   const dest=mesh.instanceMatrix.array,tint=mesh.instanceColor.array
   const upload=()=>{
     mesh.instanceMatrix.addUpdateRange(from*16,(to-from)*16);mesh.instanceMatrix.needsUpdate=true
   }
   const {slot,size,first,far,order,at,seen,local,color}=runs,{sight,gap,version,moved}=loose,half=relay.part===2,last=loose.tick-1,least=mesh.castShadow?1:2
   // Runs keep their order. Who appears comes last, so what often comes and goes gathers at the end of the
   // buffer and does not push everything behind it along each time.
   const place=(i,k)=>{
     const n=size[i]
     // Write only what has moved or changed its place in the buffer.
     const way=half&&moved[k]===last,v=way?-2-version[k]:version[k]
     if(at[i]!==count||seen[i]!==v){
       if(at[i]!==count){for(let j=0,p=first[i]*3,q=count*3;j<n*3;j++)tint[q++]=color[p++];if(dyed<0)dyed=count;till=count+n}
       transfer(way?relay.group(k):loose.list[k].matrixWorld.elements,local,dest,count*16,n,first[i]*16)
       at[i]=count;seen[i]=v
       if(from>=0&&count-to>48){upload();from=-1}
       if(from<0)from=count
       to=count+n
     }
     count+=n
   }
   let kept=0
   for(let j=0;j<runs.live;j++){
     const i=order[j],k=slot[i]
     if(sight[k]<least||gap[k]>=(far[i]*(far[i]<230?detail:1))**2)at[i]=-1
     else{order[kept++]=i;place(i,k)}
   }
   for(let j=0;j<fresh.length;j++){const i=order[kept++]=fresh[j];place(i,slot[i])}
   fresh.length=0;runs.live=kept
   if(from>=0)upload()
   // Colours change only with the place in the buffer, not with every movement.
   if(dyed>=0){mesh.instanceColor.addUpdateRange(dyed*3,(till-dyed)*3);mesh.instanceColor.needsUpdate=true}
   mesh.count=count;mesh.visible=count>0
 }
 let x=Math.round((eye.x-7*Math.sin(yaw))/4)*4,z=Math.round((eye.z-7*Math.cos(yaw))/4)*4
 // The open yards need a wider light frustum than the bays inside the hall.
 const open=Math.abs(eye.x)>80
 if(open!==wide){
  wide=open
  const s=open?66:24
  Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,far:open?260:105})
  shadowBias();sun.shadow.camera.updateProjectionMatrix()
 }
 if(open){x=Math.round((eye.x-34*Math.sin(yaw))/8)*8;z=Math.round((eye.z-34*Math.cos(yaw))/8)*8}
 const reach=open?2.6:1
 if(day.night.value){
  // Lamps: steep light from below the roof, outside from the hall front into the yard.
  const s=lampSide(eye.x);day.solar.value.copy(s)
  sun.intensity=open?5.6:times[hour].power;sun.color.set(open?0xfff0d8:times[hour].sun)
  const h=open?60:16.2;sun.target.position.set(x,0,z);sun.position.set(x+s.x*h,h,z+s.z*h)
 }else{const s=day.solar.value;sun.target.position.set(x,0,z);sun.position.set(x+50*reach*s.x,50*reach*s.y,z+50*reach*s.z)}
 // Placed at once: the scene was brought up to date before, and what rests far away waits several pictures for its turn.
 locate(sun);locate(sun.target)
}
function solid(x,z,w,d){(raise?upper:blocks).push([x,z+zone,w,d])}
function texture(w,h,draw){
 // Weak devices paint it smaller from the start. Whoever draws on it, also later, uses the measures of the full picture.
 const k=!weak()||w*h<=2e4?1:w*h>4e5?.5:.7,a=document.createElement('canvas'),u=(a.width=Math.round(w*k),a.height=Math.round(h*k),a.getContext('2d'))
 if(k<1)u.scale(a.width/w,a.height/h)
 draw(u,w,h)
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=weak()?2:8;t.userData.size=[w,h];return t
}
let hour=0
// Prints and unlit parts follow the light of the hour. Screens keep theirs.
function hourly(m,own=false,follow=1){
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{solar:day.solar,night:day.night,outBounce:day.outBounce,hourOf:{value:own?2:follow}})
  s.vertexShader='varying vec3 printAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nprintAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nprintAt=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif')
  s.fragmentShader='varying vec3 printAt;uniform float hourOf;\n'+lampsGLSL+s.fragmentShader.replace('#include <opaque_fragment>',`if(night>.5&&hourOf>.5){bool out_=abs(printAt.x)>80.05,own=hourOf>1.5;outgoingLight*=out_?(own?1.:min(1.,.8*outBounce.b+.75*pools(printAt))):printAt.y>17.?.34:own?1.:.80;}\n#include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'hourly'
 return m
}
function plane(t,x,y,z,w,h,p=scene,ry=0,rx=0,opts={}){
 let a=new T.Mesh(new T.PlaneGeometry(w,h),hourly(new T.MeshBasicMaterial({map:t,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2,...opts})))
 if(p===scene||p===origin){p=scene;y+=raise;z+=zone}
 a.position.set(x,y,z);a.rotation.set(rx,ry,0,'YXZ');p.add(a)
 // Pictures and screens are left out where they would cover a few pixels only.
 if(t!==shade&&t!==underside&&Math.max(w,h)<2.2)distant.push([a,(Math.max(w,h)*75+10)**2,-1])
 // Floor decals live on layer 1. The mirror camera below the floor skips them.
 if(t===shade){a.layers.set(1);decals.push([a,(26+22*Math.max(w,h))**2])}
 return a
}

const flag=new T.PlaneGeometry()
const prints=createPrints({T,canvas:()=>document.createElement('canvas'),standard:m=>{finishOf.set(m,{slope:.02,rough:.10,dust:0,bevel:0});daylight(m);return m},plain:hourly})
function sign(str,x,y,z,w,h,p=scene,ry=0,bg='#fff000',fg='#171b1f',rx=0){
 const size=w>1.5?1024:w>.5?512:256
 // Printed panels receive light like any other surface. Small dark ones are displays.
 const kind=bg==='transparent'?'clear':w>=.5||parseInt(bg.slice(1,3),16)>120?'paper':'screen'
 const q=prints.place(kind,[str,bg,fg,(w/h).toFixed(2)].join(),size,Math.round(size*h/w),(u,a,b)=>{
 if(bg!=='transparent'){u.fillStyle=bg;u.fillRect(0,0,a,b)}
 if(str==='SSI SCHÄFER'){
   u.scale(a/198.43,b/42.43)
   for(const [color,path] of logo){
    u.fillStyle=bg==='transparent'?fg:color;u.fill(new Path2D(path),'evenodd')
   }
 }else{
 u.fillStyle=fg;u.font='bold '+b*.66+'px Arial';u.textAlign='center';u.textBaseline='middle';u.fillText(str,a/2,b*.54,a*.91)}})
 // Small lettering disappears where nobody can read it any more.
 const old=range,shade=cast,far=w*(w>.8?60:32)+8,fixed=p===scene||p===origin
 range=w>=2?299:fixed?[16,28,44,70,130].find(v=>v>=far)??130:far>60?130:60;cast=false
 q.spots.push(fixed?[null,x,y+raise,z+zone,Math.hypot(w,h)/2,range]:[p,x,y,z,Math.hypot(w,h)/2,range])
 box(x,y,z,w,h,1,q.layer,p,0,flag,q.mat,rx,ry);range=old;cast=shade
}
// How far away a sign hangs, squared. seen: only where it is in view, with some room for the next steps and
// for its cell, which is drawn as a whole. See look().
const distance=(q,seen)=>{
 let best=Infinity
 for(let [p,x,y,z,r,far] of q.spots){
  if(p){const e=p.matrixWorld.elements;[x,y,z]=[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]}
  const d=away3(x,y,z);if(d<best&&(!seen||d<(far*Math.max(detail,1)+r+24)**2&&sees(x,y,z,r+1)))best=d
 }
 return best
}
const legible=q=>distance(q,true)<Infinity
// Signs out of sight are painted a few at a time between the pictures, the nearest first. After a leap what is
// in view is painted at once.
let warmed=false
const stood=new T.Vector3(1e9),faced=new T.Vector3()
function paintSigns(){
 // The surroundings are photographed so small that no lettering shows.
 if(probing||draft?.on)return
 const eye=cam.position,to=cam.getWorldDirection(tmp.position),leap=stood.distanceToSquared(eye)>9||faced.dot(to)<.8;stood.copy(eye);faced.copy(to)
 if(warmed&&prints.left)prints.paint(q=>distance(q,true),leap?Infinity:12)
}
let underside=null
let shade=texture(128,128,u=>{let g=u.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'white');g.addColorStop(1,'transparent');u.fillStyle=g;u.fillRect(0,0,128,128)})
// Long vehicles: even darkness below the chassis with a soft rim, w along x.
function below(x,y,z,w,d,p=scene){
 underside??=texture(256,64,(u,a,b)=>{const c=u.createImageData(a,b);for(let i=0;i<a*b;i++){const x=i%a,y=i/a|0,e=q=>{q=Math.min(1,q);return q*q*(3-2*q)};c.data.set([255,255,255,255*e(Math.min(x,a-1-x)/9)*e(Math.min(y,b-1-y)/13)],i*4)}u.putImageData(c,0,0)})
 const a=plane(underside,x,y,z,w,d,p,0,-PI/2,{transparent:true,opacity:.95,color:0x05080c,depthWrite:false});a.renderOrder=3;a.layers.set(1);decals.push([a,150**2]);return a
}
const flat=new T.PlaneGeometry().rotateX(-PI/2)
const softMat=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.77,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2})
// Soft round spots on the floor that travel with something: shadows below robots, trucks and people, the coloured light
// beside every FastBot. More than a hundred of them share one draw call for each strength.
const halfWay=new T.Matrix4()
const softSpots={kinds:new Map(),
 add(parent,x,y,z,w,d,tone,opacity,glowing){
  const key=opacity+'/'+glowing,local=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0)),new T.Vector3(w,d,1)),spot={parent,local,tone,far:(26+22*Math.max(w,d))**2,r:.75*Math.max(w,d)}
  if(!this.kinds.has(key))this.kinds.set(key,{opacity,glowing,list:[],mesh:null});this.kinds.get(key).list.push(spot);return spot
 },
 finish(){for(const k of this.kinds.values()){
  const {opacity,glowing}=k,m=k.mesh=new T.InstancedMesh(new T.PlaneGeometry(),hourly(new T.MeshBasicMaterial({map:shade,transparent:true,opacity,depthWrite:false,blending:glowing?T.AdditiveBlending:T.NormalBlending,polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2})),k.list.length)
  m.setColorAt(0,tone.set(0));m.layers.set(1);m.renderOrder=glowing?4:3;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(m)
 }},
 view(eye,detail){
  for(const {list,mesh} of this.kinds.values()){
   let n=0
   for(let i=0;i<list.length;i++){
    const q=list[i];let on=true;for(let p=q.parent;p;p=p.parent)if(!p.visible){on=false;break}
    if(!on)continue;const k=q.parent.looseAt,way=relay.part===2&&k!==undefined&&loose.moved[k]===loose.tick-1
    const e=matrix.multiplyMatrices(way?halfWay.fromArray(relay.group(k)):q.parent.matrixWorld,q.local).elements
    if((e[12]-eye.x)**2+(e[13]-eye.y)**2+(e[14]-eye.z)**2>=q.far*Math.max(detail,.6)||!sees(e[12],e[13],e[14],q.r))continue
    mesh.setMatrixAt(n,matrix);mesh.setColorAt(n++,tone.setHex(q.tone))
   }
   mesh.count=n;mesh.visible=n>0;if(n)for(const [a,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true}
  }
 }}
function shadow(x,z,w,d,p=scene,color=0x081321,opacity=.77){
 if((p===scene||p===origin)&&color===0x081321&&opacity===.77){blobs.push([x,z+zone,w,d,.014+raise]);return}
 // Shadows that travel with something share their draw calls as well.
 if(color===0x081321&&opacity===.77){
  const before=range,far=26+22*Math.max(w,d);range=far<75?75:far<130?130:220
  box(x,.014,z,w,1,d,color,p,0,flat,softMat);range=before;return
 }
 const fixed=p===scene||p===origin;softSpots.add(fixed?scene:p,x,.014+(fixed?raise:0),z+(fixed?zone:0),w,d,color,opacity,false)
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
// Rear of an industrial display: service housing, louvres, VESA plate, cable and
// type plate. (x,y,z) is the centre of the back face, s its outward z direction.
function displayBack(x,y,z,w,h,s){
 range=48
 box(x,y-h*.05,z+s*.017,w*.66,h*.60,.034,0x23282f,scene,0,round)
 for(let i=0;i<7;i++)box(x,y+h*(.33+i*.018),z+s*.003,w*.52,h*.0075,.007,0x05070a)
 box(x,y-h*.05,z+s*.042,.20,.20,.018,S)
 for(const a of sides)for(const b of sides)tube(x+a*.078,y-h*.05+b*.078,z+s*.053,.014,.006,.014,D,scene,0,PI/2)
 box(x+w*.19,y-h*.25,z+s*.037,w*.12,h*.055,.004,0xc9cdcf)
 tube(x-w*.12,y-h*.42,z+s*.026,.017,h*.24,.017,K)
 range=300
}
// Free-standing control cabinet: plinth, two rear panels, filter fans, eyebolts.
function cabinetTrim(x,z,w,h,d,front){
 const rear=-front*(d/2)
 range=60
 box(x,.05,z,w+.012,.10,d+.012,K)
 box(x,h+.006,z,w+.02,.022,d+.02,0xcfd2d0)
 for(const s of sides){
  box(x+s*w/4,h/2+.05,z+rear-front*.007,w/2-.035,h-.17,.014,0xe0e2df)
  for(const y of [.32,h-.28])for(const a of sides)tube(x+s*w/4+a*(w/4-.055),y,z+rear-front*.016,.017,.006,.017,S,scene,0,PI/2)
  box(x+s*(w/2+.005),h/2+.05,z,.01,h-.18,d-.09,0xe0e2df)
  // Filter fan above, outlet filter below.
  for(const [y,q] of [[h-.42,.25],[.44,.25]]){
   box(x+s*(w/2+.016),y,z,.016,q,q,0xb9bebd)
   for(let i=0;i<7;i++)box(x+s*(w/2+.026),y-q*.38+i*q*.127,z,.008,.007,q*.84,0x6d7374)
  }
  for(const a of sides)tube(x+s*(w/2-.09),h+.035,z+a*(d/2-.09),.045,.036,.045,S)
 }
 sign('⚡',x+w*.25,h*.66,z+rear-front*.0155,.13,.13,scene,front>0?PI:0,'#ffd400','#15191f')
 sign('=ROB+S1   400 V   50 Hz   63 A',x-w*.25,h*.74,z+rear-front*.0155,.36,.05,scene,front>0?PI:0,'#dfe3e4','#20262b')
 range=300
}
function lamp(x,y,z,p=scene){
 box(x,y,z,.053,.44,.053,D,p)
 for(let i=0;i<3;i++)box(x,y+.2+i*.085,z,.09,.078,.09,[0x00ff89,0x3d2f0d,0x3a1216][i],p,0,cyl,lit)
}

// Shipping carton without its lid: board of 5 mm, light cut edges, print on the sides.
function carcass(x,y,z,p=scene){
 const keep=range
 box(x,y+.0095,z,.534,.019,.357,0xb0895d,p,0,cube,paperMat)
 for(const s of sides){
  box(x+s*.264,y+.1415,z,.005,.245,.357,0xcc9f6a,p,0,cube,paperMat);box(x,y+.1415,z+s*.1755,.522,.245,.005,0xc79966,p,0,cube,paperMat)
  range=22;box(x+s*.264,y+.2645,z,.0052,.0012,.357,0xecd9b6,p);box(x,y+.2645,z+s*.1755,.522,.0012,.0052,0xecd9b6,p)
  box(x-.12,y+.17,z+s*.1782,.17,.05,.0008,0x6d5236,p);box(x+.17,y+.10,z+s*.1782,.045,.055,.0008,0x6d5236,p)
  box(x+s*.2613,y+.1415,z,.0008,.24,.035,0xdcc090,p);range=keep
 }
 range=22;box(x,y+.0195,z,.05,.0012,.35,0xd9c191,p);range=keep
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
${lampsGLSL}float arc(float x,float halfwidth,float aa){return 1.-smoothstep(halfwidth-aa,halfwidth+aa,abs(x));}
float sunlit(vec3 p){
 float opening=1.;
 if(p.x< -80.1||p.x>80.1||p.z>${(hall.to+.1).toFixed(2)}||p.z<${(hall.from-.1).toFixed(2)})return night>.5?pools(p):1.;
 if(night>.5){
  if(p.y>16.1)return 0.;
  if(p.z>11.&&p.z<23.&&abs(p.x)<21.){if(p.y>5.5&&p.y<10.2)return 0.;if(p.y<5.4)return .62;}
  float grid=.88+.12*cos(p.x*.6283-3.1416)*cos(p.z*.7854-3.1416);
  if(p.z< -8.&&p.z> -56.&&p.x> -55.&&p.x<11.&&p.y<14.5)grid*=mix(.16,1.,smoothstep(9.,15.,p.y));
  return grid*(1.-.35*smoothstep(12.,16.,p.y));
 }
 float reach=(19.88-p.y)/solar.y;
 vec2 roof=p.xz+solar.xz*reach;
 vec2 cell=mod(roof-vec2(0.,3.5),vec2(10.,8.))-vec2(5.,4.);
 float skylight=arc(cell.x,1.77,.105)*arc(cell.y,3.14,.093)*step(roof.y,${(hall.to-4).toFixed(1)});
 skylight*=(1.-.86*arc(cell.x,.085,.058))*(1.-.91*arc(mod(cell.y+1.,2.)-1.,.074,.046));
 float wallDist=min(solar.x<0.?p.x+79.9:79.9-p.x,(solar.z<0.?p.z-(${(hall.from+.1).toFixed(2)}):${(hall.to-.1).toFixed(2)}-p.z)/abs(solar.z));
 float y=p.y+solar.y*wallDist;
 float mullion=mod(p.z+solar.z*wallDist+1.,2.)-1.;
 float windowLight=arc(y-11.8,1.76,.09)*(1.-arc(mullion,.068,.055))*(1.-arc(y-11.8,.071,.044));
 opening=mix(windowLight,skylight,step(reach,wallDist));
 // Prevent light shafts extending through the dense rack core or control room.
 float run=max(0.,min(reach,wallDist));vec3 mid=p+solar*run*.28;
 // The fire wall keeps the sun of one hall out of the other.
 if((p.z-${fireWall.z.toFixed(1)})*(p.z+solar.z*run-${fireWall.z.toFixed(1)})<0.)opening=0.;
 if(mid.z< -8.&&mid.z> -56.&&mid.x> -55.&&mid.x<11.&&mid.y<14.5)opening*=.032;
 if(p.z>11.&&p.z<23.&&abs(p.x)<21.&&p.y>5.5&&p.y<10.2)opening=0.;
 // The room above the pick stations throws its shadow.
 float lift=(p.y<5.3?5.3-p.y:0.)/solar.y;vec2 under=p.xz+solar.xz*lift;
 if(p.y<5.3)opening*=1.-smoothstep(21.2,20.8,abs(under.x))*smoothstep(10.8,11.2,under.y)*smoothstep(23.2,22.8,under.y);
 return opening;
}
`
// Snow lies on everything that faces up in the open; on the lanes the traffic has
// pressed it to slush. Rain darkens the ground and makes it shine.
const tracks=[...southDocks,63.15,70.75,85.75,100.75,116.75,131.75,146.75].map(z=>z+NORTH)
const weatherGLSL=`
float wHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1.,0.)),f.x),mix(wHash(i+vec2(0.,1.)),wHash(i+1.),f.x),f.y);}
void weather(inout vec3 c,inout float rough,inout float metal,vec3 p){
 if(snow+wet<.5)return;
 if(abs(p.x)<80.6&&p.z>${(hall.from-.4).toFixed(1)}&&p.z<${(hall.to+.4).toFixed(1)})return;
 // Trailers at the docks are dry inside, and so is whatever drives in and out of them.
 if(abs(p.x)<95.6&&p.y>-1.1&&p.y<2.95)return;
 // The cab of the yard vehicle and its working blade stay clear.
 vec2 k=p.xz-cabin.xy;k=vec2(k.x*cabin.z-k.y*cabin.w,k.x*cabin.w+k.y*cabin.z);
 if(p.y>-1.14&&(abs(k.x)<.695&&k.y>-1.86&&k.y<-.50&&p.y<.955||abs(k.x)<1.35&&k.y>-3.6&&k.y<-1.86&&p.y<.4))return;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));float up=smoothstep(.55,.85,n.y);
 #ifdef LEAN
  float cover=up*snow*(.75+.25*wNoise(p.xz*.55));
  c=mix(c*(1.-.5*up*(1.-snow)),vec3(.84,.87,.92),cover);rough=mix(rough,mix(.2,.86,snow),up);metal*=1.-cover;
 #else
 float soft=wNoise(p.xz*.55)*.6+wNoise(p.xz*2.3)*.4,fine=wNoise(p.xz*19.);
 if(snow>.5){
  float cover=up*max(step(p.y,-1.12),smoothstep(.0,.10,soft-.12+.08*fine));
  // Driving lanes and the strip in front of the docks.
  float ground=step(p.y,-1.12);
  float drift=2.6*(wNoise(p.zx*vec2(.11,.5))-.5)+.9*(fine-.5);
  float rut=.5+.5*sin(p.x*3.05+1.6*wNoise(p.zx*.04)+1.3*(soft-.5));
  float lane=ground*max(max(smoothstep(6.4,2.4,abs(p.x+108.+drift)),smoothstep(6.4,2.4,abs(p.x+130.+drift)))*(.45+.55*rut),smoothstep(-102.,-96.,p.x+drift)*step(p.x,0.)*(.45+.45*wNoise(p.zx*vec2(.9,.12))));
  lane=max(lane,ground*step(0.,p.x)*smoothstep(116.,98.,p.x)*(.4+.5*wNoise(p.zx*vec2(.9,.12))));
  // Curved approaches to the docks of the west side: two wheel tracks each.
  if(ground>.5&&p.x<-80.&&p.x>-106.){
   float bend=smoothstep(-96.,-106.,p.x),row=0.;
   ${tracks.map(z=>`{float d=abs(abs(p.z-(${z.toFixed(1)})+5.*bend*bend)-.98+.05*soft);row=max(row,smoothstep(.34,.16,d));}`).join('')}
   lane=max(lane*.55,row*(.72+.28*fine));
  }
  // The strip the yard vehicle keeps clear: scraped asphalt with streaks along the blade's way.
  if(ground>.5&&p.x<-114.&&p.x>-127.){
   vec2 o=vec2(p.x+${((ovalWay.xa+ovalWay.xb)/-2).toFixed(2)},p.z-clamp(p.z,${ovalWay.z0.toFixed(1)},${ovalWay.z1.toFixed(1)}));float d=length(o)-${((ovalWay.xa-ovalWay.xb)/2).toFixed(2)};
   float strip=smoothstep(1.02,.93,abs(d+.03*(fine-.5)));
   lane=max(lane*(1.-strip),strip*mix(1.,.30,step(abs(k.x),4.)*smoothstep(-2.9,-3.3,k.y)*smoothstep(-70.,-45.,k.y))*(.60+.40*smoothstep(.25,.6,wNoise(vec2(d*17.,p.z*.35+o.x*.2)))));
  }
  cover*=1.-lane*(.72+.28*fine);
  vec3 white=vec3(.86,.89,.94)*(.90+.10*soft);
  c=mix(c*mix(1.,.62,ground*lane),white,cover);
  rough=mix(rough,mix(.42,.86,cover),up);metal*=1.-cover;
 }else{
  float film=up*(p.y<-1.12?1.:.75);
  c*=1.-.52*film;rough=mix(rough,.09+.20*soft,film*.9);
 }
 #endif
}
`
// The hall floor: worn, half transparent above its mirror.
const polished=new Set()
function daylight(material){
 const lighting=s=>{
  Object.assign(s.uniforms,day)
  s.vertexShader='varying vec3 hallPos;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nhallPos=worldPosition.xyz;')
  const shared=material.onBeforeCompile===lighting&&!polished.has(material)
  applyFinish(material,s,shared);if(shared)oneForAll(material,s)
  s.fragmentShader=(weak()?'#define LEAN\n':'')+apertures+weatherGLSL+'\nvarying vec3 hallPos;\n'+s.fragmentShader.replace('#include <lights_physical_fragment>',`weather(diffuseColor.rgb,roughnessFactor,metalnessFactor,hallPos);\n#include <lights_physical_fragment>`).replace('#include <opaque_fragment>',`
   float beam=sunlit(hallPos);
   float stock=(1.-smoothstep(-8.,-7.,hallPos.z))*smoothstep(-56.4,-55.,hallPos.z)*(1.-smoothstep(14.2,15.,hallPos.y))*step(-55.5,hallPos.x)*step(hallPos.x,11.2);
   vec3 localIrradiance=vec3(.887,.91,.965);
   float nearRack=(1.-smoothstep(-7.,-3.,hallPos.z))*smoothstep(-61.,-57.,hallPos.z);
   float baseBounce=.92+.08*smoothstep(.03,1.68,hallPos.y);
   float ceiling=1.-.29*smoothstep(11.5,20.,hallPos.y);
   vec3 bounce=localIrradiance*(1.-stock*.347)*baseBounce*ceiling;
   bounce+=(1.-night)*vec3(.112,.071,.014)*smoothstep(52.,80.,abs(hallPos.x));
   float lampFalloff=.93+.07*cos(hallPos.x*.629-3.14)*cos(hallPos.z*.785-3.14);
   float outside=1.-step(abs(hallPos.x),79.95)*step(${(hall.from+.05).toFixed(2)},hallPos.z)*step(hallPos.z,${(hall.to-.05).toFixed(2)});
   bounce=mix(bounce*lampFalloff,outBounce+night*vec3(1.,.95,.86)*(3.*pools(hallPos)+4.2*wash(hallPos)),outside);lampFalloff=mix(1.,1.,outside);
   // Two light lines, bright desks and a softly lit ceiling in the control room.
   float room=step(abs(hallPos.x),20.95)*step(11.04,hallPos.z)*step(hallPos.z,22.9)*step(5.59,hallPos.y)*step(hallPos.y,9.96);
   float shade=smoothstep(23.5,20.5,abs(hallPos.x))*smoothstep(9.,12.,hallPos.z)*smoothstep(25.,22.,hallPos.z)*step(hallPos.y,5.5);
   bounce*=1.-.22*shade;
   float lines=exp(-1.1*abs(hallPos.z-14.05))+exp(-1.1*abs(hallPos.z-17.25));
   bounce=mix(bounce,vec3(1.30,1.265,1.19)*(.80+.42*lines+.62*smoothstep(7.5,9.9,hallPos.y)),room);lampFalloff=mix(lampFalloff,1.,room);
   vec3 direct=reflectedLight.directDiffuse+reflectedLight.directSpecular;
   // A clear coat dims the layer below it, so the difference can drop under zero.
   outgoingLight=max(outgoingLight-direct,vec3(0.))*bounce*lampFalloff+direct*(.042+beam*.958);
   ${polished.has(material)?`
   float wear=texture2D(roughnessMap,vRoughnessMapUv).g;
   float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
   diffuseColor.a=clamp(.835+wear*.18-.13*fresnel, .72,.955);
   float marks=abs(mod(hallPos.z+2.,4.)-2.);
   outgoingLight*=1.-.085*arc(marks-1.69,.057,.022)*step(-3.,hallPos.z)*step(hallPos.z,10.)*(1.-wear);
   `:''}
   #include <opaque_fragment>
  `)
 }
 material.onBeforeCompile=lighting
 // Materials without further shader edits share one compiled program.
 material.customProgramCacheKey=()=>material.onBeforeCompile===lighting&&!polished.has(material)?'daylight':String(material.id)
}

const calm=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const post3d=createPost({r,scene,cam,dynamic,groups:loose,apertures,unpack,fog:scene.fog.density,calm})
const governor=settledGovernor(r.getContext?.())
// Weak devices leave smooth edges to the temporal filter: with multisampling every program would start anew.
const samplesOf=level=>weak()?0:level.samples
if(live)post3d.target.samples=samplesOf(levels[governor.level])
const stage=live?rehearsal({r,scene,cam,target:post3d.target,hourly}):null
// First in the queue: what the simple picture at the start needs.
const draft=live?createDraft({r,scene,cam,fog:scene.fog,sunny:()=>day.night.value?.55:1}):null
if(draft){draft.programs();if(apple())r.getContext().paced?.hold()}
let skyDone=!live,core=null
function lightSky(){skyDone=true;firstSky.userData.paint();const e=scene.environment;scene.environment=probes.envYard.value=probes.envRoom.value=skyLight(r,firstSky);e.dispose();scene.background=skyNow.value=skyCube(r,firstSky)}
// Called between the stages of building. 'fresh': parts whose materials are complete by now.
function early(...fresh){
 if(!stage)return
 if(!skyDone&&stage.ready())lightSky()
 if(fresh.length)stage.announce(fresh)
 stage.tick()
}
if(stage){
 const shape=new T.BoxGeometry(),lit=(o,K=T.MeshStandardMaterial)=>{const m=new K(o);daylight(m);return m},flat=o=>hourly(new T.MeshBasicMaterial(o)),one=m=>new T.Mesh(shape,m),many=(m,g=shape)=>{const a=new T.InstancedMesh(g,m,1);a.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3);return a},coat={clearcoat:.5}
 early(many(lit()),one(lit()),one(flat()),many(flat()))
 // The library's own material for the sky, word for word, so that its program is ready as well.
 const sky=T.ShaderLib.backgroundCube,air=new T.ShaderMaterial({uniforms:T.UniformsUtils.clone(sky.uniforms),vertexShader:sky.vertexShader,fragmentShader:sky.fragmentShader,side:T.BackSide,fog:false})
 air.envMap=new T.WebGLCubeRenderTarget(1).texture
 const all=new T.Scene();all.add(one(air));r.setRenderTarget(post3d.target);r.compile(all,cam,scene);post3d.compile(levels[governor.level].blur,false);r.setRenderTarget(null)
 // Up to here: enough for a first picture without people and signs.
 core=new Set(r.info.programs);const {paced}=r.getContext();if(paced)paced.first=core.size
 early(one(flat({transparent:true})),one(lit({alphaTest:.5})),one(lit({transparent:true})),many(lit({transparent:true})),many(lit(coat,T.MeshPhysicalMaterial)),one(lit(coat,T.MeshPhysicalMaterial)))
 post3d.compile(levels[governor.level].blur);announcePhoto(r)
}
let probing=false,probed=0,aside=null,regrade=null
// Photographs hall, control room and yard in HDR and lights the scene with them. Between two steps the
// scene is as before, so pictures may be drawn meanwhile.
function *photo(k){
 let shot
 const shoot=photograph(r,scene,probePoints[k],post3d.target.samples)
 for(let i=0;!shot;i++){
  const home=cam.position.clone(),hidden=[floor,pond,...workforce.map(w=>w.p)].filter(o=>o.visible),auto=r.shadowMap.autoUpdate
  probing=true;for(const o of hidden)o.visible=false
  cam.position.set(...probePoints[k]);animate(fleetTime);landscape.sortTrees(cam,k==='yard',detail)
  r.shadowMap.autoUpdate=!!globalThis.studioImage;r.shadowMap.needsUpdate=true
  const step=shoot.next();if(step.done)shot=step.value
  r.shadowMap.autoUpdate=auto;for(const o of hidden)o.visible=true
  probing=false;cam.position.copy(home);animate(fleetTime);r.shadowMap.needsUpdate=true
  if(!shot)yield
 }
 const old=k==='hall'?scene.environment:k==='yard'?probes.envYard.value:probes.envRoom.value
 if(k==='hall'){scene.environment=shot;if(weak())probes.envRoom.value=shot}else if(k==='yard')probes.envYard.value=shot;else probes.envRoom.value=shot
 if(![scene.environment,probes.envYard.value,probes.envRoom.value].includes(old))old.dispose()
}
const captureProbe=k=>{for(const _ of photo(k));}
// With 'spread' only the surroundings of the viewer are taken at once, the others a few frames later.
let duePhotos=[],developing=null,sunless=false
function photoStep(){developing??=photo(duePhotos[0]);if(developing.next().done){developing=null;duePhotos.shift();if(sunless){sunless=false;probeLight()}}}
// Weak devices take the hall only: it lights the control room as well, and the yard keeps the light of the sky.
const probeOrder=()=>{if(weak())return ['hall'];const here=Math.abs(cam.position.x)>80?'yard':deck&&cam.position.z>11?'room':'hall';return [here,...['yard','hall','room'].filter(k=>k!==here)]}
function probeLight(){
 skylight.intensity=times[hour].ambient;probes.probeGain.value.set(times[hour].gain??1,times[hour].night?1.75:1.25,.92)
 post3d.reset()
}
function captureProbes(spread){
 while(developing)photoStep()
 const order=probeOrder()
 duePhotos=spread?order.slice(1):[];for(const k of spread?order.slice(0,1):order)captureProbe(k)
 probeLight()
}
// Paints the sky anew, moves the light and photographs hall and yard again.
function setTime(i){
 hour=(i+times.length)%times.length
 const t=times[hour];applyTime(t);haze.set(t.fog);scene.fog.color.set(t.fog)
 // The renderer keeps a converted copy per texture, so the old sky goes as a whole.
 const old=scene.background,sky=paintSky(r,t.sky);old.dispose()
 if(!probed||weak()){
  const e=probes.envYard.value,s=skyLight(r,sky);probes.envYard.value=s
  if(scene.environment===e)scene.environment=s;if(probes.envRoom.value===e)probes.envRoom.value=s
  e.dispose()
 }
 scene.background=skyNow.value=skyCube(r,sky)
 sun.color.set(t.sun);sun.intensity=t.power;skylight.intensity=t.ambient;nightGlow.visible=halos.visible=!!t.night
 r.shadowMap.needsUpdate=true;applyQuality()
 if(probed){captureProbes(!globalThis.studioImage);skylight.intensity=t.ambient}
 lightLabel(t.name)
}
// Changing the mood takes several hundred milliseconds. The last picture stays on top
// meanwhile and then dissolves into the new one. Further presses only move the target.
let fadeView=null,wanted=null,turning=false
const changeMood=()=>moodTo((wanted??hour)+1)
function moodTo(i){
 if(i===(wanted??hour))return
 wanted=i%times.length;toast('Licht und Wetter: '+times[wanted].name)
 if(globalThis.studioImage){setTime(wanted);wanted=null;return}
 if(!turning)turnMood()
}
function turnMood(){
 turning=true
 if(!fadeView){fadeView=document.createElement('canvas');fadeView.id='moodFade';r.domElement.after(fadeView)}
 fadeView.width=r.domElement.width;fadeView.height=r.domElement.height
 draw(0);fadeView.getContext('2d').drawImage(r.domElement,0,0);fadeView.className='on'
 // Two pauses: the copy is on the screen before the work starts.
 setTimeout(()=>setTimeout(()=>{
  try{setTime(wanted)}finally{wanted=null}
  const lift=()=>{
   if(duePhotos.length){setTimeout(lift,30);return}
   fadeView.className='';setTimeout(()=>{turning=false;if(wanted!==null&&wanted!==hour)turnMood();else wanted=null},calm?60:950)
  }
  setTimeout(lift,60)
 },30),30)
}
function draw(dt=1/60){
 cam.updateMatrixWorld();if(globalThis.studioImage)refreshScene(true)
 landscape.sortTrees(cam,Math.abs(cam.position.x)>80,detail)
 mirrors();post3d.render(dt)
}
// The mirror pictures are taken before the main picture, not in the middle of it: the renderer keeps lights per depth of
// nesting and would prepare every material anew when it changes between the two. The shadows stay with the main picture.
// After a jump they are not yet there, so that one time the mirror waits for them.
const mirrorEye=new T.Vector3(1e9,0,0),mirrorView=new T.Frustum(),mirrorMatrix=new T.Matrix4();let mirrorTaken=null,mirrorDue=true,mirrorStill=false
const mirrorTurn=new T.Quaternion(),turnNow=new T.Quaternion()
function mirrors(){
 mirrorTaken=null;const near=mirrorEye.distanceToSquared(cam.position)<4;if(!near)r.shadowMap.needsUpdate=true;mirrorEye.copy(cam.position);mirrorDue=!near
 cam.getWorldQuaternion(turnNow);mirrorStill=Math.abs(turnNow.dot(mirrorTurn))>.99998;mirrorTurn.copy(turnNow);if(!near||probing)return
 const m=cam.position.x<-80?pond:floor;if(!m.visible)return
 mirrorView.setFromProjectionMatrix(mirrorMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(!mirrorView.intersectsObject(m))return
 const due=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=false;m.onBeforeRender(r,scene,cam);r.shadowMap.needsUpdate=due;mirrorTaken=m
}
// Polished concrete. Filter the reflected image with a widening footprint.
const mirrorCode=Reflector.ReflectorShader.fragmentShader
const shader={...Reflector.ReflectorShader,uniforms:{...Reflector.ReflectorShader.uniforms,shine:{value:16}},
 vertexShader:'varying vec2 stoneUV;\n'+Reflector.ReflectorShader.vertexShader.replace('vUv = textureMatrix','stoneUV=uv;vUv = textureMatrix'),
 fragmentShader:'uniform sampler2D stone;uniform int shine; varying vec2 stoneUV;\n'+unpack+mirrorCode.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv=vUv.xy/vUv.w;
 vec4 base=vec4(0.);
 vec2 off=vec2(.0,.00016+.0006*texture2D(stone,stoneUV*vec2(26.,21.),2.5).g);
 for(int j=1;j<=shine;j++){
 off=mat2(-.7374,.6755,-.6755,-.7374)*off;
 base+=texture2D(tDiffuse,uv+off*vec2(1.5,3.4)*float(j),2.6);
 }
 base/=float(shine);base.rgb=unpack(base.rgb);base.rgb/=1.+.30*dot(base.rgb,vec3(.3333));`).replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+pack)}
let floor=new Reflector(new T.PlaneGeometry(161,hall.length+1),{textureWidth:1280,textureHeight:720,multisample:post3d.target.samples,color:0xbcbcbc,shader})
floor.position.y=-.018;floor.position.z=hall.mid;floor.rotation.x=-PI/2;scene.add(floor)
Object.assign(floor.getRenderTarget().texture,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const reflection=floor.onBeforeRender
let singles=null
// The picture in the mirror keeps the projection it was taken with, so it may be a little older.
// Even on the best levels every second one is enough while the view does not turn. Right after a jump it is always new.
// Without a mirror the polish shows one tone, taken from the air of the hour. The shader stays
// the same, so nothing has to be compiled when the level changes.
const resting=()=>!levels[governor.level].mirror||!mirrorDue&&frames>3&&frames%(mirrorStill&&!globalThis.studioImage?Math.max(2,governor.every):governor.every)!==0
floor.getReflectionCamera(cam).layers.set(0)
floor.onBeforeRender=function(...args){
 if(probing||mirrorTaken===floor||Math.abs(cam.position.x)>80)return
 // On all but the two best levels mirror and shadows take turns.
 if(resting())return
 const skip=[]
 for(const m of landscape.outdoors)if(m.visible){m.visible=false;skip.push(m)}
 for(const [m,c,d] of cells)if(m.visible&&c.distanceTo(cam.position)>24){m.visible=false;skip.push(m)}
 for(const [m] of smallParts)if(m.visible){m.visible=false;skip.push(m)}
 // Single parts further away than ten times their size are lost in the polish.
 if(!singles){singles=[];scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o===floor||o===pond||!o.frustumCulled)return;o.geometry.boundingSphere||o.geometry.computeBoundingSphere();const size=o.geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();if(size<5)singles.push([o,(14+10*size)**2])})}
 for(const [o,far] of singles)if(o.visible&&pos.setFromMatrixPosition(o.matrixWorld).distanceToSquared(cam.position)>far){o.visible=false;skip.push(o)}
 // Of people, the mirror needs only the outline, and only close by.
 for(const {model,p} of workforce){
  const near=pos.setFromMatrixPosition(p.matrixWorld).distanceToSquared(cam.position)<26**2
  for(const m of model.draw)if(m.visible&&!(near&&/^(skin|vest|male_worksuit01|shoes03)$/.test(m.name))){m.visible=false;skip.push(m)}
 }
 gather?.mirror(true);reflection.apply(this,args);gather?.mirror(false)
 for(const m of skip)m.visible=true
}
// Second mirror for standing water in the west yard. It is rendered only while the
// viewer is outside, when the hall floor mirror rests, so the cost stays level.
const pond=new Reflector(new T.PlaneGeometry(118,yard.length),{textureWidth:1280,textureHeight:720,multisample:post3d.target.samples,color:0xffffff})
pond.position.set(-138.75,-1.215,yard.mid);pond.rotation.x=-PI/2;pond.renderOrder=-3;scene.add(pond)
Object.assign(pond.getRenderTarget().texture,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const pondRender=pond.onBeforeRender
pond.getReflectionCamera(cam).layers.set(0)
pond.onBeforeRender=function(...args){
 if(probing||mirrorTaken===pond||cam.position.x>-80||resting())return
 const skip=[]
 for(const [m] of smallParts)if(m.visible){m.visible=false;skip.push(m)}
 floor.visible=slab.visible=yardMirror.ground.visible=false
 pondRender.apply(this,args)
 floor.visible=slab.visible=yardMirror.ground.visible=true
 for(const m of skip)m.visible=true
}
const yardMirror={map:{value:pond.getRenderTarget().texture},matrix:pond.material.uniforms.textureMatrix,unpack}
const {concrete,wear}=buildStone()
// The site was planned with the random numbers that follow those of the floor.
seed=1859910639
concrete.repeat.set(26,37*hall.length/228)
wear.repeat.set(26,37*hall.length/228)
floor.material.uniforms.stone={value:wear}
//@step 8 Hallenboden
early()
let slab=new T.Mesh(new T.PlaneGeometry(160,hall.length),new T.MeshStandardMaterial({map:concrete,bumpMap:concrete,bumpScale:.003,transparent:true,opacity:.85,roughness:.886,roughnessMap:wear}))
slab.position.z=hall.mid;slab.rotation.x=-PI/2;slab.position.y=.002;slab.receiveShadow=true;slab.renderOrder=-2;scene.add(slab)
const marking=paint.clone()
Object.assign(marking,{roughness:.74,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
function line(x,z,w,d,c=Y){box(x,c===W?.009:c===Y?.007:.005,z,w,.003,d,c,scene,0,cube,marking)}
// The marks are painted in the order they are built. The two walkways come first, crossings lie on top of them.
for(const s of sides)line(s*59.3,0,2.26,122,0x477774)
function fence(x,z,w,h=2.4,p=scene,base=0){
 const n=Math.ceil(w/2)
 for(let j=0;j<=n;j++)box(x-w/2+j*w/n,base+h/2,z,.058,h,.06,S,p)
 for(let y of [.08,h-.05])box(x,base+y,z,w,.05,.05,S,p)
 const old=range;range=140
 box(x,base+h/2-.02,z,w,h-.07,.004,B,p,0,cube,wireMat)
 range=old
}
function rail(x,z,w,base=0,h=1.1,p=scene){
 for(let j=0;j<=Math.ceil(w/2);j++)box(x-w/2+w*j/Math.ceil(w/2),base+h/2,z,.062,h,.06,D,p)
 for(let y of [.52,1])box(x,base+y*h,z,w,.064,.067,Y,p)
 box(x,base+.085,z,w,.17,.044,D,p)
}
// Suspended equipment hangs from the roof trusses or from the slab of the control room.
const ceilingAt=(x,z)=>Math.abs(x)<21&&z>loftSpace.from&&z<loftSpace.to?5.35:16.75
// Envelope, northlights, roof trusses, ducts, service lines
cast=false
for(const s of sides){
 for(let [y,h,c] of [[5,10,0xd9dbdd],[11.8,3.6,0xffedc8],[16.8,6.4,W],[.64,1.28,0x939a9d]]){
 const m=y===11.8?pane:paint
 if(y<10){
  let start=hall.from
  for(const end of [...gates(s).map(v=>v-2),hall.to]){
   box(s*(y===.64?79.92:80),y,(start+end)/2,.21,h,end-start-(y===.64?.022:0),c)
   if(y===5&&end<hall.to)box(80*s,7.25,end+2,.21,5.5,4,c)
   start=end+4
  }
 }else box(s*80,y,hall.mid,.21,h,hall.length,c,scene,0,cube,m)
 box(0,y,hall.mid+s*(hall.length/2-(y===.64?.08:0)),y===.64?159.97:160,h,.21,c,scene,0,cube,m)
 }
 for(let y of [3,6,9,10,11.8,13.6,16.6,19.6]){
  if(y>4)box(s*79.86,y,hall.mid,.11,.069,hall.length,S);box(0,y,hall.mid+s*(hall.length/2-.14),159.968,.069,.11,S)
 }
 for(let x=-79;x<=79;x+=2)box(x,10,hall.mid+s*(hall.length/2-.17),.064,20,.09,S)
 for(let z=hall.from+2;z<=hall.to-2;z+=2)if(!gates(s).some(a=>Math.abs(z-a)<2))box(s*79.83,10,z,.09,20,.064,S)
}
box(0,20.13,hall.mid,160,.24,hall.length,0xbfc5c9,scene,0,cube,lit)
for(let x=-79;x<80;x+=.62)box(x,19.92,hall.mid,.12,.14,hall.length,0x959da1,scene,0,cube,lit)
for(let z=hall.from;z<=hall.to-4;z+=8){
 for(let y of [16.91,19.69]){
  box(0,y,z,160,.28,.116,S)
  for(let s of sides)box(0,y+s*.144,z,159.96,.051,.36,W)
 }
 for(let j=0;j<64;j++)box(-78.75+j*2.5,18.3,z,.123,3.68,.16,W,scene,j%2?.732:-.732)
 for(let x=-75;x<=75;x+=10){
  if(z+7>hall.to)continue
  box(x,19.84,z+3.5,3.55,.12,6.42,0xfff1cb,scene,0,cube,pane)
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
 tube(x,16.41,hall.mid,.19,hall.length,.19,red,scene,0,PI/2)
 tube(x+2,17.93,hall.mid,.89,hall.length-4.6,.89,S,scene,0,PI/2)
 for(const s of sides){tube(x+2,17.93,hall.mid+s*(hall.length/2-2.3),.97,.07,.97,D,scene,0,PI/2);tube(x,16.41,hall.mid+s*(hall.length/2-.16),.36,.05,.36,D,scene,0,PI/2)}
 for(let z=hall.from+4;z<=hall.to-4;z+=3)tube(x+2,17.93,z,.94,.083,.94,D,scene,0,PI/2)
}
cast=true
for(let x of [-79,-56,56,79,-28,0,28])for(let z of [...[81,96,111,127,142].map(z=>z+NORTH),-32,-7,25,50,61,88]){
 if(z<-62&&(x===56||x===-56)||Math.abs(x)<50&&z<0&&z>-60||z===61&&x===0||Math.abs(x)===79)continue
 box(x,8.5,z,.5,17,.54,0xc1c6cc);box(x,.72,z,.62,1.44,.66,Y)
 for(let h of [.47,1.08])box(x,h,z,.626,.19,.668,K)
 solid(x,z,.67,.71);shadow(x,z,2.4,2.4)
 // The columns stand between two trusses and carry a girder that links them.
 const first=hall.from+8*Math.floor((z-hall.from)/8)
 box(x,16.9,first+4,.30,.44,8,0xc1c6cc);for(const h of [-.2,.2])box(x,16.9+h,first+4,.44,.05,8,W)
 box(x,16.65,z,.78,.05,.82,W);for(const e of sides)box(x,16.3,z+e*.40,.05,.66,.26,0xc1c6cc)
}

//@geometry
//@step 16 Regale und Fördertechnik
// The vehicles come from the packed geometry, which is there from the mark above on.
if(stage){const body=machine('Chassis',daylight),row=new T.InstancedMesh(body.geometry,body.material,1);row.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3);early(body,row)}
// Reusable moulded bins, cartons, transport trays
// Upper half: the four sides. Lower half: the inset lid with its raised rim.
const binSkin=texture(256,320,(u,w,H)=>{
 const h=160
 u.fillStyle='#e9e9e9';u.fillRect(0,h,w,h);u.fillStyle='#8f8f8f';u.fillRect(9,h+8,w-18,h-16);u.fillStyle='#d2d2d2';u.fillRect(12,h+12,w-24,h-23)
 for(const x of [70,127,184]){u.fillStyle='#b3b3b3';u.fillRect(x,h+20,3,h-40);u.fillStyle='#ececec';u.fillRect(x+3,h+20,2,h-40)}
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
const crate=new T.BoxGeometry()
{const a=crate.attributes.uv;for(let i=0;i<24;i++)a.setY(i,i>7&&i<16?a.getY(i)*.5:.5+a.getY(i)*.5)}
// Pallet loads: layers of cartons in bond, with joints, tape and a few labels.
const stackSkin=texture(512,512,(u,w,h)=>{
 for(let row=0;row<4;row++)for(let k=-1;k<3;k++){
  const cw=w/(row%2?3:2),x=k*cw,y=row*h/4,v=206+Math.floor(rand()*44)
  u.fillStyle='rgb('+v+','+v+','+v+')';u.fillRect(x,y,cw,h/4)
  u.fillStyle='#ffffff66';u.fillRect(x+cw*.44,y,cw*.12,h/4*.26)
  u.fillStyle='#2a1c10c0';u.fillRect(x-1.5,y,3,h/4);u.fillRect(x,y-1.5,cw,3.4)
  if(rand()<.5){u.fillStyle='#fff';u.fillRect(x+cw*.66,y+h*.13,cw*.2,h*.05);u.fillStyle='#333';for(let j=0;j<9;j++)u.fillRect(x+cw*.68+j*cw*.018,y+h*.14,1+j%2,h*.03)}
 }
})
const stackMat=new T.MeshStandardMaterial({map:stackSkin,roughness:.8})
const goods=createGoods({texture,box,range:v=>range=v})
goods.material.userData.cell=48
const binMat=new T.MeshStandardMaterial({map:binSkin,roughness:.35}),paperMat=new T.MeshStandardMaterial({map:paperSkin,roughness:.79})
const labelTex=texture(1024,1000,u=>{
 let seed=77
 for(let n=0;n<32;n++){u.save();u.translate(n%4*256,Math.floor(n/4)*125);const own=()=>(seed=seed*16807%2147483647)/2147483647,rand0=rand;stamp(u,256,125,n?own:rand0,n);u.restore()}
})
function stamp(u,w,h,rand,n){
 u.fillStyle='white';u.fillRect(0,0,w,h);u.fillStyle='#121821'
 u.font='bold 24px Arial';u.fillText('B '+(104+n*37)+'  '+String(233+n*61).padStart(4,'0'),12,24)
 for(let i=13;i<241;i+=2+Math.floor(rand()*4))u.fillRect(i,34,Math.ceil(rand()*3),55)
 u.font='16px monospace';u.fillText('00 452814 '+String(652245+n*7919).padStart(8,'0'),20,112)
}
// Shippers of three kinds of goods: plain kraft, white with a printed band, dark recycled board.
function carton(x,y,z,w,h,d,p=scene,look=0){
 if(look===4){
  // Folding plastic crate: ribbed walls, stiff rim, closed handle, lid.
  const c=[0x2f6fae,0x3c8a55,0x9a3b30][(p.no??p.id)%3],keep=range
  box(x,y+h*.49,z,w-.016,h*.94,d-.016,c,p,0,cube,binMat);range=70
  for(const e of [.05,.965])box(x,y+h*e,z,w,h*.07,d,c,p)
  for(const s of sides)for(const e of sides)box(x+s*(w/2-.012),y+h/2,z+e*(d/2-.012),.03,h,.03,c,p)
  range=34
  for(const s of sides){for(const e of [-.17,0,.17])box(x+e,y+h*.5,z+s*(d/2-.006),.012,h*.84,.012,c,p);box(x+s*(w/2-.004),y+h*.76,z,.012,.035,.13,K,p);box(x+.14,y+h*.42,z+s*(d/2+.001),.14,.072,.005,W,p,0,cube,labelMat)}
  range=keep;return
 }
 if(look===3){
  // Printed shelf-ready carton.
  const c=[0xb8402f,0x2f7a86,0xd39a2e,0x5c4a86][(p.no??p.id)%4],keep=range
  box(x,y+h/2,z,w,h,d,c,p,0,cube,paperMat);range=70
  box(x,y+h*.13,z,w+.003,h*.20,d+.003,0xf0ede4,p,0,cube,paperMat);range=34
  for(const s of sides){box(x-w*.12,y+h*.64,z+s*(d/2+.0015),w*.44,h*.26,.002,0xf6f3ea,p);box(x-w*.12,y+h*.64,z+s*(d/2+.0025),w*.32,h*.09,.002,c,p);box(x+s*(w/2+.0015),y+h*.64,z,.002,h*.26,d*.5,0xf6f3ea,p);box(x+w*.3,y+h*.55,z+s*(d/2+.001),.12,.072,.005,W,p,0,cube,labelMat)}
  range=keep;return
 }
 const tone=p.no===undefined?rand()<.5:p.no%2>0
 box(x,y+h/2,z,w,h,d,[tone?0xd4ae7d:0xc59b68,tone?0xdedbd2:0xd5d1c7,tone?0xa9845a:0x9f7a50][look],p,0,cube,paperMat)
 box(x,y+h,z,w*.104,.004,d-.009,[0xeedfc0,0xf3f1ea,0x7c6345][look],p)
 if(look){
  const keep=range;range=110
  if(look===1){box(x,y+h*.20,z,w+.003,h*.17,d+.003,0x2f5f86,p,0,cube,paperMat);range=40;for(const s of sides)box(x-w*.24,y+h*.62,z+s*(d/2+.0015),w*.34,h*.16,.002,0x2f5f86,p)}
  else{box(x,y+h*.86,z,w+.003,h*.05,d+.003,0x3d4a40,p,0,cube,paperMat);range=40;for(const s of sides)box(x-w*.22,y+h*.42,z+s*(d/2+.0015),w*.26,h*.30,.002,0x3d4a40,p)}
  range=keep
 }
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
   // One tie joins both feet of a stand.
   if(s>0)box(x,.27,b,.776,.045,.045,S)
  }
 }
 range=33
 for(let j=.043;j<len;j+=.074)tube(x,mix(y,end,j/len)-.034,z-len/2+j,.065,.77,.065,S,scene,PI/2)
 range=300
 box(x,(y+end)/2-.074,z,.77,.012,Math.hypot(len,end-y),D,scene,0,cube,paint,tilt)
 solid(x,z,.912,len)
 shadow(x,z,2.41,len*1.5)
}
const aisles=Array.from({length:F.lanes},(_,i)=>-53.2+i*5.6),stations=aisles.map(x=>x+11.2)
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
   if(i===9&&s<0&&l>=1&&l<=4){for(let [mid,size] of [[-38,36],[-11,6]])box(x+s*2.132,y-.05,mid,.096,.137,size+.021,S)}else if(s>0&&F.levels.includes(l))for(const [mid,size] of [[-32.6,46.8],[-8.1,.2]])box(x+2.132,y-.05,mid,.096,.137,size,S)
   else box(x+s*2.132,y-.05,-32,.096,.137,48.021,S)
   box(a,y-.067,-7.974,1.44,.099,.048,S)
   range=38
   for(let j=0;j<72;j++){
    const z=-8-(j+.5)*2/3
    if(!F.levels.includes(l)&&(l+i)%3===0&&Math.abs(z-(s===1?-13-2*(l%4):-47-2*(i%3)))<.45)continue
    if(i===9&&((s<0&&l>=1&&l<=4&&z> -20&&z< -14)||(s>0&&l===2&&z> -19&&z< -14)))continue
    if(rand()<[.055,.167,.115][Math.floor(i/F.lines)]||(s===1&&F.levels.includes(l)&&(Math.abs(z-F.bay(i,0))<.48||Math.abs(z-F.bay(i,2))<.48)))continue
    let v=rand()+[.042,0,-.138][Math.floor(i/F.lines)],h=.281+Math.floor(rand()*3)*(v>=.74?.087:.049)
    let col=v<.39?0xffd414:v<.67?0xbebfc0:v<.74?(i<6?0x466379:0x484f5a):[0xe0c7a5,0xb18b66,0xd5b88f][(i+j)%3]
    // Free for the storage lift in front and for the third place of the shuttle.
    if(s===1&&F.levels.includes(l)&&(j<3||Math.abs(z-F.bay(i,1))<.48))continue
    range=(j<3||i===0||i===F.lanes-1)?130:38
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
 sign('SSI FLEXI   ·   A'+num(i+1),x,14.73,-6.688,1.6,.337)
 const lift=group(x,0,-7.08)
 box(0,-.118,0,1.182,.186,1.205,Y,lift)
 for(let j=-6;j<=6;j++)tube(0,-.038,j*.085,.071,.938,.071,S,lift,PI/2)
 for(let s of sides){
  box(s*.538,.067,0,.139,.472,1.22,D,lift)
  box(s*.537,.251,0,.131,.052,1.23,Y,lift)
 }
 solid(x,-7.042,1.686,1.61)
 handover(x,F.combOut,1);handover(x+F.storeX,F.combOut,1,true,1)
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
// People and vehicles ignore a camera that flies along or rides on a vehicle.
let ride=null
const ahead3=new T.Vector3()
const away=()=>deck||follow||!!ride?.on
let inLane=0,fleetTime=10.86
let onWay=0
const transit=new Transit(fleetTime)
// 'plant': time for vehicles, docks and jobs where they take turns with the picture, see relay. Below zero: not this time.
function advanceFleet(dt,person=null,plant=dt){
 if(plant>=0){
  if(Math.abs(fleetTime-transit.time)>1e-7)transit.reset(fleetTime)
  fleetTime=transit.step(plant,person)
  transit.due=docks.step(plant,fleetTime,away()?null:cam.position)
  if(annex)annex.step(plant,fleetTime,away()?null:cam.position)
 }
 // No station takes more than a tenth of a second at once. In the time lapse that makes several steps per picture,
 // otherwise the stations would fall behind the hall that feeds them.
 const n=Math.max(1,Math.ceil(dt/.1-1e-9))
 for(let k=0;k<n;k++)advanceStations(dt/n)
 if(plant<0)return
 putWall.wall.spur.feed(fleetTime,autoStore.store.real);putWall.wall.combine.feed(fleetTime,autoStore.store.real)
 if(relief){relief.step(plant,{x:cam.position.x,z:cam.position.z,low:!away()&&cam.position.y<2.1},fleetTime);extras.heed(relief.rounds.people)}
 fleetUpdates.forEach(fn=>fn(fleetTime))
}
function advanceStations(dt){
 const eye=away()?null:cam.position
 if(extras)extras.step(dt,eye)
 if(pocketSorter)pocketSorter.step(dt)
 if(service)service.step(dt,follow||ride?.on?null:cam.position)
 if(pickCell)pickCell.step(dt)
 if(longGoods)longGoods.step(dt,eye)
 if(training)training.step(dt,eye)
 if(heavyLift)heavyLift.step(dt,eye)
 if(freezer)freezer.step(dt,eye)
 if(baler)baler.step(dt,eye)
 if(washer)washer.step(dt,eye)
 if(autoStore){const p=cam.position,d=cam.getWorldDirection(ahead3);autoStore.step(dt,{x:p.x,z:p.z,dx:d.x,dz:d.z,low:!!eye&&p.y<2.1});toteLine.step(dt,{x:p.x,z:p.z,dx:d.x,dz:d.z,away:!eye})}
 if(mobileRacks)mobileRacks.step(dt,eye)
 if(amadeus)amadeus.step(dt,eye)
 if(reachTruck)reachTruck.step(dt,eye)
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
 sign('FB '+(201+n),0,.21,-.432,.129,.021,g,PI,'#e3e2da','#141414')
 sign('FASTBOT',.107,.106,-.423,.187,.045,g,PI,'transparent','#ececec')
 box(0,.213,.42,.359,.041,.009,0x161a1d,g,0,round,casing)
 box(0,.211,.427,.262,.009,.006,0xffa223,stop,0,round,emit)
 range=old
 const pools=[]
 for(let s of sides){
   const color=s>0?0x00d4a6:0x245aff
   glow(0,.042,s*.364,.171,.012,.027,color,g)
   for(let j=0;j<2;j++){
     pools.push(softSpots.add(g,0,.015,s*.415,j?.393:.867,j?.354:.67,color,j?.96:.48,true))
   }
 }
 stop.visible=false
 g.userData={deck,stop,motors,pools}
 return g
}
function positionRobot(g,id){
 const a=transit.vehicles[id],{deck,stop,motors,pools}=g.userData
 g.position.set(a.x,0,a.z);g.rotation.y=a.yaw
 deck.position.y=a.round.deck(a.clock-a.begin)
 stop.visible=a.blocked||a.waiting
 for(let j=0;j<4;j++)pools[j].tone=stop.visible?0xff8500:j<2?0x2550ff:0x03c488
 motors.forEach((m,j)=>m.rotation.x=a.angle+(j?-1:1)*a.heading*.255/.097)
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
// d: sign of the way from the belt to the comb. set: here the bot sets a tote down, so the belt climbs behind the fingers.
// post: side of the upright, away from the turn of the bot.
function handover(x,z,d,set=d<0,post=-1){
 const old=range
 const pickup=!set
 range=57
 function band(a,b,y0,y1,joints=[]){
   const length=Math.hypot(b-a,y1-y0),pitch=d*Math.atan2(y1-y0,b-a)
   const mid=z-d*(a+b)*.5,y=(y0+y1)*.5,high=u=>mix(y0,y1,(u-a)/(b-a))
   for(const s of sides){
     box(x+s*.361,y-.023,mid,.033,.059,length,S,scene,0,cube,steel,pitch)
     box(x+s*.381,y-.014,mid,.009,.021,length,0x40464a,scene,0,cube,paint,pitch)
   }
   // Every waiting place has a belt of its own, so one tote can stand while the next one drives up.
   ;[a,...joints].forEach((p,k,l)=>{
     const q=k<joints.length?l[k+1]-.032:b
     box(x,(high(p)+high(q))/2-.022,z-d*(p+q)*.5,.695,.044,length*(q-p)/(b-a),0x282a2a,scene,0,cube,tyre,pitch)
     tube(x,high(p)-.032,z-d*p,.062,.716,.062,ink,scene,PI/2)
     for(const s of sides)tube(x+s*.384,high(p)-.032,z-d*p,.027,.012,.027,S,scene,PI/2)
   })
 }
 // Light barrier where the front of a waiting tote stands.
 function barrier(at,y){
   range=24
   for(const s of sides){box(x+s*.397,y-.012,at,.022,.15,.034,S,scene,0,cube,steel);box(x+s*.392,y+.076,at,.034,.052,.03,K)}
   glow(x-.392,y+.106,at,.012,.008,.012,0xff961a);glow(x+.374,y+.076,at,.004,.014,.014,0xd8262e)
   range=57
 }
 // Five satin metal tines with rounded noses and recessed belts.
 for(let k=-2;k<=2;k++){
   const u=x+.126*k
   if(pickup)box(u,.622,z+d*.187,.079,.046,1.103,S,scene,0,round,steel)
   else box(u,0,z,1,1,1,S,scene,0,bladeSide,steel,0,d>0?PI:0)
   tube(u,.623,z+d*.733,.044,.078,.044,S,scene,PI/2)
   box(u,.647,z+d*.185,.072,.006,1.097,0xa3a5a6,scene,0,round,steel)
   for(const s of sides)box(u+.038*s,.632,z+d*.171,.004,.015,1.095,0x656a6e)
   if(!pickup){
     const angle=d*Math.atan2(.0585,.44)
     box(u,.676,z-d*.59,.072,.006,.457,0xa3a5a6,scene,0,cube,steel,angle)
   }else{
     box(u,.624,z-d*.59,.078,.046,.46,S,scene,0,round,steel)
     box(u,.648,z-d*.59,.072,.004,.46,0xa3a5a6,scene,0,cube,steel)
   }
 }
 const joints=l=>l.slice(1).map((p,k)=>Math.abs((p+l[k])/2-z))
 if(pickup&&d>0){
   band(.82,2.96,.65,.65,[1.613,2.463])
   for(const at of F.outPlaces.slice(1,3))barrier(at+.37,.65)
 }else if(d>0){
   // To the storage lift: level, with four waiting places.
   band(.82,4.76,F.storeBelt,F.storeBelt,joints(F.storePlaces))
   for(const at of F.storePlaces.slice(0,2))barrier(at-.37,F.storeBelt)
 }else if(pickup){
   band(.82,4.59,.65,1.21,joints(F.backPlaces.slice(0,4)).slice(0,3))
   band(4.59,5.154,1.21,1.21)
   barrier(F.backPlaces[1]-.37,.65)
 }else{
   band(.82,4.59,.7085,1.21,[3.071,3.853])
   band(4.59,5.154,1.21,1.21)
   barrier(F.places[1]+.37,1.115);barrier(F.places[0]+.37,1.21)
 }
 // One upright on the camera side. The returning vehicle uses the
 // adjacent open lane, leaving clearance for the far side of the turn.
 const postZ=z-d*.799
 const p=x+post*.515
 box(p,.58,postZ,.122,1.16,.127,S)
 box(p,.029,postZ,.208,.058,.214,S)
 box(p,1.166,postZ,.128,.023,.133,K)
 box(p-post*.083,.823,postZ,.046,.119,.084,K)
 glow(p-post*.111,.832,postZ,.012,.015,.03,0x00fb98)
 box(p-post*.084,.616+(pickup?0:.06),postZ,.168,.078,.139,S)
 for(const s of sides){
   for(const v of sides)tube(p+s*.079,.062,postZ+v*.081,.024,.012,.024,D)
   // The two parallel registration strips flare at the mouth.
   line(x+s*.051,z+d*.575,.015,2.594,0x737d81)
   box(x+s*.051,.008,z+d*.575,.007,.002,2.59,0xc0c6c5,scene,0,cube,marking)
   box(x+s*.094,.009,z+d*1.962,.014,.006,.21,0x8c9398,scene,0,cube,steel,0,d*s*.432)
   const a=x+s*.546,b=z-d*(d<0?4.499:pickup?2.894:4.3),h=d<0?1.129:pickup?.615:.673
   box(a,h/2,b,.116,h,.136,S)
   box(a,.03,b,.209,.06,.214,S)
   box(x+s*.449,h-.008,b,.201,.107,.178,S)
 }
 solid(p,postZ,.187,.205)
 solid(x,z-d*(d<0?2.041:pickup?1.183:2.02),.792,d<0?5.745:pickup?3.81:5.48)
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
 // Storage lift beside the front of the rack. It turns the tote on its way up and pushes it onto the shelf, where the
 // shuttle takes it.
 const store=group(x+F.storeX,F.storeBelt,F.front),plate=group(0,0,0,store)
 box(0,-.12,0,.78,.09,.80,Y,store);box(0,-.055,0,.66,.04,.50,D,plate)
 for(let j=-3;j<=3;j++)tube(j*.095,-.02,0,.04,.47,.04,S,plate,0,PI/2)
 for(const s of sides){
  box(s*.30,.02,-.47,.09,.46,.12,D,store)
  box(x+F.storeX+s*.30,4.05,F.front-.60,.10,8.1,.13,S);box(x+F.storeX+s*.30,4.05,F.front-.525,.045,8.0,.03,K)
  box(x+F.storeX+s*.30,.03,F.front-.60,.22,.06,.26,D)
 }
 box(x+F.storeX,8.16,F.front-.60,.86,.20,.30,D);box(x+F.storeX,.30,F.front-.74,.36,.40,.22,Y)
 solid(x+F.storeX,F.front-.14,.92,1.3);shadow(x+F.storeX,F.front,1.7,1.9)
 // The one tote in eight beats that comes filled from the gates. It waits up at the rear until the shuttle is there.
 const fresh=F.rounds.find(r=>r.i===i&&!r.taken),came=12*fresh.m-F.phase(fresh.j)+fresh.filled+F.toRear(fresh.gate,i)
 const freshTop=levelHeight(F.levels[fresh.k%4]),gone=12*fresh.m-F.phase(fresh.j)+F.turn(i,fresh.k-4*fresh.turns).got-fresh.lead-F.turnTime*fresh.turns-came
 fleetUpdates.push(t=>{
  const elapsed=t-F.handover(i,0),n=Math.floor(elapsed/12),q=F.mod(elapsed,12)
  const top=k=>levelHeight(F.levels[F.mod(k,4)])
  lift.position.y=mix(top(n),.65,ease(q,0,3.14))+(top(n+1)-.65)*ease(q,F.liftGone,10.6)
  const w=F.mod(t-came,96);rear.position.y=F.H+(freshTop-F.H)*(ease(w,1.25,5.75)-ease(w,gone,gone+3.68))
  const next=elapsed+F.storeLead,m=Math.floor(next/12),g=F.mod(next,12)
  store.position.y=F.turn(i,m).full?F.storeBelt:F.storeLift(g,top(m));plate.rotation.y=PI/2*(1-(F.turn(i,m).full?0:ease(g,1.6,3.8)-ease(g,6.5,8.6)))
  cars.forEach(({g,fork},k)=>{
    const {q,w,z}=F.shuttleAt(i,k,t),out=F.fork(q,w)
    g.position.z=z;fork.position.x=out;fork.position.y=-.085*(1-ease(out,0,.12))
  })
 })
}
aisles.forEach(rack)
for(const b of F.net.bots)robot(b.id)
fleetUpdates.push(()=>bots.forEach(positionRobot))
for(let x of [-47.6,-14,42]){
 box(x,15.43,-6.769,5.824,1.261,.202,D)
 logoPlate(x,15.43,-6.663,5.81)
}
for(let z of [-2.97,10.97])line(-.1,z,111,.057,W)
// The robot field is entered only at marked points: stop bar, floor pictogram and post sign.
for(const s of sides)for(const z of [-1.7,9.7]){
 for(let k=0;k<5;k++)line(s*56.1+k*.0,z-.72+k*.36,1.1,.18,Y)
 sign('STOPP  ·  FTF-VERKEHR',s*57.1,.0135,z,1.7,.26,scene,-s*PI/2,'#ffd400','#15191f',-PI/2)
 tube(s*56.1,1.05,z+1.15,.05,2.1,.05,S);box(s*56.1,.03,z+1.15,.24,.06,.24,D)
 for(const e of sides)sign('⚠  FAHRERLOSE TRANSPORTFAHRZEUGE',s*56.1+e*.034,1.92,z+1.15,1.05,.24,scene,e*PI/2,'#ffd400','#15191f')
 for(const e of sides)sign('Zutritt nur für unterwiesenes Personal',s*56.1+e*.034,1.70,z+1.15,1.05,.13,scene,e*PI/2,'#f4f4f0','#1d2126')
}
// Crossover bridges: the walkway passes above the pallet lines with full load
// clearance. The stairs can be climbed in the walk-through. One spans the line at
// z=35. The others climb over the merging lines of the pallet hall, which cut its floor
// into strips: the second one leads from the main hall to SSI Exyz, the third one to the island between WA 03 and WA 04.
const crossovers=[
 {x:59.3,z:35,alongX:false,top:2.85,half:1.15,run:2.95},
 ...[100.62,108.1,118.4,128.58].map(z=>({x:60,z:z+NORTH,alongX:true,top:3.3,half:1.0,run:3.4})),
 // Viewing platform beside the grid of the AutoStore, a little below the robots.
 {x:27.66,z:75.6,alongX:false,top:5.6,half:1.9,run:7.2}
]
for(const {x:X,z:Z,alongX,top,half,run} of crossovers){
 const n=Math.round(top/.19),len=Math.hypot(run,top),slope=Math.atan2(top,run)
 // u runs along the walkway, v across it.
 const put=(v,y,u,w,h,l,c,tilt=0)=>alongX?box(X+u,y,Z+v,l,h,w,c,scene,-tilt):box(X+v,y,Z+u,w,h,l,c,scene,0,cube,c===S?steel:paint,tilt)
 const block=(v,u,w,l)=>alongX?solid(X+u,Z+v,l,w):solid(X+v,Z+u,w,l)
 put(0,top-.03,0,1.0,.06,half*2,0x565d62);for(const e of sides)put(e*.53,top-.10,0,.06,.22,half*2+.1,D)
 for(let u=-Math.floor(half/.2)*.2;u<half;u+=.2)put(0,top+.002,u,.98,.006,.012,S)
 for(const d of sides){
  const mid=d*(half+run/2)
  for(let j=0;j<n;j++){
   const y=top*(1-(j+1)/n),u=d*(half+(j+.5)*run/n)
   if(y>.05){put(0,y+top/n*.5-.02,u,.98,.04,run/n+.03,0x62696e);put(0,y+top/n*.5+.002,u+d*(run/n*.5-.01),.98,.006,.035,Y)}
  }
  for(const e of sides){
   put(e*.53,top/2-.08,mid,.05,.24,len,D,d*slope)
   for(const h of [.55,1.08])put(e*.53,top/2+h,mid,.045,.045,len,Y,d*slope)
   for(let j=0;j<=3;j++){const u=j/3;put(e*.53,top*(1-u)+.52,d*(half+u*run),.045,1.12,.045,Y)}
   put(e*.53,(top-.2)/2,d*half,.09,top-.2,.09,D);put(e*.53,.02,d*half,.2,.04,.2,K)
   put(e*.53,.02,d*(half+run),.16,.04,.2,K)
   block(e*.53,d*(half+run/2),.06,run)
  }
  block(0,d*(half+.25),1.0,run*1.05)
  const s=d*(half+.03);sign('ÜBERGANG  ·  Handlauf benutzen',alongX?X+s:X,top+1.42,alongX?Z:Z+s,1.06,.2,scene,alongX?d*PI/2:d>0?0:PI,'#1b5fa8','#ffffff')
  for(const e of sides)put(e*.53,top+.95,d*half,.045,1.1,.045,Y)
  const foot=d*(half+run+.35);if(alongX)line(X+foot,Z,.1,1.5,Y);else line(X,Z+foot,1.5,.1,Y)
  // Marked way to the stairs of the pallet hall.
  if(alongX){
   const a=foot+d*.1,b=d>0?12.6:-9.6;line(X+(a+b)/2,Z,Math.abs(b-a),1.1,0x477774)
   for(const e of sides)line(X+(a+b)/2,Z+e*.59,Math.abs(b-a),.08,W)
  }
 }
 for(const e of sides){for(const h of [.55,1.08])put(e*.53,top+h,0,.045,.045,half*2,Y);put(e*.53,top+.07,0,.02,.14,half*2,Y)}
}
// Pedestrian crossings where forklifts and the route train cut across the green walkways: see ancillary.js.
const truckCrossings=[[1,-15.6],[1,-27],[-1,48.7]]
for(const [s,z] of truckCrossings){
 for(let k=-3;k<=3;k++)line(s*59.3+k*.30,z,.16,2.6,W)
 for(const e of sides){line(s*59.3,z+e*1.62,2.26,.12,Y);sign('◄  STAPLERVERKEHR  ►',s*59.3,.0135,z+e*2.05,1.7,.26,scene,0,'#ffd400','#15191f',-PI/2)}
}
for(let x=-54;x<55;x+=2.8)for(let z of [0,4,8])line(x,z,.06,.06,D)
for(let s of sides){
 for(let k of sides)line(s*59.3+k*1.13,0,.091,122,W)
 for(let j=-55;j<60;j+=9)if(!truckCrossings.some(([e,z])=>e===s&&Math.abs(z-j)<2.6))sign('↑',s*59.3,.012,j,.85,.89,scene,0,'transparent','#ffffff',-PI/2)
}
for(let i=0;i<11;i++){
 const x=-54.6+i*1.049
 box(x,.014,13.4,.793,.027,1.371,D)
 box(x,1,13.94,.514,1.903,.481,K)
 box(x,1.839,13.94,.545,.223,.502,Y)
 box(x,1.39,13.68,.328,.496,.047,D)
 if(i%3!==1&&i!==7)glow(x,1.386,13.65,.119,.038,.021,0x00f585)
 solid(x,13.41,.912,1.6)
 if(i%3!==1&&i!==7)robot(i+70,false).position.set(x,0,13.16)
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
 const docked=i%3!==1&&i!==7
 for(let j=0;j<5;j++)box(x,1.261+.053*j,13.611,.12,.031,.009,docked&&j<=i%5?0x10ff4f:0x0d1210,scene,0,cube,docked&&j<=i%5?emit:paint)
 if(!docked)glow(x,1.50,13.611,.03,.03,.009,0x3a78ff)
 sign('C  '+num(i+1),x,1.811,13.671,.252,.089,scene,PI)
}
fence(-49.15,14.32,11.79)
sign('FASTBOTS   /   LADESTATION',-49.15,2.72,14.25,3.11,.4,scene,PI)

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
  // The tote from above, the article to take in yellow.
  if(stage<2){
   u.strokeStyle='#223c56';u.lineWidth=3;u.strokeRect(382,53,112,67)
   for(let s=o.picked;s<F.perTote;s++){const [a,b]=F.spot(o.picked,s,F.pickTime-2);u.fillStyle=s===o.picked?'#ffc800':'#7d95a5';u.fillRect(438+a*168-11,86.5+b*150-13,22,26)}
  }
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
 handover(x,F.combIn,-1)
 // Beside it the way back for part-used totes: across the platform of the lift, down the belt and onto a comb of its own.
 const bx=x+F.backX
 conveyor(bx,18.62,2.12,1.21);handover(bx,F.combIn,-1,false,1)
 const table=group(bx,1.21,17.062);let used=null
 tube(0,-.021,0,.737,.036,.737,0x41464a,table);for(let a=-2;a<=2;a++)box(.119*a,-.005,0,.079,.009,.511,S,table)
 tube(bx,.588,17.062,.451,1.171,.451,S);solid(bx,16.8,1.034,1.58)
 for(let u=x+1.68;u<bx+.36;u+=.09)tube(u,1.183,19.68,.05,.52,.05,S,scene,0,PI/2)
 fleetUpdates.push(t=>{
  const n=F.totesAt(t,i,32);if(used?.n!==n)used=F.order(i,n)
  const q=transferAge(used,t),z=F.drained(used)||q<F.cornerTime?null:F.backPose(x,F.along(used.trip.outbound,q))[2]
  table.rotation.y=z===null?0:PI/2*(1-F.swivel(z)+ease(q,35.7,37.2));table.position.y=1.21+(z===null?0:.036*Math.sin(PI*F.swivel(z)))
 })
 const turntable=group(x,1.21,17.062)
 tube(0,-.021,0,.737,.036,.737,0x41464a,turntable)
 for(let a=-2;a<=2;a++)box(.119*a,-.005,0,.079,.009,.511,S,turntable)
 let call=false,o=null
 fleetUpdates.push(t=>{
   const n=F.totesAt(t,i,14);if(o?.n!==n)o=F.order(i,n)
   const q=transferAge(o,t),p=F.stationPose(x,q,o.trip.inbound)
   turntable.rotation.y=p[4]+Math.PI/2*ease(q,22.91,24.42)
   turntable.position.y=1.21+.036*Math.sin(PI*ease(p[2],16.53,17.64))
   // The gate turns green when the station calls the tote waiting there and red again behind it.
   call=t-o.at>F.enterTime-.4&&p[2]<16.55
 })
 for(let s of sides){
  box(x+s*.48,.958,16.159,.081,1.916,.084,S)
  box(x+s*.48,1.6,16.159,.086,.266,.168,K)
  const go=group(x+s*.48,1.624,16.066),hold=group(x+s*.48,1.624,16.066)
  glow(0,0,0,.051,.092,.022,0x39ff8c,go)
  glow(0,0,0,.051,.092,.022,0xff961a,hold)
  fleetUpdates.push(()=>{go.visible=call;hold.visible=!call})
 }
 box(x,1.924,16.159,1.039,.096,.084,S)
 tube(x,.588,17.062,.451,1.171,.451,S)
 solid(x,16.8,1.034,1.58)
 box(x+.15,1.059,19.81,4.95,.28,.704,S)
 for(let a of [-1.47,-.659,.674,1.471])box(x+a,.611,19.81,.074,1.19,.084,D)
 box(x-1.35,1.63,19.75,.801,.088,.922,S)
 box(x-1.25,1.333,20.17,1.331,.418,.061,D)
 solid(x+.15,20.293,4.98,1.746);shadow(x,20.49,6.8,3.97)
 for(let s of sides){
  let a=x+s*1.958
  if(s===-1)continue
  box(a,1.066,20.582,.758,2.041,1.108,D,scene,0,round)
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
  if(k===3)carcass(a,.797,20.86)
  let grid=group(a,.837,20.86)
  for(let j=-2;j<=2;j++){
   glow(j*.096,0,0,.004,.003,.323,0xff1515,grid)
   glow(0,0,j*.073,.503,.003,.004,0xff1515,grid)
  }
  const light=F.pickPose(x,F.pickTime)
  const spot=plane(shade,a,light[1]+.067,light[2]+.047,.205,.21,scene,0,-PI/2+F.pickAngle,{color:0xff291c,transparent:true,opacity:.89,blending:T.AdditiveBlending,depthWrite:false})

  sign('00'+(k+1),a+.114,1.17,20.709,.153,.069,scene,0,'#121922','#ff3931')
  sign('< 1 >',a-.09,1.17,20.709,.165,.069,scene,0,'#121922','#ff2921')
  box(a+.252,1.17,20.714,.05,.05,.02,W)
  fleetUpdates.push(t=>{const q=F.lineTime(t,i);grid.visible=k===2&&q>1.22&&q<F.releaseTime-24;spot.material.opacity=k===2&&q>.87&&q<2?.9:0;const l=F.picked(i,F.totesAt(t,i,24));spot.position.x=a+F.spot(l,l,F.pickTime-2)[0]})
 }
 box(x+.89,2.04,20.334,.714,.44,.068,K)
 plane(stationDisplay(i),x+.89,2.04,20.372,.67,.387)
 box(x+.89,2.401,20.31,.049,.425,.051,S)
 box(x,.073,21.811,4.66,.146,1.287,W)
 // Ribbed anti-fatigue mat with a yellow bevel on the working edge.
 box(x,.147,21.811,4.604,.019,1.241,0x4d5357)
 for(let j=0;j<11;j++)box(x,.1572,21.29+j*.104,4.56,.0022,.045,0x5e656a)
 for(const e of [-.605,.605])box(x,.1575,21.811+e,4.604,.004,.032,Y)
 for(let j=-2;j<=2;j++)box(x+j*1.134,.682,22.431,.052,1.069,.052,W)
 for(let y of [.684,1.189])box(x,y,22.431,4.6,.054,.058,W)
 solid(x,22.431,4.61,.07)
 box(x,3.593,20.196,4.349,.483,.067,D)
 sign('ADVANCED PICK STATION   /   '+num(i+1),x,3.593,20.234,4.348,.481,scene,0,'#262b30','white')
 sign('APS   '+num(i+1),x,3.593,20.157,1.498,.474,scene,PI)
 for(let dx of [-1.42,1.42])box(x+dx,(3.77+ceilingAt(x+dx,20.196))/2,20.196,.021,ceilingAt(x+dx,20.196)-3.77,.021,K)
}
stations.forEach(station)

const exit=texture(410,190,(u,w,h)=>{
 u.fillStyle='#0b8a45';u.fillRect(0,0,w,h);u.fillStyle='#fff';u.fillRect(262,22,96,146);u.strokeStyle=u.fillStyle='#fff';u.lineCap=u.lineJoin='round'
 // Running figure in front of the open door, arrow pointing down through it.
 const limb=(c,b,...p)=>{u.strokeStyle=c;u.lineWidth=b;u.beginPath();u.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)u.lineTo(p[i],p[i+1]);u.stroke()}
 u.beginPath();u.arc(222,42,14,0,7);u.fill()
 limb('#fff',22,208,68,190,104);limb('#fff',13,190,106,222,124,212,160);limb('#fff',13,188,106,170,136,136,140);limb('#fff',10,206,68,236,86,254,72);limb('#fff',10,202,66,172,74,160,98)
 limb('#fff',13,70,36,70,148);limb('#fff',13,34,112,70,150,106,112)
})
function exitPanel(x,y,z,p,ry=0){const g=group(x,y,z,p);g.rotation.y=ry;box(0,0,0,.86,.42,.07,0xe9efea,g);plane(exit,0,0,.038,.82,.38,g);glow(0,.21,.04,1.1,.02,.05,0xe8fff0,g)}

// Elevated observation deck and steel access stair
const deckEnd=46.2,flight=4.8,landing=1.3,stairFoot=deckEnd+2*flight+landing
const deckMid=(deckEnd-54)/2,deckSpan=deckEnd+54
box(deckMid,5.474,9.6,deckSpan,.252,2.28,S)
box(deckMid,5.594,9.6,deckSpan-.04,.023,2.24,D)
for(let x=-53.5;x<deckEnd;x+=1)box(x,5.607,9.6,.01,.005,2.2,S)
for(let x=-50;x<deckEnd;x+=4){
 box(x,5.248,9.6,.157,.157,2.14,S)
 glow(x,5.156,9.6,.099,.028,1.543,0xfffbef)
}
for(let s of sides)box(deckMid,5.103,9.6+s*.82,deckSpan,.061,.091,S)
for(let z of [8.49,10.71]){
 if(z<9)rail(deckMid,z,deckSpan,5.6)
 else {rail(-27.65,z,52.7,5.6);rail((1.3+deckEnd)/2,z,deckEnd-1.3,5.6)}
 box(deckMid,5.282,z,deckSpan,.32,.102,D)
}
// A flight has 17 risers and climbs 2.8 m from its foot at (x,z) towards dx or dz.
function stairs(x,z,dx,dz,base,wide){
 const at=(u,y,v,l,h,w,c,pitch=0)=>dx?box(x+dx*u,y,z+v,l,h,w,c,scene,dx*pitch):box(x+v,y,z+dz*u,w,h,l,c,scene,0,cube,c===S?steel:paint,-dz*pitch)
 const rise=2.8/17,slope=Math.atan2(2.8-rise,flight),long=Math.hypot(flight,2.8-rise)
 for(let j=0;j<16;j++){
  const u=.15+j*.3,y=base+(j+1)*rise
  at(u,y-.02,0,.31,.04,wide-.08,S);at(u-.14,y+.004,0,.035,.006,wide-.09,Y)
 }
 for(const s of sides){
  const v=s*wide/2
  at(flight/2+.02,base+(2.8+rise)/2-.10,v,long+.12,.25,.06,D,slope)
  for(let j=0;j<=16;j+=4)at(.1+j*.29,base+(j+1)*rise+.45,v,.045,1.02,.045,D)
  for(const h of [.52,1.0])at(flight/2,base+(2.8+rise)/2+h,v,long,.045,.05,Y,slope)
  // Both rails end in a vertical loop, so that no sleeve catches on them.
  for(const e of [0,1])at(e?flight:0,base+rise+e*(2.8-rise)+.76,v,.045,.525,.05,Y)
 }
}
function platform(x,z,w,d,y){box(x,y-.03,z,w,.05,d,D);for(const s of sides){box(x,y-.14,z+s*(d/2-.04),w,.2,.07,S);box(x+s*(w/2-.04),y-.14,z,.07,.2,d,S)}}
stairs(stairFoot,9.6,-1,0,0,2.22)
stairs(deckEnd+flight,9.6,-1,0,2.8,2.22)
platform(deckEnd+flight+landing/2,9.6,landing,2.24,2.8)
for(const s of sides){
 rail(deckEnd+flight+landing/2,9.6+s*1.11,landing,2.8)
 for(const e of sides){const x=deckEnd+flight+landing/2+e*.55,z=9.6+s*1.02;box(x,1.33,z,.12,2.66,.12,S);box(x,.02,z,.24,.04,.24,S);solid(x,z,.14,.14)}
}
// Nobody may walk where the headroom drops below two metres.
{const g=group(53.15,0,9.6);g.rotation.y=PI/2;rail(0,0,2.3,0,1.05,g);solid(53.15,9.6,.1,2.3)
 for(const z of [8.42,10.78]){rail(55.1,z,3.9);solid(55.1,z,3.9,.1)}}
sign('◄   GALERIE  ·  LEITSTAND',stairFoot-.4,2.55,8.43,1.9,.3,scene,PI,'#232730','#fafbfb')
sign('GALERIE  ·  LEITSTAND   ►',stairFoot-.4,2.55,10.77,1.9,.3,scene,0,'#232730','#fafbfb')
for(const z of [8.46,10.74]){box(stairFoot-1.2,1.65,z,.05,1.95,.05,S);box(stairFoot+.4,1.36,z,.05,2.72,.05,S);solid(stairFoot+.4,z,.08,.08);box(stairFoot+.4,.01,z,.16,.02,.16,S)
 box(stairFoot-.4,2.55,z<9?8.4425:10.7575,1.92,.32,.02,0x8b9498)}
// Second way out at the west end: a stair with an alarmed gate.
platform(-55.17,9.6,2.3,2.24,5.6)
stairs(-54.60,3.75+.05,0,1,2.8,1.06)
stairs(-55.76,3.75+flight,0,-1,0,1.06)
platform(-55.18,3.1,2.3,1.4,2.8)
rail(-55.18,2.42,2.3,2.8);rail(-55.17,10.71,2.3,5.6)
rail(-55.76,8.5,1.1,5.6)
for(const [z,d,b] of [[9.6,2.2,5.6],[3.1,1.36,2.8]]){const g=group(-56.31,b,z);g.rotation.y=PI/2;rail(0,0,d,0,1.1,g)}
{const g=group(-54.04,2.8,3.1);g.rotation.y=PI/2;rail(0,0,1.36,0,1.1,g)}
for(const x of [-54.10,-56.26])for(const [z,h] of [[2.5,2.62],[3.72,2.62],[8.56,5.42],[10.64,5.42]]){box(x,h/2,z,.12,h,.12,S);box(x,.02,z,.24,.04,.24,S)}
solid(-55.18,5.55,2.5,6.4)
{const g=group(-53.98,5.6,9.6);g.rotation.y=PI/2
 for(const e of sides){rail(e*.82,0,.56,0,1.1,g);box(e*.52,.56,0,.06,1.12,.07,Y,g)}
 for(const h of [.15,.62,1.07])box(0,h,0,.98,.05,.045,0x1f9b4c,g)
 box(.40,.85,.06,.10,.20,.07,red,g,0,round);sign('NUR IM NOTFALL  ·  ALARMGESICHERT',0,.38,.03,.92,.12,g,0,'#0b8a45','#ffffff')
 box(0,2.55,0,1.3,.05,.05,D,g);for(const e of sides)box(e*.62,1.3,0,.05,2.6,.05,D,g)
 exitPanel(0,2.28,.03,g)}
for(let x of [-53.88,-37.8,-21,-4.2,12.6,29.4,46.02]){
 solid(x,9.61,.28,.36)
 box(x,2.69,9.61,.21,5.38,.28,S)
 box(x,.51,9.61,.28,1.02,.36,Y)
 shadow(x,9.61,1.6,2.26)
}


// Receiving and dispatch
function pallet(x,z,n=3,y=0,p=scene){
 const load=p===scene&&n>0&&goods.hash(x,z,y)>.38?goods.pick(x,z,y):null
 if(load){goods.put(load,x,y+.168,z,p,(goods.hash(z,x,1)-.5)*.03);if(y===0){solid(x,z,1.21,.99);shadow(x,z,2.44,2.3)}if(load.own)return;n=0}
 // Bottom boards run lengthwise and ride on the rollers. Stringer boards join the
 // blocks across, so the blades enter between the runners.
 for(let b of [-1,0,1])box(x,y+.0125,z+b*.411,1.2,.025,b?.118:.142,0x9a704d,p,0,cube,palletWood)
 for(let j of [-1,0,1]){
  box(x+j*.527,y+.114,z,.145,.021,.965,0xbf9468,p,0,cube,palletWood)
  for(let b of [-1,0,1])box(x+j*.527,y+.064,z+b*.411,.145,.079,b?.118:.142,0xb48962,p,0,cube,palletWood)
 }
 for(let j=-2;j<=2;j++)box(x,y+.146,z+j*.193,1.2,.043,.169,0xe6c18e,p,0,cube,palletWood)
 if(n>0){
  for(let k=0;k<n;k++)for(let dx of [-.293,.293])for(let dz of [-.23,.23])
   carton(x+dx,y+.169+k*.34,z+dz,.576,.336,.452,p)
  if(n>2&&rand()>.44)for(let a of [-.33,.33])box(x+a,y+.17+n*.17,z,.018,n*.34+.003,.929,0x345345,p)
 }
 if(p===scene&&y===0&&!load){solid(x,z,1.21,.99);shadow(x,z,2.44,2.3)}
}
function truck(x,z,yaw,live=false){
 const p=group(x,0,z)
 p.rotation.y=yaw
 const model=counterbalance(p,daylight)
 shadow(0,0,2.62,4.29,p)
 logoPlate(0,.748,-1.353,.583,p,PI)
 for(const s of sides){
   sign('E  25',s*.622,.761,-.26,.255,.099,p,PI/2*s,'#222a32','#eeeeed')
   logoPlate(.593*s,.935,-.752,.40,p,PI/2*s)
   for(let j=0;j<2;j++)shadow(.516*s,j?.753:-.896,.62,.85,p,0x081321,.95)
 }
 if(live)return model
 solid(x,z,1.69,2.65)
 solid(x+Math.sin(yaw)*1.83,z+Math.cos(yaw)*1.83,1.09,1.11)
}
for(let s of sides){
 for(let j=0;j<12;j++){
  const z=-55+j*10,x=79.55*s
  if(s>0&&z<0)continue
  const gated=isGate(s,z)
  if(gated){openDock(z,s)}else if(s>0){
  box(x,2.356,z,.447,4.715,4.821,D)
  for(let k=0;k<13;k++){
   box(x-.245*s,.18+k*.341,z,.085,.326,4.223,0xa5abad)
   if(k===5)for(let m=-1;m<=1;m++){
    box(x-.304*s,1.89,z+1.263*m,.075,.318,1.112,D)
    box(x-.348*s,1.89,z+1.263*m,.032,.267,1.035,0x87b1c7)
   }
  }
  box(s*78.365,.012,z,1.71,.022,3.168,B)}
  if(gated||s>0){
  box(x-s*.522,5.352,z,.124,.991,2.692,D)
  sign((s<0?'WE   ':'WA   ')+num(s<0?j+5:j+1),x-s*.589,5.352,z,2.544,.835,scene,-s*PI/2,'#252b33','white')
  for(let d of sides){
   post(s*78.46,z+d*2.365)
   line(s*74.13,z+d*2.21,8.98,.083)
  }
  box(s*79.07,1.33,z+2.71,.35,.521,.275,K)
  for(let k=0;k<3;k++)box(s*78.891,1.199+k*.143,z+2.71,.035,.068,.068,k===2?red:Y)
  }
  for(let a=0;a<4;a++)for(let b=0;b<4;b++){
   if(rand()<.221||isGate(s,z)||s<0&&z===-5)continue
   pallet(s*(64.04+a*1.416),z+b*1.17,1+Math.floor(rand()*5))
  }
  for(let dz of [-.777,4.277])if(!(s>0&&(z===15&&dz>0||z===25&&dz<0)))line(s*66.184,z+dz,5.676,.067,W)
  if(!isGate(s,z)&&j%3===0&&!(s<0&&z===-5))truck(s*73.674,z+1.489,j%2?PI:-.225)
  if(!isGate(s,z)&&j%4===1){
   // Numbered bays with room to handle each pallet, a transport label towards the aisle.
   for(let n=0;n<4;n++){
    const q=z-2.0+n*1.34;pallet(s*74,q,4);line(s*74,q-.67,1.7,.07);if(n===3)line(s*74,q+.67,1.7,.07)
    sign((s<0?'WE':'WA')+'-PLATZ  '+num(n+1+(j-1)),s*72.98,.013,q,.92,.17,scene,-s*PI/2,'transparent','#ffd400',-PI/2)
    const far=range;range=45;box(s*73.396,.62,q+.28,.004,.21,.148,W,scene,0,cube,labelMat);range=far
   }
   line(s*74.85,z,.07,5.4)}
  if(j%4===2){
   sign(s<0?'WARENEINGANG':'VERSAND',s*79.41,8.062,z,10.221,1.411,scene,-s*PI/2)
   logoPlate(s*79.43,8.062,z+9.62,5.514,scene,-s*PI/2)
  }
 }
 for(let z=-59;z<=58;z+=3.1)line(s*71.572,z,.106,1.4,W)
 for(let z of s<0?[-32,-1,19]:[-32,-1,19,47]){
  for(let k=-3;k<=3;k++)line(s*59.3,z+k*.386,2.109,.184,W)
 }
}
// Elevated parcel spine, measurement portals and packing lines
const overhead=F.H
// Reading point: a camera above the line in a slim frame. The load stays in view.
// 'across' turns it for a line that runs along z.
function inspection(x,z,y,across=false){
 const put=(u,h,v,l,hh,w,c,f=box)=>across?f(x+v,h,z+u,w,hh,l,c):f(x+u,h,z+v,l,hh,w,c)
 for(const e of sides)for(const s of sides){put(e*.26,y+.42,s*.56,.045,1.10,.045,S);put(e*.26,y-.10,s*.53,.07,.05,.10,D)}
 for(const e of sides)put(e*.26,y+.95,0,.045,.045,1.165,S)
 for(const s of sides){put(0,y+.95,s*.56,.475,.045,.045,S);put(0,y+.16,s*.56,.10,.07,.05,K);put(0,y+.16,s*.533,.05,.02,.006,0xff3021,glow)}
 put(0,y+.99,0,.20,.13,.24,W);tube(x,y+.90,z,.08,.06,.08,K);put(0,y+.90,0,.04,.03,.90,K)
 for(const e of sides)put(e*.16,y+.922,0,.05,.012,.80,0xf2f7ff,glow)
}
for(let s of sides){
 box(-20.5,overhead-.29,27+s*.478,53,.22,.1,S)
 for(let x=-44;x<=6;x+=5.5){
  box(x,overhead/2,27+s*.478,.142,overhead,.131,S)
  box(x,.443,27+s*.478,.236,.886,.246,Y)
  box(x,overhead-.588,27+s*.478,.091,1.287,.086,S,scene,PI/4)
  solid(x,27+s*.478,.264,.273)
  shadow(x,27+s*.478,1.251,1.23)
 }
}
range=300
// One ahead of every branch to a packing line.
for(let x of [-41,-21,1.5])inspection(x,27,overhead)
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
 daylight(glass)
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
// What lies on a packing table: keyboard and mouse everywhere, the rest differs.
const keyboard=texture(256,96,u=>{u.fillStyle='#22272b';u.fillRect(0,0,256,96);for(let r=0;r<5;r++)for(let c=0;c<17;c++){if(r===4&&c>3&&c<9)continue;u.fillStyle=c>12&&r?'#4b535a':'#3b4248';u.fillRect(5+c*14.6,6+r*17.6,12.4,14.4);u.fillStyle='#aeb7bc';u.fillRect(9+c*14.6,10+r*17.6,3,4)}u.fillStyle='#3b4248';u.fillRect(63.4,76.4,71,14.4)})
function packTable(a,z,t){
 const top=.930,far=range;range=45
 box(a,top+.012,z,.46,.022,.17,D,scene,0,round);plane(keyboard,a,top+.0238,z,.44,.155,scene,0,-PI/2)
 box(a+.33,top+.016,z+.01,.062,.030,.105,D,scene,0,round);box(a+.33,top+.003,z+.01,.22,.004,.20,0x2f3d4a)
 box(a+.02,top+.004,z-.30,.012,.008,.42,K);const kind=t%4,L=a-.60,R=a+.62
 if(kind===0){
  // Tape dispenser, pen cup, mug, delivery notes.
  box(L,top+.035,z+.55,.09,.07,.24,0xb5362b,scene,0,round);tube(L,top+.095,z+.52,.13,.05,.13,0xc9a274,scene,PI/2);box(L,top+.075,z+.67,.07,.02,.02,S)
  tube(R,top+.05,z-.05,.075,.10,.075,D);for(let i=0;i<4;i++)tube(R-.02+i*.013,top+.12,z-.05+(i%2-.5)*.025,.009,.13,.009,[0x2f5f8c,red,K,0x3b7a4c][i],scene,(i-1.5)*.10)
  tube(R-.03,top+.045,z+.25,.078,.09,.078,0xe8e6df);for(let i=0;i<4;i++)box(R-.05,top+.004+i*.004,z+.75,.21,.004,.297,W,scene,0,cube,paint,0,(i-1.5)*.05)
 }else if(kind===1){
  // Label printer with a strip hanging out, scanner in its stand.
  box(L-.02,top+.09,z+.50,.25,.18,.28,0x3a4147,scene,0,round);box(L-.02,top+.075,z+.645,.15,.02,.01,K);box(L-.02,top+.045,z+.668,.10,.075,.002,W,scene,0,cube,labelMat);glow(L+.07,top+.145,z+.642,.012,.012,.004,0x37e08a)
  tube(R,top+.012,z+.2,.13,.024,.13,K);tube(R,top+.09,z+.2,.018,.16,.018,S);box(R,top+.19,z+.215,.065,.055,.15,Y,scene,0,round);box(R,top+.13,z+.165,.035,.11,.045,K,scene,0,round)
  for(let i=0;i<3;i++)tube(R-.03+i*.03,top+.03+.055*(i===2),z+.62+(i%2)*.115,.11,.055,.11,0xc9a274)
 }else if(kind===2){
  // Paper cushioning in a cage below, cutter, a carton being filled.
  for(let i=0;i<9;i++)box(L+.02+(i*37%9-4)*.018,top+.05+(i%3)*.045,z+.62+(i*53%11-5)*.022,.17,.035,.12,i%2?0xd1ab78:0xc29a66,scene,(i%5-2)*.2,round,paperMat,(i%4-1.5)*.2,i*1.1)
  box(R,top+.012,z+.1,.03,.022,.16,Y,scene,0,round);box(R,top+.012,z+.19,.018,.004,.05,S);tube(R-.02,top+.055,z+.62,.09,.11,.09,0x2f5f8c)
  box(a-.35,.36,32.3,.50,.70,.55,0xc9a274,scene,0,cube,paperMat);for(let i=0;i<7;i++)box(a-.35+(i*37%9-4)*.03,.72+(i%2)*.03,32.3+(i*53%11-5)*.035,.2,.04,.16,0xd1ab78,scene,(i%5-2)*.2,round,paperMat,0,i*.9)
 }else{
  // Parcel scale with display, gloves, flat cartons leaning below.
  box(L+.03,top+.03,z+.62,.34,.05,.32,0xd8dcdc,scene,0,round);box(L+.03,top+.06,z+.62,.32,.01,.30,S);box(L-.16,top+.10,z+.50,.05,.12,.18,0x343b41,scene,0,round);glow(L-.133,top+.115,z+.50,.004,.035,.11,0x9fe8c8)
  for(const s of sides)box(R-.03+s*.05,top+.012,z+.2+s*.03,.10,.024,.19,0x3a4046,scene,0,round,paint,0,s*.35)
  for(let i=0;i<8;i++)box(a-.30+i*.022,.36,32.35,.014,.70,.95-(i%3)*.06,i%2?0xc9a274:0xb58c5f,scene,-.10,cube,timber)
 }
 // Waste bin or crate of closing film beside the leg.
 if(t%3!==1){tube(a+.52,.20,32.85,.30,.40,.30,t%3?0x2f5f8c:0x5b6266);tube(a+.52,.401,32.85,.27,.01,.27,K);for(let i=0;i<4;i++)box(a+.46+i*.04,.41+i%2*.02,32.82+i%3*.04,.12,.02,.09,i%2?W:0xc9a274,scene,.3-i*.2,cube,paperMat,.2)}
 range=far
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
 box(x+.90,1.10,28.53,.34,2.0,.80,W,scene,0,round);box(x+.90,.05,28.53,.36,.10,.82,D)
 box(x+1.073,1.10,28.53,.006,1.92,.008,D);box(x+1.08,1.12,28.62,.02,.16,.03,K);sign('⚡',x+1.074,1.72,28.36,.13,.13,scene,PI/2,'#ffd400','#15191f')
 for(let k=0;k<6;k++)box(x+1.072,.34+k*.035,28.72,.006,.012,.22,D)
 tube(x+1.09,1.45,28.36,.06,.05,.06,red,scene,0,0)
 box(x,2.58,29.02,1.313,.44,.03,D);for(const s of sides)box(x+s*.6,2.4,29.0,.04,.4,.04,D)
 solid(x+.15,28.53,1.95,.95)
 for(const s of sides)sign('PACK   '+num(i+1),x,2.58,29.02+s*.02,1.255,.378,scene,s>0?0:PI,'#29323d','#fff')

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
  box(a,1.558,31.496,.763,.452,.083,K);displayBack(a,1.558,31.454,.763,.452,-1)
  plane(display.tex,a,1.558,31.55,.714,.399)
  packTable(a,32.22,i*2+(k>0?1:0))
  // Finished parcels differ in size and place.
  const q=(i*2+(k>0?1:0))%4
  if(q===0)carton(a-.20,.932,33.02,.42,.30,.36);else if(q===1){carton(a+.08,.932,33.02,.40,.20,.30);carton(a+.05,1.133,33.03,.30,.15,.22)}else if(q===2)carton(a+.06,.932,32.96,.50,.34,.42);else{carton(a+.14,.932,32.95,.36,.18,.30);carton(a+.40,.932,33.18,.20,.13,.26)}
  solid(a,32.194,1.655,2.372)
 }
}
;F.packs.forEach(packLine)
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
 const robot=palletizer(T,daylight,group,tube,box,K,x,z)
 shadow(x,z,2.1,2.1)
 // Muted light curtains at the conveyor openings, interlocked access door.
 for(const s of sides)if(x>0)for(const k of sides){
  const a=x+2.15*(s<0?1:-1)+k*.84,b=z+s*3.36
  box(a,.78,b,.09,1.56,.10,Y);box(a-k*.047,.86,b,.008,1.22,.05,K)
  box(a,.02,b,.22,.04,.22,D);box(a,1.62,b,.10,.12,.11,K,scene,0,round)
  glow(a,1.71,b,.05,.05,.05,0xffb52a)
  for(const h of [.98,1.10])tube(a-k*.10,h,b+s*.42,.045,.09,.045,K,scene,PI/2)
  box(a-k*.10,1.04,b+s*.24,.03,.05,.46,S);box(a-k*.10,1.04,b+s*.46,.03,.2,.03,S)
 }
 {
  const a=x-3.94,b=z+1.45
  for(const k of sides)box(a,1.12,b+k*.5,.07,2.2,.07,Y)
  for(const h of [.1,1.15,2.18])box(a,h,b,.06,.06,1.0,Y)
  box(a-.06,1.12,b-.42,.09,.26,.12,K,scene,0,round);box(a-.12,1.12,b-.42,.03,.05,.09,red)
  box(a-.06,1.36,b-.72,.10,.30,.17,0xd9dcdc,scene,0,round);tube(a-.13,1.43,b-.72,.075,.05,.075,red,scene,PI/2)
  for(const [h,c] of [[1.35,0x1f9b4c],[1.28,0x2b5fae]])tube(a-.12,h,b-.72,.032,.03,.032,c,scene,PI/2)
  sign('⚠  ROBOTERBEREICH',a-.045,1.72,b,.82,.24,scene,-PI/2,'#ffd400','#15191f')
 }
 const active=x>0, lane=3+4*i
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
  const [,y,,,,,angle,dist]=F.armPose(x,f,task.slot,task.layer)
  robot.pose(angle,dist,y+.274+toolDepth,-angle)
 })
 if(!active)sign('STANDBY',x,1.688,z+3.293,1.533,.284,scene,0,'#1e2730','#ffe901')
 box(x+2.264,1.23,z+3.99,1.463,2.46,.91,W);cabinetTrim(x+2.264,z+3.99,1.463,2.46,.91,1)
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
;F.cells.forEach(cell)
// Pallet reserve, maintenance aisles and the glazed control room
for(let a of [-50,-40,-30,30,40,50]){
 for(let z of [51,55,59]){
  // Three bays of 2.7 m clear width with two pallets each.
  for(let d=0;d<6;d++){
   let x=a+(Math.floor(d/2)-1)*2.8+(d%2?.675:-.675)
   if(goods.hash(x,z,7)>.16)pallet(x,z,1+Math.floor(goods.hash(z,x,3)*4))
   for(let k=1;k<=3;k++){
    // Places of the reach truck stay free here, it brings its own pallets.
    if(goods.hash(x,k,z)<.09||z===59&&places.some(q=>q.k===k&&Math.abs(q.x-x)<.1))continue
    let y=k*1.873
    const plain=goods.hash(z,y,x)<.5,load=goods.hash(x,y,z)>.25?goods.pick(Math.floor(x/2.7),z,k):null
    if(load){goods.put(load,x,y+.155,z,scene,(goods.hash(z,x,y)-.5)*.03);if(load.own)continue}
    else box(x,y+.839,z,1.176,1.356,.94,plain?0xe2bd8c:0xcbb08a,scene,0,cube,stackMat)
    box(x,y+.142,z,1.2,.024,.96,0xaa8560,scene,0,cube,palletWood);{const far=range;range=70;for(const e of [-.55,0,.55]){box(x+e,y+.085,z,.10,.09,.94,0xa27c57,scene,0,cube,palletWood);box(x+e,y+.026,z,.12,.022,.96,0xaa8560,scene,0,cube,palletWood)}range=far}
    if(!load)box(x,y+1.135,z-.477,.21,.112,.014,W,scene,0,cube,labelMat)
   }
  }
  {const far=range;range=60;for(let d=0;d<6;d++)for(const e of sides)for(let k=1;k<=3;k++)box(a+(Math.floor(d/2)-1)*2.8+(d%2?.675:-.675)+e*.42,k*1.873-.022,z,.05,.044,.90,S);range=far}
  for(let s of sides){
   for(let k=1;k<=3;k++)box(a,k*1.873-.062,z+s*.483,8.49,.146,.082,0xd46223)
   for(let j=-1.5;j<=1.5;j++){
    box(a+j*2.8,3.41,z+s*.52,.086,6.82,.102,B)
    const far=range;range=75;box(a+j*2.8,.008,z+s*.52,.15,.016,.17,S);for(let k=0;k<9;k++)box(a+j*2.8,.42+k*.72,z+s*.5735,.018,.05,.004,K);range=far
   }
  }
  {
   const far=range;range=110
   for(let j=-1.5;j<=1.5;j++)for(let k=0;k<6;k++)box(a+j*2.8,.72+k*1.02,z,.035,1.38,.03,0x3c566e,scene,0,cube,paint,(k%2?1:-1)*.785)
   for(const e of sides){box(a+e*4.42,.22,z,.12,.44,1.24,Y,scene,0,round);for(const h of [.13,.31])box(a+e*4.42,h,z,.124,.07,1.244,K,scene,0,round)}
   range=far
  }
  for(const e of sides){const x=a+e*4.28;box(x,1.75,z,.012,.44,.62,0xffd400);sign('FACHLAST   3000 kg',x+e*.008,1.86,z,.56,.09,scene,e*PI/2,'#ffd400','#14181b');sign('FELDLAST   9000 kg',x+e*.008,1.74,z,.56,.09,scene,e*PI/2,'#ffd400','#14181b');sign('Fachhöhe   1,87 m',x+e*.008,1.62,z,.50,.07,scene,e*PI/2,'#ffd400','#14181b')}
  if(z===59)for(let k=1;k<=3;k++)fence(a,59.605,8.46,1.50,scene,k*1.873+.03)
  solid(a,z,9.0,1.104)
 }
}
{
 // Label strips: rack, bay and level in figures for the driver, a bar code and one colour for each level.
 const rows=[];for(const a of [30,40,50])for(const [z,s,n] of [[51,1,11],[55,-1,12],[55,1,13],[59,-1,14]])for(let k=1;k<=3;k++)rows.push({a,z,s,n,k})
 const H=28,map=texture(2048,1024,u=>{u.clearRect(0,0,2048,1024);rows.forEach((q,i)=>{for(let d=0;d<6;d++){
  const x=((Math.floor(d/2)-1)*2.8+(d%2?.675:-.675)+4.2)/8.4*2048,y=i*H,c=['#ffd400','#7fc6f0','#8ed08a'][q.k-1];u.fillStyle='#f6f6f2';u.fillRect(x-70,y+1,140,H-3);u.fillStyle=c;u.fillRect(x-70,y+1,20,H-3)
  u.fillStyle='#14181b';u.font='bold 21px Arial';u.textBaseline='middle';const place=Math.floor((q.a-25)/10)*6+(q.s>0?d:5-d)+1;u.fillText(q.n+'-'+String(place).padStart(3,'0')+'-'+q.k+'0',x-45,y+H/2);for(let j=0;j<13;j++)u.fillRect(x+61+j*0.6+(j*7%5)*.2,y+5,j%3?0:0,H-11)
 }})})
 const pos=[],uv=[],idx=[];rows.forEach((q,i)=>{const y=q.k*1.873-.062,z=q.z+q.s*.5265,h=.0575,v0=1-(i+1)*H/1024,v1=1-i*H/1024;for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(q.a+e*q.s*4.2,y+f*h,z);uv.push(e>0?1:0,f>0?v1:v0)}const o=i*4;idx.push(o,o+1,o+2,o,o+2,o+3)})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.6});finishOf.set(m,false);daylight(m);scene.add(new T.Mesh(g,m))
}
// The random sequence of the rest of the building does not depend on the racking.
seed=330789027
const glass=new T.MeshPhysicalMaterial({color:0x9cc8dc,metalness:.26,roughness:.13,opacity:.197,transparent:true,depthWrite:false})
daylight(glass)
enter(loft)
box(0,2.19,62.93,42,4.38,.14,W)
{
 // Rear: sandwich panels, plinth, cable tray, logo and work lights for the lines below.
 const z=63.0
 for(let a=-21;a<=21;a+=1.2)box(a,2.25,z+.004,.012,4.2,.006,0x9da3a4)
 box(0,.11,z+.018,42,.22,.036,0x4a5157)
 box(0,4.33,z+.03,42.1,.12,.09,0x59636a)
 box(0,3.62,z+.17,41.6,.02,.24,S)
 for(const e of [.05,.29])box(0,3.66,z+e,41.6,.08,.012,S)
 for(let a=-20.4;a<=20.4;a+=1.7)box(a,3.55,z+.13,.035,.12,.24,D)
 for(let i=0;i<5;i++)tube(0,3.655,z+.09+i*.037,.026,41.5,.026,[0x1d2126,0x30383f,0x23486b,0x1d2126,0x8b5a26][i],scene,PI/2)
 logoPlate(0,2.1,z+.016,7.4)
}
// Floor slab on steel beams. The front rests on the columns of the gallery, the rear on
// columns between the pick stations.
box(0,-.13,56.97,42,.24,12.0,0xb9bdbd)
for(const z of [51.13,53.9,56.8,59.7,62.85])if(Math.abs(z-58.3)>1){
 box(0,-.41,z,42,.03,.2,D);box(0,-.27,z,42,.03,.2,D);box(0,-.34,z,42,.14,.03,D)
}
for(let k=-2;k<=2;k++){
 const x=k*11.2
 blocks.push([x,63.24+LOFT[1],.42,.42])
 box(x,-2.98,63.24,.2,5.12,.2,D);box(x,-5.57,63.24,.42,.05,.42,S);box(x,-5.05,63.24,.24,.9,.24,Y)
 for(const h of [-5.3,-4.96])box(x,h,63.24,.245,.13,.245,K)
 box(x,-.42,63.0,.2,.1,.7,D)
}
// Gables: panel joints, base and top trim, cooling unit with its pipes.
for(const s of sides){
 const f=s*21.105
 for(let z=51.6;z<63;z+=1.15)box(f,2.25,z,.012,4.2,.014,0x9da3a4)
 box(f,.11,56.99,.03,.22,12.02,0x4a5157);box(f,4.33,56.99,.06,.12,12.1,0x59636a)
 for(const z of [55.2,58.4]){box(f+s*.32,2.5,z,.42,.95,1.15,0xdfe2df,scene,0,round);tube(f+s*.535,2.5,z-.12,.72,.02,.72,D,scene,PI/2);for(let k=0;k<6;k++)box(f+s*.55,2.22+k*.112,z-.12,.008,.014,.70,S);box(f+s*.2,1.98,z,.5,.05,.9,S);tube(f+s*.06,3.6,z+.42,.04,1.3,.04,0xb06a3a)}
 box(f+s*.06,4.12,57,.11,.12,11.6,S)
 sign('SSI SCHÄFER   ·   LEITSTAND',f+s*.012,3.45,61.0,3.0,.34,scene,s*PI/2,'#d9dcda','#2a3238')
}
// Linear lights, sprinklers and cable tray under the slab.
for(let x=-19.6;x<20;x+=2.8)for(const z of [55.3,60.6]){box(x,-.33,z,2.3,.07,.12,W);glow(x,-.37,z,2.2,.02,.09,0xfffef6)}
for(let x=-19;x<20;x+=3.2)for(const z of [52.6,57.6]){tube(x,-.36,z,.05,.1,.05,red);tube(x,-.42,z,.09,.01,.09,S)}
for(const z of [52.6,57.6])tube(0,-.29,z,.05,41,.05,red,scene,PI/2)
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
enter(scene)
const dashboards=Array.from({length:4},()=>texture(768,432,()=>{})),annexScreen=texture(1200,660,()=>{})
const control=operations(texture)
let boardTime=-Infinity
function updateBoards(t){
 const beat=weak()?3:1,now=Math.floor(t/beat);if(now===boardTime)return
 boardTime=now
 const series=dashboards.map(()=>Array(12).fill(0))
 const values=dashboards.map(()=>[0,0,0])
 function record(n,delta){
  if(delta>=0&&delta<60)series[n][11-Math.floor(delta/5)]++
 }
 for(const {o,age:q,cart,bin} of orders){
  record(0,q-F.releaseTime)
  const r=o.trip,back=!F.drained(o)
  record(1,q-r.combed);if(back)record(1,q-r.down)
  record(2,q-o.put)
  if(o.terminal)record(3,q-o.end)
  if(!o.picked&&q>=o.from&&q<o.from+60)values[0][0]+=F.perTote
  if(q>=F.releaseTime&&q<F.releaseTime+60)values[0][1]++
  if(o.terminal&&q>=o.end&&q<o.end+60)values[0][2]++
  if(q>=-r.ahead&&q<r.combed||back&&q>=r.up&&q<r.down)values[1][0]++
  if(bin.visible&&q>=F.releaseTime&&F.drained(o))values[1][2]++
  if(bin.visible){if(q<o.put||back&&q>=r.down&&q<o.laid)values[2][1]++;else if(q<o.fetch||back&&q>=o.laid)values[2][0]++;else if(q< -r.lead)values[2][2]++}
  if(cart.visible&&q>=o.packAt&&q<o.packAt+22.8+o.ticket.delay)values[3][0]++
  if(o.terminal&&!o.pallet&&q>=o.end&&q<o.end+60)values[3][1]++
 }
 values[1][1]=bots.length-values[1][0]
 values[3][2]=F.palletDoor().state(t).count+' / '+F.berths
 const labels=[['Eingänge','Picks','Aufträge'],['Beladen','Leer','Leergut auf Bahn'],['Im Wechselfach','Einlagerung','Auslagerung'],['In Packlinien','Pakete / 60 s','Paletten im LKW']]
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
  u.font='21px Arial';u.fillText(['Picks','Abgaben an APS und Flexi','Einlagerungen','Versandfertige Aufträge'][n]+'   /   letzte 60 s in 5-s-Intervallen',24,223)
  const scale=120/Math.max(...series[n],1)
  series[n].forEach((v,j)=>{
   u.fillStyle=j===11?'#ffdf00':'#45d6bb';u.fillRect(25+60*j,399-v*scale,51,v*scale)
   u.font='bold 17px Arial';u.fillText(String(v),40+60*j,391-v*scale)
  })
  tex.needsUpdate=true
 })
}
// Emergency exits in both end walls, fire doors at the same places in the wall between the halls.
for(let x of [-52,-24,0,24,52]){
 for(const [z,s] of [[hall.from,-1],[hall.to,1],[fireWall.z,1],[fireWall.z,-1]]){
  box(x,1.331,z-s*.279,2.364,2.66,.176,B)
  box(x,1.277,z-s*.389,.026,2.554,.054,K)
  for(let k of sides){
   box(x+k*.599,1.668,z-s*.391,.672,.693,.047,0x9ab4c4)
   box(x+k*.599,1.094,z-s*.397,.857,.09,.104,S)
  }
  exitPanel(x,2.948,z-s*.36,scene,s>0?PI:0)
 }
}
for(let x of [-54,54]){
 for(let z of [-56,-38,-19]){
  rail(x,z,2.772);solid(x,z,2.78,.064)
  box(x,.96,z+.23,.56,1.827,.322,red)
  for(const s of sides)sign('F',x,1.283,z+.23+s*.166,.379,.322,scene,s>0?0:PI,'#ce311d','#fff')
  box(x,.92,z+.394,.50,1.60,.012,0xb52a18);box(x+.19,.95,z+.41,.03,.16,.03,S);box(x,2.42,z+.23,.03,1.1,.03,D)
  for(const s of sides)sign('F',x+s*.02,2.72,z+.23,.42,.42,scene,s*PI/2,'#ce311d','#fff');line(x,z+1.05,1.2,1.1,0xb53a28)
 }
}
//@step 40 Personal
early()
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
// Knitted: 48 ribs run up to the crown. The fabric cap is a low dome.
function dome(rows,ribs){
 const g=new T.BufferGeometry(),p=[],ix=[],n=ribs*2
 rows.forEach(([y,w,d,offset=0],j)=>{for(let k=0;k<n;k++){const a=2*PI*k/n,f=1-(k%2)*.022;p.push(w*f*Math.sin(a),y,d*f*Math.cos(a)+offset);const v=j*n+k,b=j*n+(k+1)%n;if(j)ix.push(v-n,b-n,v,v,b-n,b)}})
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g
}
const beanie=dome([[0,.095,.121,-.02],[.004,.101,.127,-.02],[.034,.102,.127,-.018],[.037,.097,.121,-.017],[.066,.090,.110,-.010],[.090,.069,.083,-.004],[.104,.038,.046],[.109,.002,.003]],40)
const soft=profile([[0,.097,.122,-.020],[.004,.099,.124,-.020],[.030,.099,.123,-.019],[.060,.092,.112,-.014],[.080,.075,.090,-.009],[.092,.044,.054,-.004],[.096,.002,.003]])
const fabric=new T.MeshStandardMaterial({roughness:.97})
const arch=new T.TorusGeometry(.5,.035,6,20,PI)
function headgear(bone,top,index,wear,face,kind){
 const save=range
 if(wear.glasses){
  const g=group(0,face.y+.002,face.z-.008,bone),c=index%2?0x20262b:0x5b2f22;range=11
  for(const s of sides){
   box(s*.031,.0125,0,.040,.0026,.003,c,g);box(s*.031,-.0135,0,.031,.0016,.003,c,g);for(const [e,t] of [[.0112,-1],[.0508,1]]){box(s*e,.0015,0,.0018,.021,.003,c,g);box(s*(e-t*.0024),-.0112,0,.0018,.0068,.003,c,g,s*t*-.8)}
   box(s*(face.ear-.013),.010,.050,.003,.005,.112,c,g,0,cube,paint,0,s*-.13);box(s*.058,.010,.001,.012,.005,.004,c,g)
  }
  box(0,.006,-.001,.018,.003,.004,c,g)
 }
 if(wear.ears&&kind!=='helmet'){
  const g=group(0,face.y-.008,-.012,bone),c=index%2?0xc42f22:0x24303a;range=30
  for(const s of sides){box(s*(face.ear+.012),0,0,.034,.074,.058,c,g,0,glove);box(s*(face.ear-.004),0,0,.016,.070,.054,K,g,0,glove)}
  box(0,.012,0,2*face.ear+.03,2*(top-face.y+.012),.30,0x15191c,g,0,arch)
 }
 range=save
 if(kind==='bare')return
 if(kind==='helmet')return helmet(bone,top,index,wear)
 const hat=group(0,top-.073,0,bone),tone=kind==='beanie'?[0x2b3138,0x7a2a28,0x3f5a48,0x8b8f91,0x34506e][index*3%5]:kind==='bump'?[0x1f4f7d,0xd8dbd9][index%2]:[0x1d2730,Y,0x7a2c26,0x33506b][index%4];range=70
 if(kind==='beanie'){box(0,-.012,0,1,1,1,tone,hat,0,beanie,fabric);hat.position.y-=.012;hat.rotation.x=-.13;range=save;return}
 box(0,-.006,0,1,1,1,tone,hat,0,soft,kind==='bump'?paint:fabric)
 // Peak, button on top, eyelets and stitched panels.
 box(0,-.002,-.158,.158,.009,.128,tone,hat,0,oval,kind==='bump'?paint:fabric,-.14)
 range=26;box(0,.090,0,.014,.007,.014,tone,hat,0,oval)
 if(kind==='cap'){for(const s of sides)for(const e of [-.05,.03])box(s*.082,.058,e,.006,.006,.006,K,hat,0,oval)}
 else for(const s of sides)for(let j=0;j<4;j++)box(s*.093,.046,-.05+j*.026,.012,.009,.014,K,hat,0,oval)
 const brow=group(0,.030,-.1415,hat);brow.rotation.x=.18;logoPlate(0,0,-.002,.042,brow,PI)
 range=save
}
function helmet(bone,top,index,wear){
 const hat=group(0,top-.073,0,bone)
 const color=wear?.white?W:[Y,W,0xffac13,W,0x2f6fae,Y,0xb5362b][(wear?workforce.length:index)%7]
 const save=range;range=70
 box(0,0,0,1,1,1,color,hat,0,cap)
 box(0,.087,-.02,.047,.081,.22,color,hat,0,oval)
 range=19
 box(0,.004,.083,.142,.034,.055,K,hat,0,glove)
 box(0,-.011,.104,.061,.033,.022,D,hat,0,glove)
 tube(0,-.016,.113,.027,.019,.027,K,hat,Math.PI/2,Math.PI/2)
 for(const s of sides){
    box(.1055*s,.031,-.024,.007,.014,.062,0x35404c,hat,0,glove)
    box(.059*s,.092,0,.017,.036,.143,color,hat,0,oval)
    for(let j=0;j<3;j++)box(.092*s,.065,-.056+j*.031,.012,.009,.02,0x714c20,hat,0,oval)
 }
 // The badge lies on the sloping front of the shell.
 const brow=group(0,.052,-.1392,hat);brow.rotation.x=.54;logoPlate(0,0,-.001,.052,brow,PI)
 range=save
}
// 'site': helmet area (high racks, docks). Elsewhere everybody wears what they like.
function employee(p,i,outfit,bare=false){
 const look=workforce.length,site=zone!==0
 const model=makeCrew(p,i,daylight,(bone,top,index,wear,face)=>headgear(bone,top,look,outfit?{...wear,ears:false,white:true}:wear,face,outfit==='besuch'||outfit==='heben'?'helmet':outfit==='kalt'?'beanie':outfit?'bare':site?wear.head==='bump'?'bump':'helmet':bare&&wear.head==='helmet'?'bare':wear.head),outfit,look)
 workforce.push({model,p})
 return model
}
function picker(x,i){
 const V=T.Vector3
 // Hand clearances of the two-handed grip, scaled with the figure.
 const GRIP={wrist:.034,tip:.012,curl:.06}
 const g=group(x,.155,21.39),body=group(0,.882,0,g)
 operators.push(g)
 solid(x+.25,21.421,.88,.429)
 const stance=group(x+.155,.155,21.413)
 const face=group(0,.683,-.043,body)
 const worker=employee(g,i,undefined,true),arms=[],joints=[],sway=new V(),hip=new V()
 const feet=[0,0],LEG=.421
 let stride=0
 function solve(){
   const ground=sides.map((s,j)=>new V(s*.147+stance.position.x-g.position.x+stride*feet[j],
     .095+.055*Math.sin(Math.PI*feet[j])*Math.min(1,stride/.12),.023*s+stance.position.z-g.position.z))
   // The hip sinks as far as the longer leg requires.
   hip.set(sway.x,.928,.008+sway.z)
   let sum=Math.exp(-160*(hip.y-.9))
   ground.forEach((foot,j)=>{
     const dx=foot.x-hip.x-.098*sides[j],dz=foot.z-hip.z
     sum+=Math.exp(-160*(foot.y+Math.sqrt((2*LEG-.012)**2-dx*dx-dz*dz)-.9))
   })
   hip.y=.9-Math.log(sum)/160
   const legs=ground.map((foot,j)=>{
     const s=sides[j],thigh=hip.clone().add(new V(.098*s,0,0)),axis=foot.clone().sub(thigh)
     const bend=new V(.32*s,0,-1);bend.addScaledVector(axis,-axis.dot(bend)/axis.lengthSq()).normalize()
     const knee=thigh.addScaledVector(axis,.5).addScaledVector(bend,Math.sqrt(Math.max(.0004,LEG**2-axis.lengthSq()/4)))
     return {foot,knee,ankle:new T.Quaternion().setFromAxisAngle(upAxis,-s*.09)}
   })
   worker.pose({hip,spine:body.quaternion,face:face.quaternion,arms,legs})
 }
 for(const s of sides){
  const arm={position:new V()},shoulder=new V(),goal=new V(),tip=new V(),twist=new T.Quaternion()
  const reach=new V(),bend=new V(),hinge=new V(),v=new V(),tilt=new V(1,0,0)
  const press={origin:new V(),normal:new V(),weight:0}
  arms.push({shoulder,elbow:arm.position,wrist:goal,tip,twist,curl:0,press})
  joints.push({arm,shoulder,goal,tip})
  if(s===1)g.userData={joints,body,stance,worker}
  fleetUpdates.push(t=>{
   const q=24+F.lineTime(t,i)
   const n=F.totesAt(t,i,24)
   const pose=F.grasp(q,F.lineItem(i,n).offset,F.gripX(F.picked(i,n))),lean=pose.lean
   g.position.set(x+pose.x,.155,pose.z)
   // Breathing and a slow shift of weight, never while the hands are guided.
   const idle=(1-ease(q,24.4,24.9)+ease(q,28.5,29.4)),beat=t+i*2.7
   // After the drop the operator turns to the screen on the right.
   const check=ease(q,27.7,28.15)-ease(q,29.3,29.9)
   const turn=-.45*pose.shift-.10*check+.05*idle*Math.sin(beat*.31)
   body.rotation.set(-lean-.012*idle*Math.sin(beat*1.55),turn,.022*idle*Math.sin(beat*.47))
   face.rotation.x=-.204-.31*(ease(q,26.14,26.84)-ease(q,27.47,28.1))+.20*check
   const work=ease(q,24.46,25.13)-ease(q,27.6,28.22)
   face.rotation.y=-.197*(1-work)-.32*check+.10*idle*Math.sin(beat*.23)-.6*pose.shift
   // The pelvis moves over the loaded leg and from leg to leg while waiting.
   sway.set(.026*idle*Math.sin(beat*.47),0,-.016*(1-idle))
   shoulder.set(.189*s+sway.x*.75,.882+.537*Math.cos(lean)-.025*Math.sin(lean)-(.928-Math.min(.928,hip.y||.928)),-.537*Math.sin(lean)-.025*Math.cos(lean)-.189*s*Math.sin(turn))
   // Gripping hand in the frame of the article: fingers down along the upper half of its side. Only they fit
   // between two articles, the palms stay above.
   const [bx,by,bz,rx]=pose.box
   const place=(out,side,y,z)=>out.set(s*(side+pose.open),y+pose.hover,z).applyAxisAngle(tilt,rx).add(v.set(bx-pose.x,by-.155,bz-pose.z))
   place(goal,.071+GRIP.wrist*worker.size+worker.palm,.207,.045)
   place(tip,.071+GRIP.tip*worker.size+worker.palm,.042,-.025)
   hinge.set(0,.39,-.92).applyAxisAngle(tilt,rx)
   // Waiting: the right arm hangs beside the hip, the left palm lies on the bench.
   const home=new V(),point=new V(),axis=new V()
   if(s===1){home.set(.302+sway.x,.915+.006*Math.sin(beat*1.55),.012);point.set(-.004,-.098,-.024);axis.set(0,.3,-.95)}
   else{home.set(-.285+sway.x*.3,.890+.35*worker.palm,-.165);point.set(.030,-.010,-.095);axis.set(1,.15,0)}
   const late=s===1?0:.55
   const rise=ease(q,24.5,25.35)-ease(q,27.75+late,28.6+late),away=ease(q,24.55,25.45)-ease(q,27.6+late*.7,28.35+late*.7)
   point.lerp(tip.sub(goal),rise)
   goal.set(T.MathUtils.lerp(home.x,goal.x,away),T.MathUtils.lerp(home.y,goal.y,rise),T.MathUtils.lerp(home.z,goal.z,away))
   tip.copy(goal).add(point)
   twist.setFromUnitVectors(upAxis,axis.lerp(hinge,rise).normalize())
   arms[s===1?1:0].curl=(s===1?.62:.30)*(1-rise)+GRIP.curl*rise
   // Surface below the fingers: side of the article or the bench top.
   press.weight=ease(Math.abs(2*rise-1),.04,.72)
   if(rise>.5){place(press.origin,.071,0,0);press.normal.set(s,0,0)}
   else{press.origin.set(0,.845,0);press.normal.set(0,1,0);if(s===1)press.weight=0}
   reach.subVectors(goal,shoulder)
   // Elbows hang below the shoulders and slightly outside the torso.
   bend.set(s*(.38+.42*rise),-1,.58-.33*rise)
   bend.addScaledVector(reach,-bend.dot(reach)/reach.lengthSq()).normalize()
   bend.multiplyScalar(Math.sqrt(Math.max(0,.294**2-reach.lengthSq()*.25)))
   arm.position.copy(shoulder).addScaledVector(reach,.5).add(bend)
   if(s===1){feet[0]=pose.feet[0];feet[1]=pose.feet[1];stride=pose.stride;solve()}
  })
  if(s===1)g.userData.update=t=>{for(const fn of own)fn(t)}
 }
 const own=fleetUpdates.slice(-2)
}
stations.forEach((x,i)=>{picker(x,i)})
// Contact shadow of moving loads, drawn in one call.
function gates(s){
 const inner=s<0?[RMA,...Stock.rows.map(z=>z-2.25)]:Stock.gateZ
 return [...inner.map(z=>z+NORTH),...(s<0?[-35,-25,-15,45,75,85,95]:[5,15,25,35,45,75,85,95])]
}
function isGate(s,z){return gates(s).includes(z)}
// 'short' is a city trailer with 7.4 m of loading length, 18 pallets in rows of three.
function openDock(z,s,sea=false,key=null,short=false){
 const g=group(0,0,z);if(s>0)g.rotation.y=PI
 const live=key||origin===scene&&!sea&&(s>0?[25,35,45].includes(z)?'E'+z:null:[0,1,2].some(k=>F.dockZ(k)===z)?'W'+[0,1,2].find(k=>F.dockZ(k)===z):null)
 const v=live?group(0,0,0,g):g;if(live){v.userData.turned=true;rigs.set(live,[v])}
 // The open rear doors leave with the trailer, docks.js shuts them on the way.
 const w=live?v.userData.doors=group(0,0,0,v):g
 const col=sea?0x225082:[0xe1e3e1,0x2c5a8c,0xc9ccc9,0x8f2f2a,0xe1e3e1,0x3c6b55,0xd3b04a][Math.abs(Math.round(z/10+(s>0?0:3)))%7],depth=sea?12.19:short?7.9:13.62
 const end=-80-depth,mid=-80-depth/2
 // The parcel doors get their leveller and the rear of the trailer from docks.js, because all of it moves there.
 const own=live==='E25'||live==='E45'
 // Trailer floor is level with the loading bridge. The yard is 1.2 m lower.
 box(mid,3.532,0,depth,.112,2.704,col,v)
 box(end,1.79,0,.131,3.59,2.654,0x536573,v)
 box(mid,.014,0,depth,.152,2.698,0x56585a,v)
 box(mid,-.24,0,depth,.36,2.18,D,v);below(short?-85.2:s>0?-88.0:mid,-1.172,0,short?11.2:s>0?16.8:depth+1,3.5,v)
 box(-79.67,4.07,0,.692,1.134,4.482,D,g)
 if(!own)box(-79.645,.034,0,.89,.112,3.39,S,g)
 for(const k of sides){
   box(mid,1.788,k*1.324,depth,3.473,.103,col,v)
   box(-79.807,1.798,k*1.659,.56,3.596,.718,K,g)
   for(let j=0;j<(sea?47:short?9:16);j++)box(-80.14-j*(sea?.252:.83),1.766,k*1.269,sea?.118:.056,3.38,.054,sea?0x416699:S,v)
   for(const y of [.29,.84,1.73,2.66])box(mid,y,k*1.224,depth,.087,.04,sea?0x244669:S,v)
   for(const x of short?[-81.8,-83.12]:[-81.62,-82.94,-84.26]){
     tube(x,-.655,k*1.027,1.071,.476,1.071,K,v,0,PI/2)
     tube(x,-.655,k*1.262,.608,.056,.608,S,v,0,PI/2)
     tube(x,-.655,k*1.303,.292,.074,.292,D,v,0,PI/2)
   }
   for(const y of [.047,3.501])box(mid,y,k*1.389,depth,.164,.153,D,v)
   if(!own){
   box(-80.752,1.793,k*1.513,1.379,3.35,.102,col,w)
   for(let n=0;n<2;n++)tube(-80.369-n*.65,1.793,k*1.581,.048,3.247,.048,S,w)
   box(-80.016,1.79,1.27*k,.155,3.595,.151,sea?0x1e4775:S,v)
   for(let y of [.186,.754,2.69,3.396])box(-79.918,y,k*1.27,.058,.141,.171,S,v)
   }
   box(-79.01,2.036,k*1.88,.25,4.092,.257,Y,g)
   for(let j=0;j<7;j++)box(-78.875,.185+j*.279,k*1.88,.014,.116,.26,K,g)
   if(!live)glow(-78.9,2.49,k*2.214,.094,.13,.14,0x18e761,g)
   for(let i=0;i<(short?5:9);i++)glow(-80.333-i*1.46,-.091,1.334*k,.124,.083,.041,0xff9c2a,v)
 }
 if(s>0){
  // Side underrun guards between landing legs and axles, legs wound up.
  const legs=short?-84.85:-89.35
  for(const k of sides){if(!short)for(const h of [-.62,-.34])box(-87.0,h,k*1.27,4.1,.12,.03,0xb9c0c2,v);if(!short)for(const x of [-85.1,-87,-88.9])box(x,-.40,k*1.23,.06,.62,.06,0x5b6468,v)
   box(legs,-.36,k*.82,.12,.60,.12,0x4d565b,v);box(legs,-.68,k*.82,.24,.04,.24,0x4d565b,v)}box(legs,-.42,0,.08,.08,1.8,0x4d565b,v)
  // Tractor unit coupled at the kingpin, one livery per haulier.
  const cab=group(end+1.87,0,0,v),n=Math.abs(Math.round(z/10));cab.add(machine('Tractor',daylight,[0x274a78,0xf1f2ef,0xb3261f,0x4d5a63,0xc9a227,0x1f5a4a][n%6]).clone())
  for(const k of sides)for(const x of [-3.21,-.15]){const p=machine('Wheel'+k,daylight).clone();p.scale.set(1.64,1.79,1.79);p.rotation.order='YXZ';p.rotation.y=-PI/2;p.position.set(x,-.657,k*1.01);cab.add(p)}
  sign(['ZH','TG','SG','LU','AG','BE'][n%6]+'  ·  '+(214308+n*7919),-4.765,-.166,0,.52,.112,cab,-PI/2,'#ececea','#18232c')
  if(own)v.userData.cabs=[cab,...[n,n+1].map(k=>machine('Tractor',daylight,[0x274a78,0xf1f2ef,0xb3261f,0x4d5a63,0xc9a227,0x1f5a4a][k%6]))]
 }
 // Leveller: flush with the floor at the hinge, rising to the trailer bed.
 if(!own)box(-78.499,-.005,0,3.012,.1,2.81,D,g,-.03)
 for(const k of sides){if(!own)box(-78.499,-.003,k*1.375,3.012,.102,.06,Y,g,-.03);box(-78.98,2.49,k*2.12,.1,.24,.4,K,g)}
 for(let k=0;k<(short?3:5);k++)glow(-81-k*2.57,3.444,0,1.26,.029,.15,0xffebc3,v)
 sign(sea?'CHSU  6271'+Math.floor(z)+'   45G1':'CH   •   '+(s<0?'WARENEINGANG':'VERSAND'),-79.304,3.891,0,2.43,.379,g,PI/2,sea?'#21568c':'#32434f','#fff')
 if(sea&&!live){
   for(let k of sides)for(let x=-88;x>-91.5;x-=.646)for(let j=0;j<6;j++){
     box(x,.256+.333*j,.724*k,.601,.321,.847,0x546878,g)
     box(x,.399+.333*j,.724*k,.611,.047,.864,0x9bacb8,g)
   }
 }else if(s<0&&!live){
   for(let x=-90;x>end+1;x-=1.4)for(const k of sides)pallet(x,.582*k,4,.09,g)
 }
}
for(let k=0;k<2;k++){
 const a=-39.2+k*33.6
 // Cable tray and numbered suspension brackets
 for(let side of sides)box(a,5.582,-6.122+side*.224,33.52,.123,.05,S)
 for(let j=0;j<111;j++)box(a-16.526+.298*j,5.551,-6.122,.051,.041,.43,S)
 for(let j=0;j<4;j++)tube(a,5.635,-6.276+.093*j,.067,33.48,.067,j?K:red,scene,PI/2)
 for(let j=-2;j<=2;j++)box(a+j*5.6,5.398,-6.671,.096,.157,1.31,S)
 const x=a+5.6
 box(x,6.806,-5.798,3.212,1.652,.12,D)
 sign('FLEXI   ·   GASSEN A'+num(k*6+1)+' – A'+num(k*6+6),x,6.831,-5.728,3.123,.876,scene,0,'#232730','#fafbfb')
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
  for(let t of [.81,.88,.95]){
   // Behind the aisle signs, so that their numbers stay readable from everywhere.
   tube(p+t,3.76,-8.02,.052,3.54,.052,D)
   tube(p+t,5.531,-7.06,.052,1.94,.052,D,scene,0,PI/2)
   tube(p+(t+.27)*.5,2.103,-7.12-.06*(t-.81)/.07,.052,t-.27,.052,D,scene,PI/2)
   tube(p+t,2.103,-7.57,.052,.94,.052,D,scene,0,PI/2)
   tube(p+.27,2.063,-7.12,.052,.095,.052,D)
  }
  solid(p,-7.214,1.039,.687);shadow(p,-7.201,2.07,1.491)
 }
}
// Guarding between the fleet and the lifts. The totes pass through short mesh
// tunnels, every bay has its own interlocked service gate, and the switch
// cabinets stay outside, so nobody has to enter the zone to reach them.
const guardZ=-6.42,fieldEnd=12.08
function serviceGate(x,z,name){
 for(const s of sides)box(x+s*.53,1.1,z,.07,2.2,.075,Y)
 for(const y of [.1,1.02,2.16])box(x,y,z,.99,.07,.055,Y)
 const old=range;range=140
 box(x,1.11,z,.99,2.05,.004,B,scene,0,cube,wireMat)
 range=60
 // Solenoid interlock with escape release, reset button outside the zone.
 box(x+.43,1.10,z+.062,.10,.24,.07,Y,scene,0,round);box(x+.53,1.10,z+.062,.09,.16,.06,K,scene,0,round)
 box(x+.68,1.23,z+.052,.11,.20,.07,W,scene,0,round);tube(x+.68,1.275,z+.094,.042,.022,.042,0x2b62c0,scene,PI/2);tube(x+.68,1.19,z+.094,.042,.022,.042,red,scene,PI/2)
 for(const y of [.42,1.86])box(x-.53,y,z+.045,.05,.13,.03,D)
 sign('⚠   HEBER '+name+'  ·  Zutritt nur für Instandhaltung',x,1.52,z+.034,.88,.13,scene,0,'#ffd400','#15191f')
 range=old
}
for(let i=0;i<F.lanes;i++){
 const x=aisles[i],z=guardZ,cabinet=i%2===1
 // Panel over and under the tote opening.
 fence(x,z,1.56,1.0,scene,1.22)
 fence(x,z,1.56,.50)
 const old=range;range=60
 for(const s of sides){
  box(x+s*.80,1.11,z,.06,2.22,.06,S);box(x+s*.80,.012,z,.15,.024,.15,S)
  box(x+s*.63,.86,z,.27,.70,.03,Y)
  box(x+s*.485,.95,z+.36,.025,.50,.72,W,scene,0,cube,guardPane)
  for(const y of [.72,1.20])box(x+s*.485,y,z+.36,.03,.03,.74,Y)
  box(x+s*.485,.96,z+.72,.03,.50,.03,Y)
 }
 box(x,1.205,z+.36,.95,.012,.72,W,scene,0,cube,guardPane)
 for(const d of [0,.72])box(x,1.215,z+d,1.0,.035,.035,Y)
 range=old
 // Beside it the tunnel to the storage lift, then the service gate between this lift and the next aisle.
 const sx=x+F.storeX
 fence(sx,z,1.50,1.0,scene,1.22)
 range=60
 for(const s of sides){
  box(sx+s*.76,1.11,z,.06,2.22,.06,S);box(sx+s*.76,.012,z,.15,.024,.15,S);box(sx+s*.59,.86,z,.28,.70,.03,Y)
  box(sx+s*.445,.95,z+.30,.025,.50,.60,W,scene,0,cube,guardPane)
  for(const y of [.72,1.20])box(sx+s*.445,y,z+.30,.03,.03,.62,Y)
 }
 box(sx,1.205,z+.30,.87,.012,.60,W,scene,0,cube,guardPane);for(const d of [0,.60])box(sx,1.215,z+d,.92,.035,.035,Y)
 range=old
 const from=x+(cabinet?1.90:.83),to=sx-.79,last=i===F.lanes-1,far=last?fieldEnd:x+4.77
 if(cabinet){box(x+1.885,1.11,z-.2,.06,2.22,.06,S);const g=group(x+1.885,0,z-.24);g.rotation.y=PI/2;fence(0,0,.42,2.2,g)}
 if(to-from>.1)fence((from+to)/2,z,to-from,2.2)
 if(last)fence((sx+.79+far)/2,z,far-sx-.79,2.2);else serviceGate(sx+1.385,z,num(i+1))
 solid((x+.83+far)/2,z,far-x-.83,.12);solid(x,z,1.6,.12)
}
fence(-55.09,guardZ,2.12,2.2);solid(-55.09,guardZ,2.12,.12)
for(const x of [-56.15,fieldEnd]){const g=group(x,0,(guardZ-8.2)/2);g.rotation.y=PI/2;fence(0,0,1.78,2.4,g);solid(x,(guardZ-8.2)/2,.1,1.78)}
// In-rack sprinklers: a pipe in every second flue level, heads at the rack front.
for(let i=0;i<=F.lanes;i++){
 const x=aisles[0]-2.8+i*5.6
 for(const y of [3.28,6.53,9.78,13.03]){
  // It ends behind the storage lift that stands in this gap.
  const front=i?-10.2:-7.7;tube(x,y,(front-56.3)/2,.06,front+56.3,.06,red,scene,0,PI/2)
  const old=range;range=30
  for(let z=i?-12:-9;z>-56;z-=3)tube(x,y-.06,z,.028,.07,.028,S)
  range=old
 }
 tube(x,8.2,-56.35,.09,16.3,.09,red)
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
 u.save();u.translate(8.44,12.9);u.rotate(-PI/2);u.fillStyle='rgba(255,255,251,.79)';u.font='bold 1.21px Arial';u.textAlign='center';u.fillText('WE 09',0,0);u.restore()
 for(let k=0;k<46000;k++)u.clearRect(5+rand()*4,6+rand()*8,rand()*.024,rand()*.014)
})
const groundPaint=plane(markings,-70.68,.015,-15,16,16,scene,0,-PI/2,{transparent:true,depthWrite:false})
groundPaint.renderOrder=2

// Wear chart of the whole hall, 16 cm per pixel. Red: polished driving lanes, green:
// dust that nobody drives away, blue: single tyre tracks. It follows the real routes.
const trainTrack=(a,b)=>trainLeg(a,b).pts.filter((_,i,l)=>i%5===0||i===l.length-1)
const traffic=texture(1024,Math.round(1024*hall.length/160),(u,w,h)=>{
 u.fillStyle='#000';u.fillRect(0,0,w,h);u.scale(w/160,h/hall.length);u.translate(80,-hall.from)
 u.globalCompositeOperation='lighter';u.lineCap=u.lineJoin='round'
 const stroke=(points,wide,colour)=>{u.strokeStyle=colour;u.lineWidth=wide;u.beginPath();points.forEach(([x,z],i)=>i?u.lineTo(x,z):u.moveTo(x,z));u.stroke()}
 const lane=(points,wide,level=1)=>{
  for(let k=0;k<6;k++)stroke(points,wide*(1.25-k*.19),'rgba(255,0,0,'+.15*level+')')
  // Each passage leaves a pair of tracks, 0.95 m apart, never twice the same.
  for(let k=0;k<11;k++){
   const o=(rand()-.5)*wide*.62,bend=(rand()-.5)*.5
   for(const s of sides)stroke(points.map(([x,z],i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,q=o+s*.47+(i?bend:0);return [x-(b[1]-a[1])/l*q,z+(b[0]-a[0])/l*q]}),.17,'rgba(0,0,255,'+(.10+.24*rand()*rand())*level+')')
  }
 }
 const arc=(x,z,x1,z1,x2,z2)=>Array.from({length:11},(_,i)=>{const t=i/10,k=1-t;return [k*k*x+2*k*t*x1+t*t*x2,k*k*z+2*k*t*z1+t*t*z2]})
 lane([[73.5,-60],[73.5,-15.6],[73.4,20],[73.5,58]],3.0);lane([[-67.5,-60],[-67.5,20],[-67,57]],2.8,.8)
 lane([[-60,-62.3],[0,-62.6],[60,-62.3]],3.2,.9);lane([[-33,48.7],[19.6,48.7],[40,49]],2.6);lane([[-62,48.7],[-33,48.7]],2.6,.7)
 lane(trainTrack('W','K'),1.1,.4);lane(trainTrack('K','T'),1.1,.4);lane([[-19,48.7],[-19,59]],2.2,.8)
 for(const z of [5,15,25,55])for(const s of sides)lane([...arc(73.5,z+s*7,73.6,z,79,z)],1.7,.75)
 for(const z of [5,15])lane([[68,z],[79.5,z]],2.0,.9)
 lane(arc(-67,38,-68,45,-79,45),2,.8);lane([[-79.5,45],[-50,44]],2.2,.8)
 for(const d of [70.75,85.75,100.75,116.75,131.75,146.75]){const z=d+NORTH;lane([[-79.5,z],[-66,z]],1.9,.9);lane(arc(-72,z,-66,z,-66.5,z+8),1.7,.5)}
 for(const d of [73,88,103,119,134,149])for(const k of sides)lane([[-52,d+NORTH+k*5.785],[28,d+NORTH+k*5.785]],2.0,.45)
 lane([[60,-160],[63,-111],[62,-66]],3,.6);lane([[72,-160],[72,-114]],2.6,.7)
 // No forklift reaches the island between the lines to WA 03 and WA 04.
 {const keep=seed;lane([[72.3,-98],[72.5,-66]],2.6,.7);seed=keep}
 // The annex. The numbers drawn for its lanes do not shift the ones that follow.
 {const keep=seed;lane(trainTrack('T','W'),1.1,.4);lane(trainTrack('K','D'),1.1,.3);lane([[-60,55],[-60,85]],2.4,.6);lane([[30,49],[30,101]],2.0,.6);seed=keep}
 // The robots repeat their own curves to the centimetre.
 for(const r of F.rounds){
  const path=[];for(let f=0;f<r.long;f+=.4){const p=r.at(f);path.push([p[0],p[1]])}
  stroke(path,.75,'rgba(14,0,0,1)');for(const s of sides)stroke(path.map(([a,b])=>[a+s*.27,b]),.13,'rgba(0,0,9,1)')
 }
 // Dust lies along walls, columns, racking and machine feet.
 for(let k=0;k<5;k++){const o=.12+k*.13;u.strokeStyle='rgba(0,'+(70-k*8)+',0,1)';u.lineWidth=.22+k*.12;u.strokeRect(-79.9+o,hall.from+.1+o,159.8-2*o,hall.length-.2-2*o)}
 for(const [x,z,a,b] of blocks)if(a>.3&&b>.3||a>6||b>6)for(let k=0;k<3;k++){u.strokeStyle='rgba(0,'+(46-k*12)+',0,1)';u.lineWidth=.18+k*.16;u.strokeRect(x-a/2-.06,z-b/2-.06,a+.12,b+.12)}
})
traffic.colorSpace=T.NoColorSpace;traffic.flipY=false;traffic.anisotropy=4

// Physical links between dock, rear lifts, picking, packing and dispatch.
// The collecting line above the packing area is built with the picking stations.
const beds=[]
// Wherever the high lines meet at a right angle, a belt transfer sits in the crossing:
// rollers in the main direction, lifted belts between them for the way across. A load
// keeps its heading there. The beds end at the frame of the unit.
const transfers=[]
function corner(x,z,y,wx=.87,wz=.87){transfers.push({x,z,y,a:wx/2+.05,b:wz/2+.05,open:new Set()})}
function routeBed(x,z,x2,z2,y,end=y,width=.87,legs=false){
 const alongX=x!==x2,way=Math.sign(alongX?x2-x:z2-z),L=Math.abs(alongX?x2-x:z2-z)
 const cuts=origin!==scene||legs||y!==end?[]:transfers.flatMap(t=>{
  if(Math.abs(t.y-y)>.01||Math.abs(alongX?t.z-z:t.x-x)>.01)return []
  const u=way*(alongX?t.x-x:t.z-z),h=alongX?t.a:t.b
  return u>-.01&&u<L+.01?[{t,from:u-h,to:u+h}]:[]
 }).sort((p,q)=>p.from-q.from)
 if(!cuts.length)return straightBed(x,z,x2,z2,y,end,width,legs)
 let at=0,last=null
 const side=s=>(alongX?'x':'z')+(s*way>0?'+':'-')
 for(const c of [...cuts,{from:L,to:L}]){
  if(c.from-at>.05){
   if(last)last.open.add(side(1))
   if(c.t)c.t.open.add(side(-1))
   if(alongX)straightBed(x+way*at,z,x+way*c.from,z,y,y,width);else straightBed(x,z+way*at,x,z+way*c.from,y,y,width)
  }
  at=c.to;last=c.t
 }
}
function transferUnits(){
 const keep=range
 for(const {x,z,y,a,b,open} of transfers){
  range=300
  // Main direction is the one that runs straight through, else the line along x.
  const mainZ=open.has('z+')&&open.has('z-')&&!(open.has('x+')&&open.has('x-'))
  box(x,y-.118,z,2*a-.03,.02,2*b-.03,0x37414a)
  for(const s of sides){
   const n=s>0?'+':'-'
   // Frame all round; on closed sides it carries a guide with a stop for the load.
   box(x+s*(a-.0305),y-.085,z,.061,.161,2*b,S);box(x,y-.085,z+s*(b-.0305),2*a-.122,.161,.061,S)
   if(!open.has('x'+n)){box(x+s*(a-.02),y+.10,z,.022,.045,2*b,S);for(const e of sides)box(x+s*(a-.02),y+.04,z+e*(b-.05),.018,.10,.03,D)}
   if(!open.has('z'+n)){box(x,y+.10,z+s*(b-.02),2*a,.045,.022,S);for(const e of sides)box(x+e*(a-.05),y+.04,z+s*(b-.02),.03,.10,.018,D)}
  }
  range=45
  const A=mainZ?b:a,B=mainZ?a:b,put=(u,v,dy,l,h,w,c,geo,m)=>mainZ?box(x+v,y+dy,z+u,w,h,l,c,scene,0,geo,m):box(x+u,y+dy,z+v,l,h,w,c,scene,0,geo,m)
  const n=Math.round((2*A-.14)/.124),step=(2*A-.14)/n
  for(let j=0;j<n;j++){
   const u=-A+.07+(j+.5)*step
   if(mainZ)box(x,y-.044,z+u,.068,2*B-.13,.068,0x969ca1,scene,PI/2,roller,steel)
   else box(x+u,y-.044,z,.068,2*B-.13,.068,0x969ca1,scene,0,roller,steel,PI/2)
  }
  for(const j of [1,Math.floor(n/2),n-1]){
   const u=-A+.07+j*step
   put(u,0,-.05,.020,.075,2*B-.17,D);put(u,0,-.008,.024,.012,2*B-.15,0x1c7a5a)
  }
  // Drive below the unit.
  put(0,0,-.19,.20,.13,.30,D,round);put(.15,.05,-.19,.12,.11,.11,0x42617d,round)
 }
 range=keep
}
for(const [x,z,y] of [[-61.6,18.3,4.85],[-61.6,-5,4.85],[F.splitX,-5,F.H],[-61.6,-58.5,F.H],[-46,24.2,F.H],[-46,27,F.H]])corner(x,z,y)
for(let k=0;k<3;k++){corner(F.splitX,F.inlet(k),F.H);corner(-61.6,F.inlet(k),F.H)}
for(const x of aisles)corner(x,-58.5,F.H)
for(const [i,x] of stations.entries()){corner(F.liftX(i),24.2,F.H);corner(x+1.19,18.3,4.85)}
for(const x of F.packs){corner(x,27,F.H);corner(x,47.8,F.H)}
for(const x of F.cells)corner(x-2.15,47.8,F.H)
corner(62,47.8,F.H);for(const z of [25,45])corner(62,z,F.H,.87,.992)
corner(F.southX,47.8,F.H)
corner(F.crossX,27,F.H)
// Every tour chute has its own belt transfer that lifts the carton off the line.
for(const z of F.chuteZ){corner(62,z,F.H);transfers.at(-1).open.add('x+')}
function straightBed(x,z,x2,z2,y,end=y,width=.87,legs=false){
 beds.push({x,z,x2,z2,y,end,width,legs,frame:origin})
 const alongX=x!==x2,length=Math.hypot(x2-x,z2-z)
 const a=(x+x2)/2,b=(z+z2)/2,h=(y+end)/2
 const span=Math.hypot(length,end-y)

 const pitch=(alongX?Math.sign(x2-x):Math.sign(z2-z))*Math.atan2(end-y,length)
 function beam(offset,w,height,dy,c){
  if(alongX)box(a,h+dy,b+offset,span-(offset?.013:0),height,w,c,scene,pitch)
  else box(a+offset,h+dy,b,w,height,span-(offset?.013:0),c,scene,0,cube,c===S?steel:paint,-pitch)
 }
 const palletLine=legs&&Math.min(z,z2)>60
 // Pallets keep their heading, so wherever they travel crosswise the bottom boards
 // lie parallel to rollers and would drop between them. Those runs are chain conveyors.
 const chains=!alongX&&width>1.2
 const old=range
 beam(0,width,palletLine?.041:.109,palletLine?-.119:-.064,0x37414a)
 for(let s of sides){
   beam((width/2+(palletLine?.021:.02))*s,.061,.161,-.085,S)
   if(palletLine){
     beam((width/2+.053)*s,.019,.063,-.093,0x465361)
     beam((width/2+.025)*s,.079,.023,-.166,D)
   }
 }
 if(chains){
   const dir=Math.sign(z2-z),strands=x===60?[-.474,-.173,0,.173,.474]:[-.474,0,.474]
   for(const s of strands){beam(s,.064,.092,-.058,S);beam(s,.036,.012,-.006,K)}
   range=palletLine?40:60
   for(let j=.32;j<length;j+=1.09)box(x,mix(y,end,j/length)-.125,z+dir*j,width,.05,.06,D)
   for(const v of [.09,length-.09])for(const s of strands){tube(x+s,mix(y,end,v/length)-.052,z+dir*v,.10,.05,.10,D,scene,PI/2);tube(x+s,mix(y,end,v/length)-.052,z+dir*v,.035,.12,.035,S,scene,PI/2)}
   for(const v of [.09,length-.09])tube(x,mix(y,end,v/length)-.052,z+dir*v,.032,width,.032,S,scene,PI/2)
   range=13
   for(let j=.05;j<length;j+=.0762)for(const s of strands)box(x+s,mix(y,end,j/length)-.0005,z+dir*j,.030,.003,.048,0x6d7378)
 }
 range=palletLine?32:19
 const rolls=chains?0:palletLine?Math.max(1,Math.round(length/.124)):Math.ceil((length-.061)/.124)
 for(let j=0;j<rolls;j++){
  const v=palletLine?(j+.5)/rolls:(j*.124+.061)/length
  const l=mix(x,x2,v),d=mix(y,end,v),m=mix(z,z2,v)
  // Slightly different tones keep the rollers apart at a distance.
  box(l,d-(palletLine?.0455:.044),m,.091,width,.091,[S,0x969ca1,0xa9b0b5][j*7%3],scene,alongX?0:PI/2,roller,steel,alongX?PI/2:0)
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
      box(l,d/2,m,.07,d,.07,S);box(l,.006,m,.17,.012,.13,S);for(const k of sides)tube(l+k*.066,.018,m,.024,.02,.024,D)
      if(d>1.35&&alongX){
        // Tall supports are braced across and along the line and carry an impact sleeve.
        box(l,.56,m,.13,.86,.13,Y);for(const h of [.36,.72])box(l,h,m,.133,.1,.133,K)
        const low=1.06,high=d-.24,rise=high-low
        if(s===1&&rise>.3){
          box(l,low,b,.045,.045,width,S);box(l,high,b,.045,.045,width,S)
          for(const k of sides)box(l+k*.018,(low+high)/2,b,.012,.036,Math.hypot(width,rise),S,scene,0,cube,steel,k*Math.atan2(rise,width))
        }
        const u=(j+2.18)/length,d2=mix(y,end,u)
        if(u<1&&d2>1.35&&Math.round((j-.62)/2.18)%2===0){
          const l2=mix(x,x2,u),a0=1.06,a1=d2-.26,run=Math.abs(l2-l)
          if(a1-a0>.3)box((l+l2)/2,(a0+a1)/2,m+s*.03,Math.hypot(run,a1-a0),.036,.012,S,scene,Math.sign(l2-l)*Math.atan2(a1-a0,run))
        }
      }
    }
   }else{
    const top=ceilingAt(l,m)
    if(top>d+.02)box(l,(d+top)/2,m,.027,top-d,.027,S)
   }
  }
 }
}
// Guide rails on the suspended lines and pull cords on the floor lines. Both leave
// every place free where another line joins or leaves, so they are built last.
function guides(){
 const keep=range,frame=origin
 for(const b of beds){
  enter(b.frame)
  const along=b.x!==b.x2,L=Math.hypot(b.x2-b.x,b.z2-b.z);if(L<.7)continue
  const way=Math.sign(along?b.x2-b.x:b.z2-b.z),pitch=way*Math.atan2(b.end-b.y,L),stretch=Math.hypot(L,b.end-b.y)/L
  const level=u=>mix(b.y,b.end,u/L)
  const part=(u,v,off,dy,h,t,c)=>{
   const m=(u+v)/2,l=(v-u)*stretch
   if(along)box(b.x+way*m,level(m)+dy,b.z+off,l,h,t,c,scene,pitch)
   else box(b.x+off,level(m)+dy,b.z+way*m,t,h,l,c,scene,0,cube,c===S?steel:paint,-pitch)
  }
  const others=beds.filter(o=>o!==b&&o.frame===b.frame&&(o.x!==o.x2)!==along)
  // Position of a point relative to this line: along it, beside it, height above it.
  const local=(x,z,y)=>{const u=way*(along?x-b.x:z-b.z);return [u,along?z-b.z:x-b.x,y-level(clamp01(u/L)*L)]}
  let first=0,last=L
  for(const o of others){
   const at=(x,z,y)=>{const alongO=o.x!==o.x2,l=Math.hypot(o.x2-o.x,o.z2-o.z),v=(alongO?(x-o.x)*Math.sign(o.x2-o.x):(z-o.z)*Math.sign(o.z2-o.z));return v>-.3&&v<l+.3&&Math.abs(alongO?z-o.z:x-o.x)<o.width/2+.1&&Math.abs(mix(o.y,o.end,clamp01(v/l))-y)<.4}
   if(at(b.x,b.z,b.y))first=Math.max(first,o.width/2+(b.legs?.45:.12))
   if(at(b.x2,b.z2,b.end))last=Math.min(last,L-o.width/2-(b.legs?.45:.12))
  }
  if(b.legs){first=Math.max(first,.3);last=Math.min(last,L-.3)}
  for(const s of sides){
   const gaps=[]
   for(const o of others)for(const [x,z,y,fx,fz] of [[o.x,o.z,o.y,o.x2,o.z2],[o.x2,o.z2,o.end,o.x,o.z]]){
    const [u,t,d]=local(x,z,y),far=local(fx,fz,y)[1]
    if(Math.abs(d)<.4&&Math.abs(t)<b.width/2+.45&&Math.sign(far-t)===s&&u>-o.width&&u<L+o.width)gaps.push([u-o.width/2-.08,u+o.width/2+.08])
   }
   gaps.sort((p,q)=>p[0]-q[0]);gaps.push([last,L])
   let from=first
   for(const [g,h] of gaps){
    const to=Math.min(g,last)
    if(to-from>.25){
     if(b.legs&&L>6){
      const off=(b.width/2+.135)*s;range=45
      part(from,to,off,-.012,.009,.009,red)
      for(let u=from+.02,k=0,n=Math.max(1,Math.ceil((to-from-.04)/2.6));k<=n;k++)part(u+k*(to-from-.05)/n,u+k*(to-from-.05)/n+.02,(b.width/2+.09)*s,-.04,.07,.10,S)
      for(const u of to-from>6?[from+.12,to-.12]:[from+.12]){
       const l=along?b.x+way*u:b.x+off,m=along?b.z+off:b.z+way*u,d=level(u)
       box(l,d-.02,m,.11,.10,.11,Y,scene,0,round);tube(l,d+.045,m,.055,.04,.055,red)
      }
     }else if(!b.legs){
      const off=(b.width/2+.05)*s;range=70
      part(from,to,off,.10,.045,.022,S)
      range=30;for(let k=0,n=Math.max(1,Math.round((to-from)/1.6));k<=n;k++){const u=from+.03+k*(to-from-.06)/n;part(u-.015,u+.015,off-.012*s,.02,.16,.012,D)}
     }
    }
    from=Math.max(from,h)
   }
  }
  // Sheet tray below the lines that cross work places and walkways.
  if(!b.legs&&b.frame===scene&&Math.min(b.y,b.end)>3&&b.width<1&&L>3){
   range=120
   part(.12,L-.12,0,-.235,.012,b.width+.10,0xaab1b6)
   for(const s of sides)part(.12,L-.12,(b.width/2+.05)*s,-.20,.07,.012,0xaab1b6)
  }
 }
 range=keep;enter(frame)
}
const clamp01=v=>Math.max(0,Math.min(1,v))
// Mesh panel between two heights, across x or along z.
function panel(x,z,len,from,to,turned=false){
 const old=range,h=to-from;range=110
 const bar=(u,y,l,t)=>turned?box(x,y,z+u,.03,t,l,Y):box(x+u,y,z,l,t,.03,Y)
 for(const e of sides){bar(0,e<0?from+.015:to-.015,len,.03);bar(e*(len/2-.015),(from+to)/2,.03,h)}
 box(x,(from+to)/2,z,len-.04,h-.04,.004,B,scene,0,cube,wireMat,0,turned?PI/2:0)
 range=old
}
// Guard around a carton lift. 'front' is the side with the opening at belt height.
function guard(x,z,w,d,front,open=true){
 for(const s of sides)panel(x+s*(w/2+.19),z,d+.26,.10,2.3,true)
 panel(x,z-front*(d/2+.13),w+.38,.10,2.3)
 if(open){
  const f=z+front*(d/2+.13);panel(x,f,w+.38,1.52,2.3)
  // Light curtain at the opening tells a carton from an arm.
  for(const s of sides){box(x+s*(w/2+.13),1.19,f,.05,.62,.05,Y);box(x+s*(w/2+.103),1.19,f,.008,.56,.022,K)}
 }
 range=60;sign('⚠',x-w/2-.206,1.75,z,.17,.15,scene,-PI/2,'#ffd400','#15191f');sign('⚠',x+w/2+.206,1.75,z,.17,.15,scene,PI/2,'#ffd400','#15191f');range=300
}
function vertical(x,z,y,width=.95,zDepth=.85,sideEntry=0){
 const carriage=group(x,0,z)
 for(let s of sides){
  // Open on one side, or with 2 on both.
  const open=s===sideEntry||sideEntry===2,offset=open?(sideEntry===1?1:-1)*(zDepth/2+.14):0
  box(x+s*(width+.12)/2,y/2,z+offset,.084,y,.131,S)
  box(x+s*(width+.12)/2,y/2,z+.084+offset,.047,y,.044,D)
  if(!open)box(s*(width/2-.017),.057,0,.041,.212,zDepth,D,carriage)
 }
 box(0,-.06,0,width,.12,zDepth,Y,carriage)
 box(x,y,z,width+.27,.096,.227,D)
 solid(x,z,width+.19,zDepth)
 return carriage
}
// WE 07-09. The pallet and the empty tote travel on different levels.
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
 for(const s of sides)panel(x,z+s*.92,1.86,.10,2.35)
 // Mesh on the ends as well. Only the floor line has an opening, watched by a light
 // curtain that is muted while a pallet passes.
 panel(x+.93,z,1.84,.10,2.35,true)
 if(bottom<1){
  panel(x-.93,z,1.84,2.05,2.35,true)
  for(const s of sides){
   box(x-.93,1.02,z+s*.86,.075,2.04,.075,Y);box(x-.93,1.22,z+s*.815,.05,1.2,.016,K);box(x-.93,.012,z+s*.86,.18,.024,.18,D)
   for(let j=0;j<3;j++)glow(x-.93,.8+j*.42,z+s*.805,.022,.03,.004,0xff3021)
   box(x-1.25,.62,z+s*.80,.04,1.24,.04,S);box(x-1.25,1.2,z+s*.765,.05,.09,.04,K)
  }
 }else panel(x-.93,z,1.84,.10,2.35,true)
 solid(x,z,1.92,1.9)
 return bed
}
// Telescopic conveyor: a fixed base ends in front of the dock leveller, three nested
// booms reach into the vehicle. Nothing stands on the leveller, so it can move and the
// door can close once the booms are in. Parcels ride on three nested belt booms. Pallets
// are too heavy for those: one driven roller frame on castors rolls into the vehicle.
function telescope(s,z,from,y,w,{belt=true,out=s>0,seam=false}={}){
 const floor=.09,stop=76.72,ends=belt?[79.9,83.05,86.2]:[86.2],high=y>.6,old=range
 const depth=high?.36:.17,len=stop-from,mid=(from+stop)/2
 const at=(u,h,v,l,hh,ww,c,geo=cube,m)=>box(s*u,h,z+v,l,hh,ww,c,scene,0,geo,m)
 // Base with side panels, vents, feet and the drive.
 for(const e of sides){
  const v=e*(w/2+.13)
  at(mid,y-.02-depth/2,v,len,depth,.05,Y);at(mid,y+.012,v,len,.03,.075,0x3b4349)
  if(high){
   at(mid,(y-depth)/2+.03,v-e*.03,len-.34,y-depth-.10,.035,0x59646b)
   for(let k=0;k<3;k++)at(from+.7+k*(len-1.4)/2,.32,v-e*.008,.42,.20,.012,K)
  }
  for(let u=from+.2;u<stop;u+=(len-.4)/2-.001){at(u,(y-depth)/2,v,.10,y-depth,.10,D);at(u,.012,v+e*.03,.20,.024,.20,S)}
 }
 at(mid,y-depth+.02,0,len,.05,w+.2,D)
 if(high)at(from+.62,.36,0,.62,.34,.46,0x42617d,round)
 // Rails and running surface of the base and of every boom.
 const run=(a,b,k)=>{
  const width=w-.045*k
  range=300
  if(belt){
   at((a+b)/2,y-.012,0,b-a,.028,width-.02,0x23282b)
   for(const u of [a+.05,b-.05])tube(s*u,y-.047,z,.094,width-.02,.094,k?0x2d3337:S,scene,0,PI/2)
  }else{
   range=32
   const n=Math.round((b-a)/.124)
   for(let j=0;j<n;j++)tube(s*(a+(j+.5)*(b-a)/n),y-.0455,z,.091,width,.091,S,scene,0,PI/2)
  }
  range=300
 }
 run(from,stop,0)
 if(seam)ends.length=0
 let start=stop
 ends.forEach((end,k)=>{
  const side=w/2+.088-.024*k,h=depth-(high?.055:.02)*(k+1),back=start-.45
  run(start+.012,end,k+1)
  for(const e of sides){
   // Cover strip between the running surface and the side plate.
   const inner=(w-.045*(k+1))/2-.012,outer=side-.015
   at((start+end)/2,y-.034,e*(inner+outer)/2,end-start-.02,.016,outer-inner,0x8b9498)
   at((back+end)/2,y-.028-h/2,e*side,end-back,h,.034,k%2?0xe4e7e6:0xc9cfd0)
   at((back+end)/2,y-.028-h*.5,e*(side+.0185),end-back-.2,.03,.006,0x7f898e)
   at(start+.035,y-.03-h/2,e*(side+.022),.07,h+.04,.03,K)
  }
  at((back+end)/2,y-.05-h*.72,0,end-back,.055,w*.5,D)
  for(let u=start+.5;u<end;u+=.9)at(u,y-.05-h*.72,0,.05,.05,w+.07,D)
  // Rollers for pallets carry the load on castors that run on the vehicle floor.
  if(!belt)for(const e of sides)for(let u=80.9;u<end;u+=1.75){
   const top=y-.028-h,v=e*(w/2-.05)
   if(top-floor>.14)at(u,(top+floor+.10)/2,v,.07,top-floor-.10,.07,D)
   tube(s*u,floor+.055,z+v,.11,.05,.11,K,scene,0,PI/2)
  }
  start=end
 })
 // Front: rubber bumper, lamps for the dark vehicle, control strips and stop buttons.
 const tip=seam?stop:ends[ends.length-1],under=y-.05-(high?.09:.03)
 if(!seam){at(tip+.035,under,0,.07,high?.15:.09,w*.94,K,round);at(tip+.073,under,0,.008,.05,w*.9,Y)}
 for(const e of sides){
  const v=e*(w/2+.075)
  if(high&&!seam){
   at(tip-.24,y-.13,v,.42,.13,.05,K,round);tube(s*(tip-.12),y-.12,z+v+e*.035,.055,.03,.055,red,scene,0,PI/2)
   for(const [u,c] of [[.24,0x23a35a],[.32,0xe8ecea]])tube(s*(tip-u),y-.12,z+v+e*.03,.035,.02,.035,c,scene,0,PI/2)
   glow(s*(tip+.04),y-.15,z+e*(w/2-.09),.03,.05,.11,0xfff6dc)
  }
  for(let k=0;k<4;k++)at(stop-.10-k*.16,y-.02-depth/2,e*(w/2+.157),.075,depth-.01,.006,K)
 }
 // Operator box at the wall side of the base.
 const cx=from+.35,cz=w/2+.36
 at(cx,.62,cz,.07,1.24,.07,S);at(cx,.012,cz,.24,.024,.24,D);at(cx,1.34,cz,.26,.36,.16,0xd7dbda,round)
 tube(s*cx,1.43,z+cz+.09,.075,.05,.075,red,scene,0,PI/2);for(const [d,c] of [[-.06,0x23a35a],[.06,0x2b5fae]])tube(s*(cx+d),1.29,z+cz+.085,.04,.03,.04,c,scene,0,PI/2)
 solid(s*cx,z+cz,.26,.2)
 if(high)for(const e of sides)sign((belt?'TELESKOP':out?'BELADESYSTEM':'ENTLADESYSTEM')+'  ·  Quetschgefahr',s*(mid-.2),y-.02-depth/2,z+e*(w/2+.158),1.5,.15,scene,e>0?0:PI,'#ffe000','#15191f')
 // The belt joint shows that the belt runs at the speed of the goods.
 if(belt&&seam){
  const joint=group(0,y+.0028,z);box(0,0,0,.035,.0016,w-.17,0x59636a,joint)
  fleetUpdates.push(t=>{const p=F.mod(t*F.speed,tip-from-.3);joint.position.x=s*(out?from+.15+p:tip-.15-p)})
 }
 range=old
 solid(s*(from+tip)/2,z,tip-from,w+.31)
}
function receivingCell(k){
 const z=F.dockZ(k),a=F.inlet(k),x=F.fillX
 routeBed(.687*-1+F.liftIn,z,-76.9,z,F.lowIn,F.lowIn,1.34,true)
 routeBed(F.liftIn+.687,z,F.liftOut-.687,z,F.H,F.H,1.235,true)
 const up=dockLift(F.liftIn,z,F.lowIn,F.H),out=dockLift(F.liftOut,z,F.H,F.bridgeY)
 const head=group(),slider=group(),beam=group()
 // Suction cups on four bars, one for each column of the block. The bars slide apart on two rails.
 const bars=[0,1,2,3].map(()=>{const b=group(0,0,0,head);box(0,.122,0,.05,.032,.34,K,b);for(const r of sides)for(const e of sides)tube(0,.094,r*.0935+e*.045,.05,.025,.05,K,b);return b})
 for(const s of sides)box(0,.150,s*.12,.61,.024,.03,S,head)
 for(let s of sides){
   const v=x+s*1.269
   for(const e of [z-.96,a+.97]){
     box(v,2.787,e,.128,5.574,.132,S)
     box(v,.499,e,.161,.997,.157,Y);box(v,.008,e,.27,.016,.27,D)
     box(v,5.478,e,.196,.23,.184,D)
   }
   box(v,5.331,z+.828,.133,.124,3.758,S)
   box(v,5.404,z+.828,.068,.036,3.731,K)
   box(s*1.26,.024,0,.215,.125,.256,Y,beam)
   box(0,0,s*.103,.26,.113,.06,S,slider)
   tube(s*.081,.528,0,.021,.687,.021,S,head)
 }
 box(0,.013,0,2.52,.109,.136,D,beam)
 box(0,.181,0,.221,.291,.194,Y,slider,0,round)
 tube(0,-.15,0,.081,.412,.081,D,slider)
 tube(0,.534,0,.05,.687,.05,S,head)
 box(0,.176,0,.36,.03,.30,B,head)
 const display=lineMonitor('WARENEINGANG   /   WE 0'+(k+7))
 const sx=x+1.342
 box(sx,4.352,a+.994,1.17,.721,.087,D);displayBack(sx,4.352,a+.95,1.17,.721,-1)
 plane(display.tex,sx,4.352,a+1.04,1.106,.622)
 sign('UMPACKEN   /   WE 0'+(k+7),x-.41,5.681,a+.995,2.63,.397)
 box(x-.41,5.681,a+.966,2.637,.397,.048,D)
 for(const s of sides)box(x-.41+s*1.016,5.692,a+.619,.054,.051,.737,D)
 inspection(-63.93,a,F.H)
 routeBed(F.splitX,a,-61.6,a,F.H)
 for(let j=0;j<5;j++)box(F.splitX+j*.192,F.H-.011,a,.073,.036,.701,Y)
 sign('WE 0'+(k+7),F.splitX,4.46,a-.689,.884,.253)
 const base=F.supplyBase(k)
 fleetUpdates.push(t=>{
   ;[up.position.y,out.position.y]=F.supplyLifts(k,t)
   const [hx,hy,hz,spread]=F.decanter(k,t)
   head.position.set(hx,hy,hz);slider.position.set(hx,5.009,hz);beam.position.set(x,5.188,hz)
   bars.forEach((b,c)=>b.position.x=(c-1.5)*spread)
   const n=Math.floor((t-base)/F.fillBeat),m=F.mod(n,F.blocks)
   display.draw('Behälter befüllen',['Mischpalette   '+(10000+3*Math.floor(n/F.blocks)+k),'Umgepackt     '+(m+1)*F.perTote+' / '+F.palletSize,'Leerpalette   →   PAL 0'+(k+1)])
 })
 return {head,bars,up,out}
}
const decanters=[0,1,2].map(receivingCell)
routeBed(F.splitX,-5,F.splitX,F.inlet(0),F.H)
routeBed(-61.6,F.inlet(2),-61.6,-58.5,F.H)
routeBed(-61.6,-58.5,aisles.at(-1)+.5,-58.5,F.H)
routeBed(-61.6,-5,-61.6,18.3,4.85)
routeBed(-61.6,-5,-62.21,-5,4.85)
routeBed(-62.21,-5,-62.21-F.returnRamp,-5,4.85,F.H)
routeBed(-62.21-F.returnRamp,-5,F.splitX,-5,F.H)
inspection(-72.05,-5,F.H)
sign('RÜCKLAUF   →   WE 07 – 09',-71.045,5.093,-4.464,3.273,.468)
for(const s of sides)box(-71.045+1.27*s,10.986,-4.549,.034,11.63,.034,D)
for(let j=0;j<3;j++)routeBed(F.liftOut+.689,F.dockZ(j),F.bridgeX,F.dockZ(j),F.bridgeY,F.bridgeY,1.37)
routeBed(F.bridgeX,F.dockZ(0),F.bridgeX,F.bridgeZ,F.bridgeY,F.bridgeY,1.37)
routeBed(F.bridgeX,F.bridgeZ,50.15,F.bridgeZ,F.bridgeY,F.bridgeY,1.37)
for(const x of F.cells)routeBed(x+2.15,F.bridgeZ,x+2.15,42.05,F.bridgeY,F.bridgeY,1.37)
routeBed(-61.6,18.3,stations.at(-1)+1.7,18.3,4.85)
for(let x of aisles)routeBed(x,-58.5,x,-57.52,F.H)
routeBed(-46,24.2,F.liftX(F.lanes-1)+.5,24.2,F.H)
routeBed(-46,24.2,-46,27,F.H)
routeBed(-46,27,6,27,F.H)
routeBed(-16.33,47.8,62,47.8,F.H)
// Spur to the cross-belt sorter in the south annex: through the fire wall and down to the belt behind it.
routeBed(F.southX,47.8,F.southX,gapZ[0],F.H)
routeBed(F.southX,gapZ[1],F.southX,wallZ-.35,F.H,highY)
routeBed(62,47.8,62,F.chuteZ.at(-1)-.485,F.H)
// Cartons for the put-to-light wall: up in a gentle slope, over the packing lines, through the fire wall to the lift behind it.
for(const [a,b,y,e] of [[27,27+climb[0],F.H,F.H],[27+climb[0],27+climb[1],F.H,upY],[27+climb[1],gapZ[0],upY,upY],[gapZ[1],crossFrom+liftAt-.60,upY,upY]])routeBed(F.crossX,a,F.crossX,b,y,e)
// The label is read once on the fixed line, behind the last packing line and before the first outlet.
inspection(readX,47.8,F.H)
for(let z of [25,45]){
 routeBed(62,z,62.86,z,F.H,F.H,.992)
 const foot=62.86+F.rampLength
 routeBed(62.86,z,foot,z,F.H,.94,.992,true)
 // Belt on the incline, rollers alone would not hold a parcel at this angle.
 box((62.86+foot)/2,(F.H+.94)/2-.002,z,Math.hypot(F.rampLength,F.H-.94),.008,.984,0x23282b,scene,Math.atan2(.94-F.H,F.rampLength))
 telescope(1,z,foot,.94,.992,{seam:true})
}
routeBed(31.36,35,76.9,35,.36,.36,1.34,true)
for(let x of [35,52,71]){for(let s of sides)box(x,1.063,35+s*.811,.083,2.126,.083,S);box(x,2.126,35,.141,.116,1.74,Y)}
for(let [i,x] of stations.entries()){
 const a=F.liftX(i)
 const out=vertical(a,20.86,4.289,.735,.649,1)
 const empty=vertical(x+1.19,19.68,5.51,.82,.743,2)
 for(let j=-3;j<=3;j++)tube(j*.11,-.02,0,.045,.52,.045,S,empty,0,PI/2)
 panel(a,21.225,.94,1.50,2.35);panel(a-.52,20.86,.72,.10,2.35,true);panel(x+1.19,20.17,1.06,1.85,2.35)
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
  // Only an empty tote goes up. The part-used ones roll straight across the platform to the way back.
  const up=k=>F.picked(i,n-k)===F.perTote-1;empty.position.y=1.21+(up(0)?F.emptyLift(q)-1.21-3.64*ease(q,34.58,37.54):0)+(up(1)?3.64*(1-ease(q+12,34.58,37.54)):0)
 })
}
for(let [k,x] of F.packs.entries()){
 const lower=vertical(x,28.53,4.213,.95,.65),upper=vertical(x,46.45,4.24,.95,.65)
 guard(x,28.53,.95,.65,1);guard(x,46.45,.95,.65,-1)
 routeBed(x,27,x,28.205,F.H)
 routeBed(x,46.775,x,47.8,F.H)
 fleetUpdates.push(t=>{
  const [a,b]=F.packingHeights(t+F.phase(k)-F.packTime(k),k)
  lower.position.y=a
  upper.position.y=b
 })
}
// Strapping machine at the end of the palletising line: an arch around the load,
// a head on top that welds the band and a lance that passes it through the pallet.
const strapping=(()=>{
 const x=F.strapX,z=35,arch=0x3d6f9e
 for(const s of sides){
  box(x,1.02,z+s*.93,.46,2.04,.26,W);box(x,.12,z+s*.93,.50,.24,.30,D)
  box(x,1.02,z+s*.785,.09,1.72,.035,K);box(x+.235,1.35,z+s*.93,.012,.9,.16,Y)
  solid(x,z+s*.93,.5,.3)
 }
 box(x,2.10,z,.46,.26,2.12,W);box(x,1.955,z,.09,.035,1.6,K);box(x,.235,z,.09,.03,1.6,K)
 sign('UMREIFUNG',x-.236,2.10,z,.9,.15,scene,-PI/2,'#232730','#fafbfb');sign('UMREIFUNG',x+.236,2.10,z,.9,.15,scene,PI/2,'#232730','#fafbfb')
 // Band reel, control box, start curtain.
 tube(x+.02,.62,z-1.42,.62,.16,.62,0x1f6b46,scene,0,PI/2);tube(x+.02,.62,z-1.42,.68,.02,.68,S,scene,0,PI/2);tube(x+.02,.62,z-1.51,.68,.02,.68,S,scene,0,PI/2)
 box(x+.02,.31,z-1.60,.08,.62,.08,S);box(x+.02,.03,z-1.52,.6,.06,.5,D);solid(x+.02,z-1.47,.68,.4)
 box(x-.1,1.35,z+1.22,.34,.46,.16,0xd7dad9,scene,0,round);tube(x-.18,1.42,z+1.31,.075,.05,.075,red,scene,0,PI/2);box(x-.04,1.42,z+1.305,.12,.09,.01,0x163a4a)
 box(x-.1,.56,z+1.22,.06,1.12,.06,S)
 lamp(x+.1,2.30,z+.8)
 const head=group(x,1.62,z),lance=group(x,.45,z)
 box(0,.12,0,.26,.24,.42,arch,head,0,round);box(0,-.02,0,.10,.05,.2,K,head);for(const s of sides)tube(0,.30,s*.14,.035,.5,.035,S,head)
 box(0,0,0,.05,.02,1.1,S,lance)
 shadow(x,z,1.8,3.2)
 const state=new Map()
 // Position of the running weld, taken from the pallet that stands in the arch.
 fleetUpdates.push(t=>{
  let press=0,push=0
  for(const [j,cell] of F.cells.entries()){
   const q=F.mod(t-F.loadEpoch(j)-10,F.palletBeat)
   for(let n=0;n<2;n++){
    const s=q-(F.strapped(cell,n)-1.5)
    state.set(cell+'/'+n,s>1.5||s<0)
    if(s>=0&&s<F.strapTime){press=Math.max(press,ease(s,0,.6)-ease(s,1.9,2.5));push=Math.max(push,ease(s,.3,.8)-ease(s,1.2,1.7))}
   }
  }
  head.position.y=1.62-(1.0435-F.stackHeight)*press;lance.position.z=z-1.15*(1-push)
 })
 return {sealed:(t,cell,n)=>state.get(cell+'/'+n)}
})()
for(let [j,x] of F.cells.entries()){
 const i=3+j*4,drop=vertical(x-2.15,46.24,4.24)
 guard(x-2.15,46.24,.95,.85,-1,false)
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
   const phase=F.mod(t-F.loadEpoch(j),F.palletBeat)
   receiver.position.y=F.bridgeY-(F.bridgeY-.36)*(ease(phase,0,6)-ease(phase,11,18))
 })
 fleetUpdates.push(t=>{
  const q=F.cellTask(i,t+F.phase(i)-F.sortTime(i)).age
  drop.position.y=F.H-(F.H-.815)*(ease(q,1.15,3.22)-ease(q,5.7,8.12))
 })
 for(let m=0;m<F.pallets;m++){
  const p=group();pallet(0,0,0,0,p)
  const straps=F.strapAt.map(s=>{const b=group(0,0,0,p);bands(box,b,s,F.stackHeight);return b})
  fleetUpdates.push(t=>{
   const elapsed=t+F.phase(i)-F.gripTime(i)
   const pose=F.palletCarrier(x,elapsed,m)
   p.visible=!!pose
   if(pose){p.position.set(...pose);straps.forEach((b,n)=>b.visible=pose[0]>F.strapX-F.strapAt[n]+.01||Math.abs(pose[0]-F.strapX+F.strapAt[n])<.011&&strapping.sealed(t,x,n))}
  })
 }
}
// Reuse rendering slots only after their shipment has left the trailer.
// The job key (lane, cycle) is unique, even across display-buffer wraparound.
const orders=[],carriers=[],inactiveBin={visible:false}
// What is put somewhere else in one go may come into sight from anywhere, so it does not rest in this picture.
function leap(g,x,y,z){const p=g.position;if(g.looseAt!==undefined&&Math.abs(p.x-x)+Math.abs(p.y-y)+Math.abs(p.z-z)>.4)loose.idle[g.looseAt]=loose.rest[g.looseAt]=0}
// Thousands of articles wait out of sight. They call when they show up, nobody has to ask them in every picture.
function rise(g){if(g.looseAt!==undefined)loose.mute[g.looseAt]=0}
function place(g,p){
 leap(g,p[0],p[1],p[2])
 g.position.set(p[0],p[1],p[2])
 g.rotation.set(p[3]||0,p[4]||0,p[5]||0,'YXZ')
}
// Physical totes are shared by successive orders. Only their contents change.
for(let slot=0;slot<F.toteCount;slot++){
  const bin=group()
  bin.userData.number=1001+slot
  carriers.push(bin)
  // Moulded carrier with a raised insert, separate from its contents. The stop in front holds the row when it is tilted.
  box(0,.018,0,.677,.036,.476,K,bin)
  box(0,(F.insert+.036)/2,0,.628,F.insert-.036,.433,0x444c55,bin)
  box(0,F.insert+.012,.212,.60,.024,.012,0x697178,bin)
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
// Articles of the pick stations. All fill the same envelope of 142 x 152 x 186 mm: both
// hands clamp them at x = +-71 mm and the suction cups land on the flat top.
function article(p,k){
 const tone=[0x219581,0x354c70,0xd87532,0x60767f,0xa83a32,0xd9b23a,0x6a5a92,0xe4e2da][(k*3+(k>>3))%8],kind=k%8,keep=range
 // Labels, lids and latches are drawn from close by only.
 const near=(...a)=>{range=22;box(...a);range=keep},label=(y,z,w,h)=>near(0,y,z,w,h,.003,W,p,0,cube,labelMat)
 if(kind===1){
  // Tin with a folded rim and a paper band.
  tube(0,0,0,.140,.148,.140,0xc3c9cb,p);tube(0,-.004,0,.142,.100,.142,tone,p);range=15;for(const e of sides)tube(0,e*.071,0,.142,.008,.142,0x9aa2a5,p);range=keep;label(0,.0705,.05,.045)
 }else if(kind===2){
  // Tool case with latches and a handle.
  box(0,-.004,0,.142,.140,.186,tone,p,0,round);near(0,.010,0,.1425,.006,.187,K,p);for(const e of sides)near(e*.040,.016,.093,.022,.030,.006,0xc7cdd0,p);near(0,.071,0,.040,.010,.100,K,p);label(-.036,.0935,.07,.035)
 }else if(kind===3){
  // Canister with screw cap.
  box(0,-.010,0,.142,.132,.186,tone,p,0,round);range=15;tube(0,.064,.045,.050,.024,.050,K,p);range=keep;near(0,.066,-.030,.030,.018,.090,tone,p);label(-.012,.0935,.09,.07)
 }else if(kind===4){
  // Two flat cartons banded together.
  for(const e of sides){box(0,e*.038,0,.142,.074,.186,e>0?0xe9e6dc:tone,p,0,cube,paperMat);near(0,e*.038,.0935,.10,.026,.002,e>0?tone:0xf2efe6,p)}near(0,0,0,.143,.153,.016,0x2c6fae,p)
 }else if(kind===5){
  // White carton with a coloured sleeve.
  box(0,0,0,.140,.150,.186,0xeeeeea,p,0,cube,paperMat);box(0,0,-.02,.142,.152,.085,tone,p,0,cube,paperMat);label(-.02,.0935,.10,.04)
 }else if(kind===6){
  // Shrink-wrapped pack of six.
  for(let a=0;a<2;a++)for(let b=0;b<3;b++){tube(-.0355+a*.071,-.006,-.062+b*.062,.066,.140,.060,b%2?0xdfe8ea:tone,p);range=15;tube(-.0355+a*.071,.070,-.062+b*.062,.030,.012,.030,0x2f5f8c,p);range=keep}box(0,-.03,0,.142,.060,.186,0xb9cdd4,p,0,round)
 }else{
  box(0,0,0,.142,.152,.186,tone,p,0,cube,kind?paperMat:paint);near(0,.077,0,.103,.005,.089,W,p,0,cube,labelMat);label(-.022,.093,.112,.028)
 }
}
range=60
const articles=buildArticles({group,article,place,leap,rise}),nothing={visible:false}
range=300
for(let i=0;i<F.lanes;i++){
 for(let slot=0;slot<F.poolSize;slot++){
  // A slot serves the same line of the pattern every time, so only the last line of an order needs a carton.
  if(!F.lineItem(i,slot).terminal){orders.push({i,slot,bin:inactiveBin,sku:nothing,cart:nothing,lid:nothing,tag:nothing});continue}
  const cart=group(),lid=group(),tag=group();tag.no=labelOf(i,slot)
  carcass(0,0,0,cart)
  for(const s of sides){
    box(s*.272,-.020,0,.0055,.041,.379,0xbc8b57,lid);box(0,-.020,s*.187,.538,.041,.0055,0xc59260,lid)
  }
  box(0,.004,0,.55,F.capTop,.379,0xdcb886,lid)
  box(0,.0007,0,.16,.0014,.133,W,tag,0,cube,labelMat)
  const row={i,slot,bin:inactiveBin,sku:nothing,cart,lid,tag}
  orders.push(row)
 }
}
// Cartons for which the cross-belt sorter has no room stay in the hall: their orders go another way from now on.
let turned=stays.news
function turnAway(){
 turned=stays.news;const o=tracked,away=(o?.south||o?.cross)&&stays.has(o.id);let t=o?.end
 // The same objects go on: whoever follows one of these orders keeps it.
 for(const {o:q} of orders)if(q)Object.assign(q,F.order(q.i,q.n))
 if(!away)return
 o.path.length=Math.ceil((t-o.start)/.35);Object.assign(o,F.order(o.i,o.n));o.parts=o.parts.map(p=>F.order(p.i,p.n));for(;t<o.end;t+=.35){const [x,,z]=F.articlePose(o,t);o.path.push([x,z])}
}
function updateOrders(t){
 if(stays.news!==turned)turnAway()
 const queues=F.packs.map(()=>[]),loads=F.cells.map(()=>[])
 const magazines=F.packs.map(()=>[]),active=[]
 articles.begin(t)
 for(const r of orders){
  const {i,slot,cart,lid,tag}=r
  const n=slot+F.poolSize*Math.floor(((t+F.phase(i)-F.startAt(i))/12-slot)/F.poolSize)
  if(!r.o||n!==r.o.n){r.o=F.order(i,n);r.sku=articles.of(r.o)}
  const o=r.o,q=transferAge(o,t)
  r.age=q
  const bin=r.bin=q>=o.from&&q<o.until?carriers[F.toteID(i,n)]:inactiveBin
  // One rendering slot owns the physical carton for every line of this order.
  cart.visible=o.terminal&&q>=o.cartStart&&q<o.end
  const seal=r.seal=q-o.packAt-o.ticket.delay
  lid.visible=tag.visible=false
  if(o.terminal&&q<o.end){
    if(seal<F.capPickup)magazines[i%F.lines].push(r)
    if(seal>=7.32&&seal<11.31)active[i%F.lines]=r
  }
  // Most totes stand in the rack. As long as one has not left its place, nothing is worked out for it.
  if(bin.visible){const still=q<o.fetch?q>=o.put:q>=o.laid&&!F.drained(o);if(still&&bin.still===o)articles.rest(o,q);else{place(bin,F.totePose(o,q));bin.updateMatrix();articles.ride(o,q,bin)}bin.still=still?o:null}
  if(q>=F.pickTime&&q<o.end)articles.hold(r.sku,F.articlePose(o,q))
  if(cart.visible){
   const pose=F.cartonPose(o,q)
   place(cart,pose)
   if(q>=o.packAt&&seal<22.8)queues[i%F.lines].push(r)
   if(o.pallet&&q>=o.sortAt&&q<o.loadedAt+10)loads[Math.floor(i/F.lines)].push(r)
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
 putWall.combine.hold((o,p)=>{const g=articles.of(o);if(articles.free(g))articles.hold(g,F.above(p,.095,o.offset))})
 articles.end()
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
   display.draw(placed===F.perPallet?'Palette voll':current?'Übernahme':'Bereit',['WA 10     /     Palette','Belegt     '+placed+' / '+F.perPallet,current?current.o.id:''])
 })
 updateBoards(t)
}


// Observation mode only changes the camera. Selecting a job never resets the plant.
let tracked=null,follow=false,rate=1,paused=false,previousView=null,returnView=false,rideBot=false
const statusBox=document.querySelector('#shipment'),phaseLabel=document.querySelector('#phase'),meter=document.querySelector('#progress'),pin=document.querySelector('#pin')
const holdButton=document.querySelector('#hold'),speedButton=document.querySelector('#speed')
const routeLabel=document.querySelector('#route'),simLabel=document.querySelector('#simTime')
const subject=new T.Vector3(),ndc=new T.Vector3()
const again=document.querySelector('#again')
// These lines are set in every picture. The page hears of it only when they really change.
if(globalThis.Node)for(const id of ['zone','place','bill','unit','phase','route','simTime','yielding']){
 const e=document.querySelector('#'+id),{get,set}=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');let said
 if(e)Object.defineProperty(e,'textContent',{configurable:true,get(){return get.call(e)},set(t){if(t!==said)set.call(e,said=t)}})
}
const swap=document.querySelector('#swap'),toastBox=document.querySelector('#toast'),haltBox=document.querySelector('#halt')
let swapNow,toastTimer
function swapText(text){
 text=label(text);if(text===swapNow)return
 swapNow=swap.textContent=text;swap.hidden=!text
}
swap.onclick=()=>onkeydown({code:freight?'KeyJ':'KeyB'})
document.querySelector('#leave').onclick=()=>stopWatch()
function toast(text){
 clearTimeout(toastTimer);toastBox.textContent=text;toastBox.hidden=false
 toastTimer=setTimeout(()=>toastBox.hidden=true,4000)
}
const none=()=>toast('Zurzeit kein passender Auftrag. Bitte gleich nochmals versuchen.')
// One button serves three moments: waiting (time lapse), a released camera, and
// the end of an order, where following on means the next one.
let ended=false,before=0
const waits=()=>!!freight?.waiting&&follow
function goOn(){
 if(waits()){if(before){rate=before;before=0}else{before=rate;rate=8}return}
 if(!ended)return guideCamera(!follow)
 if(freight)observeFreight(freight.source);else watch(1)
}
again.onclick=goOn
function showAgain(){
 if(before&&!waits()){rate=before;before=0}
 const text=waits()?before?'Normales Tempo':'Zeitraffer 8×':ended?'Nächsten Auftrag verfolgen':'Kamera folgen'
 if(again.now!==text)again.textContent=again.now=text
 again.hidden=follow&&!waits()
}
// How long until the next order is due in one of the aisles that matter.
function dueIn(manual){
 const lanes=inventory.lanes.filter(l=>l.manual===manual)
 if(lanes.some(l=>l.queue.length))return 'Auftrag ist erteilt und läuft an'
 const s=Math.max(0,Math.min(...lanes.map(l=>l.next))-inventory.time)
 return 'Nächster Auftrag in '+(s<55?Math.max(5,Math.ceil(s/5)*5)+' s':'ca. '+Math.max(1,Math.round(s/60))+' min')
}
function guideCamera(enable){
 if(ride?.on)ride.drop()
 if(enable===follow)return
 if(enable){
   previousView={eye:cam.position.clone(),yaw,pitch,deck,bridge}
   if(document.pointerLockElement)document.exitPointerLock()
 }else{
   cam.position.copy(previousView.eye)
   yaw=previousView.yaw;pitch=previousView.pitch;deck=previousView.deck;bridge=previousView.bridge
 }
 keys={};drag=false;follow=enable;hud.classList.toggle("following",enable)
}
const chips=[0,1,2].map(j=>document.querySelector('#item'+j))
// Freight observation never moves the stock clock. The selected object
// survives empty return and case dispatch independently of the camera.
let freight=null
function observeFreight(mode){
 const source=mode
 const t=inventory.time
 if(mode==='shipping'){
   if(tracked)stopWatch()
   // First the gate where something is being loaded. The same key again shows the other one.
   const {docks}=inventory,busy=docks.find(d=>gate(d.active,t).bridge===1&&d.active.loaded<d.active.booked),dock=freight?.dock?docks[1-docks.indexOf(freight.dock)]:busy||docks[0]
   freight={mode,source,dock,u:Array.from(inventory.units).find(o=>o.trip===dock.active)||inventory.units.values().next().value}
   statusBox.hidden=false;hud.hidden=false;setPlan(false);guideCamera(true)
   document.querySelector('#start').textContent=label('T   Verfolgung beenden')
   return
 }
 let dock=mode==='truck'||mode==='container'||mode==='wrap'||mode==='yard'?mode:null
 const manual=dock==='container'
 if(dock)mode='pallet'
 if(dock==='yard')inventory.yard.call(t)
 const pool=Array.from(inventory.units).filter(u=>dock?u.l.manual===manual&&!u.returned&&(dock!=='truck'||!u.rma):mode==='pallet'?!u.l.manual&&!u.delivered:mode==='case'?u.l.manual&&!u.delivered:!!u.order&&!u.delivered)
 const cost=u=>{
   if(dock==='wrap')return u.out===undefined?u.state==='get'?120:300:t-u.out<Stock.wrapCut?Math.abs(t-u.out-Stock.wrapStart-6):250
   if(dock)return u.state==='input'?Math.abs(t-u.start-(manual?11:6)):300+(u.out===undefined?140:Math.abs(t-u.out-150))
   if(mode==='order')return isFinite(u.sent)?Math.abs(u.sent-t-8):180+Math.abs(t-(u.buffer??t+60))
   if(mode==='pallet')return u.l.crane?.u===u?Math.abs(u.l.crane.lift-t):u.state==='input'?25:u.state==='stock'?60:40
   return u.out===undefined?u.state==='get'?80:240:Math.abs(t-u.out-Stock.pickAt-6)
 }
 pool.sort((a,b)=>cost(a)-cost(b))
 const u=(dock==='yard'&&inventory.yard.load)||pool.find(u=>u!==freight?.u)||pool[0]
 if(!u)return none()
 if(tracked)stopWatch()
 const waiting=dock==='yard'?(!inventory.yard.load?'yard':null):dock==='wrap'?(u.out===undefined||t-u.out>=Stock.wrapCut?'wrap':null):dock?u.state!=='input'?dock:null:mode!=='order'&&u.state==='stock'?mode:null
 freight={u,mode,source,part:0,waiting}
 statusBox.hidden=false;hud.hidden=false;setPlan(false);guideCamera(true)
 document.querySelector('#start').textContent=label('T   Verfolgung beenden')
}
// In the yard the camera stands on the side that the other lorry does not hide.
const yardSide=dock=>dock===inventory.docks[0]?-1:1
// Behind the goods it passes between the posts of the scan arch. Further out one of them would hide the goods.
const archSide=.55
function shippingView(t){
 ended=false
 const station=freight.dock,f=station.active,g=gate(f,t)
 let nearest=f.cursor,selected
 for(const u of inventory.units)if(u.trip===f&&!u.delivered&&u.go<=t){
   for(let j=0;j<(u.l.manual?4:1);j++){
     const [x,,z]=u.l.manual?Stock.casePose(u,t,j):Stock.palletPose(u,t)
     if(Math.abs(z-station.z)<.1&&x>68&&x<nearest){nearest=x;selected=u}
   }
 }
 if(follow){
   const z=station.z
   if(g.d>0||t>=f.close+2){
     const x=88.44+Math.min(g.d,13)
     cam.position.set(Math.min(100.5,x-1.15),5.812,z+14.258*yardSide(station))
     cam.lookAt(x,1.19,z)
   }else if(g.bridge<1||!selected){
     cam.position.set(76.69,2.247,z+.49)
     cam.lookAt(83,1.48,z)
   }else{
     const x=T.MathUtils.clamp(nearest-3.821,65.43,85.18)
     cam.position.set(x,2.269,z+archSide)
     cam.lookAt(nearest,1.48,z)
   }
   document.querySelector('#zone').textContent='Halle A    /    '+station.name
   document.querySelector('#place').textContent='LKW-Verladung'
 }
 document.querySelector('#bill').textContent=station.name+'   /   TOUR '+String(f.number).padStart(4,'0')
 phaseLabel.textContent=g.bridge===1&&selected?'Verladung · '+selected.order.id:station.halt?'Tor gesperrt':g.state
 routeLabel.textContent=f.loaded+' von '+f.booked+' Ladeeinheiten verladen    ·    '+f.orders+' Aufträge'
 document.querySelector('#unit').textContent=station.departures+(station.departures===1?' Tour':' Touren')+' abgefahren    ·    '+station.orders+' Aufträge ausgefahren'
 meter.style.width=100*f.loaded/Math.max(1,f.booked)+'%'
 swapText('')
 pin.hidden=true;chips.forEach(el=>el.hidden=true)
}
// The observed goods live in the frame of the pallet building, so the camera is
// taken there for the calculation and brought back afterwards.
function focusFreight(){
 cam.position.z-=NORTH;leaving=false
 chaseFreight()
 cam.position.z+=NORTH;subject.z+=NORTH
 ndc.copy(subject).project(cam)
 pin.hidden=pinned||plan||ndc.z< -1||ndc.z>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1
 pin.style.left=((ndc.x+1)*50)+'%';pin.style.top=((1-ndc.y)*50)+'%'
 if(leaving)guideCamera(false)
}
let pinned=false,leaving=false
const pickEnd=Stock.pickAt+25
function chaseFreight(){
 pinned=true
 const t=inventory.time
 if(freight.mode==='shipping')return shippingView(t)
 const idle=freight.waiting==='pallet'||freight.waiting==='case'
 if(idle){
   // The camera looks at a stored load until the next order picks one.
   const manual=freight.waiting==='case',next=Array.from(inventory.units).find(u=>u.l.manual===manual&&!u.delivered&&u.state!=='stock'&&(!manual||u.state!=='input'&&u.state!=='put'&&(u.out===undefined||t-u.out<Stock.packAt)))
   if(next||freight.u.state!=='stock'){freight.u=freight.u.state!=='stock'?freight.u:next;freight.waiting=null}
 }else if(freight.waiting){
   const manual=freight.waiting==='container'
   const wrap=freight.waiting==='wrap'
   const yard=freight.waiting==='yard'
   const next=yard?inventory.yard.load:inventory.lanes.find(l=>l.manual===manual&&(wrap?l.output&&t-l.output.out<Stock.wrapCut:l.incoming&&!l.incoming.rma))
   if(!next){
     const l=freight.u.l
     subject.set(-72,1,l.z-2.25)
     if(follow){cam.position.set(-68,2.419,l.z+1.394);cam.lookAt(-76,1.183,l.z-2.25)}
     if(wrap&&follow){subject.set(Stock.wrapperX,1.312,l.z+2.25);cam.position.set(45.671,2.461,l.z+5.118);cam.lookAt(subject)}
     document.querySelector('#bill').textContent=wrap?'H01 – H03  /  Folienwickler':manual?'WE 04 – 06  /  Containerentladung':'WE 01 – 03  /  LKW'
     phaseLabel.textContent=wrap?'Warten auf Vollpalette':manual?'Warten auf Leerpalette':'Warten auf Nachschubauftrag'
     if(follow){
       document.querySelector('#zone').textContent=yard?'Westhof   /   R01':wrap?'Halle A   /   H01 – H03':'Halle A   /   Wareneingang'
       document.querySelector('#place').textContent=yard?'Retouren':wrap?'Folienwickler':manual?'Containerentladung':'LKW-Entladung'
     }
     routeLabel.textContent=yard?'Die Kamera folgt automatisch':dueIn(manual)
     document.querySelector('#unit').textContent=yard?'':'Die Kamera folgt automatisch'
     swapText('')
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
 const l=u.l,p=Stock.palletPose(u,t),j=mode==='order'?3:part,out=u.dock||inventory.docks[+l.manual]
 const item=mode!=='pallet'&&l.manual
 const done=mode==='pallet'&&l.manual?u.returned:u.trip?t>=u.trip.gone:u.delivered
 const a=item?Stock.casePose(u,t,j,p):p
 const [x,y,z]=a
 subject.set(x,y+(item?.16:mode==='pallet'&&l.manual&&t>u.out+Stock.pickAt+16?.08:l.manual?.32:.65),z)
 if(follow&&!done){
   if(u.rma&&t-u.start<returnTimes.end){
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
   }else if(!l.manual&&!u.rma&&u.state==='input'&&t-u.start<Stock.forkClear){
     // From the free side: first into the open lorry, then along with the turning truck.
     const v=T.MathUtils.smoothstep(x,-79,-76.4);cam.position.set(-74.6+v*2.3,2.3+v*.35,l.z-2.25-1.9-v*1.9)
   }else if(!l.manual&&t>=u.out+Stock.wrapStart-6&&t<u.out+Stock.wrapCut+1.5){
     cam.position.set(45.793,2.312,l.z+4.784)
   }else if(l.manual&&t>=u.out&&t<u.out+Stock.packAt&&(item||t<u.out+pickEnd)){
     const a=Stock.worker(u,t)
     cam.position.set(a.x+2.37,2.279,l.z+4.974)
     if(t-u.out<Stock.pickAt&&x<a.x-3.8)cam.position.set(x+2.35,2.497,l.z+5.511)
     else if(t>=u.out+pickEnd)cam.position.x+=1.197
   }else if(mode==='pallet'&&l.manual&&t>u.out+pickEnd){
     cam.position.set(Math.max(-78.43,x-1.811),1.291,z+1.39)
   }else if(x>=76&&u.trip){
     if(t>=u.trip.close)cam.position.set(90.583+Math.min(12,gate(u.trip,t).d*.62),5.742,out.z+14.35*yardSide(out))
     else cam.position.set(Math.max(73.11,x-3.41),2.345,z+archSide)
   }else if(Math.abs(x)>76)cam.position.set(Math.sign(x)*78.34,2.394,z+.93)
   else cam.position.set(x+2.313,y+2.063,z+2.281)
   if(item&&t>=u.out+Stock.pickAt&&t<u.out+Stock.packAt){
     const a=Stock.worker(u,t)
     cam.lookAt(a.x+(t>=u.out+pickEnd?1.22:0),1.095,l.z+3.401)
   }else cam.lookAt(subject)
 }
 const label=mode==='pallet'?'Palette':mode==='case'?'Artikel':'Auftrag'
 if(follow){
   document.querySelector('#zone').textContent='Halle A    /    '+l.name
   document.querySelector('#place').textContent=u.rma&&t-u.start<returnTimes.end?'R01 · Retouren':l.manual?'Schmalganglager':'SSI Exyz'
 }
 document.querySelector('#bill').textContent=label+'   /   '+u.carrier+'   /   '+(u.order?.id||u.restock||'Bestand')
 const empty=mode==='pallet'&&l.manual&&t>u.out+Stock.pickAt+22.4
 phaseLabel.textContent=done?'Ziel erreicht':u.trip&&!empty&&t>=u.sent?(t>=u.trip.close?gate(u.trip,t).state:'Verladen · Tour '+u.trip.number):empty?'Leerpalette → Containerentladung':item&&t>=u.go?'Sammelstrecke → '+out.name:Stock.status(u,t)
 const count=l.slots.filter(s=>s.u?.state==='stock'&&s.u.sku===u.sku).length
 routeLabel.textContent=(u.rma?'R01':'WE 0'+(1+l.i))+'   →   '+l.name+'   →   '+(empty?'WE 0'+(l.i+1):out.name)+'     ·     '+l.queue.length+' Aufträge offen'
 document.querySelector('#unit').textContent=u.code+'   ·   '+count+' PL verfügbar   ·   '+(l.incoming?.restock||'Kein offener Nachschub')
 if(u.trip&&!empty&&t>=u.go)document.querySelector('#unit').textContent=out.name+'   ·   Tour '+u.trip.number+'   ·   '+u.trip.loaded+' / '+u.trip.booked+' Ladeeinheiten'
 swapText(l.manual?'J   Artikel wechseln':'')
 for(let n=0;n<3;n++){
   const el=chips[n]
   el.hidden=false;el.disabled=n===1&&!l.manual||n===2&&!u.order
   el.textContent=['Palette',l.manual?'Artikel '+(part+1)+' / 4':'Vollpalette','Auftrag'][n]
   el.classList.toggle('selected',n===['pallet','case','order'].indexOf(mode));el.classList.toggle('done',false)
   el.title='Ansicht wechseln'
 }
 meter.style.width=(done?100:u.state==='input'?12:u.state==='put'?26:u.state==='stock'?38:u.state==='get'?51:t<u.go?72:91)+'%'
 if(freight.waiting){
   phaseLabel.textContent=l.manual?'Warten auf Kommissionierauftrag':'Warten auf Auslagerung';routeLabel.textContent=dueIn(l.manual)
   document.querySelector('#unit').textContent='Die Kamera folgt automatisch'
 }
 ended=done;pinned=done;leaving=done&&follow
}
function selectLoad(o){
 rideBot=false
 freight=null
 returnView=false
 tracked=o
 document.querySelector("#start").textContent=label("T   Verfolgung beenden");statusBox.hidden=false
 hud.hidden=false;setPlan(false);guideCamera(true)
 document.querySelector('#bill').textContent=tracked.id+'   /   APS '+num(tracked.i+1)+'   /   '+tracked.count+' Artikel'
 tracked.parts=Array.from({length:o.count},(_,j)=>F.order(o.i,o.first+j))
 const path=[]
 for(let t=tracked.start;t<tracked.end;t+=.35){
  const [x,,z]=F.articlePose(tracked,t);path.push([x,z])
 }
 if(o.south)for(let s=joinS;s<overHall.long;s++)path.push(overHall.at(s))
 if(o.cross){for(let s=0;s<wallEnd;s++){const [x,,z]=toWall(s,0);path.push([x,z])}for(let s=wallJoin;s<overHall.long;s++)path.push(overHall.at(s))}
 tracked.path=path
 tracked.back=[]
 for(let t=F.releaseTime;t<tracked.until;t+=.25){
  const [x,,z]=F.totePose(tracked,t);tracked.back.push([x,z])
 }
}
function watch(route=0){
 // Only switch observation targets. Never seek or rewind the plant clock.
 if(route===6){
   const r=orders.filter(r=>r.bin.visible&&r.age>=F.releaseTime&&F.drained(r.o))
     .sort((a,b)=>Math.abs(a.age-F.splitAt(a.i)+2)-Math.abs(b.age-F.splitAt(b.i)+2))[0]
   if(r){selectLoad(r.o);returnView=true}else none()
   return
 }
 if(route===5){
   const running=orders.filter(r=>r.cart.visible&&r.seal<9.5&&r.age>r.o.packAt)
   const score=r=>Math.abs(6.9-r.seal)+(r.o.id===tracked?.id?5:0)
   running.sort((a,b)=>score(a)-score(b))
   if(running.length)selectLoad(running[0].o);else none()
   return
 }
 if(route===4){
   const age=r=>transit.vehicles[r.o.bot].clock-r.o.at+r.o.trip.lead
   const ready=orders.filter(r=>r.o&&age(r)>-2.8&&age(r)<.29)
   ready.sort((a,b)=>Math.abs(age(a)+.55)-Math.abs(age(b)+.55))
   if(ready.length){selectLoad(ready[0].o);rideBot=true}else none()
   return
 }
 const atPick=route===3
 const candidates=orders.filter(({o,age})=>o&&(atPick?
    o.count>1&&age>=14&&age<26:
    !o.picked&&age>=o.start&&age<o.from-3&&(!route||(route===1?o.pallet:!o.pallet))))
 // The article is repacked soon and picked on the first visit of its tote. Others would lie in the Flexi for up to half an hour.
 const score=({o,age})=>atPick?Math.abs(24-age)+o.part*3-(o.count-2)*2+(o.id===tracked?.id?30:0):
    Math.abs(o.from-age-20)+.3*(o.end-age)+o.part*2-o.count
 candidates.sort((a,b)=>score(a)-score(b))
 if(candidates.length)selectLoad(candidates[0].o);else none()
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
  const state=t<part.start?'Avisiert':t<part.put?'Zulauf':t<part.fetch?'Im Fach':t<part.trip.combed?'Transport':t<26?'An der APS':t<F.dropTime?'Im Griff':!done?'Abwurf':t<part.end||part.south||part.cross?'Im Karton':part.chute>=0?'Auf Rutsche '+(part.chute+1):'Verladen'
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
 guideCamera(false);tracked=null;returnView=false
 document.querySelector("#start").textContent=label("T   Auftrag verfolgen");statusBox.hidden=true;pin.hidden=true
}
function focusLoad(){
 const o=tracked,t=transferAge(o,fleetTime)
 // Seconds since the retrieval lift took the tote, and when the bot arrives at the station.
 const r=o.trip,robotTime=transit.vehicles[o.bot].clock-o.at+r.lead,f=t+r.lead,land=r.there+F.takes
 if(rideBot&&(robotTime>land+6||returnView))rideBot=false
 if(returnView&&t>=o.until){
   const next=F.nextJob(o),row=orders[next.i*F.poolSize+F.mod(next.n,F.poolSize)]
   if(row.o.n===next.n&&row.sku.visible){selectLoad(row.o);focusLoad();return}
   returnView=false
 }
 // On the way back from a pick station the tote is watched. An article that was not taken yet is still in it.
 const early=o.picked&&t<o.from?F.previousJob(o):null,job=early??o,s=t+o.at-job.at
 const empty=returnView&&t>=F.releaseTime||early&&s>=F.releaseTime
 const [x,y,z]=returnView&&t>=F.releaseTime?F.totePose(o,t):(o.south||o.cross)&&t>=o.end&&wayOf(o).order===o?wayOf(o).at:F.articlePose(o,Math.min(t,o.end))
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
   if(robotTime>=land-1.74){
     const wide=ease(robotTime,land+1.06,land+2.54)
     cam.position.set(o.sx+1.676+1.575*wide,1.032+1.611*wide,Math.min(10.245,subject.z-1.229))
     cam.lookAt(o.sx+.789*wide,.525,Math.min(11.42,subject.z)+1.228*wide)
     return
   }
 }
 if(empty){
  const way=job.trip,ax=-53.2+5.6*job.goal
  if(s<31.22)eye=[job.sx+.14,2.537,18.117]
  else if(!F.drained(job)){
   // Down the way back, with the second bot, over the storage lift and with the shuttle into the rack.
   if(s<way.up)eye=[x+1.5,y+1.15,z-2.2]
   else if(s<way.down)eye=[x+1.9,1.62,z+1.9]
   else if(s<way.shelved-F.storeLead)eye=[x+1.25,1.72,z+2.3]
   else if(s<way.shelved)eye=[ax+F.storeX+.5,Math.max(1.6,y+.7),F.front+2.5]
   else eye=[ax-.39,levelHeight(F.levels[F.mod(job.into,4)])+.414,z+1.171-.936*ease(x-ax,0,1.35)]
  }
  else if(s>job.until-3.3)eye=[F.fillX+1.101,5.207,F.inlet(way.exit)+1.219]
  else if(x< -77.4)eye=[-77.11,2.17,z+.84]
  else if(s<34.5)eye=[x-1.91,y+1.53,z-1.45]
  // The track runs just below the floor of the control room, the camera stays under it too.
  else eye=[x+1.403,y+mix(1.332,.27,ease(x,-26.5,-22.7)),z-2.06]
 }else if(!o.picked&&t<o.from+.74&&t+o.at>o.receipt+F.leaveAt+15){
  eye=[F.fillX+1.11,5.194,F.inlet(o.dock)+1.286]
  aim=subject.clone().lerp(new T.Vector3(F.fillX,4.02,F.dockZ(o.dock)+.81),.64)
 }else if(!o.picked&&t<r.filled+F.toRear(r.gate,o.aisle)){
  if(x< -78)eye=[Math.min(x+2.7,-77.55),2.25,z-.55]
  else if(z< -56.5)eye=[x+1.53,y+1.7,-61.31]
  else eye=[x+1.86,y+1.48,z+2.33]
 }else if(!o.picked&&f+F.turnTime*r.turns<F.turn(o.aisle,o.stored).got)eye=[x+.91,Math.max(y+1.38,5.83),-58.22]
 else if(f< -1.4)eye=[o.x-.39,o.top+.414,z+1.171-.936*ease(x-o.x,0,1.35)]
 else if(f<3.42)eye=[o.x+1.24,y+1.01,z+2.66]
 else if(f<6.46)eye=[o.x-1.68,.804,z+1.09]
 else if(f<land-1.73)eye=[x-1.9,1.5,z-1.9]
 else if(f<land+2.6)eye=[o.sx+1.43,.932,10.445]
 else if(t<F.enterTime+.04)eye=[x+1.76,y+1.181,z-2.512]
 else if(t<23.97)eye=[o.sx-.98,2.511,z-1.675]
 else if(t<29.93+o.lag){
   eye=[o.sx+1.56,2.079,21.626]
   aim=subject.clone().lerp(new T.Vector3(o.sx+.349,1.324,20.879),.76)
 }
 else if(t<35.23+o.lag)eye=[o.sx-2.736,y+1.277,21.456]
 else if(t<o.packAt){
   // Below the control room the camera stays under its floor.
   const out=ease(z,21.4,22.8);eye=[x-1.5,y+mix(.85,1.7,out),z+1.1]
 }
 else if(t<o.packAt+22.8+o.ticket.delay){
   const window=ease(z,32.6,35.9)-ease(z,36.25,37.99)
   eye=[mix(x-1.6,o.pack+1.337,window),mix(y+1.64,1.606,window),z+mix(.799,-.887,window)]
   aim=subject.clone().lerp(new T.Vector3(o.pack-.285,1.436,36),window)
 }
 else if(t<o.sortAt)eye=[x-1.9,y+.95,z+1.9]
 else if(o.pallet&&t<o.loadedAt+4.5)eye=t<o.gripAt-.21?[x+1.827,y+1.45,z+.882]:[o.cell-2.404,3.792,42.054]
 else if(x>=77)eye=[78.79,1.982,z+.68]
 else if(o.pallet)eye=[x-1.7,y+1.6,z+1.05]
 else eye=[x-1.726,y+1.305,z+1.644]
 cam.position.set(...eye);cam.lookAt(aim)
}
function showProgress(){
 showAgain()
 if(haltBox.now!==paused){haltBox.now=paused;haltBox.hidden=!paused;haltBox.textContent=touched?'Anlage angehalten':'Anlage angehalten · Leertaste: weiter'}
 if(!freight)ended=!!tracked&&transferAge(tracked,fleetTime)>=tracked.end
 simLabel.textContent=paused?'Pause':transit.backpressure?'Rückstau':rate+'×'
 if(holdButton.now!==paused){holdButton.now=paused;holdButton.textContent=paused?'▶':'II';holdButton.setAttribute?.('aria-pressed',String(paused));holdButton.setAttribute?.('aria-label',paused?'Weiter':'Pause')}
 if(speedButton.now!==rate)speedButton.textContent=(speedButton.now=rate)+'×'
 const stopLabel=document.querySelector('#yielding')
 const id=follow||deck?-1:transit.vehicles.findIndex(a=>a.blocked)
 stopLabel.hidden=id<0
 if(id>=0)stopLabel.textContent='FastBot '+(201+id)+'  ·  '+(transit.backpressure?'Übergabe blockiert':transit.vehicles[id].rate<.01?'Wartet auf freien Weg':'Bremst')
 if(freight)return
 if(!tracked)return
 const o=tracked,t=transferAge(o,fleetTime),finished=t>=o.end
 // Counted from the repacking. Before that the article may have waited for minutes on its pallet or in the tote.
 const from=Math.max(o.start,o.from-24)-12*o.part,progress=F.clamp((t-from)/(o.end-from))
 paintParts(o)
 const empty=returnView&&t>=F.releaseTime
 phaseLabel.textContent=empty?F.returnPhase(o,t):finished?o.south||o.cross?wayOf(o).word(o):o.chute>=0?'An Tourenrutsche '+(o.chute+1)+' übergeben · WA 08':'Verladung abgeschlossen':F.milestone(o,t)
 if(rideBot){
   const f=transit.vehicles[o.bot].clock-o.at+o.trip.lead,land=o.trip.there+F.takes
   phaseLabel.textContent='FastBot '+(201+o.bot)+' · '+(f<3.35?'Einfahrbogen':f<F.takes?'Übernahme':f<land-.7?'Transport':f<land+.8?'Abgabe':'Wendet zum Rückgabeband')
 }
 swapText(returnView?'B   Artikel':t<o.until?'B   Behälterrücklauf':'')
 meter.style.width=progress*100+'%'
 const gate=o.chute>=0?'08':o.south||o.cross?parcelDocks[parcelTours[(o.cross?wallTour:tourOf)(o)].dock].name.slice(3):o.door===25?'09':o.door===35?'10':'11'
 routeLabel.textContent='WE 0'+(7+o.dock)+'   →   '+(o.cross?'F1 / F2':'Pack '+num(1+o.i%F.lines))+'   →   WA '+gate+'    ·    '+Math.floor(progress*100)+' %'
 if(follow){
  document.querySelector('#zone').textContent='Auftragsverfolgung'
  document.querySelector('#place').textContent=empty?F.drained(o)?'Leerbehälter':'Angebrochener Behälter':finished?'Versand':t<F.pickTime?'Lagerbehälter':t<F.releaseTime?'Artikelübergabe':o.pallet&&t>o.gripAt+3.5?'Versandpalette':'Versandkarton'
 }
 const returnStatus=t<F.releaseTime?'':t<(F.drained(o)?o.until:o.laid)?'   ·   Behälter im Rücklauf':F.drained(o)?'   ·   Behälter wiederbefüllt':'   ·   Behälter zurück im Flexi'
 const left=F.perTote-1-o.picked
 const unit=t<F.pickTime?'Behälter B-'+o.unit:t<F.releaseTime?'Artikel '+o.article:'Karton K'+o.id.slice(2)
 document.querySelector('#unit').textContent=empty?'Behälter B-'+o.unit+(left?'   ·   Rest '+left+' × Artikel '+o.article:'   ·   nächster Artikel '+F.nextJob(o).article):t<o.from&&!o.picked?'Palette WE 0'+(7+o.dock)+'   ·   Pos. '+(o.unitIndex+1)+' / '+F.palletSize+'   →   B-'+o.unit:unit+(returnView?left?'   ·   Rücklauf ab Pick':'   ·   Leergut ab Pick':returnStatus)
 if(empty){
   routeLabel.textContent='APS '+num(o.i+1)+(left?'   →   FastBot '+(201+o.escort)+'   →   Flexi A'+num(o.goal+1):'   →   Leerkontrolle   →   WE 0'+(7+o.trip.exit)+'   →   Flexi')
   meter.style.width=100*F.clamp((t-F.releaseTime)/((left?o.laid:o.until)-F.releaseTime))+'%'
 }
 if(follow&&t<o.from)document.querySelector('#place').textContent=o.picked?'Angebrochener Behälter':'Wareneingang'
 ndc.copy(subject).project(cam)
 pin.hidden=finished||plan||ndc.z< -1||ndc.z>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1
 pin.style.left=((ndc.x+1)*50)+'%';pin.style.top=((1-ndc.y)*50)+'%'
 if(finished&&t>=o.end+4)guideCamera(false)
}
function flowMap(){
 if(freight?.mode==='shipping'){map.fillStyle='#ffdc18';map.fillRect(60,freight.dock.z+NORTH-1.129,34,2.258);return}
 if(freight){
   const {l}=freight.u,end=(freight.u.dock||inventory.docks[+l.manual]).z
   map.strokeStyle='#53ebd6';map.lineWidth=1.23;map.beginPath()
   const pickX=l.manual?Stock.pickX(freight.u):38
   for(const [x,z] of [...(freight.u.rma?[[-80,RMA],[-67.75,RMA],[-67.75,l.z-2.25]]:[[-80,l.z-2.25]]),[-52,l.z-2.25],[-52,l.z],[26,l.z],[26,l.z+2.25],[pickX,l.z+2.25],[pickX,Stock.stageZ(l)],[60,Stock.stageZ(l)],[60,end],[80,end]])map.lineTo(x,z+NORTH)
   if(l.manual){
     map.stroke();map.strokeStyle='#ffcf1f';map.beginPath()
     map.moveTo(pickX,l.z+2.25+NORTH);map.lineTo(-70,l.z+2.25+NORTH);map.lineTo(-70,l.z-2.25+NORTH)
   }
   map.stroke();map.beginPath();map.arc(subject.x,subject.z,2.3,0,2*PI);map.fillStyle='#ffdd44';map.fill()
   return
 }
 if(!tracked)return
 map.lineWidth=.68;map.strokeStyle='#5cf2dd';map.beginPath()
 tracked.path.forEach(([x,z],i)=>i?map.lineTo(x,z):map.moveTo(x,z));map.stroke()
 const t=fleetTime-tracked.at
 if(tracked.back&&t>=F.releaseTime&&t<tracked.until){
    map.strokeStyle='#ffe910';map.beginPath()
    tracked.back.forEach(([x,z],i)=>i?map.lineTo(x,z):map.moveTo(x,z));map.stroke()
    const [x,,z]=F.totePose(tracked,t)
    map.beginPath();map.arc(x,z,1.42,0,2*PI);map.fillStyle='#ffe910';map.fill()
 }
 map.beginPath();map.arc(subject.x,subject.z,2.05,0,2*PI);map.fillStyle='#23fcd4';map.fill()
}

daylight(wireMat)
// Floor paint wears off where wheels run and gets dusty at the walls.
finishOf.set(marking,{slope:.02,rough:.10,dust:0,bevel:0});daylight(marking);marking.transparent=true;marking.depthWrite=false
{const first=marking.onBeforeCompile;marking.onBeforeCompile=s=>{first(s);s.uniforms.traffic={value:traffic}
 s.fragmentShader='uniform sampler2D traffic;\n'+noiseGLSL+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 f=hallPos.xz;vec3 used=texture2D(traffic,vec2((f.x+80.)/160.,(f.y+164.)/${hall.length.toFixed(1)})).rgb;
  float chip=.55*vnoise(f*9.)+.45*vnoise(f*31.),load=clamp(.10+.75*used.r+.9*used.b,0.,1.);
  float inside=1.-step(79.95,abs(f.x));
  diffuseColor.a=1.-inside*(.10+.85*smoothstep(1.02-.62*load,1.12-.50*load,chip+.35*load));
  outgoingLight*=1.-inside*(.10+.22*load+.10*vnoise(f*1.7));
  #include <opaque_fragment>`)}}
{const first=wireMat.onBeforeCompile;wireMat.onBeforeCompile=s=>{first(s)
 s.vertexShader='varying vec2 wireAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwireAt=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));')
 s.fragmentShader='varying vec2 wireAt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 cell=wireAt/vec2(.065,.105),rate=fwidth(cell),fill=.0046/vec2(.065,.105);
  vec2 broad=clamp(fill,rate,vec2(.5)),soft=rate*1.2,near=1.-abs(fract(cell)*2.-1.);
  vec2 wires=smoothstep(broad+soft,broad-soft,near)*clamp(fill/broad,0.,1.);
  wires=mix(wires,fill,clamp(rate*2.-1.,0.,1.));
  diffuseColor.a=1.-(1.-wires.x)*(1.-wires.y);
  #include <opaque_fragment>`)}}
polished.add(slab.material)
for(const m of [slab.material,paint,fabric,goods.material,palletWood,steel,binMat,paperMat,stackMat,timber,labelMat,casing,tyre,enamel,stripeMat])daylight(m)
atlasOf.set(labelMat,[4,8,8])
// Slope, roughness spread, tiles per metre, dust: how each material was made.
for(const [m,f] of [[slab.material,{slope:.03,rough:.10,dust:0,bevel:0}],[paint,{slope:.045,rough:.14,tiles:3.3,dust:.30,coated:1}],[steel,{slope:.055,rough:.12,tiles:4,brushed:1,dust:.25,coated:1}],
 [palletWood,{slope:.20,rough:.10,tiles:2.6,dust:.35,brushed:1}],[timber,{slope:.06,rough:.12,dust:.08,brushed:1}],[paperMat,{slope:.08,rough:.08,tiles:2,dust:.22}],[fabric,{slope:.12,rough:.02,tiles:14,dust:0,bevel:0}],[goods.material,{slope:.07,rough:.10,tiles:2,dust:.14,bevel:0}],[stackMat,{slope:.08,rough:.08,tiles:2,dust:.22}],[binMat,{slope:.13,rough:.16,tiles:5,dust:.20}],
 [labelMat,{slope:.03,rough:.10,dust:0,bevel:0}],[casing,{slope:.09,rough:.12,tiles:5,dust:.18}],[enamel,{slope:.025,rough:.10,dust:.15}],[tyre,{slope:.22,rough:.12,tiles:6,dust:.45}],[stripeMat,{slope:.05,rough:.12}]])finishOf.set(m,f)
finishes({traffic,noise:noiseGLSL,slab:slab.material,steel,paperMat,timber,palletWood,casing,binMat,paint,tyre})
const inventory=new Stock.Inventory()
// Before the yard is drawn: it adds the tractor units and side guards to these two lorries.
openDock(75,-1,false,'S18');openDock(85,-1,false,'S19')
openDock(95,-1,false,'S20',true)
//@step 66 Palettenlager
early(...workforce[0].model.draw,...[slab.material,wireMat,marking].map(m=>new T.InstancedMesh(cube,m,1)))
enter(north)
const nightlights=buildNightlights({texture,scene})
const wing=buildWing(inventory,{rigs,nightlights,goods,texture,telescope,stackMat,T,scene:north,sky:skyNow,daylight,employee,box,tube,glow,group,fence,rail,pallet,carton,line,solid,sign,logoPlate,openDock,yardMirror,displayBack,truck,routeBed,plane,lineMonitor,shadow,post,range:v=>range=v,
 D,W,Y,K,S,B,red,round,cube,paint,paperMat,labelMat,rand})
// What is built from here on keeps its random details, however many numbers the pallet hall has drawn.
seed=916078162
enter(scene)
//@step 78 Leitstand
early(...(stage?.cast()??[]))
enter(loft)
const room=buildControlRoom({T,scene:loft,daylight,box,tube,glow,group,plane,sign,solid,shadow,employee,texture,round,cube,cyl,paint,timber,K,D,W,S,Y,red,boards:control.boards,dashboards,annexScreen,sides,rand})
enter(scene)
//@step 86 Aussenbereich
early(...(stage?.cast()??[]))
// The west windows are dressed from outside; after dark the hall shines through them.
const hallView=texture(1024,128,(u,w,h)=>{
 const g=u.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8f8d86');g.addColorStop(.45,'#c9c3b4');g.addColorStop(1,'#a59f92');u.fillStyle=g;u.fillRect(0,0,w,h)
 // Roof girders and bracing against the lit ceiling, then lamps in rows, then rack tops.
 u.strokeStyle='#5d6063';u.lineWidth=3;for(let i=0;i<=8;i++){const x=i*128;u.beginPath();u.moveTo(x,0);u.lineTo(x,h);u.stroke();u.lineWidth=1.5;for(let j=0;j<4;j++){u.beginPath();u.moveTo(x+j*32,j%2?8:34);u.lineTo(x+j*32+32,j%2?34:8);u.stroke()}u.lineWidth=3}
 u.fillStyle='#5d6063';u.fillRect(0,5,w,4);u.fillRect(0,33,w,4)
 u.fillStyle='#fffdf4';for(let r=0;r<3;r++)for(let i=0;i<14+r*8;i++){const s=1-r*.27;u.fillRect((i+.3)*w/(14+r*8),44+r*9,34*s,3.4*s)}
 for(let i=0;i<46;i++){const a=Math.sin(i*91.7)*43758.5,q=a-Math.floor(a);u.fillStyle=['#75736c','#8a7f55','#6c7680','#8d8779'][i%4];u.fillRect(i*w/46,h*(.70+.18*q),w/46-3,h)}
})
hallView.wrapS=T.RepeatWrapping;hallView.repeat.set((hall.length-1)/52,1)
const nightGlow=new T.Mesh(new T.PlaneGeometry(hall.length-1,3.3),new T.MeshBasicMaterial({map:hallView,color:new T.Color(1.75,1.64,1.42)})),officeGlow=new T.MeshBasicMaterial({color:new T.Color(1.05,.98,.84)})
nightGlow.rotation.y=-PI/2;nightGlow.position.set(-80.343,11.82,hall.mid);nightGlow.visible=false;scene.add(nightGlow)
{
 const east=new T.Mesh(nightGlow.geometry,nightGlow.material);east.rotation.y=PI;east.position.set(0,0,-160.68);nightGlow.add(east)
 const g=new T.PlaneGeometry(1.8,1.86),dim=new T.MeshBasicMaterial({color:new T.Color(.50,.44,.34)})
 for(const y of [2.2,6.1])for(let i=0;i<11;i++){if((i*7+Math.round(y))%4===1)continue
  const m=new T.Mesh(g,(i*5+Math.round(y))%3?officeGlow:dim);m.rotation.y=PI;m.position.set(241.7+i*2+NORTH-hall.mid,y-11.82,144.53-80.343);nightGlow.add(m)}
}
for(const s of sides)for(let z=-160;z<=60;z+=20){
 box(s*80.95,8.98,z,.62,.10,.10,D);box(s*81.28,8.86,z,.36,.13,.62,D,scene,s*.35,round);glow(s*81.27,8.785,z,.27,.02,.52,0xfff4de)
}
// Light scattered by the night air around every lamp of the yard.
const halos=(()=>{
 const p=[];for(const s of sides)for(let z=-160;z<=60;z+=20)p.push(s*81.3,8.76,z)
 for(const x of [-114.18,-135.68])for(const z of [-236,-202,-143,-102,-57,-12,27])for(const s of sides)p.push(x,9.86,z+s*1.157)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const map=texture(64,64,u=>{const g=u.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,236,204,1)');g.addColorStop(.12,'rgba(255,230,190,.42)');g.addColorStop(.4,'rgba(255,226,184,.10)');g.addColorStop(1,'rgba(255,226,184,0)');u.fillStyle=g;u.fillRect(0,0,64,64)})
 const m=new T.Points(g,new T.PointsMaterial({map,size:5.2,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.visible=false;m.layers.set(0);scene.add(m);return m
})()
const weather=buildWeather();post3d.veil=weather
const lightButton=document.querySelector('#light'),lightLabel=name=>{if(lightButton)lightButton.innerHTML='. &nbsp; Licht: '+name}
if(lightButton)lightButton.onclick=()=>onkeydown({code:'Period'})
const landscape=buildLandscape({scene,daylight,box,tube,cube,paint,S,D,K,W,pots:room.pots})
//@step 90 Nebenflächen
early(...(stage?.cast()??[]))
buildSupport({goods,gates,steel,exitPanel,packs:F.packs,T,daylight,scene,box,tube,glow,group,plane,sign,logoPlate,solid,shadow,line,post,fence,pallet,carton,tote,truck,robot,employee,texture,range:v=>range=v,round,cube,cyl,paint,timber,paperMat,labelMat,binMat,palletWood,K,D,W,S,Y,B,red,sides,rand})
const docks=buildDocks({F,T,scene,box,tube,glow,group,sign,pallet,carcass,employee,rigs,range:v=>range=v,cube,round,paperMat,labelMat,glass,K,D,W,S,Y,red,sides})
fleetUpdates.push(t=>docks.view(t,cam.position))
const annex=buildAnnex({F,T,scene,box,tube,glow,group,plane,sign,line,solid,shadow,openBin,pallet,truck,robot,employee,lineMonitor,texture,range:v=>range=v,round,cube,cyl,flat,softMat,paint,steel,paperMat,labelMat,binMat,K,D,W,S,Y,B,red,sides})
//@step 91 Nebenflächen
const extras=buildExtras({nightlights,goods,scene,daylight,finishOf,box,tube,glow,group,plane,sign,logoPlate,solid,shadow,line,texture,range:v=>range=v,round,cube,cyl,paint,timber,paperMat,labelMat,binMat,pallet,employee,K,D,W,S,Y,red})
const reachTruck=buildReachTruck({goods,scene,daylight,machine,box,tube,glow,group,sign,logoPlate,line,shadow,range:v=>range=v,round,cube,cyl,palletWood,pallet,employee,K,D,W,S,Y})
const mobileRacks=buildMobileRacks({box,tube,glow,group,sign,logoPlate,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,paperMat,labelMat,binMat,panel,K,D,W,S,Y})
const washer=buildWasher({T,scene,cam,steel,box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,binMat,displayBack,K,D,W,S,Y})
const baler=buildBaler({box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,paperMat,displayBack,steel,panel,K,D,W,S,Y})
const longGoods=buildLongGoods({box,tube,glow,group,sign,line,solid,shadow,fence,range:v=>range=v,round,cube,employee,texture,plane,paperMat,glass,steel,K,D,W,S,Y})
const freezer=buildFreezer({T,daylight,scene,cam,box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,paperMat,steel,K,D,W,S,Y})
const heavyLift=buildHeavyLift({T,box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,paperMat,timber:palletWood,steel,K,D,W,S,Y})
const training=buildTraining({truck,box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,employee,texture,plane,paperMat,timber:palletWood,K,D,W,S,Y})
//@step 91.5 Nebenflächen
const pickCell=buildPickCell({box,tube,glow,group,sign,logoPlate,line,solid,shadow,range:v=>range=v,round,texture,plane,employee,displayBack,daylight,K,D,W,S,Y})
const amadeus=buildAmadeus({goods,scene,daylight,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range:v=>range=v,round,texture,plane,pallet,employee,displayBack,K,D,W,S,Y})
const routeTrain=buildRouteTrain({scene,train:annex.flow.train,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range:v=>range=v,round,K,D,W,S,Y})
const pocketSorter=buildCarrier({scene,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range:v=>range=v,round,texture,plane,employee,daylight,finishOf,K,D,S,Y})
const service=buildService({scene,box,tube,glow,group,sign,line,solid,shadow,range:v=>range=v,round,cube,cyl,paint,labelMat,finishOf,employee:(p,i)=>{const z=zone;zone=0;const r=employee(p,i,undefined,true);zone=z;return r},machine,daylight,texture,plane,K,D,W,S,Y})
landscape.outdoors.push(...extras.outdoors)
buildWear({T,scene,daylight,texture,rand,NORTH})
//@step 92 Anbau Süd
early(...(stage?.cast()??[]))
buildSouth({box,tube,glow,group,sign,logoPlate,line,solid,shadow,post,texture,plane,range:v=>range=v,still:v=>cast=!v,round,K,D,W,S,Y,B,red})
const autoStore=buildAutoStore({T,scene,box,tube,glow,group,sign,line,solid,shadow,pallet,tote,range:v=>range=v,round,cube,crate,paint,binMat,paperMat,labelMat,employee,texture,plane,K,D,W,S,Y})
openDock(75,1,false,'E75',true);openDock(85,1,false,'E85',true)
//@step 92.6 Anbau Süd
const putWall=buildPutWall({T,scene,rigs,dockParts,store:autoStore.store,box,tube,glow,group,sign,solid,shadow,line,range:v=>range=v,round,cube,paint,emit,paperMat,palletWood,labelMat,employee,texture,plane,finish:m=>{daylight(m);return m},finishOf,K,D,W,S,Y,red})
// Whoever is turned away there has to be known in the hall.
putWall.wall.spur.transfer.kept=putWall.wall.combine.transfer.kept=stays
//@step 93 Anbau Süd
const toteLine=buildTotes({T,scene,belt:putWall.belt,box,tube,glow,group,sign,solid,shadow,line,fence,glass,range:v=>range=v,round,cube,paint,emit,paperMat,palletWood,texture,plane,finish:m=>{daylight(m);return m},daylight,K,D,W,S,Y,red})
openDock(95,1,false,'E95',true)
//@step 93.5 Anbau Süd
const tourLanes=buildTours({T,scene,line:toteLine.line,belt:putWall.belt,box,tube,glow,group,sign,solid,shadow,floorLine:line,fence,glass,range:v=>range=v,round,cube,paint,paperMat,palletWood,texture,plane,finish:m=>{daylight(m);return m},employee,rigs,dockParts,stackers:t=>buildStackers({daylight,box,tube,glow,group,shadow,range:v=>range=v,round,texture,plane,K,D,S,Y},t),K,D,W,S,Y,red})
const casePick=buildDepal({T,scene,line:toteLine.line,crates:toteLine.crates,colours:tourColours,belt:putWall.belt,box,tube,glow,group,sign,solid,shadow,floorLine:line,fence,glass,range:v=>range=v,round,cube,paperMat,palletWood,texture,plane,finish:m=>{daylight(m);return m},daylight,merged,rigs,dockParts,K,D,W,S,Y,red})
const empties=buildEmpties({T,scene,station:casePick.pick.back,boards:casePick.channel.parts.boards,crates:toteLine.crates,colours:tourColours,belt:putWall.belt,box,tube,glow,group,sign,solid,shadow,floorLine:line,fence,glass,range:v=>range=v,round,cube,paint,palletWood,employee,texture,plane,rigs,dockParts,K,D,S,Y,red})
const relief=buildRelief({T,scene,operators,stations,workforce,employee:(p,i,hat)=>{const z=zone;zone=hat?NORTH:0;const r=employee(p,i,undefined,!hat);zone=z;return r},group,box,tube,shadow,solid,texture,plane,range:v=>range=v,round,K,D,S,
 room:(x,z)=>!putWall.blocked(x,z)&&!blocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.28&&Math.abs(z-b)<d/2+.28),traffic:()=>{const w=putWall.wall;return [...annex.flow.movers.map(m=>[m,{fork:1.7,bot:.9,walk:.35}[m.kind]??.7]),...[...w.putters,...w.packers,w.line.operator,...w.sorter.people].map(m=>[m,.3]),[extras.clean,.9],[empties.station.truck,1.66,.6,.88]]}})
fleetUpdates.push(t=>relief.view(t,cam.position))
//@step 94 Zusammenbau
early(...(stage?.cast()??[]))
guides();transferUnits()
buildWaySigns({box,tube,sign,range:v=>range=v,round,matt:paperMat,S,Y})
assemble();goods.gather(scene)
// Only with a real renderer. The tests look at the cells themselves.
const gather=r.getContext?createGather({T,r,scene,sun,statics}):null
const modeLabel=document.querySelector('#mode')
const label=text=>document.body.classList.contains('touch')===true?text.replace(/^⇧?(F\d|[A-Z↵<.])\s+/,''):text
let deck=false,bridge=null,keys={},yaw,pitch,steps=0,drag=false
const spots=[
 [-5.6,-13.6,.03,.05], [6.7,10.8,.95,.03], [3.79,22.034,.40,-.19],
 [-62.5,-28.6,1.2,.05],[71.5,28.4,-1.10,.0],
 [31,45.6,.05,.06],[-44.5,10.8,2.1,-.1],[3,15,-2.75,.02],
 [28,9.22,1.166,-.195],[-21,37.45,-.914,.139],
 [31,70.5+NORTH,1.75,.08],[36.5,121.8+NORTH,1.05,-.05],[56.684,110.11+NORTH,-1.856,-.117],[-99.22,66.51+NORTH,-1.195,-.491],
 [26,-27.6,1.78,-.1],[59.3,-11.5,-.42,-.09],[-45.8,37.65,-2.3,-.05],[75.2,23.4,.76,-.05],
 [48.8,3.4,1.91,.08],[50.4,-28.4,1.95,-.05],[60.6,57.0,1.52,.06],[20.6,-57.8,.80,-.06],[50.05,-31.75,.03,-.16],[47.8,13.7,-2.25,-.03],[58,-48.1,.96,-.07],[-74.6,17.6,2.25,-.02],[22.7,28.5,2.33,-.04],[-59.3,18.7,-2.2,-.03],[-30.3,33.6,-2.80,.0],[-.2,51.0,2.03,-.06],
 [-10.9,91.6,-.62,.045],[-9.9,89.3,.16,-.055],[-29.6,77.8,-2.08,-.07],[38.9,67.1,-1.82,-.10],[-20.4,93.1,-2.12,-.13],[20.5,102.6,-.75,-.05],[-47.5,88.6,-.75,.14],[-42.2,99.4,1.05,-.05],
 [-61.5,89.4,2.465,-.064],[76.9,27.4,-1.32,-.06]
]
function ground(x,z){
 if(x< -80)return 4.61
// A crossover bridge, only once entered from the foot of a stair.
 if(bridge)return bridge.top*T.MathUtils.clamp((bridge.half+bridge.run-Math.abs(bridge.alongX?x-bridge.x:z-bridge.z))/bridge.run,0,1)
 if(deck&&z>10.74)return 5.612
 if(deck&&z>=8.46&&z<=10.74&&x>=-54&&x<=stairFoot+.3){
  const lower=T.MathUtils.clamp((stairFoot-x)/flight,0,1),upper=T.MathUtils.clamp((deckEnd+flight-x)/flight,0,1)
  return 2.8*(lower+upper)
 }
 if(z>21.156&&z<22.51&&stations.some(a=>Math.abs(x-a)<2.33))return .157
 return 0
}
let plan=false,helpTimer,touched=false,chilled=false
const welcome=document.querySelector('#welcome')
const hud=document.querySelector("#hud"),hint=document.querySelector("#hint")
let highView=false,closeView=false,cellView=false,gateView=false,laneView=false,depalView=false,emptyView=false
let logistics=false
function visit(i){
 guideCamera(false)
 logistics=i===7&&!logistics
 closeView=i===2&&!closeView
 cellView=i===34&&!cellView
 gateView=i===35&&!gateView
 laneView=i===36&&!laneView
 depalView=i===37&&!depalView
 emptyView=i===38&&!emptyView
 highView=i===8&&!highView
 let target=spots[i]
 if(i===19)target=routeTrain.spot()
 if(i===7&&!logistics)target=[15.72,18.44,PI,.113]
 if(i===8&&!highView)target=[-52.343,10.215,-2.048,-.234]
 if(i===34&&!cellView)target=[15.4,102.7,.52,-.02]
 if(i===35&&!gateView)target=[68,100.2,-.9,-.02]
 if(i===36&&!laneView)target=[-70,88.5,.93,-.02]
 if(i===37&&!depalView)target=[-57.2,88.5,-2.4,0]
 if(i===38&&!emptyView)target=[2.6,88.9,-2.298,-.108]
 if(i===2&&!closeView)target=[-18.097,24.551,.354,-.078]
 const [x,z,a,b]=target
 setPlan(false);bridge=null;deck=i===8||i===7
 cam.position.set(x,ground(x,z)+1.67,z);yaw=a;pitch=b;steps=0
}
visit(1)
// The guided flight counts as a followed view: robots and people take no notice of it.
let hudWas=false
let ftfShown=0,trainRide
// Beside the route train, square to its way over sixteen metres: in a bend the camera swings round gently.
const besideTrain=p=>{const [x,z]=routeTrain.at(0,trainRide),[a,b]=routeTrain.at(-8,trainRide),[u,v]=routeTrain.at(8,trainRide),h=Math.atan2(v-b,u-a),c=Math.cos(h),s=Math.sin(h),[l,,w]=p;p[0]=x+l*c-w*s;p[2]=z+l*s+w*c}
// Cues of the flight: each station is shown at work. The local stations run ahead unseen
// while the picture is dark; for the big machines the busiest one is chosen.
let shipShown=annex.flow.fork1,shuttleShown=orders[0],laneShown=inventory.lanes[0]
const ahead=(m,when)=>{for(let i=0;i<4000&&!when();i++)m.step(.05,null)}
const busiest=manual=>{const rest=l=>l.crane&&l.crane.start<inventory.time&&Stock.cranePose(l,inventory.time)[0]<17?Math.min(12,l.crane.seat-inventory.time):-9;for(let i=0;i<1500&&!inventory.lanes.some(l=>l.manual===manual&&rest(l)>9);i++)inventory.advance(.1);laneShown=inventory.lanes.filter(l=>l.manual===manual).sort((a,b)=>rest(b)-rest(a))[0]}
const rolling=(d,manual)=>{const near=()=>{const t=inventory.time,f=d.active;if(gate(f,t).door<1||gate(f,t).d||f.close<t+9)return false;for(const u of inventory.units)if(u.trip===f&&u.l.manual===manual&&u.go<=t){const x=manual?Stock.casePose(u,t,0):Stock.palletPose(u,t);if(Math.abs(x[2]-d.z)<.1&&x[0]>64&&x[0]<66)return true}return false};for(let i=0;i<4000&&!near();i++)inventory.advance(.2)}
const cues={
 cold:()=>ahead(freezer,()=>freezer.store.job?.hood===0),
 crane2:()=>ahead(heavyLift,()=>heavyLift.lift.state==='Fährt zur Waage'&&heavyLift.lift.now?.follow),
 grip:()=>ahead(pickCell,()=>pickCell.cell.held),
 press:()=>ahead(mobileRacks,()=>mobileRacks.racks.now?.press!==undefined),
 flexi(){shuttleShown=orders.filter(r=>r.age<r.o.fetch-.4).reduce((a,b)=>b.age>a.age?b:a)},
 ship(){const m=annex.flow,near=q=>q.x>64&&q.x<77.5&&q.z>-1&&q.z<21;shipShown=[m.fork1,m.handler,m.runner2,m.loader].filter(q=>q&&near(q)).sort((a,b)=>!!b.load-!!a.load)[0]??m.fork1},
 crane:()=>busiest(false),vna:()=>busiest(true),
 // The route train may stand for minutes: the supporting areas run ahead until it is well on its way with two cages or more,
 // but not back to WA 08, where the camera would pass through the frame over the chutes. In time lapse the flight stays
 // at the stop.
 train(){const A=annex.flow,t=A.train;for(let i=0;i<12000&&!(t.v>.5&&t.s>11&&t.s<t.way.len-15&&t.goal!=='W'&&t.slots.filter(s=>s.load).length>1);i++)A.step(.1,fleetTime,null);trainRide=t.way},
 pick:()=>ahead(toteLine,()=>casePick.pick.arms[0].load&&casePick.pick.places[2].state==='belegt'),
 load:()=>ahead(toteLine,()=>{const m=tourLanes.tours.cars[1];return m.held&&m.x<63&&m.x>62.5}),
 // The gripper at goods in that carries articles for the longest part of the shot, or at least fetches the next ones.
 fill(){const busy=k=>{let n=0;for(let u=.5;u<9;u+=.5){const a=F.mod(fleetTime+u-F.supplyBase(k),F.fillBeat);n+=a>F.fillBeat+F.gripped?2:+(a<3.8||a>F.fillBeat+F.gripped-1.3)}return n};gripShown=[0,1,2].reduce((a,k)=>busy(k)>busy(a)?k:a)},
 // Strapper and gate have a pallet only now and then. Neither: the robot behind the line is in the picture as well.
 line(){const P=F.palletDoor(),n={strap:0,gate:0};for(let t=fleetTime+.5;t<fleetTime+9;t+=.5){const runs=(a,b)=>F.cells.some((c,k)=>[0,1].some(j=>{const at=F.loadEpoch(k)+F.palletBeat*(Math.floor((t-F.loadEpoch(k))/F.palletBeat)-j),x=F.palletPose(c,t-at,at)[0],q=F.palletPose(c,t+.4-at,at)[0];return q>a&&q<b&&(q-x>.02||q<57.2)}));n.strap+=runs(51,59);n.gate+=runs(74,88)||/^(clos|open)ing$/.test(P.state(t).state)}
  return Math.max(n.strap,n.gate)<7?'':n.strap>=n.gate?'strap':'gate'},
 // The palletising robot that moves for the longest part of the shot: with a carton, or back for the next one.
 cell(){const busy=k=>{const i=3+4*k;let n=0;for(let u=.5;u<8;u+=.5){const q=F.cellTask(i,fleetTime+u+F.phase(i)-F.gripTime(i));n+=q.age<6}return n};cellShown=F.cells.reduce((a,_,k)=>busy(k)>busy(a)?k:a,0)},
 // A lane whose wrapper still turns for the whole shot, a pallet on its way into WA 03, the door for loose cartons at work.
 wrap(){const at=l=>{for(const u of inventory.units)if(u.l===l&&u.out!==undefined&&Math.abs(inventory.time-u.out-Stock.wrapStart-12.5)<12)return true},l=inventory.lanes.filter(l=>!l.manual);for(let i=0;i<1500&&!l.some(at);i++)inventory.advance(.1);laneShown=l.find(at)??l[0]},
 wa03:()=>rolling(inventory.docks[0],false),wa04:()=>rolling(inventory.docks[1],true),
 loose(){const full=({bay})=>[0,5,10].every(s=>bay.gate(bay.rel(fleetTime+s)).state==='open')?bay.inTrailer(bay.rel(fleetTime)):-1;doorShown=docks.doors.reduce((a,b)=>full(b)>full(a)?b:a)}
}
let doorShown=docks.doors[0],cellShown=0,gripShown=0
// Ahead of a crane, and up over the fence when it comes to the end of its lane.
const alongLane=p=>{const l=laneShown,q=Stock.cranePose(l,inventory.time);p[0]+=q[0];p[1]+=.75*Math.max(0,q[1]-.94)+1.4*F.ease(p[0],25,28.4);p[2]+=l.z+NORTH}
const tour=buildTour({document,cam,tracks:{fill:p=>{p[2]+=F.dockZ(gripShown)-F.dockZ(1)},cell:p=>{p[0]+=F.cells[cellShown]-F.cells[0]},wrap:p=>{p[0]+=Stock.wrapperX;p[2]+=laneShown.z+2.25+NORTH},loose:p=>{p[2]+=doorShown.z},ship:p=>{if(p[0]<50){p[0]+=Math.min(shipShown.x,78);p[2]+=shipShown.z}else{p[0]+=.45*(Math.min(shipShown.x,74)-p[0]);p[2]+=.45*(shipShown.z-p[2])}},crane:alongLane,vna:alongLane,flexi:p=>{const q=F.totePose(shuttleShown.o,shuttleShown.age);p[0]+=q[0];p[1]+=q[1];p[2]+=q[2]},train:besideTrain,ftf:p=>{const q=amadeus.trucks[ftfShown];p[0]+=q.x;p[2]+=q.z},drone:p=>{const [x,y,z]=service.drone().at;p[0]+=Math.min(x,53.5);p[1]+=y;p[2]+=z}},prepare:{...cues,both(){const G=autoStore.store,C=putWall.wall.combine;for(let k=0;k<2400&&!C.cartons.some(c=>c.user);k++)G.step(.05,null)},cage(){const G=autoStore.store,S=putWall.sorter.sorter;for(let k=0;k<8000&&!(S.loader.cage&&S.docks[1].state==='Verladung'&&S.loader.x<77);k++)G.step(.05,null)},drone:()=>service.launch(),ftf(){ftfShown=amadeus.trucks[0].steps.length>4||amadeus.trucks[1].steps.length<5?0:1}},start(){hudWas=hud.hidden;hud.hidden=true},finish(whole){hud.hidden=hudWas;if(follow&&!tracked&&!freight)guideCamera(false);if(whole&&tour.which==='rundflug'&&!fair.on)offerStations()}})
// Following one article through the south annex, from the channel store to the lorry.
const journeyMark=(()=>{const g=group(),m=new T.MeshBasicMaterial({color:0xffda00}),c=new T.Mesh(new T.ConeGeometry(.13,.26,4),m);c.rotation.x=Math.PI;g.add(c);g.visible=false;return g})()
const parcelWay=new Parcel(autoStore.store),cartonWay=new Carton(autoStore.store),joinedWay=new Joined(autoStore.store),wayOf=o=>o.cross?joinedWay:cartonWay,journey=buildJourney({document,cam,marker:journeyMark,ways:[new Journey(toteLine.line,casePick.pick,tourLanes.tours),parcelWay,cartonWay,joinedWay],start(){hudWas=hud.hidden;hud.hidden=true},finish(){hud.hidden=hudWas;if(follow&&!tracked&&!freight)guideCamera(false)},go(){paused=false}})
function follow1(k=0){
 if(desk.on)openDesk(false)
 if(journey.on)return journey.end()
 duty.end(false);for(const f of cockpit.active)cockpit.repair(f.key,cockpit.clocks.grid,'Leitstand')
 if(tour.on)tour.end();if(tracked||freight)stopWatch()
 welcome.hidden=true;setPlan(false);document.body.classList.remove('menu');guideCamera(true)
 // Without a staffed port there would be no order to follow.
 if(k===1){for(const {p} of autoStore.stands)p.open=true;cockpit.hold()}
 if(!journey.begin(k)){guideCamera(false);none()}
}
// Behind the outlet to the south annex the carton of a watched order is an object of the annex. The camera stays with it.
function goSouth(o){
 const way=wayOf(o)
 if(way.order!==o&&way.take(o)&&follow){const from={eye:cam.position.toArray(),at:subject.toArray()};stopWatch();guideCamera(true);journey.begin(o.cross?3:2,from)}
 else way.watch(0)
}
document.querySelector('#journeyStart').onclick=()=>follow1()
document.querySelector('#parcelStart').onclick=()=>follow1(1)
// ---- Control room of the annex, F9. A red lamp turns above every machine with a fault.
const cockpit=new Cockpit({grid:autoStore.store,line:toteLine.line,pick:casePick.pick,tours:tourLanes.tours});later(()=>cockpit.start())
cockpit.faults.push({key:'empty',name:'Entstapler klemmt',at:'arms',near:'arms',what:'Der Entstapler steht. Dem Case Picking gehen die leeren Behälter aus.',set:on=>{empties.station.grip.fault=on},on:false,phase:'',left:0,since:0})
let wallDue=0
// Rows of the shift supervisor's tablet.
function shiftReport(){
 const l=inventory.lanes.flatMap(l=>l.slots),taken=l.filter(q=>q.u||q.blocked).length/l.length,[f,g]=inventory.docks.map(d=>d.active),bad=cockpit.active.length
 return [['Umschlagplätze belegt',Math.round(100*taken)+' %',taken],['Entnahme APS',Math.round(100*transit.share)+' %',transit.share],['Versand WA 03 / 04',f.loaded+g.loaded+' / '+(f.booked+g.booked),(f.loaded+g.loaded)/Math.max(1,f.booked+g.booked)],['Offene Störungen',String(bad),Math.min(1,bad/6),bad>0]]
}
// The shift counts other things than before: results from then do not compare.
const duty=new Shift(cockpit),bestKey='ssi-schicht-2'
const desk=buildCockpit({document,cockpit,shift:duty,visit:j=>visit(j),store:{get(){try{return localStorage.getItem(bestKey)}catch{return 0}},set(v){try{localStorage.setItem(bestKey,v)}catch{}}},now:()=>cockpit.clocks.grid,extra(d){autoStore.store.step(d,null);toteLine.line.advance(d,{x:0,z:0,dx:0,dz:1,away:true})}})
function openDesk(on=!desk.on){if(on){if(tour.on)tour.end();if(journey.on)journey.end();if(tracked||freight)stopWatch();welcome.hidden=true;setPlan(false);document.body.classList.remove('menu');keys={};if(document.pointerLockElement)document.exitPointerLock()}desk.toggle(on)}
document.querySelector('#cockpitOpen').onclick=()=>openDesk()
const troubles={robots:[autoStore.at[0]-14,7.6,autoStore.at[1],...autoStore.panel],pack:[-24.8,2.7,83.6,...putWall.belt.panel],ring:[putWall.sorter.at[0],5.2,putWall.sorter.at[1],...putWall.sorter.panel],lift:[-42,3.0,88,...casePick.panel],arm:[-50.8,4.3,95,...casePick.panel],film:[25.45,3.6,96.9,...tourLanes.panel],empty:[-61.6,3.3,96.9,...empties.panel]}
const lamps=cockpit.faults.map(f=>{const [x,y,z]=troubles[f.key],g=group(x,y,z),red=new T.MeshBasicMaterial({color:0xff2a1f}),halo=new T.Sprite(new T.SpriteMaterial({map:texture(64,64,(u,w,h)=>{const c=u.createRadialGradient(32,32,2,32,32,32);c.addColorStop(0,'rgba(255,60,40,1)');c.addColorStop(1,'rgba(255,60,40,0)');u.fillStyle=c;u.fillRect(0,0,64,64)}),transparent:true,depthWrite:false}));g.add(new T.Mesh(new T.SphereGeometry(.17,16,12),red),halo);g.visible=false;return {f,g,halo}})
function blink(t){for(const {f,g,halo} of lamps){g.visible=f.on;if(f.on){if(f.key==='lift')g.position.z=casePick.store.car.z;const s=.7+1.9*Math.abs(Math.sin(t*4));halo.scale.set(s,s,1)}}}
// After the four streams the flight round the stations beside them is offered. Any other input closes the offer.
const offer=document.querySelector('#tourOffer')
function offerStations(){offer.hidden=false;if(document.pointerLockElement)document.exitPointerLock();document.querySelector('#tourOfferGo').focus()}
document.querySelector('#tourOfferGo').onclick=()=>flyTour('stationen')
document.querySelector('#tourOfferWalk').onclick=()=>{offer.hidden=true}
document.addEventListener?.('pointerdown',e=>{if(!e.target?.closest?.('#tourOffer'))offer.hidden=true},{capture:true,passive:true})
function flyTour(which='rundflug'){
 if(desk.on)openDesk(false)
 if(tour.on){const same=tour.which===which;tour.end();if(same)return}
 if(journey.on)journey.end()
 if(tracked||freight)stopWatch()
 welcome.hidden=offer.hidden=true;setPlan(false);document.body.classList.remove('menu');guideCamera(true);tour.begin(which)
}
// ---- Trade-fair mode, links and photographs, see show.js.
const fairNote=document.querySelector('#fairNote'),fairAct=(begin,running,end)=>({begin(){if(tour.on)tour.end();if(journey.on)journey.end();if(tracked||freight)stopWatch();if(desk.on)openDesk(false);duty.end(false);offer.hidden=true;paused=false;rate=1;before=0;begin()},running,end})
const fair=new Fair([
 fairAct(()=>flyTour(),()=>tour.on,()=>tour.end()),
 fairAct(()=>follow1(1),()=>journey.on,()=>journey.end()),
 fairAct(()=>{openDesk(true);desk.fast=10},()=>desk.on&&fair.age<40,()=>openDesk(false)),
 fairAct(()=>follow1(0),()=>journey.on,()=>journey.end()),
 fairAct(()=>watch(1),()=>!!tracked&&follow&&!ended,()=>stopWatch()),
 fairAct(()=>flyTour('stationen'),()=>tour.on,()=>tour.end())
],()=>moodTo((wanted??hour)+1))
let awake=null
const stayAwake=()=>globalThis.navigator?.wakeLock?.request?.('screen').then(l=>{if(fair.armed)awake=l;else l.release()},()=>{})
// The browser gives the lock back whenever the page is hidden.
document.addEventListener?.('visibilitychange',()=>{if(fair.armed&&!document.hidden)stayAwake()})
function showFair(){if(fairNote)fairNote.hidden=!fair.on;document.body.classList[fair.on?'add':'remove']('fair')}
function toggleFair(){
 welcome.hidden=true
 if(fair.armed){fair.disarm();awake?.release?.();awake=null;toast('Vorführung beendet.')}
 else{fair.arm();stayAwake()}
 showFair()
}
// Input of a visitor. True: it only ended the show and does nothing else.
function visitorInput(){const was=fair.on;fair.input();if(was){showFair();toast('Du steuerst. Nach 90 Sekunden ohne Eingabe geht die Vorführung weiter.')}return was}
for(const k of ['pointerdown','wheel'])document.addEventListener?.(k,()=>visitorInput(),{capture:true,passive:true})
const placeNames=(name=English.german)=>spots.map((_,i)=>name(document.querySelector('#dest'+i)??{textContent:''}).replace(planKeys[i],'').trim())
function openLink(hash){
 const q=readLink(hash,placeNames(),times.map(t=>t.name));if(q.place===undefined&&English.on)q.place=readLink(hash,placeNames(e=>e.textContent),[]).place
 if(q.light!==undefined)moodTo(q.light);if(q.place===undefined&&!q.view&&!q.start)return
 if(tour.on)tour.end();if(journey.on)journey.end();if(desk.on)openDesk(false);if(tracked||freight)stopWatch();welcome.hidden=true
 if(q.place!==undefined)visit(q.place)
 if(q.view){
  const [x,y,z,a,b]=q.view;guideCamera(false);setPlan(false);const p=cam.position,back=[deck,bridge,...p.toArray()];bridge=null;deck=y>ground(8.7,0)+5&&Math.abs(x)<55
  // What is free depends on where one stands: ask from the yard for places there, otherwise from far away.
  p.set(x<-80?x:999,1.67,x<-80?z:999);let to=null;for(let d=0;d<3&&!to;d+=.3)for(let k=0;k<(d?16:1)&&!to;k++){const X=x+d*Math.cos(k*Math.PI/8),Z=z+d*Math.sin(k*Math.PI/8);if(free(X,Z))to=[X,Z]}
  if(to){p.set(to[0],ground(...to)+1.67,to[1]);yaw=a;pitch=Math.max(-1.4,Math.min(1.4,b))}else{[deck,bridge]=back;p.set(...back.slice(2));toast('Diese Stelle ist nicht zugänglich.')}
 }
 if(q.start==='rundflug'||q.start==='stationen')flyTour(q.start);else if(q.start==='auftrag')toggleWatch();else if(q.start==='paket')follow1(1);else if(q.start==='palette')follow1(0);else if(q.start==='leitstand')openDesk(true)
 else if(q.start==='schicht'){openDesk(true);document.querySelector('#cockpitPlay').onclick()}else if(q.start==='messe'&&!fair.armed)toggleFair()
}
function copyLink(turn){
 // While the camera is guided the link starts the same thing again, otherwise it leads to the visitor's view.
 const [what,said]=tour.on?[tour.which,'zum Rundflug']:journey.on?journey.journey===parcelWay?['paket','zur Paketverfolgung']:['palette','zur Palettenverfolgung']:desk.on?['leitstand','zum Leitstand']:follow&&!freight?['auftrag','zur Auftragsverfolgung']:['',follow?'zu deinem Standort':'zu diesem Blick']
 const light=hour?times[hour].name:'',at=follow?previousView:{eye:cam.position,yaw,pitch},hash=what?'#start='+what+(light?'&licht='+slug(light):''):writeLink(at.eye.x,at.eye.y,at.eye.z,at.yaw,at.pitch,light),done=()=>toast('Link '+said+' kopiert.'),url=String(location.href).split('#')[0]+hash
 try{history.replaceState(null,'',hash)}catch{}
 if(turn===true){location.href=English.other(hash);return}
 const old=()=>{const t=document.createElement('textarea');t.value=url;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();ok?done():toast('Der Link steht in der Adresszeile.')}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(done,old);else old()
}
let shooting=false
function takePhoto(){
 if(shooting)return;shooting=true;toast('Foto wird berechnet …');document.body.classList.remove('menu')
 // Two pauses: the notice is on the screen before the work starts.
 setTimeout(()=>setTimeout(()=>{
  const [w,h]=photoSize(cam.aspect,r.capabilities.maxTextureSize,touched),level=levels[touched?3:5],mark=journeyMark.visible
  try{
   journeyMark.visible=false;r.setPixelRatio(1);r.setSize(w,h,false);post3d.resize(w,h,level,w,h);r.shadowMap.needsUpdate=true
   // Standing still, so that the temporal filter collects every detail.
   for(let k=0;k<24;k++){animate(fleetTime);draw(1/60)}
   el.toBlob(b=>{shooting=false;if(!b)return toast('Das Foto liess sich nicht speichern.');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='SSI-Logistikzentrum-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast('Foto gespeichert: '+w+' × '+h+' Pixel')},'image/png')
  }catch{shooting=false;toast('Das Foto liess sich nicht speichern.')}finally{journeyMark.visible=mark;onresize();last=performance.now()}
 },60),30)
}
for(const [id,f] of [['photo',takePhoto],['linkCopy',copyLink],['fairStart',toggleFair],['language',()=>copyLink(true)]])document.querySelector('#'+id).onclick=()=>f()
const el=r.domElement,map=document.querySelector('#map').getContext('2d')
let large=false
const mapScale=504/(hall.length+6)
// Names of the keys on the plan: each beside its place, pushed apart until none covers another.
const planKeys=['1','2','3','4','5','6','7','8','9','0','X','C','U','F3','F6','F7','F8','F9',',','-','F10','#','+','Ü','Ä','´','§',"'",'Pos1','Ende','Bild↑','Bild↓','Entf','F1','⌫','⇧F1','⇧F2','⇧F3','⇧F4','⇧F6'],planSets={}
function planLabels(F){
 return planSets[F]??=(()=>{
  const l=spots.map(([x,z],i)=>{const t=planKeys[i],w=F*(.36+.62*t.length),h=F*1.02;return {t,px:x,pz:z,w,h,x:Math.max(-79+w/2,Math.min(79-w/2,x+w/2+1)),z,font:'bold '+F*.86+'px Arial'}}).filter((l,i)=>i!==13)
  for(let n=0;n<400;n++){let moved=false;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=b.x-a.x,dz=b.z-a.z,ox=(a.w+b.w)/2+.4-Math.abs(dx),oz=(a.h+b.h)/2+.4-Math.abs(dz);if(ox<=0||oz<=0)continue;moved=true;if(oz<ox*1.4){const s=(dz||j-i)>0?1:-1;a.z-=s*oz/2;b.z+=s*oz/2}else{const s=(dx||1)>0?1:-1;a.x-=s*ox/2;b.x+=s*ox/2}}
   for(const q of l){q.x=Math.max(-79+q.w/2,Math.min(79-q.w/2,q.x));q.z=Math.max(hall.from+q.h/2,Math.min(hall.from+hall.length-q.h/2,q.z))}if(!moved)break}
  for(const q of l)q.far=Math.abs(q.px-q.x)>q.w/2+1.4||Math.abs(q.pz-q.z)>q.h/2+.6
  const west=spots[13];l.push({t:planKeys[13],px:west[0],pz:west[1],w:F*1.6,h:F*1.02,x:west[0]-F,z:west[1],font:'bold '+F*.86+'px Arial'});return l})()
}
// Layer "Materialfluss": the four streams on the plan, big and small. Closing the plan leaves it as it is.
let flows=false
const paintStreams=streamSheet(document,mapScale)
streamKey({document,box:document.querySelector('#streamKey'),visit:i=>visit(i)})
function setFlows(on){flows=on;hud.classList.toggle('flows',on);document.querySelector('#flowsButton').setAttribute('aria-pressed',on);document.querySelector('#flowsText').textContent=on?'Materialfluss ausblenden':'Materialfluss zeigen'}
function toggleFlows(){if(plan)setFlows(!flows);else{setFlows(true);setPlan(true)}}
document.querySelector('#flowsButton').onclick=()=>setFlows(!flows)
document.querySelector('#flowPlan').onclick=toggleFlows
function setPlan(show){
 plan=show;keys={};drag=false
 document.querySelector('#planButton').textContent=show?'Schliessen':'Plan'
 large=show&&map.canvas?.clientWidth<480
 hud.classList.toggle('expanded',plan)
 if(show){
  hud.hidden=false
  if(document.pointerLockElement)document.exitPointerLock()
 }
}
for(let j=0;j<spots.length;j++)document.querySelector('#dest'+j).onclick=()=>visit(j)
function toggleWatch(){if(tracked||freight)stopWatch();else watch(1)}
document.querySelector('#flight').onclick=()=>flyTour()
document.querySelector('#stationFlight').onclick=()=>flyTour('stationen')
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
// Sounds that do not come from the material flow: weather, reach truck, route train.
const sound=hallSound(document.querySelector('#sound'),e=>{
 const out=[],yardside=Math.abs(e.x)>80,m=reachTruck.m,q=routeTrain.m,v=Math.abs(m.speed||0),idle=m.wait>0
 if(day.wet.value)out.push(['rain','rain',e.x,e.y+3,e.z,yardside?1.15:.12,1])
 out.push(['reach',m.key==='lift'||m.key==='reach'?'ram':'motor',m.x,1,m.z,idle?.04:m.key==='lift'?.62:.18+.26*v,m.key==='lift'?.86:.62+.3*v])
 if(q.v>.03)out.push(['train','carrier',q.x,.4,q.z,.30+.34*q.v,.55+.28*q.v],['trailer','clack',...(p=>[p[0],.2,p[1]])(routeTrain.at(-4)),.05*q.v,.7+.2*q.v])
 else if(q.raise>0&&q.raise<1)out.push(['trainlift','ram',...(p=>[p[0],.3,p[1]])(routeTrain.at(-4)),.36,.9])
 for(const q of amadeus.trucks){const v=Math.abs(q.v)+.5*Math.abs(q.spin);if(q.now&&(v>.02||q.key==='lift'))out.push(['ftf'+q.n,q.key==='lift'?'ram':'motor',q.x,.6,q.z,q.key==='lift'?.40:.12+.20*v,q.key==='lift'?.95:.80+.3*v])}
 out.push(...docks.sounds(e))
 {const q=mobileRacks.racks,s=Math.max(...q.v.map(Math.abs));if(s>.004)out.push(['racks','motor',mobileRacks.at[0],.3,mobileRacks.at[1],.30+2*s,.52+2*s])}
 {const m=training.practice.truck,v=Math.abs(m.v);out.push(['practice','motor',m.x,.6,m.z,.12+.28*v,.60+.38*v]);if(training.practice.leg?.len<0&&v>.1&&fleetTime%.94<.34)out.push(['practiceback','alarm',m.x,1.5,m.z,.15])}
 {const h=heavyLift.lift,c=h.crane,v=Math.hypot(c.vx,c.vz);if(v>.02)out.push(['bridge','motor',c.x,4.7,c.z,.16+.5*v,.55+.7*v]);if(Math.abs(c.vh)>.01)out.push(['hoist','ram',c.x,4.4,c.z,.42,h.load?.62:.85]);if((h.horn>0||h.halt)&&fleetTime%.5<.25)out.push(['horn','alarm',c.x,4.8,c.z,.20])}
 if(Math.hypot(e.x-freezer.at[0],e.z-freezer.at[1])<26)out.push(['cooling','air',freezer.at[0],freezer.inside(e.x,e.z)?2.4:4.4,freezer.at[1],freezer.inside(e.x,e.z)?.5:.22,.8]);if(freezer.store.door>.02&&freezer.store.door<.98)out.push(['fastdoor','motor',freezer.door[0],2.4,freezer.door[1],.4,1.5])
 {const g=longGoods.goods,k=g.truck;if(!g.halt&&k.v>.02)out.push(['loader',g.now?.lift!==undefined||g.now?.reach!==undefined?'ram':'motor',k.x,.8,k.z,.34,.8]);if(!g.halt&&g.saw.phase==='cut')out.push(['saw','motor',longGoods.sawAt[0],1,longGoods.sawAt[1],.62,2.6]);else if(g.saw.phase==='feed')out.push(['feed','line',longGoods.sawAt[0],.9,longGoods.sawAt[1]-2,.2,1.1])}
 if(['presst','hebt'].includes(baler.baler.phase)&&!baler.baler.halt)out.push(['baler','ram',baler.at[0],1.6,baler.at[1],.5,.7])
 {const w=washer.washer,m=w.robot;if(w.running)out.push(['washer','motor',washer.at[0],.9,washer.at[1],.42,.85]);if(Math.abs(m.v)>.02)out.push(['carrier','motor',m.x,.2,m.z,.10+.14*Math.abs(m.v),1.2+.5*Math.abs(m.v)])}
 if(e.z>56&&!putWall.wall.line.halt){
  // Rollers beside the listener, the closer while a carton passes, the arm of the erector.
  const l=putWall.wall.line,[x,z]=putWall.belt.at;if(Math.hypot(e.x+17,e.z-77)<24)out.push(['packroll','line',e.x>-17?-14.2:-20,.7,Math.max(67,Math.min(87,e.z)),.16,1.15])
  if(l.parcels.some(c=>Math.abs(c.s-closerS)<.5))out.push(['closer','motor',x,1,z,.30,1.9]);if(l.forming&&l.forming.u<.5)out.push(['erector','ram',-24.8,1.1,83.6,.26,1.5])
 }
 // Rollers of the spur, only while a carton moves on them.
 if(Math.hypot(e.x-F.southX,e.z-56)<16&&putWall.wall.spur.cartons.some(c=>c.v>.1))out.push(['spur','line',F.southX,3.5,Math.max(49,Math.min(64,e.z)),.18,1.15])
 if(Math.hypot(e.x-F.crossX,e.z-Math.max(28,Math.min(88,e.z)))<16&&putWall.wall.combine.cartons.some(c=>c.v>.1&&Math.abs(c.s+27-e.z)<16))out.push(['walllane','line',F.crossX,4.6,Math.max(28,Math.min(88,e.z)),.16,1.15])
 {// The ring beside the listener, the belts of the carriers and the wheels of a moved cage.
  const q=putWall.sorter,m=q.sorter,v=m.v/1.4;if(e.z>60&&e.x>24&&v>.02){const x=Math.max(36,Math.min(68,e.x));out.push(['ring','line',x,1.5,e.z<74?70.5:77.5,.30*v,.7+.7*v]);const c=m.chutes.find(c=>c.queue.some(p=>p.phase==='out'));if(c)out.push(['throw','carrier',c.x,1.5,74+c.side*3.8,.26,2.1])}
  for(const r of [m.runner,m.loader])if(e.z>60&&r.cage&&Math.hypot(r.x-r.x0,r.z-r.z0)>.01)out.push(['cagewheels'+r.id,'line',r.x,.2,r.z,.22,1.7])
  if(e.z>60&&e.x>30)for(const d of m.docks){if(d.door>.01&&d.door<.99)out.push(['doorE'+d.z,'motor',79,3,d.z,.5,1.1]);if(d.d>.001&&d.d<.999)out.push(['lorryE'+d.z,'diesel',84+31.6*d.d,.4,d.z,.7,.9])}}
 if(e.z>62&&e.x>-45&&e.x<45&&toteLine.line.rate>.02){
  // Rollers beside the listener, the car on its track, the gripper and the robot.
  const m=toteLine.line,x=Math.max(-25,Math.min(9,e.x)),a=m.arm;out.push(['toterolls','line',x,.7,96.9,.18*m.rate,1.3])
  for(const q of m.moves.slice(0,2))out.push(['toteshove'+q.b.side,'ram',q.b.x,.7,96.9,.16*m.rate,1.9]);if(Math.abs(m.grip.y-m.grip.y0)>.002)out.push(['toteslift','ram',4.5,2,96.9,.22,1.6])
  if(Math.hypot(a.x-a.x0,a.z-a.z0,a.h-a.h0)>.004)out.push(['totearm','motor',11.8,1.4,96.9,.26,1.15])
 }
 if(e.z>60&&e.x<-20&&toteLine.line.rate>.02){
  // Both picking robots, the machine in the aisle, the rollers beside the listener and the doors in the west.
  const q=casePick.pick,c=casePick.store,m=c.car,k=toteLine.line.rate;for(const a of q.arms)if(Math.hypot(a.x-a.x0,a.z-a.z0,a.h-a.h0)>.004)out.push(['depal'+a.k,'motor',a.k?-45.4:-50.8,1.4,95,.22*k,1.25])
  if(Math.abs(m.v)>.02||m.y!==m.y0)out.push(['liftrun',m.y!==m.y0?'ram':'motor',m.x??-42,1.2,m.z,.14+.10*Math.abs(m.v),.75+.2*Math.abs(m.v)]);if(m.orb!==m.orb0)out.push(['orbiter','carrier',-42+m.orb,m.y,m.z,.24,1.3])
  if(q.totes.some(t=>t.v>.02))out.push(['emptyrolls','line',Math.max(-61,Math.min(-28,e.x)),.7,96.9,.15*k,1.35]);if([...c.main,...c.docks.flatMap(d=>d.list)].some(p=>p.v>.02))out.push(['infeed','line',Math.max(-76,Math.min(-46,e.x)),.4,85,.24*k,.8])
  for(const d of c.docks){if(d.door>.01&&d.door<.99)out.push(['door'+(18+d.j),'motor',-79,3,d.z,.5,1.1]);if(d.d>.001&&d.d<.999)out.push(['lorry'+(18+d.j),'diesel',-88-8.5*d.d,.4,d.z,.7,.9])}
 }
 if(e.z>60&&e.x<16&&toteLine.line.rate>.02){
  // The empties: truck, pusher, destacker, door and lorry of WE 20.
  const q=empties.station,m=q.truck,d=q.dock,k=toteLine.line.rate,v=Math.abs(m.v)+.5*Math.abs(m.spin),up=m.lift!==m.lift0
  if(v>.02||up)out.push(['emptytruck',up?'ram':'motor',m.x,.6,m.z,up?.40:.12+.20*v,up?.95:.80+.3*v]);if(q.plate.z!==q.plate.z0)out.push(['pusher','motor',-65.3,2.4,97.6,.18*k,1.1]);if(q.grip.y!==q.grip.y0)out.push(['destacker','ram',-61.6,1.6,96.9,.22*k,1.6])
  if(d.door>.01&&d.door<.99)out.push(['door20','motor',-79,3,95,.5,1.1]);if(d.d>.001&&d.d<.999)out.push(['lorry20','diesel',-86-31.6*d.d,.4,95,.7,.9])
 }
 if(e.z>60&&e.x>8&&toteLine.line.rate>.02){
  // The ring with its film roll, the rollers of the lanes, both stackers.
  const q=tourLanes.tours,w=q.wrapper,k=toteLine.line.rate;if(w.state==='Wickelt')out.push(['wrapring','motor',25.45,1.4,96.9,.30*k,1.35])
  if(q.lanes.some(l=>l.pallets.some(p=>p.v>.02)))out.push(['tourrolls','line',Math.max(34,Math.min(60,e.x)),.4,96,.22*k,.9])
  for(const m of q.cars){const v=Math.abs(m.v)+.5*Math.abs(m.spin);if(m.now&&(v>.02||m.key==='lift'))out.push(['stacker'+m.n,m.key==='lift'?'ram':'motor',m.x,.6,m.z,m.key==='lift'?.40:.12+.20*v,m.key==='lift'?.95:.80+.3*v])}
  if(q.dock.door>.01&&q.dock.door<.99)out.push(['door16','motor',79,3,95,.5,1.1]);if(q.dock.d>.001&&q.dock.d<.999)out.push(['lorry16','diesel',88+31.6*q.dock.d,.4,95,.7,.9])
 }
 if(e.z>40&&!autoStore.store.halt){
  // The two robots nearest to the ear, driving or with the hoist at work.
  const near=autoStore.store.robots.filter(r=>r.x!==r.x0||r.z!==r.z0||r.hook!==r.hook0).map(r=>[Math.hypot(r.x-e.x,r.z-e.z),r]).sort((a,b)=>a[0]-b[0]).slice(0,2)
  for(const [,r] of near){const lift=r.hook!==r.hook0;out.push(['grid'+r.id,lift?'motor':'carrier',r.x,6.3,r.z,lift?.26:.34,lift?1.7:1.35])}
 }
 {const c=pickCell.cell,[a,b]=pickCell.at;out.push(['arm',c.now?.dur>.4&&c.phase!=='sehen'?'ram':'motor',a,1.2,b,c.now?.dur>.4?.16:.04,1.5])}
 {const f=service.drone();if(f.busy)out.push(['drone','motor',f.at[0],f.at[1],f.at[2],.34,2.35+.2*Math.sin(fleetTime*3)])}
 if(e.x<-80)out.push(['sweeper','diesel',service.m.x,-.4,service.m.z,.95,1.25],['broom',day.snow.value?'line':'rain',service.m.x,-1,service.m.z,.5,.8])
 if(Math.abs(e.x-41)<34)out.push(['pouches','clack',Math.max(35,Math.min(46,e.x)),e.z<12?2:3.6,e.z<12?5:Math.max(13,Math.min(28,e.z)),.10,1.9],['chain','line',41,3.6,e.z<12?5:Math.max(13,Math.min(28,e.z)),.20,1.22])
 return out
})
// Live figures above the stations.
const faultOf={'AutoStore':'robots','Packlinie 5':'pack','Quergurtsorter':'ring','Paletten-Kanallager':'lift','Case Picking':'arm','Tourenpuffer · WA 16':'film','Leergutrücknahme · WE 20':'empty'}
const insight=buildInsight({document,T,cam,visit,anchors:stationFigures({pick:casePick.pick,pickAt:casePick.at,channels:casePick.store,channelsAt:casePick.storeAt,tours:tourLanes.tours,toursAt:tourLanes.at,empties:empties.station,emptiesAt:empties.at,totes:toteLine.line,totesAt:toteLine.at,sort:putWall.sorter.sorter,sortAt:putWall.sorter.at,pack:putWall.wall.line,packAt:putWall.belt.at,put:putWall.wall,putAt:putWall.at,grid:autoStore.store,gridAt:autoStore.at,F,inventory,transit,annex,amadeus,racks:Object.assign(mobileRacks.racks,{places:66}),racksAt:mobileRacks.at,cell:pickCell.cell,cellAt:pickCell.at,washer:washer.washer,washerAt:washer.at,baler:baler.baler,balerAt:baler.at,goods:longGoods.goods,goodsAt:longGoods.at,freezer:freezer.store,freezerAt:freezer.at,lift:heavyLift.lift,liftAt:heavyLift.at,practice:training.practice,practiceAt:training.at,north:NORTH,time:()=>fleetTime,boxed:()=>orders.filter(({o,age})=>o?.pallet&&o.terminal&&age>=o.gripAt+4&&age<o.loadedAt+4.65).length}).map(a=>{const f=cockpit.faults.find(f=>f.key===faultOf[a.name]);return f?{...a,state:()=>f.on?['warn','Störung · '+f.phase]:a.state()}:a})})
function figures(){const on=insight.toggle();toast(on?'Kennzahlen eingeblendet. Ein Klick auf ein Schild führt zur Station.':'Kennzahlen ausgeblendet.')}
document.querySelector('#figures').onclick=e=>{figures();e.currentTarget?.blur?.()}
ride=buildRide({cam,free,toast,vehicles:[
 {name:'Routenzug',reach:2.6,eye:[.0,2.45,1.2],pose:()=>routeTrain.at(0)},
 {name:'Schubmaststapler',reach:2.6,eye:[.8,2.85,1.95],step:.6,pose:()=>[reachTruck.m.x,reachTruck.m.z,reachTruck.m.a+PI]},
 {name:'Seitenstapler',reach:2.7,eye:[-.25,2.15,2.05],step:.7,pose:()=>[longGoods.goods.truck.x,longGoods.goods.truck.z,PI/2]},
 ...amadeus.trucks.map(m=>({name:'FTF 0'+(m.n+1),reach:2.4,step:1.5,eye:[0,2.75,1.75],pose:()=>[m.x,m.z,m.a]})),
 ...tourLanes.tours.cars.map(m=>({name:m.n?'FTF 03':'Hochhubwagen',reach:2.4,step:1.5,eye:[0,2.75,1.75],pose:()=>[m.x,m.z,m.a]})),
 {name:'Leergutstapler',reach:2.4,step:1.5,eye:[0,2.75,1.75],pose:()=>[empties.station.truck.x,empties.station.truck.z,empties.station.truck.a]}]})
// What visitors may operate themselves. Whatever they stopped is released once they have left.
const operate=buildOperate({document,cam,toast:s=>toast(s),stations(){
 if(ride.on)return ride.controls()
 const out=ride.controls(),R=mobileRacks.racks,c=pickCell.cell,[cx,cz]=pickCell.at
 for(let k=0;k<R.z.length-1;k++){
  const at={x:mobileRacks.front,z:R.z[k]+.24,r:2.4},name='Gasse '+(k+1)
  if(R.fault)out.push({...at,text:R.empty>.4?'Schutzhalt quittieren':null,act:()=>R.acknowledge()?'Quittiert. Die Regale fahren gleich weiter.':'Zuerst muss die Gasse leer sein.'})
  else if(R.moving||R.wish!==null)out.push({...at,text:null,act:()=>'Die Regale fahren gerade. Bitte warten, bis Grün leuchtet.'})
  else if(R.open!==k)out.push({...at,text:name+' öffnen',act:()=>R.request(k)?name+' angefordert. Bitte warten, bis Grün leuchtet.':'Die Regale fahren gerade.'})
 }
 out.push({x:cx+.3,z:cz+.85,r:2.4,text:c.halt?'Not-Halt entriegeln':'Not-Halt drücken',act(){c.halt=!c.halt;return c.halt?'Der Roboter steht.':'Der Roboter arbeitet weiter.'}})
 {const g=longGoods.goods;out.push({x:longGoods.panel[0],z:longGoods.panel[1],r:2.2,text:g.halt?'Säge und Stapler einschalten':'Säge und Stapler anhalten',act(){g.halt=!g.halt;return g.halt?'Säge und Seitenstapler stehen.':'Das Langgutlager läuft wieder.'}})}
 {const b=baler.baler;out.push({x:baler.panel[0],z:baler.panel[1],r:2.2,text:b.halt?'Presse einschalten':'Presse anhalten',act(){b.halt=!b.halt;return b.halt?'Die Presse steht.':'Die Presse läuft wieder.'}})}
 // The boards in front of WA 03 and WA 04. A closed gate still loads what is on its way.
 for(const [k,d] of inventory.docks.entries())out.push({x:63.36,z:d.z+1.4+NORTH,r:2.2,text:d.name+(d.halt?' freigeben':' sperren'),act(){d.halt=!d.halt;const o=inventory.docks[1-k];return d.halt?o.halt?'Beide Tore sind gesperrt. Die Sendungen warten vor der Sammelstrecke.':d.name+' ist gesperrt. Was unterwegs ist, wird noch verladen, alles Weitere geht über '+o.name+'.':d.name+' nimmt wieder Sendungen an.'}})
 {const g=autoStore.store,[x,z]=autoStore.panel;out.push({x,z,r:2.2,text:g.halt?'Raster freigeben':'Raster anhalten',act(){g.halt=!g.halt;return g.halt?'Alle Roboter bremsen und bleiben stehen.':'Die Roboter fahren wieder.'}})
  for(const {p,board:[x,z]} of autoStore.stands)out.push({x,z,r:1.7,text:'Port '+p.id+(p.open?' schliessen':' öffnen'),act(){cockpit.press(p);return p.open?'Port '+p.id+' ist offen, das Personal ist unterwegs.':'Port '+p.id+' ist gesperrt. Was unterwegs ist, wird noch fertig bearbeitet.'}})}
 {const l=putWall.wall.line,[x,z]=putWall.belt.panel;out.push({x,z,r:2,text:l.halt?'Packlinie 5 starten':'Packlinie 5 anhalten',act(){l.halt=!l.halt;return l.halt?'Bänder und Kartonaufrichter stehen. Die Packer warten, bis wieder Platz ist.':'Die Packlinie läuft wieder an.'}})}
 {const m=putWall.sorter.sorter,[x,z]=putWall.sorter.panel;out.push({x,z,r:2.2,text:m.halt?'Sorter starten':'Sorter anhalten',act(){m.halt=!m.halt;return m.halt?'Der Ring läuft aus. Neue Pakete warten auf dem Band über der Halle.':'Der Sorter läuft wieder an.'}})}
 for(const [x,z] of toteLine.panels){const m=toteLine.line;out.push({x,z,r:2.2,text:m.halt?'Behältertechnik starten':'Behältertechnik anhalten',act(){m.halt=!m.halt;return m.halt?'Bänder, Riemen und Roboter bremsen und bleiben stehen.':'Die Behältertechnik läuft wieder an.'}})}
 for(const f of cockpit.active){const [,,,x,z]=troubles[f.key];out.unshift({x,z,r:2.8,text:'Störung beheben: '+f.name,act(){cockpit.repair(f.key,cockpit.clocks.grid,'vor Ort');return 'Störung behoben. Die Anlage läuft wieder an.'}})}
 out.push({x:putWall.panel[0],z:putWall.panel[1],r:2,text:putWall.wall.test>0?null:'Lampentest',act(){putWall.wall.test=5;return 'Alle 168 Fächer leuchten: vorne gelb, hinten grün.'}})
 {const w=washer.washer,m=w.robot;out.push({x:washer.panel[0],z:washer.panel[1]+.3,r:2.2,text:w.halt?'Anlage einschalten':'Anlage anhalten',act(){w.halt=!w.halt;return w.halt?'Die Waschanlage steht.':'Die Waschanlage läuft wieder.'}},{x:m.x,z:m.z,r:1.9,text:Math.abs(m.z-washer.store.z)<2.2?null:m.halt?'Roboter freigeben':'Roboter anhalten',act(){m.halt=!m.halt;return m.halt?'Der Transportroboter steht.':'Der Transportroboter fährt weiter.'}})}
 {const m=toteLine.line,[x,z]=tourLanes.panel;out.push({x,z,r:2,text:m.halt?'Förderstrecke starten':'Förderstrecke anhalten',act(){m.halt=!m.halt;return m.halt?'Behältertechnik, Folienwickler und Tourenpuffer bleiben stehen.':'Die Förderstrecke läuft wieder an.'}})}
 {const m=toteLine.line,[x,z]=casePick.panel;out.push({x,z,r:2.2,text:m.halt?'Case Picking starten':'Case Picking anhalten',act(){m.halt=!m.halt;return m.halt?'Roboter, Kanallager und Behältertechnik bremsen und bleiben stehen.':'Case Picking läuft wieder an.'}})}
 {const m=toteLine.line,[x,z]=empties.panel;out.push({x,z,r:2.2,text:m.halt?'Leergutrücknahme starten':'Leergutrücknahme anhalten',act(){m.halt=!m.halt;return m.halt?'Entstapler, Case Picking und Behältertechnik bremsen und bleiben stehen.':'Die Leergutrücknahme läuft wieder an.'}})}
 for(const m of [...amadeus.trucks,tourLanes.tours.cars[0]])out.push({x:m.x-.9*Math.sin(m.a),z:m.z-.9*Math.cos(m.a),r:2.3,text:'FTF 0'+(m.n+1)+(m.halt?' freigeben':' anhalten'),act(){m.halt=!m.halt;return 'FTF 0'+(m.n+1)+(m.halt?' steht.':' fährt weiter.')}})
 return out
},release(){
 const far=(x,z)=>Math.hypot(cam.position.x-x,cam.position.z-z)>24
 if(pickCell.cell.halt&&far(...pickCell.at))pickCell.cell.halt=false
 if(far(...longGoods.at))longGoods.goods.halt=false
 if(far(...baler.at))baler.baler.halt=false
 // The grid is large: the platform beside it counts as being there.
 if(cam.position.z<fireWall.z-4||Math.hypot(cam.position.x-autoStore.at[0],cam.position.z-autoStore.at[1])>44){autoStore.store.halt=putWall.wall.line.halt=false;cockpit.leave();for(const {p} of autoStore.stands)p.open=true}
 if(cam.position.z<fireWall.z-4||Math.hypot(cam.position.x-putWall.sorter.at[0],cam.position.z-putWall.sorter.at[1])>40)putWall.sorter.sorter.halt=false
 if(cam.position.z<fireWall.z-4||Math.hypot(cam.position.x-toteLine.at[0],cam.position.z-toteLine.at[1])>38&&far(...tourLanes.wrapAt)&&far(...casePick.at)&&far(...empties.at))toteLine.line.halt=false
 {const w=washer.washer;if(far(...washer.at))w.halt=w.robot.halt=false}
 for(const d of inventory.docks)if(Math.hypot(cam.position.x-63,cam.position.z-d.z-NORTH)>45)d.halt=false
 for(const m of [...amadeus.trucks,tourLanes.tours.cars[0]])if(m.halt&&far(m.x,m.z))m.halt=false
}})
// Commands go by the letter on the key (Y and Z differ between layouts), walking by its place.
const letter=e=>/^[a-z]$/i.test(e.key||'')?'Key'+e.key.toUpperCase():e.code
onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if((e.code==='Space'||e.code==='Enter')&&e.target?.closest?.('button'))return
 if(visitorInput()&&letter(e)!=='KeyZ'&&!(e.shiftKey&&letter(e)==='KeyM'))return
 keys[e.code]=true
 if(e.repeat)return
 if(!['Tab','Enter','Space','ShiftLeft','ShiftRight'].includes(e.code))welcome.hidden=offer.hidden=true
 const c=letter(e)
 if(e.shiftKey&&['KeyM','KeyF','KeyL','KeyE'].includes(c)){keys[e.code]=false;(c==='KeyM'?toggleFair:c==='KeyF'?takePhoto:c==='KeyE'?()=>copyLink(true):copyLink)();return}
 if(e.code==='F9'&&e.shiftKey){e.preventDefault?.();openDesk();return}
 if(desk.on&&e.code!=='Space'&&c!=='KeyV'&&c!=='KeyZ'){if(e.code==='Escape'){openDesk(false);return}if(!['ShiftLeft','ShiftRight','Tab','KeyW','KeyA','KeyS','KeyD'].includes(e.code))openDesk(false);else return}
 if(e.code==='Enter'){if(e.shiftKey||journey.on)follow1();else flyTour();return}
 if(journey.on){
  if(e.code==='ArrowRight'){journey.next();return}if(!['Space','ShiftLeft','ShiftRight','KeyV','KeyZ','KeyQ','KeyF','Period','IntlBackslash'].includes(e.code)){journey.end();if(e.code==='Escape')return}
 }
 if(tour.on){
  if(e.code==='ArrowRight')tour.skip(1);else if(e.code==='ArrowLeft')tour.skip(-1);else if(!['Space','ShiftLeft','ShiftRight','KeyV','KeyZ','KeyQ','KeyF','Period','IntlBackslash'].includes(e.code)){tour.end();if(e.code==='Escape')return}
 }
 if(c==='KeyT'){if(e.shiftKey)follow1(1);else toggleWatch()}
 if(c==='KeyP'&&e.shiftKey){keys[e.code]=false;toggleFlows();return}
 if(c==='KeyP')watch(3)
 if(c==='KeyR')watch(4)
 if(c==='KeyL')watch(5)
 if(c==='KeyX')visit(10)
 if(c==='KeyC')visit(11)
 if(e.code==='Comma')visit(18)
 if(e.code==='Slash')visit(19)
 if(e.code==='Backslash')visit(21)
 if(e.code==='BracketRight')visit(22)
 if(e.code==='BracketLeft')visit(23)
 if(e.code==='Quote')visit(24)
 if(e.code==='Equal')visit(25)
 if(e.code==='Backquote')visit(26)
 if(e.code==='Minus')visit(27)
 if(e.code==='End'){e.preventDefault();visit(29)}
 if(e.code==='Home'){e.preventDefault();visit(28)}
 if(e.code==='PageUp'){e.preventDefault();visit(30)}
 if(e.code==='PageDown'){e.preventDefault();visit(31)}
 if(e.code==='Delete'){e.preventDefault();visit(32)}
 if(e.code==='F1'){e.preventDefault?.();visit(e.shiftKey?35:33)}
 if(e.code==='Backspace'){e.preventDefault?.();visit(34)}
 if(e.code==='Semicolon')operate.press()
 if(e.code==='F10'){e.preventDefault?.();visit(20)}
 if(c==='KeyU')visit(12)
 if(c==='KeyI')observeFreight('pallet')
 if(c==='KeyJ'){
   if(freight?.mode!=='shipping'&&freight?.u.l.manual&&!freight.u.delivered)chips[1].onclick()
   else observeFreight('case')
 }
 if(c==='KeyO')observeFreight('order')
 if(c==='KeyE')observeFreight('truck')
 if(c==='KeyY')observeFreight('wrap')
 if((e.code==='F2'||e.code==='F3')&&e.shiftKey){e.preventDefault();visit(e.code==='F2'?36:37)}
 if((e.code==='F2'||e.code==='F3')&&!e.shiftKey){e.preventDefault();if(e.code==='F2')observeFreight('yard');else visit(13)}
 if(e.code==='F6'&&e.shiftKey){e.preventDefault();visit(39);return}
 if(/^F[6789]$/.test(e.code)){e.preventDefault();visit(8+ +e.code[1])}
 if(e.code==='F4'&&e.shiftKey){e.preventDefault();visit(38);return}
 if(e.code==='F4'&&!e.altKey){e.preventDefault();observeFreight('shipping')}
 if(e.code==='Period')changeMood()
 if(e.code==='IntlBackslash')figures()
 if(c==='KeyZ')sound.toggle()
 if(c==='KeyK')observeFreight('container')
 if(c==='KeyG'&&(tracked||freight)){if(ended&&!follow)goOn();else guideCamera(!follow)}
 if(c==='KeyB'){
  if(!tracked||!returnView&&fleetTime>=tracked.at+tracked.until)watch(6)
  else{ returnView=!returnView;guideCamera(true) }
 }
 if(c==='KeyN')watch(tracked?.pallet?2:1)
 if(c==='KeyV')before=0,rate=rate===1?3:rate===3?8:1
 if(e.code==='Space'){e.preventDefault();paused=!paused}
 if(follow&&['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code))guideCamera(false)
 if(/^Digit[0-9]$/.test(e.code))visit((+e.code[5]+9)%10)
 if(c==='KeyM')setPlan(!plan)
 if(e.code==='Escape'){setPlan(false);if(ride.on)toast(ride.leave()||'')}
 if(c==='KeyH'&&plan)setPlan(false)
 if(c==='KeyH'){hud.hidden=!hud.hidden;if(hud.hidden)toast('H: Anzeigen einblenden')}
 if(c==='KeyQ'){governor.cycle();applyQuality();remember(governor)}
 if(c==='KeyF')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false;pull=-1;Object.assign(stick,{id:null,a:0,b:0});gaze.id=null;knob.hidden=true}
function dragHelp(){hint.textContent='Ziehen oder mit Pfeiltasten umsehen'}
el.onmousedown=()=>{
 // With the pointer captured, a click operates what is in reach.
 if(document.pointerLockElement){operate.press();return}
 if(plan){setPlan(false);return}
 welcome.hidden=true
 // A click while the camera follows does nothing. Only a real drag takes over.
 if(follow){pull=0;return}
 grab()
}
let pull=-1
function grab(){
 drag=true
 try{if(!el.requestPointerLock)return dragHelp();el.requestPointerLock()?.catch(dragHelp)}catch{dragHelp()}
}
onmouseup=()=>{drag=false;pull=-1}
// Touch: the left thumb walks, the right one looks around.
const stick={id:null,x:0,y:0,a:0,b:0},gaze={id:null,x:0,y:0},knob=document.querySelector('#stick')
const touchMode=()=>{
 if(touched)return
 touched=true
 document.body.classList.add('touch')
 // Key letters mean nothing without a keyboard.
 for(const b of document.querySelectorAll?.('#start,#pickNow,#ride,#lids,#freight button')||[]){b.full??=b.textContent;b.textContent=label(b.textContent)}
}
// A laptop with a touchscreen gets its key hints back as soon as the mouse is used.
document.addEventListener?.('pointerdown',e=>{
 if(e.pointerType!=='mouse'||!touched||handheld())return
 touched=false;document.body.classList.remove('touch','menu')
 for(const b of document.querySelectorAll('#start,#pickNow,#ride,#lids,#freight button'))if(b.full)b.textContent=b.full
 document.querySelector('#start').textContent=tracked||freight?'T   Verfolgung beenden':'T   Auftrag verfolgen'
},true)
if(handheld())touchMode()
function touch(e){
 if(e.type==='touchstart'){touchMode();if(plan){setPlan(false);e.preventDefault();return}}
 e.preventDefault()
 for(const t of e.changedTouches){
  if(e.type==='touchstart'){
   document.body.classList.remove('menu')
   if(t.clientX<innerWidth*.45&&stick.id===null){
    Object.assign(stick,{id:t.identifier,x:t.clientX,y:t.clientY,a:0,b:0})
    knob.hidden=follow;knob.style.left=t.clientX+'px';knob.style.top=t.clientY+'px';knob.style.setProperty('--x','0px');knob.style.setProperty('--y','0px')
   }else if(gaze.id===null)Object.assign(gaze,{id:t.identifier,x:t.clientX,y:t.clientY})
  }else if(e.type==='touchmove'){
   // While the camera follows an order, a tap does nothing. Only a real drag takes over.
   if(follow){
    const from=t.identifier===stick.id?stick:t.identifier===gaze.id?gaze:null
    if(!from||Math.hypot(t.clientX-from.x,t.clientY-from.y)<14)continue
    guideCamera(false);from.x=t.clientX;from.y=t.clientY;knob.hidden=from!==stick
    knob.style.left=t.clientX+'px';knob.style.top=t.clientY+'px'
   }
   if(t.identifier===stick.id){
    const x=t.clientX-stick.x,y=t.clientY-stick.y,far=Math.max(1,Math.hypot(x,y)/46)
    stick.a=x/far/46;stick.b=-y/far/46
    knob.style.setProperty('--x',x/far+'px');knob.style.setProperty('--y',y/far+'px')
   }else if(t.identifier===gaze.id){
    yaw-=(t.clientX-gaze.x)*.0048;pitch-=(t.clientY-gaze.y)*.0048;gaze.x=t.clientX;gaze.y=t.clientY
   }
  }else{
   if(t.identifier===stick.id){Object.assign(stick,{id:null,a:0,b:0});knob.hidden=true}
   if(t.identifier===gaze.id)gaze.id=null
  }
 }
}
for(const k of ['touchstart','touchmove','touchend','touchcancel'])el.addEventListener?.(k,touch,{passive:false})
const more=document.querySelector('#more')
more.onclick=()=>{setPlan(false);document.body.classList.toggle('menu');more.setAttribute('aria-expanded',String(document.body.classList.contains('menu')))}
document.addEventListener?.('click',e=>{if(e.target.closest?.('#freight button:not(.handy),#start,#pickNow,#ride,#lids'))document.body.classList.remove('menu')})
document.querySelector('#planButton').onclick=()=>{welcome.hidden=true;document.body.classList.remove('menu');setPlan(!plan)}
document.querySelector('#speed').onclick=()=>onkeydown({code:'KeyV'})
document.querySelector('#hold').onclick=()=>{paused=!paused}
document.querySelector('#grade').onclick=()=>onkeydown({code:'KeyQ'})
document.querySelector('#tone').onclick=e=>{sound.toggle();const on=document.querySelector('#sound').getAttribute('aria-pressed')==='true';e.target.textContent=on?'Ton ausschalten':'Ton einschalten';if(!on&&!(globalThis.AudioContext||globalThis.webkitAudioContext))toast('Dieser Browser gibt keinen Ton aus.')}
// A clicked button gives the keyboard back; a button reached with Tab keeps it.
document.addEventListener?.('click',e=>{if(e.detail>0)e.target.closest?.('button')?.blur()})
if(!globalThis.studioImage){
 welcome.hidden=false
 document.querySelector('#welcomeFlight').onclick=()=>flyTour()
 document.querySelector('#welcomeTour').onclick=()=>{welcome.hidden=true;toggleWatch()}
 document.querySelector('#welcomeJourney').onclick=()=>follow1(1)
 document.querySelector('#welcomeShift').onclick=()=>{openDesk(true);document.querySelector('#cockpitPlay').onclick()}
 document.querySelector('#welcomeWalk').onclick=()=>{welcome.hidden=true}
 document.querySelector('#welcomeLanguage').onclick=()=>{location.href=English.other()}
 // For the keyboard. Safari would frame the button on a phone as if it were chosen.
 if(!globalThis.matchMedia?.('(pointer:coarse)')?.matches)document.querySelector('#welcomeTour').focus?.()
}
let opening=globalThis.studioImage?'':String(globalThis.location?.hash??'')
globalThis.addEventListener?.('hashchange',()=>{const h=String(location.hash);if(h.length>1)opening=h})
// Phones take the graphics away from a page in the background. Most of what was on the card
// exists nowhere else, so the page starts anew, at the same place, as soon as it is seen again.
function restart(){
 const at=[cam.position.x,cam.position.y,cam.position.z,yaw,pitch,hour?times[hour].name:''];let again=0
 try{
  const q=JSON.parse(sessionStorage.getItem('ssi-neu')||'[]').filter(t=>Date.now()-t<18e4);again=q.length;q.push(Date.now());sessionStorage.setItem('ssi-neu',JSON.stringify(q))
  // Lost twice within three minutes: this device needs less. Lost again: the visitor decides.
  if(again){governor.level=0;governor.auto=true;remember(governor)}
 }catch{again=9}
 if(again>1)return
 try{if(!follow)history.replaceState(null,'',writeLink(...at))}catch{}
 location.reload()
}
el.addEventListener?.('webglcontextlost',()=>{
 globalThis.grafikverlust?.();alive()
 if(!document.hidden)setTimeout(restart,400);else document.addEventListener('visibilitychange',()=>{if(!document.hidden)restart()},{once:true})
})
globalThis.addEventListener?.('pagehide',alive)
// The plan is also a menu: a click near a number goes there.
document.querySelector('#map').onclick=e=>{
 if(!plan)return
 const b=e.target.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*640-320)/mapScale,z=((e.clientY-b.top)/b.height*504-252)/mapScale+hall.mid
 // A label counts as a whole, a place by its distance.
 const [i,far]=planLabels(large?9:5).map(l=>[planKeys.indexOf(l.t),Math.min(Math.hypot(l.px-x,l.pz-z),flows?1e9:Math.hypot(Math.max(0,Math.abs(l.x-x)-l.w/2),Math.max(0,Math.abs(l.z-z)-l.h/2)))]).sort((a,b)=>a[1]-b[1])[0]
 if(far<640/mapScale/b.width*30)visit(i)
}
document.onpointerlockerror=dragHelp
document.onpointerlockchange=()=>{
 clearTimeout(helpTimer)
 const active=!!document.pointerLockElement
 document.body.classList.remove('play')
 hint.textContent=active?'Esc gibt die Maus frei':'Klicken zum Umsehen'
 if(active)helpTimer=setTimeout(()=>document.body.classList.add('play'),3600)
}
onmousemove=e=>{
 if(pull>=0&&follow&&(pull+=Math.hypot(e.movementX,e.movementY))>14){pull=-1;const flown=tour.on,went=journey.on;guideCamera(false);toast(went?'Verfolgung beendet. Umschalt + Enter: nochmals starten':flown?'Rundflug beendet. Enter: nochmals starten':'Kamera gelöst. G: wieder folgen');grab()}
 if(!plan&&(document.pointerLockElement||drag)){yaw-=e.movementX*.002;pitch-=e.movementY*.002}}
onresize=()=>{
 const page=document.documentElement,wide=page?.clientWidth||innerWidth,tall=page?.clientHeight||innerHeight
 cam.aspect=wide/tall;cam.updateProjectionMatrix()
 const level=levels[governor.level]
 const size=picture(level,wide,tall,devicePixelRatio)
 r.setPixelRatio(size.ratio);r.setSize(wide,tall)
 const {width:w,height:h}=el
 post3d.resize(...size.inner(w,h),level,w,h)
}
function applyQuality(){
 const level=levels[governor.level]
 detail=governor.detail;probes.fineOn.value=level.fine
 if(sun.shadow.mapSize.x!==level.shadow){sun.shadow.mapSize.set(level.shadow,level.shadow);sun.shadow.map?.dispose();sun.shadow.map=null}
 // The mirrors have the format of the main picture. Another one would cost every program a second start.
 const soft=samplesOf(level),grade=()=>{for(const t of [post3d.target,floor.getRenderTarget(),pond.getRenderTarget()])if(t.samples!==soft){t.samples=soft;t.dispose()}}
 // Another number of samples starts every program anew. While the visitor walks around that happens
 // part by part in a corner, and the picture follows when all are ready.
 if(!stage||!probed)grade()
 else if(post3d.target.samples===soft)regrade=null
 else regrade=(function*(){
  const corner=post3d.target.clone();corner.samples=soft;corner.setSize(16,16)
  for(const o of stage.cast(null,true)){stage.play([o],false,corner);yield}
  corner.depthTexture?.dispose();corner.dispose();grade();post3d.reset()
 })()
 floor.material.uniforms.shine.value=level.mirror?16:1
 for(const m of [floor,pond])m.getRenderTarget().setSize(level.mirror||2,Math.round(level.mirror*9/16)||2)
 if(!level.mirror&&r.getContext){
  const tone=r.getClearColor(new T.Color()),opaque=r.getClearAlpha()
  r.setClearColor(new T.Color().copy(scene.fog.color).multiplyScalar(.6),1);for(const m of [floor,pond]){r.setRenderTarget(m.getRenderTarget());r.clear()}
  r.setRenderTarget(null);r.setClearColor(tone,opaque)
 }
 r.shadowMap.autoUpdate=!!globalThis.studioImage;r.shadowMap.needsUpdate=true
 sun.shadow.radius=(day.night.value?2.6:times[hour].sky.over?4:1)*Math.max(1.5,3.2*level.shadow/3072);shadowBias()
 modeLabel.textContent=governor.label;document.querySelector('#grade').textContent='Grafik: '+governor.label
 onresize()
}
applyQuality()
function free(x,z){
 if(cam.position.x< -80)return x>=-117.98&&x<=-80.64&&z>=66.43+NORTH&&z<=67.77+NORTH
 if(Math.abs(x)>78.19||z<hall.from+.62||z>hall.to-.62)return false
 if(docks.blocked(x,z)&&!docks.blocked(cam.position.x,cam.position.z))return false
 if(bridge)return Math.abs(bridge.alongX?z-bridge.z:x-bridge.x)<.34
 if(deck)return z>=8.73&&z<=10.47&&x>=-53.76||Math.abs(x)<(z<11.3?1.05:20.6)&&z>10.4&&z<22.6&&!upper.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.21&&Math.abs(z-b)<d/2+.21)
 if(x>53&&x<stairFoot+.2&&z>8.24&&z<10.96&&!(x>stairFoot-.6&&z>=8.73&&z<=10.47))return false
 if(!bridge&&annex.blocked(x,z,cam.position))return false
 if(!bridge&&extras.blocked(x,z)&&!extras.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&training.blocked(x,z)&&!training.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&heavyLift.blocked(x,z)&&!heavyLift.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&freezer.blocked(x,z)&&!freezer.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&longGoods.blocked(x,z)&&!longGoods.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&baler.blocked(x,z)&&!baler.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&putWall.blocked(x,z)&&!putWall.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&washer.blocked(x,z)&&!washer.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&mobileRacks.blocked(x,z)&&!mobileRacks.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&amadeus.blocked(x,z)&&!amadeus.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&tourLanes.blocked(x,z)&&!tourLanes.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&empties.blocked(x,z)&&!empties.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&reachTruck.blocked(x,z)&&!reachTruck.blocked(cam.position.x,cam.position.z))return false
 if(!bridge&&relief.blocked(x,z)&&!relief.blocked(cam.position.x,cam.position.z))return false
 // A bot may have stopped at the stored camera position during a follow
 // shot. In that case, allow steps away from it but never towards it.
 if(z>=-6.78&&z<=14.7&&bots.some(({position:p})=>{
   const gap=Math.hypot(p.x-x,p.z-z)
   return gap<.758&&gap<=Math.hypot(p.x-cam.position.x,p.z-cam.position.z)
 }))return false
 return !blocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.21&&Math.abs(z-b)<d/2+.21)
}
function move(dt){
 if(plan||follow||desk.on)keys={}
 if(ride.on&&(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||stick.a||stick.b)){const said=ride.leave();if(said)toast(said);keys={}}
 let a=+!!keys.KeyD-!!keys.KeyA+stick.a,b=+!!keys.KeyW-!!keys.KeyS+stick.b
 yaw+=dt*1.55*(+!!keys.ArrowLeft-!!keys.ArrowRight)
 pitch=T.MathUtils.clamp(pitch+dt*(+!!keys.ArrowUp-!!keys.ArrowDown),-1.42,1.42)
 let speed=dt*(keys.ShiftLeft||keys.ShiftRight?8:3.37)/Math.max(1,Math.hypot(a,b))
 let p=cam.position,dx=speed*(a*Math.cos(yaw)-b*Math.sin(yaw)),dz=-speed*(b*Math.cos(yaw)+a*Math.sin(yaw))
 const pieces=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.118))
 const sx=p.x,sz=p.z
 if(dx||dz)for(let i=0;i<pieces;i++){
  if(free(p.x+dx/pieces,p.z))p.x+=dx/pieces
  if(free(p.x,p.z+dz/pieces))p.z+=dz/pieces
 }
 steps+=Math.hypot(sx-p.x,sz-p.z)*3.3

 if(p.x>=stairFoot+.2)deck=false
 else if(p.x>stairFoot-.6&&p.x<stairFoot+.2&&p.z>=8.73&&p.z<=10.47)deck=true
 const ahead=c=>Math.abs(c.alongX?p.x-c.x:p.z-c.z)-c.half-c.run
 if(bridge&&(ahead(bridge)>=0||p.x< -80))bridge=null
 bridge??=crossovers.find(c=>ahead(c)<0&&ahead(c)>-.35&&Math.abs(c.alongX?p.z-c.z:p.x-c.x)<.34)??null
 p.y=1.67+Math.sin(steps)*(calm?0:.016)+ground(p.x,p.z)
 if(ride.on){deck=false;bridge=null;const d=ride.hold(p);if(d===null){yaw=ride.heading;pitch=-.16}else yaw+=d}
 cam.rotation.set(pitch,yaw,0,'YXZ')
 let id=p.y>2.05&&!bridge?p.z>10.9?7:8:p.x< -57?3:p.x>57?4:p.z< -1?0:p.z>=10&&p.z<16&&p.x< -43?6:p.z<11?1:p.z<24.9?2:p.z<31||Math.abs(p.x)<24?9:5
 if(p.z< -61)id=p.x>53?12:p.z<111+NORTH?10:11
 if(p.x< -80)id=13
 if(p.y<2.05&&p.z>-60&&p.z<-11)id=p.x>60.5||p.x>57&&p.z<-11?15:p.x>12?14:id
 if(p.y<2.05&&p.z>31&&p.x>-55&&p.x<-23)id=16
 if(p.y<2.05&&p.z>12.5&&p.z<24.4&&p.x>62&&p.x<79)id=17
 if(p.y<2.05&&p.x>73&&p.x<=80&&p.z>=24.4&&Math.abs(p.z-35)>4&&p.z<49)id=39
 if(p.y<2.05&&p.x>30&&p.x<48.6&&p.z>3.8&&p.z<31.5)id=18
 if(p.y<2.05&&p.x>32&&p.x<57&&p.z>-15&&p.z<-3.4)id=19
 if(p.y<2.05&&p.x>33&&p.x<62&&p.z>53)id=20
 if(p.y<2.05&&p.x>46.2&&p.x<56&&p.z>-38.5&&p.z<-29)id=22
 if(p.y<2.05&&p.x>46.6&&p.x<57&&p.z>12&&p.z<22.4)id=23
 if(p.y<2.05&&p.x>44.9&&p.x<60&&p.z>-57&&p.z<-42)id=24
 if(p.y<2.05&&p.x<-70.5&&p.z>12&&p.z<31)id=25
 if(p.y<2.05&&p.x>9.5&&p.x<24&&p.z>26.5&&p.z<45.5)id=26
 if(p.y<2.05&&p.x>-57.3&&p.x<-46.8&&p.z>17.8&&p.z<30.8)id=27
 if(p.y<2.05&&p.x>-32.2&&p.x<-23&&p.z>33&&p.z<48)id=28
 if(p.y<2.05&&p.x>-16.8&&p.x<.4&&p.z>49.4&&p.z<57.3)id=29
 if(p.x>=-80&&p.z>fireWall.z)id=p.x>-17&&p.x<(p.z<90?-9.3:-17)?31:p.x>-30.5&&p.x<=-17&&p.z<90?32:p.x>31.9&&p.z<89?33:p.x>-14&&p.x<32.5&&p.z<92.2?30:p.x>-28.5&&p.x<19&&p.z>90.4?34:p.x>=19&&p.z>=88.6?35:p.x<-59.6&&p.z>87.2?38:p.x<-28.5&&p.z>90.2?37:p.x<=-30.5?36:40
 {const cold=freezer.inside(p.x,p.z)&&p.y<2.05;if(cold!==chilled){chilled=cold;document.body.classList.toggle('cold',cold);if(cold)toast('−24 °C. Bitte nicht zu lange bleiben.')}}
 document.querySelector('#zone').textContent=id===13?'Aussenbereich':(id<30||id===39?'Halle A':'Anbau Süd')+'    /    Zone '+num(id+1)
 document.querySelector('#place').textContent=['SSI Flexi','FastBots','Pick Station','Wareneingang','Versand','Palettierung','Ladestationen','Leitstand','Besuchergalerie','Sortierung','SSI Exyz','Schmalganglager','Versand · WA 03 / 04','Westhof · Steg','Kleinteile und Leergut','Versandpuffer','Packmittel','Tourenrutschen','Taschensorter','Konfektionierung','Reserveregal','Qualitätsprüfung mit FTF','Piece Picking · Dauertest','Verschieberegal','Behälterwaschanlage','Ballenpresse','Langgutlager','Tiefkühllager','Schwerteile','Staplerschulung','AutoStore','Put-to-Light-Wand','Packlinie 5','Quergurtsorter','Behältertechnik','Tourenpuffer · WA 16','Paletten-Kanallager','Case Picking','Leergutrücknahme','Paketverladung','Anbau Süd'][id]
 // The small map is painted at a quarter of the picture rate, that is still 15 times a second.
 // On a phone it is as wide as a thumb: five times a second and a quarter of the pixels do.
 const small=weak()&&!large&&!plan,wide=small?320:1280
 if(!large&&!plan&&frames%(small?6:4)&&!globalThis.studioImage)return
 if(map.canvas&&map.canvas.width!==wide){map.canvas.width=wide;map.canvas.height=wide*.7875}
 map.save();map.scale(wide/640,wide/640);map.clearRect(0,0,640,504);map.translate(320,252);map.scale(mapScale,mapScale);map.translate(0,-hall.mid)
 map.fillStyle=flows?'#2f3b47':'#63717e'
 for(let [x,z,w,d] of blocks)map.fillRect(x-w/2,z-d/2,w,d)
 map.strokeStyle='#acc4d4';map.lineWidth=.6;map.strokeRect(-80,hall.from,160,hall.length)
 map.fillStyle='#acc4d4';{let x=-80;for(const [a,b] of [...fireWall.gates,[80,80]]){map.fillRect(x,fireWall.z-.4,a-x,.8);x=b}}
 map.fillStyle='#bfc9ce';map.fillRect(-54,8.46,stairFoot+54,2.28)
 map.font='3.6px Arial';map.fillStyle='#8fb0c4';map.textAlign='center'
 if(!large&&!flows)for(const [t,x,z] of [['PALETTENLAGER',-12,-157.5],['KLEINTEILE',29,-58.5],['LEERGUT',34,-16],['VERSANDPUFFER',69,-59],['PACKMITTEL',-39,33.5],['WERKSTATT',14.6,50],['PAUSE',25,-8],['KONFEKTIONIERUNG',44,-3],['TOURENRUTSCHEN',60,9.4],['VERSAND',70,30.5],['WARENEINGANG',-66,-44],['AUTOSTORE',10,77],['LINIE 5',-21,77],['SORTER',52,75.2],['BEHÄLTERTECHNIK',-4,98.2],['TOURENPUFFER',47,96.6],['KANALLAGER',-42,76.5],['CASE PICKING',-46,95.4],['LEERGUT',-69,95.4]])map.fillText(t,x,z)
 map.textAlign='left'
 if(flows)paintStreams(map,large?'large':plan?'plan':'small')
 else if(plan)for(const l of planLabels(large?9:5)){map.fillStyle='#ffda00';map.beginPath();map.arc(l.px,l.pz,large?1.6:.9,0,7);map.fill();if(l.far){map.strokeStyle='#ffda0099';map.lineWidth=.45;map.beginPath();map.moveTo(l.px,l.pz);map.lineTo(l.x+(l.px<l.x?-l.w/2:l.px>l.x+l.w/2?l.w/2:l.px-l.x),l.z+(l.pz<l.z?-l.h/2:l.pz>l.z?l.h/2:0));map.stroke()}
  map.fillStyle='#0c151ed9';map.fillRect(l.x-l.w/2,l.z-l.h/2,l.w,l.h);map.fillStyle='#fff';map.font=l.font;map.textAlign='center';map.fillText(l.t,l.x,l.z+l.h*.31)}
 map.textAlign='left'
 // Loads, trucks and people of the supporting areas.
 if(!flows){map.fillStyle='#d9b400';for(const l of annex.flow.loads)map.fillRect(l.x-.6,l.z-.6,1.2,1.2)
 for(const m of annex.flow.movers){map.fillStyle=/fork|train/.test(m.kind)?'#ff9a2e':m.kind==='bot'?'#62e6bc':'#ffffff';map.beginPath();map.arc(m.x,m.z,/fork|train/.test(m.kind)?1.5:1,0,7);map.fill()}}
 // The annex at work: robots on the grid, parcels on the ring, totes, pallets, vehicles and people, faults.
 {const q=(l,c,w)=>{map.fillStyle=c;for(const o of l)if(o)map.fillRect(o.x-w/2,o.z-w/2,w,w)},R=toteLine.line,P=casePick.pick,C=casePick.store,V=tourLanes.tours,B=putWall.sorter.sorter,E=empties.station
  if(!flows){q(autoStore.store.robots,'#ff6b5e',1);q(B.load.map((p,k)=>p&&B.place(p,1,k)),'#e0ad72',.9);q(putWall.wall.spur.cartons.map(c=>({x:F.southX,z:fromZ+c.s})),'#e0ad72',.9);q([...R.totes,...P.totes,...E.loose,...E.unit?.totes.filter(t=>!t.group)??[]],'#5fd08a',.8);q([...R.pallets,...V.pallets,...P.pallets,...[...E.pallets,...E.piles].filter(o=>!E.dock.d||o.x>-79.5),...C.main,...C.docks.flatMap(d=>d.d?[]:d.list),C.car.held],'#d9b400',1.1)
  for(const m of [...V.cars,C.car,E.truck]){map.fillStyle='#ff9a2e';map.beginPath();map.arc(m.x,m.z,1.4,0,7);map.fill()}for(const m of [...B.people,...relief.rounds.people]){map.fillStyle='#fff';map.beginPath();map.arc(m.x,m.z,.8,0,7);map.fill()}}
  if(time%1<.6)for(const f of cockpit.active){const [x,,z]=troubles[f.key];map.strokeStyle='#ff3b30';map.lineWidth=1.2;map.beginPath();map.arc(x,z,4,0,7);map.stroke()}}
 flowMap()
 map.translate(p.x,p.z);map.rotate(-yaw);map.fillStyle='#ffea00';map.beginPath();map.moveTo(0,-4.52);map.lineTo(3.08,3.12);map.lineTo(0,1.85);map.lineTo(-3.08,3.12);map.fill();map.restore()
}
const cardClock=stopwatch(r.getContext?.())
let last=performance.now(),time=10.86,frames=0,touchedAt=-1e9
if(stage)for(const k of ['pointermove','touchmove'])document.addEventListener(k,()=>{touchedAt=performance.now()},{passive:true})
// Whose turn it is, and how much time the plant gets. Only while somebody walks around on the simplest level: whoever
// follows a load, changes the pace or waits for new light gets everything in every picture.
function share(dt){
 const on=governor.thrifty&&governor.rate===30&&!levels[governor.level].mirror&&!paused&&rate===1&&!follow&&!ride?.on&&!tracked&&!freight&&!tour.on&&!journey.on&&!desk.on&&!turning&&probed&&!developing&&!duePhotos.length&&!aside&&!regrade&&!globalThis.studioImage&&!loose.whole
 relay.part=loose.part=on?relay.part===1?2:1:0;relay.owed+=dt
 if(relay.part===2)return -1
 const all=relay.owed;relay.owed=0;return all
}
function frame(now){
 // The cap for phones: a picture that comes too early is left out as a whole.
 const cap=governor.thrifty&&plan?30:governor.rate
 // The simple picture leaves time for the work on the full one, more so while nobody moves.
 const busy=draft?.on&&(Object.values(keys).some(Boolean)||drag||follow||now<touchedAt+400);if(draft?.on)hurry(r.getContext(),!busy)
 if(draft?.on&&now-last<(busy?25:75)){requestAnimationFrame(frame);return}
 if(cap&&now-last<1000/cap-6.5){requestAnimationFrame(frame);return}
 if(cap===governor.rate&&!draft?.on&&governor.sample(now-last,cardClock.read()))applyQuality()
 if(governor.auto&&governor.steady>2e4){governor.steady=-1e9;remember(governor)}
 if(frames===240&&!draft?.on)alive()
 if(++frames%Math.max(2,governor.every)===1)r.shadowMap.needsUpdate=true
 let dt=Math.min(.08,(now-last)/1000);last=now;time+=dt
 const visitor=!away()&&cam.position.z>-7&&cam.position.z<15?cam.position:null
 const plant=share(dt)
 if(plant>=0)inventory.advance(paused?0:plant*rate);landscape.sway(time);weather.follow(cam.position,time);room.update(time);if(plant>=0)wing.update();insight.update(dt,innerWidth,innerHeight,touched,hud.hidden||tour.on||journey.on||follow||desk.on);operate.update(!follow&&!desk.on&&!tour.on&&!deck&&!bridge&&!plan);control.update(inventory)
 cockpit.hold();advanceFleet(paused?0:dt*rate,visitor,plant<0?-1:paused?0:plant*rate);if(!paused){const ran=dt*rate;cockpit.advance(ran,cockpit.clocks.grid);duty.step(ran)}desk.step(dt,paused);blink(time);if(time>wallDue&&cam.position.y>5&&cam.position.z>10&&cam.position.z<64){wallDue=time+2;paintWall(annexScreen.image,cockpit,annexScreen.userData.size);annexScreen.needsUpdate=true;room.tell(shiftReport())}if(plant>=0)updateOrders(fleetTime)
 // Say so before the whole plant waits for somebody standing in the lane.
 inLane=visitor&&!paused&&transit.vehicles.some(v=>v.blocked&&Math.hypot(v.x-visitor.x,v.z-visitor.z)<1.8)?inLane+dt:Math.max(0,inLane-dt*.25);if(inLane>6){inLane=-40;toast('Du stehst im Fahrweg der FastBots. Bitte einen Schritt zur Seite gehen.')}
 onWay=!away()&&!paused&&docks.loaders.list.some(a=>a.blocked)?onWay+dt:Math.max(0,onWay-dt*.25);if(onWay>6){onWay=-40;toast('Du stehst einer Person im Weg. Sie muss an das andere Tor.')}
 move(dt)
 if((tracked?.south||tracked?.cross)&&transferAge(tracked,fleetTime)>=tracked.end)goSouth(tracked)
 if(tracked)focusLoad()
 if(freight)focusFreight()
 if(tour.on){if(!follow||tracked||freight)tour.end();else tour.step(dt)}
 if(journey.on){if(!follow||tracked||freight)journey.end();else journey.step(dt,paused)}
 if(fair.armed){fair.step(dt,!paused&&(tour.on||journey.on||duty.on&&desk.on||follow&&!ended));showFair()}
 if(opening&&frames>3){const h=opening;opening='';openLink(h)}
 animate(fleetTime)
 if(!probed&&!draft?.on&&scene.environment&&(texturesReady()||frames>200)){probed=1;captureProbes()}
 else if(draft?.on);
 else if(prints.left&&frames%3)prints.paint(q=>distance(q),4)
 else if(aside){if(frames%3===0&&aside.next().done)aside=null}
 else if(duePhotos.length&&(texturesReady()||frames>200)&&(turning||frames%3===0))photoStep()
 else if(regrade&&frames%5===0&&regrade.next().done)regrade=null
 // Behind the panel of the control room every fourth picture is enough while the annex runs ahead.
 if(!desk.on||!desk.busy||frames%4===0){cardClock.start();if(draft?.on)draft.draw();else draw(dt);cardClock.stop()}showProgress()
 sound.frame(cam,bots,transit,inventory,fleetTime,steps,paused,follow,!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD))
 requestAnimationFrame(frame)
}
// Thousands of groups only carry positions for instanced parts. The renderer
// need not visit them in each of its passes; refresh() still does.
function prune(o){
 const keep=[],bare=[]
 for(const c of o.children)(prune(c)?keep:bare).push(c)
 if(keep.length||o.isMesh||o.isLight||o.isLine||o.isPoints||o.isBone||o===scene){
  if(bare.length){o.children=keep;for(const c of bare)c.traverse(x=>loose.list.push(x))}
  return true
 }
 return false
}
softSpots.finish()
prune(scene)
{
 // Moving parents that also draw something themselves join the list; for them
 // refresh() has already done the work and the second look costs nothing.
 const index=new Map(loose.list.map((o,i)=>[o,i])),reach=[],span=[],hung=[]
 for(const [number,d] of dynamic.entries()){
  d.fresh=[]
  d.mesh.geometry.boundingSphere||d.mesh.geometry.computeBoundingSphere()
  const {at,tint}=d,n=d.runs.length,total=d.mesh.count,ball=Math.max(1,d.mesh.geometry.boundingSphere?.radius||1)
  const flat={live:0,order:new Int32Array(n),slot:new Int32Array(n),size:new Int32Array(n),first:new Int32Array(n),far:Float32Array.from(d.runs,a=>a.far),at:new Int32Array(n).fill(-1),seen:new Int32Array(n).fill(-1),local:new Float32Array(total*16),color:new Float32Array(total*3)}
  let first=0
  d.runs.forEach((run,i)=>{
   if(!index.has(run.parent)){index.set(run.parent,loose.list.length);loose.list.push(run.parent)}
   const s=flat.slot[i]=index.get(run.parent),{local,color}=flat;flat.size[i]=run.list.length;flat.first[i]=first
   let far=reach[s]||0
   for(const k of run.list){
    const o=16*first,j=16*k;for(let e=0;e<16;e++)local[o+e]=at[j+e]
    for(let e=0;e<3;e++)color[3*first+e]=tint[3*k+e]
    far=Math.max(far,Math.sqrt(at[j+12]**2+at[j+13]**2+at[j+14]**2)+.87*Math.sqrt(at[j]**2+at[j+1]**2+at[j+2]**2+at[j+4]**2+at[j+5]**2+at[j+6]**2+at[j+8]**2+at[j+9]**2+at[j+10]**2)*ball+.3);first++
   }
   reach[s]=far
   span[flat.slot[i]]=Math.max(span[flat.slot[i]]||0,(run.far*(run.far<230?1.25:1))**2)
   ;(hung[flat.slot[i]]??=[]).push(number,i)
  })
  d.runs=flat;d.at=d.tint=null
 }
 const n=loose.list.length
 // A part is hidden together with the group it hangs on.
 loose.up=Int32Array.from(loose.list,(o,i)=>{for(let p=o.parent;p;p=p.parent){const k=index.get(p);if(k!==undefined&&k<i)return k}return -1})
 // The runs of every group, one after the other: number of the mesh, number of the run.
 loose.hung=Int32Array.from(hung.flat().filter(v=>v!==undefined));loose.from=new Int32Array(n+1);for(let i=0;i<n;i++)loose.from[i+1]=loose.from[i]+(hung[i]?.length??0)
 loose.rest=new Uint8Array(n);loose.shown=new Uint8Array(n);loose.version=new Uint32Array(n)
 loose.now=new Float32Array(n*16);loose.past=new Float32Array(n*16);loose.moved=new Int32Array(n).fill(-1)
 for(const k of 'xyz')loose[k]=new Float32Array(n)
 loose.list.forEach((o,i)=>{o.looseAt=i});loose.idle=new Uint8Array(n);loose.mute=new Uint8Array(n);loose.calls=new Uint8Array(n);for(const g of articles.all)if(g.looseAt!==undefined&&g.parent===scene)loose.calls[g.looseAt]=1
 loose.sight=new Uint8Array(n);loose.gap=new Float32Array(n);loose.reach=Float32Array.from({length:n},(_,i)=>reach[i]??0);loose.span=Float32Array.from({length:n},(_,i)=>span[i]??0)
}
const roll=r.getContext&&createFlat({T,r,scene,sun})
relay.people(workforce);loose.group=k=>relay.group(k)
// Lets the graphics driver translate all shaders side by side, then draws with each of them once and
// photographs the surroundings, all of it in short steps before the first picture.
// While it is at work the visitor already walks around in the simple picture.
async function letIn(report){
 if(!stage)return warm(report)
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();unify(scene,hourly)
 draft.about({skip:[floor.material,pond.material],solid:[slab.material,yardMirror.ground.material,marking],thin:new Map([[wireMat,.12]]),tones:new Map([[slab.material,new T.Color(0x9a9b9c)],[yardMirror.ground.material,new T.Color(0x6d6e6f)]])})
 for(const until=performance.now()+15000;!draft.ready&&performance.now()<until;)await stage.rest(8)
 draft.start();await stage.settled();r.getContext().paced?.release()
 setTimeout(()=>{if(draft.on&&welcome.hidden)toast('Einfache Ansicht. Die Details folgen gleich.')},2500)
 warm(()=>{}).then(()=>{draft.end();frames=0;last=performance.now()},e=>globalThis.ladefehler?.(e))
}
async function warm(report){
 if(!stage){warmed=true;return}
 // The way the visitor will look: otherwise the head turns only with the first picture.
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
 const gl=r.getContext(),target=post3d.target,until=performance.now()+600000,late=()=>performance.now()>until
 unify(scene,hourly);r.setRenderTarget(target);r.compile(scene,cam);r.setRenderTarget(null)
 // Nor without what is solid and in view from the start: the floor above all. Only people, signs on glass and the like may follow.
 if(gl.paced){for(const p of stage.solid(slab.material,yardMirror.ground.material))core.add(p);gl.paced.prefer([...core].map(p=>p.program))}
 // The pictures go to the graphics card while the driver translates. Those still on their way are not
 // worth a long wait: each one appears as soon as it is there.
 // Never behind work the card has not finished: a picture handed over then holds up the page.
 // Signs out of sight are painted between the first pictures, or at once when somebody looks there.
 await stage.settled();await inTurns(due(),stage.settled)
 // Everything in its place once, so that the first picture has less to do and the signs on vehicles are known.
 for(const part of [()=>advanceFleet(0),()=>updateOrders(fleetTime),()=>animate(fleetTime)]){part();await stage.settled()}
 look(cam);await inTurns([...prints.jobs(legible),...textureJobs(scene)],stage.settled)
 stood.copy(cam.position);cam.getWorldDirection(faced);warmed=true
 let patience
 for(;;){
  const list=r.info.programs,ready=list.filter(p=>p.isReady()).length
  report(.5*ready/list.length)
  // A browser that has never seen the page needs seconds for all of them, an iPhone up to a minute. It starts with the first ones.
  if(gl.paced&&performance.now()>(apple()?gl.paced.first<Infinity?9000:16000:0)&&[...core].every(p=>p.isReady()))break
  if(ready===list.length&&(texturesReady()||performance.now()>(patience??=performance.now()+2500))||late())break
  early();await stage.rest(25)
 }
 // From here on every new drawing waits for whatever is still being translated.
 const short=gl.paced&&!stage.ready()
 if(short){if(apple()){gl.paced.first=0;while(gl.paced.busy&&!late())await stage.rest(25)}stage.hide(core)}
 fillGaps()
 if(!skyDone)lightSky()
 // First what can be seen from the start. The others follow while the visitor looks around.
 scene.updateMatrixWorld();cam.updateMatrixWorld()
 const cast=new Map();scene.traverse(o=>{if(o.castShadow&&o.isMesh&&o.material.visible!==false){const k=[!!o.isInstancedMesh,!!o.isSkinnedMesh,o.material.alphaTest].join();if(!cast.has(k))cast.set(k,o)}})
 const seen=stage.sees(),steps=[...stage.cast(o=>o.material.visible!==false&&seen(o)).map(o=>()=>stage.play([o])),...[...cast.values()].map(o=>()=>stage.play([o],true)),...post3d.rehearse()]
 await stage.settled()
 for(const [i,step] of steps.entries()){step();await stage.settled();report(.5+.5*i/steps.length);if(late())return}
 probed=1;duePhotos=probeOrder();sunless=true
 // The first picture is the dearest, all buffers go to the card with it: still behind the loading screen.
 draw();await stage.settled()
 aside=(function*(){if(short){yield;gl.paced.first=Infinity;yield*stage.reveal()}for(const o of stage.cast()){stage.play([o]);yield}post3d.compile();r.setRenderTarget(null)})()
}
//@warm
for(const job of due())job()
fleetUpdates.forEach(fn=>fn(fleetTime));last=performance.now();frame(last)



