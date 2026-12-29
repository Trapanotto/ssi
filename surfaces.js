import * as T from 'three'
import photos from './studio/pbr.json'
import {hall} from './plan.js'
const cache=new Map()
let loading=0
export const texturesReady=()=>loading===0
export function picture(code,done){
 const img=new Image()
 loading++
 img.onload=()=>{done(img);loading--}
 img.onerror=()=>loading--
 img.src='data:image/'+(code.startsWith('UklG')?'webp':'jpeg')+';base64,'+code
}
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
   picture(photos[id],img=>{texture.image=img;texture.needsUpdate=true})
 }
 cache.set(key,texture)
 return texture
}
// Each sample is in local coordinates so the brushed finish travels with the roller.
export function finishes({traffic,noise,slab,steel,paperMat,timber,palletWood,casing,binMat,paint,tyre}){
 function relief(m,id,amplitude,x=1,y=1){
   m.normalMap=surface(id,x,y)
   m.normalScale.setScalar(amplitude)
 }
 relief(slab,'bump',.258,26,37)
 relief(steel,'metal',.09,1,1)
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
  roughnessFactor=.30+.22*min(.68,polish);
  diffuseColor.rgb*=.985+.03*polish;`)
 micro(casing,'grain',`
  float smudge=texture2D(detailMap,fineUv).r;
  roughnessFactor=clamp(.232+smudge*.78,.13,.57);`)
 const plainSlab=slab.onBeforeCompile
 slab.onBeforeCompile=s=>{plainSlab(s);s.uniforms.traffic={value:traffic};s.fragmentShader='uniform sampler2D traffic;\n'+noise+s.fragmentShader}
 micro(slab,'floor',`
   vec3 mottling=texture2D(detailMap,fineUv*vec2(14.43,20.13)).rgb;
   float scuff=texture2D(detailMap,fineUv*vec2(4.72,6.11)+.732).g;
   float seams=max(abs(fract(fineUv.x*27.)-.5),abs(fract(fineUv.y*37.)-.5));
   float joint=smoothstep(.498-fwidth(seams)*.35,.4995,seams)*(1.-smoothstep(.001,.009,fwidth(seams)));
   diffuseColor.rgb*=clamp(.655+1.35*mottling+.35*scuff,.61,1.32)*(1.-.55*joint);
   roughnessFactor=clamp(roughnessFactor*.79+.35*scuff+.26*joint,.205,.88);
   // Traffic wear in hall coordinates: tyre polish, scuffs, drips and dust.
   vec2 f=hallPos.xz;float close=1.-smoothstep(.01,.07,max(fwidth(f.x),fwidth(f.y)));
   float broad=fbm(f*.11),grime=fbm(f*.63+11.);
   diffuseColor.rgb*=.86+.30*broad;
   diffuseColor.rgb*=1.-.16*smoothstep(.52,.74,grime);
   vec3 used=texture2D(traffic,vec2((f.x+80.)/160.,(f.y-(${hall.from.toFixed(1)}))/${hall.length.toFixed(1)})).rgb;
   float patchy=.45+.95*fbm(f*vec2(.71,.83)+5.);
   float lane=clamp(used.r*patchy,0.,1.),track=used.b*(.35+.9*fbm(f*vec2(3.1,2.7)));
   diffuseColor.rgb*=1.-.19*lane;roughnessFactor=mix(roughnessFactor,.27,.55*lane);
   diffuseColor.rgb*=1.-.42*clamp(track,0.,1.);roughnessFactor=mix(roughnessFactor,.42,.4*clamp(track,0.,1.));
   float dusty=clamp(used.g*(.35+1.2*vnoise(f*2.3)),0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.345,.315),.38*dusty);roughnessFactor=mix(roughnessFactor,.9,.7*dusty);
   // Drips, each at most four centimetres wide.
   vec2 drop=floor(f*1.9),o=fract(f*1.9)-.5-(vec2(hash(drop+1.),hash(drop+2.))-.5)*.7;
   float spot=(1.-smoothstep(.6,1.,length(o)/(.012+.062*pow(hash(drop+5.),3.))))*step(.80,hash(drop+9.));
   diffuseColor.rgb*=1.-.42*spot*close;roughnessFactor=mix(roughnessFactor,.22,.6*spot*close);
   // Hairline shrinkage cracks: open, slightly jagged lines. The even slope outweighs
   // the noise, so a line can never close into a ring.
   float run=dot(f,vec2(.083,.031))+.075*vnoise(f*.42+40.)+.004*vnoise(f*3.1)+.0012*vnoise(f*11.),line=fract(run),width=.0002+fwidth(run);
   float crack=(1.-smoothstep(.0,width,abs(line-.5)))*smoothstep(.62,.70,vnoise(f*.12+21.))*min(1.,.0006/width);
   diffuseColor.rgb*=1.-.45*crack;
   float graze=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),3.);diffuseColor.a=mix(.965,.80,graze);`)
 micro(paint,'grain',`
  float rub=texture2D(detailMap,fineUv).g;
  roughnessFactor=clamp(.34+rub*.67,.236,.718);
  diffuseColor.rgb*=.961+.186*rub;`)
}

// Drawing surface for generated maps. Headless tests run without a document.
const silent=new Proxy(function(){},{get:(_,k)=>k==='length'?0:silent,apply:()=>silent,set:()=>true})
export function blank(w,h){
 if(typeof document==='undefined')return {width:w,height:h,getContext:()=>silent}
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c
}
