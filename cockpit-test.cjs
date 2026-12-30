// The control room of the annex: figures match the plant, every fault has its effect and ends, staff and demand count.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './cockpit.js';export {AutoStore} from './autostore.js';export {CasePick} from './depal.js';export {Tours} from './tours.js';export {ToteLine} from './totes.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {Cockpit,Shift,hour,waves,ranks,curve,every,windowS,W,H,AutoStore,ToteLine,CasePick,Tours}=load(),dt=.05
function plant(which,seed){const grid=new AutoStore(),line=new ToteLine(dt,1150),tours=new Tours(line),pick=new CasePick(line),c=new Cockpit({grid,line,pick,tours,seed});let t=0
 return {grid,line,c,get t(){return t},run(s,f){for(let n=Math.round(s/dt);n--;){t+=dt;c.hold();if(which!=='line')grid.step(dt,null);if(which!=='grid')line.step();c.advance(dt,t);f?.(t)}}}}
const totesIn=(p,s)=>{const n=p.line.stats.sorted;p.run(s);return p.line.stats.sorted-n}
const parts={
 // Mean and curve are nothing but the counts of the plant; the picture stays inside its frame.
 figures(){const p=plant('all'),n=p.c.sources.map(s=>s.count());p.run(1500);const end=p.c.sources.map(s=>s.count())
  p.c.sources.forEach((s,k)=>{const f=p.c.figures(s);assert.equal(f.sum,end[k]-n[k]);assert(f.now>=0&&f.peak>=f.now);const a=s.list.at(-1),b=s.list.findLast(q=>a.t-q.t>=windowS-1e-6);assert(Math.abs(a.r-(a.n-b.n)*3600/(a.t-b.t))<1e-6);assert(s.list.every((q,i,l)=>!i||q.t>l[i-1].t&&q.n>=l[i-1].n-1e-9),'curve runs backwards '+s.key)
   const c=curve(s,p.c.clocks[s.clock]);assert(c.path&&c.list.every(q=>c.x(q.t)>=-1e-6&&c.x(q.t)<=W+1e-6&&c.y(q.r)>=0&&c.y(q.r)<=H),'curve outside its frame');const [,v,most]=s.load();assert(v>=0&&(!most||v<=most),s.key+' '+v)})
  // The tote line may run ahead on its own, its curves go on without a gap.
  const s=p.c.source('totes'),l=s.list.length;for(let k=0;k<200/dt;k++)p.line.step();p.c.advance(dt,p.t);assert(s.list.length>=l+6&&s.list.every((q,i,l)=>!i||q.t-l[i-1].t<every+1));console.log('Cockpit figures OK: '+p.c.sources.map((s,k)=>s.name+' '+Math.round(p.c.figures(s).mean)).join(', '))},
 // Staff and demand: four ports are staffed at the start; fewer pick less, closed ports stay closed.
 staff(){const a=plant('grid'),b=plant('grid');assert.equal(a.c.staffed,4);b.c.staff(2,0);assert.equal(b.c.staffed,2);b.run(600);for(const p of b.c.picks)p.open=true;b.c.hold();assert.equal(b.c.picks.filter(p=>p.open).length,2);a.run(600);const [x,y]=[a,b].map(p=>{const n=p.c.source('store').count();p.run(1500);return p.c.source('store').count()-n})
  assert(y<.62*x&&y>.15*x,[x,y].join());b.c.staff(6,1);assert(b.c.picks.every(p=>p.open));const n=b.c.source('store').count();b.run(1500);assert(b.c.source('store').count()-n>.8*x,'does not recover');console.log('Cockpit staff OK: '+x+' pieces with four ports, '+y+' with two')},
 // At the board of a port a visitor decides until they leave, then the ports are staffed as before. What the control room
 // says holds at once and for good, also at the start of a shift.
 boards(){const {c}=plant('grid'),port=id=>c.picks.find(p=>p.id===id),open=()=>c.picks.filter(p=>p.open).map(p=>p.id).join(),usual=open(),press=(...l)=>{for(const id of l){c.press(port(id));c.hold()}},leave=()=>{c.leave();for(const p of c.picks)p.open=true;c.hold();return open()}
  press('P2');assert(port('P2').open&&c.staffed===5);assert.equal(leave(),usual,'an opened port stays open');press('P2','P2');assert(!port('P2').open&&c.staffed===4);assert.equal(leave(),usual,'opens after it was closed');press('P3');assert(!port('P3').open&&c.staffed===4);assert.equal(leave(),usual)
  press('P2','P3');c.staff(5,0);assert(port('P3').open);assert.equal(leave(),usual.replace('P1,','P1,P2,'));press('P3','P5');new Shift(c).start(3);assert.equal(open(),usual,'a shift starts with other ports');assert.equal(leave(),usual);console.log('Cockpit boards OK: '+usual+' staffed again')},
 // When orders pile up the control room asks once for one more port, as long as there is one. With all six open the bins wait to be filled.
 hint(){const p=plant('grid'),{c}=p,asked=()=>c.log.filter(l=>l.text.startsWith('Rückstand am AutoStore')).length;p.run(1200,()=>assert(!c.hint,'asks with an empty wall'));assert.equal(asked(),0);c.demand(2,p.t);let n=0;while(!c.hint&&n++<3600)p.run(1);assert(c.hint==='Fünften Port öffnen'&&p.grid.late>=10,c.hint);p.run(120);assert.equal(asked(),1)
  c.staff(5,p.t);assert(!c.hint||c.hint==='Sechsten Port öffnen');c.staff(6,p.t);assert.equal(c.hint,'');p.run(5400);assert(c.idle.startsWith('Einlagerung wartet: ')&&p.grid.refills.length>=10,c.idle);c.staff(4,p.t);assert.equal(c.idle,'');assert(asked()<4);console.log('Cockpit hint OK: after '+n+' s of peak load, '+p.grid.refills.length+' bins wait')},
 demand(){const r=[0,2].map(k=>{const p=plant('grid');p.c.demand(k,0);assert.equal(p.c.load,k);p.run(1800);const n=p.grid.stats.orders;p.run(3600);return p.grid.stats.orders-n});assert(r[1]>1.25*r[0],r.join());console.log('Cockpit demand OK: '+r.join(' or ')+' orders in an hour')},
 // Demand counts for the shops too. What the robots cannot do any more is shown as a backlog and worked off later.
 pallets(){const [a,b]=[0,2].map(k=>{const p=plant('line');p.c.demand(k,0);p.run(900);return {p,n:totesIn(p,3600)}}),behind=p=>p.c.behind(p.c.source('arms'));assert(b.n>1.5*a.n&&a.n>310&&a.n<370,[a.n,b.n].join());assert.equal(behind(a.p),'');b.p.run(1800);const most=b.p.c.pick.late;assert(most>15&&behind(b.p)==='Rückstand '+most+' Behälter',behind(b.p)+' '+most)
  b.p.c.demand(0,0);assert.equal(b.p.c.pick.late,most);b.p.run(2400);assert.equal(b.p.c.pick.late,0);console.log('Cockpit pallets OK: '+a.n+' or '+b.n+' totes in an hour, backlog of '+most+' worked off')},
 // One hour as shift leader: the books balance, acting pays, it ends by itself and leaves the plant as before.
 shift(){const r=[0,1].map(act=>{const p=plant('all'),G=new Shift(p.c);p.run(120);G.start(11);assert(G.on&&p.c.random&&p.c.staffed===4);let n=0;p.run(hour+5,()=>{G.step(dt);if(!act||n++%100)return;p.c.staff(p.grid.late||waves.findLast(w=>w[0]<=G.age+60)[1]===2?6:4,0);for(const f of p.c.active)if(f.age>60)p.c.repair(f.key,0,'vor Ort')})
   assert(!G.on&&G.result&&!p.c.random&&p.c.load===1);const i=G.result.items;assert.equal(G.result.points,Math.round(i.reduce((s,q)=>s+q[2],0)));assert(act?i[4][1]>4.3&&i[4][1]<5.5:Math.abs(i[4][1]-4)<.05,'port hours '+i[4][1]);return G.result})
  assert(r[1].points>r[0].points+60&&r[1].stars===3&&r[0].stars<=1,r.map(q=>q.points).join());assert(ranks[2][0]<r[1].points+25);assert(r[1].items[5][1]<.2*r[0].items[5][1],'backlog '+r.map(q=>q.items[5][1]).join());console.log('Cockpit shift OK: '+r.map(q=>q.points+' points').join(' without, ')+' with interventions')},
 // Nothing happens by itself unless wanted. Then faults come and go, never more than two at a time.
 random(){const p=plant('line');p.run(1200);assert.equal(p.c.log.length,0);p.c.random=true;p.c.due=30;let most=0,n=0,was=0;p.run(7200,()=>{const a=p.c.active.length;most=Math.max(most,a);if(a>was)n++;was=a});assert(n>=5&&most<=2,[n,most].join());assert(p.c.log.some(l=>l.text.startsWith('Behoben (Technik)')));console.log('Cockpit random OK: '+n+' faults in two hours')}
}
// Every fault: the curve of its station falls, the repair comes by itself and the plant recovers.
const count=c=>({robots:()=>c.grid.robots.filter(r=>!r.fault).reduce((n,r)=>n,0),pack:()=>c.source('pack').count(),ring:()=>c.source('ring').count(),lift:()=>c.source('rack').count(),arm:()=>c.source('arms').count(),film:()=>c.tours.stats.wrapped})
for(const [key,side] of [['robots','grid'],['pack','grid'],['ring','grid'],['lift','line'],['arm','line'],['film','line']])parts['fault_'+key]=()=>{
 const p=plant(side,17),{c}=p;p.run(side==='grid'?2400:600); // the first wave of orders is not a normal level
 const n=key==='robots'?()=>c.source('store').count():count(c)[key],a0=n();p.run(900);const normal=n()-a0,f=c.faults.find(f=>f.key===key)
 assert(c.break_(key,p.t)&&!c.break_(key,p.t));p.run(60);const down=key==='robots'?p.grid.robots.filter(r=>r.fault):null;if(down)assert.equal(down.length,6);const still=down?.map(r=>[r.x,r.z]),b=n(),t=p.t,seen=new Set();while(f.on&&p.t-t<900)p.run(1,()=>seen.add(f.phase))
 const during=(n()-b)/(p.t-t)*900;assert(!f.on,'no end');assert.deepEqual([...seen].filter(Boolean),['Technik unterwegs','Reparatur läuft']);if(down){assert(down.every((r,k)=>r.x!==undefined&&still[k]));assert(p.grid.robots.every(r=>!r.fault))}else assert(during<.12*normal,'fault without effect '+[during,normal].join())
 const s=c.source(f.near);assert(s.marks.length===1&&s.marks[0].to>s.marks[0].from);p.run(500);const d=n();p.run(900);assert(n()-d>.7*normal,'does not recover '+[n()-d,normal].join());assert.equal(c.log.length,2)
 // By hand it is over at once.
 c.break_(key,p.t);p.run(20);assert(c.repair(key,p.t,'vor Ort')&&!f.on&&!c.repair(key,p.t));console.log('Cockpit fault OK: '+f.name+', '+Math.round(during)+' instead of '+normal+' in a quarter of an hour')}
if(process.argv[2])for(const k of process.argv[2].split(','))parts[k]()
else{const {spawn}=require('child_process'),jobs=Object.keys(parts);const next=()=>{const k=jobs.shift();if(k)spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1;next()})};for(let i=0;i<5;i++)next()}
