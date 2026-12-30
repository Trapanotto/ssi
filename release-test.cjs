// Smoke-test the self-contained HTML as delivered, with an offline WebGL2
// canvas. Verify the actual bundled scene, control IDs and key handlers.
const fs=require('node:fs'),assert=require('node:assert/strict')
const webgl=require('@onirenaud/node-webgl'),c2d=require('@napi-rs/canvas')
const html=fs.readFileSync(process.env.PAGE||'index.html','utf8')
const shell=html.replace(/<script>[^]*?<\/script>/g,''),parts={}
for(const [,name,text] of html.matchAll(/teil\("([^"]+)","([^"]+)",[01]\)/g))parts[name]=(parts[name]??'')+text
const unzip=name=>require('node:zlib').gunzipSync(Buffer.from(parts[name],'base64')),source=unzip('code').toString()
// As on a slow network: the geometry is there only once the page has waited for it.
globalThis.paket={da:{then(ok){globalThis.paket.geo??=new Uint8Array(unzip('geo'));ok()}}}
// Progress must only ever rise and has to pass through every stage.
const progress=[],lade=async p=>{progress.push(p)}
const ids=new Set([...shell.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))
const innerWidth=+process.env.WIDTH||960,innerHeight=innerWidth*9/16,devicePixelRatio=1
const canvas=webgl.createCanvas(innerWidth,innerHeight)
canvas.style??={}
const gl=canvas.getContext("webgl2",{antialias:true,preserveDrawingBuffer:true})
let scheduled,now
const requestAnimationFrame=f=>{scheduled=f}
const dummy=new Proxy({},{get:(o,k)=>k==='classList'||k==='style'?dummy:()=>dummy})
const dom=new Map(Array.from(ids,k=>[k,{hidden:false,style:{},classList:dummy,append(){}}]))
dom.set('map',c2d.createCanvas(640,504))
function element(){
 const c=c2d.createCanvas(2,2)
 // Enough of an element for the panels, whose contents are not looked at here.
 for(const k of ['append','setAttribute','removeAttribute','addEventListener','remove','click','focus','replaceChildren'])c[k]??=()=>{}
 c.style??={};c.classList??=dummy;c.dataset??={};c.querySelector??=()=>null;c.querySelectorAll??=()=>[]
 Object.defineProperty(c,'data',{get:()=>new Uint8Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)})
 return c
}
globalThis.studioImage=code=>{
 const im=new c2d.Image(),name=code.slice(1).split('#')[0];assert(parts[name],'picture missing: '+name);im.src=Buffer.from(parts[name],'base64')
 const {width,height}=im
 const g=c2d.createCanvas(width,height).getContext('2d')
 g.drawImage(im,0,0)
 return {width,height,data:new Uint8Array(g.getImageData(0,0,width,height).data.buffer)}
}
const document={body:dummy,createElement:element,createElementNS:()=>canvas,querySelector(k){
 const id=k.slice(1)
 assert(ids.has(id),'Missing '+k)
 return dom.get(id)
}}
const window=globalThis,Path2D=c2d.Path2D
let onkeydown,onkeyup,onblur,onmouseup,onmousemove,onresize
(async()=>{
await eval('(async()=>{'+source+'\n})()')
assert(progress.length>9);progress.reduce((a,b)=>{assert(b>=a-1e-6,'progress falls '+a+' '+b);return b})
console.log('Loading steps',progress.map(Math.round).join(' '))
now=performance.now()
assert(scheduled&&onkeydown)
for(const code of ['Digit8','Digit8','F2','F3','F4','KeyT','KeyY','KeyT','KeyE','KeyT','KeyP','KeyT','Digit2']){
 const event={code,preventDefault(){}}
 onkeydown(event);onkeyup(event)
 scheduled(now+=21)
 assert.equal(gl.getError(),0)
 console.log(code,dom.get('place').textContent,dom.get('phase').textContent)
 if(code==='F2')assert.match(dom.get('place').textContent,/R01/)
 if(code==='F4')assert.match(dom.get('place').textContent,/Verladung/)
 if(code==='KeyY')assert.match(dom.get('place').textContent,/Folienwickler|Exyz/)
 if(code==='KeyE')assert.match(dom.get('place').textContent,/Entladung|Exyz/)
 if(process.env.SAVE&&['F4','Digit2','Digit8'].includes(code))fs.writeFileSync('flowRelease'+code+'.png',canvas.toBuffer('image/png'))
}
// The south annex: its stations, both journeys, the control room and the show.
for(const [code,shiftKey,name] of [['PageUp',false,/AutoStore/],['F1',false,/Quergurt/],['Backspace',false,/Behälter/],['F1',true,/Tourenpuffer/],['F2',true,/Kanallager/],['F3',true,/Case Picking/],['Enter',true],['Enter',true],['KeyT',true],['Escape',false],['F9',true],['Escape',false],['KeyM',true],['KeyW',false],['KeyM',true],['Digit2',false,/FastBots/]]){
 const event={code,key:/^Key/.test(code)?code[3]:code,shiftKey,preventDefault(){}};onkeydown(event);onkeyup(event);for(let k=0;k<3;k++)scheduled(now+=21)
 assert.equal(gl.getError(),0,code);if(name)assert.match(dom.get('place').textContent,name)
}
console.log('Annex, journeys, control room and show OK')
console.log('Bundled HTML, controls, map and GPU OK')
})().catch(e=>{console.error(e);process.exit(1)})
