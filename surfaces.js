import * as T from 'three'
import photos from './studio/pbr.json'
const cache=new Map()
export function surface(id,u=1,v=1,srgb=false){
 const key=[id,u,v,srgb].join('/')
 if(cache.has(key))return cache.get(key)
 const texture=new T.Texture()
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.repeat.set(u,v)
 texture.anisotropy=4
 if(srgb)texture.colorSpace=T.SRGBColorSpace
 if(globalThis.studioImage){
   texture.image=globalThis.studioImage(photos[id]);texture.needsUpdate=true
 }else if(typeof Image!=='undefined'){
   const img=new Image()
   img.onload=()=>{texture.image=img;texture.needsUpdate=true}
   img.src='data:image/jpeg;base64,'+photos[id]
 }
 cache.set(key,texture)
 return texture
}
// Each sample is in local coordinates so the brushed finish travels with the roller.
export function finishes({slab,steel,paperMat,timber,palletWood,casing,binMat,paint,tyre}){
 function relief(m,id,amplitude,x=1,y=1){
   m.normalMap=surface(id,x,y)
   m.normalScale.setScalar(amplitude)
 }
 relief(slab,'bump',.258,26,37)
 relief(steel,'metal',.38,1,1)
 relief(paperMat,'board',.62)
 relief(palletWood,'wood',.54,.96,.24)
 relief(timber,'wood',.27,2,.5)
 relief(casing,'brushed',.17)
 relief(binMat,'brushed',.081)
 relief(tyre,'metal',.376)
 steel.metalness=.72
 steel.roughness=.28
 function micro(m,id,code){
   const first=m.onBeforeCompile
   m.onBeforeCompile=s=>{
     first(s)
     s.uniforms.detailMap={value:surface(id)}
     s.vertexShader='varying vec2 fineUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfineUv=uv;')
     s.fragmentShader='uniform sampler2D detailMap; varying vec2 fineUv;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+code)
   }
 }
 micro(paperMat,'fibre',`
  float kraft=texture2D(detailMap,fineUv).g;
  float edge=max(abs(fineUv.x-.5),abs(fineUv.y-.5));
  float folded=smoothstep(.478,.5,edge);
  diffuseColor.rgb*=clamp(.28+kraft*1.29,.64,1.4)*(1.-.22*folded);
  diffuseColor.rgb+=.038*smoothstep(.497,.5,edge);
  roughnessFactor=clamp(.51+.64*kraft,.48,.97);`)
 micro(palletWood,'timber',`
  float fibre=texture2D(detailMap,fineUv*vec2(.86,.276)).r;
  diffuseColor.rgb*=clamp(.21+fibre*1.58,.48,1.34);
  roughnessFactor=.56+.32*fibre;`)
 micro(steel,'grain',`
  float polish=texture2D(detailMap,fineUv).g;
  roughnessFactor=.177+.72*min(.68,polish);
  diffuseColor.rgb*=.944+.13*polish;`)
 micro(casing,'grain',`
  float smudge=texture2D(detailMap,fineUv).r;
  roughnessFactor=clamp(.232+smudge*.78,.13,.57);`)
 micro(slab,'floor',`
   vec3 mottling=texture2D(detailMap,fineUv*vec2(14.43,20.13)).rgb;
   float scuff=texture2D(detailMap,fineUv*vec2(4.72,6.11)+.732).g;
   float seams=max(abs(fract(fineUv.x*27.)-.5),abs(fract(fineUv.y*37.)-.5));
   float joint=smoothstep(.498-fwidth(seams)*.35,.4995,seams)*(1.-smoothstep(.001,.009,fwidth(seams)));
   diffuseColor.rgb*=clamp(.655+1.35*mottling+.35*scuff,.61,1.32)*(1.-.55*joint);
   roughnessFactor=clamp(roughnessFactor*.79+.35*scuff+.26*joint,.205,.88);`)
 micro(paint,'grain',`
  float rub=texture2D(detailMap,fineUv).g;
  roughnessFactor=clamp(.34+rub*.67,.236,.718);
  diffuseColor.rgb*=.961+.186*rub;`)
}
