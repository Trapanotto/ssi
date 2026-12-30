// Safari translates shaders and finishes programs on the same few threads. A program whose shaders are not
// translated yet holds up everything sent to the card after it, and the page with the next question. After
// 15 s of that Safari takes the card away for good. So a program is only sent once its shaders are ready,
// and few at a time; the others wait here. Elsewhere it serves the first picture: what that needs comes first.
const DONE=0x91B1
export const apple=()=>/^Apple/.test(globalThis.navigator?.vendor??'')
export function paceLinks(gl,most=5){
 // Without the extension a browser cannot say what is ready (Firefox): there everything stays as it is.
 if(!gl||gl.paced||!gl.getExtension?.('KHR_parallel_shader_compile'))return
 const waiting=[],running=new Set(),link=gl.linkProgram.bind(gl),ask=gl.getProgramParameter.bind(gl);let last=-9,timer=0,sent=0
 const start=i=>{const p=waiting.splice(i,1)[0];link(p);running.add(p);sent++}
 const written=p=>gl.getAttachedShaders(p)?.every(s=>gl.getShaderParameter(s,DONE)!==false)??true
 const pump=()=>{
  last=performance.now()
  for(const p of running)if(ask(p,DONE)!==false)running.delete(p)
  // The first ones done that early: this phone knows the page, the others will be just as quick.
  if(pace.first&&sent>=pace.first&&!running.size&&last<9000)pace.first=Infinity
  while(sent<pace.first&&running.size<most){const i=waiting.findIndex(written);if(i<0)break;start(i)}
 }
 const tick=()=>{timer=0;if(waiting.length){pump();timer=setTimeout(tick,30)}}
 gl.linkProgram=p=>{waiting.push(p);timer||=setTimeout(tick,30)}
 gl.getProgramParameter=(p,what)=>{
  if(what===DONE){
   if(waiting.length&&performance.now()-last>8)pump()
   return waiting.includes(p)?false:ask(p,DONE)
  }
  // Somebody draws with it already: it goes first.
  const i=waiting.indexOf(p);if(i>=0)start(i)
  return ask(p,what)
 }
 // first: how many may be sent for the time being. busy: how many the card is working on.
 // prefer: these come before all others, and are what 'first' stands for.
 const pace=gl.paced={first:Infinity,get busy(){pump();return running.size},
  prefer(list){const set=new Set(list),mine=waiting.filter(p=>set.has(p));waiting.splice(0,waiting.length,...mine,...waiting.filter(p=>!set.has(p)));if(pace.first<Infinity)pace.first=sent+mine.length}}
}
// The pictures for the signs are drawn by hundreds of canvases. Safari hands each of them to the graphics card,
// where they line up with the shaders, and the first look at a pixel waits for all of it. The processor
// draws them at once.
export function plainCanvas(){
 const C=globalThis.HTMLCanvasElement?.prototype,open=C?.getContext;if(!open||open.plain)return
 C.getContext=function(kind,how){return open.call(this,kind,kind==='2d'?{willReadFrequently:true,...how}:how)}
 C.getContext.plain=true
}
