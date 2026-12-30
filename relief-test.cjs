// The relief at the pick stations and the shift leader: nobody misses a grip, nobody jumps, everybody gets a break.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './relief.js';export * as F from './flow.js';export {AutoStore} from './autostore.js';export {trail} from './packline.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {Rounds,calm,change,hands,order,round,F,AutoStore,trail}=load(),dt=.05,stations=Array.from({length:12},(_,i)=>-42+5.6*i),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),turn=a=>Math.abs(a-2*Math.PI*Math.round(a/2/Math.PI))
const start=(seed,o={},t=10.86)=>{const M=new Rounds({stations,seed,...o}),q={M,t,run(s,f,eye=null,h=dt){for(let n=Math.round(s/h);n--;){q.t+=h;M.step(h,eye&&{...eye},q.t);f?.(q.t)}}};return q}
// Who has the hands at station i: exactly one, whenever a tote waits for the grip.
function manned(M,t){
 const g=M.guest,s=M.spring;for(let i=0;i<12;i++){const u=F.mod(F.lineTime(t,i)-F.pickTime+6,12)-6;if(u<hands[0]+.1||u>hands[1]-.3)continue
  const there=[g?.at===i?g.work===1:true,s.at===i&&s.work===1].filter(Boolean).length;assert.equal(there,1,'station '+i+' at '+t.toFixed(2)+', '+u.toFixed(2)+' s from the grip: '+there+' people')
  if(s.at===i&&s.work===1)assert(Math.hypot(s.x-stations[i]-.155,s.z-21.39)<1e-6&&turn(s.a)<1e-6,'relief beside the place');if(g?.at===i&&g.work===1)assert(Math.hypot(g.x-stations[i]-.155,g.z-21.39)<1e-6)}
}
const parts={
 // The shift leader and the people of the ports have ways of their own around the corner of the grid.
 apart(){let last=[24.5,60],least=9;const mine=round.flatMap(q=>{const way=trail([last,...q.way]);last=q.way.at(-1);return Array.from({length:Math.ceil(way.long/.1)},(_,k)=>way.at(k/10))})
  for(const m of new AutoStore({seed:1}).wall.putters)for(let s=0;s<m.way.long;s+=.1){const [x,z]=m.way.at(s);for(const [a,b] of mine)least=Math.min(least,Math.hypot(a-x,b-z))}
  assert(least>.75,'ways cross '+least);console.log('Relief apart OK: '+least.toFixed(2)+' m from the ways of the people at the ports')},
 // Five hours, three seeds. Everybody has a turn, breaks last four minutes and more, nothing jerks.
 shift(){const lines=[]
  for(const seed of [19,4,8]){
   const q=start(seed),{M}=q,had=new Map(),rest=[];let was=null,at=null,since=0,near=9
   q.run(5*3600,t=>{manned(M,t);const l=M.people
    for(const m of l){assert(Math.hypot(m.x-m.x0,m.z-m.z0)<1.31*dt&&turn(m.a-m.a0)<4.21*dt,m.id+' jumps at '+t);for(const k of ['work','cup','sip','tab','talk'])assert(m[k]>=0&&m[k]<=1&&Math.abs(m[k]-m[k+'0'])<.25)}
    for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++)near=Math.min(near,far(l[a],l[b]))
    const g=M.guest;if(g&&g.at!==at){at=g.at;had.set(at,(had.get(at)??0)+1)}if(!g)at=null;if(g&&g.cup&&!was)since=t;if(!g?.cup&&was)rest.push(t-since);was=g?.cup})
   const n=[...had.values()];assert(had.size===12&&Math.max(...n)-Math.min(...n)<=1,'turns '+n.join());assert(Math.min(...rest.slice(1))>238&&Math.max(...rest)<345,'breaks '+Math.min(...rest)+' '+Math.max(...rest));assert(near>.7,'too close '+near)
   assert(M.stats.rounds>=25,'rounds '+M.stats.rounds);assert.equal(M.near.length,0);lines.push(M.stats.relieved+' changes, '+M.stats.rounds+' rounds, '+near.toFixed(2)+' m')}
  console.log('Relief shift OK: '+lines.join(' | '))},
 // The time lapse makes large steps, the clock may stop or jump in the middle of a change.
 clock(){const q=start(5),{M}=q;q.run(3*3600,t=>manned(M,t),null,.4);assert(M.stats.relieved>18,String(M.stats.relieved))
  let n=0;for(let k=0;k<60&&n<8;k++){let w=0;while(!M.changing&&w++<20000)q.run(dt,null,null);q.run(dt*(3+7*(k%8)),null,null);if(!M.changing)continue;n++;q.t+=[13.4,-50.2,3601.7][k%3];q.run(dt,t=>{assert(!M.changing);manned(M,t)},null)}
  assert(n>=8);const l=M.people.map(m=>[m.x,m.z,m.work]);M.step(0,null,q.t);assert.deepEqual(M.people.map(m=>[m.x,m.z,m.work]),l);console.log('Relief clock OK: '+M.stats.relieved+' changes, eight of them cut short')},
 // A visitor is not pushed aside, and where one stands nobody changes places. Afterwards it all goes on.
 visitor(){const q=start(3),{M}=q,eye={x:0,z:0,low:true};q.run(200)
  // On the platform, then in the lane in front of the relief, of the break and of the shift leader.
  const i=M.spring.at;Object.assign(eye,{x:stations[i]+.6,z:22.05});const n=M.stats.relieved;q.run(400,t=>{manned(M,t);assert(M.spring.at===i&&M.spring.work===1)},eye);assert(M.guest.back&&M.stats.relieved===n)
  let least=9,held=0;const ahead=(m,d=1.6)=>({x:m.x-Math.sin(m.a)*d,z:m.z-Math.cos(m.a)*d,low:true}),until=f=>{let w=0;while(!f()&&w++<60000)q.run(dt,t=>manned(M,t));assert(f(),'waits in vain')}
  for(const m of [()=>M.spring,()=>M.guest,()=>M.leader])for(let k=0;k<3;k++){let n=0;until(()=>{const p=m();n=p&&Math.abs(p.v)>1&&p.z>23.5&&turn(p.a-p.a0)<1e-3?n+1:0;return n>12});const p=m(),e=ahead(p);let still=0
   q.run(20,t=>{manned(M,t);least=Math.min(least,Math.hypot(p.x-e.x,p.z-e.z));if(!p.v)still+=dt},e);const [x,z]=[p.x,p.z];q.run(60,t=>manned(M,t));if(still>15){held++;assert(Math.hypot(p.x-x,p.z-z)>1,p.id+' does not go on')}}
  assert(least>.55&&held>=8,least+' '+held)
  // Whoever steps in during a change does not stop it: the hands are there for the next tote.
  let close=9;for(let k=0;k<4;k++){until(()=>M.changing&&Math.abs(M.guest.v)>1);const p=M.guest,e=ahead(p);q.run(20,t=>{manned(M,t);close=Math.min(close,Math.hypot(p.x-e.x,p.z-e.z))},e);q.run(60,t=>manned(M,t))}
  assert(close>.3,'walks through the visitor '+close);const r=M.stats.relieved;q.run(3600);assert(M.stats.relieved>r+5)
  // Where there is room they go around whoever stays, even close by, and on along their way.
  let beside=9,longest=0;M.room=()=>true;for(const m of [()=>M.spring,()=>M.guest,()=>M.leader])for(let k=0;k<4;k++){let n=0;until(()=>{const p=m();n=p&&Math.abs(p.v)>1&&p.z>23.5&&turn(p.a-p.a0)<1e-3?n+1:0;return n>12});const p=m(),e=ahead(p,1.6-.25*k),[x,z]=[p.x,p.z];let s=0
   while(s<20&&Math.hypot(p.x-x,p.z-z)<2.8&&!p.tab){q.run(dt,t=>{manned(M,t);assert(Math.hypot(p.x-p.x0,p.z-p.z0)<1.31*dt,p.id+' jumps');beside=Math.min(beside,Math.hypot(p.x-e.x,p.z-e.z))},e);s+=dt}assert(s<9,p.id+' stays in front of the visitor '+s);longest=Math.max(longest,s);q.run(30,t=>manned(M,t))}
  assert(beside>.45,'brushes past '+beside)
  // Whoever steps into the bow as well does not leave anybody standing beside the way, where vehicles may come.
  let off=0;for(let k=0;k<6;k++){until(()=>M.leader.v>1&&M.leader.z>23.5&&M.leader.x0!==M.leader.x&&turn(M.leader.a-M.leader.a0)<1e-3);const p=M.leader,e=ahead(p,1.4),[x,z,a]=[p.x,p.z,p.a];let s=0,moved=0
   q.run(25,t=>{manned(M,t);s+=dt;const w=Math.abs((p.x-x)*Math.cos(a)-(p.z-z)*Math.sin(a));if(w>.5&&moved<2&&s>moved*6){moved++;Object.assign(e,ahead(p,1))}if(s>12&&!p.v&&!p.tab&&!p.talk&&w>.5&&w<1.3&&Math.hypot(p.x-x,p.z-z)<4)off+=dt},e);q.run(30,t=>manned(M,t))}
  assert(off<8,'left standing beside the way '+off);M.room=()=>false;console.log('Relief visitor OK: distance '+least.toFixed(2)+' m, during a change '+close.toFixed(2)+' m, waits for '+held+' of 9, goes around in '+longest.toFixed(1)+' s at '+beside.toFixed(2)+' m')},
 // A truck and a robot drive to and fro across the ways: whoever comes waits, and nobody is caught in between. A third
 // one, long and narrow, has its lane beside the walkway: that is no reason to stop.
 traffic(){const truck={x:-59.3,z:48.5},bot={x:25,z:1},long={x:10,z:90.45,a:Math.PI/2},cars=[[truck,1.7],[bot,.9],[long,1.66,.6,.88]],q=start(5,{traffic:()=>cars},26.36),{M}=q;let least=[9,9],met=0,pass=9,stop=0
  q.run(3*3600,t=>{manned(M,t);const u=(t%80)/80,w=(t%34)/34;truck.x=-59.3+30*Math.sin(2*Math.PI*u);bot.x=25+7*Math.sin(2*Math.PI*w);const l=t%110;long.x=l<50?8-1.1*l:-47+1.1*(l-55);if(l>50&&l<55)long.x=-47;long.a=l<52?Math.PI/2:-Math.PI/2
   {const m=M.leader,a=Math.abs(m.x-long.x+.88*Math.sin(long.a))-1.66,b=Math.abs(m.z-long.z)-.6;pass=Math.min(pass,Math.max(a,b));if(m.heed===long)stop+=dt}for(const m of M.people)cars.slice(0,2).forEach(([c,r],k)=>{const d=far(m,c)-r;least[k]=Math.min(least[k],d);if(d<4)met+=dt})})
  assert(pass>.5&&pass<1.2&&stop<1,'lane '+pass+' '+stop);assert(Math.min(...least)>.25&&met>60,least.join()+' '+met);assert(M.stats.waited>5&&M.stats.relieved>18&&M.stats.rounds>14,JSON.stringify(M.stats));console.log('Relief traffic OK: '+least.map(v=>v.toFixed(2)).join(' and ')+' m beside the vehicles, '+pass.toFixed(2)+' m beside the lane, waited '+Math.round(M.stats.waited)+' s')}
}
assert(12+hands[0]-hands[1]>change+1.5&&order.length===12&&new Set(order).size===12&&round.length===6)
if(process.argv[2])for(const k of process.argv[2].split(','))parts[k]()
else for(const k of Object.keys(parts))parts[k]()
