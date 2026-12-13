import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {RMA,lorry,road,yardStatus} from './yard.js'
import {machine} from './machines.js'
import {surface} from './surfaces.js'
import pack from './studio/pbr.json'

// One asphalt atlas, even for the curved tyre tracks. The paths are sampled
// from the same kingpin, bogie and tug trajectories as the physical vehicles.
function pavement(T){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas')
 c.width=2048;c.height=4096
 const a=c.getContext('2d')
 a.scale(c.width/118,c.height/265);a.translate(197.75,84.5)
 a.fillStyle='#fff';a.fillRect(-198,-85,119,266)
 let seed=87666
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function arc(path,width,alpha,colour='#121518'){
   a.beginPath()
   path.forEach(([x,z],i)=>i?a.lineTo(x,z):a.moveTo(x,z))
   a.lineWidth=width;a.strokeStyle=colour;a.globalAlpha=alpha;a.stroke()
 }
 const list=Array.from({length:226},(_,i)=>lorry(39*i/225))
 for(const side of [-1,1]){
   for(const d of [-1.56,-2.89,-4.22,-11.57,-14.63]){
     const track=list.map(({x,z,yaw,joint})=>{
       const r=d< -10?yaw+joint:yaw
       return [x-11.42*Math.cos(yaw)+(d+11.42)*Math.cos(r)+side*Math.sin(r),
         z+11.42*Math.sin(yaw)-(d+11.42)*Math.sin(r)+side*Math.cos(r)]
     })
     arc(track,.71,.029);arc(track,.325,.09)
     for(const j of [-.103,.084])arc(track.map(([x,z])=>[x,z+j]),.058,.048)
   }
   const track=Array.from({length:399},(_,i)=>{
     const [x,z,r]=road(i)
     return [x+side*.59*Math.cos(r),z-side*.59*Math.sin(r)]
   })
   arc(track,.62,.14);arc(track,.219,.17)
   for(const b of [-35,-25,-15,RMA,70.75,85.75,100.75,116.75,131.75,146.75]){
     for(let i=0;i<12;i++){
       const offset=b+side*(1+rand()*.24-.12)
       arc([[-81-rand()*4,offset],[-90,offset+rand()*.19-.09],[-97-rand()*10,offset+rand()*1.9-.95]],.34,.036)
     }
   }
 }
 // Deposits on the loading bays and expansion cuts by the concrete plinth.
 for(let i=0;i<3600;i++){
   const x=-148+rand()*67,z=-59+rand()*213
   a.globalAlpha=.03+.16*rand();a.fillStyle='#2f312f'
   a.beginPath();a.ellipse(x,z,.02+rand()**3*.34,.013+rand()**3*.166,rand()*3,0,2*Math.PI);a.fill()
 }
 for(let i=0;i<24;i++)arc([[-81,i*9.2-56],[-104,i*9.2-56]],.065,.42)
 for(const x of [-82,-104])arc([[x,-61],[x,159]],.085,.29)
 const map=new T.CanvasTexture(c)
 map.anisotropy=8
 return map
}

export function buildApron(stock,api){
 const {T,scene,daylight,box,tube,glow,group,pallet,shadow,sign,logoPlate,round,cube,paint,K,D,W,S,Y,red,solid,bed,transfer,panel,post}=api
 const y=stock.yard,z=RMA,pi=Math.PI,both=[-1,1],blue=0x1c425c,orange=0xe1791b
 if(globalThis.studioImage||typeof Image!=='undefined'){
   const h=new HDRLoader().parse(Uint8Array.from(atob(pack.sky),c=>c.charCodeAt(0)).buffer)
   const sky=new T.DataTexture(h.data,h.width,h.height,T.RGBAFormat,h.type)
   sky.flipY=true;sky.mapping=T.EquirectangularReflectionMapping
   sky.minFilter=sky.magFilter=T.LinearFilter;sky.needsUpdate=true
   scene.background=sky;scene.backgroundIntensity=.59
 }
 const asphalt=new T.MeshStandardMaterial({map:surface('yard',20,45,true),normalMap:surface('track',20,45),roughness:.78})
 daylight(asphalt)
 const paving=pavement(T)
 if(paving){
   const initial=asphalt.onBeforeCompile
   asphalt.onBeforeCompile=shader=>{
     initial(shader)
     shader.uniforms.abraded={value:paving}
     shader.fragmentShader='uniform sampler2D abraded;\n'+shader.fragmentShader
       .replace('#include <map_fragment>',`#include <map_fragment>
         float wear=texture2D(abraded,vec2((hallPos.x+197.75)/118.,(180.5-hallPos.z)/265.)).r;
         diffuseColor.rgb*=wear*vec3(.83,.872,.936);
       `)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
         roughnessFactor=clamp(roughnessFactor*(.14+.86*wear),.36,.9);`)
   }
 }
 const ground=new T.Mesh(new T.PlaneGeometry(118,265),asphalt)
 ground.position.set(-138.75,-1.196,48);ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground)
 box(-80,-.6,48,.31,1.19,222,0x696f71)
 for(const s of both){
   box(-139,-.68,48+s*128,116,1.09,.314,D)
   for(let i=0;i<32;i++)box(-83-3.55*i,.199,48+s*128,.146,2.72,.145,S)
   for(let i=0;i<6;i++)box(-139,.257+i*.201,48+s*128,115,.072,.074,S)
 }
 // Covered access drive at the edge of the site, with an open bay for the articulated truck.
 box(-185,5,48,4,12.4,248,0x7a8892)
 for(const s of both){
   const l=s>0?105:79
   box(-161,4.291,23+s*(l/2+16),32,10.95,l,0x8b999d)
   for(let i=0;i<l-4;i+=4){
     const a=23+s*(i+18)
     box(-144.89,4.31,a,.23,10.93,.194,S)
     box(-144.837,7.41,a+1.97*s,.11,1.38,3.71,blue)
   }
 }
 box(-161,8.521,23,32,2.441,32,0x647e89)
 sign('Z U F A H R T    02',-144.948,8.523,24,8.12,1.12,scene,pi/2,'#182d3f','white')
 for(const x of [-109.25,-130.75]){
   for(let i=0;i<39;i++)for(const s of both)box(x+s*1.79,-1.189,-39+i*4,.107,.009,2.218,W)
   for(let i=0;i<5;i++){
     const a=[-44,-5,20,79,120][i]
     tube(x-4.93,4.44,a,.179,11.21,.179,S)
     for(const s of both){
       box(x-4.93,10.021,a+s*.66,.15,.149,1.412,D)
       box(x-4.93,10.025,a+s*1.157,.589,.175,.588,D)
       glow(x-4.93,9.916,a+s*1.157,.53,.058,.549,W)
     }
   }
 }
 const signals=[]
 for(const dir of [-1,1]){
   const x=-120+10.75*dir,a=dir>0?15.8:81.2,b=x-dir*2.515
   box(x,-1.189,a,3.34,.012,.238,W)
   sign('STOP',x,-1.179,a-1.572*dir,2.929,1.191,scene,dir>0?pi:0,'transparent','#eee9d9',-pi/2)
   tube(b,.036,a,.107,2.398,.107,S)
   tube(b,-.886,a,.297,.622,.297,Y)
   box(b,1.599,a,.383,.995,.251,K,scene,0,round)
   const lights=[]
   for(let j=0;j<3;j++){
     const h=1.292+.305*j
     tube(b,h,a-.133*dir,.247,.083,.247,D,scene,0,pi/2)
     box(b,h+.129,a-.217*dir,.259,.028,.184,K)
     const light=group(b,h,a-.186*dir)
     glow(0,0,0,.172,.172,.036,[0x00ff77,0xffb300,0xff2711][j],light)
     lights.push(light)
   }
   signals.push(lights)
   for(const c of [-12,32,60,104]){
     box(x,-1.187,c,.111,.009,2.812,W)
     for(const s of both)box(x+s*.303,-1.186,c+.856*dir,.126,.01,1.131,W,scene,0,cube,paint,0,-.556*s*dir)
   }
   // Clearance hatching at R01, ending before the pedestrian bridge columns.
   for(let j=0;j<19;j++)box(-81.88-j*1.047,-1.187,z+2.424*dir,.172,.009,1.104,Y,scene,0,cube,paint,0,.491*dir)
 }
 sign('R 01',-101.609,-1.178,z,2.761,1.674,scene,-pi/2,'transparent','#ffcf21',-pi/2)
 for(const s of both){
   box(-119,8.681,48+s*139,122,19.772,11,0x7e8997)
   box(-119,17.377,48+s*133.424,122,.94,.27,0x566371)
   for(let k=0;k<22;k++){
     const x=-177+k*5.527
     box(x,8.743,48+s*133.371,.203,19.766,.275,S)
     box(x+2.731,12.611,48+s*133.456,5.207,1.94,.114,blue)
   }
 }
 for(const a of [-35,-25,-15,z,...stock.lanes.map(l=>l.z-2.25)]){
   for(const s of both)box(-91.761,-1.188,a+s*1.801,22.9,.011,.139,a===z?Y:W)
   shadow(-8,0,23,5,group(-80,-1.196,a))
 }
 // Exterior cladding is cut around every working dock. Low service windows
 // at the gate office and ribbon glazing mirror the actual HDR horizon.
 const glass=new T.MeshStandardMaterial({color:0x2a4155,roughness:.127,metalness:.35})
 daylight(glass)
 if(scene.background?.isTexture){
   const initGlass=glass.onBeforeCompile
   glass.onBeforeCompile=q=>{
     initGlass(q)
     q.uniforms.yardSky={value:scene.background}
     q.fragmentShader='uniform sampler2D yardSky;\n'+q.fragmentShader
       .replace('#include <opaque_fragment>',`
         vec3 reflection=reflect(normalize(hallPos-cameraPosition),inverseTransformDirection(normal,viewMatrix));
         vec2 skyCoord=vec2(atan(reflection.z,reflection.x)*.15915494+.5,asin(clamp(reflection.y,-1.,1.))*.31830988+.5);
         vec3 skyTint=min(vec3(3.),texture2D(yardSky,skyCoord).rgb);
         float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
         outgoingLight=.36*outgoingLight+skyTint*vec3(.175,.238,.29)*(.49+rim*rim*2.16);
         #include <opaque_fragment>
       `)
   }
 }
 const docks=[-35,-25,-15,z,...stock.lanes.map(l=>l.z-2.25)]
 const zinc=0x8f9eaa,slate=0x374956,anthracite=0x233038
 const wall=(y,h,c,dx=.14)=>box(-80.119-dx/2,y,48,dx,h,222,c)
 wall(16.87,6.42,0xb3bfc5)
 wall(20.237,.311,slate,.434)
 wall(19.923,.148,0x57646a,.37)
 wall(11.834,3.63,anthracite)
 wall(9.942,.191,slate,.316)
 wall(13.61,.147,slate,.316)
 wall(7.193,5.297,zinc)
 wall(5.183,1.27,slate,.166)
 wall(5.836,.058,Y,.179)
 wall(6.04,.203,0x63717c,.194)
 for(let b=-60;b<=156;b+=6){
   for(const h of [10.959,12.681]){
     box(-80.289,h,b,.096,1.612,5.913,0x798c9f,scene,0,cube,glass)
     for(const j of [-1,1])box(-80.337,h,b+j,.062,1.703,.049,D)
   }
   box(-80.35,11.816,b-2.97,.181,3.674,.136,slate)
   box(-80.331,11.815,b,.107,.081,5.98,D)
   box(-80.288,7.949,b-.012,.071,3.696,.087,0x75818b)
   for(let i=0;i<12;i++){
     box(-80.281,16.832,b+i*.5-2.88,.063,6.033,.067,0x929fa8)
     box(-80.268,7.993,b+i*.5-2.88,.048,3.677,.056,0x9daab4)
   }
 }
 for(let a=-62.75;a<159;a+=.5){
   if(docks.some(k=>Math.abs(a-k)<2.19))continue
   box(-80.173,2.265,a,.129,4.514,.497,0x667782)
   box(-80.249,2.275,a-.151,.062,4.508,.082,0x62717b)
 }
 // Rainwater stacks and protection sleeves are set back from all door seals.
 for(const a of [-59,-41,-9,9,27,41,57.8,78,93,108,124,140,156]){
   tube(-80.504,9.416,a,.196,20.686,.196,S)
   tube(-80.504,-.024,a,.301,2.293,.301,Y)
   for(const h of [.074,.494,.914])tube(-80.504,h,a,.312,.147,.312,K)
   for(let h=1.67;h<20;h+=3.172){
     tube(-80.504,h,a,.226,.065,.226,D)
     box(-80.347,h,a,.253,.066,.072,S)
   }
 }
 // A small dispatch office and footbridge access add scale to the west wall.
 for(let i=0;i<5;i++){
   const a=43.092+i*2.913
   box(-80.298,2.044,a,.094,2.527,2.903,D)
   for(const s of both)box(-80.357,2.046,a+.702*s,.083,2.404,1.327,W,scene,0,cube,glass)
   box(-80.492,.833,a,.481,.087,2.896,S)
 }
 box(-80.912,3.591,48.917,1.419,.127,14.884,slate)
 box(-80.391,7.48,49,.181,2.77,12.289,D)
 logoPlate(-80.491,7.48,49,12.1,scene,-pi/2)
 sign('A    /    WEST',-80.311,5.174,48.928,7.932,.861,scene,-pi/2,'#283541','white')
 box(-80.359,5.812,67.1,.217,2.496,1.975,anthracite)
 for(const s of both){
   box(-80.48,5.787,67.1+s*.421,.056,2.36,.823,0x687882)
   box(-80.526,6.18,67.1+s*.421,.048,.877,.625,W,scene,0,cube,glass)
   box(-80.564,5.643,67.1+s*.421,.064,.049,.723,D)
 }
 sign('WEST   /   01',-80.412,7.424,67.1,2.31,.511,scene,-pi/2,'#172c3e','white')
 for(const [i,b] of docks.entries()){
   if(b===z)continue
   const label='WE  '+String(i<3?i+3:i+9).padStart(2,'0')
   box(-80.349,5.169,b,.124,1.11,3.313,K)
   sign(label,-80.418,5.171,b,3.113,.952,scene,-pi/2,'#1e2f3d','white')
   box(-80.576,4.147,b,.941,.607,4.189,anthracite)
   // The parked tractors at WE 13–18 share the existing interior trailers.
   // Units waiting at the container ramps have the shorter chassis.
   const long=i<7,end=long?-93.62:-92.19
   const front=end-3.28,paintwork=i%3===1?0x53667c:0xcdd3d7
   box(front+.53,-.512,b,1.212,.353,2.462,D,scene,0,round)
   box(front+.194,.851,b,.579,1.142,2.45,anthracite,scene,0,round)
   box(front-.003,1.164,b,.268,.862,2.256,0x526778,scene,0,cube,glass)
   // A short bonnet and mudguards extend over the forward steering axle.
   box(front-.328,.172,b,1.147,.794,2.481,paintwork,scene,0,round)
   box(front-.88,.129,b,.104,.663,1.647,D,scene,0,round)
   box(front-.813,-.341,b,.254,.337,2.561,slate,scene,0,round)
   for(let j=0;j<6;j++)box(front-.942,-.123+j*.096,b,.046,.032,1.56,S)
   box(front+.452,1.678,b,1.174,.108,2.593,K,scene,0,round)
   box(front+1.705,2.035,b,1.991,.895,2.458,paintwork,scene,0,round)
   box(front+2.001,2.424,b,1.402,.676,2.403,paintwork,scene,.17,round)
   box(front+1.605,-.729,b,1.992,.298,2.307,D)
   for(const shift of [-.777,0,.777])glow(front+.051,1.967,b+shift,.071,.061,.112,0xffdd85)
   for(const k of both){
     box(-80.616,1.924,b+1.852*k,.876,3.843,.361,K)
     box(-81.053,1.881,b+1.853*k,.021,1.849,.087,Y)
     box(front+1.212,.439,b+k*1.282,2.234,.764,.079,paintwork,scene,0,round)
     box(front+1.076,1.186,b+k*1.289,1.599,.748,.081,S,scene,0,cube,glass)
     box(front+2.004,1.109,b+k*1.296,.095,.914,.088,K)
     box(front+.328,1.266,b+k*1.368,.111,.701,.223,D,scene,0,round)
     box(front+1.869,.644,b+k*1.327,.207,.043,.048,D)
     box(front+2.916,-.545,b+k*1.092,.785,.589,.292,S,scene,0,round)
     box(front+1.421,-.061,b+k*1.111,1.436,.152,.441,D,scene,0,round)
     tube(front+1.421,-.653,b+k*1.102,1.066,.421,1.066,K,scene,0,pi/2)
     tube(front+1.421,-.653,b+k*1.317,.597,.04,.597,S,scene,0,pi/2)
     tube(front+1.421,-.653,b+k*1.354,.297,.074,.297,slate,scene,0,pi/2)
     box(front-.095,-.076,b+k*1.11,1.341,.117,.438,D,scene,0,round)
     box(front+.748,-.566,b+k*1.153,.321,.769,.216,slate,scene,0,round)
     glow(front-.925,.114,b+k*1.021,.084,.14,.331,0xffedcc)
     box(end+.384,.352,b+k*1.389,.317,2.271,.063,slate)
     for(const h of [-.62,-.378])box(end+6.512,h,b+1.167*k,4.78,.137,.067,S)
     if(long){
       box(-86.807,.597,b+k*1.392,12.929,.412,.043,blue)
       for(let j=0;j<12;j++)box(-81.544-j,.242,b+k*1.399,.121,.193,.072,S)
     }else for(let j=0;j<38;j++)box(-81.728-.266*j,1.721,b+k*1.389,.093,3.216,.072,0x325b84)
   }
 }
 for(const b of docks){
   box(-80.814,5.94,b,1.193,.146,4.414,D)
   glow(-81.126,5.857,b,.144,.041,3.879,0xffe8cf)
 }
 // Access bridge, wind bracing and kick plates. All columns clear the tug lanes.
 const grate=new T.MeshStandardMaterial({color:0xcdd5d9,metalness:.54,roughness:.42})
 daylight(grate)
 const initGrate=grate.onBeforeCompile
 grate.onBeforeCompile=q=>{
   initGrate(q)
   q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     vec2 mesh=hallPos.xz*vec2(14.,24.);
     vec2 aa=min(vec2(.49),fwidth(mesh));
     vec2 rail=smoothstep(vec2(.326)-aa,vec2(.426)+aa,abs(fract(mesh)-.5));
     float edge=max(rail.x,rail.y);
     float near=1.-smoothstep(.17,.483,max(aa.x,aa.y));
     float grit=.96+.04*cos(dot(hallPos.xz,vec2(217.8,-357.64)));
     diffuseColor.rgb*=mix(.58,.108+edge*.947,near)*grit;
   `)
 }
 box(-99.28,4.448,67.1,38.24,.258,1.96,D)
 box(-99.28,4.593,67.1,38.24,.034,1.773,W,scene,0,cube,grate)
 for(let j=0;j<=19;j++){
   const a=-118.318+2*j
   box(a,4.606,67.1,.046,.018,1.765,S)
   box(a,4.218,67.1,.178,.22,1.877,D)
   for(const s of both){
     const g=67.1+s*.923
     box(a,4.655,g,.164,.282,.124,slate)
     for(const k of both)tube(a+k*.056,4.611,g-.082*s,.027,.026,.027,S)
     tube(a,5.151,g,.053,1.119,.053,S)
     tube(a,5.177,g,.061,.066,.061,anthracite)
   }
 }
 for(const s of both){
   const g=67.1+s*.923
   tube(-99.28,5.699,g,.049,38.24,.049,Y,scene,pi/2)
   tube(-99.28,5.178,g,.039,38.24,.039,S,scene,pi/2)
   box(-99.28,4.673,g,38.24,.149,.039,0x526675)
   box(-99.28,4.744,g,38.24,.023,.044,Y)
   box(-99.28,4.314,g,38.24,.412,.062,slate)
   for(const h of [4.104,4.522])box(-99.28,h,g,38.24,.042,.182,S)
   for(let i=0;i<9;i++){
     const x=-81.25-i*4.5
     box(x,1.556,67.1+s*.863,.207,5.504,.211,D)
     box(x,-.244,67.1+s*.863,.278,1.897,.28,Y)
     for(const h of [-.682,-.27,.142,.554])box(x,h,67.1+s*.863,.282,.14,.283,K)
     box(x,4.167,g+s*.045,.289,.314,.033,anthracite)
     for(const dx of both)for(const dy of both)tube(x+.09*dx,4.167+.094*dy,g+.071*s,.036,.027,.036,S,scene,0,pi/2)
     box(x-.457,3.677,67.1+s*.863,1.394,.124,.127,S,scene,-.79)
   }
 }
 for(const h of [5.178,5.699])tube(-118.318,h,67.1,.051,1.89,.051,Y,scene,0,pi/2)
 sign('R01    ·    RETOUREN',-90.24,4.302,66.08,3.985,.331,scene,pi,'#203240','white')
 // R01: segmented door, dock seal and hinged bridge with powered rollers.
 for(const s of both){
   box(-80.274,2.26,z+1.789*s,.542,4.51,.39,K)
   box(-79.674,2.293,z+2*s,.287,4.573,.26,D)
   box(-80.193,.079,z+s*1.098,.094,.582,.231,K)
   post(-78.71,z+s*1.674)
   box(-73.17,.009,z+s*1.41,10.6,.014,.081,Y)
   sign('R01    RETOUREN',-80+s*.379,5.223,z,4.045,.913,scene,s*pi/2,'#182d3f','white')
   box(-80+s*.232,5.23,z,.271,1.154,4.205,D)
 }
 box(-80.239,4.277,z,.546,.445,3.797,K)
 const door=group(-79.863,0,z),bridge=group(-79.37,.94,z)
 for(let i=0;i<13;i++){
   box(0,.172+i*.343,0,.119,.338,3.758,0xabb4ba,door)
   box(-.062,.023+i*.343,0,.018,.034,3.765,S,door)
   if(i===5)for(let j=-1;j<=1;j++)for(const s of both)box(s*.069,1.887,j*1.174,.035,.242,.915,blue,door)
 }
 for(let i=0;i<7;i++)tube(-.06-i*.119,-.048,0,.094,1.271,.094,S,bridge,0,pi/2)
 for(const s of both)box(-.419,-.08,s*.659,.837,.149,.043,Y,bridge)
 bed(-79.37,z,-68.51,z)
 transfer(-67.75,z,.94)
 bed(-67.75,z+.76,-67.75,70.75-.76)
 // Optical inspection frame. Only the line inside the portal is illuminated.
 const scan=group(-72.3,.94,z)
 box(-72.3,2.677,z,1.338,.201,1.898,blue)
 for(const s of both){
   box(-72.3,1.326,z+s*.879,.294,2.645,.137,D)
   box(-72.3,.421,z+s*.879,.341,.835,.194,Y)
   box(-72.3,1.64,z+s*.778,.339,.211,.117,K)
   box(-72.3,1.64,z+s*.711,.197,.118,.027,S)
   glow(0,.668,s*.476,.015,1.072,.013,red,scan)
   solid(-72.3,z+s*.883,.348,.211)
 }
 glow(0,1.195,0,.015,.013,.938,red,scan)
 const screen=panel('R01   /   RETOUREN',-70.364,z+1.048)
 const green=group(-80.48,2.629,z+1.77),stop=group(-80.48,2.91,z+1.77)
 glow(0,0,0,.17,.233,.234,0x12ff6b,green);glow(0,0,0,.17,.233,.234,0xff1b0a,stop)
 // Fifth wheel articulation, landing legs, side protection, tridem and load floor.
 const trailer=group(),tractor=group(-11.42,0,0,trailer),tyres=[]
 tractor.add(machine('Tractor',daylight).clone())
 // The painted cab shell and mirrors come from Blender. These smaller
 // components are instanced in the coordinate system of the fifth wheel.
 box(-4.692,1.744,0,.037,.869,2.159,0x82959b,tractor,-.148,cube,glass)
 for(const s of both){
   box(-3.677,1.814,s*1.283,1.236,.802,.021,0x8796a1,tractor,-.118,cube,glass)
   box(-3.032,1.757,s*1.292,.057,.955,.022,K,tractor,-.118)
   box(-3.2,.008,s*1.249,1.586,.082,.089,slate,tractor)
   box(-3.532,.448,s*1.243,1.889,.133,.064,blue,tractor)
   box(-2.761,.97,s*1.264,.295,.057,.032,K,tractor,0,round)
   box(-2.77,.991,s*1.292,.157,.022,.024,S,tractor)
   for(const u of [.25,.43])box(-3.329,u,s*1.27,1.169,.036,.073,D,tractor)
   box(-2.496,.808,s*1.182,.064,1.303,.142,D,tractor)
   box(-2.642,.199,s*1.204,.381,.044,.156,slate,tractor)
   for(const h of [.099,-.132,-.339]){
     box(-4.05,h,s*1.247,.572,.071,.137,D,tractor)
     box(-4.05,h+.04,s*1.249,.551,.018,.129,S,tractor)
   }
   box(-3.98,2.779,s*.845,.694,.194,.456,Y,tractor,-.14,round)
   box(-4.157,2.851,s*1.166,.203,.126,.166,anthracite,tractor,-.14,round)
   box(-3.621,2.839,s*1.172,.189,.109,.151,Y,tractor,-.14,round)
   box(-3.089,2.841,s*1.172,.184,.104,.149,Y,tractor,-.14,round)
   box(-4.714,1.494,s*.546,.031,.028,.864,D,tractor,0,cube,paint,.106*s)
   box(-4.718,1.371,s*.564,.026,.018,.522,K,tractor,0,cube,paint,.412*s)
   box(-4.628,2.287,s*.982,.172,.049,.118,D,tractor)
   for(const h of [2.651,2.746])box(-3.714,h,s*.694,.118,.039,.423,K,tractor)
   for(const a of [-1.56,-2.89,-4.22]){
     box(a,-.047,1.014*s,1.166,.041,.533,anthracite,trailer)
     box(a+.592,-.387,1.015*s,.036,.721,.391,K,trailer)
     box(a+.613,-.693,1.013*s,.017,.036,.39,S,trailer)
   }
   // Segmented retroreflective strips, panel seams and tie-down buckles.
   for(let j=0;j<12;j++){
     box(-.648-j,3.147,1.302*s,.882,.049,.011,0xe0d6b4,trailer)
     box(-.224-j,.352,1.341*s,.066,.029,.02,S,trailer)
     box(-.122-j,.103,1.347*s,.149,.046,.03,0xd9ddd7,trailer)
   }
   for(let j=0;j<8;j++)box(-.447-j*1.636,3.382,s*.997,.081,.024,.47,S,trailer)
   box(-6.33,3.385,s*1.256,12.605,.036,.072,zinc,trailer)
   logoPlate(-3.312,.941,s*1.321,.825,tractor,s===1?0:pi)
 }
 box(-4.682,2.335,0,.275,.094,2.376,D,tractor,0,round)
 box(-3.111,3.009,0,.857,.095,.798,D,tractor,-.14,round)
 box(-3.122,3.047,0,.776,.091,.704,0x485155,tractor,-.14,round)
 box(-4.788,1.094,0,.049,.169,1.922,slate,tractor)
 sign('CH  ·  924 108',-4.755,-.166,0,.597,.121,tractor,-pi/2,'#ececea','#18232c')
 box(-4.482,2.513,0,.377,.23,.757,D,tractor,0,round)
 sign('R01',-4.673,2.512,0,.732,.225,tractor,-pi/2,'#152b3c','#ffe64a')
 const reverse=group(0,0,0,trailer)
 for(const s of both)glow(-.008,.422,1.089*s,.04,.069,.222,0xffeec9,reverse)
 function wheel(parent,x,s){
   const p=machine('Wheel'+s,daylight).clone()
   p.scale.set(1.64,1.79,1.79);p.rotation.order='YXZ'
   p.rotation.y=-pi/2;p.position.set(x,-.657,s*1.01);parent.add(p);tyres.push(p)
   tube(.162*s,0,0,.141,.016,.141,slate,p,pi/2)
   tube(.172*s,0,0,.112,.012,.112,S,p,pi/2)
   tube(.181*s,0,0,.084,.016,.084,D,p,pi/2)
   const footprint=group(x,-1.196,s*1.019,parent)
   shadow(0,0,1.531,.86,footprint,0x081321,.95)
 }
 const shutter=group(-.036,.957,0,trailer)
 // Tambour slats slide into a closed head box below the trailer roof.
 const curtain=[]
 for(let i=0;i<21;i++){
   const slat=group(0,0,0,shutter)
   box(0,.052,0,.048,.102,2.399,0x92a2ab,slat)
   box(.022,.047,0,.012,.017,2.396,S,slat)
   curtain.push(slat)
 }
 box(-.137,3.161,0,.27,.226,2.456,D,trailer)
 box(-.04,.493,0,.063,.549,.525,blue,trailer)
 for(const k of both)box(-.04,.48,.982*k,.067,.504,.332,blue,trailer)
 const under=group(-6.34,-1.196,0,trailer)
 shadow(0,0,20.4,5.4,under);shadow(-5,0,12.2,4.97,under)
 box(-6.33,.108,0,12.622,.232,2.537,D,trailer)
 box(-6.33,3.322,0,12.622,.104,2.6,W,trailer)
 box(-12.58,1.78,0,.132,3.143,2.579,0xc7ccce,trailer)
 for(let i=0;i<99;i++)tube(-.063-i*.125,-.054+.94,0,.104,1.346,.104,S,trailer,0,pi/2)
 for(const s of both){
   for(const x of [-3.21,-.15])wheel(tractor,x,s)
   for(const x of [-1.56,-2.89,-4.22])wheel(trailer,x,s)
   box(-6.32,1.732,1.259*s,12.62,3.171,.08,0xd0d6d7,trailer)
   box(-6.32,.661,1.304*s,12.606,.473,.028,blue,trailer)
   box(-6.32,.931,1.305*s,12.606,.047,.029,Y,trailer)
   for(const h of [.205,3.278])box(-6.326,h,1.293*s,12.635,.14,.085,S,trailer)
   for(let j=0;j<13;j++){
     box(-.227-j,1.807,1.209*s,.054,3.019,.046,S,trailer)
     box(-.227-j,.318,1.31*s,.11,.152,.051,D,trailer)
     if(j%2===0)glow(-.23-j,.183,1.342*s,.101,.044,.013,0xff9222,trailer)
   }
   for(const x of [-.064,-12.557])box(x,1.729,1.283*s,.112,3.151,.101,S,trailer)
   for(const h of [-.67,-.389])box(-6.908,h,1.108*s,3.783,.181,.078,S,trailer)
   for(const x of [-8.398,-5.486])box(x,-.378,1.002*s,.103,.75,.124,K,trailer)
   box(-9.187,-.331,.827*s,.202,.74,.197,D,trailer)
   box(-9.187,-.71,.827*s,.33,.082,.29,D,trailer)
   box(-6.204,.5,s*.593,12.388,.587,.143,D,trailer)
   box(-6.204,.842,s*.716,12.388,.179,.081,S,trailer)
   glow(-.004,.241,1.048*s,.04,.136,.332,0xff2619,trailer)
   logoPlate(-6.56,2.13,s*1.324,6.711,trailer,s>0?0:pi)
   sign('R  0 1',-1.541,2.911,s*1.314,1.503,.49,trailer,s>0?0:pi,'#1d3b4e','white')
 }
 // Electric tractor and two coupled roller cages. Each axle samples the same
 // arc-length path. The draw bars bridge the changing chord in the turns.
 const train=[],bars=[]
 for(let i=0;i<3;i++){
   const p=group()
   train.push(p)
   shadow(0,0,2.819,4.412,p)
   box(0,.307,0,1.348,.254,2.379,i?D:Y,p,0,round)
   for(const s of both)for(const n of both){
     tube(.601*s,.207,n*.786,.414,.215,.414,K,p,pi/2)
     tube(.705*s,.207,n*.786,.274,.047,.274,S,p,pi/2)
   }
   if(i){
     for(const h of [.441,1.683])for(const s of both){
       box(s*.658,h,0,.049,.074,2.333,S,p)
       box(0,h,1.133*s,1.354,.079,.055,S,p)
     }
     for(const s of both){
       for(const b of [-1.131,0,1.131])box(.651*s,1.033,b,.064,1.308,.067,S,p)
       for(let k=0;k<6;k++)box(.659*s,.63+k*.168,0,.018,.026,2.264,S,p)
       for(let k=0;k<6;k++)pallet(0,s*.548,0,.441+.17*k,p)
     }
     const bar=group()
     box(0,0,0,.108,.096,1,S,bar)
     bars.push(bar)
   }else{
     box(0,.659,-.098,1.342,.581,2.183,Y,p,0,round)
     box(0,1.124,.077,1.172,.398,1.52,K,p,0,round)
     box(0,1.347,.182,.591,.137,.49,S,p,0,round)
     tube(0,1.48,.182,.247,.15,.247,D,p)
     glow(0,1.583,.182,.209,.062,.209,orange,p)
     for(const s of both){
       logoPlate(.678*s,.688,-.068,.936,p,s*pi/2)
       glow(.394*s,.68,1.001,.29,.049,.042,W,p)
       glow(.394*s,.68,-1.193,.29,.049,.042,red,p)
     }
   }
 }
 const v=new T.Vector3(),u=new T.Vector3()
 return t=>{
   const a=lorry(y.progress)
   trailer.position.set(a.x,0,a.z);trailer.rotation.y=a.yaw;tractor.rotation.y=a.joint
   reverse.visible=y.mode==='reverse'
   const aspect=y.reserved?2:y.mode==='arrive'||y.mode==='release'?1:0
   for(const lights of signals)for(let j=0;j<3;j++)lights[j].visible=j===aspect
   for(const wheel of tyres){
     wheel.rotation.x=(a.d+wheel.position.z*a.yaw)/.539
     if(wheel.parent===tractor&&wheel.position.x< -2)wheel.rotation.y=-pi/2+a.steer
   }
   train.forEach((p,i)=>{
     const [x,b,r]=road(y.tug-i*3.152)
     p.position.set(x,-1.196,b);p.rotation.y=r
     if(i){
       const prev=train[i-1],bar=bars[i-1]
       u.set(0,.284,-1.158).applyQuaternion(prev.quaternion).add(prev.position)
       v.set(0,.284,1.158).applyQuaternion(p.quaternion).add(p.position)
       bar.position.lerpVectors(v,u,.5);bar.scale.z=v.distanceTo(u);bar.lookAt(u)
     }
   })
   door.position.y=y.open*4.48
   for(let j=0;j<curtain.length;j++){
     const slat=curtain[j],h=j*.0994+2.096*y.open
     slat.visible=h<2.084;slat.position.y=h
   }
   bridge.rotation.z=pi/2*(1-y.bridge)
   green.visible=y.safe;stop.visible=!green.visible
   const age=t-(y.load?.start??Infinity)
   scan.visible=age>=7.75&&age<=12.65
   if(scan.visible)scan.position.x=-72.3-.572*Math.cos((age-7.75)*pi/4.9)
   screen.draw(scan.visible?'Identität prüfen':yardStatus(y),['Sendung     '+(y.load?.restock||'–'),'Wiedereingelagert     '+stock.stats.restored+' PL',y.safe?'Brücke verriegelt':'Tor gesichert'],!!scan.visible)
 }
}
