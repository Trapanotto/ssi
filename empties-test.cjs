// Empties return at WE 20: no tote and no pallet appears or vanishes, nothing jumps, nothing stands in anything else,
// the truck keeps to its floor, and the case picking never waits for totes while the lorries change.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * as E from './empties.js';export * as D from './depal.js';export * as T from './totes.js';export * as C from './channel.js';export {Tours} from './tours.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {E,D,T,C,Tours}=load(),dt=.05,turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
// ---- Site
{
 for(let i=0;i<18;i++){const a=E.berth(i);assert(a.x-.6>-87.83&&a.x+.6<-80.3&&Math.abs(a.z-E.gateZ)+.4<1.24,'does not fit into the trailer')}
 assert(Math.abs(E.lowY+C.wood-T.deck)<1e-9,'a step between pallet and belt');assert(E.packZ-.6>T.mid+T.tote.d/2,'pallet below the belt');assert(E.feedX+E.close*(E.waits-1)<=E.pushX-1.05+1e-9,'no room for the waiting pallets')
 assert(E.startX<-56&&E.readyX<-56&&E.feedX>-78,'outside its area')
}
// What stands around the ways of the truck: x, x, z, z. Walls, conveyors, fences, columns, the foot way, and the
// viewpoints in the aisle where a visitor stands.
const walls=[[-81,-78.2,60,93.4],[-81,-78.2,96.6,110],[-73.55,-62.35,97.3,98.5],[-66.17,-63.47,96.15,99.02],[-66,-36,96.55,97.25],[-27.4,-20,96,97.8],[-62.35,-60.85,96.2,97.6],[-59.45,-39.9,91.3,92.4],[-80,-45,60,85.75],[-53.8,-42.85,91.05,97.95],[-47.45,-46.55,98.85,99.35],[-40.4,-38.45,99.4,100],
 [-35.05,-34.75,96.4,97.4],[-31.5,-31.2,96.4,97.4],[-28.31,-27.69,87.67,88.33],[-20.6,-12,95.3,98.5],[-11.6,3.1,92.5,101.3],[-.31,.31,87.67,88.33],[5.88,7.22,91.15,100.65],[8.2,14.85,92.7,101],[-80,80,102.05,104],[-10.1,-9.7,89.1,89.5],[-11.1,-10.7,91.4,91.8],
 [-60.83,-59.87,98.07,98.63],[-63.35,-62.85,95.57,95.87],[-69.66,-68.94,90.6,90.8],[-56.76,-56.04,101.89,102.1],[5.8,5.9,92.13,93.17],[7.2,7.3,92.13,93.17]]
const grid=(m,l0,l1)=>{const s=Math.sin(m.a),c=Math.cos(m.a),p=[];for(const u of [-.39,0,.39])for(let k=0;k<=8;k++){const l=l0+(l1-l0)*k/8;p.push([m.x+l*s+u*c,m.z+l*c-u*s])}return p}
const hit=(list,w,e=.04)=>list.find(([x,z])=>x>w[0]+e&&x<w[1]-e&&z>w[2]+e&&z<w[3]-e),half=p=>{const c=Math.abs(Math.cos(p.a??0)),s=Math.abs(Math.sin(p.a??0));return [.6*c+.4*s,.6*s+.4*c]}
function run(hours,o={}){
 const line=new T.ToteLine(dt,1150);if(o.seed)line.seed=2027+o.seed*7919;const tours=new Tours(line),q=new D.CasePick(line,o.seed?11+o.seed*104729:11),B=q.back,m=B.truck,n=Math.round(hours*3600/dt),was={...B.stats},sorted=line.stats.sorted
 const totes=()=>B.pallets.reduce((n,p)=>n+(p.stacks??[]).reduce((n,s)=>n+s.totes.length,0),0)+B.stacks.reduce((n,s)=>n+s.totes.length,0)+(B.unit?.totes.length??0)-(B.unit?.totes[0]?.group?1:0),wood=()=>B.pallets.length+B.piles.reduce((n,p)=>n+p.list.length,0)
 const start=[totes(),wood(),q.stats.empties],r={least:99,most:0,high:0,dry:0,longest:0,near:9,braked:0,work:0,q,line,B,tours};let dry=0
 for(let i=1;i<=n;i++){
  o.each?.(i*dt,r);const seen=new Set([...B.pallets,...B.piles,...B.loose]),unit=B.unit,ready=B.ready;line.step()
  for(const p of [...B.pallets,...B.piles,...B.loose])if(seen.has(p)){const d=Math.hypot(p.x-p.x0,p.y-p.y0,p.z-p.z0);assert(d<(p.x<-80?4:3)*dt,'jumps '+d.toFixed(3)+' at '+[p.x0,p.y0,p.z0,p.x,p.y,p.z].map(v=>v?.toFixed(2)))}
  if(unit&&unit===B.unit)for(const t of unit.totes)assert(Math.hypot(t.x-t.x0,t.y-t.y0)<1.6*dt,'tote jumps in the destacker')
  if(ready&&B.ready!==ready){const t=q.totes.at(-1);assert.equal(t,ready,'another tote than the one that was ready');assert(Math.abs(t.x-E.startX)<.05&&t.y===T.deck&&t.z===T.mid);assert.equal(t.group.job.tour,t.tour,'a tote changes its colour')}
  assert(Math.hypot(m.x-m.x0,m.z-m.z0)<2.5*dt&&turn(m.a,m.a0)<1.4*dt&&Math.abs(m.lift-m.lift0)<.62*dt,'truck jumps '+[m.x-m.x0,m.z-m.z0,m.a-m.a0,m.lift-m.lift0])
  // The load wheels roll, they never slide sideways.
  assert(Math.abs((m.x-m.x0)*Math.cos(m.a)-(m.z-m.z0)*Math.sin(m.a))<4e-3,'truck slides sideways')
  if(line.rate===1&&!B.ready&&q.due<0&&i>1200){r.dry+=dt;dry+=dt;r.longest=Math.max(r.longest,dry)}else dry=0;if(m.state!=='Bereit')r.work++
  if(i%20===0){r.least=Math.min(r.least,B.feed.length);r.most=Math.max(r.most,q.empties);r.high=Math.max(r.high,...B.piles.map(p=>p.list.length))}
  if(i%(o.rough?100:12)===0)check();if(i%(o.rough?200:10)===0)books()
 }
 function check(){
  const tall=p=>C.wood+(p.stacks?.length||p.totes?.length?1.22:p.left?C.loadH(p.article):0),l=[...new Set([...B.pallets,...q.pallets,...line.pallets])].map(p=>[p,p.y??C.base,tall(p)]).concat(B.piles.map(p=>[p,p.y,p.list.length*C.wood]))
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const [a,y,h]=l[i],[b,Y,H]=l[j],dx=Math.abs(a.x-b.x);if(dx>1.5)continue;const [u,v]=half(a),[s,t]=half(b);assert(dx>u+s-.004||Math.abs(a.z-b.z)>v+t-.004||y>Y+H-.004||Y>y+h-.004,'pallets in each other at '+[a.x,a.z,y,b.x,b.z,Y].map(v=>v.toFixed(2)))}
  const s=B.loose;for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++)assert(Math.abs(s[i].x-s[j].x)>.385||Math.abs(s[i].z-s[j].z)>.588,'stacks in each other at '+[s[i].x,s[i].z,s[j].x,s[j].z].map(v=>v.toFixed(2)))
  // Body and driver keep off everything. The forks reach over the places where they fetch and set down.
  const over=m.lift>.45||Math.abs(m.z-C.beltZ)<.01&&m.x>-61,at=(p,w)=>[...p||[],'in',...w].map(v=>v.toFixed?.(2)??v).join(' ');for(const w of walls){const a=hit(grid(m,-2.32,-.92),w);assert(!a,'truck in '+at(a,w));const b=!over&&hit(grid(m,-.9,.33),w);assert(!b,'forks in '+at(b,w))}
  if(m.held&&m.held.y<.35){const p=m.held,[u,v]=half(p);for(const w of walls)assert(!hit([[-1,-1],[1,-1],[-1,1],[1,1],[0,1],[0,-1]].map(([a,b])=>[p.x+a*u*Math.abs(Math.cos(2*m.a))**.5,p.z+b*v]),w),'load in '+at([p.x,p.z],w))}
  if(B.dock.door<1||B.dock.bridge<1||B.dock.d>0)assert(m.x>-77.2,'truck in a closed door');if(m.x<-79)for(const [x,z] of grid(m,-2.32,.33))assert(Math.abs(z-E.gateZ)<1.24&&x>-88,'in the wall of the trailer')
  // Below the raised tote way there are 2.8 m.
  if(Math.abs(m.z-T.mid)<2.6&&Math.abs(m.x-E.underX)<1)assert(Math.max(2.1,m.held?m.held.y+m.held.list.length*C.wood:0)<2.72,'pile too high for the tote way')
 }
 // Books: whatever comes in with the lorries is here, with the robots or on the lorry back.
 function books(){
  const d=k=>B.stats[k]-was[k];assert.equal(totes(),start[0]+16*d('came')-d('totes'),'tote lost');assert.equal(wood(),start[1]+d('came')+q.stats.empties-start[2]-d('used')-d('swapped'),'wood lost')
  for(const t of q.totes)if(t.tour!==undefined)assert.equal(t.group.job.tour,t.tour);assert(B.plan.length<45&&B.chain.length<4&&B.stacks.length<9&&B.feed.length<=E.waits,'a list grows '+[B.plan.length,B.chain.length,B.stacks.length,B.feed.length])
 }
 return Object.assign(r,{work:r.work/n,d:Object.fromEntries(Object.keys(was).map(k=>[k,B.stats[k]-was[k]])),sorted:line.stats.sorted-sorted,emptied:q.stats.empties-start[2]})
}
const share=(a,b)=>Math.round(100*a/b)+' %',say=r=>`${r.d.totes} totes to the robots, ${r.d.pallets} pallets emptied, ${r.d.lorries} lorries, ${r.d.used} pallets to the robot, ${r.d.swapped} back to the suppliers`
const parts={
 // As many as the case picking takes, without a pause while the lorries change. Wood in and out of the hall add up.
 normal(){const r=run(3),{d}=r;assert(r.sorted>=1500,'only '+r.sorted+' totes sorted');assert(d.lorries>=5&&d.stacks>=5&&d.swapped>45,JSON.stringify(d));assert(r.least>=2,'nearly ran dry: '+r.least);assert(r.longest<2,'no tote for '+r.longest+' s');assert(r.high<=E.stackMax&&r.work<.85)
  assert(Math.abs(d.used-d.totes/16)<6,'the robot uses '+d.used+' pallets, '+d.totes/16+' have come');console.log(`Empties normal OK: ${say(r)} in 3 h, at least ${r.least} of ${E.waits} places taken, driver busy ${share(r.work,1)}`)},
 // Behind: the robots take nothing for 40 minutes. Everything fills up and waits, the lorry stays at the gate.
 full(){let feed=0,gate='';const r=run(2.5,{each(t,{q,B}){q.flow=t<2400?()=>{}:D.CasePick.prototype.flow;if(t<2400){feed=Math.max(feed,B.feed.length);gate=B.dock.state}}});assert.equal(feed,E.waits);assert.equal(gate,'Entladung');assert(r.sorted>620,'does not recover '+r.sorted);console.log(`Empties jam OK: ${feed} pallets wait, then ${say(r)}`)},
 // In front: no lorry comes for an hour. The places run empty, the robots wait, afterwards all goes on.
 late(){let life=null,least=9;const r=run(3,{each(t,r){const l=r.B.lives,i=l.length-1;if(t<dt*1.5){life=l[i];l[i]={next(){}}}if(t>=4500&&l[i]!==life)l[i]=life;if(t<4500)least=Math.min(least,r.B.feed.length)}});assert.equal(least,0);assert(r.d.lorries>=3&&r.sorted>900,'does not recover '+r.sorted);console.log(`Empties without lorries OK: ${least} pallets left, afterwards ${r.d.lorries} lorries, ${r.sorted} totes sorted in 3 h`)},
 // The stop button of the line at any moment: truck, lorry and machines stand still, afterwards all goes on.
 halt(){let stood=0,held=null;const r=run(1.2,{each(t,{line,B}){const m=B.truck,k=t%127;line.halt=k>100;
  if(line.halt&&k>103){const w=JSON.stringify([B.pallets.map(p=>[p.x,p.y,p.z]),B.piles.map(p=>[p.x,p.y,p.z]),B.loose.map(s=>[s.x,s.z]),m.x,m.z,m.a,m.lift,B.grip.y,B.plate.z,B.dock.d]);if(held)assert.equal(w,held,'something moves');else stood++;held=w}else held=null}});assert(stood>25&&r.d.totes>300,JSON.stringify(r.d));console.log(`Empties stop OK: stands still ${stood} times and goes on, ${say(r)}`)},
 // Somebody stands in the way of the truck, everywhere on its ways: it brakes before it touches and goes on afterwards.
 person(){
  let near=9,braked=0,fair=false,was=null;const stand=[[-73,93],[-75.6,98.5],[-68,99.6],[-45,101.2],[-33.4,96],[-20,90.4],[9.5,91.5],[-66,91.8],[-73,97],[-34.2,100.5]],gap=(m,s)=>{const c=Math.cos(m.a),i=Math.sin(m.a),x=s[0]-m.x,z=s[1]-m.z,l=x*i+z*c,b=x*c-z*i;return Math.hypot(Math.max(0,l-.4,-2.32-l),Math.max(0,Math.abs(b)-.42))}
  const r=run(3,{each(t,{line,B}){const k=Math.floor(t/37)%(2*stand.length),s=stand[k>>1],m=B.truck,here=k%2===0;line.eye=here?{x:s[0],z:s[1],dx:0,dz:1}:null;if(!here){was=null;return}const d=gap(m,s);if(was!==s){fair=d>1.9;was=s}if(fair&&Math.hypot(m.x-m.x0,m.z-m.z0)>.02)near=Math.min(near,d);if(m.state==='Person erkannt')braked++}})
  assert(near>.12,'run over '+near);assert(braked>400&&r.d.stacks>=3&&r.sorted>1100,JSON.stringify([braked,r.d,r.sorted]))
  // Right behind the truck when it has just begun to turn: its rear end does not pass there.
  let rear=9,turns=0,s=null,until=0
  run(1.5,{each(t,{line,B}){const m=B.truck;if(s){rear=Math.min(rear,gap(m,s));if(t>until){s=line.eye=null;until=t+9}}else if(t>until&&m.state==='Dreht'&&Math.abs(m.spin)>.02){const a=m.a+.5*Math.sign(m.spin);s=[m.x-2.65*Math.sin(a),m.z-2.65*Math.cos(a)];line.eye={x:s[0],z:s[1],dx:0,dz:1};until=t+6;turns++}}})
  assert(turns>20&&rear>.35,'turns into somebody '+[turns,rear]);console.log(`Empties person in the way OK: the moving truck keeps ${near.toFixed(2)} m, the turning one ${rear.toFixed(2)} m, ${say(r)}`)},
 // One trouble after the other, half an hour each: every machine of the chain fails, somebody stands in every lane.
 // In the half hour that follows all goes on.
 trouble(){
  const at=(x,z)=>(on,{line})=>{line.eye=on?{x,z,dx:0,dz:1}:null},list={'channel store':(on,{q})=>{q.store.car.halt=on},'one robot':(on,{q})=>{q.arms[0].fault=on},'both robots':(on,{q})=>{for(const m of q.arms)m.fault=on},wrapper:(on,{tours})=>{tours.wrapper.fault=on},destacker:(on,{B})=>{B.grip.fault=on},'stop button':(on,{line})=>{line.halt=on},
   'person at the gate':at(-73,95),'person south':at(-45,101.2),'person in the aisle':at(-20,90.4),'person at the robot':at(9.5,91.5),'person at the exchange pallets':at(-66,91.8),'high demand':(on,{q})=>{q.pace=on?.8:1}},names=Object.keys(list),after=[];let half=0
  const r=run(names.length,{rough:true,each(t,r){const k=Math.floor(t/3600+1e-9),u=t-k*3600,n=r.line.stats.sorted;if(k<names.length)list[names[k]](u<1800,r);if(Math.abs(u-1800)<dt/2)half=n;if(u<dt/2&&k)after.push(n-half)}})
  names.forEach((n,k)=>assert(after[k]>(n==='person at the gate'?170:230),'after '+n+' only '+after[k]+' totes in half an hour'));console.log('Empties trouble OK: '+names.map((n,k)=>n+' '+after[k]).join(', ')+' totes in the half hour after it')}
}
// A whole day each with other orders, a visitor who stands around, a destacker that fails now and then: nothing locks up,
// nothing piles up, and at every hour as much wood has come as has gone.
for(const seed of [1,2,3])parts['day'+seed]=()=>{let last=0,least=1e9;const stand=[[-73,93],[-45,101.2],[-20,90.4]]
 const r=run(24,{seed,rough:true,each(t,{line,B}){const s=stand[Math.floor(t/600)%3];line.eye=seed>1&&t%600<90?{x:s[0],z:s[1],dx:0,dz:1}:null;B.grip.fault=seed===3&&t%7000>6500;if(Math.abs(t%1800)<dt/2||Math.abs(t%1800-1800)<dt/2){const n=B.stats.totes;if(t>1)least=Math.min(least,n-last);if(t>1)assert(n-last>90,'stands still after '+(t/3600).toFixed(1)+' h: '+[B.truck.state,B.dock.state,B.grip.state,B.plate.state,B.feed.length]);last=n}}})
 const rate=Math.round(r.sorted/24);assert(rate>=(seed>2?470:505),'only '+rate+' totes/h');assert(r.most<=E.stackMax&&r.high<=E.stackMax,'pile of '+Math.max(r.most,r.high));if(seed===1)assert(r.longest<2&&r.least>=2,'the robots wait '+r.longest+' s for a tote')
 const w=r.d;assert(Math.abs(w.came+r.emptied-w.used-w.swapped)<40,'wood does not add up');console.log(`Empties day ${seed} OK: ${rate} totes/h, at least ${least} in half an hour, wood in ${w.came} + ${r.emptied}, out ${w.used} + ${w.swapped}, at least ${r.least} pallets wait, piles up to ${r.high}, driver busy ${share(r.work,1)}`)}
if(process.argv[2])parts[process.argv[2]]()
else{const {spawn}=require('child_process');for(const p of Object.keys(parts))spawn(process.execPath,[__filename,p],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1})}
