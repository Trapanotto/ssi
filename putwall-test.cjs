// Put wall: every piece taken at a port lands in the place of its order and leaves in a carton,
// people keep apart and to a walking pace, closed ports are covered.
const assert=require('node:assert/strict')
const load=f=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './autostore.js';export * as P from './putwall.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {AutoStore,staffing,usual,TICK:dt,P}=load(),sum=(l,f)=>l.reduce((n,q)=>n+f(q),0)
// ---- Site: 168 places, every port stands in front of its wall, the packing places fit behind.
{
 assert.equal(P.places,168);const seen=new Set();for(let s=0;s<P.places;s++){const q=P.spotOf(s);seen.add([q.z.toFixed(3),q.y.toFixed(3)].join());assert(q.z>66.5&&q.z<88.1&&q.y>.3&&q.y+P.rowH<2.3)}assert.equal(seen.size,168)
 const w=new AutoStore().wall;w.ports.forEach((p,q)=>assert(Math.abs(p.z-(P.first+q*P.pitch+P.long/2))<.25,'port beside its wall '+p.id))
 assert.deepEqual(P.stations.flatMap(s=>s.walls),[0,1,2,3,4,5,6],'every wall has one packer');assert(P.stations[1].lo-P.stations[0].hi>.7,'packers meet')
}
function audit(a){
 const w=a.wall,hands=sum(w.putters,m=>sum(m.hand,h=>h.n)),stored=sum(a.orders,o=>sum(o.items,q=>q.n)),boxes=sum(w.packers,m=>m.box?sum(m.box.items,q=>q.n):0)
 assert.equal(a.stats.units,hands+w.stats.put,'pieces lost on the way');assert.equal(w.stats.start+w.stats.put,stored+boxes+w.stats.packed,'pieces lost in the wall')
 for(const o of a.orders){
  assert.equal(sum(o.lines,l=>l.qty),o.open+sum(o.items,q=>q.n),'order '+o.id)
  if(!o.open&&!o.packer)for(const l of o.lines)assert.equal(sum(o.items.filter(q=>q.sku===l.sku),q=>q.n),l.qty,'wrong article in '+o.id)
 }
 assert.equal(new Set(a.orders.map(o=>o.slot)).size,a.orders.length,'two orders in one place')
 // What the packers hand over is on the belt or stacked.
 const L=w.line,R=w.sorter,n=c=>sum(c.items,q=>q.n);assert.equal(w.stats.packed+sum([...L.before.values()],q=>q),sum(L.parcels,n)+L.stats.pieces,'pieces lost on the line');assert.equal(w.stats.cartons+L.before.size,L.parcels.length+L.stats.parcels)
 assert.equal(L.stats.pieces,sum(R.parcels,n)+R.stats.pieces,'pieces lost in the sorter');assert.equal(L.stats.parcels,R.parcels.length+R.stats.placed)
}
function run(a,hours,each,eye=null){
 const w=a.wall,people=[...w.putters,...w.packers];let near=9,fast=0;const put=w.put.bind(w)
 w.put=h=>{const m=w.putters.find(m=>m.hand.includes(h)||m.now===h),s=P.spotOf(h.order.slot);assert(Math.abs(m.z-s.z)<.02&&Math.abs(m.x-P.frontX)<.02&&m.reach>.95,'put from afar');put(h)}
 for(let n=0;n<hours*3600/dt;n++){
  each?.(n*dt);a.step(dt,eye)
  for(const m of people)fast=Math.max(fast,Math.hypot(m.x-m.x0,m.z-m.z0)/dt)
  for(let i=0;i<people.length;i++)for(let j=0;j<i;j++)near=Math.min(near,Math.hypot(people[i].x-people[j].x,people[i].z-people[j].z))
  for(const m of w.putters)if(!m.at&&m.at!==null)assert(m.x<=P.homeX+.01&&m.x>=P.frontX-.01);for(const m of w.packers)assert(m.x<=P.rearX+.01&&m.x>=P.beltX-.01)
  if(n%200===0)audit(a)
 }
 audit(a);assert(near>.7,'people touch '+near);assert(fast<1.4,'too fast '+fast);return near
}
const parts={
 // A normal shift: the packers keep up, all seven walls are used.
 normal(){
  const a=new AutoStore(),used=new Set();let late=0
  const near=run(a,1.5,()=>{for(const o of a.orders){if(o.items.length)used.add(P.wallOf(o.slot));if(!o.open)late=Math.max(late,a.time-o.clear)}}),w=a.wall
  assert.equal(used.size,7);assert(w.stats.cartons>300&&w.sorter.stats.placed>300&&late<180,JSON.stringify(w.stats)+late)
  console.log(`Put wall normal OK: ${w.stats.put} pieces, ${w.stats.cartons} cartons, longest wait for the packer ${late.toFixed(0)} s, people at least ${near.toFixed(2)} m apart`)
 },
 // Closed ports: a neighbour fills their walls, also for two in a row and at the end.
 closed(){
  const a=new AutoStore({staff:6}),w=a.wall,[p1,p2,p3,,,p6]=w.ports,done=new Map();const put=w.put.bind(w)
  let now=0;w.put=h=>{const m=w.putters.find(m=>m.now===h);done.set(m.port.id+P.wallOf(h.order.slot),now);put(h)}
  run(a,1.2,t=>{now=t;p2.open=p3.open=!(t>300&&t<2200);p6.open=!(t>900&&t<2600);p1.open=t<2800||t>3600})
  for(const k of ['P11','P42','P55','P56','P20'])assert(done.has(k),'nobody covers '+k+' '+[...done.keys()]);assert(done.get('P21')>2200&&done.get('P66')>2600,'ports do not start again')
  assert(a.stats.orders>200);console.log('Put wall closed OK: neighbours cover closed ports, '+a.stats.orders+' orders finished')
 },
 // Other ports are staffed: the people walk there one after the other, nobody meets anybody, and nobody leaves work behind.
 change(){
  const a=new AutoStore({seed:7}),w=a.wall,set=n=>{for(const p of w.ports)p.open=staffing.indexOf(p.id)<n},where=()=>w.putters.map(m=>m.at).join(''),there=n=>w.ports.map(p=>+(staffing.indexOf(p.id)>=n)).join('');const left=new Map(),had=new Map(),speed=new Map(),mans=p=>{const m=w.at(p);return p.kind==='pick'?m.at===0||m.back:m.at===1};let n=usual,since=0,longest=0,k=0,done=true
  assert.equal(where(),there(usual));const plan=[5,6,4,6,2,1,3,6,4,1,6,5,4]
  const near=run(a,2,t=>{
   if(where()===there(n)){if(!done)longest=Math.max(longest,t-since);done=true;if(t-since>420&&k<plan.length){n=plan[k++];set(n);since=t;done=false}}else assert(t-since<420,`${n} ports: ${where()} after ${t-since} s`)
   assert(w.putters.filter(m=>m.at===null).length<2,'two on the way')
   for(const m of w.putters){
    const v=Math.hypot(m.x-m.x0,m.z-m.z0)/dt;if(m.at===null&&speed.has(m)){assert(Math.abs(v-speed.get(m))<.25,`jerk of ${m.port.id}: ${speed.get(m)} ${v}`);assert(!m.hand.length&&!(m.port.work&&m.port.left>0&&!m.port.open),m.port.id+' leaves work behind')}
    if(m.at===null)speed.set(m,v);else speed.delete(m)
   }
   // Bins are only worked on with somebody in front of them.
   for(const p of a.ports){if(p.work&&p.left<(left.get(p)??0)){const m=w.at(p),x=p.kind==='pick'?P.homeX:p.x;assert(Math.hypot(m.x-x,m.z-p.z)<.02,'nobody at '+p.id)}left.set(p,p.work?p.left:0)}
   // Nothing is fetched for a place before its person is there.
   for(const p of a.ports){const [n,man]=had.get(p)??[9,true];assert(p.tasks.length<=n||man||mans(p),'a bin for nobody at '+p.id);had.set(p,[p.tasks.length,mans(p)])}
  })
  assert.equal(k,plan.length);assert(w.ports.every(p=>p.served>20),w.ports.map(p=>p.served).join());assert(a.stats.filled>20)
  // Nobody at the ports: nothing is brought there, and it goes on afterwards.
  for(const p of w.ports)p.open=false;for(let i=0;i<600/dt;i++)a.step(dt);assert.equal(where(),'111111');const o=a.stats.orders;for(let i=0;i<300/dt;i++)a.step(dt);assert.equal(a.stats.orders,o);set(4);for(let i=0;i<900/dt;i++)a.step(dt);assert(a.stats.orders>o+30);audit(a)
  console.log(`Put wall change OK: ${k} changes, at most ${longest.toFixed(0)} s until all are in place, people at least ${near.toFixed(2)} m apart`)
 },
 // The grid stands: people finish what they carry. A visitor in the aisle stops one person only.
 visitor(){
  const a=new AutoStore(),w=a.wall,m=w.putters[2];for(let n=0;n<600/dt;n++)a.step(dt)
  a.halt=true;for(let n=0;n<60/dt;n++)a.step(dt);assert(w.putters.every(m=>(m.at||m.home)&&!m.hand.length),'pieces stay in hand');audit(a);a.halt=false
  // Five times somebody steps onto the way and stays for 20 s.
  let eye=null,hold=0,times=0;for(let n=0;n<1500/dt&&times<5;n++){
   if(!eye&&m.now){const s=P.spotOf(m.now.order.slot),x=P.frontX-m.x,z=s.z-m.z;if(Math.hypot(x,z)>2){eye={x:m.x+.65*x,z:m.z+.65*z,dx:0,dz:1,low:true};hold=20/dt}}
   a.step(dt,eye);if(eye){assert(Math.hypot(m.x-eye.x,m.z-eye.z)>.5,'walks into the visitor');if(--hold<=0){assert(m.hand.length&&m.x===m.x0&&m.z===m.z0,'does not wait');eye=null;times++}}
  }
  assert.equal(times,5);for(let n=0;n<120/dt;n++)a.step(dt);audit(a)
  console.log('Put wall visitor OK: people wait and go on')
 },
 // The wall is always full.
 full(){const a=new AutoStore({lines:Infinity,staff:6});run(a,1);assert(a.stats.orders>280&&a.wall.stats.cartons>a.stats.orders-12,JSON.stringify([a.stats.orders,a.wall.stats]));console.log('Put wall full OK: '+a.wall.stats.cartons+' cartons in an hour')}
}
const only=process.argv.slice(2)
if(only.length)for(const k of only)parts[k]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
