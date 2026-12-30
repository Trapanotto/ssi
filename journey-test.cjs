// Following one article through the annex: every station in turn, without a jump, up to the departure of the lorry.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './journey.js';export {CasePick} from './depal.js';export {Tours} from './tours.js';export {ToteLine} from './totes.js';export {AutoStore} from './autostore.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {Journey,Parcel,Carton,parcelStages,cartonStages,AutoStore,stages,view,ToteLine,CasePick,Tours}=load(),dt=.05
function run(wait){
 const line=new ToteLine(dt,1150),tours=new Tours(line),pick=new CasePick(line);for(let i=0;i<wait/dt;i++)line.step()
 const j=new Journey(line,pick,tours);j.prepare();const seen=new Map();let past=j.where(),last=0,was='',jump=0,n=0,eye=null
 while(!j.done&&n++<5*3600/dt){
  line.step();j.watch(dt);const s=j.stage,p=j.where(),d=Math.hypot(...p.map((v,i)=>v-past[i])),key=[!!j.source,!!j.tote,!!j.item,!!j.pallet].join()
  assert(s===last||s===last+1||s>last&&s<stages.length,'back or skipped '+last+' to '+s);if(s!==last)assert.equal(s,last+1,'station left out '+last+' to '+s)
  // Changing from one carrier to the next one may move the point to its middle, everything else moves smoothly.
  if(key===was){jump=Math.max(jump,d);assert(d<4.3*dt,'jumps '+d.toFixed(2)+' at station '+(s+1))}else assert(d<1.3,'new carrier '+d.toFixed(2)+' m away, station '+(s+1))
  if(!seen.has(s))seen.set(s,line.time);assert(j.facts&&!/undefined|NaN/.test(j.facts),j.facts);past=p;last=s;was=key
  if(n%7===0){const [e,a]=view(s,p,j);assert([...e,...a].every(Number.isFinite)&&e[2]<103&&e[2]>66&&(s>10||e[0]<78),'camera outside '+e)}
 }
 assert(j.done,'not finished, station '+(j.stage+1)+' '+j.facts);assert.equal(seen.size,stages.length);return {m:j.minutes,n}
}
// The parcel: the same rules, its own plant.
function parcel(wait){
 const grid=new AutoStore();for(let i=0;i<wait/.05;i++)grid.step(.05,null)
 const j=new Parcel(grid);j.prepare();assert(j.order,'no order found');return follow(j,()=>j.run(),(e,s)=>s>11||e[2]>64.5&&e[2]<90&&e[0]<78)
}
// A carton of the main hall behind the outlet: over the spur, then the way of a parcel. The camera never stands in the fire wall.
function carton(wait){
 const grid=new AutoStore(),spur=grid.wall.spur;let t=5000;const step=()=>{t+=.05;grid.step(.05,null);spur.feed(t,grid.real)};for(let i=0;i<wait/.05;i++)step()
 const j=new Carton(grid);let c;while(!(c=spur.cartons.find(c=>c.s<.2)))step();assert(j.take(c.o)&&j.ready&&j.word(c.o)===cartonStages[0][0]&&j.word({})!==j.word(c.o))
 return follow(j,step,(e,s)=>s>5||e[0]<78&&(e[2]>64.5&&e[2]<90||!s&&e[2]>47&&e[2]<61&&e[1]>4))
}
function follow(j,step,allowed){
 const {grid}=j,seen=new Set();let past=j.where(),last=0,was='',n=0
 const key=()=>[j.box?1:0,j.cage?1:0,j.bay?1:0,j.stage,j.sort.stackers.findIndex(m=>m.box===j.box&&j.box),j.sort.people.findIndex(m=>m.cage&&m.cage===j.cage),grid.orders.includes(j.order)].join()
 while(!j.done&&n++<6*3600/.05){
  step();j.watch(.05);const s=j.stage,p=j.where(),d=Math.hypot(...p.map((v,i)=>v-past[i])),k=key();assert(s===last||s===last+1,'station left out '+last+' to '+s)
  if(k===was)assert(d<4.6*.05,'jumps '+d.toFixed(2)+' at station '+(s+1)+' '+j.facts);else assert(d<1.7,'new carrier '+d.toFixed(2)+' m away, station '+(s+1))
  seen.add(s);assert(j.facts&&!/undefined|NaN/.test(j.facts),j.facts);past=p;last=s;was=k
  if(n%7===0){const [e,a]=j.view(p);assert([...e,...a].every(Number.isFinite)&&allowed(e,s),'camera outside '+e+' station '+(s+1))}
 }
 assert(j.done,'not finished, station '+(j.stage+1)+' '+j.facts);assert.equal(seen.size,j.stages.length);return j.minutes
}
const parts=Object.fromEntries([0,700,2600].map(w=>['start'+w,()=>{const {m}=run(w);console.log('Journey OK from '+w+' s: '+stages.length+' stations in '+m+' minutes')}]))
// A second parcel while the cage of the first one is still about: it may not take that one for its own.
parts.again=()=>{const g=new AutoStore(),j=new Parcel(g);for(let k=0;k<4000;k++)g.step(dt,null);let n=0;for(let round=0;round<3;round++){j.prepare();assert(j.ready);let s=0;while(j.stage<11&&!j.done){j.run();const c=j.cage;j.watch(dt);assert(!c||j.cage===c||j.cage.n===c.n,'changes the cage');assert(j.stage<=s+1||s<4,'leaves out station '+(s+2)+' in round '+round);if(j.cage&&j.stage<11)assert.equal(j.sort.chutes[j.box.chute].cage===j.cage||j.stage>9,true);s=j.stage;n++}}console.log('Parcel again OK: three in a row, each with its own cage')}
for(const w of [0,1700])parts['carton'+w]=()=>console.log('Carton OK from '+w+' s: '+cartonStages.length+' stations in '+carton(w)+' minutes')
for(const w of [0,900,3000])parts['parcel'+w]=()=>console.log('Parcel OK from '+w+' s: '+parcelStages.length+' stations in '+parcel(w)+' minutes')
if(process.argv[2])parts[process.argv[2]]()
else{const {spawn}=require('child_process');for(const p of Object.keys(parts))spawn(process.execPath,[__filename,p],{stdio:'inherit'}).on('exit',c=>{if(c)process.exitCode=1})}
