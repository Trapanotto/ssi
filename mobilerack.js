// Mobile shelving: six double-sided racks share one aisle. Four of them travel on floor
// rails and open the aisle that is needed. A person moves boxes between the aisles. Nothing
// travels while somebody, the visitor included, is between the racks. MobileRacks is pure
// logic, buildMobileRacks draws it.
import {mobilePose,gait} from './crew.js'
const PI=Math.PI,sides=[-1,1],smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
const hash=n=>{const s=Math.sin(n*91.7+5.3)*24634.6345;return s-Math.floor(s)}

export const X0=49.9,X1=56.3,Z0=14.1,N=6,deep=.92,gap=.04,aisle=1.45,travel=aisle-gap,rate=.085
export const Z1=Z0+N*deep+(N-1)*gap+travel,FRONT=X0-1.0
// Position of rack j while aisle k is open; aisle k lies between the racks k and k+1.
export const parked=(j,k)=>Z0+deep/2+j*(deep+gap)+(j>k?travel:0)
export const bays=5,pitch=(X1-X0)/bays,shelf=k=>.30+k*.45
export const box={w:.36,h:.22,d:.40}
// Places that take part in the moves: face of a rack, bay, half of the bay, shelf 1 or 2.
export const places=[]
for(let r=0;r<N;r++)for(const s of sides){
 const a=s>0?r:r-1;if(a<0||a>N-2)continue
 for(let b=0;b<bays;b++)for(let c=0;c<2;c++)for(const k of [1,2])if(hash(r*97+s*13+b*7+c*3+k)<.34)places.push({r,s,aisle:a,b,c,k,x:X0+(b+.5)*pitch+(c?.27:-.27),y:shelf(k)})
}

export class MobileRacks{
 constructor(){
  this.open=2;this.goal=2;this.z=Array.from({length:N},(_,j)=>parked(j,2));this.v=Array(N).fill(0)
  this.boxes=[];places.forEach((p,i)=>{if(hash(i+400)<.62)this.boxes.push({i:this.boxes.length,place:p})})
  // ext: box in front of the body or at its place; rise: carried low or at the height of the shelf.
  this.man={x:FRONT,z:this.middle(2),a:-PI/2,v:0,step:0,stride:0,ext:0,rise:0,busy:0}
  this.held=null;this.steps=[];this.now=null;this.t=0;this.n=0;this.moves=0;this.job=null;this.at=null
  // fault: protective stop, latched until somebody has looked and acknowledged. warn: beacons before travel.
  this.fault=false;this.warn=0;this.empty=0;this.need=null;this.wish=null;this.guest=0;this.halts=0
 }
 middle(k){return Z0+(k+1)*deep+k*gap+aisle/2}
 get moving(){return this.goal!==this.open}
 spot(p){return [p.x,p.y,this.z[p.r]+p.s*(deep/2-.235)]}
 inside(x,z){return x>X0-.12&&x<X1+.45&&z>Z0&&z<Z1}
 start(k){if(k!==this.goal){this.goal=k;this.warn=1.6}}
 // A visitor asks for an aisle. The person working here waits meanwhile.
 request(k){if(this.moving||this.open===k)return false;this.wish=k;this.guest=40;return true}
 acknowledge(){if(!this.fault||this.empty<.4)return false;this.fault=false;this.warn=2;return true}
 plan(){
  const n=this.n++,b=this.boxes[Math.floor(hash(n+9)*this.boxes.length)],used=new Set(this.boxes.map(q=>q.place)),open=places.filter(p=>!used.has(p)&&p.aisle!==b.place.aisle),to=open[Math.floor(hash(n*1.3+50)*open.length)],from=b.place
  this.job={b,from,to}
  for(const [p,take] of [[from,true],[to,false]]){
   const z=this.middle(p.aisle),dir=p.s>0?0:PI
   // Heading 0 looks to -z: the face s=+1 of a rack is reached from its +z side.
   // With empty hands the button on the rack is pressed, with a box the radio button on the wrist.
   this.steps.push({need:p.aisle,dur:.1,then:()=>this.at=p});if(take)this.steps.push({panel:p.aisle,face:-PI/2})
   this.steps.push({press:p.aisle,dur:1.3},{walk:[FRONT,z],face:-PI/2},{wait:p.aisle},{walk:[p.x,z],face:dir},{rise:1,dur:.7},{walk:[p.x,z-p.s*.27],face:dir,slow:true},{ext:1,dur:1.1,then:()=>{if(take){b.place=null;this.held=b}else{b.place=p;this.held=null;this.moves++}}},{ext:0,dur:1.0},{walk:[p.x,z],face:dir,slow:true},{rise:0,dur:.7},{walk:[FRONT,z],face:PI/2},{need:null,dur:.1})
  }
  this.steps.push({dur:3+4*hash(n+3)})
 }
 step(dt,eye){
  if(!(dt>0))return
  // ---- Racks: the one beside the open aisle starts first, the next ones follow.
  const m=this.man,visitor=!!eye&&this.inside(eye.x,eye.z),worker=this.inside(m.x,m.z),clear=m.x<FRONT+.42
  this.empty=visitor||worker?0:this.empty+dt
  if(this.moving&&(visitor||worker)&&!this.fault){this.fault=true;this.halts++}
  if(this.wish!==null&&!this.moving&&!visitor&&!worker&&clear){this.start(this.wish);this.wish=null}
  if(this.guest>0&&!this.moving&&this.wish===null)this.guest=visitor?Math.max(8,this.guest):!eye||Math.hypot(eye.x-X0,eye.z-(Z0+Z1)/2)>9?0:Math.max(0,this.guest-dt)
  if(this.moving&&!this.fault)this.warn=Math.max(0,this.warn-dt)
  const k=this.goal,halt=this.fault||this.warn>0
  if(this.moving){
   let still=true
   const up=k>this.open,order=[...Array(N).keys()].filter(j=>parked(j,k)!==parked(j,this.open));if(!up)order.reverse()
   order.forEach((j,q)=>{
    const d=parked(j,k)-this.z[j],lead=order[q-1],may=q===0||Math.abs(this.z[lead]-parked(lead,this.open))>.045
    const want=halt||!may?0:Math.sign(d)*Math.min(rate,Math.sqrt(2*.05*Math.abs(d))),a=(this.fault?.5:.06)*dt
    this.v[j]+=Math.max(-a,Math.min(a,want-this.v[j]))
    const s=this.v[j]*dt;if(Math.abs(d)<=Math.max(Math.abs(s),1e-4)&&!halt){this.z[j]+=d;this.v[j]=0}else{this.z[j]+=Math.abs(s)>Math.abs(d)?d:s;still=false}
   })
   if(still&&!halt)this.open=k
  }
  // ---- Person.
  if(!this.now)this.next()
  let s=this.now
  // After a protective stop the person looks into the aisle, goes to the panel and acknowledges.
  if(this.fault&&this.empty>3&&this.guest<=0&&s.wait!==undefined){this.steps.unshift(...this.held?[]:[{panel:this.goal,face:-PI/2}],{reset:true,dur:1.4,then:()=>this.acknowledge()},{walk:[FRONT,this.middle(s.wait)],face:-PI/2},s);this.next();s=this.now}
  if(s.wait!==undefined&&!this.moving&&this.open!==s.wait&&this.guest<=0&&this.wish===null&&this.empty>1)this.start(s.wait)
  const hold=!worker&&clear&&(this.guest>0||s.walk&&s.walk[0]>X0&&this.need!==null&&(this.moving||this.open!==this.need))
  const near=hold||eye&&s.walk&&Math.hypot(eye.x-m.x,eye.z-m.z)<1.0&&(eye.x-m.x)*(s.walk[0]-m.x)+(eye.z-m.z)*(s.walk[1]-m.z)>0
  if(!hold)this.t+=dt
  let done=false,turning=false,ds=0,want=0
  if(s.walk){
   // Along the front first, then into the aisle.
   const [tx,tz]=s.walk,ddx=tx-m.x,ddz=tz-m.z,d=Math.hypot(ddx,ddz),far=d>.015
   const face=far&&!s.slow&&d>.10?Math.atan2(-ddx,-ddz):s.face,off=face-m.a-2*PI*Math.round((face-m.a)/(2*PI))
   want=!far||near||!s.slow&&d>.10&&Math.abs(off)>.35?0:Math.min(s.slow?.45:this.held?1.0:1.15,Math.sqrt(2.6*d))
   m.v+=Math.max(-3*dt,Math.min(2.2*dt,want-m.v));ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=ddx/d*ds;m.z+=ddz/d*ds}
   const r=hold?0:Math.sign(off)*Math.min(2.8,Math.sqrt(8*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt;turning=!hold&&Math.abs(off)>.05
   done=!far&&Math.abs(off)<=.05
  }else{
   m.v=0
   for(const q of ['ext','rise'])if(s[q]!==undefined)m[q]=s.from+(s[q]-s.from)*smooth(this.t/s.dur)
   if(s.press!==undefined&&this.t>.8&&!this.moving&&this.guest<=0&&this.wish===null)this.start(s.press)
   if(s.wait!==undefined)done=this.open===s.wait&&!this.moving&&!hold
   else done=this.t>=s.dur
  }
  const stride=Math.max(Math.min(1,ds/dt/1.05),turning?.3:0);m.stride+=Math.max(-4*dt,Math.min(4*dt,stride-m.stride))
  m.step+=ds*(s.slow&&s.walk&&(s.walk[1]-m.z)*-Math.cos(m.a)<0?-1:1)*gait/Math.max(.35,m.stride)+(turning?dt*4.2:0)
  const button=!this.held&&(s.press!==undefined||s.reset);this.pressing=button
  const busy=this.held||m.rise>.02||s.rise===1?1:button&&this.t>.2&&this.t<1.1?1:0;m.busy+=Math.max(-2.6*dt,Math.min(2.6*dt,busy-m.busy))
  if(done){s.then?.();this.now=null}
 }
 next(){
  for(;;){
   if(!this.steps.length)this.plan()
   const s=this.now=this.steps.shift();this.t=0
   if(s.need!==undefined)this.need=s.need
   // The aisle is open already: nothing to press.
   if((s.panel!==undefined||s.press!==undefined)&&!this.fault&&!this.moving&&this.open===(s.panel??s.press))continue
   if(s.panel!==undefined)s.walk=[X0-.62,this.z[s.panel]+.09]
   for(const q of ['ext','rise'])if(s[q]!==undefined)s.from=this.man[q]
   return
  }
 }
 // Box in front of the person: distance and height of its underside.
 load(){
  const m=this.man,p=this.at;if(!p)return [.40,.98]
  const q=this.spot(p),reach=Math.abs(q[2]-m.z);return [.40+(reach-.40)*m.ext,.98+(q[1]+.002+.022*(1-smooth(m.ext*4-3))-.98)*m.rise]
 }
}

export function buildMobileRacks(api){
 const {box:part,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,cube,employee,texture,plane,paperMat,labelMat,binMat,panel,K,D,W,S,Y}=api
 const R=new MobileRacks(),blue=0x274f78,zinc=0xb9c0c2,grey=0x59636b,L=X1-X0,cx=(X0+X1)/2,H=2.58
 // ---- Rails, flush with the floor, and markings.
 for(const x of [X0+.55,cx,X1-.55]){part(x,.004,(Z0+Z1)/2,.11,.008,Z1-Z0,0x9aa1a4);for(const e of sides)part(x+e*.030,.0088,(Z0+Z1)/2,.012,.002,Z1-Z0,0x3b4145)}
 line(X0-.42,(Z0+Z1)/2,.08,Z1-Z0+.5,Y);line((X0+X1)/2-.02,Z0-.22,L+.88,.08,Y);line((X0+X1)/2-.02,Z1+.22,L+.88,.08,Y)
 const spin=[],lamps=[],racks=[]
 for(let j=0;j<N;j++){
  const g=group(cx,0,R.z[j]),fixed=!j||j===N-1
  // Carriage with wheels, bumper strips with light barriers, then the shelving.
  part(0,fixed?.09:.115,0,L,fixed?.18:.13,deep-.04,fixed?grey:D,g);if(fixed)for(const x of [-L/2+.12,0,L/2-.12])for(const e of sides){part(x,.006,e*(deep/2+.03),.13,.012,.11,S,g);tube(x,.02,e*(deep/2+.045),.022,.02,.022,D,g)}
  // Drive shaft between the wheels, gear motor at the far end, photocells on both edges of every aisle.
  else{tube(0,.055,0,.035,L-1.1,.035,S,g,PI/2);part(L/2-.55,.225,.02,.26,.10,.14,0x2f5f8c,g,0,round);tube(L/2-.36,.225,.02,.10,.12,.10,grey,g,PI/2)}
  for(const e of sides)if(j+(e>0?1:0)>0&&j+(e>0?1:0)<N)for(const x of [-L/2+.035,L/2-.035])for(const y of [.40,.90]){part(x,y,e*(deep/2-.006),.045,.08,.030,0xe0b400,g,0,round);part(x,y,e*(deep/2+.0095),.026,.040,.003,j%2?0x3a0c0c:0xd8dde0,g)}
  if(!fixed)for(const x of [-L/2+.55,0,L/2-.55])for(const e of sides)tube(x,.055,e*.30,.11,.05,.11,S,g,PI/2)
  for(const e of sides){part(0,.10,e*(deep/2-.012),L,.05,.024,fixed?grey:Y,g);if(!fixed)glow(0,.155,e*(deep/2-.006),L-.1,.006,.004,0x5a1210,g)}
  for(let i=0;i<=bays;i++)for(const e of sides)part(-L/2+i*pitch+(i?i===bays?-.022:0:.022),.18+H/2-.09,e*(deep/2-.035),.045,H-.18,.045,blue,g)
  range(110)
  for(let k=0;k<6;k++){const y=shelf(k)-.02;part(0,y,0,L,.03,deep-.05,zinc,g);for(const e of sides)part(0,y-.006,e*(deep/2-.020),L,.052,.008,0xd9dcda,g)}
  for(let i=0;i<bays;i++){part(-L/2+(i+.5)*pitch,1.42,0,.010,2.25,.012,S,g);part(-L/2+i*pitch+.03,1.42,0,.008,2.2,deep-.08,0xb5bbbc,g)}
  // Stock that stays where it is.
  range(34)
  for(let b=0;b<bays;b++)for(let c=0;c<2;c++)for(let k=0;k<5;k++)for(const e of sides){
   const a=e>0?j:j-1,shut=a<0||a>N-2;if(!shut&&places.some(p=>p.r===j&&p.s===e&&p.b===b&&p.c===c&&p.k===k))continue
   const q=hash(j*311+b*41+c*17+k*5+e+700),x=-L/2+(b+.5)*pitch+(c?.27:-.27),y=shelf(k),z=e*(deep/2-.235);if(q<.12)continue
   if(q<.55){const h=.16+.10*hash(q*999);part(x,y+h/2,z,.44,h,.38,[0xc9a274,0xb58c5f,0xd8b98a][Math.floor(q*77)%3],g,0,cube,paperMat);part(x,y+h*.55,z+e*.1915,.13,.07,.003,W,g,0,cube,labelMat)}
   else if(q<.82){const c2=[0xffd414,0x2f5f8c,0xb4b9b9,0x9f2f25][Math.floor(q*53)%4],zf=z+e*.19
    // Bins are open: stock of different heights shows above the rim.
    part(x,y+.012,z,.41,.02,.39,c2,g);for(const f of sides){part(x+f*.203,y+.095,z,.014,.19,.40,c2,g,0,cube,binMat);part(x,y+.095,z+f*.193,.42,.19,.014,c2,g,0,cube,binMat)}
    for(let i=0;i<4;i++){const h=.09+.14*hash(q*913+i);part(x+(i%2?.095:-.095),y+.02+h/2,z+(i<2?-.09:.09),.17,h,.155,[0xc9a274,0xe6e2d6,0x6f8896,0x9a6b4a][Math.floor(q*117+i*1.7)%4],g,0,cube,paperMat)}
    part(x,y+.11,zf+e*.0115,.13,.06,.003,W,g,0,cube,labelMat)}
   else for(let i=0;i<2;i++){const h=.12+.13*hash(q*77+i);part(x-.12+i*.24,y+h/2,z,.21,h,.34,i?0xf0efe9:0x8f6f4b,g,0,cube,paperMat)}
  }
  range(20);for(let b=0;b<bays;b++)for(let c=0;c<2;c++)for(let k=0;k<5;k++)for(const e of sides)part(-L/2+(b+.5)*pitch+(c?.27:-.27),shelf(k)-.026,e*(deep/2-.0145),.09,.034,.003,W,g,0,cube,labelMat)
  range(300)
  // Closed end with control panel, number and warning lamp; plain sheet at the back.
  for(const e of sides)part(e*(L/2+.012),.18+H/2-.03,0,.024,H-.10,deep-.02,0xdde0df,g)
  const f=-L/2-.026;part(f,.24,0,.012,.12,deep-.06,K,g);for(let i=0;i<5;i++)part(f-.005,.24,-.34+i*.17,.006,.12,.075,Y,g,0,cube,undefined,.0)
  sign('VR '+(j+1),f-.002,2.28,0,.46,.26,g,-PI/2,'#ffd400','#14181b')
  sign(!j||j===N-1?'Endregal, fest':'Fahrregal',f-.002,2.06,0,.46,.085,g,-PI/2,'#f3f3ee','#1c2328')
  sign('Fachlast 150 kg  ·  Feldlast 900 kg',f-.002,1.74,-.10,.52,.055,g,-PI/2,'#ffd400','#14181b')
  if(j<N-1){part(f-.004,1.455,.24,.006,.15,.24,W,g);sign('GASSE '+(j+1)+'  →',f-.0085,1.485,.24,.21,.055,g,-PI/2,'#f3f3ee','#1c2328');sign('VR '+(j+1)+'  |  VR '+(j+2),f-.0085,1.42,.24,.19,.038,g,-PI/2,'#f3f3ee','#4a565e');sign('NOT-HALT',f-.002,1.045,.24,.15,.034,g,-PI/2,'#ffd400','#14181b')
   part(f-.035,1.22,.24,.07,.30,.17,0x3a4248,g,0,round);tube(f-.076,1.29,.24,.055,.016,.055,0x2fae62,g,PI/2);tube(f-.080,1.16,.24,.062,.024,.062,0xc01818,g,PI/2);part(f-.071,1.16,.24,.004,.09,.09,Y,g)
   const on=group(f-.087,1.29,.24,g);glow(0,0,0,.004,.034,.034,0x57ffa0,on);const wait=group(f-.074,1.345,.24,g);glow(0,0,0,.004,.014,.06,0xffb020,wait);lamps.push([on,wait])}
  if(!fixed){tube(-L/2+.12,H+.17,0,.07,.06,.07,K,g);tube(-L/2+.12,H+.235,0,.08,.075,.08,0x8a4b10,g);const b=group(-L/2+.12,H+.235,0,g);glow(0,0,0,.085,.07,.085,0xffa020,b);spin.push([b,j])}
  shadow(0,0,L+.7,deep+.7,g);racks.push(g)
 }
 for(const [z,j] of [[Z0,0],[Z1,N-1]])solid(cx,parked(j,0)+(j?0:0),L,deep)
 // Header above the first rack and the rules at the entrance.
 for(const x of [X0+.022,X0+2*pitch])part(x,H+.22,Z0+.035,.045,.56,.045,blue);part(X0+pitch,H+.50,Z0+.035,2.9,.44,.05,blue,undefined,0,round)
 for(const e of sides)sign('VERSCHIEBEREGAL',X0+pitch,H+.50,Z0+.035+e*.029,2.6,.30,undefined,e>0?0:PI,'#274f78','#ffffff')
 {const x=X0-1.75,z=Z1+.10;tube(x,.75,z,.05,1.5,.05,grey);tube(x,.02,z,.38,.04,.38,D);part(x,1.62,z,.025,.62,.86,W,undefined,0,round)
  const rules=texture(512,360,(u,w,h)=>{u.fillStyle='#f4f5f2';u.fillRect(0,0,w,h);u.fillStyle='#ffd400';u.fillRect(0,0,w,64);u.fillStyle='#14181b';u.font='bold 36px Arial';u.fillText('VERSCHIEBEREGAL',22,45);u.font='27px Arial';['1  Prüfen, ob die Gasse leer ist','2  Gasse am Regal anfordern','3  Warten, bis Grün leuchtet','Nach einem Schutzhalt:','Gasse prüfen, dann quittieren.'].forEach((s,i)=>{u.font=(i>2?'bold ':'')+'27px Arial';u.fillText(s,22,116+i*50)})})
  for(const e of sides)plane(rules,x+e*.0145,1.62,z,.82,.576,undefined,e*PI/2);solid(x,z,.35,.35);shadow(x,z,.8,.8)}
 // Fence at the far side: the aisles have one entrance only.
 panel(X1+.55,(Z0+Z1)/2,Z1-Z0,.08,2.1,true);for(let i=0;i<=4;i++)part(X1+.55,1.07,Z0+(Z1-Z0)*i/4,.05,2.14,.05,Y);solid(X1+.55,(Z0+Z1)/2,.08,Z1-Z0)
 // Supply cables hang from rack to rack behind the far ends and fold as an aisle closes.
 const cables=Array.from({length:N-1},()=>Array.from({length:8},()=>{const g=group(0,0,0);tube(0,0,0,.022,1,.022,K,g);return g})),bow=2.55
 racks.forEach(g=>{part(L/2+.10,H-.02,0,.18,.04,.05,S,g);part(L/2+.17,H-.05,0,.07,.07,.07,D,g,0,round)})
 const drape=k=>{const a=R.z[k],c=R.z[k+1]-a,sag=Math.sqrt(3*c*(bow-c)/8),at=u=>[a+c*u,H-.08-4*sag*u*(1-u)];cables[k].forEach((g,i)=>{const [z,y]=at(i/8),[z1,y1]=at((i+1)/8);g.position.set(X1+.17,(y+y1)/2,(z+z1)/2);g.rotation.x=Math.atan2(z1-z,y1-y);g.scale.y=Math.hypot(z1-z,y1-y)*1.02})}
 for(let k=0;k<N-1;k++)drape(k)
 // ---- Boxes that are moved, and the person.
 const crates=R.boxes.map(b=>{const g=group(0,0,0),c=[0xffd414,0x2f5f8c,0x3f8a5c][b.i%3];range(34);part(0,.011,0,box.w-.02,.02,box.d-.02,c,g);for(const e of sides){part(e*(box.w/2-.008),.11,0,.016,.22,box.d,c,g);part(0,.11,e*(box.d/2-.008),box.w,.22,.016,c,g);part(0,.115,e*(box.d/2+.002),.14,.07,.003,W,g,0,cube,labelMat)}for(let i=0;i<4;i++){const h=.10+.11*hash(b.i*7+i);part(i%2?.080:-.080,.02+h/2,i<2?-.09:.09,.145,h,.16,[0xc9a274,0x6f8896,0xe6e2d6,0x9a6b4a][(b.i+i*3)%4],g,0,cube,paperMat)}range(300);return {b,g}})
 const man=group(R.man.x,0,R.man.z),pose=mobilePose(employee(man,2,undefined,true),false);shadow(0,0,.9,.8,man)
 function view(t,eye){
  const d=Math.hypot(eye.x-cx,eye.z-(Z0+Z1)/2);racks.forEach((g,j)=>g.position.z=R.z[j])
  if(R.moving&&d<60)for(let k=0;k<N-1;k++)drape(k)
  for(const [b,j] of spin)b.visible=R.moving&&(R.fault?t%.3<.15:t%.9<.4)&&Math.abs(parked(j,R.open)-parked(j,R.goal))>.1
  lamps.forEach(([on,wait],k)=>{on.visible=!R.moving&&R.open===k;wait.visible=R.moving&&R.goal===k&&(R.fault?t%.3<.15:t%.8<.5)})
  const m=R.man,seen=d<46;for(const c of crates)c.g.visible=seen;man.visible=d<80;if(!seen)return
  man.position.set(m.x,0,m.z);man.rotation.y=m.a
  const [far,y]=R.load()
  for(const {b,g} of crates){if(b===R.held){g.position.set(m.x-Math.sin(m.a)*far,y,m.z-Math.cos(m.a)*far);g.rotation.y=m.a}else{const q=R.spot(b.place);g.position.set(...q);g.rotation.y=0}}
  const pressing=R.pressing;pose.only=pressing?1:0;pose.life=t+7;pose.loose=1-m.busy;pose.glance=1-.8*m.busy;pose.bend=Math.max(0,Math.min(1,(.92-y-.11)*1.5))*m.busy
  pose(pressing?.15:0,pressing?-.50:-(far-.06),pressing?1.29:y+.12,pressing?0:.200,m.step,m.stride,0)
 }
 view(0,{x:cx,z:Z0})
 return {racks:R,step:(dt,eye)=>R.step(dt,eye),view,front:X0-.05,at:[cx,(Z0+Z1)/2],blocked:(x,z)=>x>X0-.26&&x<X1+.24&&R.z.some(q=>Math.abs(z-q)<deep/2+.20)||Math.hypot(x-R.man.x,z-R.man.z)<.45}
}
