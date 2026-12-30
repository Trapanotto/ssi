// Put-to-light wall between the ports of the AutoStore and the packing places. The person at a
// port takes the pieces out of the bin, walks to the lit places and puts them in. A complete
// order lights up green on the back, where a packer empties the place into a carton.
//
// Seven walls of 24 places. Ports 1 to 6 stand opposite walls 1 to 6, port 6 also fills
// wall 7. If a port is closed, the nearest open one takes over its wall, and its person walks to
// another place: from ports 5 and 2 to the two for goods in, from the others to the table of the
// team. A port takes on work once somebody is there or on the way back. Walking pace and
// handling times are assumptions for the demo.
import {mobilePose} from './crew.js'
import {Sorter,buildSorter,panels} from './sorter.js'
import {Spur,buildSpur,joinS} from './spur.js'
import {buildCartons} from './cartons.js'
import {Combine,buildCombine,standX,lidPitch,lidY,lidBase,perPile,grip,place as onWay} from './combine.js'
import {Staff,PackLine,buildPackLine,trail,colours,wrap,toward,deckX,deckY,upperY,emptyZ} from './packline.js'
export const walls=7,cols=6,rows=4,perWall=cols*rows,places=walls*perWall,kept=12
export const pitch=2.9,long=2.4,first=66.55,face=-11.5,back=-12.1,floorY=.42,rowH=.44,colW=long/cols
export const wallOf=s=>Math.floor(s/perWall)
// Counted like a page seen from the ports: from the upper left place to the lower right one.
export const spotOf=s=>{const w=wallOf(s),n=s%perWall;return {w,z:first+w*pitch+long-(n%cols+.5)*colW,y:floorY+(rows-1-Math.floor(n/cols))*rowH}}
// Where people stand: at the port, in front of the wall, behind it and at the belts.
export const homeX=-8.62,frontX=face+.46,rearX=back-.48,beltX=deckX+.64
// Two packers share the wall. lo and hi are the ends of the area each of them walks in.
export const stations=[[0,1,2],[3,4,5,6]].map(walls=>({walls,lo:first+walls[0]*pitch+colW/2,hi:first+walls.at(-1)*pitch+long-colW/2}))
const PI=Math.PI,west=PI/2,east=-PI/2
// The middle of the aisle between ports and wall, and the table of the team at the side of the grid. Around it: where
// somebody stands, and the points that lead there past the others.
export const midX=-9.9,table=[-2.6,85.78]
const around=[[-.78,0],[-.39,.675],[.39,.675,[-2.15,87.2]],[.78,0,[-.95,87.2],[-.85,86.7]]]

export class PutWall extends Staff{
 // ports: the pick ports in the order of the walls, each with its z. stores: the places for goods in, each with the
 // port it lends its person to, and where that person stands.
 constructor(store,ports,stores,tick){
  super();this.store=store;this.ports=ports;this.tick=tick;this.version=0;this.test=0;this.eye=null;this.keep=[];this.passage=null
  this.stats={start:0,put:0,packed:0,cartons:0};let n=0
  this.putters=ports.map((p,q)=>{
   const other=stores.find(s=>s.helps===p.id)??null,[a,b,...via]=other?[]:around[n++%4],to=other?[other.x,other.z,0]:[table[0]+a,table[1]+b,Math.atan2(a,b)],way=this.way(p.z,to,via),on=p.open
   return {...this.person(q,...on?[homeX,p.z,east]:to),port:p,other,way,faces:to[2],s:on?0:way.long,at:on?0:1,back:false,hand:[],lit:[],home:on}
  })
  this.packers=stations.map((s,k)=>({...this.person(k,rearX,(s.lo+s.hi)/2,west),station:s,box:null,order:null,hand:null,lid:false}))
  this.line=new PackLine(tick);this.sorter=new Sorter(tick,this.line)
  this.spur=new Spur(tick,this.line);this.combine=new Combine(store,this.line,tick)
  this.lane=Array(walls).fill(null)
  for(const m of this.putters)m.life=this.serving(m)
  for(const m of this.packers)m.life=this.packing(m)
  this.look()
 }
 // From a port to the other place of its person: down the middle of the aisle, around the corner of the grid and along
 // its side.
 way(z,[x,b],via){return trail([[homeX,z],[midX,z],[midX,86],[-8.4,87.2],...(x>0?[[8.4,87.2]]:[]),...(x>12?[[9.4,87.5],[14.6,87.5]]:[]),...via,[x,b]])}
 // Which port fills which wall. The areas never overlap, so nobody has to pass anybody. 'on' are the places that are
 // open and have somebody, at the ports also somebody who is coming.
 look(){
  for(const m of this.putters){m.port.on=m.port.open&&(m.at===0||m.back);if(m.other)m.other.on=m.other.open&&!m.port.open&&m.at===1}
  const open=this.ports.map((p,q)=>q).filter(q=>this.ports[q].on)
  for(let w=0;w<walls;w++){const q=Math.min(w,this.ports.length-1);this.keep[w]=open.length?this.ports[open.reduce((a,b)=>Math.abs(b-q)<Math.abs(a-q)?b:a)]:null}
 }
 serves(p,slot){return this.keep[wallOf(slot)]===p}
 // A free place for a new order: at the port with the least to do, there in the emptier wall. Orders from two
 // stores lie in the last wall, the others leave them 'kept' places there.
 place(both=false){
  const used=new Set(),count=Array(walls).fill(0),todo=new Map(this.ports.map(p=>[p,0]))
  for(const o of this.store.orders){const w=wallOf(o.slot);used.add(o.slot);count[w]++;const p=this.keep[w]??this.ports[Math.min(w,this.ports.length-1)];todo.set(p,todo.get(p)+o.open)}
  let best=-1,low=Infinity;const own=this.store.orders.reduce((n,o)=>n+(!o.both&&wallOf(o.slot)===walls-1),0)
  for(let w=both?walls-1:0;w<walls;w++)if(count[w]<perWall&&(both||w<walls-1||own<perWall-kept)){const p=this.keep[w]??this.ports[Math.min(w,this.ports.length-1)],v=todo.get(p)*1000+count[w];if(v<low){low=v;best=w}}
  if(best<0)return null
  const free=[];for(let s=best*perWall;s<(best+1)*perWall;s++)if(!used.has(s))free.push(s)
  return free[Math.floor(this.store.rand()*free.length)]
 }
 // Whether 'place' still finds one for an order from this store alone.
 get room(){
  const n=Array(walls).fill(0);let own=0;for(const o of this.store.orders){const w=wallOf(o.slot);n[w]++;if(w===walls-1&&!o.both)own++}
  return n.some((c,w)=>c<perWall&&(w<walls-1||own<perWall-kept))
 }
 at(p){return this.putters.find(m=>m.port===p||m.other===p)}
 // Somebody stands there with empty hands.
 ready(p){const m=this.at(p);return m.other===p?m.at===1:m.home&&!m.hand.length}
 // The pieces of one bin, taken out at the port.
 take(p,lines){const m=this.at(p);for(const {line,n} of lines)m.hand.push({order:line.order,sku:line.sku,n})}

 begin(o,{sku,qty}){o.items.push({sku,n:qty});o.open-=qty;this.stats.start+=qty}

 // ---- People
 *serving(m){
  for(;;){
   if(m.hand.length){yield* this.putting(m);continue}
   // What is on its way to a port is still finished there, the same goes for goods in.
   const to=m.port.open||m.port.tasks.length?0:1
   if(m.at===to||m.at===1&&m.other?.tasks.length){m.state=!m.at?'Bereit':m.other?'Lagert ein':'Steht bereit';this.rest(m)}else this.change(m,to)
   yield
  }
 }
 // One step to the other place (1) or back to the port (0). One person at a time is on the move, so nobody meets anybody.
 // In the aisle every part belongs to one person, and whoever fills this wall comes first.
 change(m,to){
  if(this.passage&&this.passage!==m)return this.rest(m)
  const {way}=m,end=to*way.long,d=Math.sign(end-m.s)||1,part=s=>{const [x,z]=way.at(s);return x>-9||z>86.6?-1:Math.max(0,Math.min(walls-1,Math.round((z-first-long/2)/pitch)))};let stop=end
  Object.assign(m,{at:null,home:false,back:!to,state:to?'Geht vom Port weg':'Geht zum Port'});this.passage=m
  const mine=new Set([-.5,-.2,.1].map(u=>part(m.s+d*u)));for(let k=4;k<18;k++){const s=(Math.round(m.s*10)+d*k)/10,w=part(s);if(w>=0&&this.lane[w]&&this.lane[w]!==m){stop=d>0?Math.max(m.s,s-.7):Math.min(m.s,s+.7);break}mine.add(w)}
  this.lane=this.lane.map((q,w)=>mine.has(w)?m:q===m?null:q)
  if(!this.pace(m,way,stop,stop!==end?m.a:to?m.faces:east)||stop!==end)return
  this.lane=this.lane.map(q=>q===m?null:q);this.passage=null;Object.assign(m,{at:to,home:!to,back:false})
 }
 // Between port and wall. Past somebody who stands at a port in between, the way leads along the middle of the aisle.
 *cross(m,x,z,look){
  if(!this.putters.some(q=>q!==m&&q.x>-9&&(q.z-m.z)*(q.z-z)<0))return yield* this.go(m,x,z,look)
  const up=Math.sign(z-m.z),near=x=>x>-9?.4:.9,way=trail([[m.x,m.z],[midX,m.z+up*near(m.x)],[midX,z-up*near(x)],[x,z]]);m.s=0;while(!this.pace(m,way,way.long,look))yield;m.s=0
 }
 *putting(m){
  m.home=false;m.lit=m.hand.slice()
  // The walls on the way are taken all at once and given back all at once.
  const own=Math.min(m.id,walls-1),set=m.hand.map(h=>wallOf(h.order.slot)),lo=Math.min(own,...set),hi=Math.max(own,...set)
  m.state='Wartet auf freien Weg';while(this.lane.slice(lo,hi+1).some(q=>q&&q!==m))yield
  for(let w=lo;w<=hi;w++)this.lane[w]=m
  m.state='Legt ein'
  while(m.hand.length){
   const h=m.hand.reduce((a,b)=>Math.abs(spotOf(b.order.slot).z-m.z)<Math.abs(spotOf(a.order.slot).z-m.z)?b:a),s=spotOf(h.order.slot);m.now=h
   yield* this.cross(m,frontX,s.z,west);yield* this.stretch(m,1,s.y+.17,.45);yield* this.wait(m,.2+.2*h.n)
   m.hand.splice(m.hand.indexOf(h),1);m.lit.splice(m.lit.indexOf(h),1);this.put(h);m.now=null
   yield* this.stretch(m,0,1.1,.4)
  }
  m.state='Zurück zum Port';yield* this.cross(m,homeX,m.port.z,east)
  for(let w=lo;w<=hi;w++)this.lane[w]=null
  m.home=true
 }
 put({order:o,sku,n}){
  o.items.push({sku,n});o.open-=n;this.stats.put+=n;this.version++
  if(!o.open){const s=this.store;o.clear=s.time;s.stats.orders++;s.stats.lead+=s.time-o.start}
 }
 *packing(m){
  const s=m.station,L=this.line
  for(;;){
   const f=m.id&&this.combine.job();if(f){yield* this.joining(m,f);continue}
   const o=this.store.orders.filter(o=>!o.open&&!o.packer&&!o.both&&s.walls.includes(wallOf(o.slot))).sort((a,b)=>a.clear-b.clear)[0]
   if(!o){m.state='Bereit';this.rest(m);yield;continue}
   const at=spotOf(o.slot),c=L.claim(m,at.z,s.lo,Math.min(s.hi,emptyZ-.4));if(!c){m.state='Wartet auf leeren Karton';this.rest(m);yield;continue}
   o.packer=m;m.order=o
   m.state='Nimmt leeren Karton';yield* this.go(m,beltX,L.emptyAt(c)[1],west);yield* this.stretch(m,1,upperY+.13,.45);yield* this.wait(m,.15);L.lift(c);m.box={items:[],order:o.id};yield* this.stretch(m,.2,1.12,.4)
   m.state='Leert Fach '+(o.slot+1);yield* this.go(m,rearX,at.z,east);yield* this.stretch(m,.7,Math.max(.62,Math.min(1.45,at.y+.02)),.45)
   yield* this.wait(m,.6+.45*o.items.reduce((n,q)=>n+q.n,0))
   m.box.items=o.items;o.items=[];this.store.orders.splice(this.store.orders.indexOf(o),1);this.version++;yield* this.stretch(m,.2,1.0,.4)
   m.state='Stellt Karton auf das Band';yield* this.go(m,beltX,at.z,west);yield* L.room(m,at.z);yield* this.stretch(m,1,deckY+.13,.45)
   this.stats.packed+=m.box.items.reduce((n,q)=>n+q.n,0);this.stats.cartons++;L.lay(at.z,m.box);m.box=null;m.order=null;yield* this.stretch(m,0,1.1,.35)
  }
 }
 // The other half for a carton from the main hall: pieces out of the place, into the carton, lid on.
 *joining(m,c){
  const J=this.combine,o=c.both,at=spotOf(o.slot),z=onWay(c.s,0)[2],n=o.items.reduce((n,q)=>n+q.n,0);o.packer=c.user=m;m.order=o;J.begin(c)
  m.state='Leert Fach '+(o.slot+1);yield* this.go(m,rearX,at.z,east);yield* this.stretch(m,.7,Math.max(.62,Math.min(1.45,at.y+.02)),.45);yield* this.wait(m,.6+.45*n)
  m.hand=o.items;o.items=[];this.store.orders.splice(this.store.orders.indexOf(o),1);this.version++;yield* this.stretch(m,.2,1.12,.4)
  m.state='Legt in den Karton aus Flexi';yield* this.go(m,standX,z,west);yield* this.stretch(m,1,1.16,.45);yield* this.wait(m,.4+.35*n)
  this.stats.packed+=J.end(c,m.hand);this.stats.cartons++;m.hand=null;yield* this.stretch(m,.2,1.2,.35)
  while(!J.lids){m.state='Wartet auf Deckel';this.rest(m);yield}
  m.state='Setzt den Deckel auf';yield* this.go(m,standX,J.pileAt(),west);yield* this.stretch(m,1,lidY+((J.lids-1)%perPile)*lidPitch-lidBase+grip,.45);yield* this.wait(m,.2);J.lids--;m.lid=true;yield* this.stretch(m,.3,1.3,.4)
  yield* this.go(m,standX,z,west);yield* this.stretch(m,1,deckY+grip,.5);yield* this.wait(m,.5);m.lid=false;c.shut=true;yield* this.stretch(m,0,1.1,.4);c.user=null;m.order=null
 }
 step(){
  this.look();this.test=Math.max(0,this.test-this.tick);this.line.eye=this.sorter.eye=this.eye
  for(const m of [...this.putters,...this.packers]){m.x0=m.x;m.z0=m.z;m.a0=m.a;m.life.next()}
  this.spur.step();this.combine.step();this.line.step();this.sorter.step()
 }
}

// ---- Drawing
export {colours}
export function buildPutWall(api){
 const {T,scene,store,box,tube,group,sign,solid,shadow,range,round,cube,emit,paperMat,employee,texture,plane,finish,K,D,S}=api
 const M=store.wall,sides=[-1,1],teal=0x148577,grey=0x59636b,pale=0xe3e6e6,mid=(face+back)/2,deep=face-back,clamp=u=>Math.max(0,Math.min(1,u)),ramp=(u,a,b)=>{u=clamp((u-a)/(b-a));return u*u*(3-2*u)}
 // ---- Frames: uprights, five boards, dividers and the light strip at the edge of every place.
 for(let w=0;w<walls;w++){
  const z=first+w*pitch+long/2,H=floorY+rows*rowH
  for(const s of sides)for(const x of [face-.03,back+.03]){box(x,H/2+.03,z+s*(long/2-.02),.05,H+.06,.04,grey);box(x,.012,z+s*(long/2-.02),.13,.024,.12,D)}
  for(let r=0;r<=rows;r++){box(mid,floorY+r*rowH-.012,z,deep-.02,.022,long-.05,pale);for(const x of [face,back])box(x,floorY+r*rowH-.03,z,.022,.062,long,r<rows?0x20272c:teal)}
  for(let c=1;c<cols;c++)box(mid,floorY+rows*rowH/2,first+w*pitch+c*colW,deep-.05,rows*rowH-.03,.008,0xc3c9cc)
  for(const s of sides)box(mid,floorY+rows*rowH/2,z+s*(long/2-.045),deep-.05,rows*rowH-.03,.008,0xc3c9cc)
  box(mid,.20,z,.05,.05,long-.06,grey);box(mid,H+.20,z,.06,.34,long,teal)
  sign('WAND '+(w+1),mid+.036,H+.20,z+.42,1.1,.26,undefined,PI/2,'#148577','#ffffff');sign('WAND '+(w+1),mid-.036,H+.20,z,1.1,.26,undefined,-PI/2,'#148577','#ffffff')
  solid(mid,z,deep,long);shadow(mid,z,deep+.9,long+.8)
  // The gap to the next wall is closed, cables run behind it.
  if(w<walls-1){const g=z+pitch/2;box(mid,1.0,g,.03,1.9,pitch-long-.02,0xc9ced1);box(mid+.03,1.95,g,.06,.05,pitch-long,D);solid(mid,g,.1,pitch-long)}
 }
 // Numbers of all places, front and back, in one mesh.
 {
  const across=14,down=12,atlas=texture(1008,480,(u,a,b)=>{u.fillStyle='#20272c';u.fillRect(0,0,a,b);u.fillStyle='#dfe8ea';u.font='bold 31px Arial';u.textAlign='center';u.textBaseline='middle';for(let s=0;s<places;s++)u.fillText(String(s+1).padStart(3,'0'),(s%across+.5)*72,(Math.floor(s/across)+.54)*40)})
  const pos=[],uv=[],nor=[],idx=[]
  for(let s=0;s<places;s++)for(const f of sides){
   const q=spotOf(s),x=f>0?face+.0125:back-.0125,o=pos.length/3,u=s%across/across,v=1-Math.floor(s/across)/down,y=q.y-.03,z=q.z+f*.125
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x,y+b*.024,z-f*a*.043);nor.push(f,0,0);uv.push(u+(a+1)/2/across,v-(1-b)/2/down)}
   idx.push(o,o+1,o+2,o,o+2,o+3)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const m=new T.Mesh(g,finish(new T.MeshStandardMaterial({map:atlas,roughness:.5})));scene.add(m)
 }
 // ---- Things that change: pieces, lights and cartons as instances.
 // Cartons from the main hall: on the spur, on the belt and the ring, in the standing cages.
 const {set,tray,lid}=buildCartons(api),bigs={spur:set(32,new T.Sphere(new T.Vector3(24.4,3.8,56.6),12)),live:set(200,new T.Sphere(new T.Vector3(32,2,75),56)),still:set(1560,new T.Sphere(new T.Vector3(60,1.5,76),32))}
 const spur=buildSpur({...api,M:M.spur,bigs})
 const belt=buildPackLine({...api,M:M.line,bigs}),{put,pieces,cluster}=belt,stock=belt.field(paperMat,places*12,true),lamps=belt.field(emit,places*2,false),sent=f=>{f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=true}
 const sorter=buildSorter({...api,M:M.sorter,belt,bigs,joint:joinS})
 const combine=buildCombine({...api,M:M.combine,belt,bigs,tray,lid})
 // Goods in lies on the other side of the grid, for its carton and the pieces in hand too the fields count as seen.
 for(const f of [belt.opens,belt.loose])f.boundingSphere.set(new T.Vector3(-3,2,78),25)
 const supply=[0,1].map(k=>({items:[{sku:{id:3+k*2},n:4},{sku:{id:k},n:5}],shut:false}))
 // Which port fills a wall changes with the staff: a small display beside the name.
 const names=['–',...M.ports.map(p=>'PORT '+p.id.slice(1))],atlas=texture(256,64*names.length,(u,a,b)=>{u.fillStyle='#14202a';u.fillRect(0,0,a,b);u.fillStyle='#ffd400';u.font='bold 44px Arial';u.textAlign='center';u.textBaseline='middle';names.forEach((n,k)=>u.fillText(n,a/2,k*64+34))}),served=panels({T,scene},new T.Sphere(new T.Vector3(mid,2.4,76),11),walls,atlas,new T.MeshBasicMaterial({map:atlas}));let ports=''
 function plates(){const now=M.keep.map(p=>M.ports.indexOf(p)+1);if(now.join()===ports)return;ports=now.join();served.clear();now.forEach((k,w)=>served.add(mid+.0375,floorY+rows*rowH+.20,first+w*pitch+long/2-.66,.88,.22,PI/2,0,k*64,256,64))}
 // ---- The table of the team, and on the column beside it the board of the shift.
 const board=texture(320,448,()=>{});box(-.352,1.86,88,.034,.92,.66,K,undefined,0,round);plane(board,-.3705,1.86,88,.62,.868,undefined,-PI/2);let told=''
 function tell(){
  const on=k=>store.ports.filter(p=>p.kind===k&&p.on).length,rows=[['Ports besetzt',on('pick')+' / '+M.ports.length],['Einlagerung',on('fill')+' / 2'],['Aufträge in der Wand',store.orders.length],['Aufträge fertig',store.stats.orders],['Rückstand',store.late]],key=rows.join();if(key===told)return;told=key
  const u=board.image.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,320,448);u.fillStyle='#ffdf00';u.fillRect(0,0,320,58);u.fillStyle='#15191f';u.font='bold 32px Arial';u.fillText('SCHICHTTAFEL',18,41)
  rows.forEach(([n,v],k)=>{const y=74+k*74;u.fillStyle='#1b3546';u.fillRect(12,y,296,64);u.font='20px Arial';u.fillStyle='#b0cbd8';u.fillText(n,24,y+25);u.font='bold 28px Arial';u.fillStyle=k===4&&v>9?'#ffb84d':'#fff';u.fillText(String(v),24,y+55)});board.needsUpdate=true
 }
 {const [x,z]=table;tube(x,1.09,z,.80,.035,.80,0xd7c3a0);tube(x,.55,z,.07,1.06,.07,S);tube(x,.015,z,.52,.03,.52,D);solid(x,z,.62,.62);shadow(x,z,1.7,1.7)
  range(40);for(const [a,b,c] of [[.20,.12,0xf1f0ea],[-.16,.20,0x2f6b9b],[-.10,-.22,0xc7452f]]){tube(x+a,1.155,z+b,.078,.095,.078,c);tube(x+a,1.199,z+b,.062,.010,.062,0x2c1a10)}box(x+.12,1.112,z-.16,.21,.008,.30,0xf4f3ee,undefined,0,cube,undefined,0,.3);range(300)}
 let version=-1
 function fill(){
  if(version===M.version)return;version=M.version;stock.count=0
  // From the middle of the place outwards, two layers of six.
  for(const o of store.orders){const s=spotOf(o.slot);pieces(o.items).slice(0,12).forEach((c,k)=>{const h=.105+.012*(k*7%3);put(stock,face-.18-.25*(Math.floor(k/3)%2),s.y+.002+Math.floor(k/6)*.13+h/2,s.z+[0,-.118,.118][k%3],.20,h,.104,c)})}
  sent(stock)
 }
 // ---- One screen per packer above the belts.
 const desks=stations.map((q,k)=>{
  const z=(q.lo+q.hi)/2,x=deckX-.42,screen=texture(384,216,()=>{});box(x,1.02,z,.05,2.04,.05,grey);box(x+.03,1.88,z,.05,.36,.60,K,undefined,0,round);plane(screen,x+.0565,1.88,z,.55,.31,undefined,PI/2)
  sign('PACKER '+(k+1),x+.03,2.16,z,.62,.13,undefined,PI/2,'#148577','#ffffff');return {s:q,k,screen,z,key:''}
 })
 // Lamp test at the south end.
 const px=mid,pz=first+(walls-1)*pitch+long+.03;box(px,1.25,pz,.30,.42,.05,0x3a4248,undefined,0,round);sign('LAMPENTEST',px,1.40,pz+.028,.24,.05,undefined,0,'#148577','#ffffff');tube(px,1.20,pz+.03,.07,.03,.07,0x2f9f5f,undefined,0,PI/2)
 // ---- People
 const man=(id,look)=>{const g=group(),pose=mobilePose(employee(g,look,undefined,true),false);shadow(0,0,.9,.8,g);return {g,pose,busy:0,turn:0,id}}
 const putters=M.putters.map((m,q)=>({m,...man(q,q+3)})),packers=M.packers.map((m,q)=>({m,...man(q+6,[9,1][q])}))
 const digits=[1,2,3,4,5,6].map(n=>texture(64,64,(u,a,b)=>{u.fillStyle='#241503';u.fillRect(0,0,a,b);u.fillStyle='#ffc04a';u.font='bold 58px Arial';u.textAlign='center';u.textBaseline='middle';u.fillText(String(n),a/2,b*.55)}))
 const counts=M.putters.map(()=>Array.from({length:6},()=>{const p=plane(digits[0],face+.0135,1,70,.052,.052,undefined,PI/2);p.visible=false;return p}))
 function write(d){
  const m=M.packers[d.k],o=m.order,ready=store.orders.filter(o=>!o.open&&!o.packer&&!o.both&&d.s.walls.includes(wallOf(o.slot))).length,key=[o?.id,ready,m.state].join();if(key===d.key)return;d.key=key
  const u=d.screen.image.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,384,216);u.fillStyle='#148577';u.fillRect(0,0,384,40);u.fillStyle='#fff';u.font='bold 24px Arial';u.fillText('Packer '+(d.k+1)+'  ·  Wand '+(d.s.walls[0]+1)+' bis '+(d.s.walls.at(-1)+1),14,28)
  if(o){u.font='18px Arial';u.fillStyle='#a9c4d2';u.fillText('Auftrag',14,72);u.fillText('Fach',250,72);u.font='bold 34px Arial';u.fillStyle='#fff';u.fillText(o.id,14,108);u.fillStyle='#7dffb0';u.fillText(String(o.slot+1),250,108);u.font='18px Arial';u.fillStyle='#d7e4ea';u.fillText(o.lines.reduce((n,l)=>n+l.qty,0)+' Teile, '+o.lines.length+' Artikel',14,142);if(o.both)u.fillText('In den Karton '+o.both,14,170)}
  else{u.font='22px Arial';u.fillStyle='#a9c4d2';u.fillText(m.state,14,104)}
  u.font='16px Arial';u.fillStyle='#61e8c9';u.fillText('Fertig zum Leeren  '+ready,14,206);d.screen.needsUpdate=true
 }
 let awake=true,clock=0
 function view(t,eye){
  const near=eye.z>56||Math.hypot(eye.x-mid,eye.z-76)<34,dt=Math.max(0,Math.min(.1,t-clock));clock=t;spur.view(clamp(store.real/M.tick),near);combine.begin()
  if(near!==awake){awake=near;stock.visible=lamps.visible=near;belt.show(near);sorter.show(near);bigs.live.show(near);bigs.still.show(near);for(const q of [...putters,...packers])q.g.visible=near;served.mesh.visible=near;if(!near)for(const l of counts)for(const p of l)p.visible=false}
  if(!near){combine.end();return}
  fill();plates();if(Math.hypot(eye.x+.4,eye.z-88)<22)tell();lamps.count=0;belt.begin();bigs.live.begin()
  const f=clamp(store.real/M.tick),way=(m,q)=>{q.g.position.set(m.x0+(m.x-m.x0)*f,0,m.z0+(m.z-m.z0)*f);q.g.rotation.y=m.a0+wrap(m.a-m.a0)*f;return [q.g.position.x,q.g.position.z,q.g.rotation.y]}
  // Lights: amber with the number of pieces on the side of the ports, green behind.
  const lamp=(s,front,c)=>{const q=spotOf(s);put(lamps,front?face+.006:back-.006,q.y-.03,q.z+(front?-.03:.03),.020,.036,.14,c)}
  if(M.test>0)for(let s=0;s<places;s++){lamp(s,true,0xffa21a);lamp(s,false,0x2dff7a)}
  else for(const o of store.orders)if(!o.open)lamp(o.slot,false,o.both?(o.packer||M.combine.waits(o))&&t%.6<.3?0x123a6a:0x3f9cff:o.packer&&t%.6<.3?0x0a5a2a:0x2dff7a)
  M.putters.forEach((m,k)=>counts[k].forEach((p,j)=>{const h=m.lit[j];p.visible=!!h;if(!h)return;const q=spotOf(h.order.slot);if(!M.test)lamp(h.order.slot,true,h.order.both?0x3f9cff:0xffa21a);p.position.set(face+.0135,q.y-.03,q.z-.145);const d=digits[Math.min(6,h.n)-1];if(p.material.map!==d){p.material.map=d}}))
  for(const q of putters){
   const {m}=q,[x,z,to]=way(m,q),p=m.port,b=p.work,left=b&&p.left>0&&m.home&&!m.hand.length?p.left:0,whole=left?2.2+1.6*b.task.lines.length:1,past=left?whole-left:0
   // Goods in, four times for each bin: take pieces from the carton on the right, turn, put them into the bin.
   const job=m.at===1&&m.other?.work&&m.other.left>0?m.other:null,u=job?1-job.left/3.5%1:0,over=ramp(u,.24,.44)-ramp(u,.76,1)
   q.turn+=((job?1-over:0)-q.turn)*Math.min(1,dt*12);const a=to-1.25*q.turn;q.g.rotation.y=a
   const got=job?u>.12&&u<.60?[{sku:job.work.sku,n:1}]:[]:left?b.task.lines.slice(0,Math.max(0,Math.floor((past-.6)/1.6))).map(({line,n})=>({sku:line.sku,n})):m.hand
   q.busy=toward(q.busy,job||left||m.hand.length||m.reach>.02?1:0,dt*5)
   const low=job?Math.sin(PI*clamp(over>.5?(u-.44)/.32:u<.5?u/.24:0)):left?Math.sin(PI*clamp((past-.3)%1.6/1.4)):0,far=job?.46+low*(.10+.14*q.turn):left?.46+.08*low:.32+.30*m.reach,y=job?1.22-.10*q.turn-low*(.18+.12*q.turn):left?1.20-.17*low:m.y
   q.pose.life=t+q.id*3;q.pose.loose=1-q.busy;q.pose.glance=1-.8*q.busy;q.pose.bend=job?low*(.16+.18*q.turn):left?.20*low:clamp((.95-y)*1.2)*m.reach
   q.pose(0,-far,y,.10,m.step,m.stride,0)
   if(got.length)cluster(got,x-Math.sin(a)*(far+.03),y-.05,z-Math.cos(a)*(far+.03),a,false)
  }
  M.putters.forEach(m=>{const s=m.other;if(s)belt.carton(s.x+.98,.56,s.z-.06,0,supply[s.id==='E1'?0:1])})
  packers.forEach((q,k)=>{
   const {m}=q,[x,z,a]=way(m,q),d=desks[k],bx=m.box,far=.40+(m.far-.40)*m.reach;q.busy=toward(q.busy,bx||m.hand||m.lid||m.reach>.02?1:0,dt*5)
   q.pose.life=t+q.id*3;q.pose.loose=1-q.busy;q.pose.glance=1-.8*q.busy;q.pose.bend=clamp((.95-m.y)*1.1)*m.reach;q.pose(0,-far,m.y,.17,m.step,m.stride,0)
   if(bx)belt.carton(x-Math.sin(a)*far,m.y-.13,z-Math.cos(a)*far,a,bx,k)
   if(m.hand)cluster(m.hand,x-Math.sin(a)*(far+.03),m.y-.05,z-Math.cos(a)*(far+.03),a,false)
   if(m.lid)combine.lid(x-Math.sin(a)*far,m.y-grip,z-Math.cos(a)*far,a)
   if(Math.hypot(eye.x-deckX,eye.z-d.z)<26)write(d)
  })
  combine.view();belt.view(t,dt,f,eye);belt.end();sorter.view(t,dt,f,eye);bigs.live.end();combine.end();sent(lamps)
 }
 view(0,{x:mid,y:2,z:76})
 const people=[...M.putters,...M.packers,M.line.operator]
 return {wall:M,belt,sorter,spur,combine,bigs,view,at:[mid,first+(walls*pitch-pitch+long)/2],panel:[px,pz+.1],stock,lamps,desks,blocked:(x,z)=>people.some(m=>Math.hypot(x-m.x,z-m.z)<.42)||sorter.blocked(x,z)}
}
