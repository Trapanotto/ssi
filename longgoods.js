// Long goods: cantilever racking, a four-way side loader with standing driver, a saw line and
// one person who loads the cut lengths onto trolleys. Every bar and every cut is counted.
import {mobilePose,gait} from './crew.js'
import {route} from './baler.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),wrap=a=>a-2*PI*Math.round(a/(2*PI))
export const barLength=6,cut=1.45,kerf=.004,trim=.02,size=.10,pitch=.17,perLayer=4,perTrolley=32,maxLayers=3
export const rack={x:11.5,col:10.93,bays:[31.3,37.9],levels:[.42,1.22,2.02,2.82,3.62]},layerH=.165
export const table={x:16.4,z:38.05,y:.86},saw={x:16.4,z:41.9},lane=table.x+1.5*pitch,stopZ=44.27
export const truckX={rack:13.3,table:18.2},crossZ=31.3,bed=.61,reachMax=1.25,home=-.55
export const slots=[0,1,2,3,4].map(i=>[22.2,32.2+1.15*i]),station=[19.3,43.55],laneX=20.5
const kinds=['Aluminiumprofil','PVC-Rohr','KG-Rohr DN 110'],levelKind=[0,0,1,2,2],back=.98
export const roads=slots.map(([x,z])=>route([station,[19.4,42.4],[laneX,40.9],[laneX,z],[x,z]],1.3))
const pickX=17.42,putX=18.55,standZ=(stopZ-cut/2)

export class LongGoods{
 constructor(){
  this.time=0;this.serial=0
  this.stock=rack.bays.flatMap((z,b)=>rack.levels.map((y,l)=>({b,l,z,y,kind:levelKind[l],n:1+(b*2+l*5)%3})))
  this.truck={x:truckX.table,z:crossZ,reach:0,lift:bed,load:null,v:0,axis:'z',steer:0};this.plan=[];this.now=null
  this.order={kind:1,left:1};this.taken=0
  this.bars=[1,1,1];this.kind=1;this.shift=0;this.saw={phase:'idle',t:0,feed:0,at:0,blade:0,clamp:0,left:barLength};this.piece=null;this.cuts=0;this.barsDone=0;this.scrap=[];this.dropped=9
  this.trolleys=slots.map((_,i)=>({i,x:0,z:0,a:0,slot:i===4?null:i,n:0,kind:1}));for(const q of this.trolleys)if(q.slot===null){[q.x,q.z]=station;q.a=PI;q.n=4}else{[q.x,q.z]=slots[q.slot];q.a=-PI/2}
  this.trolleys[0].n=perTrolley;this.trolleys[0].kind=2;this.trolleys[1].n=perTrolley;this.trolleys[1].kind=0
  this.man={x:pickX,z:standZ,a:PI/2,v:0,step:0,stride:0,ext:0,rise:0,push:0,busy:0,held:null,aim:'table',place:0}
  this.steps=[];this.job=null;this.t=0;this.placed=0;this.swaps=0;this.done=perTrolley*2
  this.state='';this.wait=''
 }
 get here(){return this.trolleys.find(q=>q.slot===null)}
 // ---- Side loader: one axis at a time, wheels turn on the spot when the direction changes.
 trip(){
  const o=this.order;if(!o.left){const k=[0,1,2].map(i=>(o.kind+1+i)%3).find(k=>this.stock.filter(s=>s.kind===k).reduce((n,s)=>n+s.n,0)>=2);if(k===undefined){this.wait='Regal leer';return [{pause:4}]}o.kind=k;o.left=2}
  const s=this.stock.filter(s=>s.kind===o.kind&&s.n).sort((a,b)=>b.n-a.n)[0];if(!s){o.left=0;return [{pause:1}]}
  o.left--;this.wait='';const y=s.y+(s.n-1)*layerH,T=truckX
  return [{z:crossZ},{x:T.rack},{z:s.z},{lift:y+.045},{reach:reachMax},{lift:y+.11,then:()=>{},take:s},{reach:0},{lift:bed},{z:crossZ},{x:T.table},{until:()=>!this.bars.length&&this.saw.phase==='idle'},{z:table.z},{lift:table.y+.20},{reach:reachMax},{lift:table.y+.045,give:true},{reach:0},{lift:bed}]
 }
 drive(dt,eye){
  const k=this.truck;if(this.halt){k.v=0;return}
  if(!this.now){if(!this.plan.length)this.plan=this.trip();this.now=this.plan.shift();this.clock=0}
  const s=this.now;this.clock+=dt;let done=false
  const axis=(key,to,vmax,acc,free=true)=>{const d=to-k[key];if(Math.abs(d)<1e-4){k[key]=to;k.v=0;return true}
   const want=free?Math.min(vmax,Math.sqrt(1.5*acc*Math.abs(d))+.008):0;k.v+=Math.max(-2.2*acc*dt,Math.min(acc*dt,want-k.v));k.v=Math.max(0,k.v);const m=Math.min(Math.abs(d),k.v*dt);k[key]+=Math.sign(d)*m;if(m>=Math.abs(d)-1e-6){k[key]=to;k.v=0;return true}return false}
  if(s.z!==undefined||s.x!==undefined){
   const key=s.z!==undefined?'z':'x',want=key==='x'?1:0
   if(Math.abs(k.steer-want)>1e-6&&Math.abs(s[key]-k[key])>1e-3){k.v=0;k.steer+=Math.max(-dt/1.4,Math.min(dt/1.4,want-k.steer))}
   else{const dir=Math.sign(s[key]-k[key]),free=!this.near(key,dir,eye);this.blocked=!free;k.odo=(k.odo||0)+k.v*dt*dir;done=axis(key,s[key],k.load?1.25:1.6,.55,free)}
  }else if(s.lift!==undefined){
   const from=k.lift;done=axis('lift',s.lift,.34,.5)
   if(s.take&&k.load===null&&k.lift>=s.take.y+(s.take.n-1)*layerH+.055){k.load=s.take.kind;s.take.n--;this.taken++}
   if(s.give&&k.load!==null&&k.lift<=table.y+.055){this.kind=k.load;this.bars=Array(perLayer).fill(k.load);k.load=null}
  }else if(s.reach!==undefined)done=axis('reach',s.reach,.42,.5)
  else if(s.until)done=s.until()
  else done=this.clock>=s.pause
  if(done){this.now=null;k.v=0}
 }
 // Protective field: in the direction of travel, over the width of truck and load.
 near(key,dir,eye){const k=this.truck,len=k.load!==null?3.15:1.85,who=[this.man,...(eye?[eye]:[])]
  return who.some(p=>{const dx=p.x-k.x,dz=p.z-k.z,along=key==='z'?dz*dir:dx*dir,half=key==='z'?len:1.25,side=key==='z'?Math.abs(dx):Math.abs(dz),wide=key==='z'?1.35:len+.15;return side<wide+.10&&along>0&&along<half+1.5&&along>half-1.6})}
 // ---- Saw line: feed, clamp, cut, piece runs to the stop. The next feed waits for a free table.
 line(dt){
  const s=this.saw,T=this;s.t+=dt;const go=p=>{s.phase=p;s.t=0}
  if(this.halt)return
  this.dropped+=dt
  // After the last cut the feeder runs back empty, then the next bar moves up.
  s.at=Math.max(s.feed,s.at-dt*Math.min(2.5,.05+2*Math.sqrt(s.at)))
  if(s.at===s.feed)this.shift=Math.max(0,this.shift-dt*.22)
  if(s.phase==='idle'){if(this.bars.length&&!this.shift&&!this.piece&&this.truck.reach<.02){s.left=barLength;s.feed=0;s.n=0;go('feed')}}
  else if(s.phase==='feed'){const goal=.85+trim+s.n*(cut+kerf),d=goal-s.feed;s.feed+=Math.min(d,dt*Math.min(.75,Math.sqrt(1.2*d)+.02,.1+s.t*1.2));if(goal-s.feed<1e-6)go('clamp')}
  else if(s.phase==='clamp'){s.clamp=ease(clamp(s.t/.5));if(s.t>.5)go('cut')}
  else if(s.phase==='cut'){s.blade=s.t<2.2?ease(s.t/2.2):1-ease(clamp((s.t-2.2)/.8));if(s.t>=3){s.blade=0;go('open')}}
  else if(s.phase==='open'){s.clamp=1-ease(clamp(s.t/.4));if(s.t>=.4){s.left=barLength-trim-s.n*(cut+kerf);if(!s.n++){go('feed');return}this.cuts++;this.piece={kind:this.bars[0],z:saw.z+cut/2,id:++this.serial};if(s.n>4){this.scrap.push(this.bars.shift());this.dropped=0;this.barsDone++;this.shift=pitch;s.feed=0;s.left=barLength;go('last')}else go('out')}}
  else if(s.phase==='out'||s.phase==='last'){if(!this.piece)go(s.phase==='last'?'idle':'feed')}
  if(this.piece){const p=this.piece,to=stopZ-cut/2;p.z=Math.min(to,p.z+dt*.5)}
 }
 // ---- Person at the outfeed
 work(){
  const m=this.man,q=this.here,S=[],walk=(x,z,face)=>S.push({go:[x,z],face})
  if(q.n>=perTrolley){
   const free=slots.findIndex((_,i)=>!this.trolleys.some(t=>t.slot===i)),next=this.trolleys.find(t=>t.slot!==null&&!t.n);if(free<0||!next){this.state='Wartet auf Abholung';return [{dur:3}]}
   this.state='Tauscht den Wagen';const L=roads[free].length,from=next.slot,K=roads[from].length,out=K-4.0,p=roads[from].at(out)
   walk(18.35,station[1]+back+.15,0);walk(station[0],station[1]+back,0);S.push({grab:1,dur:.4},{trolley:q,road:free,from:0,to:L,dir:1,then:()=>{q.slot=free;this.done+=perTrolley}},{grab:0,dur:.4})
   walk(laneX,slots[free][1],0);walk(laneX,slots[from][1],-PI/2);walk(slots[from][0]-back,slots[from][1],-PI/2);S.push({grab:1,dur:.4,then:()=>{next.slot=null;q.slot=free}},{trolley:next,road:from,from:K,to:out,dir:1,back:true},{grab:0,dur:.4})
   walk(p.x-.95,p.z+back,0);walk(p.x-.95,p.z-1.05,0);walk(p.x,p.z-back,PI);S.push({grab:1,dur:.4},{trolley:next,road:from,from:out,to:0,dir:-1,then:()=>{this.swaps++}},{grab:0,dur:.4});walk(18.25,station[1]-back,PI/2);walk(pickX,standZ,PI/2);return S
  }
  this.state='Belädt den Wagen';S.push({ready:true},{aim:'table',up:1,dur:.45},{ext:1,dur:.5,then:()=>{m.held=this.piece;this.piece=null}},{ext:0,dur:.45},{go:[putX,standZ],face:-PI/2},{aim:'cart',ext:1,dur:.55,then:()=>{q.kind=m.held.kind;q.n++;this.placed++;m.held=null}},{ext:0,dur:.4},{go:[pickX,standZ],face:PI/2,up:0});return S
 }
 person(dt,eye){
  const m=this.man;if(!this.job){if(!this.steps.length)this.steps=this.work();const s=this.job=this.steps.shift();this.t=0;if(s.aim){m.aim=s.aim;m.place=this.here?.n||0};s.from0=m.ext;s.up0=m.rise;if(s.trolley){s.u=0;s.len=Math.abs(s.to-s.from)}}
  const s=this.job;this.t+=dt;let ds=0,turning=false,done=false,push=0
  const near=(fx,fz)=>{const k=this.truck,ahead=m.push>.5?2.3:.9,x=m.x+fx*ahead,z=m.z+fz*ahead;if(k.v>0&&this.now&&(this.now.x!==undefined||this.now.z!==undefined)&&Math.abs(x-k.x)<1.6&&Math.abs(z-k.z)<(k.load!==null?3.5:2.2))return true;if(!eye)return false;const dx=eye.x-m.x,dz=eye.z-m.z,f=dx*fx+dz*fz;return f>-.3&&f<(m.push>.5?2.7:1.15)&&Math.abs(dx*fz-dz*fx)<.85}
  if(s.go){
   const [tx,tz]=s.go,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz),far=d>.012,face=far&&d>.35?Math.atan2(-dx,-dz):s.face,off=wrap(face-m.a)
   const want=!far||near(dx/d,dz/d)||Math.abs(off)>1.0?0:Math.min(1.2,Math.sqrt(2.6*d));m.v+=Math.max(-3.4*dt,Math.min(2.4*dt,want-m.v));ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=dx/d*ds;m.z+=dz/d*ds}
   const r=Math.sign(off)*Math.min(3.2,Math.sqrt(9*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;turning=Math.abs(off)>.05;done=!far&&Math.abs(wrap(s.face-m.a))<=.05
   if(s.up===0)m.rise=Math.max(0,m.rise-2.4*dt)
  }else if(s.trolley){
   push=1;const c=s.trolley,f=[-Math.sin(c.a),-Math.cos(c.a)],rest=s.len-s.u,want=near(s.back?-f[0]:f[0],s.back?-f[1]:f[1])?0:Math.min(s.back?.6:1.0,Math.sqrt(1.5*rest)+.02);m.v+=Math.max(-2.2*dt,Math.min(1.0*dt,want-m.v));ds=Math.min(rest,m.v*dt);s.u+=ds
   const q=roads[s.road].at(s.from+Math.sign(s.to-s.from)*s.u);c.x=q.x;c.z=q.z;c.a=wrap(q.a+(s.dir<0?PI:0));if(s.back)ds=-ds;m.x=c.x+Math.sin(c.a)*back;m.z=c.z+Math.cos(c.a)*back;m.a=c.a;done=s.len-s.u<1e-6
  }else{
   m.v=0;const u=ease(clamp(this.t/s.dur));if(s.ext!==undefined)m.ext=s.from0+(s.ext-s.from0)*u;if(s.up!==undefined)m.rise=s.up0+(s.up-s.up0)*u;push=s.grab===1?1:0
   done=s.ready?!!this.piece&&this.piece.z>=stopZ-cut/2-.005:this.t>=s.dur
  }
  m.push+=Math.max(-2.8*dt,Math.min(2.8*dt,push-m.push));const stride=Math.max(Math.min(1,Math.abs(ds)/dt/1.05),turning?.3:0);m.stride+=Math.max(-4*dt,Math.min(4*dt,stride-m.stride));m.step+=ds*gait/Math.max(.35,m.stride)+(turning?dt*4.2:0)
  const busy=m.held||m.rise>.02||push?1:0;m.busy+=Math.max(-2.8*dt,Math.min(2.8*dt,busy-m.busy));if(done){s.then?.();this.job=null}
 }
 // Height and distance of the hands.
 load(){const m=this.man,cart=m.aim==='cart',far=cart?station[0]+(2.5-m.place%6)*.105-putX:pickX-lane,y=cart?deck+Math.floor(m.place/6)*.104+.04:table.y+.02,lift=m.held?.04*(1-ease(clamp(m.ext*4-3))):0;return [.40+(far-.40)*m.ext,1.02+(y+lift-1.02)*ease(m.ext)*1]}
 // Material arrives and trolleys leave while nobody is around. If somebody stays, work does not end for that: soon
 // when they are some way off, otherwise after ten minutes.
 due(d){const m=this,wait=!!m.wait||m.state==='Wartet auf Abholung';if(!wait)m.stuck=m.time;const s=m.time-(m.stuck??m.time);return d>75?m.time-(m.last??0)>60&&(wait||m.stock.reduce((n,q)=>n+q.n,0)<9||m.trolleys.filter(q=>q.n>=perTrolley&&q.slot!==null).length>2):s>(d>22?60:600)}
 collect(){for(const s of this.stock)s.n=maxLayers;for(const t of this.trolleys)if(t.slot!==null)t.n=0;this.scrap=[];this.last=this.time;this.stuck=undefined;this.collected=(this.collected||0)+1}
 step(dt,eye){if(!(dt>0))return;this.time+=dt;this.drive(dt,eye);this.line(dt);this.person(dt,eye)}
}
export const deck=.55,names=kinds

export function buildLongGoods(api){
 const {box,tube,glow,group,sign,line,solid,shadow,fence,range,round,cube,employee,texture,plane,paperMat,glass,steel:metal,K,D,W,S,Y}=api
 const M=new LongGoods(),blue=0x274f78,grey=0x59636b,lightGrey=0xdadedd,alu=0xc9d0d3,pipe=[alu,0x7d8a92,0xc2571f],wood=0x9a7a52
 // One bar along z: square aluminium profile or a pipe with an open end.
 const bar=(x,y,z,len,kind,p)=>{if(!kind){box(x,y,z,size,size,len,alu,p,0,cube,metal);for(const e of sides)box(x,y,z+e*(len/2+.001),size-.022,size-.022,.002,0x20262a,p)}else{tube(x,y,z,size,len,size,pipe[kind],p,0,PI/2);for(const e of sides)tube(x,y,z+e*(len/2+.001),size-.02,.002,size-.02,0x20262a,p,0,PI/2)}}
 const barX=j=>(j-(perLayer-1)/2)*pitch
 // ---- Cantilever rack: columns with foot, bracing, arms with end stops.
 range(260);const {col,bays,levels}=rack,off=[-2.6,-1.25,1.25,2.6],mid=(bays[0]+bays[1])/2,top=4.75
 for(const z0 of bays){for(const o of off){const z=z0+o;box(col,top/2,z,.20,top,.012,blue);for(const e of sides)box(col+e*.10,top/2,z,.014,top,.11,blue);box(col+.48,.10,z,1.12,.16,.10,blue);box(col+.48,.012,z,1.20,.024,.16,D);box(col+1.02,.21,z,.03,.10,.10,Y)
   for(const y of levels.slice(0)){box(col+.36,y-.055,z,.52,.11,.07,0xd8691f);box(col+.76,y-.040,z,.32,.08,.07,0xd8691f);box(col+.925,y+.02,z,.02,.13,.05,0xd8691f)}}
  for(const [a,b] of [[-2.6,-1.25],[1.25,2.6],[-1.25,1.25]])for(const y of [.5,2.4,4.55])box(col-.06,y,z0+(a+b)/2,.05,.06,b-a,blue)
  for(const s of sides)for(let i=0;i<2;i++){const g=group(col-.09,1.45+i*2.05,z0);g.rotation.x=s*Math.atan2(1.9,2.5);box(0,0,0,.012,.03,3.12,0xb4bbbd,g,0,cube,metal)}
  levels.forEach((y,l)=>{sign('LG 0'+(bays.indexOf(z0)+1)+' · '+(l+1),col+.115,y+.42,z0-2.6,.30,.10,undefined,PI/2,'#ffffff','#14181b')})
  sign('max. 1500 kg je Ebene',col+.115,4.38,z0+1.25,.9,.10,undefined,PI/2,'#ffd400','#14181b')}
 box(col-.02,top+.30,mid,.05,.62,6.4,Y,undefined,0,cube);for(const e of sides)box(col-.02,top+.05,mid+e*2.05,.06,.3,.06,blue);sign('LANGGUTLAGER',col+.012,top+.30,mid,4.4,.44,undefined,PI/2,'#ffd400','#14181b');sign('LANGGUTLAGER',col-.052,top+.30,mid,4.4,.44,undefined,-PI/2,'#ffd400','#14181b')
 for(const s of sides){const z=mid+s*6.75;box(col+.40,.22,z,1.35,.10,.10,Y);for(const e of sides){box(col+.40+e*.58,.12,z,.10,.24,.10,Y);box(col+.40+e*.58,.006,z,.2,.012,.2,D)}solid(col+.40,z,1.4,.14)}
 solid(col+.42,mid,1.35,12.3);shadow(col+.42,mid,2.0,13)
 range(120);const stock=M.stock.map(s=>Array.from({length:maxLayers},(_,k)=>{const g=group(rack.x,s.y+k*layerH,s.z);for(let j=0;j<perLayer;j++)bar(barX(j),.055+size/2,.015*Math.sin(j*5+k*3+s.l),barLength,s.kind,g);return g})),dunnage=M.stock.map(s=>Array.from({length:maxLayers},(_,k)=>{const g=group(rack.x,s.y+k*layerH,s.z);for(const o of off)box(0,.027,o,.70,.050,.06,wood,g,0,cube,paperMat);return g}))
 // ---- Lanes and signs on the floor.
 for(const x of [12.02,14.75])line(x,34.4,.07,13.6,Y);line(19.55,34.7,.07,9.9,Y);line(17.3,27.6,4.5,.07,Y);line(13.4,41.2,2.7,.07,Y)
 sign('NUR SEITENSTAPLER',13.35,.006,40.4,2.0,.28,undefined,0,'#8b9094','#ffd400',-PI/2)
 for(const [x,z] of slots){for(const e of sides)line(x,z+e*.50,1.8,.05,0x2f8a50);line(x+.92,z,.05,1.0,0x2f8a50)}
 for(const e of sides)line(station[0]+e*.48,station[1],.05,1.9,0x2f8a50)
 box(23.6,1.3,34.5,.06,2.6,.06,S);box(23.6,.01,34.5,.24,.02,.24,D);sign('ZUSCHNITTE  ·  ABHOLUNG',23.565,2.35,34.5,1.9,.26,undefined,-PI/2,'#2f8a50','#ffffff');solid(23.6,34.5,.2,.2)
 // ---- Saw line: infeed table with a gap for the forks, feeder, saw, outfeed with stop.
 range(220);const t0=table.z-3.05,t1=table.z+3.05
 for(const e of sides){box(table.x+e*.36,.72,table.z,.07,.14,6.1,grey);for(const z of [t0+.1,table.z-1.3,table.z+1.3,t1-.1]){box(table.x+e*.36,.33,z,.07,.66,.07,grey);box(table.x+e*.36,.01,z,.16,.02,.16,D)}}
 for(const o of [-2.8,-2.05,-1.25,-.45,.45,1.25,2.05,2.8]){box(table.x,.835,table.z+o,.80,.09,.07,S);box(table.x-.08,.898,table.z+o,.60,.034,.05,0x2f3a40);tube(lane,.885,table.z+o,.055,.13,.055,alu,undefined,PI/2)}
 for(const [z,l] of [[-1.96,1.88],[0,1.56],[1.96,1.88]])box(lane+.13,.855,table.z+z,.03,.08,l,Y);box(table.x-.43,.90,table.z,.04,.10,6.1,grey)
 const feeder=group(lane,0,0);box(0,1.17,-.44,.16,.18,.18,Y,feeder,0,round);box(0,1.02,-.44,.07,.18,.10,S,feeder);box(0,.965,-.21,.045,.05,.42,S,feeder,0,cube,metal);for(const e of sides)box(e*.056,.965,.01,.010,.06,.06,S,feeder);box(lane,1.305,38.0,.07,.09,6.95,lightGrey);for(const z of [34.50,41.30]){box(lane+.24,.68,z,.06,1.36,.06,lightGrey);box(lane+.24,.01,z,.16,.02,.16,D);box(lane+.13,1.32,z,.26,.07,.06,lightGrey)}
 for(const z of [34.80,41.17]){box(17.02,.76,z,.09,1.50,.09,Y,undefined,0,round);box(17.02,.01,z,.18,.02,.18,D);box(17.02,.90,z+(z<38?.047:-.047),.03,1.0,.004,0x7d1414)}
 {const g=group(15.80,0,38.0);g.rotation.y=PI/2;fence(0,0,6.8,1.5,g);solid(15.80,38.0,.1,6.8)}
 const {x:sx,z:sz}=saw;box(sx+.02,.40,sz,1.16,.76,.86,0x2f6f8f,undefined,0,round);box(sx+.02,.03,sz,1.20,.06,.90,D);for(const e of sides)for(const f of sides)box(sx+.02+e*.55,1.25,sz+f*.40,.06,.94,.06,0x2f6f8f);box(sx+.02,1.76,sz,1.18,.14,.88,0x2f6f8f,undefined,0,round);box(sx+.02,.83,sz,1.10,.10,.80,S,undefined,0,cube,metal);box(sx+.02,.89,sz,.012,.004,.01,K)
 box(sx+.59,1.29,sz,.008,.80,.74,W,undefined,0,cube,glass);box(sx-.55,1.29,sz,.008,.80,.74,W,undefined,0,cube,glass);box(sx-.22,1.42,sz,.50,.52,.30,lightGrey,undefined,0,round);box(lane,1.44,sz,.16,.06,.40,S);for(const f of sides)box(lane,1.58,sz+f*.17,.05,.26,.04,S)
 for(const f of sides){const z=sz+f*.42;box(sx-.19,1.29,z,.73,.80,.012,0x2f6f8f);box(sx+.468,1.29,z,.265,.80,.012,0x2f6f8f);box(lane,1.37,z,.17,.64,.012,0x2f6f8f)}
 for(const e of sides)box(lane+e*.095,.97,42.54,.015,.19,.44,Y);box(lane,1.07,42.54,.205,.015,.44,Y);box(lane,.865,42.54,.205,.02,.44,Y);sign('⚠',lane,1.079,42.54,.12,.12,undefined,0,'#ffd400','#14181b',-PI/2)
 box(15.35,.22,42.45,.50,.40,.50,0x2f5f8c,undefined,0,cube);box(15.35,.425,42.45,.46,.01,.46,0x15191f);for(let i=0;i<5;i++)box(15.20+i*.075,.46,42.45+.05*Math.sin(i*4),size*.7,size*.7,.164,i%2?alu:0xc2571f,undefined,.3*Math.sin(i*3),cube,undefined,0,.9*Math.sin(i*5));sign('RESTSTÜCKE',15.35,.25,42.195,.40,.09,undefined,PI,'#2f5f8c','#ffffff');solid(15.35,42.45,.5,.5)
 const blade=group(lane,0,sz);tube(0,0,0,.42,.006,.42,0xd5dadd,blade,0,PI/2);tube(0,0,0,.13,.02,.13,D,blade,0,PI/2);const clamps=group(lane,0,sz);for(const f of sides){tube(0,.17,f*.11,.035,.28,.035,alu,clamps);box(0,.02,f*.11,.10,.035,.06,K,clamps)}
 sign('AUTOMATIKSÄGE',sx+.613,1.76,sz,.72,.09,undefined,PI/2,'#2f6f8f','#ffffff');sign('⚠  Nicht in die Säge greifen',sx+.603,.66,sz,.62,.10,undefined,PI/2,'#ffd400','#14181b')
 tube(sx+.44,1.90,sz-.3,.08,.14,.08,K);const lamp=group(sx+.44,2.02,sz-.3),amber=group(sx+.44,2.11,sz-.3);glow(0,0,0,.075,.08,.075,0x35c97a,lamp);glow(0,0,0,.075,.08,.075,0xffa020,amber);tube(sx+.44,2.065,sz-.3,.078,.18,.078,0x3a4a40)
 // Dust collector with hose and bag.
 {const x=15.45,z=43.75;box(x,.42,z,.62,.08,.95,D);for(const e of sides)for(const f of sides)tube(x+e*.25,.19,z+f*.4,.38,.05,.05,S);tube(x,.24,z-.22,.44,.34,.44,0x3b7a94);tube(x,1.24,z+.2,.50,.90,.50,0xc8c3b2,undefined,0,0);tube(x,.66,z+.2,.52,.26,.52,0x3b7a94);tube(x,1.72,z+.2,.44,.08,.44,0xb7b2a0);tube(x+.10,1.0,z-.25,.13,.9,.13,K);tube(x+.33,1.45,z-.28,.13,.58,.13,K,undefined,PI/2);tube(15.95,1.45,z-.81,.13,1.24,.13,K,undefined,0,PI/2);solid(x,z,.75,1.05);shadow(x,z,1.2,1.5)}
 const oz=43.56;for(const e of sides){box(table.x+.12+e*.40,.80,oz,.05,.14,1.56,grey);for(const f of sides){box(table.x+.12+e*.40,.37,oz+f*.70,.06,.74,.06,grey);box(table.x+.12+e*.40,.01,oz+f*.70,.15,.02,.15,D)}}for(let i=0;i<10;i++)tube(table.x+.12,.888,42.87+i*.150,.055,.76,.055,alu,undefined,PI/2);box(lane,.98,stopZ+.03,.24,.16,.04,Y)
 solid(table.x+.06,39.42,1.04,9.95);shadow(table.x,39.5,1.7,10.4)
 box(17.50,.012,standZ,.72,.022,1.5,0x2b3033)
 const pic=texture(384,240,()=>{}),px=17.22,pz=41.62;range(140);box(px,.70,pz,.06,1.40,.06,S);box(px,.01,pz,.20,.02,.20,D);box(px+.01,1.36,pz,.10,.46,.36,lightGrey,undefined,0,round);plane(pic,px+.0625,1.46,pz,.28,.175,undefined,PI/2);tube(px+.07,1.25,pz-.08,.045,.02,.045,0x2fae62,undefined,PI/2);tube(px+.075,1.25,pz+.08,.055,.03,.055,0xc01818,undefined,PI/2);box(px+.0625,1.25,pz+.08,.004,.09,.09,Y);solid(px,pz,.2,.36)
 // Bars on the table: full layer plus the one in the saw, whose length shrinks with every cut.
 range(120);const rows=Array.from({length:perLayer},()=>{const g=group(0,0,0);return {g,k:[0,1,2].map(k=>{const q=group(0,0,0,g);bar(0,0,.5,1,k,q);return q})}}),pieceOf=()=>{const g=group(0,0,0);return {g,k:[0,1,2].map(k=>{const q=group(0,0,0,g);bar(0,0,0,cut,k,q);return q})}},piece=pieceOf(),held=pieceOf(),show=(p,k)=>p.k.forEach((q,i)=>q.visible=i===k)
 // The short end of every bar leaves through a flap at the side and slides into a skip.
 const skip=[15.30,41.92],rest=barLength-trim-4*(cut+kerf),most=36
 range(140);box(skip[0],.05,skip[1],.62,.06,.62,D);for(const e of sides){box(skip[0]+e*.30,.34,skip[1],.03,.56,.62,0x2f6b4a);box(skip[0],.34,skip[1]+e*.30,.62,.56,.03,0x2f6b4a);for(const f of sides)tube(skip[0]+e*.24,.05,skip[1]+f*.24,.10,.05,.10,K,undefined,PI/2)}
 sign('RESTSTÜCKE',skip[0]-.318,.42,skip[1],.42,.09,undefined,-PI/2,'#ffd400','#14181b');sign('RESTSTÜCKE',skip[0],.42,skip[1]+.318,.42,.09,undefined,0,'#ffd400','#14181b')
 box(15.72,.78,skip[1],.42,.02,.26,S,undefined,.62);for(const e of sides)box(15.72,.82,skip[1]+e*.13,.42,.08,.012,S,undefined,.62);solid(skip[0],skip[1],.66,.66)
 range(60);const ends=Array.from({length:most},(_,i)=>{const l=Math.floor(i/10),g=group(skip[0]+((i%5)-2)*.108+.012*Math.sin(i*5),.14+l*.098,skip[1]+(i%10<5?-1:1)*.125+.02*Math.sin(i*3));g.rotation.y=.22*Math.sin(i*7);const k=[0,1,2].map(k=>{const q=group(0,0,0,g);bar(0,0,0,rest,k,q);return q});return {g,k,at:g.position.clone(),ry:g.rotation.y}})
 // ---- Trolleys with stakes.
 const trolleys=M.trolleys.map(()=>{const g=group(0,0,0);range(130);box(0,deck-.03,0,.72,.06,1.60,grey,g);for(const e of sides){for(const f of sides){tube(e*.29,.075,f*.62,.15,.045,.15,K,g,PI/2);box(e*.29,.22,f*.62,.06,.16,.09,S,g);if(e<0)box(e*.345,.88,f*.48,.03,.70,.04,Y,g);box(e*.27,.79,f*.80,.03,.86,.03,Y,g)}tube(0,1.22,e*.80,.032,.58,.032,Y,g,PI/2);box(0,.85,e*.80,.52,.03,.02,Y,g)}for(const e of sides)for(const f of sides)box(e*.29,.38,f*.62,.05,.30,.05,grey,g);const pins=group(0,0,0,g);for(const f of sides)box(.345,.88,f*.48,.03,.70,.04,Y,pins);shadow(0,0,1.1,2,g)
  range(55);const packs=[0,1,2].map(k=>Array.from({length:perTrolley},(_,i)=>{const p=group((i%6-2.5)*.105,deck+size/2+Math.floor(i/6)*.104,.012*Math.sin(i*4),g);bar(0,0,0,cut,k,p);return p}));return {g,packs,pins}})
 // ---- Four-way side loader. Forks look west, the driver stands at the south end.
 range(260);const car=group(0,0,0),body=0xd8dcdc
 box(.74,.36,0,.92,.44,3.44,D,car,0,round);box(.76,.60,-.98,.86,.62,1.36,body,car,0,round);for(let i=0;i<6;i++)box(1.192,.52+i*.05,-.98,.006,.022,.8,K,car);sign('SEITENSTAPLER  03',1.193,.80,-.98,.95,.10,car,PI/2,'#ffd400','#14181b')
 for(const s of sides){box(-.35,.33,s*1.39,1.66,.38,.66,D,car,0,round);box(-.35,.555,s*1.39,1.60,.06,.62,Y,car);box(-.35,.595,s*1.39,1.44,.016,.50,K,car);for(let i=0;i<4;i++)box(-1.183,.36,s*1.39-.24+i*.16,.004,.14,.09,i%2?K:Y,car);box(-1.13,.18,s*1.66,.13,.11,.13,Y,car,0,round);box(1.13,.18,s*1.66,.13,.11,.13,Y,car,0,round)}
 for(const s of sides)box(-.38,.12,s*.40,1.54,.06,.09,S,car,0,cube,metal);const wheels=[];for(const s of sides)for(const e of [-.72,.80]){const g=group(e,.16,s*1.30,car),r=group(0,0,0,g);tube(0,0,0,.32,.17,.32,K,r,PI/2);tube(0,0,0,.17,.176,.17,alu,r,PI/2);for(let i=0;i<3;i++)box(.089,0,0,.004,.14,.03,D,r,0,cube,undefined,i*PI/3);wheels.push([g,r])}
 // Operator's stand: guard with posts, console, padded back.
 const cz=1.02;box(.74,.60,cz,.90,.04,1.30,K,car);for(const [x,z] of [[.34,.52],[1.14,.52],[.34,1.62],[1.14,1.62]])box(x,1.55,z,.06,1.90,.06,D,car);box(.74,2.52,cz+.01,.94,.06,1.30,D,car,0,round);for(let i=0;i<5;i++)box(.42+i*.16,2.48,cz,.04,.05,1.18,K,car);box(1.12,1.10,cz,.05,.90,1.10,body,car);box(1.06,1.42,cz,.08,.42,.44,K,car,0,round);box(.36,.95,cz,.10,.70,1.10,body,car,0,round);box(.42,1.36,cz,.24,.10,.62,K,car,0,round);tube(.45,1.45,cz-.16,.045,.10,.045,K,car);tube(.45,1.44,cz+.16,.16,.025,.16,K,car);box(.33,1.62,cz+.34,.03,.18,.26,K,car,0,round);glow(.347,1.62,cz+.34,.004,.15,.22,0x2b7ea8,car)
 tube(1.0,2.60,.6,.09,.10,.09,K,car);const flash=group(1.0,2.69,.6,car);glow(0,0,0,.085,.08,.085,0xffa020,flash);for(const s of sides)glow(.255,2.44,cz+s*.60,.10,.05,.03,0xfff3d8,car);shadow(0,0,3.0,4.2,car)
 const mast=group(0,0,0,car);for(const s of sides){box(.26,1.34,s*.40,.17,2.36,.10,D,mast);box(.26,.20,s*.40,.30,.12,.14,S,mast)}box(.27,2.50,0,.14,.08,.86,D,mast);box(.27,.24,0,.16,.12,.80,D,mast);tube(.30,1.3,0,.08,2.2,.08,0x3b454c,mast)
 const middle=group(0,0,0,mast);for(const s of sides)box(.255,1.32,s*.312,.14,2.32,.07,0x4a545b,middle);box(.255,2.46,0,.12,.06,.68,0x4a545b,middle);const inner=group(0,0,0,mast);for(const s of sides)box(.25,1.32,s*.24,.12,2.32,.06,S,inner,0,cube,metal);box(.25,2.46,0,.11,.06,.52,S,inner);tube(.30,2.30,0,.055,2.2,.055,alu,inner);for(const s of sides)tube(.21,1.4,s*.12,.02,2.1,.02,K,inner)
 const forks=group(0,0,0,mast);box(.16,.24,0,.06,.52,.66,D,forks);for(const y of [.06,.42])box(.125,y,0,.04,.09,1.96,S,forks);for(const s of sides)box(.13,.24,s*.62,.03,.28,.05,D,forks);for(const s of sides){box(.085,.22,s*.90,.045,.46,.12,S,forks,0,cube,metal);box(-.42,-.018,s*.90,1.02,.036,.12,S,forks,0,cube,metal)}
 const cargo=group(home,0,0,forks),cargoK=[0,1,2].map(k=>{const g=group(0,0,0,cargo);range(120);for(let j=0;j<perLayer;j++)bar(barX(j),size/2,.015*Math.sin(j*5),barLength,k,g);return g})
 const seat=group(.76,.62,cz,car);seat.rotation.y=PI/2;const driver=mobilePose(employee(seat,4,undefined,true),false)
 const man=group(0,0,0),pose=mobilePose(employee(man,1,undefined,true),false);shadow(0,0,.9,.8,man)
 let shown=''
 const view=(t,eye)=>{
  const d=Math.hypot(eye.x-16.5,eye.z-36),k=M.truck,m=M.man,s=M.saw;if(M.due(d))M.collect()
  M.stock.forEach((q,i)=>stock[i].forEach((g,j)=>g.visible=j<q.n));M.stock.forEach((q,i)=>dunnage[i].forEach((g,j)=>g.visible=j<=q.n))
  car.position.set(k.x,0,k.z);wheels.forEach(([g,r])=>{g.rotation.y=k.steer*PI/2;r.rotation.x=(k.odo||0)/.16});mast.position.x=-k.reach;{const h=Math.max(0,k.lift-1.45);inner.position.y=h;middle.position.y=h/2};forks.position.y=k.lift;cargoK.forEach((g,i)=>g.visible=k.load===i);flash.visible=k.v>.02&&!!M.now&&(M.now.x!==undefined||M.now.z!==undefined)&&t%.8<.4
  if(d<45){driver.life=t+9;driver.pose=0;driver.loose=0;const go=M.now&&M.now.z!==undefined?Math.sign(M.now.z-k.z)*(k.v>.05?1:0):0;driver(0,-.30,.84,.17,0,0,go*-.9+(M.now?.lift!==undefined||M.now?.reach!==undefined?.12:0))}
  const seen=d<60,by=table.y+.055+size/2;rows.forEach(({g,k},i)=>{const n=M.bars.length;g.visible=seen&&i<n;if(!g.visible)return;k.forEach((q,j)=>q.visible=j===M.bars[i]);const first=i===0,len=first?s.left:barLength;g.position.set(lane-i*pitch-(n<perLayer||s.feed||M.shift?M.shift:0),by-(first?.0:0),t0+.05+(first?s.feed:0));g.scale.z=len})
  ends.forEach(({g,k,at,ry},i)=>{
   const n=Math.min(most,M.scrap.length),kind=M.scrap[M.scrap.length-n+i],on=seen&&i<n;k.forEach((q,j)=>q.visible=on&&j===kind)
   const u=i===n-1?Math.min(1,M.dropped/.9):1,f=clamp(u/.55),h=clamp((u-.55)/.45);if(!on)return
   g.position.set(u<1?(h?15.56+(at.x-15.56)*h:15.94-.38*f):at.x,u<1?(h?.72+(at.y-.72)*h*h:.95-.23*f):at.y,u<1?skip[1]+(at.z-skip[1])*h:at.z);g.rotation.y=u<1?PI/2*(1-h)*0+ry*h:ry
  })
  feeder.position.z=t0+.05+Math.max(s.feed,s.at)
  piece.g.visible=seen&&!!M.piece;if(M.piece){show(piece,M.piece.kind);piece.g.position.set(lane,by,M.piece.z)}
  blade.position.y=.62+.225*s.blade;blade.rotation.z=s.phase==='cut'?t*41:0;clamps.position.y=1.10-.085*s.clamp;lamp.visible=!M.halt&&s.phase!=='idle';amber.visible=!!M.halt||s.phase==='idle'
  M.trolleys.forEach((q,i)=>{const {g,packs,pins}=trolleys[i];pins.visible=q.slot!==null||Math.abs(q.x-station[0])+Math.abs(q.z-station[1])>.02;g.position.set(q.x,0,q.z);g.rotation.y=q.a;packs.forEach((p,j)=>p.forEach((o,n)=>o.visible=seen&&j===q.kind&&n<q.n))})
  held.g.visible=seen&&!!m.held;man.visible=d<85;if(d<48){man.position.set(m.x,0,m.z);man.rotation.y=m.a;const [far,y]=M.load();if(m.held){show(held,m.held.kind);held.g.position.set(m.x-Math.sin(m.a)*far,y+size/2,m.z-Math.cos(m.a)*far);held.g.rotation.y=m.a+PI/2}
   pose.life=t+6;pose.loose=1-m.busy;pose.glance=1-.8*m.busy;if(m.push>.3){pose.bend=0;pose(0,-.20,1.22,.22,m.step,m.stride,0)}else{pose.bend=clamp((.96-y)*1.5)*m.busy;pose(0,-far,y+size/2,.34,m.step,m.stride,0)}}
  const id=d<14?[M.placed,M.bars.length,s.phase==='cut',M.halt,M.state].join():shown;if(id!==shown){shown=id;const u=pic.image.getContext('2d'),text=(v,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(v,x,y)};u.fillStyle='#10202b';u.fillRect(0,0,384,240);u.fillStyle='#ffd400';u.fillRect(0,0,384,40);text('SÄGELINIE',14,29,'bold 24px Arial','#14181b');text(M.halt?'Angehalten':s.phase==='cut'?'Sägt':M.bars.length?'Vorschub':'Wartet auf Material',14,76,'bold 24px Arial',M.halt?'#ff8a70':'#8fe0b0');text(names[M.kind],14,112,'22px Arial','#fff');text('Länge  1450 mm',14,146,'22px Arial','#b9c8d2');const n=M.here?M.here.n:0;text('Wagen  '+n+' / '+perTrolley,14,182,'22px Arial','#b9c8d2');u.fillStyle='#24394b';u.fillRect(14,198,356,24);u.fillStyle='#46d28a';u.fillRect(14,198,356*n/perTrolley,24);pic.needsUpdate=true}
 }
 view(0,{x:16,z:36})
 const hit=(q,x,z,w,l)=>{const c=Math.cos(q.a),s=Math.sin(q.a),dx=x-q.x,dz=z-q.z;return Math.abs(dx*c-dz*s)<w&&Math.abs(dx*s+dz*c)<l}
 return {goods:M,step:(dt,eye)=>M.step(dt,eye),view,at:[16.4,36],sawAt:[sx,sz],panel:[px+.05,pz],blocked:(x,z)=>Math.hypot(x-M.man.x,z-M.man.z)<.45||Math.abs(x-M.truck.x)<1.5&&Math.abs(z-M.truck.z)<2.0||M.truck.load!==null&&Math.abs(x-M.truck.x+.5)<.6&&Math.abs(z-M.truck.z)<3.3||M.trolleys.some(q=>hit(q,x,z,.60,1.05))}
}
