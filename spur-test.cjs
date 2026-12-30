// Spur from the main hall to the cross-belt sorter: every carton is either in the hall or in the annex, never in both and
// never in neither. It goes over without a jump, nobody touches anybody on spur, belt, ring and chute, the two belts go in
// turn, and what finds no room is loaded at WA 09 or WA 11. In the roll cage everything stands firmly.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './autostore.js';export * as F from './flow.js';export * as L from './packline.js';export * as S from './sorter.js';export * as U from './spur.js';export {stays} from './transfer.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {AutoStore,TICK:dt,F,L,S,U,stays}=load(),near=(a,b,e=1e-6)=>Math.abs(a-b)<e,PI=Math.PI
// ---- Seen from above everything is a turned rectangle. Distance of two of them, less than zero when they touch.
const axes=q=>[[Math.cos(q.a),-Math.sin(q.a)],[Math.sin(q.a),Math.cos(q.a)]],size=big=>big?[S.bigBox[0],S.bigBox[2]]:[L.boxW,L.boxD]
const apart=(p,q)=>{let best=-9;for(const [x,z] of [...axes(p),...axes(q)]){const half=o=>{const [[a,b],[c,d]]=axes(o),[w,l]=size(o.big);return w/2*Math.abs(a*x+b*z)+l/2*Math.abs(c*x+d*z)};best=Math.max(best,Math.abs((p.x-q.x)*x+(p.z-q.z)*z)-half(p)-half(q))}return best}
// Everything on the way from the outlet to the hands of the stacker as it is drawn, f is the part of the step that has passed.
function goods(w,f=1){
 const l=[],mix=c=>c.s0+(c.s-c.s0)*f,R=w.sorter,put=(c,on,q)=>l.push({c,id:c.id,big:!!c.big,on,...q})
 for(const c of w.spur.cartons){const s=mix(c);put(c,'spur',{x:F.southX,y:U.heightAt(s),z:U.fromZ+s,a:PI/2,s})}
 for(const c of w.line.parcels){const s=mix(c),[x,z]=L.full.at(s);put(c,'belt',{x,y:L.heightAt(s),z,a:PI/2+L.turnAt(s),s})}
 R.load.forEach((c,k)=>{if(c)put(c,'ring',R.place(c,f,k))});for(const c of R.chutes)c.queue.forEach((p,k)=>put(p,'chute',{...R.place(p,f),k:c.k,q:k}))
 for(const m of R.stackers)if(m.box)put(m.box,'hands',{x:m.x,y:m.y,z:m.z,a:0});return l
}
// ---- Site
{
 const at=s=>U.fromZ+s,half=S.bigBox[0]/2,[x,z]=L.full.at(U.joinS);assert(near(x,F.southX)&&near(z,L.wallZ)&&near(at(U.long),L.wallZ))
 assert(near(U.heightAt(0),F.H)&&near(U.heightAt(U.long),L.heightAt(U.joinS)));for(let s=0;s<U.long;s+=.01)assert(Math.abs(U.heightAt(s+.01)-U.heightAt(s))<.0009,'step on the spur')
 // Wall from 63.85 to 64.15, shutter in front of it. The belt at the wall and the collecting line stay free.
 assert(U.places.length===21&&at(U.places[0])-half>64.2&&at(U.places[0])+half<L.wallZ-L.boxD/2-.1&&at(U.places[1])+half<63.65);U.places.forEach((p,k)=>assert(!k||U.places[k-1]-p>=2*half+.3));assert(U.places.at(-1)-half>half+.6,'too close to the collecting line')
 // The label reader sees a carton after the last packing line has joined and before anybody can leave.
 assert(U.readX>Math.max(...F.packs)+1&&U.readX<F.southX-2);const share=S.tours.map(()=>0);for(const i of [0,4,8])for(let n=0;n<24000;n++){const o=F.order(i,n);if(o.south&&o.terminal)share[U.tourOf(o)]++}
 const all=share.reduce((a,b)=>a+b),w=S.tours.reduce((n,t)=>n+t.weight,0);assert(near(all/80,112.5,.2));S.tours.forEach((t,k)=>assert(near(share[k]/all,t.weight/w,.002),'share of tour '+(k+1)))
}
// ---- Roll cage. Parcels alone lie as ever. With cartons from the hall every place is free, inside and carried from below.
{
 const l=[];for(let n=0;n<S.perCage;n++){const q=S.spot(l),p=S.lies(n);assert(near(q.x,p.x)&&near(q.d,p.d)&&near(q.y,p.y),'place '+n);l.push(q)}assert.equal(S.spot(l),null)
 let s=7;const rand=()=>(s=s*16807%2147483647)/2147483647,box=q=>q.big?[S.bigBox[2],S.bigBox[0],S.bigBox[1]]:[L.boxD,L.boxW,L.boxH],over=(a,b,k)=>{const [i,j]=[box(a),box(b)],v=k==='x'?0:1;return Math.min(a[k]+i[v]/2,b[k]+j[v]/2)-Math.max(a[k]-i[v]/2,b[k]-j[v]/2)};let full=0,stuck=0,bigs=0
 for(let n=0;n<4000;n++){
  const list=[],share=n%5/5+.1
  for(let k=0;k<60&&S.units(list)<S.perCage;k++){
   const big=rand()<share;if(big&&S.units(list)===S.perCage-1)break;const q=S.spot(list,big);bigs+=big;if(!q){assert(big,'no place for a parcel');stuck++;continue}
   const [w,d,h]=box(q);assert(Math.abs(q.x)+w/2<.36&&Math.abs(q.d)+d/2<.384&&q.y+h<1.856,'sticks out of the cage '+JSON.stringify(q))
   for(const o of list)assert(over(q,o,'x')<1e-6||over(q,o,'d')<1e-6||q.y>=o.y+box(o)[2]-1e-6||o.y>=q.y+h-1e-6,'in each other')
   if(q.y>.211){const under=list.filter(o=>o.d*q.d>0&&near(o.y+o.h,q.y));assert(under.length&&under.reduce((m,o)=>m+Math.max(0,over(q,o,'x'))*Math.max(0,over(q,o,'d')),0)>.72*w*d,'hangs in the air');const l=Math.min(...under.map(o=>o.x-box(o)[0]/2)),r=Math.max(...under.map(o=>o.x+box(o)[0]/2));assert(q.x>l+.08&&q.x<r-.08,'tips over')}
   // Over what stands in front one can still reach.
   const front=list.filter(o=>o.d<0).reduce((t,o)=>Math.max(t,o.y+o.h),0);assert(q.d<0||front<q.y+.29||front<1.2,'behind a wall');list.push(q)
  }
  full+=S.units(list)
 }
 console.log(`Roll cage OK: ${(full/4000).toFixed(1)} of ${S.perCage} places taken, ${(100*stuck/bigs).toFixed(0)} % of the cartons wait for a complete row`)
}
// Runs hall and annex with pictures of 'step' seconds. 'each' may change the plant or put the clock of the hall somewhere else.
function run({hours,step=dt,seed=1,lines=640,each,start=2000,strict=true}){
 stays.clear();delete stays.news;const a=new AutoStore({lines,seed:20261+7919*seed}),w=a.wall,E=w.spur,R=w.sorter;R.seed=4711+7919*seed;E.transfer.kept=stays
 const last=new Map(),seen={near:9,jump:0,most:0,wait:0,turn:[]},due=o=>o.at+o.sortAt-(62-F.southX)/F.speed;let t=start+seed*37,merged=0,first=null,waits=0,closed=false
 const near_=(p,q)=>{const d=apart(p,q);if(d<seen.near)seen.near=d;assert(d>0,'touch '+[p.id,p.on,q.id,q.on,d.toFixed(3)])}
 for(let k=0,end=t+hours*3600;t<end;k++){
  t+=step;const to=each?.({t,a,w,E,R});if(to!==undefined){t=to;last.clear();first=null}
  a.step(step,null);E.feed(t,a.real);const f=a.real/dt,list=goods(w,f),here=new Map(list.filter(q=>q.big).map(q=>[q.id,q]));assert.equal(here.size,list.filter(q=>q.big).length,'twice in the annex')
  // In the hall until the outlet, behind it here: exactly one of the two, unless it has been turned away before.
  for(const i of [0,4,8]){const n=Math.floor((t-F.order(i,0).at-F.order(i,0).sortAt)/12);for(let m=n-6;m<=n+12;m++){
   const o=F.order(i,m);if(!o.terminal||!F.southOf(i,o.slot))continue
   const hall=o.south?t<o.at+o.end:true,q=here.get(o.id);if(o.south&&first!==null&&due(o)>first&&t<due(o)+15)assert(hall!==!!q,'carton '+o.id+(q?' in both places':' in no place')+' '+(t-due(o)))
   assert.equal(o.door===null,o.south);if(!o.south)assert(!q&&o.door!==35,'turned away and yet here')
   if(Math.abs(t-due(o))<1.5&&o.south){const p=hall?F.cartonPose(o,t-o.at):[q.x,q.y,q.z],e=last.get('H'+o.id);if(e)assert(Math.hypot(...p.map((v,j)=>v-e[j]))<F.speed*step+2e-6,'jumps at the outlet '+o.id);last.set('H'+o.id,p)}
  }}
  first??=t
  if(step>dt+1e-9||!strict){if(k%200===0)audit();continue}
  // Nothing jumps, nothing touches.
  for(const q of list){const e=last.get(q.id);if(e&&q.on!=='hands'&&e.on!=='hands'){const d=Math.hypot(q.x-e.x,q.y-e.y,q.z-e.z);if(q.big)seen.jump=Math.max(seen.jump,d/dt);assert(d<2.6*dt,'jumps '+[q.id,e.on,q.on,d.toFixed(3)])}last.set(q.id,q)}
  const way=on=>list.filter(q=>q.on===on),B=way('belt').filter(q=>q.s>U.joinS-3),P=way('spur');for(let i=1;i<P.length;i++)near_(P[i-1],P[i]);for(let i=1;i<B.length;i++)near_(B[i-1],B[i])
  if(P[0]?.s>U.look)for(const q of B)if(Math.abs(q.s-U.joinS)<2)near_(P[0],q)
  const O=way('ring'),C=way('chute');for(const p of O)for(const q of O)if(p!==q&&(p.big||q.big)&&p.id<q.id&&Math.abs(p.x-q.x)+Math.abs(p.z-q.z)<1.6)near_(p,q);if(B[0]?.big||O.some(p=>p.big&&p.c.phase==='in'))for(const p of O)if(B[0]&&Math.hypot(p.x-B[0].x,p.z-B[0].z)<1.5)near_(p,B[0])
  for(const p of C)if(p.c.phase==='out'&&p.c.u>.15)for(const q of O)if((p.big||q.big)&&Math.hypot(p.x-q.x,p.z-q.z)<1.4)near_(p,q)
  // Who comes first at the belt goes first, and with both belts full they take turns.
  for(const p of w.line.parcels)if(!p.big&&p.s0<U.joinS&&p.s>=U.joinS){seen.turn.push(0);if(waits)waits++}
  if(E.stats.merged>merged){merged=E.stats.merged;assert(waits<5,'the spur waits for '+(waits-1));seen.turn.push(1);waits=0}
  const shut=w.line.gates.has(U.joinS);if(shut&&!closed)assert(seen.turn.at(-1)!==1||!w.line.parcels.some(p=>!p.big&&p.s0<U.joinS&&p.s0>U.joinS-2.4),'one from the belt of line 5 is left out');closed=shut
  if(!waits&&E.cartons[0]?.s>=U.places[0]-1e-6)waits=1
  for(const c of E.cartons){if(c.v===0&&c.s>0){const z=U.fromZ+c.s;assert(z+.19<63.68||z-.19>64.18,'stops where the shutter closes '+z)}assert(c.s<=U.long)}
  seen.most=Math.max(seen.most,P.length);if(k%200===0)audit()
 }
 function audit(){
  const on=goods(w).filter(q=>q.big).length;assert.equal(E.stats.come-(E.stats.back??0),on+R.stats.big,'carton lost');for(const c of R.cages){assert(c.n<=S.perCage);if(c.load)assert.equal(S.units(c.load.filter(q=>q.on)),c.n,'plan and cage differ')}
  for(const c of R.chutes)if(c.cage?.load)assert.equal(c.cage.load.filter(q=>!q.on).length,c.due,'plan and parcels on the way differ '+c.code)
 }
 audit();return {a,w,E,R,seen,t}
}
const parts={
 // Pictures of every length: 60 and 20 per second, three and eight times as fast.
 over(){let n=0;for(const step of [1/60,.05,.1,.4,.8]){const {E}=run({hours:step<.03?.15:.5,step,strict:false});n+=E.stats.come;assert(E.stats.come>=(step<.03?15:54)&&!E.stats.refused)}console.log('Spur hand-over OK: '+n+' cartons in five kinds of pictures')},
 // Three hours as usual: everything goes over, nobody waits for long.
 normal(){const {E,R,seen,w}=run({hours:3,seed:2});assert(E.stats.come>335&&!E.stats.refused&&seen.most<5&&R.stats.big>320&&R.stats.again<220,JSON.stringify([E.stats,R.stats,seen.most]));console.log(`Spur normal OK: ${E.stats.come} cartons beside ${w.line.stats.parcels} parcels, at most ${seen.most} on the spur, closest ${(seen.near*1000).toFixed(0)} mm, ${R.stats.again} extra laps`)},
 // The ring or the belt stands for ten minutes: the waiting places are enough. After half an hour they are not, then cartons
 // stay in the hall. Afterwards both belts go in turn, and everything runs off.
 ring(){fault('ring',({w},on)=>{w.sorter.halt=on})},
 line(){fault('line',({w},on)=>{w.line.halt=on})},
 // The clock of the hall is put back a little, or forward by more or less than the hand-over can bridge.
 leap(){const plan=[[600,-8],[900,25],[1200,-11],[1500,400],[2300,-8]];let k=0,t0=null;const {E}=run({hours:.7,each({t}){t0??=t;if(plan[k]&&t-t0>plan[k][0])return t+plan[k++][1]}});assert(k===5&&E.stats.come>60&&E.stats.back>0&&!E.stats.refused);console.log('Spur leaps OK: '+E.stats.come+' cartons, '+E.stats.back+' taken back')}
}
function fault(name,set){
 for(const minutes of [10,30]){
  let from=null,most=0,full=0,clear=null;const lost=[];const {w}=run({hours:minutes/60+.9,seed:3,lines:640,each(q){
   from??=q.t+900;const u=q.t-from;set(q,u>0&&u<minutes*60);most=Math.max(most,q.E.cartons.length);if(q.E.stats.refused>lost.length){lost.push(u);full=Math.max(full,q.E.cartons.length)}
   if(u>minutes*60+5&&clear===null&&q.E.cartons.length<2&&q.w.line.parcels.filter(p=>p.s>L.riseS).length<14)clear=u-minutes*60}})
  assert(most<=U.places.length&&w.line.parcels.length<40,name+' does not clear '+w.line.parcels.length);assert(clear!==null&&clear<900,'takes too long to clear '+clear)
  if(minutes===10)assert(!lost.length,name+' '+lost);else{assert(lost.length>5&&lost[0]>600&&lost.at(-1)<minutes*60+120&&full>=U.places.length-2,[name,lost.length,lost[0],lost.at(-1),full].join())
   assert.equal([...stays.keys()].length,lost.length);for(const id of stays.keys()){const [,i,n]=id.split('-').map(Number),o=F.order(i-1,n-100000);assert(!o.south&&[25,45].includes(o.door)&&o.end>o.sortAt)}}
  console.log(`Spur ${name} OK: ${minutes} min, up to ${most} waiting, ${lost.length} stay in the hall${lost.length?' from minute '+(lost[0]/60).toFixed(1):''}, clear again after ${(clear/60).toFixed(1)} min`)
 }
}
const only=process.argv.slice(2)
if(only.length)for(const k of only)parts[k]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
