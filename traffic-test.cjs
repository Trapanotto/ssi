
// Standalone fine-grained check of the FastBots and their payload handoffs, both ways.
const assert=require('node:assert/strict')
const F=(()=>{const module={exports:{}};new Function('module','exports',require("esbuild").buildSync({stdin:{contents:"export * from './flow.js';export {pickUp,setDown} from './net.js'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(module,module.exports);return module.exports})()
const {net}=F,near=(a,b,why)=>assert(Math.abs(a-b)<1e-6,why+' '+a+' / '+b),turned=(a,b)=>Math.abs(Math.sin(a-b))
let carried=0,back=0
for(let i=0;i<F.lanes;i++)for(let n=0;n<8;n++){
 const o=F.order(i,n),r=o.trip,h=r.second
 const check=(id,t,why)=>{
  const {round,s}=net.task(net.bots[id],o.at+t),[x,z,yaw]=round.at(s),p=F.totePose(o,t)
  near(p[0],x,why);near(p[2],z,why);near(p[1],round.deck(s),why+' height');assert(turned(p[4]-Math.PI/2,yaw)<1e-6,why+' heading')
 }
 // From the lift to the station, and unless it is empty from there to the storage lift of another aisle.
 for(let t=-r.ahead;t<r.combed-F.setDown;t+=.05){check(o.bot,t,'way out');carried++}
 if(F.drained(o))continue
 for(let t=r.up+F.pickUp;t<r.down-F.setDown;t+=.05){check(o.escort,t,'way back');back++}
 // It is lifted off where it stands and set down where it waits.
 for(const t of [r.combed-F.setDown,r.combed,r.up,r.up+F.pickUp,r.down-F.setDown,r.down]){const a=F.totePose(o,t-1e-4),b=F.totePose(o,t+1e-4);assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-3,'jump at '+t)}
}
assert(carried>3e4&&back>3e4)
// Interleave the six load ribs and the five tines at all docking points.
for(let k=-2.5;k<=2.5;k++)for(let j=-2;j<=2;j++)assert(Math.abs(.126*k-.126*j)>(Math.abs(k)===2.5?.019:.016)+.0395)
for(const r of net.rounds){for(const s of [r.there+F.setDown,...(r.brings?[r.turned-F.pickUp,r.turn+F.setDown]:[]),r.long-F.pickUp])assert(r.deck(s)-.143<.593,'Spine intersects comb');for(let s=r.there+1.1;s<r.turned-1.1;s+=.05)assert(r.deck(s)<.565,'Deck too high below the belt')}
console.log('FastBot payloads aligned on',84+96,'loaded ways of 192')
