// Six render levels and a governor that picks one from measured frame times.
// It steps down quickly, steps up only after a long calm period, and lengthens
// the waiting time whenever a step up turns out to be too expensive. A busy
// processor is no reason to draw a coarser picture: see sample().
// out: largest output in megapixels, scale: inner picture relative to the output.
// The temporal filter in post.js rebuilds the full output from the inner pictures.
// least: inner megapixels no window goes below. mirror 0: the floor shines in one tone.
export const levels=[
 {name:'Einfach',out:1.1,least:.36,scale:.5,shadow:1024,every:3,samples:0,occlusion:.3,ao:4,haze:4,mirror:0,detail:.5,contact:0,bloom:2,blur:0,fine:0},
 {name:'Sparsam',out:2.1,scale:.5,shadow:1536,every:3,samples:0,occlusion:.34,ao:5,haze:8,mirror:320,detail:.62,contact:0,bloom:3,blur:0,fine:0},
 {name:'Niedrig',out:2.6,scale:.59,shadow:2048,every:2,samples:0,contact:0,bloom:4,blur:0,occlusion:.42,ao:8,haze:14,mirror:512,detail:.70,fine:1},
 {name:'Mittel',out:3.7,scale:.67,shadow:2048,every:2,samples:2,contact:8,bloom:5,blur:5,occlusion:.5,ao:12,haze:18,mirror:896,detail:.85,fine:1},
 {name:'Hoch',out:5,scale:.8,shadow:3072,every:1,samples:4,contact:12,bloom:6,blur:9,occlusion:.6,ao:16,haze:28,mirror:1280,detail:1,fine:1},
 {name:'Ultra',out:8.3,scale:1,shadow:4096,every:1,samples:4,contact:20,bloom:6,blur:13,occlusion:.72,ao:20,haze:36,mirror:1280,detail:1.25,fine:1}
]
// Pixel sizes for a window of wide x tall CSS pixels.
export function picture(level,wide,tall,dpr=1){
 const ratio=Math.min(Math.max(1,dpr),Math.max(.75,Math.sqrt(level.out*1e6/(wide*tall))))
 // Small screens and windows would be left with a handful of pixels inside: no level but
 // the simplest computes fewer than .8 megapixels while the output has more.
 const scale=(w,h)=>Math.max(level.scale,Math.min(1,Math.sqrt((level.least??.8)*1e6/(w*h))))
 return {ratio,inner:(w,h)=>[Math.max(2,Math.round(w*scale(w,h))),Math.max(2,Math.round(h*scale(w,h)))]}
}
const pace={0:[1000/42,1000/55],60:[1000/42,1000/55],30:[1000/26,1000/29]},batch=40
// 'thrifty' is for phones and weak notebooks. Warmth and battery count there, so the picture
// rate is capped: at 60, or at a steady 30 where 60 cannot be held. 'rate' tells the frame loop.
export class Governor{
 constructor(level=4,top=levels.length-1,thrifty=false){this.top=top;this.thrifty=thrifty;this.rate=thrifty?60:0;this.again=20000;this.quick=thrifty?6:0;this.long=0;this.steady=0;this.level=this.home=level;this.auto=true;this.wait=6000;this.relief=0;this.reset()}
 // Second dial for a busy processor: shadows and mirrors are redrawn less often and
 // small parts disappear earlier. The sharpness of the picture is not touched.
 get every(){return levels[this.level].every+this.relief}
 get detail(){return levels[this.level].detail*(1-.14*this.relief)}
 reset(){this.times=[];this.cards=[];this.calm=0;this.settle=1500;this.probe=null;this.hold=0;this.patience=90000}
 cycle(){
  // Q: automatic, then each fixed level from the best to the cheapest.
  if(this.auto){this.auto=false;this.level=this.top}
  else if(this.level>0)this.level--
  else{this.auto=true;this.level=this.home;this.wait=6000;if(this.thrifty)this.rate=60}
  this.trial=0;this.relief=0;this.reset()
 }
 // Returns true when level or rate have changed. Pauses and tab switches are ignored.
 // card: time the graphics card needed, where the browser reports it. Without it
 // a step down is a trial: if it does not help, the card was not the brake.
 sample(ms,card){const changed=this.judge(ms,card);if(changed)this.steady=0;return changed}
 judge(ms,card){
  if(!this.auto||ms<=0)return false
  // A pause is one long picture. Several in a row are a device that cannot cope.
  if(ms>250){if(!this.thrifty||ms>1500||++this.long<4)return false}else this.long=0
  const [slow,fast]=pace[this.rate],batch_=this.quick>0?12:batch
  if(this.settle>0){this.settle-=this.quick>0?3*ms:ms;return false}
  this.times.push(ms);if(card>0)this.cards.push(card)
  if(this.trial>0)this.trial-=ms
  if(this.times.length<batch_)return false
  const sorted=this.times.sort((a,b)=>a-b),median=sorted[batch_>>1],total=sorted.reduce((a,b)=>a+b)
  const gpu=this.cards.length>5?this.cards.sort((a,b)=>a-b)[this.cards.length>>1]:undefined
  this.times=[];this.cards=[];if(this.hold>0)this.hold-=total
  this.quick--;this.steady+=total
  const idle=gpu!==undefined&&gpu<.6*median,probe=this.probe;this.probe=null
  if(probe&&gpu===undefined&&median>slow&&median>.9*probe.ms){
   this.level=probe.level;this.relief=Math.min(2,this.relief+1);this.hold=this.patience;this.patience=Math.min(6e5,this.patience*2);this.calm=0;this.settle=1500
   return true
  }
  if(this.thrifty&&this.rate===60&&median>slow&&!(this.trial>0&&!this.raced)){
   // Half the pictures, evenly spaced, look calmer than an uneven 40 and cost half the warmth.
   if(this.raced)this.again=Math.min(6e5,this.again*6)
   this.rate=30;this.raced=false;this.trial=0;this.calm=0;this.settle=600
   if(median>1000/26&&this.level>0){this.probe={level:this.level,ms:median};this.level--}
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
  if(this.rate===30&&this.calm>=this.again&&!this.raced){this.rate=60;this.raced=true;this.calm=0;this.trial=9000;this.settle=600;return true}
  if(this.raced&&!(this.trial>0))this.raced=false
  if(this.calm>=(this.rate===30?Math.max(this.wait,2e4):this.wait)&&this.level<this.top&&!this.raced){
   this.level++;this.calm=0;this.trial=9000;this.settle=1500
   return true
  }
  return false
 }
 get label(){return (this.auto?'Auto · ':'')+levels[this.level].name}
}
export const handheld=()=>/android|iphone|ipad|mobile/i.test(globalThis.navigator?.userAgent||'')||!!globalThis.matchMedia?.('(pointer:coarse) and (hover:none)').matches
// The level of the last visit. Everything here may be missing: private windows, files opened
// from a disk, blocked storage. Then the first guess counts, as on a first visit.
const place='ssi-grafik'
export function remembered(){
 try{const q=JSON.parse(globalThis.localStorage.getItem(place)),level=levels.findIndex(l=>l.name===q.level);return level<0?null:{level,auto:q.auto!==false,rate:q.rate}}catch{return null}
}
export function remember(g){try{globalThis.localStorage.setItem(place,JSON.stringify({level:levels[g.level].name,auto:g.auto,rate:g.rate}))}catch{}}
// Ready for this device: the level of the last visit, otherwise the first guess. A page that
// died while starting, usually for want of memory, left its mark and begins at the bottom.
export function settledGovernor(gl){
 const lean=weak(gl),g=new Governor(firstLevel(gl),lean?3:levels.length-1,lean),was=globalThis.document?remembered():null
 if(was){g.level=Math.min(g.top,was.level);g.auto=was.auto;if(lean&&was.rate===30)g.rate=30}
 if(lean&&globalThis.document)try{if(sessionStorage.getItem(place)){g.level=0;g.auto=true;g.rate=30}sessionStorage.setItem(place,'1')}catch{}
 return g
}
export const alive=()=>{try{sessionStorage.removeItem(place)}catch{}}
// The one switch for everything that is decided while loading: smaller textures, simpler
// shaders, no extras. True for phones and tablets, computers with 4 GB or less and old
// graphics. The first call with the context (right after the renderer is made) settles it
// for this visit. '?geraet=schwach' and '?geraet=stark' in the address force it.
const feeble=/adreno|mali|powervr|videocore|swiftshader|llvmpipe|basic render|intel.*(\bhd graphics|uhd graphics(?! 7[37]0)|gma)/i
let settled
export function weak(gl){
 if(settled!==undefined)return settled
 const said=/[?&]geraet=(schwach|stark)/.exec(globalThis.location?.search||'')?.[1]
 const answer=said?said==='schwach':handheld()||globalThis.navigator?.deviceMemory<=4||!!gl&&feeble.test(cardName(gl))
 if(gl)settled=answer
 return answer
}
function cardName(gl){
 try{const info=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{return ''}
}
// Pictures for a weak device: at most 'most' pixels on the longer side. The full one is let go.
export function fit(img,most){
 const k=most/Math.max(img.width,img.height);if(!weak()||!(k<1)||typeof document==='undefined')return img
 const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k)
 const u=c.getContext('2d');u.imageSmoothingQuality='high';u.drawImage(img,0,0,c.width,c.height)
 if(img.getContext)img.width=img.height=0
 return c
}
// Phones start one level above the bottom, integrated graphics one below the usual. The measurement decides afterwards.
export function firstLevel(gl){
 if(handheld())return 1
 if(weak(gl))return 2
 return /intel|iris|uhd|adreno|mali|swiftshader|llvmpipe|vega \d|radeon\(tm\) graphics/i.test(cardName(gl))?3:4
}
// Time the graphics card spends on one picture. Null where the browser hides it.
export function stopwatch(gl){
 const ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2');if(!ext||!gl.createQuery)return {start(){},stop(){},read(){}}
 // Asked before the card has finished, Metal answers now and then with an error. So a mark goes first.
 let query=null,running=false,mark=null
 return {
  start(){if(query)return;query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);running=true},
  stop(){if(running){gl.endQuery(ext.TIME_ELAPSED_EXT);running=false;mark=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)}},
  read(){
   if(!query||running||mark&&gl.getSyncParameter(mark,gl.SYNC_STATUS)!==gl.SIGNALED)return undefined
   if(mark){gl.deleteSync(mark);mark=null}
   if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return undefined
   const broken=gl.getParameter(ext.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(query,gl.QUERY_RESULT);gl.deleteQuery(query);query=null
   return broken?undefined:ns/1e6
  }}
}
