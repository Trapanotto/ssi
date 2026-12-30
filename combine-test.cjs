// Orders from two stores: every carton that leaves the hall for the put-to-light wall comes exactly once, gets the pieces of
// its order from the AutoStore and a lid, and goes on as a parcel of line 5. Nothing jumps, nobody touches anybody, and what
// finds no room leaves as a partial delivery. No piece is lost.
const assert=require('node:assert/strict')
// A direct eval would be ten times slower.
const load=()=>{const module={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({stdin:{contents:`export * from './autostore.js';export * as F from './flow.js';export * as L from './packline.js';export * as S from './sorter.js';export * as P from './putwall.js';export * as J from './combine.js';export {stays} from './transfer.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text)(module,module.exports,require);return module.exports}
const {AutoStore,TICK:dt,F,L,S,P,J,stays}=load(),near=(a,b,e=1e-6)=>Math.abs(a-b)<e,sum=(l,f)=>l.reduce((n,q)=>n+f(q),0),count=l=>sum(l,q=>q.n)
const size=[S.bigBox[2],S.bigBox[0]],gapOf=(p,q)=>Math.max(Math.abs(p[0]-q[0])-size[0],Math.abs(p[2]-q[2])-size[1])
// ---- Site and timetable
{
 let n=0,both=[0,0],times=[];for(let i=0;i<F.lanes;i++)for(let k=0;k<4*96;k++){const o=F.order(i,k);if(!o.terminal||!o.cross)continue;n++;both[+(i===5)]++;times.push(o.at+o.end);assert(!o.south&&o.door===null&&!o.pallet&&o.chute<0&&o.count<3)
  const p=F.cartonPose(o,o.end);assert(Math.hypot(p[0]-F.crossX,p[1]-F.H,p[2]-J.fromZ)<1e-6,'not at the outlet '+p);assert(near(F.order(i,k-1).end+F.order(i,k-1).at,o.end+o.at),'the articles do not leave together')}
 assert.equal(n,48);assert.equal(both[0],both[1]);times.sort((a,b)=>a-b);times.forEach((t,k)=>assert(!k||Math.abs(t-times[k-1]-96)<2,'uneven '+(t-times[k-1])))
 const share=S.tours.map(()=>0);for(let k=0;k<4000;k++)share[J.tourOf({n:8*k})]++;S.tours.forEach((t,k)=>assert(near(share[k]/4000,t.weight/sum(S.tours,t=>t.weight),.003)))
 for(let s=0;s<J.leave;s+=.01){const a=J.place(s,J.lowY),b=J.place(s+.01,J.lowY);if(s>=J.down||s+.01<J.down)assert(Math.hypot(...a.map((v,k)=>v-b[k]))<.0151,'step on the way at '+s)}
 assert(Math.atan((J.upY-F.H)/(J.climb[1]-J.climb[0]))<.262&&J.climb[1]<J.wallS-1,'too steep');assert.deepEqual(J.place(0,0),[F.crossX,F.H,J.fromZ]);const [x,z]=L.full.at(J.joinS),e=J.place(J.leave,J.lowY);assert(near(x,e[0])&&near(z,e[2])&&near(e[1],L.deckY))
 J.floor.forEach((s,k)=>assert(!k||gapOf(J.place(s,0),J.place(J.floor[k-1],0))>.15,'waiting places too close'));assert(J.floor.at(-1)>J.down+size[0]+.2)
 assert(J.readX>-46+F.speed&&J.down-J.above-2*.75>J.wallS+1);for(const z of J.lidZ)assert(Math.abs(z-J.f1)<1.8)
}
// Which places in the timetable go over does not change, only whether the carton is allowed to.
const crosses=new Map(),isCross=(i,n)=>{const k=i+' '+n;let v=crosses.get(k);if(v===undefined){const o=F.order(i,n);crosses.set(k,v=!!o.terminal&&F.crossOf(i,n,o.slot))}return v}
function run({hours,step=dt,seed=1,lines=640,staff,each,start=2000,visitor}){
 stays.clear();delete stays.news;const a=new AutoStore({lines,seed:20261+7919*seed,...staff&&{staff}}),w=a.wall,E=w.combine;E.transfer.kept=w.spur.transfer.kept=stays;w.sorter.seed=4711+7919*seed
 for(let k=0;k<150;k++)a.step(1)
 let t=start+seed*37,first=null;const last=new Map(),seen={near:9,busy:0,n:0,turn:0,people:9,joined:new Map(),open:0},put=w.combine.end.bind(E);w.combine.end=(c,l)=>{assert.equal(count(l),sum(c.both.lines,q=>q.qty),'incomplete');for(const q of c.both.lines)assert.equal(count(l.filter(i=>i.sku===q.sku)),q.qty);assert(!seen.joined.has(c.id),'twice');seen.joined.set(c.id,t);return put(c,l)}
 const m=w.packers[1]
 for(let k=0,end=t+hours*3600;t<end;k++){
  t+=step;const to=each?.({t,a,w,E});if(to!==undefined){t=to;last.clear();first=null}
  a.step(step,visitor?.({t,m,E})??null);w.spur.feed(t,a.real);E.feed(t,a.real);first??=t
  const f=a.real/dt,on=E.cartons.map(c=>{const s=c.s0+(c.s-c.s0)*f;return {c,p:J.place(s,c.y0+(c.y-c.y0)*f)}});seen.n++;if(m.hand||m.lid||m.order?.both)seen.busy++
  // Drawn by exactly one of the two sides: the hall until the outlet, the annex behind it.
  if(k%5===0)for(const [i,s] of [[5,3],[6,3]]){const n0=Math.floor((t-F.order(i,0).at-F.order(i,0).packAt)/12);for(let n=n0-20;n<n0+9;n++){if(!isCross(i,n))continue;const o=F.order(i,n)
   const due=o.at+F.crossAt(o),q=on.filter(q=>q.c.id===o.id).length;if(o.cross&&first!==null&&due>first&&t>due&&t<due+30)assert.equal(q,1,'carton '+o.id+' is not here '+(t-due));if(t<due&&first!==null&&t-first>5||!o.cross)assert(q===0||step>dt||each,'carton too early')}}
  for(let i=0;i<on.length;i++){for(let j=0;j<i;j++){const [p,q]=[on[i].p,on[j].p];if(Math.abs(p[1]-q[1])>.3)continue;const d=gapOf(p,q);seen.near=Math.min(seen.near,d);assert(d>.05,'touch '+[on[i].c.s,on[j].c.s])}}
  if(step<=dt+1e-9){
   for(const {c,p} of on){const e=last.get(c.id)??(F.order(c.o.i,c.o.n).cross&&t-c.due<.06?F.cartonPose(c.o,Math.min(c.o.end,t-step-c.o.at)):null);if(e)assert(Math.hypot(...p.map((v,j)=>v-e[j]))<1.016*F.speed*step+1e-6,'jumps '+c.id+' at '+c.s);last.set(c.id,p)}
   const c=on[0];if(c?.c.s>J.atF1)for(const q of w.line.parcels){const [x,z]=L.full.at(q.s);assert(Math.max(Math.abs(x-c.p[0])-(size[0]+(z>L.crossZ-.01?L.boxW:L.boxD))/2,Math.abs(z-c.p[2])-(size[1]+(z>L.crossZ-.01?L.boxD:L.boxW))/2)>.02,'touches a parcel of the line')}
   for(let i=0;i<w.line.parcels.length-1;i++){const [p,q]=[w.line.parcels[i],w.line.parcels[i+1]];if(p.big||q.big)assert(p.s-q.s>.6,'too close on the belt '+(p.s-q.s))}
  }
  for(const q of [...w.putters,w.packers[0]])seen.people=Math.min(seen.people,Math.hypot(q.x-m.x,q.z-m.z))
  assert(E.cartons.length<=J.most,'more than there is room for');for(const c of E.cartons)if(c.v===0&&c.s>0)assert(Math.abs(c.s-J.wallS)>.6&&c.s>2,'stops in the wall');seen.open=Math.max(seen.open,a.orders.length-a.single);if(k%200===0)audit()
 }
 function audit(){
  const people=[...w.putters,...w.packers],hands=sum(w.putters,m=>count(m.hand)),stored=sum(a.orders,o=>count(o.items)),boxes=sum(w.packers,m=>(m.box?count(m.box.items):0)+(m.hand?count(m.hand):0)),ready=sum(E.cartons,c=>count(c.items))
  assert.equal(a.stats.units,hands+w.stats.put,'pieces lost on the way');assert.equal(w.stats.start+w.stats.put,stored+boxes+w.stats.packed,'pieces lost in the wall')
  assert.equal(w.stats.packed+sum([...w.line.before.values()],q=>q),ready+sum(w.line.parcels.filter(c=>!c.big||c.both),c=>count(c.items))+w.line.stats.pieces,'pieces lost at F1 and F2')
  assert.equal(new Set(a.orders.map(o=>o.slot)).size,a.orders.length);const last=a.orders.filter(o=>P.wallOf(o.slot)===P.walls-1);assert(a.orders.every(o=>!o.both||last.includes(o))&&last.filter(o=>!o.both&&!o.alone).length<=P.perWall-P.kept)
  assert.equal(E.stats.come,E.stats.back+E.cartons.length+w.combine.gone,'carton lost');for(const [id,q] of E.pairs)assert(!q.here||E.cartons.some(c=>c.id===id),'nobody comes for '+id);assert.equal(a.orders.filter(o=>o.both).length+E.cartons.filter(c=>c.items.length||c.user&&!a.orders.includes(c.both)).length,E.pairs.size)
 }
 for(let i=0;i<4;i++){let n=0;while(n++<20)a.step(dt)}
 return {a,w,E,seen,t}
}
const share=({seen})=>100*seen.busy/seen.n,tell=(n,r)=>{const {E,a,seen}=r,s=E.stats;console.log(`Two stores ${n} OK: ${s.come} cartons, ${s.joined} joined, ${s.split} partial, waited ${(s.wait/Math.max(1,s.joined)).toFixed(0)} s, at most ${s.longest.toFixed(0)} s, up to ${s.most} at once and ${seen.open} places, packer ${share(r).toFixed(0)} %, people ${seen.people.toFixed(2)} m, other orders ${(a.stats.lead/a.stats.orders/60).toFixed(1)} min`)}
const parts={
 normal(){const r=run({hours:2}),{E}=r;assert(E.stats.joined>68&&!E.stats.split&&E.stats.wait/E.stats.joined<60&&E.stats.most<6&&r.seen.people>.6,JSON.stringify([E.stats,r.seen.people]));tell('normal',r)},
 // A parcel that stands just before the corner when F1 shuts the belt must not block it for good.
 corner(){for(const gap of [.64,.655,.66,.70,.75,.77,.80,.9]){const a=new AutoStore({lines:0}),w=a.wall,E=w.combine,L=w.line,c={id:'x',big:true,o:{},both:{},items:[],shut:true,user:null,go:false,since:0,due:0,s:J.atF1,s0:J.atF1,v:0,y:J.lowY,y0:J.lowY,weighed:0,label:0};L.parcels=L.parcels.filter(p=>p.s>J.joinS+3||p.s<J.joinS-3);const p=L.carton(J.joinS-gap,[],'y');L.parcels.push(p);L.parcels.sort((p,q)=>q.s-p.s);E.cartons=[c];E.pairs.set('x',{due:0,order:{},here:true});for(let k=0;k<1200&&E.cartons.length;k++)w.step();assert(!E.cartons.length&&!L.gates.size,'stuck at the corner '+gap)}console.log('Two stores corner OK')},
 over(){for(const step of [1/60,.1,.4,.8]){const {E}=run({hours:step<.03?.4:.8,step,seed:2});assert(E.stats.joined>(step<.03?9:22)&&!E.stats.split,JSON.stringify([step,E.stats]))}console.log('Two stores hand-over OK')},
 peak(){const r=run({hours:2,lines:Infinity,seed:4}),{E}=r;assert(E.stats.joined>65&&E.stats.split<4,JSON.stringify(E.stats));tell('peak',r)},
 // The clock of the hall goes back a little, or forward by minutes and hours.
 leap(){const plan=[[600,-8],[1200,-100],[1800,400],[2700,3*3600],[3600,-900],[4500,20]];let k=0,s=0;const {E}=run({hours:4.4,step:.1,each({t}){s+=.1;if(plan[k]&&s>plan[k][0])return t+plan[k++][1]}});assert(k===6&&E.stats.joined>25&&E.stats.back>0&&E.pairs.size<15,JSON.stringify([k,E.stats,E.pairs.size]));console.log('Two stores leaps OK: '+E.stats.back+' taken back, '+E.stats.missed+' left alone')},
 // Many orders from two stores wait and the other places are taken: no order is dropped, and the backlog is shown.
 full(){const a=new AutoStore({lines:0});a.orders=a.orders.filter(o=>P.wallOf(o.slot)<P.walls-1);for(let k=0;k<14;k++)assert(a.half({id:'x'+k}));a.due=300;const n=a.orders.length;for(let k=0;k<40;k++)a.supply();assert.equal(a.due+a.orders.length-n,300,'orders are lost');assert.equal(a.late,a.due)
  assert(a.due>200&&a.orders.length===P.places,[a.due,a.orders.length].join());console.log('Two stores full wall OK: '+a.due+' orders wait')},
 // What the boards call ready can be emptied at once: an order that still waits for its carton does not count.
 ready(){const a=new AutoStore({lines:0}),E=a.wall.combine,o=a.half({id:'x'}),n=a.ready.length;o.open=0;assert.equal(a.ready.length,n,'waits for its carton');E.cartons.push({both:o,s:J.floor[0]});assert.equal(a.ready.length,n+1);o.packer={};assert.equal(a.ready.length,n);console.log('Two stores ready OK')},
 // AutoStore or packing line stand still for 10 and 30 minutes.
 faults(){for(const [name,set] of [['AutoStore',(a,on)=>a.halt=on],['line',(a,on)=>a.wall.line.halt=on]])for(const min of [10,30]){let from=null,clear=null;const r=run({hours:min/60+1.3,step:.1,seed:3,each({t,a,E}){from??=t+1200;const u=t-from;set(a,u>0&&u<60*min);if(u>60*min&&clear===null&&E.cartons.length<3)clear=u-60*min}}),{E}=r
  assert(clear!==null&&clear<2400,name+' does not clear');if(min===10)assert(!E.stats.split,name+' '+E.stats.split);else assert(E.stats.split>0&&E.stats.split<16,name+' '+E.stats.split);tell(`${name} ${min} min, clear after ${(clear/60).toFixed(0)} min`,r)}},
 // A visitor on the way to F1 holds the packer up, nobody walks into them.
 visitor(){let eye=null,left=0,times=0,rest=0;const r=run({hours:1.2,seed:5,visitor({m}){rest-=dt;if(!eye&&rest<0&&m.hand&&m.z<86.4){eye={x:(m.x-13.56)/2,z:(m.z+87.6)/2,dx:0,dz:1,low:true};left=60;times++}if(eye){assert(Math.hypot(m.x-eye.x,m.z-eye.z)>.35,'walks into the visitor');if((left-=dt)<0){eye=null;rest=600}}return eye}});assert(times>2&&!r.E.stats.split&&r.E.stats.joined>35);tell('visitor',r)},
 // Six times half a day with other orders each time, below a minute each. The clock makes no difference, the timetable repeats.
 ...Object.fromEntries([1,2,3,4,5,6].map(seed=>['day'+seed,()=>{const r=run({hours:12,step:.4,seed}),{E}=r;assert(E.stats.joined>438&&E.stats.split===0&&E.pairs.size<14&&E.done.size<90,JSON.stringify(E.stats));tell('day '+seed,r)}]))
}
const only=process.argv.slice(2);for(const k of only)assert(Object.keys(parts).some(n=>n.startsWith(k)),'no part '+k)
// 'day' stands for all of them.
if(only.length)for(const k of only)for(const n of parts[k]?[k]:Object.keys(parts).filter(n=>n.startsWith(k)))parts[n]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
