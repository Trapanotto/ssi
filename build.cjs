// Packs scene, data and pictures into one offline HTML file. The payload is
// gzip compressed and split into pieces, so the page can report real progress.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),esbuild=require('esbuild')
const {Image,createCanvas}=require('@napi-rs/canvas')
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))
const relief=new Set(['metal','brushed','board','wood','track','bump'])
async function shrink(code,quality){
 const image=new Image();image.src=Buffer.from(code,'base64')
 const canvas=createCanvas(image.width,image.height);canvas.getContext('2d').drawImage(image,0,0)
 const small=(await canvas.encode('webp',quality)).toString('base64')
 return small.length<code.length?small:code
}
const data={
 async 'pbr.json'(){const p=read('studio/pbr.json');for(const k in p)p[k]=await shrink(p[k],relief.has(k)?94:90);return p},
 async 'crew.json'(){const c=read('studio/crew.json');for(const k in c.images)if(k.endsWith('.jpg'))c.images[k]=await shrink(c.images[k],90);return c},
 // The floor painter reads every 1.5th value only: keep exactly those.
 async 'concrete.json'(){
  const [a,b]=read('concrete.json'),from=Buffer.from(a,'base64'),to=Buffer.alloc(1024*1024)
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++)to[y*1024+x]=from[Math.floor(x*1.5)+1536*Math.floor(y*1.5)]
  return [to.toString('base64'),b]
 }
}
const plugin={name:'ssi',setup(b){
 b.onLoad({filter:/(pbr|crew|concrete)\.json$/},async a=>({loader:'json',contents:JSON.stringify(await data[path.basename(a.path)]())}))
 b.onLoad({filter:/[\\/]ssi[\\/]warehouse\.js$|^warehouse\.js$/},a=>{
  let steps=0
  const contents=fs.readFileSync(a.path,'utf8')
   .replace(/^\/\/@step (\d+) (.*)$/gm,(_,n,text)=>{steps++;return `await lade(${(30+n*.4).toFixed(1)},'${text.trim()}')`})
   .replace(/^\/\/@warm$/m,()=>{steps++;return `await lade(70,'Grafik vorbereiten');await warm(p=>lade(70+29*p))`})
  if(steps<8)throw Error('loading steps missing')
  return {contents,loader:'js'}
 })
}}
;(async()=>{
 const code=(await esbuild.build({entryPoints:[path.join(__dirname,'warehouse.js')],bundle:true,minify:true,format:'esm',target:'es2022',write:false,plugins:[plugin]})).outputFiles[0].text
 if(!code.includes('await lade('))throw Error('no loading steps in bundle')
 const packed=zlib.gzipSync(code,{level:9}).toString('base64'),size=Math.ceil(packed.length/24/4)*4,parts=[]
 for(let i=0;i<packed.length;i+=size)parts.push(packed.slice(i,i+size))
 const payload=parts.map((p,i)=>`<script>teile.push("${p}");lade(${((i+1)/parts.length*22).toFixed(1)})</script>`).join('\n')
 const credit='<!-- Character data: MakeHuman / MPFB, CC0 assets distributed by VRM Avatar Maker\nhttps://github.com/ffunch/vrm-avatar-maker/tree/1435345c66da752e0e7a3b6cbae2c09bb1766c98\nTextures: ambientCG (CC0) Cardboard004 / Metal009 / Metal049B\nPoly Haven (CC0): Plywood by Rob Tuytel, Hangar Concrete Floor, Clean Asphalt and Smooth Concrete Floor by Dimitrios Savva\n'+fs.readFileSync(path.join(__dirname,'node_modules/three/LICENSE'),'utf8')+'-->'
 const start=`(async()=>{try{
if(typeof DecompressionStream==='undefined')throw Error('alt')
await lade(23,'Daten entpacken')
const flow=new DecompressionStream('gzip'),text=new Response(flow.readable).text(),writer=flow.writable.getWriter()
for(let i=0;i<teile.length;i++){const s=atob(teile[i]),b=new Uint8Array(s.length);for(let k=0;k<s.length;k++)b[k]=s.charCodeAt(k);teile[i]='';await writer.write(b);if(i%4===3)await lade(23+6*i/teile.length)}
await writer.close();teile=null
const run=new (Object.getPrototypeOf(async function(){}).constructor)(await text)
await lade(30,'Halle aufbauen');await run();await lade(100,'Bereit')
load.classList.add('gone')
}catch(e){ladefehler(e)}})()`
 const html=fs.readFileSync(path.join(__dirname,'shell.html'),'utf8').replace('<script>/*JS*/</script>',()=>payload+'\n<script>'+start+'</script>').replace('</html>',()=>credit+'</html>')
 const ids=Array.from({length:38},(_,i)=>'dest'+i).concat(['insight','figures','act','flight','cockpit','cockpitOpen','cockpitTiles','cockpitPlay','cockpitShift','cockpitTable','cockpitTime','cockpitFast','cockpitView','cockpitStaff','cockpitLoad','cockpitChance','cockpitFaults','cockpitLog','cockpitClose','journeyStart','parcelStart','cockpitStudy','photo','linkCopy','fairStart','language','welcomeLanguage','fairNote','journey','journeyDip','journeyNo','journeyTitle','journeyText','journeyFacts','journeyDots','journeyPace','journeyNext','journeyEnd','tour','tourDip','tourCard','tourBar','tourEnd','tourNo','tourTitle','tourText','welcomeFlight','welcomeJourney','welcomeShift','rma','apron','sound','wrap','shipping','load','loadBar','loadText','loadPercent','stick','pad','more','planButton','speed','hold'])
 const missing=ids.filter(id=>!html.includes('id="'+id+'"'))
 if(missing.length||!html.includes('teile.push('))throw Error('incomplete HTML '+missing)
 new (Object.getPrototypeOf(async function(){}).constructor)(code)
 fs.writeFileSync(path.join(__dirname,'index.html'),html)
 console.log('Bundle OK',(html.length/1e6).toFixed(1)+' MB')
})().catch(e=>{console.error(e);process.exitCode=1})
