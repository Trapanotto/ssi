// Channel store for pallets, modelled on SSI Lift&Run: a carriage on two floor rails with twin masts and no
// rail above. Its lifting platform carries an Orbiter, a flat shuttle that drives below the pallets of a
// channel, lifts one and brings it out. 16 channels on either side of the aisle, four levels, eight pallets
// deep. A channel holds one article, last in, first out. The one filled first is emptied first and down to its
// last pallet, so that none of them stays for ever.
// Lorries with a roller floor deliver at WE 18 and WE 19. Their pallets lie across the way of travel, a
// turntable puts them lengthwise for the channels. depal.js calls pallets, they leave on the other side.
//
// SSI names two to four levels per aisle and about nine metres of height for the machine. Pitches, speeds,
// articles and stock are assumptions for the demo.
export const base=.40,wood=.144
export const aisle=-42,pitchZ=1.10,pitchX=1.30,firstZ=67.05,rows=16,deep=8,levels=4,levelH=2.0,edge=.90
export const chanZ=i=>firstZ+pitchZ*i,levelY=l=>base+levelH*l,cellX=(side,d)=>aisle+side*(edge+pitchX*(d+.5))
export const crossZ=85,inX=-43.42,outX=-40.58,turnX=-45.15,cornerX=-66.5,doorsZ=[75,85],dockX=-76.7,beltZ=91.85
// Pallets in a lorry and how they follow each other: .8 m along the way, 1.2 m when they travel lengthwise.
export const perLorry=13,close=.95,wide=1.38,reach=8.5
// Articles in four classes, the heavy ones first. Size of a carton and the colour of its print.
export const units=24,sizes=[.22,.21,.20,.19]
export const names=['Waschmittel','Mineralwasser','Konserven','Tierfutter','Speiseöl','Säfte','Reis','Mehl','Zucker','Kaffee','Teigwaren','Müesli','Schokolade','Biskuits','Tee','Snacks']
export const articles=Array.from({length:32},(_,i)=>({i,name:names[Math.floor(i/2)],kind:Math.floor(i/8),h:sizes[Math.floor(i/8)]}))
export const loadH=a=>6*articles[a].h
const PI=Math.PI,ease=u=>u*u*u*(u*(u*6-15)+10)

export class ChannelStore{
 constructor(seed=7){
  this.seed=seed;this.dt=.05;this.time=0;this.number=0;this.stats={stored:0,retrieved:0,lorries:0}
  this.cells=[];for(const side of [-1,1])for(let l=0;l<levels;l++)for(let i=0;i<rows;i++)this.cells.push({k:this.cells.length,side,l,i,z:chanZ(i),y:levelY(l),article:null,pallets:[],booked:0,since:0,closed:false})
  this.version=0;this.target=720
  // Four channels per article, filled to a different degree, some of them empty.
  const order=this.cells.map(c=>c.k);for(let i=order.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  order.forEach((k,n)=>{if(n>=118)return;const c=this.cells[k];c.article=n%32;for(let d=0,m=Math.min(deep,3+Math.floor(this.rand()*7));d<m;d++)c.pallets.push(this.rest(this.pallet(c.article),c,d))})
  this.car={x:aisle,z:chanZ(6),y:base,orb:0,lift:0,held:null,v:0,state:'Bereit',halt:false};this.keep()
  this.docks=doorsZ.map((z,j)=>({z,j,d:1,door:0,bridge:0,list:[],state:'Tor geschlossen'}));this.main=[];this.entry=null;this.turning=null;this.angle=0;this.angle0=0;this.joining=null
  this.calls=[];this.leaving=null;this.out=[]
  // A lorry stands at each door, the queue in front of the turntable is partly filled.
  this.docks.forEach((q,j)=>{q.d=0;q.door=q.bridge=1;q.state='Entladung';this.fill(q,[7,11][j])})
  for(let n=0;n<9;n++){const p=this.pallet(this.want());p.s=turnX-1.45-cornerX-n*close;p.across=true;this.main.push(p);this.placeMain(p);this.settle(p)}
  this.lives=[...this.docks.map(q=>this.lorry(q)),this.joinLine(),this.feeding(),this.driving(this.car)]
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 pallet(article){return {id:'K'+(++this.number),article,left:units,x:0,y:base,z:0,a:0,s:0,v:0}}
 settle(p){p.x0=p.x;p.y0=p.y;p.z0=p.z;p.a0=p.a}
 rest(p,c,d){p.x=cellX(c.side,deep-1-d);p.y=c.y;p.z=c.z;p.a=0;this.settle(p);return p}
 keep(){const m=this.car;for(const k of ['z','y','orb','lift'])m[k+'0']=m[k]}
 get stock(){return this.cells.reduce((n,c)=>n+c.pallets.length,0)}
 count(a){return this.cells.reduce((n,c)=>n+(c.article===a?c.pallets.length+c.booked:0),0)}
 // The article that runs low is delivered next.
 want(){const on=[...this.main,...this.docks?.flatMap(q=>q.list)??[]];let best=0,low=1e9;for(let a=0;a<32;a++){const n=this.count(a)+on.filter(p=>p.article===a).length+this.rand();if(n<low){low=n;best=a}}return best}

 // ---- Time
 *wait(s){for(let t=0;t<s-1e-9;t+=this.dt)yield}
 *over(s,f){for(let t=this.dt;t<s-1e-9;t+=this.dt){f(ease(t/s));yield}f(1);yield}
 *slide(p,x,z,v){const a=p.x,b=p.z,d=Math.hypot(x-a,z-b);yield* this.over(Math.max(.3,1.75*d/v),u=>{p.x=a+(x-a)*u;p.z=b+(z-b)*u})}
 // The first of a list is the one furthest ahead.
 run(list,v,end,gap){let ahead=null;for(const p of list){let to=end(p);if(ahead)to=Math.min(to,ahead.s-gap(p,ahead));const d=to-p.s;p.v=d<=0?0:Math.min(v,Math.sqrt(2*d),p.v+.8*this.dt);p.s+=Math.min(Math.max(0,d),p.v*this.dt);if(d>0&&to-p.s<2e-4)p.s=to;ahead=p}}

 // ---- Lorries. Door 0 lies north: its pallets turn the corner and join the line of door 1.
 // s counts from the front end of the leveller. Pallets in the lorry move with it.
 fill(q,n){for(let k=0;k<n;k++){const p=this.pallet(this.want());p.s=-4-close*k;p.across=true;p.v=0;p.a=PI/2;q.list.push(p);this.placeDock(q,p);this.settle(p)}}
 end(q){return q.j?cornerX-1.5-dockX:cornerX-dockX+crossZ-doorsZ[0]-1.55}
 placeDock(q,p){const c=cornerX-dockX,s=p.s;p.a=PI/2;if(q.j||s<=c){p.x=dockX+s;p.z=q.z}else{p.x=cornerX;p.z=q.z+s-c}p.y=base-.04*Math.max(0,Math.min(1,-s/.8));if(q.d>0&&p.s<-1)p.x=dockX+s-reach*q.d}
 *lorry(q){
  for(;;){
   while(q.list.some(p=>p.s<.55))yield
   q.state='Tor schliesst';yield* this.over(3,u=>{q.bridge=1-u});yield* this.over(5,u=>{q.door=1-u});q.state='Lastwagen fährt ab';yield* this.over(12,u=>{q.d=u});this.stats.lorries++;q.state='Tor geschlossen';yield* this.wait(25)
   // The next one docks as soon as its line has room. It then stands there and is unloaded bit by bit.
   while(q.list.length>6)yield
   this.fill(q,perLorry);q.state='Lastwagen dockt an';yield* this.over(14,u=>{q.d=1-u});q.state='Tor öffnet';yield* this.over(5,u=>{q.door=u});yield* this.over(3,u=>{q.bridge=u});q.state='Entladung'
  }
 }
 belts(){
  // Whoever just left a list still keeps the next one at a distance.
  const c=cornerX-dockX,n=this.joining,follow=q=>n?.from!==q?1e9:q.j?n.x-dockX-close:c+n.z-q.z-wide
  for(const q of this.docks){
   this.run(q.list,.32,p=>q.state!=='Entladung'&&p.s<-.9?p.s:Math.min(this.end(q),follow(q)),(p,o)=>q.j?close:p.s<c-1e-6?o.s>c?2.15:close:wide)
   for(const p of q.list)this.placeDock(q,p)
  }
  const t=this.turning,last=Math.min(turnX-1.45,t?t.x-close-(t.x<turnX-.01?0:.3):1e9)-cornerX;this.run(this.main,.40,()=>last,()=>close);for(const p of this.main)this.placeMain(p)
 }
 placeMain(p){p.x=cornerX+p.s;p.z=crossZ;p.a=PI/2;p.y=base}
 // Both lines take turns at the corner.
 *joinLine(){
  let turn=0
  for(;;){
   const free=!this.main.length||this.main.at(-1).s>1.5;let q=null;for(let i=0;i<2&&!q;i++){const o=this.docks[(turn+i)%2],p=o.list[0];if(p&&p.s>=this.end(o)-1e-6)q=o}
   if(!q||!free){yield;continue}
   const p=this.joining=q.list.shift();p.from=q;turn=1-q.j;yield* this.slide(p,cornerX,crossZ,.4);p.s=0;p.v=0;this.main.push(p);this.joining=p.from=null
  }
 }
 // Turntable in front of the aisle.
 *feeding(){
  for(;;){
   const p=this.main[0];if(!p||p.s<turnX-1.45-cornerX-1e-6){yield;continue}
   this.main.shift();this.turning=p;yield* this.slide(p,turnX,crossZ,.4);yield* this.over(4,u=>{this.angle=PI/2*u;p.a=PI/2*(1-u)});while(this.entry)yield
   yield* this.slide(p,inX,crossZ,.4);this.entry=p;p.there=true;this.turning=null;yield* this.over(3,u=>{this.angle=PI/2*(1-u)})
  }
 }

 // ---- Lift&Run
 *go(m,key,to,v,acc){
  const from=m[key],d=Math.abs(to-from);if(d<1e-6)return;const time=Math.max(.2,1.875*d/v,Math.sqrt(5.77*d/acc));let t=0,pace=1
  while(t<time-1e-9){pace=Math.max(0,Math.min(1,pace+(m.halt?-1.6:1.2)*this.dt));t=Math.min(time,t+this.dt*pace);m[key]=t>=time?to:from+(to-from)*ease(t/time);this.carry();yield}
 }
 carry(){const m=this.car,p=m.held;if(p){p.x=aisle+m.orb;p.z=m.z;p.y=m.y+m.lift}}
 *travel(m,z,y){// Both axes at once, the platform low while it is on its way.
  const a=this.go(m,'z',z,3.2,.8),b=this.go(m,'y',y,.6,.6);let i=true,j=true;while(i||j){if(i)i=!a.next().done;if(j)j=!b.next().done;if(i||j)yield}}
 *take(m,x,get){yield* this.go(m,'orb',x-aisle,m.held?1.0:1.4,.7);m.held=get();yield* this.go(m,'lift',.05,.06,.2);yield* this.go(m,'orb',0,1.0,.6)}
 *put(m,x,done){yield* this.go(m,'orb',x-aisle,1.0,.6);yield* this.go(m,'lift',0,.06,.2);const p=m.held;m.held=null;this.settleAt(p,x,m);done(p);yield* this.go(m,'orb',0,1.4,.7)}
 settleAt(p,x,m){p.x=x;p.z=m.z;p.y=m.y}
 // A call for a pallet of one class: the article with the largest stock, out of its emptiest channel.
 call(kind){const all=articles.filter(a=>a.kind===kind).map(a=>a.i),near=this.calls.map(c=>c.article);const a=all.filter(a=>!near.includes(a)).sort((p,q)=>this.count(q)-this.count(p))[0]??all[0];const o={kind,article:a};this.calls.push(o);return o}
 // New pallets join the youngest channel of their article until it has been full once. After that it only gives,
 // unless there is no empty channel left.
 room(a){
  const l=this.cells.filter(c=>c.article===a&&c.pallets.length+c.booked<deep).sort((p,q)=>q.since-p.since)
  return l.find(c=>!c.closed)??this.cells.filter(c=>!c.pallets.length&&!c.booked).sort((p,q)=>Math.abs(p.z-crossZ)+3*p.l-Math.abs(q.z-crossZ)-3*q.l)[0]??l[0]
 }
 *driving(m){
  const low=base
  for(;;){
   const o=this.calls[0];if(o&&!this.cells.some(c=>c.article===o.article&&c.pallets.length))o.article=articles.filter(a=>a.kind===o.kind).sort((p,q)=>this.count(q.i)-this.count(p.i))[0].i
   const c=o&&this.cells.filter(c=>c.article===o.article&&c.pallets.length).sort((p,q)=>p.since-q.since||p.pallets.length-q.pallets.length)[0],p=this.entry,q=p?.there&&this.stock<this.target?this.room(p.article):null
   if(q&&(!o||!this.last)){// Store
    this.last='in';q.article=p.article;q.booked++;m.state='Fährt zur Übernahme';yield* this.travel(m,crossZ,low);m.state='Übernimmt '+articles[p.article].name;yield* this.take(m,inX,()=>{p.there=false;return p});this.entry=null
    m.state='Lagert ein: Kanal '+this.label(q);yield* this.travel(m,q.z,q.y);yield* this.put(m,cellX(q.side,deep-1-q.pallets.length),p=>{p.a=0;if(!q.pallets.length)q.since=this.time;q.pallets.push(p);q.booked--;if(q.pallets.length===deep)q.closed=true;this.version++;this.stats.stored++})
   }else if(c){// Retrieve
    this.last=null;m.state='Lagert aus: Kanal '+this.label(c);yield* this.travel(m,c.z,c.y);const n=c.pallets.length;yield* this.take(m,cellX(c.side,deep-n),()=>{const p=c.pallets.pop();this.version++;c.closed=true;if(!c.pallets.length&&!c.booked){c.article=null;c.closed=false}return p})
    m.state='Fährt zur Abgabe';yield* this.travel(m,crossZ,low);while(this.leaving)yield
    m.state='Gibt ab';yield* this.put(m,outX,p=>{this.leaving=p;p.kind=o.kind;p.ready=true;this.calls.shift();this.stats.retrieved++})
   }else{this.last=null;m.state=this.stock>=this.target?'Sollbestand erreicht':'Bereit';yield}
  }
 }
 label(c){return (c.side<0?'L':'R')+String(c.i+1).padStart(2,'0')+'-'+(c.l+1)}

 get moving(){return [...this.docks.flatMap(q=>q.list),this.joining,...this.main,this.turning,this.entry,this.car.held,this.leaving].filter((p,i,l)=>p&&l.indexOf(p)===i)}
 step(dt){
  this.dt=dt;this.time+=dt;for(const p of this.moving)this.settle(p);this.keep();this.angle0=this.angle;const m=this.car;m.z0=m.z;for(const q of this.docks)q.d0=q.d
  if(dt<1e-9)return;this.belts();for(const l of this.lives)l.next();m.v=(m.z-m.z0)/dt
 }
}

// Pallet with cartons as one mesh each: detailed wood for the conveyors, plain wood for the rack, the load
// as a box with the joints of its cartons.
export function palletParts({T,cube,texture,merged}){
 const boards=merged(T,cube,(()=>{const p=[];for(const b of [-.35,0,.35])p.push([0,.0125,b,1.2,.025,.10],[0,.064,b,1.2,.02,.02]);for(const j of [-.527,0,.527]){p.push([j,.107,0,.145,.018,.8]);for(const b of [-.35,0,.35])p.push([j,.061,b,.145,.074,.10])}for(let j=-2;j<=2;j++)p.push([0,.130,j*.165,1.2,.026,.14]);return p})())
 const plain=merged(T,cube,[[0,.132,0,1.2,.024,.8],...[-.35,0,.35].map(b=>[0,.06,b,1.2,.12,.10])])
 // One carton, four of them wide and six layers high on a pallet. The short sides show two, the top 4 x 2.
 const tile=(u,x,y,a,b)=>{const g=u.createLinearGradient(0,y,0,y+b);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(60,40,20,.10)');u.fillStyle=g;u.fillRect(x,y,a,b);u.fillStyle='rgba(70,45,20,.75)';u.fillRect(x,y,3,b);u.fillRect(x,y+b-4,a,4);u.fillStyle='rgba(255,255,255,.55)';u.fillRect(x+4,y+b*.45,a-4,10);u.fillStyle='rgba(30,34,40,.62)';u.fillRect(x+16,y+b*.64,a*.42,9);u.fillRect(x+16,y+b*.74,a*.30,6);u.fillStyle='rgba(255,255,255,.9)';u.fillRect(x+a*.66,y+b*.62,a*.24,b*.24);u.fillStyle='#22272c';for(let q=0;q<7;q++)u.fillRect(x+a*.68+q*3.6,y+b*.65,q%3?1.5:2.4,b*.13)}
 const ground=(u,w,h)=>{u.fillStyle='#f3efe8';u.fillRect(0,0,w,h)}
 const print=texture(512,768,(u,w,h)=>{ground(u,w,h);for(let i=0;i<4;i++)for(let k=0;k<6;k++)tile(u,i*128,k*128,128,128)}),single=texture(128,128,(u,w,h)=>{ground(u,w,h);tile(u,0,0,w,h)})
 const load=new T.BoxGeometry(1,1,1);load.translate(0,.5,0);{const uv=load.attributes.uv;for(let i=0;i<8;i++)uv.setX(i,uv.getX(i)*.5);for(let i=8;i<16;i++)uv.setY(i,uv.getY(i)/3)}
 return {boards,plain,print,single,load}
}
export const tints=[0xd8b184,0xc99b69,0xbccad2,0xb9c6bb,0xe2d8bd,0xd9c09c,0xeeeae0,0xdfba94,0xe6e2d8,0xb08e6e,0xdcc48a,0xd2cfa8,0xa98b74,0xd2a874,0xc3cbb4,0xcf9d7a]
export const tintOf=a=>tints[Math.floor(a/2)]

export function buildChannel(api){
 const {T,store:S,belt,box,tube,glow,group,sign,solid,shadow,floorLine,fence,range,round,cube,rigs,dockParts,palletWood,finish,texture,merged,K,D,W,S:steel,Y,red}=api,sides=[-1,1],grey=0x59636b,blue=0x274f78,amber=0xa86a10,label='#a86a10',{put}=belt
 const z0=chanZ(0)-.55,z1=chanZ(rows-1)+.55,zm=(z0+z1)/2,top=base+levelH*4+.25,far=edge+pitchX*deep
 // ---- Rack: uprights between the channels, two rails per channel, beams at the front and at the back.
 for(const s of sides){
  for(let i=0;i<=rows;i++){const z=z0+i*pitchZ;for(let d=0;d<=deep;d++){const x=aisle+s*(edge-.02+pitchX*d);box(x,top/2,z,.07,top,.09,blue);if(d%4===0)box(x,.008,z,.16,.016,.16,steel)}
   for(const y of [2.1,6.1])for(const d of [1,5]){const x=aisle+s*(edge+pitchX*(d+1));box(x,y,z,.04,3.0,.03,steel,undefined,s*.98)}}
  const xm=aisle+s*(edge+far)/2
  for(let l=0;l<levels;l++){
   const y=levelY(l);for(let i=0;i<rows;i++)for(const e of sides){box(xm,y-.07,chanZ(i)+e*.40,far-edge,.14,.05,0x9aa7af);box(xm,y-.135,chanZ(i)+e*.35,far-edge,.012,.10,0x9aa7af)}
   for(const x of [aisle+s*(edge-.06),aisle+s*(far+.02)])box(x,y-.10,zm,.05,.11,z1-z0,0xd6761c)
   range(40);for(let i=0;i<rows;i++)sign((s<0?'L':'R')+String(i+1).padStart(2,'0')+'-'+(l+1),aisle+s*(edge-.09),y-.10,chanZ(i),.30,.075,undefined,-s*PI/2,'#f3f4f1','#15191f');range(300)
  }
  for(let d=0;d<=deep;d+=2)box(aisle+s*(edge-.02+pitchX*d),top-.05,zm,.06,.08,z1-z0,blue)
  // Netting on the outside, a board on the long side.
  const g=group(aisle+s*(far+.14),0,zm);g.rotation.y=PI/2;fence(0,0,z1-z0,2.2,g)
 }
 box(aisle,8.05,z1+.18,7.2,.62,.07,amber,undefined,0,round);for(const e of sides)sign('PALETTEN-KANALLAGER  ·  1\'024 PLÄTZE',aisle,8.05,z1+.18+e*.04,6.9,.42,undefined,e>0?0:PI,label,'#ffffff')
 box(aisle+far+.24,6.4,zm,.07,.62,7.2,amber,undefined,0,round);sign('PALETTEN-KANALLAGER',aisle+far+.28,6.4,zm,6.6,.42,undefined,PI/2,label,'#ffffff')
 solid(aisle,zm,2*far+.4,z1-z0+.3);shadow(aisle-6,zm,11.4,18.6);shadow(aisle+6,zm,11.4,18.6)
 // Two floor rails, the collector beside them, buffers at both ends.
 for(const s of sides){box(aisle+s*.42,.05,75.9,.07,.10,21.2,steel);box(aisle+s*.42,.10,75.9,.045,.02,21.2,0xd8dde0);for(const z of [65.2,86.6]){box(aisle+s*.42,.24,z,.16,.48,.14,Y);tube(aisle+s*.42,.34,z+(z<70?.12:-.12),.12,.12,.12,K,undefined,0,PI/2)}}
 for(let k=0;k<4;k++)box(aisle-.70,.16+k*.045,75.6,.02,.022,20.4,k%2?0xb5642f:K)

 // ---- Conveyors. half: half the width, along x or along z.
 const conveyor=(along,at,a,b,half,o={})=>{
  const from=Math.min(a,b),to=Math.max(a,b),l=to-from,c=(from+to)/2,bar=(u,h,v,p,q,w,col)=>along?box(at+v,h,u,w,q,p,col):box(u,h,at+v,p,q,w,col)
  for(const s of sides)bar(c,base-.09,s*(half+.02),l,.16,.05,grey);range(46);const step=o.step??.19;for(let j=step/2;j<l;j+=step)tube(along?at:from+j,base-.037,along?from+j:at,.07,2*half,.07,steel,undefined,along?PI/2:0,along?0:PI/2);range(300)
  const n=Math.max(1,Math.round(l/2.2));for(let k=0;k<=n;k++){const j=from+.25+(l-.5)*k/n;for(const s of sides){bar(j,(base-.17)/2,s*(half+.02),.06,base-.17,.06,grey);bar(j,.012,s*(half+.02),.16,.024,.16,D)}}
  if(o.guide)for(const s of sides)bar(c,base+.12,s*(half+.06),l,.05,.03,Y)
  if(o.solid!==false)along?solid(at,c,2*half+.12,l):solid(c,at,l,2*half+.12);along?shadow(at,c,2*half+.8,l+.6):shadow(c,at,l+.6,2*half+.8)
 }
 const chains=(along,at,a,b,offsets)=>{const l=Math.abs(b-a),c=(a+b)/2;for(const e of offsets)along?box(at+e,base-.004,c,.035,.014,l,K):box(c,base-.004,at+e,l,.014,.035,K)}
 conveyor(false,doorsZ[0],dockX,cornerX+.45,.62);conveyor(true,cornerX,doorsZ[0]+.66,crossZ-.66,.42);conveyor(false,crossZ,dockX,turnX-.82,.62)
 for(const z of doorsZ)chains(true,cornerX,z-.6,z+.6,[-.28,0,.28]);box(cornerX+.52,base+.06,doorsZ[0],.05,.34,1.3,Y)
 // Turntable.
 const disc=group(turnX,0,crossZ);tube(turnX,.10,crossZ,1.5,.20,1.5,D);tube(turnX,.23,crossZ,.9,.08,.9,steel);box(0,base-.13,0,1.30,.10,.92,grey,disc);for(const e of sides)box(0,base-.09,e*.47,1.36,.14,.05,amber,disc);range(46);for(let j=-.60;j<=.61;j+=.15)tube(j,base-.037,0,.07,.88,.07,steel,disc,0,PI/2);range(300);solid(turnX,crossZ,1.7,1.7);shadow(turnX,crossZ,2.2,2.2)
 // Both transfer places: fork-like supports, the Orbiter drives in between.
 for(const [x,s] of [[inX,-1],[outX,1]]){for(const e of sides){box(x+s*-.02,base-.07,crossZ+e*.40,1.30,.14,.05,0x9aa7af);for(const q of [-.45,.45]){box(x+q,(base-.14)/2,crossZ+e*.40,.06,base-.14,.06,grey);box(x+q,.012,crossZ+e*.40,.16,.024,.16,D)}}solid(x,crossZ,1.35,1.0);shadow(x,crossZ,1.9,1.5)}
 // Fence around the aisle end with a door and the control cabinet.
 for(const [a,b] of [[turnX+.88,outX-.75]]){const c=(a+b)/2;fence(c,87.15,b-a,2.2);solid(c,87.15,b-a,.1);for(const x of [a,b]){box(x,1.12,87.15,.10,2.24,.10,Y);const g=group(x,0,86.45);g.rotation.y=PI/2;fence(0,0,1.3,2.2,g);solid(x,86.45,.1,1.3)}}
 {const g=group(outX+.95,0,85.4);g.rotation.y=PI/2;fence(0,0,2.5,2.2,g);solid(outX+.95,85.4,.1,2.5)}sign('⚠  LAGERGERÄT, ZUTRITT VERBOTEN',aisle,1.55,87.21,1.5,.24,undefined,0,'#ffd400','#15191f')
 box(-38.6,1.05,85.2,.5,2.1,1.4,0xd9dddd);box(-38.33,1.45,85.2,.012,.24,.34,K);sign('LIFT&RUN',-38.34,1.75,85.2,.9,.16,undefined,PI/2,label,'#ffffff');solid(-38.6,85.2,.6,1.5)

 // ---- Lift&Run: carriage, twin masts, platform, Orbiter.
 const car=group(aisle,0,0),deck=group(0,0,0,car),orb=group(0,0,0,deck)
 for(const s of sides){box(s*.42,.26,0,.16,.24,2.9,amber,car,0,round);for(const e of sides){tube(s*.42,.21,e*1.18,.22,.09,.22,K,car,PI/2,0);box(s*.42,.30,e*1.50,.20,.20,.10,K,car,0,round)}}
 for(const e of sides){box(0,.30,e*1.12,1.05,.22,.34,amber,car,0,round);for(const s of sides)box(s*.30,4.35,e*1.02,.12,7.9,.16,0xd8dcdd,car);box(0,8.32,e*1.02,.78,.12,.18,amber,car);for(let k=0;k<6;k++)box(0,1.4+k*1.25,e*1.02,.50,.05,.05,grey,car,(k%2?1:-1)*.0);tube(0,4.3,e*.93,.03,7.8,.03,K,car)}
 box(0,8.40,0,.16,.10,2.2,amber,car);box(.0,.75,1.55,.80,.90,.30,0xd9dddd,car,0,round);box(.0,.95,1.71,.40,.26,.012,K,car);tube(.30,1.28,1.55,.09,.10,.09,0xff9a1e,car);tube(0,.62,-1.45,.34,.62,.34,0x2b3137,car,0,PI/2);sign('SSI  LIFT&RUN',0,.30,1.30,.8,.12,car,0,label,'#ffffff')
 for(const e of sides){box(0,-.17,e*.72,1.36,.16,.10,amber,deck,0,round);for(const s of sides)box(s*.30,.10,e*.89,.17,.70,.10,grey,deck);box(0,-.07,e*.40,1.30,.13,.05,0x9aa7af,deck)}box(0,-.22,0,1.30,.05,1.4,grey,deck)
 box(0,-.10,0,1.06,.13,.60,0x2b3137,orb,0,round);box(0,-.028,0,1.0,.012,.52,Y,orb);for(const s of sides){box(s*.535,-.10,0,.02,.09,.50,K,orb);glow(s*.548,-.10,.16,.006,.03,.05,0xff3a22,orb);glow(s*.548,-.10,-.16,.006,.03,.05,0x9ff0ff,orb);for(const e of sides)tube(s*.36,-.14,e*.31,.09,.03,.09,0xb5642f,orb,PI/2)}
 shadow(0,0,1.3,3.2,car)

 // ---- WE 18 and WE 19: door, lorry with roller floor, section that slides in.
 const P=dockParts({box,tube,glow,group,rigs,range,round,K,D,S:steel,Y,red}),doors=S.docks.map((q,j)=>{const key='S'+(18+j);P.rollerFloor(key,-1);return {q,door:P.shutter(-1,q.z),move:P.drive(key,-1,reach),section:P.slide(-1,q.z)}})

 // ---- Pallets: the stock is written anew only when something changed.
 const parts=palletParts({T,cube,texture,merged}),card=finish(new T.MeshStandardMaterial({map:parts.print,roughness:.86})),ball=(x,y,z,r)=>new T.Sphere(new T.Vector3(x,y,z),r)
 const field=(m,n,cast,geo,b)=>{const f=belt.field(m,n,cast,geo);f.boundingSphere.copy(b);return f},home=ball(aisle,4,zm,16),way=ball(-66,1.5,80,32)
 const racked=[field(palletWood,1100,true,parts.plain,home),field(card,1100,true,parts.load,home)],moved=[field(palletWood,90,true,parts.boards,way),field(card,90,true,parts.load,way)]
 const full=(f,p,x,y,z,a)=>{put(f[0],x,y,z,1,1,1,0xd9b182,a);if(p.left)put(f[1],x,y+wood,z,1.08,loadH(p.article)*Math.ceil(p.left/4)/6,.70,tintOf(p.article),a)}
 const send=f=>{for(const q of f)q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true};let seen=-1,awake=true
 function view(t,eye,f){
  const near=eye.z>50||eye.x<-76&&eye.z>10;if(near!==awake){awake=near;for(const q of [...racked,...moved,car,disc])q.visible=near}
  for(const d of doors){d.door({door:d.q.door,state:d.q.door>.99?'open':''});const u=(d.q.d0??d.q.d);d.move(u+(d.q.d-u)*f);d.section(d.q.bridge)}if(!near)return
  if(seen!==S.version){seen=S.version;for(const q of racked)q.count=0;for(const c of S.cells)for(const p of c.pallets)full(racked,p,p.x,p.y,p.z,0);send(racked)}
  const mix=(o,k)=>o[k+'0']+(o[k]-o[k+'0'])*f,m=S.car;for(const q of moved)q.count=0;for(const p of S.moving)full(moved,p,mix(p,'x'),mix(p,'y'),mix(p,'z'),mix(p,'a'));send(moved)
  car.position.z=mix(m,'z');deck.position.y=mix(m,'y');orb.position.set(mix(m,'orb'),mix(m,'lift'),0);disc.rotation.y=PI/2-mix(S,'angle')
 }
 return {view,parts,card,full,conveyor,chains,racked,moved,car,at:[aisle,zm]}
}
