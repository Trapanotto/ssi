// Safari translates shaders and finishes programs on the same few threads. A program whose shaders are not
// translated yet holds up everything sent to the card after it, and the page with the next question. After
// 15 s of that Safari takes the card away for good. So a program is only sent once its shaders are ready,
// and few at a time; the others wait here. Elsewhere it serves the first picture: what that needs comes first.
const DONE=0x91B1
export const apple=()=>/^Apple/.test(globalThis.navigator?.vendor??'')
const ASK='KHR_parallel_shader_compile'
export function paceLinks(gl,most=5){
 if(!gl?.linkProgram||gl.paced)return
 // Without the extension a browser cannot say what is ready (Firefox), and everything sent later waits for all of it.
 // There the shaders are held back as well, one program goes at a time, and a mark behind it tells when it is through.
 // Safari as well holds back all shaders but those of the simple picture until that has been drawn, see 'release'.
 const blind=!gl.getExtension(ASK),held=new Set(),marks=new Map();let rest=0,hold=false
 if(blind||apple()){
  const extension=gl.getExtension.bind(gl),translate=gl.compileShader.bind(gl),about=gl.getShaderParameter.bind(gl)
  if(blind){most=1;gl.getExtension=name=>name===ASK?{COMPLETION_STATUS_KHR:DONE}:extension(name)}
  gl.compileShader=s=>{if(blind||hold)held.add(s);else translate(s)};gl.translate=s=>{if(held.delete(s))translate(s)}
  gl.getShaderParameter=(s,what)=>{if(what===DONE)return !held.has(s)&&(blind||about(s,what));gl.translate(s);return about(s,what)}
 }
 const waiting=[],running=new Set(),link=gl.linkProgram.bind(gl),query=gl.getProgramParameter.bind(gl);let last=-9,timer=0,sent=0
 const ask=(p,what)=>{
  if(!blind||what!==DONE)return query(p,what)
  const mark=marks.get(p);if(!mark)return true
  if(!gl.isContextLost()&&gl.getSyncParameter(mark,gl.SYNC_STATUS)!==gl.SIGNALED)return false
  gl.deleteSync(mark);marks.delete(p);rest=performance.now()+(gl.paced.calm?25:700);return true
 }
 const start=i=>{
  const p=waiting.splice(i,1)[0];if(gl.translate)for(const s of gl.getAttachedShaders(p)??[])gl.translate(s)
  link(p);if(blind){marks.set(p,gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0));gl.flush()}
  running.add(p);sent++
 }
 const written=p=>blind||(gl.getAttachedShaders(p)?.every(s=>gl.getShaderParameter(s,DONE)!==false)??true)
 const pump=()=>{
  last=performance.now()
  for(const p of running)if(ask(p,DONE)!==false)running.delete(p)
  // The first ones done that early: this phone knows the page, the others will be just as quick.
  if(pace.first&&sent>=pace.first&&!running.size&&last<9000)pace.first=Infinity
  while(sent<pace.first&&running.size<most&&performance.now()>=rest){const i=waiting.findIndex(written);if(i<0)break;start(i)}
 }
 const tick=()=>{timer=0;if(waiting.length){pump();timer=setTimeout(tick,30)}}
 gl.linkProgram=p=>{waiting.push(p);timer||=setTimeout(tick,30)}
 gl.getProgramParameter=(p,what)=>{
  if(what===DONE){
   if(waiting.length&&performance.now()-last>8)pump()
   return waiting.includes(p)?false:ask(p,DONE)
  }
  // Somebody draws with it already: it goes first.
  const i=waiting.indexOf(p);if(i>=0){start(i);if(i>=pace.first-sent+1)pace.first++}
  return ask(p,what)
 }
 // first: how many may be sent for the time being. busy: how many the card is working on.
 // prefer: these come before all others, and are what 'first' stands for.
 const pace=gl.paced={first:Infinity,calm:true,
  hold(){if(!blind)hold=true},release(){if(!hold)return;hold=false;for(const s of [...held])gl.translate(s)},get busy(){pump();return running.size},
  prefer(list){const set=new Set(list),mine=waiting.filter(p=>set.has(p));waiting.splice(0,waiting.length,...mine,...waiting.filter(p=>!set.has(p)));if(pace.first<Infinity)pace.first=sent+mine.length}}
}
// Where each program holds up the picture there is a pause between two while the visitor moves.
export const hurry=(gl,calm)=>{if(gl.paced)gl.paced.calm=calm}
// The pictures for the signs are drawn by hundreds of canvases. Safari hands each of them to the graphics card,
// where they line up with the shaders, and the first look at a pixel waits for all of it. The processor
// draws them at once.
export function plainCanvas(){
 const C=globalThis.HTMLCanvasElement?.prototype,open=C?.getContext;if(!open||open.plain)return
 C.getContext=function(kind,how){return open.call(this,kind,kind==='2d'?{willReadFrequently:true,...how}:how)}
 C.getContext.plain=true
}
