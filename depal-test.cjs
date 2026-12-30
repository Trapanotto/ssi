// Channel store and case picking: no pallet and no carton is lost, nothing stands in anything else, the robots
// keep up with the tote conveyor, and no pallet ever waits on the belt for a place that is not free.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * as C from './channel.js';export * as D from './depal.js';export * as T from './totes.js';export {solve} from './palletizer.js';export {Tours} from './tours.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {C,D,T,solve,Tours}=load(),dt=.05,PI=Math.PI
// ---- Site
{
 assert.equal(C.rows*2*C.levels*C.deep,1024);assert(C.chanZ(0)-.4>65.5&&C.chanZ(15)+.4<C.crossZ-.6,'rack too long');assert(C.cellX(-1,7)-.6>-53.4&&C.cellX(1,7)+.6<-30.6)
 for(const r of D.robots)for(const p of D.places)if(D.robots[p.robot]===r)for(const [u,w] of D.pairs)for(const h of [C.base,2.4]){const d=Math.hypot(p.x+u-r.x,p.z+w-r.z),q=solve(d,h+D.rise);assert(Math.hypot(d-.17-q.elbow[0],h+D.rise-q.elbow[1])-1.6<.02,'out of reach '+d)}
 // Buffer places across the belt: neighbours and pallets that pass on the belt keep ten centimetres and more.
 for(const p of D.places){assert(Math.min(Math.abs(D.waitZ-C.beltZ),Math.abs(p.z-C.beltZ))-.8>.0999&&p.x-.6>-56&&p.x+.6<D.holdX-1.2);for(const o of D.places)if(o!==p)assert(Math.abs(o.x-p.x)>1.4)}
 for(let s=0;s<D.total;s+=.1){const a=D.where(s),b=D.where(Math.min(D.total,s+.1));assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.1001)}
}
const half=p=>{const c=Math.abs(Math.cos(p.a)),s=Math.abs(Math.sin(p.a));return [.6*c+.4*s,.6*s+.4*c]}
function run(hours,each,rough){
 const line=new T.ToteLine(dt,1150),q=new D.CasePick(line),S=q.store,n=Math.round(hours*3600/dt),sold={...q.stats},was={...S.stats},sorted=line.stats.sorted,most={buffer:0,belt:0,front:0};let stock0=S.stock,orb=0,front=0
 const here=()=>new Set([...q.pallets,S.leaving].filter(Boolean)).size,had=here()
 for(let i=0;i<n;i++){
  each?.(i*dt,q,line);const known=new Set([...q.totes,...S.moving,...q.pallets]);line.step()
  for(const p of [...q.totes,...S.moving,...q.pallets])if(known.has(p)){const d=Math.hypot(p.x-p.x0,p.y-p.y0,p.z-p.z0);assert(d<3.4*dt,'jumps '+d.toFixed(3)+' at '+[p.x,p.y,p.z].map(v=>v.toFixed(2)))}
  for(const m of q.arms)if(m.load&&m.state==='Legt in Behälter'&&m.h<1.15&&Math.abs(m.x)<.05){const t=q.totes.find(t=>t.robot===m.k&&t.taken&&!t.full);assert(t&&t.s>=D.stopS[m.k]-1e-6,'lowers a carton beside the tote')}
  for(const m of q.arms)assert(Math.hypot(m.x-m.x0,m.z-m.z0,m.h-m.h0)<4.3*dt,'robot jumps '+[m.k,m.state,m.x0,m.z0,m.h0,m.x,m.z,m.h].map(v=>v.toFixed?.(2)??v))
  // The first pallet on the belt never waits longer than the porter needs for the work at hand.
  if(line.dt)front=q.belt[0]?.s>=q.holdS-1e-6?front+dt:0;most.front=Math.max(most.front,front);assert(front<75,'the belt is blocked for class '+q.belt[0]?.kind+', places '+q.places.map(p=>p.state+(p.next?' +1':'')))
  if(i%(rough?120:16)===0)check();if(i%200===0)books()
 }
 function check(){
  const l=[...S.moving,...q.pallets].filter(p=>p.y<1);for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=Math.abs(a.x-b.x);if(dx>1.4||a===b)continue;const [u,v]=half(a),[s,t]=half(b);assert(dx>u+s-.004||Math.abs(a.z-b.z)>v+t-.004,'pallets in each other at '+[a.x,a.z,a.a,b.x,b.z,b.a].map(v=>v.toFixed(2)))}
  q.totes.forEach((t,i)=>{if(!i)return;const o=q.totes[i-1];assert(Math.abs(t.x-o.x)>.395||Math.abs(t.z-o.z)>.595||Math.abs(t.y-o.y)>.33,'totes in each other '+[t.x,t.y,t.z,o.x,o.y,o.z].map(v=>v.toFixed(2)))})
  // The Orbiter only leaves the aisle where the machine stands still.
  const m=S.car;if(Math.abs(m.orb)>.16)assert(Math.abs(m.z-m.z0)<1e-9&&Math.abs(m.y-m.y0)<1e-9,'travels with the Orbiter out');orb=Math.max(orb,Math.abs(m.orb));assert(m.z>65.6+1.4&&m.z<85.01)
  // Loads of both robots stay apart and above the pallets.
  const [a,b]=q.arms.map((m,k)=>[D.robots[k].x+m.x,D.robots[k].z+m.z]);assert(Math.hypot(a[0]-b[0],a[1]-b[1])>.75,'robots touch')
  for(const m of q.arms)if(m.load){const {x,z,y}=m.load;for(const p of q.places)if(p.pallet&&Math.abs(x-p.pallet.x)<.7&&Math.abs(z-p.pallet.z)<.5)assert(y>C.base+C.wood+(D.layerOf(p.pallet.left)+(D.pairs.length*0))*C.articles[p.pallet.article].h-.02,'load in the pallet')}
  // Of each class one pallet at most is on its way, and only while its buffer place is free. Across the belt the
  // chains carry it, along the belt the rollers.
  for(const p of q.places){const way=S.calls.filter(c=>c.kind===p.k).length+[S.leaving,...q.belt,q.moving?.fetched?q.moving:null].filter(b=>b?.kind===p.k).length;assert(way<=1&&!(way&&p.next),'two pallets on the way for place '+p.k);assert(!way||p.called,'nobody has called it');if(p.next)assert(p.next!==p.pallet&&C.articles[p.next.article].kind===p.k&&p.next.left===C.units)}
  for(const p of [q.moving,q.going])if(p&&Math.abs(p.z-p.z0)>1e-9){const c=q.places.find(c=>Math.abs(c.x-p.x)<1e-6);assert(c&&c.up===1&&Math.abs(p.y-C.base-D.step)<1e-9,'dragged over the rollers')}else if(p&&Math.abs(p.x-p.x0)>1e-9)assert(Math.abs(p.y-C.base)<1e-9,'rolls on the chains')
  most.buffer=Math.max(most.buffer,line.stored);most.belt=Math.max(most.belt,q.belt.length)
 }
 function books(){
  for(const c of S.cells){assert(c.pallets.length+c.booked<=C.deep);assert(c.pallets.every(p=>p.article===c.article),'two articles in a channel');c.pallets.forEach((p,d)=>assert(Math.abs(p.x-C.cellX(c.side,7-d))<1e-6&&Math.abs(p.z-c.z)<1e-6&&Math.abs(p.y-c.y)<1e-6,'pallet beside its place'))}
  assert.equal(S.stock,stock0+S.stats.stored-was.stored-(S.stats.retrieved-was.retrieved)-(S.car.held&&S.car.state.startsWith('Fährt zur Abgabe')||S.car.held&&S.car.state==='Gibt ab'||S.car.held&&S.car.state.startsWith('Lagert aus')?1:0),'pallet lost')
  assert.equal(here(),had+S.stats.retrieved-was.retrieved-(q.stats.empties-sold.empties),'pallet lost between store and robots')
  for(const t of q.totes){if(t.full)assert(t.goods);else assert(!t.goods||t.taken);assert(t.s<=D.stopS[t.robot]+.05||t.full,'empty tote passes its robot')}
  for(const p of q.places)assert(p.left>=0&&(!p.pallet||p.pallet.left>=0));for(const l of line.lanes)for(const t of l)if(t.goods)assert.equal(C.articles[t.goods.article].kind,t.rank,'wrong class')
 }
 return {q,line,S,most,orb,d:Object.fromEntries(Object.keys(sold).map(k=>[k,q.stats[k]-sold[k]])),e:Object.fromEntries(Object.keys(was).map(k=>[k,S.stats[k]-was[k]])),sorted:line.stats.sorted-sorted}
}
const parts={
 normal(){const {d,e,sorted,most,S,q}=run(1.5);assert(sorted>690,'only '+sorted+' totes '+JSON.stringify([d,e,q.arms.map(m=>m.state),q.places.map(p=>[p.state,p.left]),q.belt.length,S.car.state]));assert(most.buffer<=20);assert(d.cartons>1350&&e.retrieved>=28&&e.stored>=20,JSON.stringify([d,e]));console.log(`Case picking normal OK: ${sorted} totes sorted in 1.5 h, ${d.cartons} cartons, ${e.retrieved} pallets out, ${e.stored} in, ${e.lorries} lorries, stock ${S.stock}, at most ${most.buffer} of 20 buffer places`)},
 // The conveyor behind is blocked for a while: totes queue up to the destacker, afterwards all goes on.
 jam(){let queue=0;const {sorted}=run(1.25,(t,q,line)=>{line.receive=t%1500<500?()=>false:T.ToteLine.prototype.receive;queue=Math.max(queue,q.totes.length)});assert(queue>40,'queue '+queue);assert(sorted>430,'sorted '+sorted);console.log(`Case picking jam OK: up to ${queue} totes wait, ${sorted} sorted`)},
 halt(){let stood=0,held=null;const {sorted}=run(1,(t,q,line)=>{line.halt=t%113>85;if(t%113>88){const w=JSON.stringify([q.totes.map(t=>[t.s]),q.arms.map(m=>[m.x,m.z,m.h]),q.store.car.z,q.store.car.orb,q.pallets.map(p=>[p.x,p.z])]);if(held)assert.equal(w,held,'something moves');else stood++;held=w}else held=null});assert(stood>25&&sorted>250);console.log(`Case picking stop OK: stands still ${stood} times and goes on`)},
 // Robot 1 fails for ten minutes at a time: the totes queue back to the destacker, and no two of them touch.
 fault(){let back=99;const {sorted}=run(1,(t,q)=>{q.arms[0].fault=t%1500<600;if(q.arms[0].fault)for(const a of q.totes)if(a.v<.01&&!a.full)back=Math.min(back,a.s)});assert(back<2,'queue ends at '+back);assert(sorted>200,'sorted '+sorted);console.log(`Case picking robot failure OK: totes wait back to metre ${back.toFixed(1)}, ${sorted} sorted`)},
 // The machine of the channel store fails for half an hour: the robots work on for ten minutes and more from their
 // places and the buffer, then they wait, and afterwards all goes on.
 crane(){let n=0,last=0,said=0;const {q,sorted,d}=run(2.2,(t,q)=>{const off=t>=2400&&t<4200;q.store.car.halt=off;if(Math.abs(t-2400)<1e-6)said=q.reserve;if(off&&q.stats.totes!==n){n=q.stats.totes;last=t-2400}});assert(last>600,'only '+(last/60).toFixed(1)+' minutes');assert(Math.abs(last/60-said)<4,'the display said '+said);assert(sorted>850,'does not recover '+sorted);assert(q.ready>=2);console.log(`Case picking without the store OK: goes on for ${(last/60).toFixed(1)} minutes, display ${said.toFixed(1)}, ${sorted} totes sorted in 2.2 h`)},
 // Days in the life of the store: it neither runs empty nor over, every class stays available.
 long(){const {S,e,d}=run(3,null,true);assert(S.stock>560&&S.stock<760,'stock '+S.stock);for(let k=0;k<4;k++)assert(C.articles.filter(a=>a.kind===k).some(a=>S.count(a.i)>3));assert(e.lorries>=4);console.log(`Channel store long OK: ${e.stored} in, ${e.retrieved} out, stock ${S.stock}, ${e.lorries} lorries, ${d.pallets} pallets emptied`)}
}
// Half a day each with other orders, a visitor who stands and looks, and a wrapper that fails now and then: the chain
// never comes to rest, no pile grows, pallets behind the palletizer keep their distance. Lorries stand at the gates
// while they are unloaded, and the pallets of the first hour leave the store before those that came later.
const views=[null,[16.5,97.5,1,0],[-54,90.5,-.3,1],[-42,92,-1,.2]]
for(const [k,hours] of [[0,12],[1,6],[2,6],[3,6]])parts['days'+k]=()=>{
 const line=new T.ToteLine(dt,1150);if(k)line.seed=2027+k*7919;const tours=new Tours(line),q=new D.CasePick(line,k?11+k*104729:11),v=views[k%4];let last=q.stats.cartons,sorted=line.stats.sorted,least=1e9,high=0,film=0,gate=0,looks=0
 const S=q.store,first=new Set(S.cells.flatMap(c=>c.pallets))
 for(let i=1;i<=hours*3600/dt;i++){
  if(v)line.eye={x:v[0],z:v[1],dx:v[2],dz:v[3]};if(k>2)tours.wrapper.fault=i*dt%5000>4300;line.step()
  if(i%20===0){high=Math.max(high,q.empties);for(const s of line.sides){const l=[...s.exit,tours.start].filter(p=>p&&Math.abs(p.z-s.z)<.5).sort((a,b)=>a.x-b.x);l.forEach((p,n)=>{if(n)assert(p.x-l[n-1].x>1.2,'pallets in each other behind the palletizer '+[p.x,l[n-1].x])})}film=Math.max(film,line.sides.reduce((n,s)=>n+s.exit.length,0));for(const d of S.docks){looks++;if(d.d===0&&d.list.some(p=>p.s<0))gate++}}
  if(i%(1200/dt)===0){const n=q.stats.cartons-last;least=Math.min(least,n);assert(n>(k>2?0:120),'stands still after '+(i*dt/3600).toFixed(1)+' h: '+q.places.map(p=>p.state+' '+p.pallet?.left)+', belt '+q.belt.map(p=>p.kind)+', robots '+q.arms.map(m=>m.state)+', magazines '+line.sides.map(s=>s.n));last=q.stats.cartons}
 }
 const rate=Math.round((line.stats.sorted-sorted)/hours),old=S.cells.reduce((n,c)=>n+c.pallets.filter(p=>first.has(p)).length,0)
 assert(high<=D.stackMax,'stack of empty pallets '+high);assert(rate>=500,'only '+rate+' totes/h');assert(gate>.35*looks,'lorry at the gate '+gate/looks);assert(old<(hours>6?520:590),old+' of the first '+first.size+' pallets are still there')
 console.log(`Case picking days OK: ${hours} h, ${rate} totes/h, at least ${least} cartons in 20 min, up to ${high} empty pallets, a lorry at each gate ${Math.round(100*gate/looks)} % of the time, ${old} of ${first.size} first pallets left`)}
if(process.argv[2])parts[process.argv[2]]()
else{const {spawn}=require('child_process');for(const p of Object.keys(parts))spawn(process.execPath,[__filename,p],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1})}
