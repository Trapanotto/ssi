// No carton and no pallet may vanish at the doors of hall A.
const assert=require('node:assert/strict')
const load=f=>{const module={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({stdin:{contents:f.map(f=>`export * from './${f}'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,write:false}).outputFiles[0].text)(module,module.exports,require);return module.exports}
const F=load(['flow.js','transfer.js']),L=load(['loading.js']),C=load(['changeover.js'])
// Overlap of two rectangles {x,z,yaw,a,b} seen from above, negative when they are apart.
const overlap=(A,B)=>Math.min(...[A.yaw,A.yaw+Math.PI/2,B.yaw,B.yaw+Math.PI/2].map(q=>{const c=Math.cos(q),s=Math.sin(q),e=o=>Math.abs(o.a*Math.cos(o.yaw-q))+Math.abs(o.b*Math.sin(o.yaw-q));return e(A)+e(B)-Math.abs((A.x-B.x)*c+(A.z-B.z)*s)}))
let expected=0
for(let i=0;i<F.lanes;i++)for(let n=0;n<L.boxPeriod/12;n++){const o=F.order(i,n);if(o.terminal&&!o.pallet&&!o.south&&!o.cross&&o.chute<0)expected++}
const doors=[25,45].map(z=>F.boxDoor(z))
assert.equal(doors.reduce((s,d)=>s+d.count,0),expected,'cartons lost between sorter and trailers')
// Cartons for the annex in three rounds of lorries. The annex turns some of them away, then they are loaded here after all.
const {stays}=F,south=[];for(let i=0;i<F.lanes;i++)for(let n=0;n<3*L.boxPeriod/12;n++){const o=F.order(i,n);if((o.south||o.cross)&&o.terminal)south.push(o)}
south.sort((a,b)=>a.at+a.end-b.at-b.end);const due=o=>o.at+o.end,away=l=>{stays.clear();for(const o of l)stays.set(o.id,due(o));stays.news=(stays.news??0)+1},second=z=>F.boxDoor(z).opened+L.boxPeriod+1
// None at all comes over: that is the most a lorry ever gets.
away(south);const crowded=[25,45].map(z=>F.boxDoor(z,second(z)))
for(const d of [...doors,...crowded]){
 // One or two people fill every place exactly once.
 {const text=p=>p.map(v=>v.toFixed(3)).join(),places=new Set(d.events.map(e=>text(e.place)));assert(places.size===d.count&&d.events.every((e,c)=>places.has(text(L.berth(c)))),'place filled twice')}
 // The belt is a queue: cartons keep their order and their distance, no one runs faster than the belt.
 let old=null,man=null,walk=0,turn=0,most=0
 const [d0,d1]=d.duo,pair=[d.events[d0].p-6,d.events[d1-1].p+4],shared=[[pair[0],60],[d.events[Math.ceil(d0/42)*42].p-8,30],[pair[1]-40,40]]
 const dt=.05,from=-L.early,marks=[[from,130,0],[d.events[80].p,60,0],[d.done-60,d.open+d.out-d.done+61,0],...shared.map(([a,l])=>[a,l,0]),...shared.map(([a,l])=>[a,Math.min(l,d.leaves-a),1])]
 for(const [a,len,by] of marks){old=man=null
  for(let q=a;q<a+len;q+=dt){
   const n=d.taken(q),tip=d.tip(q),live=[]
   for(let c=n;c<d.count&&d.events[c].s<q;c++)live.push(d.at(c,q))
   for(let k=1;k<live.length;k++)assert(live[k-1]-live[k]>.55,'cartons overlap on the belt '+q)
   assert(live.every(x=>x<=tip-.29),'carton beyond the belt');most=Math.max(most,live.length)
   const m=by?d.helper(q):d.loader(q)
   if(m.box){
    const e=d.events[m.n],[x,y,z]=e.place
    if(q-e.p<dt)assert(Math.hypot(m.box[0]-e.stop,m.box[1]-.94,m.box[2])<.12,'carton jumps into the hands '+[m.box,e.stop])
    if(e.p+L.placed-q<dt)assert(Math.hypot(m.box[0]-x,m.box[1]-y,m.box[2]-z)<.05,'carton jumps into the wall')
    assert.equal(d.inTrailer(q),m.n)
    // On its way it goes round the stack and the end of the belt, never through them.
    const box={x:m.box[0],z:m.box[2],yaw:m.box[3],a:.275,b:.19}
    for(let c=Math.max(0,m.n-50);c<m.n;c++){const w=d.events[c].place;if(Math.min(m.box[1],w[1])+.26>Math.max(m.box[1],w[1]))assert(overlap(box,{x:w[0],z:w[2],yaw:0,a:.275,b:.19})<.03,'carton through the stack '+[m.n,c,q-e.p])}
    if(q-e.p>.1&&m.box[1]<.92)assert(overlap(box,{x:tip-1,z:0,yaw:0,a:1,b:.6})<.02,'carton through the belt '+[m.n,q-e.p])
    assert(Math.abs(m.box[2])+.275*Math.abs(Math.sin(m.box[3]))+.19*Math.abs(Math.cos(m.box[3]))<1.243,'carton through the side wall '+m.n)
   }
   if(man){
    walk=Math.max(walk,Math.hypot(m.x-man.x,m.z-man.z)/dt)
    if(!m.walk||m.walk<1){const s=Math.abs(Math.atan2(Math.sin(m.yaw-man.yaw),Math.cos(m.yaw-man.yaw)))/dt;turn=Math.max(turn,q>=d.done||q<1?0:s)}
    if(m.box&&man.box&&m.n===man.n)assert(Math.hypot(...m.box.slice(0,3).map((v,k)=>v-man.box[k]))/dt<4,'carton jumps at '+q)
    assert(Math.abs(tip-old)/dt<1.3,'belt jumps at '+q)
   }
   assert(m.x>tip-1e-9||Math.abs(m.z)>.8,'loader stands in the belt '+[q,m.x,m.z,tip])
   man=m;old=tip
  }
 }
 assert(d.inTrailer(d.open+5)===0&&d.inTrailer(d.back)===d.count,"load comes back with the empty trailer")
 assert(walk<1.9&&turn<5.2,'loader too fast '+walk+' '+turn)
 // With two at one belt every carton has one pair of hands, and they keep clear of each other.
 let near=9
 for(let q=pair[0]+4;q<pair[1];q+=.05){
  const [m,h]=[d.loader(q),d.helper(q)];if(q>d.leaves)break
  assert(!m.box||!h.box,'two cartons on the way at once');near=Math.min(near,Math.hypot(m.x-h.x,m.z-h.z))
  for(const [a,b] of [[m,h],[h,m]]){
   const body={x:b.x,z:b.z,yaw:b.yaw,a:.13,b:.23}
   if(a.box)assert(overlap({x:a.box[0],z:a.box[2],yaw:a.box[3],a:.275,b:.19},body)<-.1,'carton hits the colleague at '+q)
   assert(overlap({x:a.x+a.reach*Math.cos(a.yaw),z:a.z+a.reach*Math.sin(a.yaw),yaw:a.yaw,a:.08,b:.24},body)<-.05,'hands hit the colleague at '+q)
   assert(overlap(body,{x:d.tip(q)-1,z:0,yaw:0,a:1,b:.6})<-.03&&Math.abs(b.z)<1,'no room beside the belt at '+q)
  }
 }
 // How fast they are shows as long as cartons are waiting, at the end they wait for the next ones.
 // Without the cartons for the put-to-light wall there are gaps on the belt now and then.
 const pace=Math.min(...d.events.slice(d0,d1-42).map((e,k)=>(d.events[d0+k+42].p-e.p)/42));assert(near>.75&&pace>3.8/1.4&&pace<3.8/(doors.includes(d)?1.2:1.3),'two at the belt '+near+' '+pace)
 // The queue never reaches back to the sorter, not even while the other door is shut.
 let all=0;for(let q=from;q<L.boxPeriod+from;q+=.5){let n=0;for(let c=d.taken(q);c<d.count&&d.events[c].s<=q;c++)n++;all=Math.max(all,n)}
 assert(all<(doors.includes(d)?20:24)&&d.events.every((e,c)=>Math.abs(d.at(c,e.s+.4)-62-.4*F.speed)<1e-6),'queue '+all)
 console.log('Door',d.z,d.count,'cartons per lorry, longest queue',all,'turn',turn.toFixed(1),'two people',(d1-d0)+' cartons, '+pace.toFixed(2)+' s each, '+near.toFixed(2)+' m apart')
}
// Both lorries leave with the same load, 87 percent of 23 walls of cartons. The rest is room for everything that the
// annex can turn away, and with all of it they are full.
for(const [l,low,high] of [[doors,.865,.89],[crowded,.95,1]])assert(Math.abs(l[0].count-l[1].count)<=30&&l.every(d=>d.count>low*23*L.perWall&&d.count<=high*23*L.perWall),l.map(d=>d.count).join(' and ')+' cartons per lorry')
// What is turned away leaves with exactly one lorry, and the time of the exchange does not change. Nobody notices anything
// before the carton can be there: until 25 s after the outlet both doors look as if it had not been turned away.
{
 let s=5;const rand=()=>(s=s*16807%2147483647)/2147483647,S=new L.Loaders(F.errands),us=[-5,0,10,15,20,25]
 const look=t=>{const v=[];S.step(0,t,null);for(const z of [25,45]){const d=F.boxDoor(z,t),q=d.rel(t),g=d.gate(q);v.push(d.tip(q),d.inTrailer(q),g.door,d.lorry(t))}for(const k of [0,1]){const p=S.at(k,t);v.push(p.x,p.z,p.yaw,p.reach,p.y,...p.box??[])}return v}
 for(const share of [1,.4]){
  away([]);const list=[];let later=0
  for(const o of south){
   if(rand()>share)continue;const t=due(o),was=us.map(u=>look(t+u)),old=F.order(o.i,o.n+8);list.push(o);stays.set(o.id,t);stays.news++
   us.forEach((u,k)=>look(t+u).forEach((v,j)=>assert(Math.abs(v-was[k][j])<1e-9,'the door knows too early about '+o.id+' '+[u,j,v,was[k][j]])))
   const c=F.order(o.i,o.n),b=F.boxDoor(c.door,c.at+c.end-1);assert(!c.south&&!c.cross&&c.chute<0&&c.end>c.sortAt+2&&b.index.has(c.i*1000+c.last%(L.boxPeriod/12)),'turned away and not loaded '+o.id);later+=F.order(o.i,o.n+8).end>old.end
  }
  for(const o of list){const c=F.order(o.i,o.n);let p=F.cartonPose(c,o.end-1);for(let t=o.end-1;t<c.end;t+=.1){const q=F.cartonPose(c,t);assert(Math.hypot(...[0,1,2].map(k=>q[k]-p[k]))<.45,'jump at the outlet');p=q}}
  const all=[25,45].flatMap(z=>[-1,0,1,2,3].map(k=>F.boxDoor(z,second(z)+(k-1)*L.boxPeriod)));assert.equal(all.reduce((n,d)=>n+d.count-F.boxDoor(d.z).count,0),list.length,'turned away and lost');assert(all.every(d=>d.done===F.boxDoor(d.z).done))
  console.log(list.length,'cartons turned away at the outlet to the annex, all of them loaded')
 }
}
away(south)
// The exchange step by step: nobody pulls a leveller from under the belt, no lorry moves with an open door, nothing slides or jumps.
for(const d of doors){
 let old=null,top=0,back=0,side=0,empty=0,travelled=0
 for(let u=0;u<=C.opening.belt+1;u+=.05){
  const g=d.gate(d.done+u),tip=d.tip(d.done+u),half=u<200,p=g.rig,m=d.loader(d.done+u)
  if(g.curtain<1)assert(tip<78.2,'roller door on the belt '+u)
  if(g.bridge<1)assert(g.curtain===0&&Math.hypot(m.x-78.2,m.z-2.87)<.1,'leveller moves under somebody '+u)
  if(g.door<1)assert(g.bridge===0,'door closes on the leveller '+u)
  if(g.door<1&&g.door>0)assert(m.x<78.5,'somebody under the door '+u)
  if(!g.docked)empty+=.05
  if(p){
   assert(g.door===0&&g.bridge===0,'lorry moves with an open door '+u)
   // No building, no other lorry in front of a door, no fence.
   for(const s of [0,6,12,17]){const x=p.x-2.9+s*Math.cos(p.yaw),z=p.z+s*Math.sin(p.yaw);assert(!(x>105&&x<145&&z<-81)&&x<176&&z<106&&(Math.abs(z-d.z)<2.2||x>104),'lorry drives into something '+[u,x,z])}
   assert(Math.abs(p.joint)<.7&&Math.abs(p.steer)<.8,'bend too tight '+[u,p.joint,p.steer])
   if(old){
    const dx=p.x-old.x,dz=p.z-old.z,v=(dx*Math.cos(old.yaw)+dz*Math.sin(old.yaw))/.05;if(Math.hypot(dx,dz)>1)throw Error('lorry jumps '+u)
    top=Math.max(top,v);back=Math.min(back,v);side=Math.max(side,Math.abs(-dx*Math.sin(old.yaw)+dz*Math.cos(old.yaw))/.05);travelled+=Math.abs(v)*.05
   }
  }
  old=p
 }
 assert(top<4.3&&back>-1.6&&back<-1&&side<.05,'speed of the lorry '+[top,back,side])
 const [a,b]=[.01,-.01].map(e=>d.gate(d.done+C.times.dock+e));assert(!a.rig&&Math.abs(b.rig.x-C.axle)<.01&&Math.abs(b.rig.z-d.z)<1e-6,'jump into the dock')
 const first=L.boxPeriod-d.events[d.count-1].p+d.events[0].p;assert(first>540&&first<660,'exchange takes '+first)
 console.log('Exchange',d.z,'last to first carton',first.toFixed(0),'s, dock empty',empty.toFixed(0),'s, lorry drives',travelled.toFixed(0),'m')
}
// Both loaders through the exchange of either lorry: always in one piece, clear of belts and rails, in time. First as in the
// timetable, then with everything that the annex can turn away.
// eye and see also get the seconds on the visitor's watch, which runs on when the plant waits.
const until=(S,k,from,to,eye,see)=>{let t=from,held=0;for(let n=0;n<(to-from)*20;n++){const go=Math.min(.05,Math.max(0,S.due-t));held+=.05-go;t+=go;S.step(.05,t,eye?.(n*.05));see(t,S.at(k,t),n*.05)}return held}
for(const more of [false,true])for(const k of [0,1]){
 away(more?south:[]);const S=new L.Loaders(F.errands),a=S.list[k],start=a.home.opened+a.home.done-4+(more?L.boxPeriod:0);S.step(.05,start,null);assert.equal(a.guest.count>890,more)
 let old=null,road=0,over=0
 const see=(t,p)=>{
  if(old){const v=Math.hypot(p.x-old.x,p.z-old.z)/.05,w=Math.abs(Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw)))/.05;assert(v<1.8&&w<5.2,'loader jumps '+[t-start,v,w,p.x,p.z])}
  old=p;if(!p.road)return
  road+=.05;const z=Math.abs(p.z-35)
  if(z<4.2){assert(Math.abs(p.x-C.stairs.x)<.1&&(z>1.14||C.climb(p.z)===C.stairs.top),'through the line of WA 10 '+[p.x,p.z]);over+=.05}
  for(const b of [25,45]){const v=Math.abs(p.z-b);assert(p.x<62.6||p.x>76.9||v>.85,'through the belt '+[p.x,p.z])}
  for(const r of [30.9,39.1])if(p.x>57&&p.x<61)assert(Math.abs(p.z-r)>.6||Math.abs(p.x-C.stairs.x)<.3,'beside the stairs')
 }
 assert.equal(until(S,k,start,start+700,null,see),0,'plant waits for nobody')
 assert(road>95&&road<130&&over>20&&S.list[k].lag===0,'way between the doors '+[road,over])
 // Somebody stands on the stairs: the loader stops in front, makes up for it, and only a wait that is longer than the time
 // in hand holds the plant.
 const spare=a.begin-a.arrive;assert(spare>10&&a.begin-3<150,'time in hand '+spare)
 for(const wait of [12,80]){
  const high=Math.max(0,wait-spare),low=Math.max(0,high-16)
  const T=new L.Loaders(F.errands),eye={x:59.3,z:35};let near=9,began=0;T.step(.05,start,null);old=null
  const held=until(T,k,start,start+700,s=>{if(!began&&T.list[k].blocked)began=s;return began&&s-began>wait?null:eye},(t,p,s)=>{see(t,p);if(!began||s-began<=wait)near=Math.min(near,Math.hypot(p.x-eye.x,p.z-eye.z))})
  assert(near>.7&&held>=low&&held<=high&&T.list[k].lag===0,'visitor on the stairs '+[wait,near,held])
 }
 // On the floor beside the stairs nobody is in the way of a person up there.
 {const T=new L.Loaders(F.errands());let stopped=0;T.step(.05,start,null)
  until(T,k,start,start+700,()=>({x:60.1,z:34.6}),()=>{if(T.list[k].blocked)stopped+=.05});assert.equal(stopped,0,'a visitor beside the stairs stops the loader')}
 // Somebody between door and panel holds up the exchange, and with it the plant, but nobody walks through anybody.
 {const T=new L.Loaders(F.errands),eye={x:77.9,z:a.home.z+2.2};let near=9;T.step(.05,start,null);old=null
  const held=until(T,k,start,start+70,s=>s<30?eye:null,(t,p,s)=>{see(t,p);if(s<30)near=Math.min(near,Math.hypot(p.x-eye.x,p.z-eye.z))})
  assert(near>.6&&near<.8&&held>12&&held<20,'visitor at the panel '+[near,held])}
}
// Pallets out: distance on the line, no movement of the trailer while one is on the way. A whole lorry with its change.
const P=F.palletDoor();let near=9,top=0,shut=0,queue=0
{const rows=[];for(let b=-3;b<9;b++)for(let k=0;k<3;k++)rows.push([k,P.starts[k]+F.palletBeat*b])
 let past=null
 for(let t=P.starts[0]+F.palletBeat;t<P.starts[0]+F.palletBeat+P.period;t+=.1){
  const s=P.state(t),now=rows.map(([k,a])=>t>=a&&t<P.end(k,a)?P.at(k,a,t):null),x=now.filter(v=>v!==null).sort((a,b)=>a-b)
  for(let i=1;i<x.length;i++)near=Math.min(near,x[i]-x[i-1])
  if(x.some(v=>v>72.6))assert(s.state==='open'&&s.bridge===1,'pallet on its way without a trailer '+t)
  if(s.door<1)shut+=.1;queue=Math.max(queue,x.filter(v=>v<72.6).length)
  if(past)now.forEach((v,i)=>{if(v!==null&&past[i]!==null)top=Math.max(top,Math.abs(v-past[i])/.1);if(v===null&&past[i]!==null)assert(Math.min(...Array.from({length:L.berths},(_,k)=>Math.abs(L.palletBerth(k)-past[i])))<.02&&s.count>0,'pallet vanishes at '+past[i])})
  past=now
 }}
assert(near>1.25&&top<1.02,'pallet distance '+near+' '+top)
// The lorry leaves full, the driver has minutes for it, and there is room on the line for what comes meanwhile.
assert.equal(P.rows.length,L.berths);assert(L.changeTime>=240&&shut<P.period*.3&&queue<=11,'change '+[L.changeTime,shut,queue])
// The pallets of the lane whose articles are followed find the door open.
{const k=F.cells.findIndex((_,k)=>F.rounds.some(r=>!r.taken&&r.j===3+4*k)),own=P.rows.filter(r=>r.k===k);assert(own.length===3&&own.every(r=>r.segs.length===2),'followed pallet has to queue')}
// Pallets in: what leaves the trailer equals what it brought.
for(let k=0;k<3;k++){let brought=0,left=0,last=null
 for(let n=0;n<40;n++)for(let q=0;q<F.palletBeat;q+=1){const s=L.inbound(n+3*k,q);if(last){if(s.count>last.count){assert(s.away&&s.door===0,'filled in view');brought+=s.count-last.count}else left+=last.count-s.count;if(s.count===last.count&&q>1)assert(Math.abs(s.shift-last.shift)<1.05)}last=s}
 assert(brought>=30&&Math.abs(brought-left)<=10,'inbound '+brought+' '+left)}
// Containers in hall B: every crate leaves its own place in the wall, in the hands of the
// person, and ends on the belt. The next one starts where the wall still stands.
{const seen=new Set()
 for(let k=0;k<L.perContainer;k++){
  const at=L.crateAt(k),key=at.slice(0,3).map(v=>v.toFixed(2)).join();assert(!seen.has(key),'two crates in one place '+key);seen.add(key)
  let old=null
  for(let q=0;q<=L.fetchTime+1e-9;q+=.02){
   const m=L.unloader(k,q,1.09)
   if(m.box){
    if(!old)assert(Math.hypot(...[0,1,2].map(i=>m.box[i]-at[i]))<.12,'crate jumps into the hands '+k+' '+m.box+' '+at)
    else assert(Math.hypot(...[0,1,2].map(i=>m.box[i]-old[i]))/.02<4.5,'crate jumps '+k+' at '+q)
    old=m.box
   }
  }
  assert(old&&Math.hypot(old[0]-L.crateDrop(k),old[1]-1.09,old[2])<.06,'crate does not reach the belt '+k+' '+old)
 }
 assert.equal(seen.size,L.perContainer)
 // From the belt the person walks to the next case. Four cases follow each other, then the next pallet has to come first.
 let past=null
 for(let k=0;k<L.perContainer;k++)for(let q=0;q<4.2;q+=.02){
  const m=L.unloader(k,q,1.09,k%4<3?q-4.2:-9)
  if(past)assert(Math.hypot(m.x-past.x,m.z-past.z)<.03&&Math.abs(m.yaw-past.yaw)<.1,'the person jumps to case '+k+' at '+q.toFixed(2)+': '+[past.x,past.z,past.yaw,m.x,m.z,m.yaw].map(v=>v.toFixed(2)))
  past=m
 }}
console.log('Pallets keep',near.toFixed(2),'m distance, up to '+queue+' wait while the lorry changes, door shut '+shut.toFixed(0)+' s of '+P.period+'; every carton and pallet of hall A is accounted for')
