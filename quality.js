// Five render levels and a governor that picks one from measured frame times.
// It steps down quickly, steps up only after a long calm period, and lengthens
// the waiting time whenever a step up turns out to be too expensive. A busy
// processor is no reason to draw a coarser picture: see sample().
// out: largest output in megapixels, scale: inner picture relative to the output.
// The temporal filter in post.js rebuilds the full output from the inner pictures.
export const levels=[
 {name:'Sparsam',out:2.1,scale:.5,shadow:1536,every:3,samples:0,occlusion:.34,ao:5,haze:8,mirror:320,detail:.62,contact:0,bloom:3,blur:0,fine:0},
 {name:'Niedrig',out:2.6,scale:.59,shadow:2048,every:2,samples:0,contact:0,bloom:4,blur:0,occlusion:.42,ao:8,haze:14,mirror:512,detail:.70,fine:1},
 {name:'Mittel',out:3.7,scale:.67,shadow:2048,every:2,samples:2,contact:8,bloom:5,blur:5,occlusion:.5,ao:12,haze:18,mirror:896,detail:.85,fine:1},
 {name:'Hoch',out:5,scale:.8,shadow:3072,every:1,samples:4,contact:12,bloom:6,blur:9,occlusion:.6,ao:16,haze:28,mirror:1280,detail:1,fine:1},
 {name:'Ultra',out:8.3,scale:1,shadow:4096,every:1,samples:4,contact:20,bloom:6,blur:13,occlusion:.72,ao:20,haze:36,mirror:1280,detail:1.25,fine:1}
]
// Pixel sizes for a window of wide x tall CSS pixels.
export function picture(level,wide,tall,dpr=1){
 const ratio=Math.min(Math.max(1,dpr),Math.max(.75,Math.sqrt(level.out*1e6/(wide*tall))))
 // Small screens and windows would be left with a handful of pixels inside: no level
 // computes fewer than .8 megapixels while the output has more.
 const scale=(w,h)=>Math.max(level.scale,Math.min(1,Math.sqrt(8e5/(w*h))))
 return {ratio,inner:(w,h)=>[Math.max(2,Math.round(w*scale(w,h))),Math.max(2,Math.round(h*scale(w,h)))]}
}
const slow=1000/42,fast=1000/55,batch=40
export class Governor{
 constructor(level=3,top=levels.length-1){this.top=top;this.level=this.home=level;this.auto=true;this.wait=6000;this.relief=0;this.reset()}
 // Second dial for a busy processor: shadows and mirrors are redrawn less often and
 // small parts disappear earlier. The sharpness of the picture is not touched.
 get every(){return levels[this.level].every+this.relief}
 get detail(){return levels[this.level].detail*(1-.14*this.relief)}
 reset(){this.times=[];this.cards=[];this.calm=0;this.settle=1500;this.probe=null;this.hold=0;this.patience=90000}
 cycle(){
  // Q: automatic, then each fixed level from the best to the cheapest.
  if(this.auto){this.auto=false;this.level=levels.length-1}
  else if(this.level>0)this.level--
  else{this.auto=true;this.level=this.home;this.wait=6000}
  this.trial=0;this.relief=0;this.reset()
 }
 // Returns true when the level has changed. Pauses and tab switches are ignored.
 // card: time the graphics card needed, where the browser reports it. Without it
 // a step down is a trial: if it does not help, the card was not the brake.
 sample(ms,card){
  if(!this.auto||ms<=0||ms>250)return false
  if(this.settle>0){this.settle-=ms;return false}
  this.times.push(ms);if(card>0)this.cards.push(card)
  if(this.trial>0)this.trial-=ms
  if(this.times.length<batch)return false
  const sorted=this.times.sort((a,b)=>a-b),median=sorted[batch>>1],total=sorted.reduce((a,b)=>a+b)
  const gpu=this.cards.length>5?this.cards.sort((a,b)=>a-b)[this.cards.length>>1]:undefined
  this.times=[];this.cards=[];if(this.hold>0)this.hold-=total
  const idle=gpu!==undefined&&gpu<.6*median,probe=this.probe;this.probe=null
  if(probe&&gpu===undefined&&median>slow&&median>.9*probe.ms){
   this.level=probe.level;this.relief=Math.min(2,this.relief+1);this.hold=this.patience;this.patience=Math.min(6e5,this.patience*2);this.calm=0;this.settle=1500
   return true
  }
  if(median>slow&&!idle){
   this.calm=0
   if(this.level===0||this.hold>0)return false
   if(this.trial>0)this.wait=Math.min(240000,this.wait*4)
   this.probe={level:this.level,ms:median};this.level--;this.trial=0;this.settle=1500
   return true
  }
  if(median>slow&&idle&&this.relief<2){this.relief++;this.calm=0;this.ease=0;this.settle=1500;return true}
  if(this.relief&&median<fast){this.ease=(this.ease||0)+total;if(this.ease>=60000){this.ease=0;this.relief--;this.calm=0;this.settle=1500;return true}}
  this.calm=median<fast||idle&&gpu<8?this.calm+total:0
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
// Time the graphics card spends on one picture. Null where the browser hides it.
export function stopwatch(gl){
 const ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2');if(!ext||!gl.createQuery)return {start(){},stop(){},read(){}}
 let query=null,running=false
 return {
  start(){if(query)return;query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);running=true},
  stop(){if(running){gl.endQuery(ext.TIME_ELAPSED_EXT);running=false}},
  read(){
   if(!query||running||!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return undefined
   const broken=gl.getParameter(ext.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(query,gl.QUERY_RESULT);gl.deleteQuery(query);query=null
   return broken?undefined:ns/1e6
  }}
}
