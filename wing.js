import {weak} from './quality.js'
import * as S from './stock.js'
import {junctions,spiral,guide} from './conveyors.js'
import {buildApron} from './apron.js'
import {articleLabel,buildGoodsIn,mark,shipper} from './docks.js'
import {buildDispatch} from './dispatch.js'
import {gate} from './outbound.js'
import {mobilePose} from './crew.js'

export function buildWing(inventory,api){
 const {goods,T,scene,box,tube,glow,group,fence,rail,pallet,carton,line,solid,sign,logoPlate,openDock,routeBed,plane,lineMonitor,shadow,post,range,
   D,W,Y,K,S:metal,B,red,round,cube,paint,paperMat,labelMat,rand}=api
 const sides=[-1,1],pi=Math.PI,orange=0xe27423,upright=0x315570,cyan=0x20f0bf
 const stockColours=[0xcf9b65,0xc8b08c,0x967553,0xc39d69,0xab885d]
 const moving=[],screens=[]
 function dock(z,s,label,sea=false,key){
   openDock(z,s,sea,key)
   box(s*79.6,5.3,z,.41,.96,3.52,K)
   sign(label,s*79.38,5.3,z,3.41,.82,scene,-s*pi/2,'#202e39','#ffffff')
   for(const k of sides)line(s*73,z+k*1.93,11.75,.087)
 }
 function bed(x,z,b,c,h=.94,width=1.37){routeBed(x,z,b,c,h,h,width,true)}
 function panel(name,x,z,side=1){
   const screen=lineMonitor(name)
   box(x,1.022,z,.09,2.03,.09,metal)
   box(x,1.754,z,1.425,.887,.105,K,scene,0,round)
   plane(screen.tex,x,1.754,z+side*.055,1.348,.76,scene,side<0?pi:0)
   api.displayBack(x,1.754,z-side*.053,1.425,.887,-side)
   box(x,.363,z,.124,.728,.123,Y)
   solid(x,z,1.43,.124)
   return screen
 }
 const noEntry=api.texture(256,256,u=>{
   u.clearRect(0,0,256,256);u.fillStyle='#fff';u.beginPath();u.arc(128,128,124,0,7);u.fill()
   u.fillStyle='#15191f';u.beginPath();u.arc(128,58,17,0,7);u.fill();u.fillRect(108,80,40,64);u.lineCap='round'
   u.strokeStyle='#15191f';u.lineWidth=17;for(const [a,b,c,d] of [[117,142,96,206],[139,142,158,206],[110,90,84,132],[146,90,172,132]]){u.beginPath();u.moveTo(a,b);u.lineTo(c,d);u.stroke()}
   u.strokeStyle='#c4161c';u.lineWidth=22;u.beginPath();u.arc(128,128,112,0,7);u.stroke();u.beginPath();u.moveTo(50,50);u.lineTo(206,206);u.stroke()
 })
 const transfer=junctions(api,inventory,moving)
 let run
 function rack(l){
   const levels=l.manual?6:8,H=S.shelf(levels-1)+1.572
   for(const s of sides){
     const z=l.z+s*2.25
     const center=S.rackX((S.bays-1)/2),len=S.pitch*S.bays
     shadow(center,z,len,3.6)
     for(let b=0;b<=S.bays;b++){
       const x=S.rackX(b)-S.pitch/2
       for(const k of sides){
         box(x,H/2,z+k*.652,.115,H,.094,upright)
         box(x,.081,z+k*.652,.196,.162,.174,metal)
         if(b%3===0)box(x,.46,z+k*.654,.151,.841,.135,Y)
       }
       range(35)
       for(let h=.57,j=0;h<H-.45;h+=1.123,j++)box(x,h,z,.054,.061,1.673,metal,scene,0,cube,paint,j%2?.703:-.703)
       range(300)
       if(b===S.bays)break
       for(let level=0;level<levels;level++){
         const a=S.rackX(b),y=S.shelf(level)
         for(const k of sides)box(a,y-.079,z+k*.397,1.783,.158,.117,orange)
         const assigned=l.slots.find(c=>c.bay===b&&c.lev===level&&c.side===s)
         if(assigned){
           if(assigned.blocked){
             box(a,y+.46,z+s*.546,1.58,.084,.052,red,scene,.43)
             sign('GESPERRT',a,y+.46,z+s*.596,.927,.202,scene,s<0?pi:0,'#cd331e','white')
           }
           continue
         }
         if(rand()<(l.manual?.19:.098))continue
         // Articles stand in groups, as they came in. Opened pallets are lower.
         if(!run||rand()<.22)run={col:stockColours[Math.floor(rand()*5)],height:.748+Math.floor(rand()*3)*.246,load:goods.hash(b,l.z,level)<(l.manual?.5:.28)?null:goods.pick(b,l.z+s,level)}
         const col=run.col,height=run.height-(rand()<.16?.246:0)
         if(run.load){goods.put(run.load,a+(goods.hash(b,level,z)-.5)*.05,y+.165,z,scene,(goods.hash(level,z,b)-.5)*.03);if(run.load.own)continue}
         box(a,y+.146,z,1.214,.038,.954,0xc79c6d,scene,0,cube,api.palletWood)
         box(a,y+.011,z,1.214,.022,.954,0x94704d,scene,0,cube,api.palletWood)
         for(const k of [-1,0,1])box(a+k*.533,y+.075,z,.146,.106,.95,0xa87e55,scene,0,cube,api.palletWood)
         if(run.load)continue
         box(a,y+.165+height/2,z,1.184,height,.916,col,scene,0,cube,api.stackMat)
         range(32)
         for(const k of sides){
           box(a+.324*k,y+.164+height/2,z,.032,height+.018,.927,k<0?0x455454:0x566765)
           box(a,y+.16+height*.54,z+k*.461,.219,.136,.006,W,scene,0,cube,labelMat)
         }
         range(300)
       }
       if(b%3===0)sign(l.name+'   '+String(b+1).padStart(2,'0'),x,.978,z+s*.714,.412,.134,scene,s<0?pi:0,'#203244','white')
     }
     for(const x of [-47.4,21.25]){
       post(x,z+.583);post(x,z-.583)
     }
   }
   solid(-12.6,l.z,74,6.27)
   if(!l.manual){
     box(-12.5,.083,l.z,79,.163,.182,metal)
     box(-12.5,14.368,l.z,81,.224,.184,metal)
     for(let x=-49;x<28;x+=4.45)box(x,14.092,l.z,.153,.203,5.868,metal)
     for(const s of sides){
       fence(-12.43,l.z+s*3.076,76,2.54)
       box(-12.43,.203,l.z+s*3.084,76,.173,.059,Y)
     }
     // Sprinkler pipes behind the pallets on every second level.
     for(const s of sides){
       for(const level of [2,4,6]){
         const y=S.shelf(level)-.22,z=l.z+s*2.98
         tube(-12.4,y,z,.055,69,.055,red,scene,pi/2)
         range(34);for(let b=1;b<S.bays;b+=2)tube(S.rackX(b),y-.055,z,.026,.07,.026,metal);range(300)
       }
       for(const x of [-46.95,20.95])tube(x,8.3,l.z+s*2.98,.08,16.4,.08,red)
     }
   }else{
     // Kerb rails keep the truck on its line, 1.80 m apart, with flared inlets.
     for(const s of sides){
       box(-12.75,.05,l.z+s*1.16,72.6,.10,.44,0x8d9190);box(-12.75,.075,l.z+s*.925,72.6,.15,.05,Y)
       for(const e of sides)box(-12.75+e*36.75,.075,l.z+s*.99,1.02,.15,.05,Y,scene,0,cube,paint,0,s*e*.22)
       solid(-12.75,l.z+s*1.16,72.6,.5)
     }
     // Nobody walks into the aisle: floor bar, prohibition sign, scanner posts.
     for(const [x,d] of [[25.1,1],[-50.6,-1]]){
       line(x,l.z,.14,1.9,Y)
       plane(noEntry,x-d*.3,.0125,l.z,.9,.9,scene,d*pi/2,-pi/2,{transparent:true,depthWrite:false})
       for(const s of sides){
         box(x,.62,l.z+s*1.32,.11,1.24,.11,Y);box(x,1.02,l.z+s*1.26,.085,.22,.03,K);box(x,.01,l.z+s*1.32,.24,.02,.24,metal)
         glow(x,1.29,l.z+s*1.32,.07,.05,.07,s>0?0x2bff7a:0xffb52a)
         plane(noEntry,x+d*.062,.70,l.z+s*1.32,.10,.10,scene,d*pi/2,0,{transparent:true})
       }
     }
   }
   for(const x of l.manual?[-49,23.8]:[-53.1,28.1]){
     // Over the automatic aisles the header hangs from the end of the top rail.
     const top=l.manual?11.2:14.6
     if(l.manual)for(const s of sides)box(x,(top+.4)/2,l.z+s*3.037,.141,top+.4,.141,metal)
     box(x,top,l.z,.163,.94,6.24,D)
     for(const s of sides)sign(l.name+'    /    '+(l.manual?'SCHMALGANG':'SSI EXYZ'),x+s*.086,top,l.z,5.984,.812,scene,s*pi/2,'#203244','white')
     const at=l.manual?x:x<0?-49:23.8
     if(!l.manual)for(const s of sides)box(at,2.6,l.z+s*3.037,.141,5.2,.141,metal)
     for(const s of sides){
       box(at,4.56,l.z+s*3.15,1.838,1.075,.163,D)
       sign(l.name,at,4.56,l.z+s*3.242,1.562,.874,scene,s===1?0:pi)
       sign(l.name,at,4.56,l.z+s*2.956,1.562,.874,scene,s===1?pi:0)
     }
   }
 }
 function person(p,seated=false,variant=0){
   return mobilePose(api.employee(p,variant),seated)
 }
 function machine(l){
   const truck=group(0,0,l.z),hoist=group(0,0,0,truck),fork=group(0,0,0,hoist)
   const height=l.manual?10.2:14.16
   if(!l.manual){
     box(-.08,.482,0,3.91,.441,.787,D,truck,0,round)
     for(const s of sides){
       box(0,.468,s*.418,3.628,.284,.09,Y,truck)
       tube(s*1.395,.423,0,.536,1.032,.536,K,truck,0,pi/2)
       tube(s*1.395,.423,0,.358,1.046,.358,metal,truck,0,pi/2)
       box(-1.004,height/2,s*.226,.446,height,.056,Y,truck)
       box(-.782,height/2,s*.331,.075,height,.084,metal,truck)
       box(-1.22,height/2,s*.329,.088,height,.086,D,truck)
       box(-1.29,height/2,s*.379,.033,height,.029,K,truck)
       box(-1.02,.986,s*.552,.795,.639,.138,W,truck)
       logoPlate(-1.015,1.021,s*.626,.72,truck,s===1?0:pi)
       box(-.968,.069,s*.395,.561,1.058,.149,D,hoist,0,round)
       box(-.797,.091,s*.491,.418,.816,.088,Y,hoist)
       for(let j=0;j<3;j++)tube(-.821,-.27+j*.353,s*.547,.099,.032,.099,metal,hoist,0,pi/2)
     }
     box(-1.004,height/2,0,.147,height,.41,metal,truck)
     box(-.978,13.976,0,1.974,.332,1.013,D,truck)
     for(let j=0;j<6;j++){
       const g=group(-1.02,2.342+1.879*j,.263,truck)
       sign(j===2?'SSI EXYZ':'SSI SCHÄFER',0,0,0,.415,.086,g)
     }
     glow(.578,.512,.474,.286,.034,.044,cyan,truck)
     box(1.013,.926,0,.423,.627,.787,W,truck,0,round)
     for(let j=0;j<6;j++)box(1.019,.791+j*.052,.396,.321,.021,.018,K,truck)
   }else{
     box(-1.03,.476,0,1.892,.693,1.327,Y,truck,0,round)
     box(-1.03,.225,0,1.956,.176,1.36,D,truck,0,round)
     for(const s of sides){
       box(.092,.235,s*.633,1.873,.19,.166,D,truck)
       box(-.816,height/2,s*.485,.174,height-.1,.143,D,truck)
       box(-.706,height/2,s*.485,.061,height-.1,.083,metal,truck)
       box(-.878,height/2,s*.554,.057,height-.1,.024,Y,truck)
       box(-1.86,1.631,s*.538,.101,1.717,.093,D,truck)
       for(const a of [-1.616,.751]){
         tube(a,.23,s*.611,.459,.22,.459,K,truck,0,pi/2)
         tube(a,.23,s*.611,.293,.235,.293,metal,truck,0,pi/2)
         tube(a,.23,s*.611,.163,.255,.163,Y,truck,0,pi/2)
       }
       // Guide rollers against the kerb rails.
       for(const a of [-1.72,.92]){box(a,.115,s*.76,.09,.05,.22,D,truck);tube(a,.10,s*.845,.10,.07,.10,Y,truck)}
       box(-1.672,.944,s*.632,.526,.178,.071,K,truck)
       glow(-1.672,.967,s*.672,.354,.056,.011,0xffaf16,truck)
       box(-.724,.002,s*.488,.132,.848,.167,Y,hoist)
     }
     for(let j=0;j<7;j++)box(-.821,1.131+j*1.49,0,.166,.122,1.047,D,truck)
     box(-1.394,2.528,0,1.284,.11,1.263,Y,truck,0,round)
     box(-1.753,1.331,0,.095,.857,.558,K,truck,0,round)
     box(-1.539,.861,0,.528,.163,.545,K,truck,0,round)
     const seat=group(-1.502,.374,0,truck);seat.rotation.y=-pi/2
     const driver=person(seat,true,l.i)
     let before
     moving.push(t=>{
       // Looks where the truck goes: ahead, over the shoulder in reverse, up at the forks.
       const p=S.cranePose(l,t),dt=before?t-before.t:0
       if(dt>.004){
         const vx=(p[0]-before.x)/dt,vy=(p[1]-before.y)/dt,far=Math.min(1,dt*3)
         before.look+=((vx<-.12?-1.15:0)-before.look)*far;before.nod+=((Math.abs(vy)>.05||p[1]>2&&Math.abs(vx)<.1?.34:0)-before.nod)*far
         before.lever+=((Math.abs(vy)>.03||Math.abs(p[2]-before.z)/dt>.03?1:0)-before.lever)*far
       }
       before=Object.assign(before||{look:0,nod:0,lever:0},{t,x:p[0],y:p[1],z:p[2]})
       driver.life=t+l.i*6.1;driver.glance=.35;driver.lever=before.lever;driver.nod=before.nod
       driver(0,-.414,.937,undefined,0,0,before.look)
     })
     box(-1.101,1.287,0,.203,.114,.564,D,truck)
     glow(-1.851,2.635,-.397,.091,.103,.091,0xffab10,truck)
   }
   box(0,-.185,0,1.462,.21,1.177,D,hoist)
   for(const s of sides){
     box(s*.302,-.057,0,.174,.108,1.282,metal,hoist)
     const slide=group(s*.302,0,0,hoist)
     box(0,.017,0,.137,.051,1.321,D,slide)
     box(s*.302,.076,0,.115,.061,1.124,metal,fork)
     box(s*.303,.076,.549,.119,.06,.035,Y,fork)
     box(s*.303,.076,-.549,.119,.06,.035,Y,fork)
     moving.push(()=>{slide.position.z=fork.position.z*.5})
   }
   moving.push(t=>{
     const v=S.cranePose(l,t)
     truck.position.x=v[0];hoist.position.y=v[1];fork.position.z=v[2]-l.z
   })
   solid(-51,l.z,5,2.4);solid(25,l.z,5.8,2.4)
   // Both aisle ends are closed off: mesh front, interlocked service door, buffers.
   for(const [x,d] of [[27.86,1],[-53.46,-1]]){
     const end=group(x,0,l.z);end.rotation.y=pi/2
     fence(0,0,2.36,2.4,end)
     // Mesh from wall to wall. Only the pallet line has an opening, watched by a
     // light curtain that is muted while a load passes.
     const way=-d*2.25
     fence(d*2.128,0,1.896,2.4,end);fence(-d*1.3275,0,.295,2.4,end)
     solid(x,l.z-d*2.128,.12,1.9)
     // The sides reach to the aisle fence, in the narrow aisles to the rack itself.
     const inner=l.manual?(d>0?21.35:-47.5):-12.43+d*38
     for(const k of sides){solid((x+inner)/2,l.z+k*3.076,Math.abs(x-inner),.1);fence((x+inner)/2,l.z+k*3.076,Math.abs(x-inner),2.4)}
     box(way,2.08,0,1.55,.07,.07,Y,end);fence(way,0,1.55,.36,end,2.04)
     for(const k of sides){
       box(way+k*.755,1.04,d*.10,.075,2.08,.09,Y,end)
       box(way+k*.715,1.32,d*.10,.012,1.10,.05,K,end)
       for(let j=0;j<3;j++)glow(way+k*.7075,.92+j*.4,d*.10,.004,.03,.022,0xff3021,end)
       box(way+k*.735,1.12,d*.34,.05,.05,.42,metal,end);tube(way+k*.715,1.12,d*.54,.04,.05,.04,K,end,pi/2)
     }
     tube(way+.755,2.13,d*.10,.075,.05,.075,K,end);tube(way+.755,2.20,d*.10,.07,.09,.07,W,end)
     for(const k of sides)box(-d*.52+k*.46,1.12,d*.05,.06,2.2,.07,Y,end)
     for(const h of [.07,1.12,2.19])box(-d*.52,h,d*.05,.98,.06,.06,Y,end)
     box(-d*.99,1.16,d*.09,.1,.28,.1,K,end,0,round);box(-d*.99,1.26,d*.15,.045,.05,.03,red,end)
     box(d*.52,1.30,d*.08,.34,.42,.13,0xd7dad9,end,0,round);tube(d*.45,1.36,d*.16,.075,.05,.075,red,end,0,pi/2)
     for(let k=0;k<2;k++)tube(d*.56+k*.07,1.36,d*.15,.03,.03,.03,k?0x2b5fae:0x1f9b4c,end,0,pi/2)
     sign((l.manual?'⚠   SCHMALGANGSTAPLER  ':'⚠   REGALBEDIENGERÄT  ')+l.name,-d*.52,1.70,d*.092,.84,.15,end,d>0?0:pi,'#ffd400','#15191f')
     sign('Zutritt verboten  ·  Schlüsseltransfer',-d*.52,1.52,d*.092,.84,.09,end,d>0?0:pi,'#f4f4f0','#b5201a')
     for(const k of sides){box(x-d*.55,.42,l.z+k*.28,.34,.2,.2,Y);tube(x-d*.80,.42,l.z+k*.28,.17,.18,.17,K,scene,pi/2)}
     solid(x,l.z,.12,2.4)
   }
 }
 function unloading(l){
   const z=l.z-2.25
   if(l.i===0){
     bed(-71.69,z,-68.51,z)
     transfer(-67.75,z,.94)
     bed(-66.99,z,-64.76,z)
   }else bed(-71.69,z,-64.76,z)
   const lift=api.truck(-76,z,pi/2,true),p=lift.p
   const seat=group(0,.643,-.143,p);seat.rotation.y=pi
   const drive=person(seat,true,l.i)
   solid(-75.4,z+1.1,7.4,4.4)
   // Mini levers for lift, tilt and side shift on the right armrest.
   box(.335,.715,-.27,.13,.05,.26,K,seat,0,round);for(let k=0;k<3;k++){tube(.295+k*.037,.765,-.335,.012,.07,.012,metal,seat);tube(.295+k*.037,.80,-.335,.024,.02,.024,k?K:Y,seat)}
   for(const s of sides){
     for(let i=0;i<7;i++)line(-78.41+i,z+(s<0?-1.5:3.5),.613,.084)
     post(-71.86,z+s*1.122)
   }
   moving.push(t=>{
     const q=t-(l.truckAt??-200),f=S.truckPose(q)
     lift.move(f,z)
     // Checks the fork tips and the clearance to both sides while approaching.
     const alert=ease((q-1)/.8)-ease((q-26)/.8)
     const hold=(a,b)=>ease((q-a+.45)/.4)*(1-ease((q-b)/.45))
     drive.lever=Math.max(hold(3.3,4.8),hold(12.5,14.2),hold(16.3,17.5),hold(19.7,21.3))
     // Watches the forks while lifting and leans out to see past a raised load.
     const work=Math.max(hold(3,4.4),hold(12.4,14.4),hold(16,17.4))
     drive.peer=.9*work;drive.nod=.16*work*Math.sin(q*.9+.6)
     drive(0,-.406,.811,.144,0,0,-1.027*(ease((q-4.4)/.6)-ease((q-10.2)/.6)+ease((q-17.3)/.6)-ease((q-22.2)/.6))+alert*(.13*Math.sin(q*1.21)+.17*Math.sin(q*.53+1))*(1-work)+.30*work,-f.steer*3.35)
   })
 }
 function unpack(l){
   const z=l.z-2.25,b=z+4.5
   bed(-73,z,-71.19,z,1.109,.872);api.telescope(-1,z,73,1.109,.872,{seam:true})
   bed(-69.245,z,-64.76,z)
   bed(-70,b-.762,-70,z+.762,.94,1.324)
   transfer(-70,z,.94)
   const platform=group(-70,.32,b)
   box(0,-.149,0,1.452,.201,1.336,D,platform)
   for(let i=-5;i<=5;i++)tube(i*.126,-.047,0,.093,1.28,.093,metal,platform,0,pi/2)
   solid(-70,b,1.527,1.526)
   for(const k of sides){
     box(-70+.791*k,.445,b+.693,.142,.892,.134,Y)
     box(-70.798,2.854,z+k*.842,3.161,.175,.125,metal)
     for(const x of [-72.31,-69.286]){
       box(x,1.417,z+k*.858,.089,2.834,.091,metal)
       box(x,.379,z+k*.858,.158,.758,.159,Y)
       box(x,.603,z+k*.858,.166,.107,.167,D)
     }
   }
   const bridge=group(),gantry=group(),vac=group()
   box(0,0,0,.225,.184,1.856,Y,bridge)
   box(0,0,0,.395,.285,.432,D,gantry,0,round)
   box(0,-.323,0,.092,.651,.098,metal,gantry)
   box(0,.549,0,.064,.917,.071,metal,vac)
   box(0,.107,0,.422,.067,.256,Y,vac)
   for(const k of sides)for(const a of sides){
     tube(.176*k,.019,.124*a,.087,.038,.087,K,vac)
     tube(.176*k,.063,.124*a,.035,.058,.035,metal,vac)
   }
   sign('ENTLADUNG   /   CONTAINER',-70.786,3.173,z+.861,3.068,.398,scene,0,'#14598a','#fff')
   moving.push(t=>{
     const u=l.incoming,q=u?t-u.start:40
     platform.position.y=.32+.62*(ease(q/1.93)-ease((q-5)/2))
     const a=u?S.containerHead(u,t):[-71.65,1.755,z]
     bridge.position.set(a[0],2.843,z)
     gantry.position.set(a[0],2.718,a[2])
     vac.position.set(...a)
   })
 }
 // Film stock is one continuous helical strip. Geometry accumulates on
 // the load in pallet coordinates while the feed head stays in world space.
 const web=spiral(T),strip=web.strip
 const film=new T.MeshPhysicalMaterial({color:0xd6e7f1,roughness:.19,metalness:.07,clearcoat:.74,
   transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 api.daylight(film)
 const filmLight=film.onBeforeCompile
 if(!weak())film.onBeforeCompile=shader=>{
   filmLight(shader)
   shader.vertexShader='varying vec2 sheetUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetUv=uv;')
   shader.fragmentShader='varying vec2 sheetUv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float t=sheetUv.y;
     float edge=1.-smoothstep(.002,.012,min(t,1.-t));
     float streak=sin(803.*t+.33*sin(sheetUv.x*47.+t*29.));
     float gloss=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     float crease=.5+.5*sin(174.*t+.83*sin(sheetUv.x*37.+t*12.));
     diffuseColor.a+=.096*edge+.015*streak+.079*gloss;
     outgoingLight+=vec3(.84,.92,1.)*(.256*edge+.072*crease+.39*gloss);
     #include <opaque_fragment>
   `)
 }
 const wrapped=new Map()
 function cover(u,p,t){
   if(u.l.manual||t<u.out+S.wrapStart||!Number.isFinite(u.out))return
   if(!wrapped.has(u)){
     const g=strip.clone()
     const sleeve=new T.Mesh(g,film)
     scene.add(sleeve);wrapped.set(u,sleeve)
   }
   const sleeve=wrapped.get(u)
   sleeve.geometry.setDrawRange(0,web.draw(S.wrapper(t-u.out).turns))
   place(sleeve,p)
 }
 function secure(l){
   const x=S.wrapperX,z=l.z+2.25,turntable=group(x,.94,z),head=group(x,1.205,z-1.246)
   bed(S.exit-.693,z,x-.951,z)
   bed(x+.951,z,59.24,z)
   solid(x,z,1.931,2.027)
   tube(0,-.148,0,1.851,.113,1.851,D,turntable)
   tube(0,-.204,0,1.848,.016,1.848,metal,turntable)
   // Rollers turn on two longitudinal bearing rails inside the rotating table.
   for(const s of sides){
     box(0,-.061,.612*s,1.441,.112,.018,metal,turntable)
     box(0,-.091,.652*s,1.295,.057,.061,K,turntable)
     box(0,-.094,.686*s,1.28,.045,.012,Y,turntable)
     for(let j=-5;j<=5;j++){
       tube(.133*j,-.048,.642*s,.03,.053,.03,metal,turntable,0,pi/2)
       tube(.133*j,-.048,.67*s,.018,.006,.018,K,turntable,0,pi/2)
     }
   }
   for(let j=0;j<36;j++){
     const a=j*pi/18
     tube(Math.cos(a)*.862,-.088,Math.sin(a)*.862,.026,.009,.026,metal,turntable)
   }
   for(let i=-5;i<=5;i++)tube(.133*i,-.047,0,.093,1.205,.093,metal,turntable,0,pi/2)
   tube(x,.67,z,1.873,.102,1.873,Y)
   tube(x,.732,z,1.612,.049,1.612,K)
   tube(x,.091,z,1.674,.117,1.674,D)
   shadow(x,z,3.61,3.295)
   for(let n=0;n<16;n++){
     const a=n*pi/8
     tube(x+.79*Math.cos(a),.158,z+.79*Math.sin(a),.04,.019,.04,metal)
   }
   tube(x,.381,z,1.482,.56,1.482,D)
   for(let s of sides){
     box(s*.748,-.068,0,.061,.117,.675,Y,turntable)
     box(x+s*.177,1.415,z-1.512,.137,2.824,.152,D)
     box(x+s*.177,1.415,z-1.423,.057,2.513,.024,metal)
     box(s*.18,0,-.138,.119,.532,.071,D,head,0,round)
     box(-.017,s*.232,0,.581,.041,.211,Y,head)
     tube(.248,0,.103*s,.046,.446,.046,metal,head)
     box(x+s*.177,.062,z-1.512,.261,.124,.318,D)
     box(x+s*.177,1.471,z-1.595,.1,2.698,.026,Y)
     for(let j=0;j<8;j++)tube(x+s*.226,.321+j*.289,z-1.431,.023,.034,.023,K,scene,0,pi/2)
     post(x+s*1.047,z-1.325,.957)
     box(x+s*1.069,1.032,z-.849,.086,2.068,.086,D)
   }
   // Film roll, cardboard core, driven pre-stretch rollers and tension indicator.
   tube(.063,0,0,.204,.412,.204,0xe3e6e8,head)
   tube(.063,0,0,.076,.524,.076,0x947659,head)
   tube(.063,.276,0,.046,.071,.046,metal,head)
   tube(-.176,0,-.014,.105,.42,.105,K,head)
   tube(-.082,0,.056,.066,.429,.066,metal,head)
   box(-.192,.308,0,.128,.113,.136,D,head,0,round)
   box(-.192,.308,.072,.075,.043,.012,cyan,head)
   box(x,2.805,z-1.512,.57,.122,.217,K)
   box(x,1.371,z-1.554,.185,2.7,.088,metal)
   for(let i=0;i<32;i++)box(x,.27+i*.072,z-1.496,.076,.026,.032,K)
   // The tail clamp moves along the web only after the turntable has stopped.
   const jaw=group(),arm=group()
   box(0,0,0,.038,.441,.053,Y,jaw)
   box(.023,0,.019,.016,.418,.031,K,jaw)
   box(0,0,0,1,.035,.042,metal,arm)
   const cutter=group()
   box(0,0,0,.026,.422,.021,metal,cutter)
   box(0,.213,0,.089,.036,.082,K,cutter)
   const motor=group(x-.436,.43,z+.692)
   tube(0,0,0,.226,.371,.226,0x385776,motor,pi/2)
   for(let k=0;k<7;k++)tube(.035*k-.106,0,0,.243,.015,.243,0x517389,motor,pi/2)
   box(.247,0,0,.139,.241,.204,metal,motor,0,round)
   box(-.241,0,0,.149,.189,.168,D,motor,0,round)
   box(-.235,.017,.099,.085,.084,.034,Y,motor)
   shadow(x-.454,z+.69,.981,.791)
   for(const s of sides){
     box(x+s*1.069,.986,z-.798,.117,.195,.061,K)
     box(x+s*1.069,1.035,z-.757,.062,.032,.023,cyan)
     box(x+s*1.069,.061,z-.849,.148,.122,.147,D)
   }
   solid(x,z-1.432,.733,.549)
   // Guard fence on both long sides, light curtains with muting at the conveyor ends.
   for(const [b,w] of [[z-1.93,3.9],[z+1.62,3.9]])fence(x,b,w,2.2)
   for(const s of sides){
     for(const k of sides){
       const b=z+k*.90
       box(x+s*1.95,.98,b,.09,1.96,.09,Y);box(x+s*1.95,1.06,b-k*.05,.05,1.3,.02,K);box(x+s*1.95,.02,b,.2,.04,.2,D)
       box(x+s*1.95,1.1,z+(k<0?-1.42:1.26),.05,2.16,.05,metal)
       for(const e of [.30,.52])box(x+s*(1.95+e),1.10,b,.05,.09,.05,K)
       box(x+s*2.17,1.02,b,.5,.03,.04,metal)
     }
     box(x+s*1.95,2.0,z,.09,.09,1.89,Y);glow(x+s*1.95,2.09,z,.07,.07,.07,0xffb52a)
     const gap=group(x+s*1.95,0,z-1.42);gap.rotation.y=pi/2;fence(0,0,1.0,2.2,gap)
     const gap2=group(x+s*1.95,0,z+1.26);gap2.rotation.y=pi/2;fence(0,0,.70,2.2,gap2)
   }
   for(const h of [.07,1.1,2.16])box(x+.9,h,z+1.66,.96,.06,.05,Y)
   for(const k of sides)box(x+.9+k*.46,1.1,z+1.66,.06,2.14,.06,Y)
   box(x+.38,1.14,z+1.70,.1,.26,.09,K,scene,0,round);box(x+.38,1.23,z+1.755,.045,.05,.03,red)
   box(x-.35,1.32,z+1.72,.26,.36,.12,0xd7dad9,scene,0,round);tube(x-.35,1.40,z+1.79,.08,.05,.08,red,scene,0,pi/2)
   sign('⚠   WICKLER  ·  Zutritt nur bei Stillstand',x+.9,1.62,z+1.70,.84,.12,scene,0,'#ffd400','#15191f')
   solid(x,z-1.93,3.9,.1);solid(x,z+1.62,3.9,.1)
   sign('WICKLER   /   '+l.name,x,2.661,z-1.389,1.877,.331,scene,0,'#1e3442','#fff')
   const warn=group(x,2.884,z-1.485)
   glow(0,0,0,.179,.132,.178,0xff9600,warn)
   const span=new T.Mesh(new T.PlaneGeometry(1,.41),film)
   scene.add(span)
   const from=S.wrapStart-.36
   moving.push(t=>{
     const q=l.output?t-l.output.out:-1
     const {angle,height,turns}=S.wrapper(q)
     turntable.rotation.y=angle
     head.position.y=.94+height-.718*ease((q-S.wrapCut)/2.2)
     warn.visible=q>=S.wrapStart-1&&q<S.wrapCut&&t%1<.53
     const station=q>=from&&q<S.wrapCut
     span.visible=station
     const clamp=ease((q-from)/.36)-ease((q-from-.37)/.32)+ease((q-S.wrapEnd)/.352)-ease((q-S.wrapEnd-.52)/.34)
     const cut=ease((q-S.wrapEnd-.37)/.078)-ease((q-S.wrapEnd-.464)/.121)
     const [gx,gz]=guide
     // Follow the current support corner. When the span becomes tangent to a
     // whole face, that face becomes part of the permanent spiral on the load.
     const [tx,tz]=web.tangent(q>S.wrapStart&&q<S.wrapEnd?turns:0)
     const dx=tx-gx,dz=tz-gz,d=Math.hypot(dx,dz),a=-Math.atan2(dz,dx)
     const originX=x+gx,originZ=z+gz
     const feed=ease((q-from)/.36)-ease((q-S.wrapEnd-.46)/.4)
     if(station){
       span.position.set(originX+dx*feed*.5,.94+height,originZ+dz*feed*.5)
       span.rotation.y=a;span.scale.x=Math.max(.001,feed*d)
     }
     const ext=.087+.824*clamp,bar=1.054*ext
     const tilt=-Math.atan2(.642,-.841)
     arm.position.set(originX-.841*ext*.5,head.position.y+.281,originZ+.642*ext*.5)
     arm.rotation.y=tilt;arm.scale.x=bar
     jaw.position.set(originX-.841*ext,head.position.y,originZ+.642*ext-.024)
     jaw.rotation.y=tilt
     cutter.position.set(originX-.841*(ext-.047),head.position.y,originZ+.642*(ext-.047)-.048+.052*cut)
     cutter.rotation.y=tilt
   })
 }
 // Suspended vacuum balancer. A hand cannot fit between neighbouring cases.
 function balancer(l,i){
   const x=S.pickX({sku:i})+.293,z=l.z+2.25
   for(const d of [-.51,2.16]){
     box(x,3.297,z+d,2.793,.117,.113,metal)
     box(x,3.234,z+d,2.781,.021,.104,Y)
     for(const k of sides)box(x+k*1.278,9.554,z+d,.025,12.41,.025,D)
   }
   const cross=group(x,3.184,z),slide=group(x,3.046,z)
   box(0,0,.821,.118,.107,2.789,D,cross)
   for(const d of [-.51,2.16])box(0,.033,d,.292,.102,.202,Y,cross,0,round)
   box(0,.035,0,.224,.156,.313,Y,slide,0,round)
   tube(0,-.301,0,.087,.572,.087,D,slide)
   tube(0,-.594,0,.096,.055,.096,metal,slide)
   const rod=group(),head=group(),on=group()
   tube(0,0,0,.047,1,.047,metal,rod)
   box(0,.066,0,.283,.065,.18,Y,head,0,round)
   tube(0,.122,0,.093,.067,.093,D,head)
   for(const k of sides){
     box(k*.079,.084,.229,.035,.043,.351,metal,head,0,round)
     box(k*.079,-.069,.4,.033,.315,.036,metal,head,0,round)
     box(k*.079,.084,.398,.051,.057,.06,D,head,0,round)
     box(k*.079,-.221,.4,.046,.046,.049,Y,head,0,round)
     tube(k*.179,-.224,.4,.028,.152,.028,K,head,pi/2)
     tube(k*.258,-.224,.4,.035,.012,.035,Y,head,pi/2)
     for(const d of sides){
       tube(.098*k,.03,.074*d,.055,.039,.055,metal,head)
       tube(.098*k,.008,.074*d,.086,.016,.086,K,head)
     }
   }
   tube(0,-.224,.4,.026,.221,.026,metal,head,pi/2)
   glow(0,0,0,.071,.017,.008,cyan,on)
   moving.push(t=>{
     const u=l.job,a=u?.sku===i?S.assist(u,t):{x,y:2.35,z:z+.23,yaw:0}
     cross.position.x=a.x;slide.position.set(a.x,3.046,a.z)
     const h=a.y+.121
     rod.scale.y=2.496-h
     rod.position.set(a.x,(h+2.496)/2,a.z)
     head.position.set(a.x,a.y,a.z);head.rotation.y=a.yaw
     on.position.set(0,.068,.096).applyQuaternion(head.quaternion).add(head.position)
     on.rotation.y=a.yaw;on.visible=!!a.active
   })
 }
 function picking(l){
   const z=l.z+2.25,a=S.stageZ(l),powered=l.i===4
   bed(S.exit-.732,z,27.119,z)
   bed(-69.25,z,27.119,z,.32,1.29)
   for(let i=0;i<3;i++){
     balancer(l,i)
     const x=S.pickX({sku:i})
     if(i!==2){
       bed(x+.831,z,x+2.019,z)
       bed(x+.831,z,x+2.019,z,.32,1.29)
     }
     const table=group(x,.94,z),lift=group(x,.94,z)
     box(0,-.198,0,1.4,.06,.62,D,lift)
     tube(0,-.107,0,1.554,.117,1.554,D,table)
     for(let j=-5;j<=5;j++)tube(j*.118,-.047,0,.093,1.255,.093,metal,table,0,pi/2)
     const lower=group(x,.32,z)
     box(0,-.168,0,1.571,.177,1.303,D,lower)
     for(let j=-6;j<=6;j++)tube(j*.119,-.047,0,.093,1.245,.093,metal,lower,0,pi/2)
     for(const k of sides){
       box(x+.791*k,.456,z-.7,.104,.912,.112,metal)
       box(x+.79*k,.454,z+.699,.069,.908,.079,metal)
       box(x+.79*k,.065,z+.697,.142,.13,.135,D)
       box(x+.79*k,.821,z+.699,.078,.111,.089,Y)
       box(0,-.133,k*.654,1.57,.177,.072,Y,lower)
       // Side channel with bearings on the turning frame, carried by the lifting frame between the posts.
       box(0,-.057,k*.645,1.02,.115,.035,metal,table)
       for(let j=-4;j<=4;j++)tube(j*.118,-.047,k*.668,.05,.014,.05,D,table,0,pi/2)
       box(.72*k,-.198,0,.06,.06,1.42,metal,lift)
     }
     for(let s of sides)box(.712*s,-.065,0,.048,.119,.514,Y,table)
     solid(x,z,1.623,1.614)
     box(x,1.41,z-.918,.074,2.815,.078,D)
     sign(l.name+'  /  P0'+(i+1),x,2.69,z-.861,1.273,.285,scene,0,'#223b57','#fff')
     const lamp=group(x,2.427,z-.849)
     glow(0,0,0,.471,.073,.084,cyan,lamp)
     moving.push(t=>{
       const active=l.job&&l.job.sku===i,q=active?t-l.split:-200
       lamp.visible=active&&q>=-S.pickAt&&q<24.8
       const descent=ease((q-24.8)/2.1)-ease((q-31.37)/2.1)
       table.position.y=lift.position.y=.94-.62*descent
       lower.position.y=.32-.62*descent
       table.rotation.y=S.turnAngle(q)
     })
   }
   const cart=group(),operator=group()
   const pose=person(operator,false,l.i)
   let rest=[0,-.42,1.09,.178]
   const width=.683
   shadow(-1.01,0,3.67,1.25,cart)
   for(const k of sides){
     for(const x of [-2.107,.087]){
       tube(x,.112,k*.272,.221,.083,.221,K,cart,0,pi/2)
       tube(x,.112,k*.272,.119,.099,.119,metal,cart,0,pi/2)
       box(x,.227,k*.272,.134,.146,.082,metal,cart)
       box(x,.664,k*.293,.044,.792,.045,metal,cart)
     }
     box(-1.014,.27,.278*k,2.48,.102,.112,powered?Y:D,cart)
     box(-1.015,1.047,k*.321,2.655,.115,.047,powered?Y:metal,cart)
     box(-1.009,.647,k*.292,2.329,.037,.037,metal,cart)
     if(powered){
       box(-1.014,.669,k*.197,2.062,.099,.112,D,cart,.382)
       box(-1.014,.669,k*.214,2.062,.093,.108,metal,cart,-.382)
     }else box(-2.373,.701,k*.293,.053,.793,.052,D,cart)
   }
   for(let i=0;i<22;i++)tube(.256-i*.121,1.068,0,.081,width-.071,.081,metal,cart,0,pi/2)
   if(powered){
     box(-2.586,.547,0,.608,.862,.774,Y,cart,0,round)
     box(-2.586,.912,0,.614,.212,.78,D,cart,0,round)
     tube(-2.703,.14,0,.277,.192,.277,K,cart,0,pi/2)
     box(-2.779,1.067,0,.065,.421,.061,D,cart,.59)
     for(const k of sides)glow(-2.906,.793,k*.24,.025,.077,.128,0xff6322,cart)
     logoPlate(-2.552,.614,.396,.501,cart)
   }else{
     for(let i=0;i<3;i++){
       box(-1.762+i*.76,.482,0,.701,.324,.54,0x365367,cart)
       box(-1.762+i*.76,.645,0,.711,.035,.561,0x7292a2,cart)
       box(-1.762+i*.76,.495,.274,.242,.113,.009,W,cart,0,cube,labelMat)
     }
   }
   const hx=powered?-2.892:-2.373
   tube(hx,powered?1.216:1.093,0,.028,.646,.028,K,cart,0,pi/2)
   box(hx,1.323,-.264,.184,.228,.058,D,cart,0,round)
   box(hx-.095,1.343,-.264,.009,.151,.046,cyan,cart)
   box(hx+.047,1.194,-.264,.038,.268,.042,metal,cart)
   for(let x=25;x<39;x+=1.12)line(x,a+.591,.713,.051,W)
   solid(31.54,a-.271,14.512,1.197)
   shadow(0,0,.94,.742,operator)
   // Before the first order the picker waits where the last one would have ended.
   {const u=[...inventory.units].find(u=>u.l===l);if(u){const v=S.worker({...u,out:0},S.pickAt-30);cart.position.set(v.front,0,a);operator.position.set(v.x,0,v.z);operator.rotation.y=v.yaw}}
   moving.push(t=>{
     const u=l.job
     pose.life=t+l.i*7.7
     if(!u){pose.glance=pose.loose=1;pose(...rest);return}
     const v=S.worker(u,t),q=t-u.out-S.pickAt
     // Between two orders the hands leave the handle and hang down.
     pose.loose=pose.glance=ease((q-29)/1.4)+1-ease((q+16.4)/1.2)
     cart.position.set(v.front,0,a)
     operator.position.set(v.x,0,v.z)
     operator.rotation.y=v.yaw
     rest=S.assist(u,t,v).pose;pose(...rest)
   })
   quality(l,a)
 }
 function quality(l,z){
   const x=41.28,arch=x+1.085
   const p=group(x,0,z+.983),pose=person(p,false,l.i+2)
   solid(x,z+1.013,.71,.596)
   for(let k of sides){
     box(arch,1.173,z+.596*k,.067,2.346,.069,metal)
     box(arch-.042,1.561,z+.597*k,.091,.114,.112,Y)
   }
   box(arch,2.313,z,.222,.167,1.373,D)
   glow(arch,2.211,z,.139,.032,1.021,0xedfaff)
   sign('QS   /   PACKEN',arch,2.532,z+.011,1.876,.331,scene,0,'#243444','white')
   // The scanner and the print-and-apply roller follow the physical shipment.
   const applicator=group(arch,1.445,z)
   for(const k of sides){
     box(arch,1.952,z+k*.192,.089,.689,.033,metal)
     tube(arch-.12,2.028,z+k*.112,.202,.018,.202,D,scene,0,pi/2)
   }
   tube(arch-.12,2.028,z,.181,.202,.181,W,scene,0,pi/2)
   box(arch,1.764,z,.267,.302,.354,D,scene,0,round)
   box(arch+.121,1.791,z,.039,.115,.219,Y)
   box(0,.166,0,.063,.24,.076,metal,applicator)
   tube(0,.048,0,.093,.202,.093,0x2d3841,applicator,0,pi/2)
   const tool=group()
   box(-.012,.035,-.012,.036,.135,.050,D,tool,0,round,paint,-.12)
   box(-.012,.118,-.045,.066,.060,.160,Y,tool,0,round);box(-.012,.114,-.128,.072,.066,.026,K,tool,0,round);box(-.012,.120,.040,.050,.040,.012,K,tool)
   glow(-.012,.114,-.142,.046,.026,.003,0x52ffc3,tool)
   moving.push(t=>{
     const u=l.job
     let d=1,press=1
     if(u&&t>u.out+S.packAt-.5&&t<u.out+S.packAt+12)for(let j=0;j<4;j++){
       const gap=S.casePose(u,t,j)[0]-x
       if(Math.abs(gap)<Math.abs(d))d=gap
       press=Math.min(press,Math.abs(gap+x-arch))
     }
     applicator.position.y=1.445+.109*ease((press-.156)/.18)
     const act=1-ease(Math.abs(d))
     const v=.132*act*d,h=1.176+.327*act,w=-.381-.055*act
     pose.life=t+l.i*9.1+3;pose.glance=1-act
     pose(v,w,h,.105)
     tool.position.set(x+v+.105,h,z+.983+w)
   })
 }
 function ease(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
 for(const l of inventory.lanes){
   const z=l.z,a=z-2.25,b=z+2.25
   dock(a,-1,'WE   0'+(1+l.i)+(l.manual?'   /   ISO':'   /   LKW'),l.manual,'B'+l.i)
   if(l.manual)unpack(l)
   else unloading(l)
   transfer(-64,a,.94);bed(-63.24,a,S.entry+.682,a)
   bed(-64,a-2.93,-64,a-.76)
   sign('PRÜFPLATZ',-64,2.97,a-2.925,1.887,.43,scene,0,'#892e22','#fff')
   for(const s of sides){
     box(-64+s*.91,1.61,a-2.925,.098,3.22,.108,D)
     // The quarantine spur exits to -Z. Cantilever the inspection bridge
     // from its far edge so neither direction crosses an upright.
     box(-64+s*.857,1.589,a+.844,.106,3.178,.096,metal)
     box(-64+s*.857,1.464,a+.815,.139,.447,.168,K)
     box(-64+s*.857,.459,a+.844,.146,.918,.136,Y)
     box(-64+s*.857,3.174,a+.338,.129,.157,1.119,D)
     solid(-64+s*.857,a+.844,.157,.152)
   }
   box(-64,3.176,a,1.986,.17,.264,Y)
   glow(-64,3.071,a,1.697,.028,.04,0xbdfdff)
   const fault=group(-64,3.27,a)
   glow(0,.094,0,.163,.186,.16,0xff9732,fault)
   moving.push(t=>{const u=l.incoming;fault.visible=!!u&&t>=u.start+14+S.transferDelay(u)&&t<u.start+14+u.hold+S.transferDelay(u)})
   rack(l);machine(l)
   if(l.manual){
     picking(l)
     bed(38.633,S.stageZ(l),56.71,S.stageZ(l),1.109,1.008);routeBed(56.71,S.stageZ(l),59.24,S.stageZ(l),1.109,.94,1.008,true)
   }else secure(l)
   const sz=S.stageZ(l)
   transfer(60,sz,.94)
   if(l.manual){
     // Lower the case roller track by the height of an empty pallet before the merge.
     box(59.222,.741,sz,.07,.158,.997,Y)
   }
   const screen=panel(l.name,29.42,l.manual?b-1.083:b+1.123)
   screens.push(screen)
   const label=l.manual?'SCHMALGANGLAGER':'AUTOMATISCHES HOCHREGAL'
   sign(label,-14,5.412,z+3.086,6.781,.698,scene,0,'#233449','#fff')
   sign(l.name+'   ·   '+(l.manual?'ENTNAHME':'VOLLPALETTEN'),34,l.manual?4.75:3.788,b+.981,4.514,.614)
   for(const a of [31.984,36.016])box(a,10.364,b+.981,.022,12.612,.022,K)
   for(const k of sides){
     const path=z+k*5.785
     line(-12,path,87,.067,W)
     for(let x=-50;x<=26;x+=4)line(x,path+k*.373,1.954,.083,Y)
   }
   for(let j=0;j<3;j++)for(let k=0;k<2;k++)pallet(45+j*1.51,z-3.94+k*1.314,1+Math.floor(rand()*3))
 }
 moving.push(buildApron(inventory,{...api,bed,transfer,panel}))
 const joins=inventory.lanes.map(S.stageZ).concat(S.gateZ).sort((a,b)=>a-b)
 for(let k=1;k<joins.length;k++)bed(60,joins[k-1]+.76,60,joins[k]-.76)
 for(const z of S.gateZ)transfer(60,z,.94)
 moving.push(buildDispatch(inventory,{...api,bed}))
 for(const {name,z} of inventory.docks){
   sign('VERSAND   /   '+name,71,4.389,z,6.492,.783)
   for(const k of sides)box(71+2.61*k,10.524,z,.033,11.994,.033,D)
 }
 for(const k of sides){
   for(let j=0;j<9;j++){
     // Two rows gave way to the line to WA 04. The one between both lines is gone too: no forklift reaches that island.
     if(k>0&&j<3)continue
     line(70,111+k*(4+j*3.6),12,.079)
     for(let n=0;n<5;n++)if(rand()<.767)pallet(65.42+n*1.444,111+k*(4.98+j*3.6),1+Math.floor(rand()*3))
   }
 }
 const boards=inventory.docks.map(d=>panel(d.name+'   /   VERSAND',63.36,d.z+1.021))
 // The switch below the board closes the gate for new shipments.
 for(const {z} of inventory.docks){box(63.36,1.13,z+1.092,.13,.19,.056,Y,scene,0,round);tube(63.36,1.14,z+1.132,.056,.032,.056,red,scene,0,pi/2)}
 for(const x of [-35,34]){
   sign('PALETTENLAGER   /   H01 – M03',x,4.91,157.4,8.112,.865,scene,0)
   for(const s of sides)box(x+s*3.442,10.632,157.4,.039,10.62,.039,metal)
 }
 // The pool is allocated at build time. A pallet keeps its group until
 // all of its cases and (where required) the empty pallet reach their docks.
 const used=new Map(),wood=new Map()
 for(const u of inventory.units)if(u.l.manual&&!wood.has(u.carrier)){
   const p=group()
   pallet(0,0,0,0,p);wood.set(u.carrier,p)
 }
 const container=()=>{
   const c=group()
   box(0,.157,0,.553,.307,.428,0x506879,c,0,round)
   box(0,.034,0,.56,.051,.436,0x3a4c58,c)
   box(0,.316,0,.574,.04,.448,0x95abb5,c,0,round)
   for(const k of sides){
     for(let j=-2;j<=2;j++)box(j*.122,.167,k*.218,.016,.22,.013,0x668092,c)
     box(0,.26,k*.22,.159,.054,.012,K,c,0,round)
     box(.267*k,.171,0,.017,.284,.447,0x607b90,c)
     box(.029,.148,.226*k,.177,.081,.005,W,c,0,cube,labelMat)
     box(.282*k,.179,0,.008,.065,.146,K,c,0,round)
     box(.192*k,.298,.22,.043,.047,.014,Y,c)
   }
   return c
 }
 // Loads of every aisle: the shipper stays the same from goods-in to the trailer. Full pallets show their article on
 // both short sides, picked cases travel on the wood of their aisle and get a label after packing.
 const pool=inventory.lanes.map(l=>Array.from({length:l.manual?14:24},()=>{
   const g={cases:Array.from({length:l.manual?4:12},(_,j)=>{
     if(l.manual&&l.i!==4)return container()
     const c=group();c.no=mark(l,j)
     carton(0,0,0,.576,.336,.452,c,shipper(l))
     box(0,.167,-.228,.128,.077,.005,W,c,0,cube,labelMat)
     return c
   }),labels:[],articles:[]}
   if(l.manual)g.labels=g.cases.map(()=>{
     const stamp=group()
     box(0,0,0,.196,.002,.148,W,stamp,0,cube,labelMat)
     return stamp
   });else{
     g.base=group();pallet(0,0,0,0,g.base);g.base.visible=false
     const [x,y,z,w,h,d]=articleLabel
     g.articles=[0,1,2].map(k=>{const q=group(0,0,0,g.base);q.no=l.i*3+k;for(const s of sides)box(s*x,y,z,w,h,d,W,q,0,cube,labelMat);return q})
   }
   for(const c of [...g.cases,...g.labels])c.visible=false
   return g
 }))
 const place=(obj,p)=>{obj.position.set(p[0],p[1],p[2]);obj.rotation.set(0,p[3]||0,p[4]||0,'YXZ')}
 let last=-1
 function update(){
   const t=inventory.time
   for(const [u,sleeve] of wrapped)if(!inventory.units.has(u)){
     scene.remove(sleeve);sleeve.geometry.dispose();wrapped.delete(u)
   }
   for(const [u,g] of used)if(!inventory.units.has(u)){
     g.cases.forEach(c=>c.visible=false)
     g.labels.forEach(c=>c.visible=false)
     if(!u.l.manual)g.base.visible=false
     pool[u.l.i].unshift(g);used.delete(u)
   }
   for(const u of inventory.units){
     if(!used.has(u)){
       const g=pool[u.l.i].pop()
       if(u.l.manual)g.base=wood.get(u.carrier)
       g.articles.forEach((q,k)=>{q.visible=k===u.sku})
       used.set(u,g)
     }
     const g=used.get(u),p=S.palletPose(u,t)
     if(!u.returned){g.base.visible=true;place(g.base,p)}
     cover(u,p,t)
     for(let j=0;j<(u.l.manual?4:12);j++){
       const c=g.cases[j]
       c.visible=t<(u.trip?.gone??Infinity)&&(!u.l.manual||t>=S.boxStart(u,j))
       if(c.visible)place(c,S.casePose(u,t,j,p))
       if(u.l.manual){
         const sticker=g.labels[j]
         const length=ease((c.position.x-42.365+.098)/.196)
         sticker.visible=c.visible&&u.state==='output'&&length>0
         if(sticker.visible){
           sticker.position.copy(c.position)
           sticker.position.x+=.098*(1-length)
           sticker.position.y+=.341
           sticker.scale.x=length
         }
       }
     }
   }
   moving.forEach(fn=>fn(t))
   if(last===Math.floor(t*4))return
   last=Math.floor(t*4)
   for(const l of inventory.lanes){
     const unit=l.output||l.crane?.u||l.incoming
     const stock=l.slots.filter(s=>s.u?.state==='stock').length
     const waiting=l.output&&t>=l.output.buffer&&t<l.output.go
     screens[l.i].draw(unit?S.status(unit,t):'Bereit',['Aktiver Bestand     '+stock+' PL','Offene Aufträge     '+l.queue.length,'Nachschub     '+(l.incoming?.restock||'–')],waiting)
   }
   for(const [k,d] of inventory.docks.entries()){
     const f=d.active
     boards[k].draw(d.halt?'Tor gesperrt':gate(f,t).state,['Tour     '+f.number+'    ·    '+f.loaded+' / '+f.booked+' Einheiten','Ausgefahren     '+d.orders+' Aufträge',d.manual?'Leerpaletten zurück     '+inventory.stats.empties:'Wartezeit im Mittel     '+Math.round(d.wait)+' s'],d.halt)
   }
 }
 moving.push(buildGoodsIn(inventory,api))
 update()
 return {update,used}
}

