// Packing line 5: cartons keep their distance on both decks, every one is weighed, closed and
// labelled exactly once, blanks and parcels are never lost, the way to the sorter is free and steady.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './autostore.js';export * as L from './packline.js';export * as P from './putwall.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const {AutoStore,TICK:dt,L,P}=load(),sum=(l,f)=>l.reduce((n,q)=>n+f(q),0)
// ---- Site: the belts pass each other with room for a filled carton, people reach what they need.
{
 assert(L.upperY-.12>L.deckY+.24+.12,'no room between the decks');for(let s=0;s<L.empty.long;s+=.05){const [x]=L.empty.at(s);if(Math.abs(x-L.lineX)<.6)assert(L.upperAt(s)-.12>L.deckY+.24+.12,'crossing too low')}
 assert(L.scaleZ<L.emptyZ-.6&&L.closerZ<L.scaleZ-2&&L.labelZ<L.closerZ-2&&L.riseZ<L.labelZ-.9)
 for(let i=1;i<L.blankZ.length;i++)assert(L.blankZ[i]-L.blankZ[i-1]>1.3)
 // Over the foot way beside the fire wall and the lane at the gate a vehicle passes below the belt, the
 // carton rises and falls without a step and at no more than 20 degrees.
 let y0=L.deckY;for(let s=L.riseS-1;s<=L.full.long;s+=.01){const y=L.heightAt(s),[x,z]=L.full.at(s);assert(Math.abs(y-y0)<.005,'step in the belt at '+s);assert(Math.abs(L.slopeAt(s))<.35,'too steep');y0=y;if(z<65.72&&x<-8||x>28&&x<32)assert(y-.35>3.1,'too low over a way at '+[x,z,y])}
 assert(L.turnAt(L.full.corners[2]+20)===0);assert(Math.abs(L.turnAt(L.full.long)+Math.PI/4)<1e-9)
 for(const [k,s] of [['weighing',L.scaleS],['closing',L.closerS],['labelling',L.labelS]])assert(s>L.full.corners[1]&&s<L.full.long,k)
}
function audit(l){
 const s=l.stats
 assert.equal(s.blanks+70,l.magazine+s.erected+(l.forming?1:0),'blanks lost')
 assert(l.magazine>=0&&l.magazine<=L.magazine,'magazine '+l.magazine)
 for(const p of l.stores)assert(p.n>=0&&p.n<=L.perStore)
 assert.equal(s.labels+s.before,sum(l.parcels,c=>c.label>=L.labelling?1:0)+s.parcels,'parcel without a label')
}
// Runs the whole annex and watches every carton on every step.
function run(a,hours,each,eye=null){
 const l=a.wall.line;let near=9,fast=0,most=0
 for(let n=0;n<hours*3600/dt;n++){
  each?.(n*dt);a.step(dt,typeof eye==='function'?eye():eye)
  for(const [list,way] of [[l.empties,L.empty],[l.parcels,L.full]])for(let i=0;i<list.length;i++){
   const c=list[i];assert(c.s>=c.s0,'runs backwards');assert(c.s-c.s0<=(c.s>L.labelS+.4?L.fast:L.speed)*dt+1e-6,'too fast');assert(c.s<=way.long+1e-9)
   if(i){const d=list[i-1].s-c.s;near=Math.min(near,d);assert(d>=L.gap-.03,'cartons touch '+d);const [x,z]=way.at(list[i-1].s),[u,v]=way.at(c.s);assert(Math.abs(x-u)>.36||Math.abs(z-v)>.36,'corner')}
   if(list===l.parcels){assert.equal(c.shut,c.s>=L.closerS);if(c.s>L.scaleS)assert(c.weighed>=L.weighing-1e-6,'not weighed');if(c.s>L.labelS)assert(c.label>=L.labelling-1e-6,'not labelled');assert(c.items.length,'empty parcel')}
  }
  const o=l.operator;fast=Math.max(fast,Math.hypot(o.x-o.x0,o.z-o.z0)/dt);assert(o.x<=L.postAt[0]+.01&&o.x>=L.loadAt[0]-.01&&(o.x>=L.stackX-.01||o.z>79.5),'walks through a pallet')
  most=Math.max(most,l.parcels.length);if(n%200===0)audit(l)
 }
 audit(l);assert(fast<1.4,'too fast '+fast);return {near,most,l}
}
const parts={
 // An hour and a half: the line keeps up, the packers always find an empty carton.
 normal(){let few=99;const a=new AutoStore(),{near,most,l}=run(a,1.5,()=>{few=Math.min(few,l0().empties.length)});function l0(){return a.wall.line}
  assert(l.stats.parcels>350&&most<60&&few>15&&l.stats.blanks>=300,JSON.stringify([l.stats,most,few]));console.log(`Packing line normal OK: ${l.stats.parcels} parcels, at most ${most} on the belts, at least ${few} empty cartons ready, distance ${near.toFixed(2)} m`)},
 // The line stands for ten minutes: nothing moves on it, the packers wait, then it goes on.
 halt(){
  const a=new AutoStore({lines:Infinity}),l=a.wall.line;let kept=null,wait=0
  const {most}=run(a,1.2,t=>{l.halt=t>1200&&t<1800;if(t>1201&&t<1799){const now=l.parcels.filter(c=>c.id<=(kept?.id??Infinity)).map(c=>c.s).join();if(!kept)kept={id:l.number,now};else assert.equal(l.parcels.filter(c=>c.id<=kept.id).every(c=>c.v===0),true,'moves while halted');wait+=a.wall.packers.some(m=>/Band/.test(m.state)&&m.box)}})
  assert(kept&&wait>0&&l.stats.parcels>150,JSON.stringify(l.stats));console.log('Packing line halt OK: at most '+most+' cartons on the belts, '+l.stats.parcels+' parcels')},
 // The sorter stands for a quarter of an hour: the belt over the hall fills up, nobody loses a parcel,
 // and afterwards everything runs off.
 backlog(){
  const a=new AutoStore({lines:Infinity}),l=a.wall.line;let peak=0
  run(a,1.05,t=>{a.wall.sorter.halt=t>600&&t<1500;peak=Math.max(peak,l.parcels.filter(c=>c.s>L.riseS).length)})
  assert(peak>50&&l.parcels.length<45&&l.stats.parcels>230,[peak,l.parcels.length,l.stats.parcels].join());console.log('Packing line backlog OK: '+peak+' parcels waited on the way to the sorter')}
}
const only=process.argv.slice(2)
if(only.length)for(const k of only)parts[k]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
