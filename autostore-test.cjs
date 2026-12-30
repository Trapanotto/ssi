// Cube storage: robots never touch, never drive with a lowered hook and keep to their limits,
// every bin and every piece is accounted for, orders are finished, faults stay local.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:[__dirname+'/autostore.js'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const dt=M.TICK,W=2*M.cell[0]-.02,D=M.cell[1]-.01,sum=(l,f)=>l.reduce((n,q)=>n+f(q),0)

// ---- Travel times: distance and time are inverse to each other.
for(const d of [.48,.705,3,6.9,12,33])for(let k=0;k<=20;k++){
 const s=d*k/20;assert(Math.abs(M.runAt(d,M.timeAt(d,s))-s)<1e-6,`run ${d} ${s}`)
 assert(M.runTime(d)>=d/M.vmax)
}
// ---- Site: the grid fits the plan, shafts lie at the edge and no two of them share a cell.
{
 const cells=new Set();for(const p of M.portPlan)for(const [i,j] of [p.into,p.out]){assert(i===0||j===M.nz-1);for(const c of [M.at(i,j),M.at(i+1,j)]){assert(!cells.has(c),'shafts overlap');cells.add(c)}}
 for(const [i,j] of M.chargers){assert.equal(i,M.nx-2);assert(!cells.has(M.at(i,j)))}
 assert(Math.abs(M.nx*M.cell[0]-33.84)<1e-9&&Math.abs(M.nz*M.cell[1]-19.2)<1e-9)
}

// Every bin in exactly one place, every piece counted, reservations consistent.
function audit(a,start){
 const seen=new Set(),add=b=>{assert(b&&!seen.has(b),'bin in two places');seen.add(b)}
 a.stacks.forEach((s,c)=>{assert(s.length+a.pending[c]<=M.layers,'stack too high');if(a.closed[c])assert.equal(s.length+a.pending[c],0,'bin in a shaft');for(const b of s){assert.equal(b.cell,c);add(b)}})
 for(const r of a.robots)if(r.bin){assert.equal(r.bin.cell,null);add(r.bin)}
 for(const p of a.ports)for(const k of ['arrived','work','done'])if(p[k])add(p[k])
 assert.equal(seen.size,a.bins.length,'bins lost')
 assert.equal(sum(a.bins,b=>b.qty),start+a.stats.decanted-a.stats.units,'pieces lost')
 const waiting=new Map();for(const l of a.waiting)waiting.set(l.sku,(waiting.get(l.sku)||0)+l.left)
 for(const s of a.skus)assert.equal(s.free,sum([...s.bins],b=>b.qty-b.taken)-(waiting.get(s)||0),'article '+s.id)
 for(const b of a.bins)assert(b.qty>=b.taken&&b.taken>=0&&(b.sku||!b.qty))
 for(const b of a.empty)assert(!b.sku&&!b.qty&&!b.task)
 assert(a.orders.length<=M.wallSlots);assert.equal(new Set(a.orders.map(o=>o.slot)).size,a.orders.length,'two orders in one place')
 assert.equal(sum(a.orders,o=>o.open),sum(a.waiting,l=>l.left)+sum(a.bins,b=>b.taken)+sum(a.wall.putters,m=>sum(m.hand,h=>h.n)),'open pieces')
 for(const p of a.ports){assert(p.pickup.length<=3);for(const t of p.tasks)assert(t.port===p&&t.bin.task===t)}
}
function run(a,hours,each){
 const start=sum(a.bins,b=>b.qty)-a.stats.decanted+a.stats.units,peak={v:0,hook:0,gap:9,low:1};let past=null
 for(let n=0;n<hours*3600/dt;n++){
  each?.(n*dt);a.step(dt)
  const now=a.robots.map(r=>[r.x,r.z,r.hook]),old=past;past=now.map((q,k)=>{
   const r=a.robots[k],[x,z,h]=q;assert(x>=M.centre(0,0)[0]-1e-6&&x<=M.centre(M.nx-2,0)[0]+1e-6&&z>=M.centre(0,0)[1]-1e-6&&z<=M.centre(0,M.nz-1)[1]+1e-6,'robot leaves the grid')
   if(r.still)for(const c of [M.at(r.i,r.j),M.at(r.i+1,r.j)])assert(a.book[c].some(o=>o.id===k&&o.b===Infinity),'resting without a booking')
   peak.low=Math.min(peak.low,r.battery)
   if(!old)return {q,v:[0,0]}
   const o=old[k],v=[(x-o.q[0])/dt,(z-o.q[1])/dt],s=Math.hypot(...v);peak.v=Math.max(peak.v,s);peak.hook=Math.max(peak.hook,Math.abs(h-o.q[2])/dt)
   assert(Math.abs(v[0])<1e-6||Math.abs(v[1])<1e-6,'diagonal travel')
   if(s>1e-6)assert(h===0&&o.q[2]===0,'travel with a lowered hook')
   if(!a.halt&&a.pace===1)assert(Math.abs(s-Math.hypot(...o.v))<M.accel*dt*1.6+1e-6,`jerk of robot ${k}: ${s} ${o.v}`)
   if(h>0){const [cx,cz]=M.centre(r.i,r.j);assert(Math.abs(x-cx)+Math.abs(z-cz)<1e-6,'hook beside the shaft')}
   return {q,v}
  })
  for(let i=1;i<now.length;i++)for(let j=0;j<i;j++){const x=Math.abs(now[i][0]-now[j][0]),z=Math.abs(now[i][1]-now[j][1]);assert(x>=W||z>=D,`robots ${j} and ${i} touch at ${a.time.toFixed(2)}`)}
  if(n%600===0)audit(a,start)
 }
 audit(a,start);assert(peak.v<=M.vmax+1e-6&&peak.hook<=M.hoist+1e-6,JSON.stringify(peak));assert(peak.low>.08,'battery empty '+peak.low)
 return peak
}
const report=(name,a,h,extra='')=>console.log(`AutoStore ${name} OK: ${Math.round(a.stats.delivered/h)} bins/h at the ports, ${Math.round(a.stats.digs/h)} moved aside, ${Math.round(a.stats.units/h)} pieces/h, ${a.stats.orders} orders, ${a.stats.filled} filled${extra}`)

const parts={
 // Normal day: the wall never runs full, a wave of orders is ready before the next one comes. Every port takes its
 // share of the work, otherwise an order waits longer for its last piece.
 normal(){
  for(const [staff,most] of [[M.usual,11],[6,9.2]]){
   const a=new M.AutoStore({staff});let oldest=0;run(a,2,t=>{if(Math.round(t/dt)%100===0&&a.orders.length)oldest=Math.max(oldest,...a.orders.filter(o=>o.clear===Infinity).map(o=>a.time-o.start))})
   const lead=a.stats.lead/a.stats.orders/60,on=a.ports.filter(p=>p.on)
   assert(a.bins.length>18000&&a.bins.length<a.capacity*.8);assert(a.orders.length<M.wallSlots*.7&&lead<most&&oldest<2400,`${a.orders.length} ${lead} ${oldest/60}`)
   assert(a.stats.charges>10&&on.every(p=>p.served>15)&&a.ports.every(p=>p.on||!p.served),JSON.stringify(a.stats));assert.equal(on.filter(p=>p.kind==='pick').length,staff)
   // With six ports the people for goods in are at the ports, and what runs low waits.
   if(staff<6)assert(a.stats.filled>40&&a.refills.length<4);else assert(!a.stats.filled&&a.refills.length>20)
   report('normal, '+staff+' ports',a,2,`, ${lead.toFixed(1)} min per order, longest ${(oldest/60).toFixed(0)} min`)
  }
 },
 // The wall is always full: the ports set the limit.
 full(){
  for(const [staff,least] of [[6,100],[M.usual,140]]){
   const a=new M.AutoStore({lines:Infinity,staff});run(a,1.5);const picks=a.ports.filter(p=>p.kind==='pick'&&p.open).map(p=>p.served/1.5)
   assert.equal(picks.length,staff);assert(Math.min(...picks)>least&&Math.max(...picks)<1.5*Math.min(...picks),picks.join(' '));report('full',a,1.5,`, ${picks.map(Math.round).join('/')} per port`)
  }
 },
 // One or two staffed ports for 30 robots, then other fleets: whoever has no job keeps away from the ports, nobody is stuck.
 few(){
  const out=[];for(const [ports,fleet,least,seed] of [[1,30,100],[1,30,100,101],[2,30,250],[2,24,250],[3,36,380]]){
   const a=new M.AutoStore({lines:Infinity,fleet,staff:ports,seed});assert.equal(a.robots.length,fleet);let n=0,low=Infinity
   run(a,1.75,t=>{const k=Math.round(t/dt);if(!k||k%(900/dt))return;const d=4*(a.stats.delivered-n);n=a.stats.delivered;if(k>900/dt)low=Math.min(low,d)})
   assert(low>least,`${ports} ports, ${fleet} robots: only ${low} bins/h`);out.push(`${ports}/${fleet}: ${low}`)
  }
  console.log('AutoStore few ports OK, lowest quarter of an hour in bins/h: '+out.join(', '))
 },
 // Somebody on the grid, a closed port and robots with a fault.
 faults(){
  const a=new M.AutoStore(),p=a.ports[2];let stood=0,drained=0,before=0
  run(a,1.5,t=>{
   a.halt=t%1500>700&&t%1500<760;if(t%1500>703&&t%1500<759){const s=a.time;if(stood)assert.equal(s,stood,'grid moves with somebody on it');stood=s}else stood=0
   // A closed port finishes what is on its way and then gets nothing new.
   p.open=!(t>1200&&t<2700);if(t>1201&&t<2700&&(drained||!p.tasks.length)){drained||=p.served;assert(p.served===drained&&!p.tasks.length,'closed port still works')}
   if(Math.abs(t-2700)<dt/2)before=p.served
   for(const [id,from,to] of [[4,900,1800],[17,2000,2600],[23,3000,4200]]){const r=a.robots[id];r.fault=t>from&&t<to;if(t>from+40&&t<to-1){r.spot??=[r.x,r.z,r.hook];assert.deepEqual([r.x,r.z,r.hook],r.spot,'faulty robot moves')}else delete r.spot}
  })
  assert(drained,'closed port does not run empty');assert(p.served-before>40,'port does not start again');assert([4,17,23].every(k=>a.robots[k].cycles>20));assert(a.orders.length<M.wallSlots)
  report('faults',a,1.5,', port reopened and robots back at work')
 },
 // Same seed, same day, however long the picture takes.
 repeat(){
  const day=(step,seed)=>{const a=new M.AutoStore({seed});for(let n=0;n<1200/step-1e-6;n++)a.step(step);return JSON.stringify([a.stats,a.robots.map(r=>[r.x,r.z,r.hook,r.phase])])}
  const one=day(.05,5);assert.equal(one,day(.4,5));assert.notEqual(one,day(.05,6));console.log('AutoStore repeat OK: the same seed gives the same shift')
 }
}
// Without an argument all parts run side by side, each in its own process.
const only=process.argv.slice(2)
if(only.length)for(const k of only)parts[k]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
