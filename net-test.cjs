// The network of the FastBots: a timetable without conflicts, smooth drives, closed circuits of bots and totes, and the
// right of way when somebody stands in the field.
//   node net-test.cjs [plan|person|day] [seed] [seconds] [runs]
const assert=require('node:assert/strict'),part=process.argv[2]
const N=(()=>{const module={exports:{}};new Function('module','exports',require('esbuild').buildSync({stdin:{contents:"export * from './net.js';export * from './fleet.js';export {table} from './net-table.js'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(module,module.exports);return module.exports})()
let seed=(+process.argv[3]||1)*7919;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,r2=x=>Math.round(x*100)/100,mod=(a,b)=>((a%b)+b)%b
const {net,table,period}=N,all=f=>new Set(table.map(f)).size,one=f=>{const l=Array(12).fill(0);table.forEach(r=>{const k=f(r);if(k>=0)l[k]++});assert.deepEqual(l,Array(12).fill(1))}
if(!part||part==='plan'){
 // Every tote of an aisle, every beat of a station and every next round exactly once.
 assert.equal(table.length,96);for(const f of [r=>r[0]*8+r[1],r=>r[2]*8+r[3],r=>r[7],r=>r[11]])assert.equal(all(f),96)
 // Eight articles per tote: one tote per station gets empty in a period, and one per aisle comes from the filling.
 table.forEach((r,n)=>assert.equal(table[r[11]][13],(r[13]+1)%8,'Reihe '+n));one(r=>r[13]===7?r[2]:-1);one(r=>r[13]===0?r[0]:-1)
 assert.equal(net.rounds.filter(r=>r.brings).length,84)
 // The circuit of the totes follows from the bots: back with a later one, into the rack, out after two or three turns.
 for(const r of net.rounds){const by=net.serving.get(r.j*8+mod(r.m+N.later,8)),home=net.rounds[by.next],k=mod(home.k+N.stored,8),to=net.rounds[r.tote]
  assert.equal(by.load,r);assert.equal(to.i,home.i);assert.equal(mod(to.k-k,8),mod(N.leaves[table.find(q=>q[0]===home.i&&q[1]===k)[12]],8),'Regal '+r.n)}
 for(let i=0;i<12;i++)for(let l=0;l<4;l++)assert.equal(new Set(table.filter(r=>r[0]===i&&r[1]%4===l).map(r=>r[12])).size,1,'eine Wahl je Gasse und Ebene')
 // Speeds and accelerations, heading along the way, the deck without a jump. The next round begins where this one ends.
 let v=0,acc=0,side=0;for(const r of net.rounds){const h=.02;let old=null,was=null;for(let s=0;s<r.long-h;s+=h){const p=r.at(s),q=r.at(s+h),dx=q[0]-p[0],dz=q[1]-p[1],w=Math.hypot(dx,dz)/h;v=Math.max(v,w)
   if(w>.15){const e=Math.atan2(dx,dz)-(p[2]+q[2])/2;assert(Math.abs(Math.sin(e))<.03&&Math.cos(e)>0,'Fahrtrichtung')}
   if(was!==null){acc=Math.max(acc,Math.abs(w-was)/h);side=Math.max(side,w*Math.abs(mod(p[2]-old+Math.PI,2*Math.PI)-Math.PI)/h)}was=w;old=p[2];assert(Math.abs(r.deck(s+h)-r.deck(s))<.012)}
  const e=r.at(r.long),to=net.rounds[r.next],f=to.at(0);assert(Math.hypot(e[0]-f[0],e[1]-f[1])<1e-6&&Math.abs(Math.sin((e[2]-f[2])/2))<1e-6&&Math.abs(r.deck(r.long)-to.deck(0))<1e-6)
  assert(Math.abs(r.deck(0)-.72)<1e-6&&Math.abs(r.deck(r.there)-.72)<1e-6&&r.deck(r.there+1.1)<.56&&Math.abs(r.deck(r.turned)-(r.brings?.72:.55))<1e-6)}
 assert(v<=2.41&&acc<1.25&&side<1.45,[v,acc,side].join())
 // Totes reach a station in the order of its beats and within the window, always with a few seconds in between.
 let gap=99;for(const r of net.rounds){assert(r.combed>=N.arrive[0]-1e-6&&r.combed<=N.arrive[1]+1e-6);const q=net.serving.get(r.j*8+(r.m+1)%8);gap=Math.min(gap,12+q.combed-r.combed)}assert(gap>=6-1e-6)
 // No two bots within 1.6 m, even if one of them is half a second early or late.
 let near=9,close=9;const h=1/16,n=Math.round(period/h),at=net.bots.map(b=>Array.from({length:n+16},(_,k)=>net.pose(b,(k-8)*h)))
 for(let i=0;i<at.length;i++)for(let j=i+1;j<at.length;j++)for(let k=0;k<n;k++){const p=at[i][k+8],q=at[j][k+8];if(Math.abs(p[0]-q[0])>4||Math.abs(p[1]-q[1])>4)continue
  near=Math.min(near,Math.hypot(p[0]-q[0],p[1]-q[1]));for(let d=-8;d<=8;d+=2){const e=at[j][k+8+d];close=Math.min(close,Math.hypot(p[0]-e[0],p[1]-e[1]))}}
 assert(near>1.6&&close>1.6,[near,close].join())
 const loaded=(96+84)/192,combed=net.rounds.map(r=>-r.combed).sort((a,b)=>a-b)
 console.log('Fahrplan OK:',net.bots.length,'Bots in',net.rings.length,'Ringen, kleinster Abstand',r2(near),'m, bei halber Sekunde Verschiebung',r2(close),'m, Tempo',r2(v),'m/s, längs',r2(acc),'quer',r2(side),'m/s², beladen',r2(loaded*100),'% der Fahrten, Reserve an der Station',r2(combed[0]+17.8),'bis',r2(combed[95]+17.8),'s, Folge',r2(gap),'s')
}
// Somebody in the field: nobody comes too close, and afterwards everybody finds back into the timetable.
const distance=l=>{let m=99;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const x=l[i].x-l[j].x,z=l[i].z-l[j].z;if(x<3&&x>-3&&z<3&&z>-3)m=Math.min(m,x*x+z*z)}return Math.sqrt(m)}
if(!part||part==='person')for(const time of process.argv[4]?[+process.argv[4]]:[10,30,60]){
 const fleet=new N.Fleet(),runs=+process.argv[5]||20;let lost=0,near=9,most=0,slow=0,cases=0,met=0
 for(let n=0;n<runs;n++){
  fleet.reset(rnd()*960);const p={x:-54+rnd()*76,z:-5+rnd()*18},from=fleet.time;let back=0,t=0,hit=false
  for(;t<time+300&&!back;t+=.1){fleet.step(.1,t<time?p:null);near=Math.min(near,distance(fleet.vehicles));hit||=fleet.vehicles.some(b=>b.blocked);if(t>=time&&fleet.vehicles.every(b=>fleet.time-b.clock<.05))back=t-time}
  const gone=t-(fleet.time-from);lost+=gone;most=Math.max(most,gone);if(gone>.05)cases++;if(hit)met++;slow=Math.max(slow,back);assert(back,'nicht erholt '+JSON.stringify(p))}
 assert(near>1.3,'zu nah '+near);console.log('Person',time,'s im Feld,',runs,'Fälle, davon',met,'im Weg: Anlage hält in',cases,'Fällen, verliert im Mittel',r2(lost/runs),'s, höchstens',r2(most),'s, wieder im Plan nach höchstens',r2(slow),'s, kleinster Abstand',r2(near),'m')
}
if(!part||part==='day'){
 // A long time with somebody walking about: here and there, now and then standing still.
 const fleet=new N.Fleet(),hours=+process.argv[4]||2,t0=process.cpuUsage();let p={x:-30,z:4},goal=p,rest=0,near=9,close=9,blocked=0,all=0
 for(let t=0;t<hours*3600;t+=.1,all++){
  if(rest>0)rest-=.1;else{const d=Math.hypot(goal.x-p.x,goal.z-p.z);if(d<.2){rest=rnd()<.5?rnd()*25:0;goal=rnd()<.3?{x:-120,z:4}:{x:-56+rnd()*80,z:-6+rnd()*20}}else p={x:p.x+(goal.x-p.x)/d*Math.min(d,.14),z:p.z+(goal.z-p.z)/d*Math.min(d,.14)}}
  fleet.step(.1,p);near=Math.min(near,distance(fleet.vehicles));for(const b of fleet.vehicles){if(b.blocked)blocked++;close=Math.min(close,Math.hypot(b.x-p.x,b.z-p.z))}}
 const asked=all*.1;for(let t=0;t<300;t+=.1)fleet.step(.1,null)
 assert(near>1.3&&fleet.vehicles.every(b=>fleet.time-b.clock<.01),'nicht erholt');assert(blocked>0)
 console.log('Besuch',hours,'h: kleinster Abstand der Bots',r2(near),'m, zur Person',r2(close),'m, Anlage lief',r2((fleet.time-300)/asked*100),'% der Zeit, Rechenzeit',Math.round(process.cpuUsage(t0).user/(all+3000)/5),'µs je Schritt')
}
