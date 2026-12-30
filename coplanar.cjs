const globals=(function(){const fs=require("fs");let src=fs.readFileSync("test.cjs","utf8");return eval(src.slice(0,src.indexOf('const test='))+"\n;({source,setup})")})()
function inspect(batches,cube,scene){
 let groups={}
 for(let {mobile,geo,m,at,color} of batches.values()){
  if(mobile||geo!==cube)continue
  for(const [n,c] of color.entries()){
   const e=at.subarray(16*n,16*n+16)
   if(e[1]||e[2]||e[4]||e[6]||e[8]||e[9])continue
   for(let k=0;k<3;k++)for(let sign of [-1,1]){
    const i=(k+1)%3,j=(k+2)%3,w=e[i*5],h=e[j*5],x=e[12+i],y=e[12+j]
    const a=(e[12+k]+e[k*5]*sign/2).toFixed(4)
    if(k===1&&a==0||sign<0&&k===1&&a<.2)continue
    const key=k+' '+sign+' '+a
    ;(groups[key]??=[]).push([x-w/2,x+w/2,y-h/2,y+h/2,c,w,h,e[12],e[13],e[14],m.id])
   }
  }
 }
 let found={}
 for(let key in groups){
   let g=groups[key].sort((a,b)=>a[0]-b[0])
   for(let i=0;i<g.length;i++){
     let a=g[i]
     for(let n=i+1;n<g.length&&g[n][0]<a[1]-.0001;n++){
       let b=g[n]
       if(a[4]===b[4]&&a[10]===b[10])continue
       let area=(Math.min(b[1],a[1])-b[0])*(Math.min(b[3],a[3])-Math.max(b[2],a[2]))
       if(area<.00001)continue
       let id=key[0]+'  '+a[4].toString(16)+' '+b[4].toString(16)+' '+a.slice(5,7)+' '+b.slice(5,7)
       let match=found[id]??={n:0,v:0,pos:a.slice(7,10)+' '+b.slice(7,10)}
       match.n++;match.v+=area
     }
   }
 }
 for(let [id,v] of Object.entries(found).sort((a,b)=>b[1].v-a[1].v).slice(0,23))console.log(v.v.toFixed(2),v.n,id,v.pos)
}
eval(require('esbuild').buildSync({stdin:{contents:globals.setup+globals.source.replace('\nassemble()','\n('+inspect.toString()+')(batches,cube,scene)\nassemble()').replace('\n(function inspect','\n;(function inspect'),resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)
