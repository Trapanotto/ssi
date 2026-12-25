// Five render levels and a governor that picks one from measured frame times.
// It steps down quickly, steps up only after a long calm period, and doubles
// the waiting time whenever a step up turns out to be too expensive.
export const levels=[
 {name:'Mobil',width:900,dpr:1.25,shadow:1024,every:3,samples:0,occlusion:.34,ao:5,haze:8,mirror:320,detail:.38,contact:0,bloom:3,blur:0,fine:0},
 {name:'Niedrig',width:1100,dpr:.8,shadow:1024,every:2,samples:0,contact:0,bloom:4,blur:0,occlusion:.42,ao:8,haze:14,mirror:512,detail:.52,fine:1},
 {name:'Mittel',width:1600,dpr:1,shadow:2048,every:2,samples:2,contact:8,bloom:5,blur:5,occlusion:.5,ao:12,haze:18,mirror:896,detail:.75,fine:1},
 {name:'Hoch',width:2240,dpr:1.25,shadow:3072,every:1,samples:4,contact:12,bloom:6,blur:9,occlusion:.6,ao:16,haze:28,mirror:1280,detail:1,fine:1},
 {name:'Ultra',width:2880,dpr:2,shadow:4096,every:1,samples:4,contact:20,bloom:6,blur:13,occlusion:.72,ao:20,haze:36,mirror:1280,detail:1.25,fine:1}
]
const slow=1000/42,fast=1000/55,batch=40
export class Governor{
 constructor(level=3,top=levels.length-1){this.top=top;this.level=this.home=level;this.auto=true;this.wait=6000;this.reset()}
 reset(){this.times=[];this.calm=0;this.settle=1500}
 cycle(){
  // Q: automatic, then each fixed level from the best to the cheapest.
  if(this.auto){this.auto=false;this.level=levels.length-1}
  else if(this.level>0)this.level--
  else{this.auto=true;this.level=this.home;this.wait=6000}
  this.trial=0;this.reset()
 }
 // Returns true when the level has changed. Pauses and tab switches are ignored.
 sample(ms){
  if(!this.auto||ms<=0||ms>250)return false
  if(this.settle>0){this.settle-=ms;return false}
  this.times.push(ms)
  if(this.trial>0)this.trial-=ms
  if(this.times.length<batch)return false
  const sorted=this.times.sort((a,b)=>a-b),median=sorted[batch>>1],total=sorted.reduce((a,b)=>a+b)
  this.times=[]
  if(median>slow){
   this.calm=0
   if(this.level===0)return false
   if(this.trial>0)this.wait=Math.min(240000,this.wait*4)
   this.level--;this.trial=0;this.settle=1500
   return true
  }
  this.calm=median<fast?this.calm+total:0
  if(this.calm>=this.wait&&this.level<this.top){
   this.level++;this.calm=0;this.trial=9000;this.settle=1500
   return true
  }
  return false
 }
 get label(){return (this.auto?'Auto · ':'')+levels[this.level].name}
}
export const handheld=()=>/android|iphone|ipad|mobile/i.test(globalThis.navigator?.userAgent||'')||!!globalThis.matchMedia?.('(pointer:coarse) and (hover:none)').matches
// Phones start at the bottom, integrated graphics one level lower. The measurement decides afterwards.
export function firstLevel(gl){
 if(handheld())return 0
 try{
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const name=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
  return /intel|iris|uhd|adreno|mali|swiftshader|llvmpipe|vega \d|radeon\(tm\) graphics/i.test(name)?2:3
 }catch{return 3}
}
