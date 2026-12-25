// Heavy goods bay with a free-standing overhead crane. For the stocktaking every piece is slung,
// carried low along the middle lane to the floor scale, weighed and set down on a free place.
import {mobilePose,gait} from './crew.js'

const PI=Math.PI,sides=[-1,1],ease=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),wrap=a=>a-2*PI*Math.round(a/(2*PI))
export const X=-27.6,span=4.0,Z0=35.9,Z1=47.1,scale={x:X,z:37.3,y:.10},rest=.12
export const places=[-2.5,2.5].flatMap(d=>[39.7,42.2,44.7].map(z=>({x:X+d,z})))
export const goods=[
 {name:'Maschinenkiste',kg:862,hx:.62,hz:.72,top:.98,at:.98},
 {name:'Kabeltrommel',kg:643,hx:.70,hz:.58,top:1.46,at:1.45,ax:.60,az:.30},
 {name:'Elektromotor',kg:1238,hx:.58,hz:.70,top:.98,at:.20},
 {name:'Pumpengehäuse',kg:1517,hx:.60,hz:.60,top:1.02,at:.16},
 {name:'Getriebe',kg:976,hx:.64,hz:.66,top:.92,at:.18}]
export const gap=1.10,high=3.45,low=.42,behind=2.6
export const lug=q=>[q.ax??q.hx-.05,q.az??q.hz-.05]
const corner=k=>[k&1?1:-1,k&2?1:-1]

export class HeavyLift{
 constructor(){
  this.time=0;this.items=goods.map((g,i)=>({...g,i,place:i,x:places[i].x,z:places[i].z,y:rest,weighed:null,round:0}))
  this.crane={x:X,z:42.2,h:high,vx:0,vz:0,vh:0};this.sway={x:0,z:0,vx:0,vz:0}
  this.hooked=[0,0,0,0];this.load=null;this.item=null
  this.man={x:X,z:44.8,a:0,v:0,step:0,stride:0,reach:0,y:1,far:0,busy:0,radio:0};this.steps=[];this.now=null;this.t=0
  this.state='Bereit';this.shown=0;this.weighings=0;this.halt=false;this.horn=0
 }
 // One round: sling, carry to the scale, weigh, carry back to another place, unsling.
 plan(){
  const S=[],m=this.item=[...this.items].sort((a,b)=>a.round-b.round||a.i-b.i)[0],from=places[m.place],to=places.findIndex((p,i)=>!this.items.some(q=>q.place===i)),dest=places[to],sit=(b,e=0)=>b+m.top+gap+e
  const lane=(z,face)=>({man:[[X,z]],face}),state=s=>()=>{this.state=s}
  const round=(on,p)=>{for(const sz of on?[1,-1]:[-1,1]){const z=p.z+sz*(m.hz+.42),inner=p.x<X?1:-1,face=sz>0?0:PI
    S.push({man:[[X,z],[p.x+inner*(m.hx+.30),z]],face})
    for(const sx of [inner,-inner]){const k=(sx>0?1:0)+(sz>0?2:0);S.push({man:[[p.x+sx*(lug(m)[0]-.09),z]],face},{reach:1,y:m.at+(p===from?rest:rest)+.02,dur:.7},{hook:k,to:on?1:0,dur:1.5},{reach:0,dur:.6})}
    S.push({man:[[p.x+inner*(m.hx+.30),z],[X,z]],face})}}
  S.push({then:state('Fährt zu '+m.name),dur:.2},{crane:[from.x,from.z,high],...lane(from.z+behind,0),radio:1})
  S.push({then:state('Schlägt an: '+m.name),crane:[from.x,from.z,sit(rest,-.06)],radio:1});round(1,from)
  S.push({...lane(from.z+behind,0)},{then:()=>{this.horn=1.2;this.state='Hebt '+m.name},dur:1.2,radio:1},{then:()=>{this.load=m;m.place=null},dur:.1,radio:1},{crane:[from.x,from.z,sit(rest,.08)],radio:1},{then:state('Prüft den Anschlag'),dur:2.2,radio:1},{crane:[from.x,from.z,sit(low)],radio:1})
  S.push({then:state('Fährt zur Waage'),crane:[X,from.z,sit(low)],radio:1},{crane:[X,scale.z,sit(low)],follow:1,radio:1},{crane:[X,scale.z,sit(scale.y,-.10)],radio:1})
  S.push({then:()=>{this.state='Wiegt '+m.name;this.weigh=m},dur:4.5,radio:1},{then:()=>{m.weighed=m.kg;this.weighings++},man:[[X+1.40,38.35],[X+1.40,35.9],[X,scale.z-behind]],face:PI})
  S.push({then:()=>{this.horn=1.2;this.state='Hebt '+m.name},dur:1.2,radio:1},{then:()=>{this.weigh=null},crane:[X,scale.z,sit(low)],radio:1},{then:state('Setzt um: '+m.name),crane:[X,dest.z,sit(low)],follow:-1,radio:1},{crane:[dest.x,dest.z,sit(low)],radio:1},{crane:[dest.x,dest.z,sit(rest,-.06)],radio:1})
  S.push({then:()=>{this.load=null;m.place=to;m.round++;m.x=dest.x;m.z=dest.z;m.y=rest;this.state='Hängt ab: '+m.name},dur:.3});round(0,dest)
  S.push(lane(dest.z-behind,PI),{crane:[dest.x,dest.z,high],radio:1},{then:()=>{this.item=null},dur:.1})
  return S
 }
 drive(axis,target,vmax,acc,dt){const c=this.crane,k='v'+axis,d=target-c[axis],v=this.halt?0:Math.sign(d)*Math.min(vmax,Math.sqrt(1.5*acc*Math.abs(d))+.004);c[k]+=Math.max(-acc*dt,Math.min(acc*dt,v-c[k]));if(Math.abs(d)<.004&&Math.abs(c[k])<.03){c[axis]=target;c[k]=0;return true}c[axis]+=c[k]*dt;return false}
 walk(tx,tz,face,dt,eye){
  const m=this.man,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz),far=d>.006,look=far&&d>.4?Math.atan2(-dx,-dz):face,off=wrap(look-m.a);let ds=0
  const near=eye&&far&&(e=>{const f=(e[0]*dx+e[1]*dz)/d;return f>-.2&&f<1.1&&Math.abs(e[0]*dz-e[1]*dx)/d<.7})([eye.x-m.x,eye.z-m.z])
  const v=!far||near||Math.abs(off)>1.1?0:Math.min(1.1,Math.sqrt(2.4*d));m.v+=Math.max(-3.4*dt,Math.min(2.2*dt,v-m.v));ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=dx/d*ds;m.z+=dz/d*ds}
  const r=Math.sign(off)*Math.min(3,Math.sqrt(8*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;this.turning=Math.abs(off)>.05;this.moved=ds;return !far&&Math.abs(off)<.03
 }
 step(dt,eye){
  if(!(dt>0))return;this.time+=dt;const c=this.crane,m=this.man,q=this.load;this.moved=0;this.turning=false;this.horn=Math.max(0,this.horn-dt)
  // Nobody may stand near a hanging load.
  this.halt=!!(eye&&q&&q.y>rest+.02&&Math.hypot(eye.x-c.x,eye.z-c.z)<2.1)
  if(!this.now){if(!this.steps.length)this.steps=this.plan();this.now=this.steps.shift();this.t=0;this.now.r0=m.reach;this.now.k0=this.now.hook!==undefined?this.hooked[this.now.hook]:0;this.now.then?.()}
  const s=this.now;this.t+=dt;let done=true;const before=[c.vx,c.vz]
  if(s.crane){const a=this.drive('x',s.crane[0],.32,.22,dt),b=this.drive('z',s.crane[1],.46,.25,dt),h=this.drive('h',s.crane[2],q?.13:.18,.2,dt);done=a&&b&&h}
  if(s.follow){const z=c.z+s.follow*behind;this.walk(X,s.follow>0?Math.max(z,scale.z+behind):z,s.follow>0?0:PI,dt,eye);done=done&&Math.abs(m.z-(c.z+s.follow*behind))<.05}
  else if(s.man){const p=s.man[0],last=s.man.length===1;if(this.walk(p[0],p[1],last?s.face:m.a,dt,eye)||!last&&Math.hypot(p[0]-m.x,p[1]-m.z)<.05)s.man.shift();if(s.man.length)done=false;else delete s.man}
  else m.v=0
  if(s.dur){if(this.t<s.dur)done=false;const u=ease(clamp(this.t/s.dur));if(s.reach!==undefined){m.reach=s.r0+(s.reach-s.r0)*u;if(s.reach)m.y=s.y;m.far=this.item?.az?.24:0}if(s.hook!==undefined)this.hooked[s.hook]=s.k0+(s.to-s.k0)*u}
  // The load is a damped pendulum below the trolley.
  const w=this.sway,L=Math.max(1.2,4.4-c.h+1.2),ax=(c.vx-before[0])/dt,az=(c.vz-before[1])/dt;for(const [k,a] of [['x',ax],['z',az]]){w['v'+k]+=(-9.81/L*w[k]-.9*w['v'+k]-a*.55)*dt;w[k]+=w['v'+k]*dt}
  if(q){const y=c.h-q.top-gap,floor=Math.hypot(c.x-scale.x,c.z-scale.z)<.4?scale.y:rest,free=clamp((y-floor)/.1);q.y=Math.max(floor,y);q.x=c.x+w.x*free;q.z=c.z+w.z*free}
  this.shown+=((this.weigh?this.weigh.kg:0)-this.shown)*Math.min(1,dt*1.6)
  const radio=s.radio?1:0,go=(a,b,r)=>a+Math.max(-r*dt,Math.min(r*dt,b-a));m.radio=go(m.radio,radio,2.6);m.busy=go(m.busy,m.reach>.02||s.reach||s.hook!==undefined||radio?1:0,2.8)
  m.stride=go(m.stride,Math.max(Math.min(1,this.moved/dt/1.05),this.turning?.3:0),4);m.step+=this.moved*gait/Math.max(.35,m.stride)+(this.turning?dt*4.2:0)
  if(done)this.now=null
 }
}

export function buildHeavyLift(api){
 const {T,box,tube,glow,group,sign,line,solid,shadow,range,round,cube,employee,texture,plane,paperMat,timber,steel:metal,K,D,W,S,Y}=api
 const M=new HeavyLift(),R=4.62,yellow=0xf2b90c,blue=0x2c5d8a,grey=0x8d979c,mid=(Z0+Z1)/2,len=Z1-Z0
 // ---- Runway on its own posts, bridge below the conveyor that crosses the hall here.
 range(300)
 for(const e of sides){const x=X+e*span
  for(const z of [Z0+.25,mid,Z1-.25]){box(x,R/2-.17,z,.20,R-.34,.20,yellow);box(x,.012,z,.46,.024,.46,D);for(const a of sides)for(const b of sides)tube(x+a*.17,.04,z+b*.17,.035,.05,.035,S);box(x,.55,z,.215,.16,.215,K);box(x,.95,z,.215,.16,.215,K);solid(x,z,.46,.46);shadow(x,z,.9,.9);box(x-e*.0,R-.36,z,.30,.03,.40,yellow)}
  box(x,R-.18,mid,.20,.022,len,blue);box(x,R-.32,mid,.20,.022,len,blue);box(x,R-.25,mid,.014,.14,len,blue);box(x,R-.145,mid,.055,.05,len,S,undefined,0,cube,metal)
  for(const z of [Z0+.06,Z1-.06]){box(x,R-.07,z,.12,.16,.10,yellow);box(x,R-.07,z+(z<mid?.08:-.08),.09,.09,.07,K)}
  for(let i=0;i<5;i++)box(x+e*.09,R-.25,Z0+1.1+i*2.2,.006,.12,.02,blue)}
 sign('SCHWERTEILE  ·  INVENTURWÄGUNG',X-span-.125,R-.62,mid+.0,4.6,.36,undefined,-PI/2,'#f2b90c','#14181b');for(const a of sides){box(X-span-.06,R-.33,mid+a*1.9,.15,.03,.05,D);box(X-span-.115,R-.40,mid+a*1.9,.02,.16,.05,D)}
 sign('Tragfähigkeit Kranbahn 3,2 t',X-span-.012,R-.25,Z1-1.6,1.5,.10,undefined,-PI/2,'#2c5d8a','#ffffff')
 // Marked area, floor places with timbers.
 for(const e of sides)line(X+e*(span-.45),mid,.08,len+.5,Y);for(const z of [Z0-.25,Z1+.25])for(const e of sides)line(X+e*2.55,z,2.0,.08,Y)
 places.forEach((p,i)=>{for(const e of sides){line(p.x+e*.92,p.z,.05,1.9,W);line(p.x,p.z+e*.95,1.84,.05,W);box(p.x,rest/2,p.z+e*.36,1.24,rest,.10,0xa07d52,undefined,0,cube,timber)}sign('ST '+(i+1),p.x+(p.x<X?1.12:-1.12),.012,p.z,.42,.20,undefined,p.x<X?PI/2:-PI/2,'transparent','#f2f2ee',-PI/2)})
 for(const [z,ry] of [[Z1-.135,0],[Z0+.135,PI]]){const x=X+span-.02;box(x,1.55,z,.74,.94,.02,S);sign('NICHT UNTER',x,1.86,z+(ry?-.013:.013),.66,.14,undefined,ry,'#ffd400','#14181b');sign('SCHWEBENDE',x,1.72,z+(ry?-.013:.013),.66,.14,undefined,ry,'#ffd400','#14181b');sign('LASTEN TRETEN',x,1.58,z+(ry?-.013:.013),.66,.14,undefined,ry,'#ffd400','#14181b');sign('Schutzhelm tragen',x,1.38,z+(ry?-.013:.013),.66,.13,undefined,ry,'#1257a6','#ffffff');sign('Kransignale beachten',x,1.21,z+(ry?-.013:.013),.66,.11,undefined,ry,'#ffffff','#14181b')}
 // ---- Floor scale with display post.
 box(scale.x,.045,scale.z,1.70,.09,1.70,0xaab2b6,undefined,0,cube,metal);for(const e of sides)for(const f of sides)tube(scale.x+e*.7,.02,scale.z+f*.7,.12,.04,.12,K);for(const e of sides){box(scale.x+e*.856,.045,scale.z,.012,.09,1.70,Y);box(scale.x,.045,scale.z+e*.856,1.70,.09,.012,Y)}
 for(const e of sides)box(scale.x,.095,scale.z+e*.42,1.30,.012,.10,K);solid(scale.x,scale.z,1.70,1.70);shadow(scale.x,scale.z,2.3,2.3)
 {const x=X-1.95,z=36.35;box(x,.62,z,.07,1.24,.07,S);box(x,.01,z,.34,.02,.34,D);box(x,1.42,z,.62,.40,.10,D,undefined,0,round);solid(x,z,.36,.36);shadow(x,z,.6,.6);box(x,1.05,z+.10,.40,.02,.24,S)}
 const face=texture(384,232,()=>{});for(const e of sides)plane(face,X-1.95,1.42,36.35+e*.0525,.56,.338,undefined,e>0?0:PI)
 // ---- Bridge, trolley, hook.
 range(300);const bridge=group(0,0,0);box(X,R+.32,0,2*span+.1,.40,.24,yellow,bridge);for(const e of sides){const x=X+e*span;box(x,R+.02,0,.19,.22,1.90,yellow,bridge);for(const f of sides){tube(x,R-.02,f*.72,.20,.07,.20,K,bridge,PI/2);box(x,R+.02,f*.97,.14,.12,.05,K,bridge)}box(x-e*.02,R+.02,.40,.32,.20,.34,D,bridge,0,round);box(x,R+.16,0,.18,.10,.40,yellow,bridge)}
 box(X-2.7,R+.33,-.24,.62,.42,.20,0xd9dcdb,bridge,0,round);for(const e of sides){sign('3,2 t',X+1.6*e,R+.33,e*.1235,.60,.26,bridge,e>0?0:PI,'#f2b90c','#14181b')}box(X,R+.105,0,2*span-.3,.03,.30,yellow,bridge)
 const beacon=group(X+2.9,R+.60,0,bridge);tube(0,0,0,.12,.14,.12,0xe8862a,beacon);const flash=group(0,0,0,beacon);glow(0,.0,0,.126,.10,.126,0xffa020,flash)
 // Conductor rail along the runway with collector.
 box(X+span-.13,R-.30,mid,.05,.06,len-.1,0xe8862a);for(let i=0;i<6;i++)box(X+span-.09,R-.29,Z0+.6+i*2,.08,.03,.04,D);box(X+span-.20,R-.14,.55,.03,.34,.05,D,bridge);box(X+span-.16,R-.30,.55,.05,.05,.12,K,bridge)
 // Festoon cable along the girder.
 box(X,R+.50,-.20,2*span-.4,.03,.03,grey,bridge);const loops=Array.from({length:7},(_,i)=>{const g=group(0,R+.48,-.20,bridge);box(0,-.02,0,.05,.05,.05,K,g);const arms=[0,1].map(()=>{const a=group(0,-.03,0,g);box(0,-.24,0,.014,.48,.03,K,a);return a});g.userData.arms=arms;return g})
 const trolley=group(0,0,0,bridge);box(0,R-.02,0,.70,.10,.50,D,trolley);tube(0,R-.16,.0,.30,.62,.30,0x2f6d9c,trolley,PI/2);box(-.44,R-.16,0,.24,.30,.32,0x2f6d9c,trolley,0,round);tube(.43,R-.16,0,.24,.26,.24,D,trolley,PI/2);for(const e of sides)for(const f of sides){tube(e*.24,R+.18,f*.140,.12,.04,.12,S,trolley,0,PI/2);box(e*.24,R+.09,f*.18,.10,.26,.02,D,trolley)}
 const ropes=[-.07,.07].map(x=>{const g=group(x,0,0,trolley);tube(0,-.5,0,.012,1,.012,D,g);return g})
 range(140);const block=group(0,0,0);box(0,.20,0,.24,.26,.13,yellow,block,0,round);for(let i=0;i<3;i++)box(-.07+i*.07,.20,.0665,.03,.25,.002,K,block,.5);tube(0,.06,0,.06,.08,.06,S,block);{const m=new T.Mesh(new T.TorusGeometry(.060,.017,8,20,4.6),metal);m.rotation.z=2.3;m.position.y=-.035;m.castShadow=true;block.add(m)}{const m=new T.Mesh(new T.TorusGeometry(.055,.011,8,18),metal);m.position.y=-.16;m.rotation.y=PI/2;m.castShadow=true;block.add(m)}box(.050,.012,0,.012,.085,.022,0xd9dcdb,block,.50,cube,metal)
 const chains=[0,1,2,3].map(k=>{const g=group(0,0,0);tube(0,-.5,0,.020,1,.020,0xb03024,g);const h=group(0,0,0);tube(0,.02,0,.030,.09,.030,D,h);box(0,-.03,0,.045,.05,.022,D,h);const f=group(0,0,0),[a,b]=corner(k);for(const e of sides)tube(e*.012,-.5,0,.018,1,.018,0xb03024,f);box(0,-.02,0,.05,.05,.03,D,f);return [g,h,f,a,b]})
 // Red cross of light below the hook while a load hangs.
 const cross=group(0,.014,0);for(let i=0;i<2;i++)glow(0,0,0,i?.05:1.9,.003,i?1.9:.05,0xff2a1c,cross);for(const e of sides)for(const f of sides){glow(e*.95,0,f*.80,.05,.003,.34,0xff2a1c,cross);glow(e*.80,0,f*.95,.34,.003,.05,0xff2a1c,cross)}
 // ---- The pieces. Origin at the underside.
 range(150);const ring=(x,y,z,p)=>{box(x,y,z,.05,.07,.02,S,p,0,cube,metal)}
 const pieces=M.items.map((q,i)=>{const g=group(q.x,q.y,q.z),{hx,hz,top}=q,P=(x,y,z,w,h,d,c,geo=cube,m)=>box(x,y,z,w,h,d,c,g,0,geo,m),rail=c=>{for(const e of sides)P(e*(hx-.09),.06,0,.12,.12,2*hz,c);for(const e of sides)P(0,.06,e*(hz-.14),2*hx-.3,.10,.12,c);for(const e of sides)P(0,.075,e*.24,2*hx-.2,.07,.10,c)}
  for(let k=0;k<4;k++){const [a,b]=corner(k);ring(a*lug(q)[0],q.at,b*lug(q)[1],g)}
  if(i===0){P(0,.05,0,2*hx,.10,2*hz,0x9a7a4e,cube,timber);P(0,top/2+.05,0,2*hx-.04,top-.12,2*hz-.04,0xc49a63,cube,timber);for(const e of sides){for(const f of [-1,0,1])P(e*(hx-.012),top/2+.05,f*(hz-.07),.03,top-.10,.12,0xb3874f,cube,timber);for(const f of sides)P(f*(hx-.07),top/2+.05,e*(hz-.012),.12,top-.10,.03,0xb3874f,cube,timber);for(const y of [.14,top-.06])P(0,y,e*(hz-.006),2*hx,.09,.03,0xb3874f,cube,timber);for(const f of sides)P(f*(hx-.05),top/2,e*(hz+.012),.05,top,.008,S);sign('MASCHINENTEILE  ↑↑',0,.55,e*(hz+.012),.78,.16,g,e>0?0:PI,'transparent','#22282c')}}
  if(i===1){for(const e of sides){tube(e*.50,.58,0,1.06,.07,1.06,0xa98153,g,PI/2);tube(e*.538,.58,0,.34,.03,.34,0x7c5b36,g,PI/2);for(let a=0;a<3;a++)box(e*.540,.58,0,.012,.98,.05,0x8d693f,g,0,cube,timber,a*PI/3)}tube(0,.58,0,.82,.94,.82,0x15181b,g,PI/2);for(let k=0;k<11;k++)tube(-.40+k*.08,.58,0,.838,.05,.838,k%2?0x1b1f23:0x0f1214,g,PI/2);for(const e of sides){box(0,.07,e*.36,1.10,.14,.12,0x9a7a4e,g,0,cube,timber);for(const f of sides)box(f*.50,.165,e*.36,.10,.05,.10,0x8a6a40,g,0,cube,timber)}tube(0,.58,0,.06,1.42,.06,S,g,PI/2);for(const e of sides){box(e*.62,1.0,0,.03,.90,.10,yellow,g);box(e*.62,.58,0,.05,.16,.16,yellow,g);box(e*.60,1.42,0,.07,.07,.68,yellow,g)}box(0,1.42,0,1.20,.07,.07,yellow,g);sign('Traverse 1 t',0,1.42,.0365,.36,.055,g,0,'#f2b90c','#14181b')}
  if(i===2){rail(D);tube(0,.56,-.06,.74,.92,.74,0x3d6f8f,g,0,PI/2);for(let k=0;k<16;k++){const a=k/16*2*PI;box(.385*Math.cos(a),.56+.385*Math.sin(a),-.06,.045,.012,.86,0x376581,g,a)}tube(0,.56,.42,.80,.05,.80,0x3d6f8f,g,0,PI/2);tube(0,.56,.56,.09,.24,.09,S,g,0,PI/2);tube(0,.56,-.56,.70,.12,.70,D,g,0,PI/2);P(.30,.92,-.05,.24,.14,.30,0x33607c,round);for(const e of sides)P(e*.30,.18,-.06,.14,.14,.76,0x33607c);sign('1238 kg',-.386,.60,-.06,.30,.10,g,-PI/2,'#d9dcdb','#14181b')}
  if(i===3){rail(D);tube(0,.55,0,.86,.42,.86,0x2e6b55,g,0,PI/2);tube(0,.55,.27,.50,.14,.50,0x2e6b55,g,0,PI/2);tube(0,.55,.36,.62,.05,.62,0x2a604d,g,0,PI/2);tube(.30,.80,0,.34,.36,.34,0x2e6b55,g);tube(.30,.985,0,.46,.05,.46,0x2a604d,g);tube(0,.55,-.34,.26,.36,.26,0x2a604d,g,0,PI/2);tube(0,.55,-.54,.08,.10,.08,S,g,0,PI/2);for(let k=0;k<8;k++){const a=k/8*2*PI;tube(.26*Math.cos(a),.55+.26*Math.sin(a),.392,.04,.03,.04,S,g,0,PI/2);tube(.30+.19*Math.cos(a),1.005,.19*Math.sin(a),.035,.02,.035,S,g)}for(const e of sides)P(e*.28,.20,0,.12,.20,.36,0x2a604d)}
  if(i===4){rail(D);P(0,.47,0,.72,.58,.84,0x9aa1a4,round);P(0,.78,0,.56,.10,.66,0x8d9497,round);P(0,.49,0,.78,.045,.92,0x7f878a);for(const e of sides){tube(.16*e,.52,e*.48,.26,.16,.26,0x7f878a,g,0,PI/2);tube(.16*e,.52,e*.56,.10,.14,.10,S,g,0,PI/2);for(let k=0;k<4;k++)P(e*.37,.35,-.33+k*.22,.03,.32,.03,0x8d9497);for(let k=0;k<5;k++)tube(e*.375,.53,-.38+k*.19,.03,.03,.03,S,g)}tube(0,.85,.2,.10,.06,.10,D,g);sign('GETRIEBE  i = 31,5',-.388,.60,0,.42,.12,g,-PI/2,'#d9dcdb','#14181b')}
  shadow(0,0,2*hx+.6,2*hz+.6,g);return g})
 // ---- Operator with a chest radio.
 const man=group(0,0,0),pose=mobilePose(employee(man,1,'heben',true),false);shadow(0,0,.9,.8,man);const radio=group(0,1.13,-.30,man);box(0,0,0,.24,.09,.15,K,radio,0,round);box(0,.05,0,.20,.02,.12,yellow,radio);for(const e of sides)tube(e*.06,.075,0,.022,.05,.022,D,radio);tube(.09,.07,-.03,.03,.03,.03,0xd3261c,radio)
 const up=new T.Vector3(0,1,0),dir=new T.Vector3(),end=new T.Vector3(),hookAt=new T.Vector3();let shown=''
 const view=(t,eye)=>{
  const d=Math.hypot(eye.x-X,eye.z-mid),c=M.crane,m=M.man,w=M.sway,free=M.load?1:.5;if(d>95)return
  bridge.position.z=c.z;trolley.position.x=c.x;hookAt.set(c.x+w.x*free,c.h,c.z+w.z*free);block.position.copy(hookAt);block.rotation.set(w.z*.25,0,-w.x*.25)
  ropes.forEach((g,i)=>{const x0=c.x+[-.07,.07][i],a=hookAt.x+[-.07,.07][i]-x0,b=hookAt.z-c.z,h=R-.30-(c.h+.30);g.position.y=R-.30;g.scale.y=Math.hypot(a,b,h);g.rotation.set(-b/h,0,a/h)})
  {const s=(c.x+.2-(X+span-.35))/7,a=Math.asin(clamp(-s/2/.48));loops.forEach((g,i)=>{g.position.x=X+span-.35+s*i;g.userData.arms[0].rotation.z=-a;g.userData.arms[1].position.x=s;g.userData.arms[1].rotation.z=a})}
  const working=Math.abs(c.vx)+Math.abs(c.vz)+Math.abs(c.vh)>.01;flash.visible=(working||M.halt||M.horn>0)&&t%.8<.4;cross.visible=!!M.load&&M.load.y>rest+.03&&M.steps.length>0;cross.position.x=c.x;cross.position.z=c.z
  pieces.forEach((g,i)=>{const q=M.items[i];g.position.set(q.x,q.y,q.z)})
  chains.forEach(([g,h,f],k)=>{const q=M.item,[a,b]=corner(k),u=M.hooked[k],ty=c.h-.19,lie=q?Math.max(ty-1.36,Math.hypot(c.x-q.x,c.z-q.z)<.3?q.y+q.top+.05:-9):ty-1.36,spread=lie>ty-1.35?.30:.05;end.set(hookAt.x+a*spread,lie,hookAt.z+b*spread);if(q&&u>0)end.lerp(dir.set(q.x+a*lug(q)[0],q.y+q.at+.05,q.z+b*lug(q)[1]),u);end.y+=Math.sin(PI*u)*(u<1?.12:0)
   g.position.set(hookAt.x,ty,hookAt.z);h.position.copy(end);dir.copy(g.position).sub(end);const l=dir.length();g.quaternion.setFromUnitVectors(up,dir.divideScalar(l));h.quaternion.copy(g.quaternion);g.scale.y=l;f.position.copy(hookAt);f.position.x+=a*.05;f.position.y=ty-.03;f.position.z+=b*.05;f.scale.y=Math.max(.02,(1.93-l)/2)})
  man.visible=d<85;if(d<50){man.position.set(m.x,0,m.z);man.rotation.y=m.a;radio.position.set(0,1.13-.02*m.reach,-.25+.09*m.reach);radio.visible=m.reach<.35;pose.life=t+31;pose.only=0;pose.loose=1-m.busy;pose.glance=1-.7*m.busy
   if(m.radio>m.reach){pose.bend=0;pose(0,-.30,1.15,.11,m.step,m.stride,.0)}else{const y=1.10+(m.y+.10-1.10)*m.reach;pose.bend=clamp((.92-y)*1.45)*m.busy;pose(0,-(.32+(.10+m.far)*m.reach),y,.07,m.step,m.stride,0)}}
  const kg=Math.round(M.shown/2)*2,id=d<22?kg+M.state+M.halt:shown;if(id!==shown){shown=id;const u=face.image.getContext('2d'),text=(v,x,y,f,c)=>{u.font=f;u.fillStyle=c;u.fillText(v,x,y)};u.fillStyle='#0e1d2b';u.fillRect(0,0,384,232);u.fillStyle=M.halt?'#ff5030':'#f2b90c';u.fillRect(0,0,384,7);text('BODENWAAGE  3 t',18,38,'bold 22px Arial','#9fc4e0');u.textAlign='right';text(kg+' kg',362,122,'bold 80px Arial','#7dff9e');u.textAlign='left';text(M.halt?'Person im Kranbereich':M.state,18,172,'bold 24px Arial',M.halt?'#ff8a6a':'#ffffff');text('Gewogen: '+M.weighings,18,208,'22px Arial','#9fb4c4');face.needsUpdate=true}
 }
 view(0,{x:X,z:mid})
 return {lift:M,step:(dt,eye)=>M.step(dt,eye),view,at:[X,mid],blocked:(x,z)=>Math.hypot(x-M.man.x,z-M.man.z)<.45||M.items.some(q=>Math.abs(x-q.x)<q.hx+.22&&Math.abs(z-q.z)<q.hz+.22)}
}
