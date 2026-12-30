// Hand-over from the hall, a function of time, to a station with a state: every carton that comes past the point is
// handed over exactly once and in its order, whatever the steps are. Nobody is delivered late after a jump in time, and
// a decision about a carton stands.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({stdin:{contents:`export * from './transfer.js';export * as F from './flow.js'`,resolveDir:__dirname},platform:'node',bundle:true,write:false,logLevel:'error'}).outputFiles[0].text)(module,module.exports,require);return module.exports}
const {Transfer,stays,F}=load(),ids=l=>l.map(o=>o.id)
// Two points in the hall: on the collecting line behind the packing lines, and on the carton track in front of them.
const points={
 'collecting line':{x:23.4,lanes:[0,4,8],passes:o=>o.sortAt-(62-23.4)/F.speed,takes:o=>o.slot===Math.floor(o.i/4)},
 'carton track':{x:-21.4,lanes:[1,2,3,6,11],passes:o=>o.packAt-(o.pack+21.4)/F.speed,takes:o=>o.slot%2===0&&F.mod(Math.floor(o.n/8)+o.i,3)===0}
}
// The same list without any cleverness: all cartons of the timetable whose moment lies in the span.
function list({lanes,passes,takes},from,to){
 const out=[]
 for(const i of lanes)for(let n=Math.floor(from/12)-60;n<to/12+60;n++){const o=F.order(i,n);if(!o.terminal||!takes(o))continue;const due=o.at+passes(o);if(due>from&&due<=to)out.push({id:o.id,due})}
 return out.sort((a,b)=>a.due-b.due)
}
// Repeatable random numbers for the length of the steps.
const dice=s=>()=>(s=s*48271%2147483647)/2147483647
let cartons=0
for(const [name,p] of Object.entries(points)){
 const from=1234.5,hours=3,all=list(p,from,from+hours*3600);assert(all.length>60*hours,name+' '+all.length)
 for(const steps of [()=>.02,()=>.05,()=>.4,()=>3.2,()=>29.9,(r=>()=>r()<.9?.05*r():30*r())(dice(7))]){
  const a=new Transfer(p),got=[];assert.deepEqual(a.step(from),[],'delivers before the first step')
  for(let t=from;t<from+hours*3600;){
   const last=t;t=Math.min(from+hours*3600,t+steps())
   for(const o of a.step(t)){
    assert(o.due>last&&o.due<=t,name+': not in the step in which it comes past');got.push(o)
    // At that moment the carton of the hall is exactly at the point, so nothing jumps.
    assert(Math.abs(F.cartonPose(o,o.due-o.at)[0]-p.x)<1e-6,name+': carton is somewhere else')
   }
   // The picture stands still, or the hall has stopped.
   if(got.length%7===0)assert.deepEqual(a.step(t),[],'delivers twice')
  }
  assert.deepEqual(ids(got),ids(all),name+': cartons lost, doubled or out of order');assert(got.every((o,k)=>!k||o.due>=got[k-1].due));cartons+=got.length
 }
}
// ---- Jumps in time. What came past in between is not delivered, what comes past afterwards is.
{
 const p=points['collecting line'],a=new Transfer(p);let t=5000;a.step(t)
 const go=(to,by=.4)=>{const out=[];while(t<to)out.push(...a.step(t=Math.min(to,t+by)));return ids(out)},due=(from,to)=>ids(list(p,from,to))
 assert.deepEqual(go(5600),due(5000,5600))
 for(const to of [5480,9000,9031,2000,-3000,86400*3,5000.01,4999]){assert.deepEqual(a.step(t=to),[],'late delivery after a jump to '+to);assert.deepEqual(go(to+400),due(to,to+400),'after a jump to '+to)}
 // Just below the limit it is a long step, not a jump.
 a.step(t=7000);assert.deepEqual(ids(a.step(7030)),due(7000,7030));assert.deepEqual(a.step(7060.1),[])
}
// ---- The decision falls once, at the latest when the carton comes past.
{
 const p=points['collecting line'],kept=new Map(),a=new Transfer({...p,kept});let t=3000
 assert.deepEqual(a.coming(100),[]);a.step(t)
 // They are announced in time, in their order and as often as one asks.
 for(const s of [0,20,300,40,300])assert.deepEqual(ids(a.coming(s)),ids(list(p,t,t+s)),'announced '+s)
 const [x,y,z]=a.coming(300);assert(a.refuse(x)&&a.accept(y));assert(!a.accept(x)&&a.refuse(x),'refused and then taken');assert(!a.refuse(y)&&a.accept(y),'accepted and then turned away')
 assert(kept.has(x.id)&&kept.size===1);assert(!ids(a.coming(300)).includes(x.id))
 const got=[];while(t<z.due+1)got.push(...a.step(t+=.05));assert.deepEqual(ids(got),[y.id,z.id],'the one that was turned away comes all the same')
 assert(!a.refuse(z)&&!a.refuse(y)&&!kept.has(z.id),'turned away after it has gone over');assert(a.accept(z))
 // The one turned away stays so if tracking goes back, the others are open again.
 a.step(t=x.due-5);assert(!ids(a.coming(200)).includes(x.id));assert(a.refuse(a.coming(200)[0]));assert.equal(kept.size,2)
 // Another copy of the plant decides for itself, the hall keeps the common list.
 const b=new Transfer(p),c=new Transfer({...p,kept:stays});for(const q of [b,c]){q.step(x.due-5);assert(ids(q.coming(200)).includes(x.id))}assert(b.refuse(b.coming(200)[0])&&!stays.size&&c.refuse(c.coming(200)[0])&&stays.has(x.id))
}
// ---- A day in which every other carton stays: nothing is lost, and the memory does not grow.
{
 const p=points['collecting line'],a=new Transfer(p),from=500,to=from+86400,all=ids(list(p,from,to)),over=[],stay=[];let most=0
 a.step(from);for(let t=from;t<to;){t=Math.min(to,t+.4);for(const o of a.coming(8))if(!a.sure.has(o.id))(stay.length>over.length?a.accept(o)&&over:a.refuse(o)&&stay).push(o.id);const out=ids(a.step(t));assert(out.every(id=>over.includes(id,-9)));most=Math.max(most,a.kept.size+a.sure.size+a.list.length)}
 const known=new Set([...over,...stay]);assert(known.size===over.length+stay.length&&all.every(id=>known.has(id)),'carton without a decision');assert(most<200,'memory grows '+most)
 console.log(`Transfer OK: ${cartons} cartons in six kinds of steps, a day with ${over.length} over and ${stay.length} on their normal way, at most ${most} remembered`)
}
