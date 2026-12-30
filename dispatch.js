import {finishOf} from './lighting.js'
import {shell,court,NORTH} from './plan.js'
import {gate,dockX} from './outbound.js'
import {machine} from './machines.js'
import {surface} from './surfaces.js'
import {trapezoid} from './forecourt.js'

const pi=Math.PI,sides=[-1,1],navy=0x21445f
// East front of the pallet building with its yard, the freight building opposite and the gates WA 03 and WA 04.
export function buildDispatch(stock,api){
 const {T,daylight,scene,box,group,sign,logoPlate,tube,glow,paint,cube,D,W,S,K,Y}=api,gates=stock.docks.map(d=>d.z),z=gates[0]
 const yard=new T.MeshStandardMaterial({map:surface('yard',20,61,true),normalMap:surface('track',20,61),roughness:.778})
 finishOf.set(yard,false);daylight(yard)
 const asphalt=new T.Mesh(new T.PlaneGeometry(118,court.length),yard)
 asphalt.rotation.x=-pi/2;asphalt.position.set(138.75,-1.196,court.mid);asphalt.receiveShadow=true;scene.add(asphalt)
 box(80,-.596,shell.mid,.316,1.2,shell.length,0x707478)
 box(125,6.966,z,35,4.132,104,0x819099)
 // The freight corridor continues into an adjacent building. Its deep
 // threshold conceals the end of the simulated road, even from the dock.
 box(145,2.91,z,4,8.22,106,navy)
 box(96.4,6.525,167.6,32.5,15.44,9,0x748088)
 // South face: sandwich panels, parapet, plinth, window band, two roller doors, downpipes.
 {const f=172.13
  for(let i=0;i<=26;i++)box(80.9+i*1.2,6.5,f,.035,15.2,.05,0x5f6b73)
  box(96.4,14.1,f,32.9,.5,.16,0x3f4a52);box(96.4,-.55,f,32.7,1.2,.14,0x565c60)
  box(96.4,9.4,f+.03,27.6,1.5,.08,0x22313d);for(let i=0;i<=11;i++)box(82.6+i*2.51,9.4,f+.08,.08,1.6,.06,S)
  for(const x of [87.4,103.6]){box(x,1.25,f+.05,4.2,4.7,.10,0x39444c);for(let j=0;j<9;j++)box(x,-.80+j*.47,f+.12,3.7,.44,.05,0xb4babc);for(const s of sides)box(x+s*2.35,-.55,f+.55,.16,1.2,.16,Y)}
  for(const x of [81.2,95.5,111.6])box(x,6.6,f+.10,.13,15,.13,0x8b979d)
  for(const x of [87.4,103.6])box(x,4.15,f+.55,4.8,.12,1.1,0x3f4a52)
  // Upper storey of the freight building: ribs all round, dark band, parapet.
  const g=z+52.03;for(let i=0;i<=28;i++)box(107.9+i*1.22,6.97,g,.04,4.1,.05,0x64727b);box(125,9.0,g,35.3,.36,.16,0x3f4a52);box(125,7.4,g+.03,31,1.1,.07,0x22313d);for(let i=0;i<=12;i++)box(109.5+i*2.583,7.4,g+.07,.07,1.2,.06,S)
  for(let i=0;i<=43;i++)box(107.47,6.97,z-51.6+i*2.4,.05,4.1,.04,0x64727b)
 }
 for(let i=0;i<9;i++){
   box(81.122+i*3.65,8.11,162.99,3.46,1.624,.144,navy)
   box(82.93+i*3.65,6.3,163,.184,14.63,.234,S)
 }
 // The same cladding as on the west side: trapezoidal sheet, dark ribbon glazing, flashings.
 const doors=[89,101,133,145,...gates,227,237,247,257,267,75-NORTH,85-NORTH,95-NORTH],slate=0x374956
 for(const [y,h] of [[16.87,6.42],[7.193,5.297]]){
   const m=new T.Mesh(new T.PlaneGeometry(shell.length,h),trapezoid(api,h))
   m.rotation.y=pi/2;m.position.set(80.262,y,shell.mid);m.receiveShadow=true;scene.add(m)
 }
 const wall=(y,h,c,dx=.14)=>box(80.119+dx/2,y,shell.mid,dx,h,shell.length,c)
 wall(20.237,.311,slate,.434);wall(19.923,.148,0x57646a,.37);wall(11.834,3.63,0x233038)
 wall(9.942,.191,slate,.316);wall(13.61,.147,slate,.316);wall(4.6,.16,0x63717c,.194)
 const glass=new T.MeshStandardMaterial({color:0x2a4155,roughness:.127,metalness:.35});daylight(glass)
 for(let b=shell.from+3;b<shell.to;b+=6){
   for(const h of [10.959,12.681]){
     box(80.289,h,b,.096,1.612,5.913,0x798c9f,scene,0,cube,glass)
     for(const j of [-1,1])box(80.337,h,b+j,.062,1.703,.049,D)
   }
   box(80.35,11.816,b-2.97,.181,3.674,.136,slate);box(80.331,11.815,b,.107,.081,5.98,D)
 }
 for(let a=shell.from+.25;a<shell.to;a+=.5){
   if(doors.some(k=>Math.abs(a-k)<2.45))continue
   box(80.163,2.265,a,.11,4.514,.497,0x667782);box(80.236,2.275,a-.151,.05,4.508,.082,0x62717b)
 }
 for(const [a,n] of [[89,1],[101,2],[133,5],[145,6]]){
   box(80.147,1.92,a,.425,4.03,3.984,D)
   for(let i=0;i<10;i++)box(80.393,.19+i*.38,a,.085,.372,3.49,0x87959c)
   for(const k of sides){
     box(80.367,1.78,a+1.88*k,.465,3.867,.329,K)
     box(89.68,-1.188,a+2.172*k,18.87,.012,.123,W)
   }
   box(80.393,4.528,a,.318,.953,3.994,navy)
   sign('WA   0'+n,80.569,4.534,a,2.814,.808,scene,pi/2,'#1d3446','white')
 }
 for(const a of [71,96,116,141]){
   tube(100,3.76,a,.141,9.863,.141,S)
   box(100,-.436,a,.44,1.521,.44,Y)
   box(100,8.61,a,.471,.113,2.248,D)
   for(const k of sides)glow(100,8.533,a+k*.879,.422,.029,.459,W)
 }
 // The walls of the freight building leave a passage opposite each gate. A narrow pier stands between the two.
 const edges=[z-49.65,...gates.flatMap(g=>[g-3.45,g+3.45]),z+49.65]
 for(let i=0;i<edges.length;i+=2)box(125,1.901,(edges[i]+edges[i+1])/2,34.96,6.117,edges[i+1]-edges[i],0xaabbc3)
 for(const a of [...Array.from({length:12},(_,i)=>z-4.25-3.37*i),z+4.25,gates[1]-4.25,...Array.from({length:9},(_,i)=>gates[1]+4.25+3.37*i)])box(107.433,2.174,a,.138,6.671,.174,S)
 for(const k of sides)for(let i=0;i<12;i++)box(107.382,7.242,z+k*(3.994+3.37*i),.079,1.265,3.1,navy)
 logoPlate(80.377,9.613,z+7.59,7.714,scene,pi/2)
 // The wheels of both lorries take one draw call per side. They hang in the yard, so nobody inside the hall draws them.
 const hub=group(dockX+14,-.657,z),turn=new T.Object3D(),axles=[1.518,2.824,4.13,12.296,15.356]
 turn.rotation.set(0,-pi/2,0,'YXZ');turn.scale.set(1.72,1.79,1.79)
 const wheels=sides.map(k=>{
   const {geometry,material,name}=machine('Wheel'+k,daylight),q=new T.InstancedMesh(geometry,material,axles.length*gates.length)
   q.name=name;q.castShadow=q.receiveShadow=true;q.instanceMatrix.setUsage(T.DynamicDrawUsage)
   q.boundingSphere=new T.Sphere(new T.Vector3(10,0,5),36);hub.add(q);return q
 })
 const roll=(i,d)=>sides.forEach((k,s)=>{
   turn.rotation.x=-d/.539
   axles.forEach((x,j)=>{turn.position.set(x+d-14,0,gates[i]-z+k*1.02);turn.updateMatrix();wheels[s].setMatrixAt(i*axles.length+j,turn.matrix)})
   wheels[s].instanceMatrix.needsUpdate=true
 })
 const run=stock.docks.map((dock,k)=>buildGate(dock,api,k?0x274a78:undefined,d=>roll(k,d)))
 return t=>{for(const fn of run)fn(t)}
}
// One gate and its lorry. A powered trailer floor moves with the trailer. Only the short hinged
// link projects through the rolling door and is withdrawn before departure.
function buildGate(dock,api,livery,roll){
 const {daylight,scene,box,group,sign,logoPlate,shadow,tube,glow,solid,post,paint,cube,bed,D,W,S,K,Y}=api,z=dock.z,title=dock.name.replace(' ','   ')
 // Head curtain and side lips of the dock seal rest on the trailer.
 box(80.46,3.62,z,.05,.47,2.84,0x14181b);for(const k of sides)box(80.46,1.9,z+k*1.372,.05,3.9,.13,0x14181b)
 for(let j=0;j<5;j++)for(const k of sides){
   box(81.4+j*4.18,-1.189,z+k*3.68,2.17,.009,.1,W)
   box(81.4+j*4.18,-1.188,z+k*4.71,1.071,.011,.166,Y,scene,0,cube,paint,0,k*.6)
 }
 box(80.073,4.174,z,.848,.639,4.232,K)
 for(const k of sides){
   box(98,-1.187,z+k*1.778,34,.013,.126,Y)
   box(86.03,-.961,z+k*1.526,7.617,.233,.162,Y)
   for(let j=0;j<3;j++)box(83+j*3,-1.084,z+k*1.526,.28,.226,.226,D)
   box(80.122,1.954,z+k*1.691,.526,3.912,.587,K)
   box(79.581,2.205,z+k*1.938,.242,4.426,.284,Y)
   for(let n=0;n<7;n++)box(79.455,.268+n*.322,z+k*1.938,.021,.132,.29,K)
   post(78.79,z+k*1.543)
   box(80+k*.232,5.112,z,.293,1.233,3.974,navy)
   sign(title,80+k*.392,5.113,z,3.672,1.029,scene,k*pi/2,'#192c3e','white')
   for(let i=0;i<7;i++)box(77.93-i*2,.014,z+k*1.531,1.13,.018,.066,W)
 }
 sign('SPEDITION    /    '+dock.name.slice(3),107.195,6.038,z,6.698,1.044,scene,-pi/2,'#192c3e','white')
 const shutter=group(79.949,0,z),bridge=group(79.26,.94,z)
 for(let j=0;j<13;j++){
   box(0,.168+.338*j,0,.106,.334,3.587,0x99a6b0,shutter)
   if(j===5)for(let n=-1;n<=1;n++)for(const k of sides)
     box(.053*k,1.856,1.121*n,.029,.269,.978,navy,shutter)
 }
 bed(60.76,z,79.26,z)
 for(let j=0;j<8;j++)tube(.059+.119*j,-.048,0,.095,1.322,.095,S,bridge,0,pi/2)
 for(const k of sides)box(.471,-.076,.699*k,.942,.139,.069,Y,bridge)
 const stop=group(77.83,.944,z),ready=group(79.426,2.692,z+1.922),warn=group(79.426,2.453,z+1.922)
 glow(0,0,0,.072,.152,.142,0x00ff9e,ready);glow(0,0,0,.072,.152,.142,0xff4918,warn)
 // Light curtain and scan arch on the fixed section.
 for(const k of sides){
   box(75.23,1.331,z+k*.828,.174,2.664,.167,navy)
   box(75.23,.393,z+k*.83,.201,.782,.199,Y)
   box(75.23,1.219,z+k*.718,.143,.094,.084,K)
   glow(75.23,1.223,z+k*.672,.055,.058,.021,0xff2828)
   solid(75.23,z+k*.828,.21,.203)
   box(0,.044,.723*k,.16,.141,.049,Y,stop)
 }
 box(75.23,2.672,z,.342,.174,1.837,navy)
 glow(75.23,2.583,z,.172,.023,1.447,0xebfdff)
 const base=group(),cab=group(12.146,0,0,base)
 cab.rotation.y=pi
 cab.add(machine('Tractor',daylight,livery).clone())
 const g=group(6.825,-1.196,0,base)
 shadow(0,0,22.3,5.731,g);shadow(6,0,12.172,5.016,g)
 box(6.764,.074,0,13.511,.068,2.575,D,base)
 box(13.485,1.707,0,.08,3.248,2.585,W,base)
 box(6.768,3.321,0,13.542,.114,2.608,W,base)
 for(let i=0;i<107;i++)tube(.062+i*.124,-.049+.94,0,.098,1.349,.098,S,base,0,pi/2)
 for(let i=0;i<13;i++){
   box(.461+i*1.066,3.387,0,.086,.063,2.634,S,base)
   for(const k of sides){
     box(.407+i*1.061,.261,k*1.334,.061,.157,.048,K,base)
     if(i%2===0)glow(.407+i*1.061,.173,k*1.341,.096,.041,.035,0xff7e08,base)
   }
 }
 box(0,-.014,0,.063,.124,2.547,S,base)
 for(const k of sides){
   logoPlate(-3.66,.76,k*1.259,.62,cab,k>0?0:pi)
 }
 for(let i=0;i<7;i++)glow(.91+i*1.951,3.257,0,1.322,.022,.19,0xfff0d5,base)
 const slats=[]
 for(let i=0;i<20;i++){
   const slat=group(0,0,0,base)
   box(.043,.053,0,.07,.103,2.38,0xa0afb9,slat)
   slats.push(slat)
 }
 box(.186,3.164,0,.348,.173,2.463,D,base)
 for(const k of sides){
   box(6.725,.84,k*.714,13.425,.169,.062,S,base)
   box(6.725,.453,k*.572,13.425,.692,.093,D,base)
   box(6.77,1.703,k*1.263,13.516,3.193,.063,W,base)
   for(const h of [.197,3.298])box(6.77,h,k*1.272,13.506,.153,.119,S,base)
   box(6.77,.615,k*1.303,13.494,.51,.037,navy,base)
   box(6.77,.919,k*1.304,13.496,.042,.039,Y,base)
   for(let i=0;i<16;i++){
     box(.166+i*.869,1.672,k*1.212,.063,3.082,.057,S,base)
     box(.166+i*.869,.354,k*1.312,.106,.164,.041,D,base)
   }
   for(const h of [.195,.568,1.011,1.685])box(6.776,h,k*1.164,13.31,.076,.046,S,base)
   for(const h of [-.646,-.389])box(7.279,h,k*1.096,4.894,.136,.079,S,base)
   for(const x of [5.172,9.491])box(x,-.312,k*1.022,.154,.838,.129,D,base)
   glow(.009,.201,k*1.047,.043,.165,.326,0xff3410,base)
   logoPlate(6.503,2.038,k*1.304,6.65,base,k>0?0:pi)
 }
 let at
 return t=>{
   const a=gate(dock.active,t)
   base.position.set(dockX+a.d,0,z);if(a.d!==at)roll(at=a.d)
   shutter.position.y=4.54*a.door
   bridge.rotation.z=-pi/2*(1-a.bridge)
   ready.visible=a.bridge===1&&!dock.halt;warn.visible=!ready.visible
   stop.position.y=.833+.116*(1-a.bridge)
   for(const [j,slat] of slats.entries()){
     const h=.953+j*.105+a.door*2.246
     slat.position.y=h;slat.visible=h<3.114
   }
 }
}
