import {weak} from './quality.js'
import {finishOf} from './lighting.js'
import {shell,court,southDocks,lidGate,annexGates} from './plan.js'
import {RMA,lorry,returnTimes,reverseTime,road,yardStatus} from './yard.js'
import {machine} from './machines.js'
import {surface} from './surfaces.js'
import {buildForecourt,weatheredGround,wornPaint,trapezoid} from './forecourt.js'

// One asphalt atlas, even for the curved tyre tracks. The paths are sampled
// from the same kingpin, bogie and tug trajectories as the physical vehicles.
function pavement(T){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas')
 c.width=weak()?1024:2048;c.height=2*c.width
 const a=c.getContext('2d')
 a.scale(c.width/118,c.height/court.length);a.translate(197.75,-court.from)
 a.fillStyle='#fff';a.fillRect(-198,court.from-1,119,court.length+2)
 let seed=87666
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function arc(path,width,alpha,colour='#121518'){
   a.beginPath()
   path.forEach(([x,z],i)=>i?a.lineTo(x,z):a.moveTo(x,z))
   a.lineWidth=width;a.strokeStyle=colour;a.globalAlpha=alpha;a.stroke()
 }
 const list=Array.from({length:226},(_,i)=>lorry(reverseTime*i/225))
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
   const track=Array.from({length:571},(_,i)=>{
     const [x,z,r]=road(i)
     return [x+side*.59*Math.cos(r),z-side*.59*Math.sin(r)]
   })
   arc(track,.62,.14);arc(track,.219,.17)
   for(const b of [...southDocks,RMA,70.75,85.75,100.75,116.75,131.75,146.75,...annexGates]){
     for(let i=0;i<12;i++){
       const offset=b+side*(1+rand()*.24-.12)
       arc([[-81-rand()*4,offset],[-90,offset+rand()*.19-.09],[-97-rand()*10,offset+rand()*1.9-.95]],.34,.036)
     }
   }
 }
 // Deposits on the loading bays and expansion cuts by the concrete plinth.
 for(let i=0;i<4900;i++){
   const x=-148+rand()*67,z=shell.from+rand()*shell.length
   a.globalAlpha=.03+.16*rand();a.fillStyle='#2f312f'
   a.beginPath();a.ellipse(x,z,.02+rand()**3*.34,.013+rand()**3*.166,rand()*3,0,2*Math.PI);a.fill()
 }
 for(let i=0;i<25;i++)arc([[-81,i*9.2+shell.from+3],[-104,i*9.2+shell.from+3]],.065,.42)
 for(const x of [-82,-104])arc([[x,shell.from],[x,shell.to]],.085,.29)
 const map=new T.CanvasTexture(c)
 map.anisotropy=8
 return map
}

export function buildApron(stock,api){
 const {T,scene,daylight,tube,glow,group,pallet,shadow,sign,logoPlate,round,cube,paint,K,D,W,S,Y,red,solid,bed,transfer,panel,post}=api
 const paintMark=wornPaint(T,daylight)
 // Everything thinner than a paint film at yard level is a road marking.
 const box=(x,y,z,w,h,d,c,p=scene,rz=0,geo=cube,m,...r)=>api.box(x,y,z,w,h,d,c,p,rz,geo,p===scene&&y<-1.17&&h<.02?paintMark:m,...r)
 const y=stock.yard,z=RMA,pi=Math.PI,both=[-1,1],blue=0x1c425c,orange=0xe1791b
 const asphalt=new T.MeshStandardMaterial({map:surface('yard',20,61,true),normalMap:surface('track',20,61),roughness:.78})
 finishOf.set(asphalt,false);daylight(asphalt)
 const paving=pavement(T)
 if(paving&&api.yardMirror)weatheredGround(asphalt,{paving,mirror:api.yardMirror})
 const ground=new T.Mesh(new T.PlaneGeometry(118,court.length),asphalt)
 if(api.yardMirror)api.yardMirror.ground=ground
 ground.position.set(-138.75,-1.196,court.mid);ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground)
 box(-80,-.6,shell.mid,.31,1.19,shell.length,0x696f71)
 // Covered access drive at the edge of the site, with an open bay for the articulated truck.
 box(-185,5,(-34+268)/2,4,12.4,302,0x7a8892)
 for(const s of both){
   const l=s>0?229:41
   box(-161,4.291,23+s*(l/2+16),32,10.95,l,0x8b999d)
 }
 box(-161,8.521,23,32,2.441,32,0x647e89)
 sign('Z U F A H R T    02',-144.70,8.62,23,8.12,.86,scene,pi/2,'#182d3f','white')
 for(const x of [-109.25,-130.75]){
   for(let i=0;i<63;i++)for(const s of both)box(x+s*1.79,-1.189,-8+i*4,.107,.009,2.218,W)
   for(let i=0;i<8;i++){
     const a=[-14,20,79,120,165,210,249,289][i]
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
   for(const c of [32,60,104,150,204]){
     box(x,-1.187,c,.111,.009,2.812,W)
     for(const s of both)box(x+s*.303,-1.186,c+.856*dir,.126,.01,1.131,W,scene,0,cube,paint,0,-.556*s*dir)
   }
   // Clearance hatching at R01, ending before the pedestrian bridge columns.
   for(let j=0;j<19;j++)box(-81.88-j*1.047,-1.187,z+2.424*dir,.172,.009,1.104,Y,scene,0,cube,paint,0,.491*dir)
 }
 sign('R 01',-101.609,-1.178,z,2.761,1.674,scene,-pi/2,'transparent','#ffcf21',-pi/2)
 for(const a of [...southDocks,z,...stock.lanes.map(l=>l.z-2.25),lidGate,...annexGates]){
   for(const s of both)box(-91.761,-1.188,a+s*1.801,22.9,.011,.139,a===z?Y:W)
   shadow(-8,0,23,5,group(-80,-1.196,a))
 }
 // Exterior cladding is cut around every working dock. Low service windows
 // at the gate office and ribbon glazing mirror the actual HDR horizon.
 // Phones skip the mirrored sky, a paler matt pane lit by the hour stands in for it.
 const glass=new T.MeshStandardMaterial(weak()?{color:0x40586f,roughness:.4,metalness:0}:{color:0x2a4155,roughness:.127,metalness:.35})
 daylight(glass)
 if(api.sky&&!weak()){
   const initGlass=glass.onBeforeCompile
   glass.onBeforeCompile=q=>{
     initGlass(q)
     q.uniforms.yardSky=api.sky
     q.fragmentShader='uniform samplerCube yardSky;\n'+q.fragmentShader
       .replace('#include <opaque_fragment>',`
         vec3 reflection=reflect(normalize(hallPos-cameraPosition),inverseTransformDirection(normal,viewMatrix));
         // The sky of the hour, so it needs no dimming for night or rain.
         vec3 skyTint=min(vec3(3.),textureCube(yardSky,reflection).rgb);
         float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
         outgoingLight=.36*outgoingLight+skyTint*vec3(.175,.238,.29)*(.49+rim*rim*2.16);
         #include <opaque_fragment>
       `)
   }
 }
 const docks=[...southDocks,z,...stock.lanes.map(l=>l.z-2.25),lidGate,...annexGates]
 const zinc=0x8f9eaa,slate=0x374956,anthracite=0x233038
 // Trapezoidal sheet as a filtered map. Modelled ribs would alias in the distance.
 for(const [y,h] of [[16.87,6.42],[7.193,5.297]]){
   const m=new T.Mesh(new T.PlaneGeometry(shell.length,h),trapezoid(api,h))
   m.rotation.y=-pi/2;m.position.set(-80.262,y,shell.mid);m.receiveShadow=true;scene.add(m)
 }
 const wall=(y,h,c,dx=.14)=>box(-80.119-dx/2,y,shell.mid,dx,h,shell.length,c)
 wall(20.237,.311,slate,.434)
 wall(19.923,.148,0x57646a,.37)
 wall(11.834,3.63,anthracite)
 wall(9.942,.191,slate,.316)
 wall(13.61,.147,slate,.316)
 wall(5.183,1.27,slate,.166)
 wall(5.836,.058,Y,.179)
 wall(6.04,.203,0x63717c,.194)
 for(let b=shell.from+3;b<shell.to;b+=6){
   for(const h of [10.959,12.681]){
     box(-80.289,h,b,.096,1.612,5.913,0x798c9f,scene,0,cube,glass)
     for(const j of [-1,1])box(-80.337,h,b+j,.062,1.703,.049,D)
   }
   box(-80.35,11.816,b-2.97,.181,3.674,.136,slate)
   box(-80.331,11.815,b,.107,.081,5.98,D)
   box(-80.288,7.949,b-.012,.071,3.696,.087,0x75818b)
 }
 for(let a=shell.from+.25;a<shell.to;a+=.5){
   if(docks.some(k=>Math.abs(a-k)<2.19))continue
   box(-80.173,2.265,a,.129,4.514,.497,0x667782)
   box(-80.249,2.275,a-.151,.062,4.508,.082,0x62717b)
 }
 // Rainwater stacks and protection sleeves are set back from all door seals.
 for(const a of [59.4,78,93,108,124,140,156,178,192,202,214,230,246,262,278,284.6]){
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
   const a=161.592+i*2.913
   box(-80.298,2.044,a,.094,2.527,2.903,D)
   for(const s of both)box(-80.357,2.046,a+.702*s,.083,2.404,1.327,W,scene,0,cube,glass)
   box(-80.492,.833,a,.481,.087,2.896,S)
 }
 box(-80.912,3.591,167.417,1.419,.127,14.884,slate)
 box(-80.391,7.48,167.5,.181,2.77,12.289,D)
 logoPlate(-80.491,7.48,167.5,12.1,scene,-pi/2)
 sign('A    /    WEST',-80.311,5.174,167.428,7.932,.861,scene,-pi/2,'#283541','white')
 box(-80.359,5.812,67.1,.217,2.496,1.975,anthracite)
 for(const s of both){
   box(-80.48,5.787,67.1+s*.421,.056,2.36,.823,0x687882)
   box(-80.526,6.18,67.1+s*.421,.048,.877,.625,W,scene,0,cube,glass)
   box(-80.564,5.643,67.1+s*.421,.064,.049,.723,D)
 }
 sign('WEST   /   01',-80.412,7.424,67.1,2.31,.511,scene,-pi/2,'#172c3e','white')
 for(const [i,b] of docks.entries()){
   if(b===z)continue
   const annexed=i>docks.length-4,number=i-docks.length+21,short=number===20,label='WE  '+String(annexed?number:b===lidGate?15:i<3?i+7:i-3).padStart(2,'0')
   box(-80.349,5.169,b,.124,1.11,3.313,K)
   sign(label,-80.418,5.171,b,3.113,.952,scene,-pi/2,'#1e2f3d','white')
   box(-80.576,4.147,b,.941,.607,4.189,anthracite)
   // The parked units share the interior trailers of the docks.
   const long=i<7||i>9,end=short?-87.9:long?-93.62:-92.19
   const rig=api.rigs?.get(annexed?'S'+number:i<3?'W'+i:'B'+(i-4)),v=rig?group(0,0,0):scene;if(rig)rig.push(v)
   for(const k of both){
     box(-80.616,1.924,b+1.852*k,.876,3.843,.361,K)
     box(-81.053,1.881,b+1.853*k,.021,1.849,.087,Y)
     box(end+.384,.352,b+k*1.389,.317,2.271,.063,slate,v)
     if(!short)for(const h of [-.62,-.378])box(end+6.512,h,b+1.167*k,4.78,.137,.067,S,v)
     if(long){
       box(short?-83.95:-86.807,.597,b+k*1.392,short?7.21:12.929,.412,.043,blue,v)
       for(let j=0;j<(short?6:12);j++)box(-81.544-j,.242,b+k*1.399,.121,.193,.072,S,v)
     }else for(let j=0;j<38;j++)box(-81.728-.266*j,1.721,b+k*1.389,.093,3.216,.072,0x325b84)
   }
 }
 for(const b of docks){
   box(-80.814,5.94,b,1.193,.146,4.414,D)
   glow(-81.126,5.857,b,.144,.041,3.879,0xffe8cf)
 }
 buildForecourt(api,{docks,glass,paintMark,longDock:i=>docks[i]===z?0:i===docks.length-1?5.7:i<7||i>9?11.42:10.02})
 // Access bridge, wind bracing and kick plates. All columns clear the tug lanes.
 const grate=new T.MeshStandardMaterial({color:0xcdd5d9,metalness:.54,roughness:.42})
 daylight(grate)
 const initGrate=grate.onBeforeCompile
 if(!weak())grate.onBeforeCompile=q=>{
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
 // Beyond the staff gate the bridge crosses the lanes as a truss up to the freight building.
 {
  const from=-118.4,to=-144.98,m=(from+to)/2,l=from-to
  box(m,4.448,67.1,l,.258,1.96,D);box(m,4.593,67.1,l,.034,1.773,0x6f7b82)
  for(const s of both){
   const g=67.1+s*.95
   box(m,4.26,g,l,.30,.12,slate);box(m,5.74,g,l,.13,.12,slate);box(m,5.2,g-.07*s,l,.05,.04,Y)
   const n=12,step=l/n
   for(let i=0;i<=n;i++)box(from-i*step,5.0,g,.09,1.4,.09,slate)
   for(let i=0;i<n;i++)box(from-(i+.5)*step,5.0,g,Math.hypot(step,1.34),.07,.06,slate,scene,(i%2?1:-1)*Math.atan(1.34/step))
  }
  for(const x of [-119.4]){for(const s of both){box(x,1.45,67.1+s*.86,.26,5.3,.26,D);box(x,-.2,67.1+s*.86,.34,2,.34,Y)}}
  // Portal and steel door of the freight building.
  box(-144.86,5.86,67.1,.3,2.66,2.3,slate);box(-144.69,5.68,67.1,.06,2.1,1.06,0x8a979f);box(-144.65,5.62,66.72,.05,.05,.16,K);glow(-144.6,7.08,67.1,.16,.06,.9,0xffedc8)
  // Gate at the end of the visitors' part.
  for(const h of [4.82,5.178,5.699])tube(-118.318,h,67.1,.051,1.80,.051,Y,scene,0,pi/2)
  for(let k=-3;k<4;k++)tube(-118.318,5.26,67.1+k*.24,.022,.88,.022,S)
  sign('NUR PERSONAL SPEDITION',-118.27,5.42,67.1,1.15,.2,scene,pi/2,'#ffd400','#14202a')
 }
 // Base plates with anchors under every column.
 for(let i=0;i<9;i++)for(const s of both){const x=-81.25-i*4.5,g=67.1+s*.863;box(x,-1.178,g,.46,.03,.46,S);for(const u of both)for(const v of both)tube(x+u*.18,-1.15,g+v*.18,.03,.05,.03,D)}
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
 // Compression foam seal. The parked trailer presses against it on three sides.
 for(const s of both){box(-80.07,1.98,z+1.50*s,.24,3.96,.52,0x23282c);for(let k=0;k<6;k++)box(-80.194,.55+k*.6,z+1.50*s,.008,.05,.50,0x15191c);box(-80.196,1.98,z+1.27*s,.010,3.7,.035,Y)}
 box(-80.07,3.68,z,.24,.82,3.52,0x23282c)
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
 for(const s of both){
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
   logoPlate(-3.66,.76,s*1.259,.62,tractor,s===1?0:pi)
 }
 sign('CH  ·  924 108',-4.765,-.166,0,.597,.121,tractor,-pi/2,'#ececea','#18232c')
 sign('R01',-4.69,1.21,0,.42,.13,tractor,-pi/2,'#152b3c','#ffe64a')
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
 const train=[],bars=[],rollers=[]
 for(let i=0;i<3;i++){
   const p=group()
   train.push(p)
   shadow(0,0,2.819,4.412,p)
   box(0,.307,0,i?1.348:1.02,.254,2.379,D,p,0,round)
   for(const s of both)for(const n of both){
     const w=group(.601*s,.207,n*.786,p);rollers.push(w)
     tube(0,0,0,.414,.215,.414,K,w,pi/2)
     tube(.104*s,0,0,.262,.02,.262,S,w,pi/2);tube(.112*s,0,0,.10,.03,.10,D,w,pi/2)
     for(let k=0;k<5;k++)tube(.115*s,.085*Math.cos(k*pi*.4),.085*Math.sin(k*pi*.4),.024,.014,.024,D,w,pi/2)
     for(let k=0;k<12;k++)box(0,.2035*Math.cos(k*pi/6),.2035*Math.sin(k*pi/6),.216,.010,.045,0x24282b,w,0,cube,paint,k*pi/6)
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
     // Autonomous tow tractor: battery hood, wheel arches, sensor mast, safety
     // scanners at three corners, bumper strip and coupling.
     box(0,.63,.50,.98,.42,1.18,Y,p,0,round);box(0,.88,.42,.86,.14,.92,Y,p,0,round);box(0,.955,.42,.52,.016,.60,K,p)
     box(0,.60,-.60,.98,.36,.92,D,p,0,round);box(0,.79,-.60,.90,.02,.84,0x4a5258,p)
     box(0,.70,-1.06,1.0,.36,.20,Y,p,0,round)
     for(const s of both){
       for(const n of both){box(.60*s,.455,n*.786,.23,.05,.54,K,p,0,round);for(const e of both)box(.60*s,.36,n*.786+e*.265,.23,.17,.03,K,p)}
       box(.505*s,.62,-.52,.02,.24,.62,Y,p);for(let k=0;k<6;k++)box(.518*s,.55+k*.028,-.52,.012,.012,.44,K,p)
       tube(.54*s,.30,1.20,.15,.055,.15,Y,p);tube(.54*s,.245,1.20,.13,.05,.13,0x0b0e11,p);tube(.54*s,.20,1.20,.15,.04,.15,Y,p)
       box(.518*s,.40,0,.02,.07,.9,K,p);glow(.522*s,.445,0,.012,.018,.86,0x2f9cff,p)
     }
     box(0,.25,1.235,.90,.15,.07,K,p,0,round);for(let k=-3;k<=3;k++)box(k*.125,.25,1.272,.055,.10,.006,Y,p)
     box(0,1.36,-.12,.16,1.16,.10,D,p,0,round);box(0,1.96,-.12,.66,.09,.26,Y,p,0,round)
     tube(0,2.06,-.12,.15,.11,.15,0x0e1215,p);tube(0,2.125,-.12,.16,.02,.16,D,p)
     for(const s of both){box(.27*s,1.89,.02,.09,.05,.05,K,p);tube(.27*s,1.89,.05,.032,.02,.032,0x35546b,p,0,pi/2)}
     tube(.24,2.03,-.12,.09,.05,.09,D,p);glow(.24,2.09,-.12,.08,.08,.08,orange,p)
     box(0,1.28,-.195,.36,.25,.05,K,p,0,round);glow(0,1.29,-.222,.30,.18,.004,0x1f6f84,p)
     tube(.14,1.09,-.185,.05,.04,.05,red,p,0,pi/2);box(.14,1.09,-.172,.075,.075,.02,Y,p)
     box(0,.33,-1.22,.12,.10,.16,S,p);tube(0,.40,-1.26,.035,.18,.035,S,p)
     for(const s of both){
       logoPlate(.496*s,.66,.55,.72,p,s*pi/2)
       glow(.33*s,.60,1.087,.20,.045,.012,W,p)
       glow(.36*s,.72,-1.163,.16,.05,.012,red,p)
     }
   }
 }
 const v=new T.Vector3(),u=new T.Vector3()
 // Lights at night: dipped beams, tail lamps and the reversing light on the ground.
 api.nightlights?.vehicle(tractor,{front:4.76,half:.95,lamp:-.25,floor:-1.196,dir:-pi/2,length:19,width:10})
 api.nightlights?.vehicle(trailer,{back:0,half:1.0,tail:.30,floor:-1.196,dir:-pi/2,reversing:()=>y.mode==='reverse'})
 api.nightlights?.vehicle(train[0],{front:1.09,half:.33,lamp:.60,length:8,width:4.8,size:.36})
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
   for(const w of rollers)w.rotation.x=y.tug/.207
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
   scan.visible=age>=returnTimes.scan&&age<=returnTimes.scanned
   if(scan.visible)scan.position.x=-72.3-.572*Math.cos((age-returnTimes.scan)*pi/4.9)
   screen.draw(scan.visible?'Identität prüfen':yardStatus(y),['Sendung     '+(y.load?.restock||'–'),'Wiedereingelagert     '+stock.stats.restored+' PL',y.safe?'Brücke verriegelt':'Tor gesichert'],!!scan.visible)
 }
}
