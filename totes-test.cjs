// Tote conveyor: every tote reaches its destination and its pallet, heavy ones at the bottom, nothing
// jumps, nothing stands in anything else, and the buffer of 20 places never locks up.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './totes.js';export * from './palletizer.js';export * from './start.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const S=load(),{ToteLine,tote,robot,mid,deck,top}=S,dt=.05,near=(a,b,e=1e-6)=>Math.abs(a-b)<e
// ---- The state the build puts into the page: equal to a head start run here, and still equal ten minutes later.
{
 const a=S.ready(),kept=JSON.stringify(S.freeze(a)),state=l=>JSON.stringify(S.freeze(l)),fresh=()=>{const b=S.revive(new ToteLine(.05),JSON.parse(kept));b.begin();return b},b=fresh()
 assert(a.grip.state==='Bereit'&&a.arm.state==='Bereit'&&!a.passing&&!a.arm.load&&a.sides.every(s=>!s.moving&&s.places.every(p=>p.state!=='kommt'&&p.state!=='geht')),'a sequence is under way at the end of the head start')
 assert.equal(state(b),kept);for(let k=0;k<12000;k++){a.step();b.step()}
 assert(a.stats.stacks>S.revive({},JSON.parse(kept)).stats.stacks);assert.equal(state(b),state(a),'the kept state goes on differently')
}
// ---- Site
{
 assert.equal(S.buffer.length,20);assert.equal(S.goals.length,20);assert.equal(new Set(S.names).size,20)
 // A lorry takes 18 pallets for the five stores of a tour, four or three each, the last stop first.
 for(let t=0;t<4;t++){const l=Array.from({length:S.full},(_,i)=>S.shopOf(t,i)),k=[...new Set(l)];assert.equal(l.length,18);assert.deepEqual(k.map(q=>S.names[q]),S.names.slice(t*5,t*5+5).reverse());assert.deepEqual(k.map(q=>l.filter(v=>v===q).length),[4,4,4,3,3]);l.forEach((q,i)=>{assert(!i||q<=l[i-1]);assert.equal(S.lot(i).stop,q%5+1)})}
 for(const list of [S.buffer.filter(b=>b.side<0),S.goals.filter(g=>g.side<0)])for(let i=1;i<list.length;i++)assert(list[i].x-list[i-1].x>tote.w+.2)
 for(const b of S.buffer)assert(b.x>S.readX+S.gapX&&b.x<S.gateX-S.gapX&&S.gateX<S.laneX(0)-S.gapX&&Math.abs(b.z-mid)>tote.d+.05,'place '+b.k)
 assert(mid-S.across-.35>92.5&&mid+S.across+.35<101.95,'conveyors in the way of a lane')
 // The arm reaches every place and the pick, with the fork low and lifted.
 for(const s of [-1,1])for(const px of S.placeX)for(const [u,w] of S.spots)for(const h of [top,top+.1]){const d=Math.hypot(px+u-robot.x,S.placeD+w),q=S.solve(d,h+S.rise);assert(Math.hypot(d-S.flange-S.shoulder[0],h+S.rise-S.shoulder[1])<S.links[0]+S.links[1]-.03,'out of reach '+d);assert(Number.isFinite(q.lower+q.fore))}
 assert(S.placeD-.4>Math.hypot(S.carry+tote.w/2,tote.d/2)+.04,'a turning stack touches the pallets')
}
// Upright box of every tote. Two of them must not share space.
const ends=t=>{const c=Math.abs(Math.cos(t.a)),s=Math.abs(Math.sin(t.a));return [(tote.w*c+tote.d*s)/2,(tote.w*s+tote.d*c)/2]}
function clash(s){
 const l=[...s.totes].sort((a,b)=>a.x-b.x),e=l.map(ends);let worst=1
 for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){
  const dx=l[j].x-l[i].x;if(dx>.62)break
  const gap=Math.max(dx-e[i][0]-e[j][0],Math.abs(l[j].z-l[i].z)-e[i][1]-e[j][1],Math.abs(l[j].y-l[i].y)-S.layer);if(gap<worst)worst=gap
  assert(gap>-.012,'totes in each other '+gap.toFixed(3)+' at '+[l[i].x,l[i].z,l[j].x,l[j].z].map(v=>v.toFixed(2)))
 }
 return worst
}
function run(s,hours,each){
 let jump=0,most=0,arm=0;const last=[],seen=new Set();const steps=Math.round(hours*3600/dt),before={...s.stats}
 for(let n=0;n<steps;n++){
  each?.(n*dt,s);const known=new Set(s.totes);s.step()
  for(const t of s.totes)if(known.has(t)){const d=Math.hypot(t.x-t.x0,t.y-t.y0,t.z-t.z0);if(d>jump){jump=d;assert(d<2.9*dt,'jumps '+d.toFixed(3)+' at '+[t.x,t.y,t.z])}}
  const m=s.arm;arm=Math.max(arm,Math.hypot(m.x-m.x0,m.z-m.z0,m.h-m.h0)/dt);most=Math.max(most,s.stored)
  // Pallets of a tour are finished one after the other in the order of the lorry.
  for(const p of s.places)if(p.state==='voll'&&!seen.has(p.pallet)){const {tour:t,at}=p.pallet;seen.add(p.pallet);assert(last[t]===undefined||at===(last[t]+1)%S.full,'order of the stops');last[t]=at}
  if(n%7===0)clash(s);if(n%40===0)audit()
 }
 function audit(){
  const own=[...s.line,...s.moves.map(m=>m.t),...s.ways.flat(),...s.buffer.map(b=>b.tote),...s.lanes.flat(),...s.collect.flat(),...s.feed,s.passing,...(s.stack?.totes??[]),...s.stacks.flatMap(q=>q.totes),...(s.arm.load?.totes??[]),...s.pallets.flatMap(p=>p.totes)].filter(Boolean)
  assert.equal(new Set(own).size,own.length,'a tote is in two places');assert.equal(s.totes.size,own.length,'tote lost')
  assert.equal(s.stats.in,s.totes.size+16*s.stats.shipped)
  // Every place belongs to one tote at most, and totes on the line keep their order.
  for(const b of s.buffer)assert.equal(+!!b.tote+s.moves.filter(m=>m.b===b).length+s.line.filter(t=>t.aim===b).length,+b.taken,'place '+b.k);s.line.forEach((t,i)=>{if(i)assert(s.line[i-1].s-t.s>S.tote.w+.05,'too close on the line');if(t.free)for(const q of s.line.slice(i+1))assert(q.group!==t.group||!q.free||q.rank>t.rank,'order on the line')})
  s.lanes.forEach((l,k)=>{assert(l.length<=4);l.forEach((t,i)=>{assert(t.group===s.taken[k]&&t.group.goal===k,'at the place of another stack');if(i)assert(t.rank===l[i-1].rank+1,'order in lane')})})
  assert(s.jobs.length<=4,'more stacks than places');{const l=s.taken.filter(Boolean);assert.equal(new Set(l).size,l.length,'a stack with two places')}
  for(const q of [...s.stacks,...(s.stack?[s.stack]:[])])q.totes.forEach((t,i)=>{assert(t.rank===i&&t.group===q.group,'order in stack');if(i)assert(t.kg<=q.totes[i-1].kg,'heavy on light')})
  for(const p of s.pallets){assert(p.totes.length%4===0&&p.totes.length<=16);for(let i=0;i<p.totes.length;i++){const t=p.totes[i];assert(t.group.job===p.job&&t.group.job.shop===S.shopOf(p.tour,p.at),'goods of another store on the pallet');if(i%4)assert(t.kg<=p.totes[i-1].kg&&t.group===p.totes[i-1].group&&near(t.x,p.totes[i-1].x)&&near(t.y,p.totes[i-1].y+S.layer));else if(i)assert(t.group!==p.totes[i-1].group);assert(Math.abs(t.x-p.x)<=.301&&Math.abs(t.z-p.z)<=.201&&t.y>=top-1e-6)}}
 }
 audit();assert(arm<2.9,'too fast '+arm);const d={};for(const k in before)d[k]=s.stats[k]-before[k];return {jump,most,d}
}
const parts={
 normal(){const s=new ToteLine(dt,600),{jump,most,d}=run(s,1.5);assert(d.sorted>480&&d.pallets>=28&&d.shipped>20,JSON.stringify(d));assert(most<=20);for(const k of ['direct','front','back'])assert(d[k]>80,'way '+k+' '+d[k])
  console.log(`Totes normal OK: ${d.sorted} sorted in 1.5 h, ${d.pallets} pallets, at most ${most} of 20 buffer places, ${d.direct} straight on, ${d.front} forward on an outer lane, ${d.back} pushed back, fastest tote ${(jump/dt).toFixed(1)} m/s`)},
 // The most unfavourable arrival: the heaviest tote of every stack comes last. All 18 waiting totes fit.
 worst(){const s=new ToteLine(dt),pick=s.source;s.rand=()=>.5;s.source=function(){const r=this.rand;for(const g of this.open)g.ranks.sort((a,b)=>b.rank-a.rank);const l=this.open.filter(g=>g.ranks.length),m=Math.max(...l.map(g=>g.ranks.length)),i=l.findIndex(g=>g.ranks.length===m);let n=0;this.rand=()=>n++===0&&l.length?(i+.01)/l.length:n===2?0:.5;this.due=Math.min(this.due,.5);pick.call(this);this.rand=r}
  const {most,d}=run(s,1.2);assert(most>=15&&most<=20,'buffer '+most);assert(d.sorted>300,'locked up '+JSON.stringify(d));console.log(`Totes worst order OK: ${most} of 20 places in use, ${d.sorted} sorted`)},
 // Four of the 20 stack places are out of order. 16 are enough for four pallets: no tote waits at the reader.
 places(){const s=new ToteLine(dt);let wait=0,now=0,longest=0;for(const k of [0,1,10,11])s.taken[k]={};for(let t=0;t<600;t+=dt)s.step();const {d}=run(s,1.5,()=>{const t=s.line.find(t=>t.free&&!t.read&&t.x>S.gateX-.02);now=t?now+dt:0;if(t)wait+=dt;longest=Math.max(longest,now)});assert([0,1,10,11].every(k=>!s.lanes[k].length));assert(d.sorted>480&&d.pallets>=28,JSON.stringify(d));assert(longest<5,'waits '+longest);console.log(`Totes with 16 places OK: ${d.sorted} sorted, ${d.pallets} pallets, ${wait.toFixed(0)} s of waiting at the reader`)},
 // The join is blocked again and again: totes queue up on the outer lanes, nobody is put in their way, and it clears.
 jam(){const s=new ToteLine(dt,300);let queue=0;const {d}=run(s,1,(t,s)=>{if(t%200<110)s.ahead=()=>false;else delete s.ahead;queue=Math.max(queue,...s.ways.map(l=>l.length))});assert(queue>=2,'queue '+queue);assert(d.sorted>200,'does not recover '+JSON.stringify(d));console.log(`Totes jam OK: up to ${queue} totes waiting at the join, ${d.sorted} sorted`)},
 // Everything stops smoothly at any moment and goes on from there.
 halt(){const s=new ToteLine(dt,300);let stood=0,held=null;const {d}=run(s,.8,(t,s)=>{s.halt=t%97>70;if(t%97>72&&s.halt){const w=JSON.stringify([[...s.totes].map(q=>[q.x,q.y,q.z]),s.arm.a,s.arm.x]);if(held)assert.equal(w,held,'something moves');held=w;stood++}else held=null});assert(stood>10000&&d.sorted>150,JSON.stringify([stood,d]));console.log('Totes halt OK: '+d.sorted+' sorted between '+Math.floor(2880/97)+' stops')},
 // Somebody watches the exit: nothing vanishes, the pallets queue up, everything waits and clears afterwards.
 watched(){const s=new ToteLine(dt);s.eye={x:19,z:mid,dx:1,dz:0};let sent=0,full=0;const eye=[{x:26,z:mid,dx:-1,dz:0},null];const {d}=run(s,2.6,(t,s)=>{s.eye=t<7000?eye[0]:null;if(t<7000){assert.equal(s.stats.shipped,0,'vanishes in sight');full=Math.max(full,s.sides.reduce((n,q)=>n+q.exit.length,0));sent=s.stats.sorted}});assert(full===10,'exit '+full);assert(d.shipped>=10&&d.sorted>sent+60,'does not recover '+JSON.stringify([d,sent]));console.log(`Totes watched OK: ${full} pallets queued, later ${d.shipped} shipped`)}
}
// All parts at once, each in its own process.
if(process.argv[2])parts[process.argv[2]]()
else{const {spawn}=require('child_process');for(const p of Object.keys(parts))spawn(process.execPath,[__filename,p],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1})}
