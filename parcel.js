// How data travels in the page. The build turns pictures and geometry into short names:
// '@name#colour#width' is a picture that may still be on its way, '&mode,offset,values,width,stride' a part of
// the packed geometry. Tests and tools read the source files, where the same places hold base64.
import * as T from 'three'
import {weak} from './quality.js'

const raw=s=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b}
export function unpack(s,type){
 if(s[0]!=='&')return new type(raw(s).buffer)
 const [mode,from,count,width,stride]=s.slice(1).split(',').map(Number),all=globalThis.paket.geo
 if(!mode)return new type(all.slice(from,from+count*width).buffer)
 // Differences to the previous value of the same column, low bytes first, then high bytes.
 const out=new type(count),bits=new (width===2?Uint16Array:Uint8Array)(out.buffer)
 let at=from
 if(mode===2){
  // Indices: distance below the highest one so far.
  for(let i=0,top=0;i<count;i++,at++){const d=all[at]|all[at+count]<<8;bits[i]=top-d;if(!d)top++}
  return out
 }
 for(let c=0;c<stride;c++)for(let i=c,last=0;i<count;i+=stride,at++){
  let d=all[at];if(width===2){d|=all[at+count]<<8;d=d>>>1^-(d&1)}
  bits[i]=last+=d
 }
 return out
}

// Decodes beside the main thread where the browser can. Old Safari and Firefox ignore the
// options, so a picture of eight pixels shows once whether they are obeyed.
const how={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}
// Height follows by itself. Reduced while it is decoded: afterwards it would happen in the main thread.
const small=most=>({resizeWidth:most,resizeQuality:'high'})
let able
const obeyed=()=>able??=(async()=>{try{
 const c=document.createElement('canvas');c.width=2;c.height=4;const u=c.getContext('2d');u.fillStyle='#000';u.fillRect(0,0,2,2);u.fillStyle='#fff';u.fillRect(0,2,2,2)
 const b=await createImageBitmap(await new Promise(ok=>c.toBlob(ok)),{...how,...small(1)});u.drawImage(b,0,0);const d=u.getImageData(0,0,1,2).data
 return b.width===1&&b.height===2&&d[0]>200&&d[4]<55
}catch{return false}})()
const kind=code=>code.startsWith('UklG')?'webp':'jpeg',address=code=>'data:image/'+kind(code)+';base64,'+code
async function decode(code,most,upright,width){
 if(!upright&&await obeyed())try{
  let blob;try{blob=await (await fetch(address(code))).blob()}catch{blob=new Blob([raw(code)])}
  return await createImageBitmap(blob,width>most?{...how,...small(most)}:how)
 }catch{}
 const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=address(code)})
 if(!(img.width>most))return img
 const c=document.createElement('canvas');c.width=most;c.height=Math.round(most*img.height/img.width);const u=c.getContext('2d');u.imageSmoothingQuality='high';u.drawImage(img,0,0,c.width,c.height);return c
}
let loading=0,chain=Promise.resolve()
export const texturesReady=()=>loading===0
// One after the other: a decoded picture of 2048 pixels takes 16 MB until the card has it.
export function picture(code,done,most=Infinity,upright=false){
 loading++
 const [name,,width]=code.slice(1).split('#'),here=code[0]==='@'?globalThis.paket.bild(name):code
 chain=chain.then(async()=>{try{done(await decode(await here,most,upright,+width));if(globalThis.paket)globalThis.paket.teile[name]=null}catch(e){console.error('Bild',name.slice(0,40),e)}loading--})
}
// A texture with a picture. All textures of the same picture share it, on the graphics card as well.
const sources=new Map()
let card,open=false
// Asks for the first limit at once: later the question would wait for everything sent before.
export const useCard=r=>{card=r;r.capabilities?.getMaxAnisotropy?.()}
export function attach(t,code,most=Infinity){
 if(globalThis.studioImage){t.image=globalThis.studioImage(code);t.needsUpdate=true;return t}
 if(typeof Image==='undefined')return t
 let s=sources.get(code)
 if(!s){
  s={users:[],source:null};sources.set(code,s)
  picture(code,img=>{s.source=new T.TextureSource(img);s.source.needsUpdate=true;for(const u of s.users)show(u,s)},weak()?most:Infinity)
 }
 s.users.push(t);if(s.source)show(t,s)
 return t
}
function show(t,s){
 if(t.version)t.dispose()
 t.source=s.source;t.flipY=!(typeof ImageBitmap!=='undefined'&&s.source.data instanceof ImageBitmap);t.version++
 // While the hall is being built the card is busy with the sky and the shaders; asked now, the main
 // thread would stand still until it is done. Later pictures go up as they arrive.
 if(open){card.initTexture(t);s.sent=(s.sent??0)+1;letGo(s)}
}
// The card has its own copy: the decoded picture takes up to 16 MB of memory for nothing.
function letGo(s){if(s.sent>=s.users.length)s.source.data.close?.()}
// The visitor may enter before the last picture is there: until then its mean colour.
export function fillGaps(){
 for(const [code,s] of sources)if(!s.source){
  const c=document.createElement('canvas');c.width=c.height=1;const u=c.getContext('2d');u.fillStyle='#'+(code.split('#')[1]||'808080');u.fillRect(0,0,1,1)
  for(const t of s.users){t.image=c;t.needsUpdate=true}
 }
}
// Hands every texture of the scene to the card in short turns, so the first picture need not
// wait for all of them and no later one stumbles over a new texture.
export function textureJobs(scene){
 const seen=new Set(),jobs=[]
 open=true
 for(const s of sources.values())if(s.source){for(const t of s.users){seen.add(t);jobs.push(()=>{card.initTexture(t);s.sent=(s.sent??0)+1})}jobs.push(()=>letGo(s))}
 scene.traverse(o=>{for(const m of [o.material].flat())if(m&&!seen.has(m)){seen.add(m);for(const k in m){const t=m[k];if(t?.isTexture&&!t.isRenderTargetTexture&&t.version&&t.image&&!seen.has(t)){seen.add(t);jobs.push(()=>card.initTexture(t))}}}})
 return jobs
}
// Work that no program and no place in the scene depends on. It is done while the driver translates.
// Before postpone() and after due() it is done at once.
let put=null
export const postpone=()=>{put=[]},later=job=>{if(put)put.push(job);else job()},due=()=>{const l=put??[];put=null;return l}
// A shape that gets its points later: one triangle without extent, fed like the real one, so that programs can be tried with it.
export function hollow(sizes){
 const g=new T.BufferGeometry();for(const k in sizes)g.setAttribute(k,new (k==='skinIndex'?T.Uint16BufferAttribute:T.Float32BufferAttribute)(new Array(3*sizes[k]).fill(0),sizes[k]))
 g.setIndex([0,1,2]);return g
}
export async function inTurns(jobs,pause){
 for(let from=performance.now();jobs.length;){jobs.shift()();if(performance.now()-from>14){await pause(0);from=performance.now()}}
}
