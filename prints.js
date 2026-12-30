// All lettering of the site. Signs of about the same size are layers of one texture array and are
// drawn as instances, so hundreds of them cost a handful of draw calls. A layer has a fixed size:
// the picture is stretched to fill it and shrinks back on the sign. The colour of an instance
// carries the number of its layer.
// Kinds: 'paper' takes part in the lighting, 'screen' keeps its own brightness, 'clear' has no background.
// On a weak device a layer has three eighths of the size and two bytes per pixel instead of four.
import {weak} from './quality.js'
const chunk=128,piece=16
// A channel in 16 and in 32 steps.
const four=Uint8Array.from({length:256},(_,v)=>(v+8)/17),five=Uint8Array.from({length:256},(_,v)=>(v*31+127)/255)
export function createPrints({T,canvas,standard,plain}){
 let left=0,jobs
 const shelves=new Map(),known=new Map(),edit=(m,key)=>{
  const inner=m.onBeforeCompile
  m.onBeforeCompile=(s,...r)=>{
   s.uniforms.prints={value:m.prints}
   s.vertexShader='varying vec3 printUv;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nprintUv=vec3(uv.x,1.-uv.y,instanceColor.r);')
   s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray prints;varying vec3 printUv;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec4 ink=texture(prints,vec3(printUv.xy,floor(printUv.z+.5)),-.6);'+(weak()?'ink.rgb=pow(ink.rgb,vec3(2.2));':'')+'diffuseColor*=ink;}').replace('#include <color_fragment>','')
   inner?.call(m,s,...r)
  }
  m.customProgramCacheKey=()=>'prints';m.userData.print=true;return m
 }
 function shelf(kind,w,h){
  const key=kind+w+'x'+h;let s=shelves.get(key)?.at(-1)
  if(!s||s.list.length===chunk){
   const offset={polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2}
   s={w,h,list:[],mat:edit(kind==='paper'?standard(new T.MeshStandardMaterial({roughness:.42,...offset})):plain(new T.MeshBasicMaterial({...offset,transparent:kind==='clear',depthWrite:kind!=='clear'})),kind)}
   if(!shelves.has(key))shelves.set(key,[]);shelves.get(key).push(s)
  }
  return s
 }
 return {
  // draw(u,a,b) paints the sign on a canvas of a x b pixels. 'spots' is for the places where it hangs.
  place(kind,key,a,b,draw){
   const k=weak()?.375:1,h=Math.min(a,Math.max(32,2**Math.ceil(Math.log2(b*.8)))),id=kind+a+'x'+h+key;let q=known.get(id)
   if(!q){const s=shelf(kind,a*k,h*k);q={mat:s.mat,layer:new T.Color().setRGB(s.list.length,0,0),draw,a,b,spots:[]};s.list.push(q);known.set(id,q)}
   return q
  },
  // Paints everything asked for so far. With a card r only the shelves are set up: jobs() then paints
  // what is needed, a few signs at a time. No copy of a whole shelf in memory and no long standstill.
  finish(r){
   const low=weak(),strip=canvas(),all=[...shelves.values()].flat()
   for(const s of all){
    const {w,h,list,mat}=s,clear=mat.transparent,t=mat.prints=new T.DataArrayTexture(r?null:new (low?Uint16Array:Uint8Array)(w*h*list.length*(low?1:4)),w,h,list.length)
    Object.assign(t,{format:T.RGBAFormat,type:low?clear?T.UnsignedShort4444Type:T.UnsignedShort5551Type:T.UnsignedByteType,colorSpace:low?T.NoColorSpace:T.SRGBColorSpace,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:low?2:8,unpackAlignment:4,needsUpdate:true})
    if(r)t.source.dataReady=false
    // The graphics card has its own copy from now on.
    else t.onUpdate=()=>{t.image.data=null;t.onUpdate=null}
   }
   const open=(s,fn)=>{
    const gl=r.getContext(),at=gl.TEXTURE_2D_ARRAY;r.initTexture(s.mat.prints)
    r.state.bindTexture(at,r.properties.get(s.mat.prints).__webglTexture);fn(gl,at);r.state.unbindTexture()
   }
   // A strip with all layers of a shelf would be longer than the canvas of a phone may be, so one short strip goes round.
   const print=(s,part)=>{
    part=part.filter(q=>q.draw);if(!part.length)return
    const {w,h,mat}=s,size=w*h,clear=mat.transparent,n=part.length*size;strip.width=w;strip.height=h*part.length;const u=strip.getContext('2d',{willReadFrequently:true})
    part.forEach(({draw,a,b},i)=>{u.save();u.beginPath();u.rect(0,i*h,w,h);u.clip();u.translate(0,i*h);u.scale(w/a,h/b);draw(u,a,b);u.restore()})
    const q=u.getImageData(0,0,w,h*part.length).data;let some=q
    if(low){
     const all4=new Uint32Array(q.buffer);some=new Uint16Array(n)
     if(clear)for(let i=0;i<n;i++){const v=all4[i];some[i]=four[v&255]<<12|four[v>>8&255]<<8|four[v>>16&255]<<4|four[v>>>24]}
     else for(let i=0;i<n;i++){const v=all4[i];some[i]=five[v&255]<<11|five[v>>8&255]<<6|five[v>>16&255]<<1|1}
    }
    const one=size*(low?1:4),bits=low?some:new Uint8Array(q.buffer)
    if(r)open(s,(gl,at)=>{
     for(const [k,v] of [[gl.UNPACK_FLIP_Y_WEBGL,false],[gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false],[gl.UNPACK_ALIGNMENT,4]])r.state.pixelStorei(k,v)
     // Not by way of a buffer: that is faster, but Metal then lightens every colour in sRGB. Neighbours go up together.
     for(let i=0,k;i<part.length;i=k){
      for(k=i+1;k<part.length&&part[k].layer.r===part[k-1].layer.r+1;)k++
      gl.texSubImage3D(at,0,0,0,part[i].layer.r,w,h,k-i,gl.RGBA,low?clear?gl.UNSIGNED_SHORT_4_4_4_4:gl.UNSIGNED_SHORT_5_5_5_1:gl.UNSIGNED_BYTE,bits.subarray(i*one,k*one))
     }
    })
    else part.forEach((q,i)=>mat.prints.image.data.set(bits.subarray(i*one,(i+1)*one),q.layer.r*one))
    for(const q of part)q.draw=q.spots=null
    s.stale=!!r;left-=part.length;if(!left)strip.width=strip.height=0
   }
   left=all.reduce((n,s)=>n+s.list.length,0)
   jobs=(pick,most=piece)=>all.flatMap(s=>{
    const l=s.list.filter(q=>q.draw&&pick(q)),out=[];if(!l.length)return out
    for(let i=0;i<l.length;i+=most)out.push(()=>print(s,l.slice(i,i+most)))
    out.push(()=>{if(s.stale)open(s,(gl,at)=>gl.generateMipmap(at));s.stale=false});return out
   })
   if(!r)for(const job of jobs(()=>true))job()
   return all.length
  },
  // Paints blank signs in the order 'far' gives, a few of one shelf at a time, until 'most' milliseconds have passed.
  paint(far,most){
   const l=[];for(const s of shelves.values())for(const t of s)for(const q of t.list)if(q.draw){const d=far(q);if(d<Infinity)l.push({q,d,t})}
   l.sort((a,b)=>a.d-b.d)
   for(const from=performance.now();l.length;){
    const t=l[0].t,part=new Set(l.filter(o=>o.t===t).slice(0,most<Infinity?8:piece).map(o=>o.q));for(const job of jobs(q=>part.has(q)))job()
    if(performance.now()-from>most)return
    for(let i=l.length;i--;)if(part.has(l[i].q))l.splice(i,1)
   }
  },
  // The work for all signs still blank that 'pick' wants.
  jobs:(pick,most)=>left?jobs(pick,most):[],
  get left(){return left}
 }
}
