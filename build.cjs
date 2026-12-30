// Packs scene, data and pictures into one offline HTML file. The code comes first and starts at
// once, then the geometry, then the pictures: the hall is built while they are still arriving.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),esbuild=require('esbuild')
const {Image,createCanvas}=require('@napi-rs/canvas')
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))
const gzip=b=>zlib.gzipSync(b,{level:9})
// Quality per picture. Reliefs with a strong effect stay close to the source; of the suit and
// several others only the brightness is used, that tolerates more.
const quality={metal:94,grain:94,brushed:94,board:94,fibre:90,timber:86,wood:92,yard:85,track:88,floor:88,bump:90,male_worksuit01:82,shoes03:84}
const pictures=new Map()
// Files a picture and returns its short name with the mean colour and the width, see parcel.js.
async function file(name,image,q=86,original){
 const canvas=createCanvas(image.width,image.height);canvas.getContext('2d').drawImage(image,0,0)
 const one=createCanvas(1,1),u=one.getContext('2d');u.imageSmoothingQuality='high';u.drawImage(image,0,0,1,1)
 const small=await canvas.encode('webp',q),mean=u.getImageData(0,0,1,1).data
 pictures.set(name,(original&&original.length<small.length?original:small).toString('base64'))
 return '@'+name+'#'+Buffer.from(mean[3]>250?mean.slice(0,3):mean).toString('hex')+'#'+image.width
}
async function shrink(name,code){const image=new Image(),original=Buffer.from(code,'base64');image.src=original;return file(name,image,quality[name.split('.')[0]],original)}
const grey=(side,at)=>{
 const c=createCanvas(side,side),u=c.getContext('2d'),d=u.createImageData(side,side)
 for(let i=0;i<side*side;i++){d.data.fill(at(i%side,Math.floor(i/side)),i*4,i*4+3);d.data[i*4+3]=255}
 u.putImageData(d,0,0);return c
}
// Geometry: every array once, as differences and split into low and high bytes, which packs to half.
const shapes=[],known=new Map();let used=0
function shape(code,width,stride,index){
 const key=[code,width,stride].join();if(known.has(key))return known.get(key)
 const bytes=Buffer.from(code,'base64'),n=bytes.length/width,v=i=>width===2?bytes.readUInt16LE(i*2):bytes[i],mask=width===2?65535:255
 const planes=list=>Buffer.from(width===2?[...list.map(d=>d&255),...list.map(d=>d>>8)]:list)
 const delta=[];for(let c=0;c<stride;c++)for(let i=c,last=0;i<n;i+=stride){let d=v(i)-last&mask;last=v(i);if(width===2)d=(d<<1^d<<16>>31)&mask;delta.push(d)}
 const ways=[[0,bytes],[1,planes(delta)]]
 if(index){let top=0,ok=true;const below=[];for(let i=0;i<n;i++){const d=top-v(i);if(d<0)ok=false;below.push(d&mask);if(!d)top++}if(ok)ways.push([2,planes(below)])}
 const [mode,best]=ways.map(w=>[...w,gzip(w[1]).length]).sort((a,b)=>a[2]-b[2])[0]
 const name='&'+[mode,used,n,width,stride];shapes.push(best);used+=best.length;known.set(key,name);return name
}
const columns={p:[2,3],n:[1,3],uv:[2,2],j:[1,4],w:[1,4],c:[1,1],i:[2,1,true]}
const pack=part=>{for(const k in columns)if(typeof part[k]==='string')part[k]=shape(part[k],...columns[k])}
const data={
 async 'pbr.json'(){const p=read('studio/pbr.json');for(const k in p)p[k]=await shrink(k,p[k]);return p},
 async 'crew.json'(){
  const c=read('studio/crew.json')
  // Beards are shaded into the skin: only the places of the hairs are needed.
  for(const v of c.variants)v.meshes=v.meshes.map(m=>m.name.startsWith('beard')?{name:m.name,p:m.p}:m)
  const worn=new Set(c.variants.flatMap(v=>v.meshes.map(m=>m.tex)))
  for(const k in c.images)if(worn.has(k))c.images[k]=await shrink(k,c.images[k]);else delete c.images[k]
  c.variants.forEach(v=>v.meshes.forEach(pack));return c
 },
 async 'machines.json'(){const m=read('studio/machines.json');Object.values(m.parts).forEach(pack);return m},
 // The slab is read at every 1.5th value only, the roughness is stored as the shader wants it.
 async 'concrete.json'(){
  const [a,b]=read('concrete.json').map(x=>Buffer.from(x,'base64'))
  return [await file('slab',grey(1024,(x,y)=>a[Math.floor(x*1.5)+1536*Math.floor(y*1.5)]),88),await file('rough',grey(1024,(x,y)=>Math.max(0,Math.min(255,128+(b[y*1024+x]-173)*1.94))),88)]
 }
}
// The library makes a program of its own for opaque, one-sided, two-sided and reversed parts. The results are
// the same: without blending nobody reads alpha, and a side that is culled never gets shaded. Shadows need a picture only for its holes.
const alike=[['result.map = material.map;','result.map = result.alphaTest > 0 ? material.map : null;'],['opaque: material.transparent === false && material.blending === NormalBlending && material.alphaToCoverage === false,','opaque: false,'],['doubleSided: material.side === DoubleSide,','doubleSided: true,'],['flipSided: material.side === BackSide,','flipSided: false,']]
// The head start of a station takes a phone half a second. Its end is worked out here, see start.js.
async function starts(){
 const m={exports:{}};new Function('module','exports',(await esbuild.build({stdin:{contents:"export {ready} from './totes.js';export {freeze} from './start.js'",resolveDir:__dirname},bundle:true,format:'cjs',write:false})).outputFiles[0].text)(m,m.exports)
 return {totes:m.exports.freeze(m.exports.ready())}
}
const plugin={name:'ssi',setup(b){
 b.onLoad({filter:/(^|[\\/])start\.js$/},async a=>{
  const text=fs.readFileSync(a.path,'utf8'),empty='export const states={}';if(!text.includes(empty))throw Error('no place for the states')
  const kept=JSON.stringify(await starts());return {contents:text.replace(empty,()=>'export const states='+kept),loader:'js'}
 })
 b.onLoad({filter:/three\.module\.js$/},a=>{
  let contents=fs.readFileSync(a.path,'utf8')
  for(const [from,to] of alike){if(contents.split(from).length!==2)throw Error('three has changed: '+from);contents=contents.replace(from,to)}
  return {contents,loader:'js'}
 })
 b.onLoad({filter:/(pbr|crew|concrete|machines)\.json$/},async a=>({loader:'json',contents:JSON.stringify(await data[path.basename(a.path)]())}))
 b.onLoad({filter:/(^|[\\/])warehouse\.js$/},a=>{
  // MESS=1 keeps the names and hands the scene to the measuring scripts, OUT names another file.
  let steps=0
  const contents=fs.readFileSync(a.path,'utf8')
   .replace(/^\/\/@step ([\d.]+) (.*)$/gm,(_,n,text)=>{steps++;return `await lade(${(4+n*.56).toFixed(1)},'${text.trim()}')`})
   // From here on the scene reads the packed geometry, which arrives after the code.
   .replace(/^\/\/@geometry$/m,()=>{steps++;return 'await paket.da'})
   .replace(/^\/\/@warm$/m,()=>{steps++;return `${process.env.MESS?'globalThis.__s={T,r,scene,cam,post3d,governor,applyQuality,advanceFleet,animate,visit,levels,sun,dynamic,prints,look,legible,loose,refreshLoose,flat:roll,gather,workforce,setTime,get time(){return fleetTime},get yaw(){return yaw},set yaw(v){yaw=v},get pitch(){return pitch},set pitch(v){pitch=v},get deck(){return deck},set deck(v){deck=v},get bridge(){return bridge},set bridge(v){bridge=v},get paused(){return paused},set paused(v){paused=v}}\n':''}await lade(60,'Grafik vorbereiten');await letIn(p=>lade(60+39*p))`})
  if(steps<9||!contents.includes('\nawait paket.da\n'))throw Error('loading steps missing')
  return {contents,loader:'js'}
 })
}}
;(async()=>{
 const code=(await esbuild.build({entryPoints:[path.join(__dirname,'warehouse.js')],bundle:true,minify:!process.env.MESS,format:'esm',target:'es2022',write:false,plugins:[plugin]})).outputFiles[0].text
 if(!code.includes('await lade('))throw Error('no loading steps in bundle')
 // The floor is the largest surface in view, the people come last.
 const first=['slab','rough','floor','bump','fibre','board','metal','grain','brushed'],late=[...pictures.keys()].filter(k=>!first.includes(k))
 const pieces=[],add=(name,b)=>{const t=b.toString('base64'),size=1<<18;for(let i=0;i<t.length;i+=size)pieces.push([name,t.slice(i,i+size),i+size>=t.length])}
 add('code',gzip(code));add('geo',gzip(Buffer.concat(shapes)))
 const cut=pieces.findIndex(p=>p[0]==='geo')
 for(const k of [...first,...late])pieces.push([k,pictures.get(k),true])
 const total=pieces.reduce((a,p)=>a+p[1].length,0),script=([n,t,end])=>`<script>teil("${n}","${t}",${+end})</script>`
 const credit='<!-- Character data: MakeHuman / MPFB, CC0 assets distributed by VRM Avatar Maker\nhttps://github.com/ffunch/vrm-avatar-maker/tree/1435345c66da752e0e7a3b6cbae2c09bb1766c98\nTextures: ambientCG (CC0) Cardboard004 / Metal009 / Metal049B\nPoly Haven (CC0): Plywood by Rob Tuytel, Hangar Concrete Floor, Clean Asphalt and Smooth Concrete Floor by Dimitrios Savva\n'+fs.readFileSync(path.join(__dirname,'node_modules/three/LICENSE'),'utf8')+'-->'
 const intro=`<script>gesamt=${total}</script>`
 const start=`(async()=>{try{
if(typeof DecompressionStream==='undefined')throw Error('alt')
async function auspacken(name){
 const flow=new Blob(await paket.bild(name)).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(flow)
}
paket.da=auspacken('geo').then(a=>a.arrayBuffer()).then(b=>{paket.geo=new Uint8Array(b)})
paket.da.catch(()=>{})
await lade(1,'Daten entpacken')
const run=new (Object.getPrototypeOf(async function(){}).constructor)(await (await auspacken('code')).text())
await lade(4,'Halle aufbauen');await run();await lade(100,'Bereit')
load.classList.add('gone')
}catch(e){ladefehler(e)}})()`
 const payload=[intro,...pieces.slice(0,cut).map(script),'<script>'+start+'</script>',...pieces.slice(cut).map(script)].join('\n')
 const html=fs.readFileSync(path.join(__dirname,'shell.html'),'utf8').replace('<script>/*JS*/</script>',()=>payload).replace('</html>',()=>credit+'</html>')
 const ids=Array.from({length:39},(_,i)=>'dest'+i).concat(['insight','figures','act','flight','cockpit','cockpitOpen','cockpitTiles','cockpitPlay','cockpitShift','cockpitTable','cockpitTime','cockpitFast','cockpitView','cockpitStaff','cockpitLoad','cockpitChance','cockpitFaults','cockpitLog','cockpitClose','journeyStart','parcelStart','cockpitStudy','photo','linkCopy','fairStart','language','welcomeLanguage','fairNote','journey','journeyDip','journeyNo','journeyTitle','journeyText','journeyFacts','journeyDots','journeyPace','journeyNext','journeyEnd','tour','tourDip','tourCard','tourBar','tourEnd','tourNo','tourTitle','tourText','welcomeFlight','welcomeJourney','welcomeShift','rma','apron','sound','wrap','shipping','load','loadBar','loadText','loadPercent','stick','pad','more','planButton','speed','hold'])
 const missing=ids.filter(id=>!html.includes('id="'+id+'"'))
 if(missing.length||!html.includes('teil("code"'))throw Error('incomplete HTML '+missing)
 new (Object.getPrototypeOf(async function(){}).constructor)(code)
 fs.writeFileSync(process.env.OUT||path.join(__dirname,'index.html'),html)
 const mb=n=>(n/1e6).toFixed(2)+' MB'
 console.log('Bundle OK',mb(html.length)+', transferred',mb(gzip(html).length)+': code',mb(gzip(code).length)+', geometry',mb(gzip(Buffer.concat(shapes)).length)+', pictures',mb([...pictures.values()].reduce((a,p)=>a+p.length*.75,0)))
})().catch(e=>{console.error(e);process.exitCode=1})
