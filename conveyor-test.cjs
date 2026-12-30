const assert=require('node:assert/strict')
const {C,S,T}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"import * as S from './stock.js';import * as C from './conveyors.js';import * as T from 'three';export {S,C,T}",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const web=C.spiral(T)
let previous=0,faces=0,min=1
for(let i=0;i<=7200;i++){
 const q=i/1200,d=web.draw(q),[tx,tz]=web.tangent(q),[gx,gz]=C.guide
 const theta=q*2*Math.PI,c=Math.cos(theta),s=Math.sin(theta)
 for(let j=0;j<=80;j++){
   const x=gx+(tx-gx)*j/80,z=gz+(tz-gz)*j/80
   min=Math.min(min,Math.max(Math.abs(x*c-z*s)-.6,Math.abs(z*c+x*s)-.47))
 }
 assert(d>=previous)
 if(d!==previous)faces++
 previous=d
}
assert.equal(faces,24)
assert.equal(web.strip.index.count,previous)
assert(min>0)
const inventory=new S.Inventory(),moving=[],placed=[],groups=[]
const api={solid(...a){assert(a.every(Number.isFinite))},group(x,y,z){const p=new T.Group();p.position.set(x,y,z);groups.push(p);return p},tube(){},box(...a){assert(a.slice(0,6).every(Number.isFinite))},glow(){},range(){}}
const transfer=C.junctions(api,inventory,moving)
for(const [x,z] of [[-67.75,63.15],[-67.75,70.75],[-64,70.75],[-70,116.75],[60,75.25],...S.gateZ.map(z=>[60,z])]){
 groups.length=0;transfer(x,z,.94)
 placed.push({roller:groups[0],chain:groups[1],stop:groups[4],switches:0,raised:false})
}
let stops=0
for(let j=0;j<14400;j++){
 inventory.yard.call(inventory.time);inventory.advance(.05)
 moving[0](inventory.time)
 for(const p of placed){
   const r=p.roller.position.y,y=p.chain.position.y
   assert(Math.abs(Math.max(r,y)-.94)<1e-7,'No active support')
   assert(Math.min(r,y)>=.908-1e-7)
   if(!p.raised&&y===.94)p.switches++
   p.raised=y===.94
   if(p.stop?.position.y>.94)stops++
 }
}
const cycles=placed.map(p=>p.switches)
console.log({faces,min,cycles,stops})
assert(cycles.every(v=>v>=2)&&stops>10)
