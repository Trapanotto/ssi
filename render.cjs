// GPU regression frames from the scene module, without a browser.
const fs=require('fs'),webgl=require('@onirenaud/node-webgl'),canvas2d=require('@napi-rs/canvas')
const Path2D=canvas2d.Path2D; const innerWidth=+process.env.WIDTH||1024,innerHeight=innerWidth*9/16
const canvas=webgl.createCanvas(innerWidth,innerHeight)
const dummy=new Proxy({},{get:(o,k)=>k==='classList'?dummy:()=>dummy})
globalThis.studioImage=blob=>{
 const im=new canvas2d.Image()
 im.src=Buffer.from(blob,'base64')
 const w=im.width,h=im.height,c=canvas2d.createCanvas(w,h).getContext("2d")
 c.drawImage(im,0,0)
 return {width:w,height:h,data:new Uint8Array(c.getImageData(0,0,w,h).data.buffer)}
}
const document={body:dummy,createElement(){const a=canvas2d.createCanvas(2,2);Object.defineProperty(a,'data',{get(){return new Uint8Array(this.getContext('2d').getImageData(0,0,this.width,this.height).data.buffer)}});return a},querySelector:()=>dummy}
const requestAnimationFrame=()=>{},devicePixelRatio=1,window=globalThis
let onkeydown,onkeyup,onblur,onmouseup,onmousemove,onresize
const source=fs.readFileSync('warehouse.js','utf8').replace('new T.WebGLRenderer({','new T.WebGLRenderer({canvas,preserveDrawingBuffer:true,').replace(/r.setPixelRatio\(.*?\);/g,'r.setPixelRatio(1);')
const capture=`
// Temporal filters need a few still frames before a picture is converged.
const settle=()=>{for(let i=0;i<20;i++)draw()}
if(process.env.STUDIO){
 for(const token of process.argv.slice(2)){
   const [key,...a]=token.split(':')
   const [x,y,z,b,c,d,at,i=5,time]=a.map(Number)
   if(time>inventory.time)inventory.advance(time-inventory.time)
   if(Number.isFinite(at))fleetTime=F.order(i,40).at+at
   frame(last)
   cam.position.set(x,y,z);cam.lookAt(b,c,d)
   animate(fleetTime);settle()
   fs.writeFileSync("flow"+key+".png",canvas.toBuffer("image/png"))
   console.log(key,r.getContext().getError())
 }
}else if(process.env.STOCK){
 for(const token of process.argv.slice(2)){
  const [mode,at]=token.split('-')
  if(+at>inventory.time)inventory.advance(+at-inventory.time)
  wing.update()
  if(mode!=='follow')observeFreight(mode)
  frame(last);settle()
  console.log(token,freight.u.id,Stock.status(freight.u,inventory.time),r.getContext().getError())
  fs.writeFileSync("flow"+token+".png",canvas.toBuffer("image/png"))
 }
}else if(process.env.FLOW){
 const i=+process.env.FLOW
 const o=F.order(i,+(process.env.CYCLE||40))
 selectLoad(o)
 rideBot=!!process.env.RIDE
 for(let token of process.argv.slice(2)){
 returnView=token.startsWith('back')
 const t=({in:o.start+6,back4:F.emptyEnd(i)-.52,feed:F.fillAt(i)-.52,stock:-12,lift:2,bot:10,pick:26.7,drop:28.6,full:29.3+o.lag,back:32.3,back2:40,back3:F.emptyEnd(i)-8,cap:o.packAt+o.ticket.delay+7.94,carry:o.packAt+o.ticket.delay+8.97,press:o.packAt+o.ticket.delay+10.18,seal:o.packAt+o.ticket.delay+10,label:o.packAt+o.ticket.delay+12.68,pack:o.packAt+o.ticket.delay+13,buffer:o.packAt+o.ticket.c+.6,arm:o.gripAt+1.5,out:o.end-9,turn:o.sortAt+1})[token]??Number(token)
 fleetTime=o.at+t;frame(last);settle();console.log(token,F.milestone(o,t),r.getContext().getError())
 fs.writeFileSync("flow"+token+".png",canvas.toBuffer("image/png"))
 }
}else for(const i of process.argv.slice(2)){
 if(process.env.STATS){const stats={};scene.traverse(o=>{if(o.isInstancedMesh&&o.visible){let k=o.geometry.type+" "+o.frustumCulled+" "+o.material.id;stats[k]=(stats[k]||0)+o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});console.log(stats)} visit(+i-1);r.info.autoReset=false;r.info.reset();frame(last+20);settle();console.log("map",sun.shadow.map?.width,sun.shadow.camera.position,scene.children.filter(o=>o.castShadow).length); if(process.env.BENCH){for(let k=0;k<8;k++){let start=performance.now();frame(last+20);settle();r.getContext().finish();console.log(performance.now()-start)}}
 fs.writeFileSync('view'+i+'.png',canvas.toBuffer('image/png'))
 console.log(i,r.info.render.calls,r.info.render.triangles,r.getContext().getError())
}
`
eval(require('esbuild').buildSync({stdin:{contents:source+capture,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)







