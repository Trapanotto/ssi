// Smoke-test the self-contained HTML as delivered, with an offline WebGL2
// canvas. Verify the actual bundled scene, control IDs and key handlers.
const fs=require('node:fs'),assert=require('node:assert/strict')
const webgl=require('@onirenaud/node-webgl'),c2d=require('@napi-rs/canvas')
const html=fs.readFileSync('index.html','utf8')
const shell=html.split('<script>')[0],source=html.slice(shell.length+8,html.indexOf('</script>'))
const ids=new Set([...shell.matchAll(/id="([^"]+)"/g)].map(m=>m[1]))
const innerWidth=+process.env.WIDTH||960,innerHeight=innerWidth*9/16,devicePixelRatio=1
const canvas=webgl.createCanvas(innerWidth,innerHeight)
canvas.style??={}
const gl=canvas.getContext("webgl2",{antialias:true,preserveDrawingBuffer:true})
let scheduled,now
const requestAnimationFrame=f=>{scheduled=f}
const dummy=new Proxy({},{get:(o,k)=>k==='classList'||k==='style'?dummy:()=>dummy})
const dom=new Map(Array.from(ids,k=>[k,{hidden:false,style:{},classList:dummy}]))
dom.set('map',c2d.createCanvas(640,504))
function element(){
 const c=c2d.createCanvas(2,2)
 Object.defineProperty(c,'data',{get:()=>new Uint8Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)})
 return c
}
globalThis.studioImage=blob=>{
 const im=new c2d.Image();im.src=Buffer.from(blob,'base64')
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
eval(source)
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
console.log('Bundled HTML, controls, map and GPU OK')
