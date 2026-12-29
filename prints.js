// All lettering of the site. Signs of about the same size are layers of one texture array and are
// drawn as instances, so hundreds of them cost a handful of draw calls. A layer has a fixed size:
// the picture is stretched to fill it and shrinks back on the sign. The colour of an instance
// carries the number of its layer.
// Kinds: 'paper' takes part in the lighting, 'screen' keeps its own brightness, 'clear' has no background.
const chunk=128
export function createPrints({T,canvas,standard,plain}){
 const shelves=new Map(),known=new Map(),edit=(m,key)=>{
  const inner=m.onBeforeCompile
  m.onBeforeCompile=(s,...r)=>{
   s.uniforms.prints={value:m.prints}
   s.vertexShader='varying vec3 printUv;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nprintUv=vec3(uv.x,1.-uv.y,instanceColor.r);')
   s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray prints;varying vec3 printUv;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec4 ink=texture(prints,vec3(printUv.xy,floor(printUv.z+.5)),-.6);diffuseColor*=ink;}').replace('#include <color_fragment>','')
   inner?.call(m,s,...r)
  }
  m.customProgramCacheKey=()=>'prints '+key;m.userData.print=true;return m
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
  // draw(u,a,b) paints the sign on a canvas of a x b pixels.
  place(kind,key,a,b,draw){
   const h=Math.min(a,Math.max(32,2**Math.ceil(Math.log2(b*.8)))),id=kind+a+'x'+h+key;let q=known.get(id)
   if(!q){const s=shelf(kind,a,h);q={mat:s.mat,layer:new T.Color().setRGB(s.list.length,0,0)};s.list.push([draw,a,b]);known.set(id,q)}
   return q
  },
  // Paints everything asked for so far, one strip of layers per shelf.
  finish(){
   for(const {w,h,list,mat} of [...shelves.values()].flat()){
    const strip=canvas();strip.width=w;strip.height=h*list.length;const u=strip.getContext('2d',{willReadFrequently:true})
    list.forEach(([draw,a,b],i)=>{u.save();u.beginPath();u.rect(0,i*h,w,h);u.clip();u.translate(0,i*h);u.scale(w/a,h/b);draw(u,a,b);u.restore()})
    const t=new T.DataArrayTexture(new Uint8Array(u.getImageData(0,0,w,h*list.length).data.buffer),w,h,list.length)
    Object.assign(t,{format:T.RGBAFormat,colorSpace:T.SRGBColorSpace,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:8,unpackAlignment:4,needsUpdate:true})
    // The graphics card has its own copy from now on.
    t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};mat.prints=t
   }
   return [...shelves.values()].flat().length
  }
 }
}
