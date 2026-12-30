const assert=require('node:assert/strict'),fs=require('node:fs')
const engine=require("web-audio-engine")
const api=(()=>{const module={exports:{}};eval(require("esbuild").buildSync({entryPoints:['acoustics.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const ctx=new engine.RenderingAudioContext({sampleRate:24000,numberOfChannels:2})
const camera={position:{x:0,y:1.67,z:0},matrixWorld:{elements:[1,0,0,0]}}
const hall=api.createMix(ctx)
function step(end,x,stop){
  while(ctx.currentTime<end){
    hall.mix(camera,[['lift','motor',x,1.4,0,.88,1.16],['room','air',0,1.67,0,.13]],!stop)
    ctx.processTo(ctx.currentTime+.045)
  }
}
step(1,-2);step(2,2);step(3,17);step(4,17,true)
const channels=ctx.exportAsAudioData().channelData
function rms(start){return channels.map(c=>Math.sqrt(c.slice(start*24000,(start+.22)*24000).reduce((n,v)=>n+v*v,0)/5280))}
const l=rms(.73),r=rms(1.73),far=rms(2.73),off=rms(3.73)
console.log({l,r,far,off})
assert(l[0]>2*l[1]&&r[1]>2*r[0])
assert(far[1]<r[1]/2&&off[0]<.0001&&off[1]<.0001)
assert(channels.every(c=>c.every(n=>Number.isFinite(n)&&Math.abs(n)<1)))
// Drive actual sound events from the warehouse state, with camera movement.
globalThis.document={hidden:false}
const S=(()=>{const module={exports:{}};eval(require("esbuild").buildSync({entryPoints:['stock.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const inv=new S.Inventory()
for(const [time,x,z,id] of [[236,-114,-171,'tractor'],[241,-80,-159,'section'],[243.5,-80,-159,'dock'],[250,-78,-159,'rma'],[250.15,-42,20,'aps0'],[330,84,-111,'east111'],[425,84,-101,'east121'],[472,84,-101,'door121']]){
 inv.advance(time-inv.time)
 camera.position.x=x;camera.position.z=z
 hall.update(camera,[],{},inv,1.75,0,false,true)
 ctx.processTo(ctx.currentTime+.14)
 assert(hall.channels.has(id),id)
}
assert(ctx.exportAsAudioData().channelData.every(c=>c.every(n=>Number.isFinite(n)&&Math.abs(n)<1)))
// The next lorry may wait in the freight building until the yard is free. The alarm starts when it reverses, not before.
{const O=(()=>{const module={exports:{}};eval(require("esbuild").buildSync({entryPoints:['outbound.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
 const mix=api.createMix(ctx),d=inv.docks[0];camera.position.x=104;camera.position.z=-111
 const alarm=state=>{for(let n=0;n<40000&&(O.gate(d.active,inv.time).state!==state||inv.time%1>.3);n++)inv.advance(.1);mix.update(camera,[],{},inv,1.75,0,false,true);ctx.processTo(ctx.currentTime+.14);return mix.channels.has('reverse111')}
 assert(!alarm('Nächstes Fahrzeug erwartet'),'reversing alarm of a lorry that stands still');assert(alarm('Rückwärts an die Rampe'),'no reversing alarm')}
