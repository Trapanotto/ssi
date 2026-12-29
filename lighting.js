// Image based lighting from the building itself, and one metric surface finish
// (normal, roughness, bevel, dust) shared by every lit material.
import * as T from 'three'
import {hall,fireWall} from './plan.js'

// Seen by all materials. The probes replace each other inside the shader, so a
// surface keeps the light of its own zone wherever the viewer stands.
export const probes={envYard:{value:null},envRoom:{value:null},probeGain:{value:new T.Vector3(1,1,1)},fineMap:{value:null},fineOn:{value:1}}

// Tileable detail: RG surface slope, B roughness deviation, A dust and stains.
export function detailTexture(size=512){
 let seed=9241
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 function octave(out,n,gain){
  const g=Float32Array.from({length:n*n},()=>rand()-.5),soft=a=>a*a*(3-2*a)
  for(let y=0;y<size;y++){
   const v=y*n/size,j=Math.floor(v),b=soft(v-j),r=(j%n)*n,q=((j+1)%n)*n
   for(let x=0;x<size;x++){
    const u=x*n/size,i=Math.floor(u),a=soft(u-i),c=i%n,d=(i+1)%n
    const top=g[c+r]+(g[d+r]-g[c+r])*a,low=g[c+q]+(g[d+q]-g[c+q])*a
    out[y*size+x]+=(top+(low-top)*b)*gain
   }
  }
 }
 const height=new Float32Array(size*size),rough=new Float32Array(size*size),dust=new Float32Array(size*size)
 // Orange peel of sprayed paint at 2 to 5 mm, with a little grain on top.
 octave(height,64,1);octave(height,128,.55);octave(height,256,.16)
 octave(rough,4,.7);octave(rough,9,.5);octave(rough,23,.32);octave(rough,128,.22)
 octave(dust,3,.8);octave(dust,8,.5);octave(dust,31,.3);octave(dust,170,.35)
 // Fine scratches in all directions.
 for(let k=0;k<230;k++){
  let x=rand()*size,y=rand()*size;const a=rand()*Math.PI*2,length=20+rand()*120,deep=.10+.35*rand()*rand()
  for(let i=0;i<length;i++){
   x+=Math.cos(a+.004*i);y+=Math.sin(a+.004*i)
   const at=((y|0)%size+size)%size*size+((x|0)%size+size)%size
   height[at]-=deep;rough[at]+=.35*deep
  }
 }
 const data=new Uint8Array(size*size*4),byte=v=>Math.max(0,Math.min(255,Math.round(127.5+127.5*v)))
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,l=y*size+(x+size-1)%size,r=y*size+(x+1)%size,d=(y+size-1)%size*size+x,u=(y+1)%size*size+x
  data[i*4]=byte((height[l]-height[r])*2.2);data[i*4+1]=byte((height[d]-height[u])*2.2)
  data[i*4+2]=byte(rough[i]*1.5);data[i*4+3]=byte(dust[i]*1.5)
 }
 const t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true
 return t
}

// finish = slope, roughness variation, tiles per metre, dust. 'brushed' stretches
// the pattern along the longest side of a profile, like drawn or rolled metal.
export const finishOf=new Map()
export function applyFinish(material,s){
 const f=finishOf.get(material)??{},plain=f===false
 Object.assign(s.uniforms,probes)
 s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',zones+T.ShaderChunk.envmap_physical_pars_fragment
   .replace('textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD )','zoneLight(worldNormal,worldNormal,ENVMAP_MAX_LOD)')
   .replace('textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )','zoneLight(reflectVec,parallax(reflectVec),roughnessToMip(roughness))'))
 // Leaves, mesh and ground carry their own detail.
 if(plain)return
 s.uniforms.surf={value:new T.Vector4(f.slope??.035,f.rough??.12,f.tiles??3.3,f.dust??.22)}
 s.uniforms.brushed={value:f.brushed??0};s.uniforms.coated={value:f.coated??0};s.uniforms.bevel={value:f.bevel??1}
 s.vertexShader='varying vec3 finePos,fineN,fineX,fineY;flat varying vec3 fineSize;\n'.replace('flat varying','flat out')+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
  mat4 fineM=modelMatrix;
  #ifdef USE_INSTANCING
   fineM=modelMatrix*instanceMatrix;
  #endif
  fineSize=max(vec3(length(fineM[0].xyz),length(fineM[1].xyz),length(fineM[2].xyz)),vec3(1e-5));
  finePos=position*fineSize;fineN=normal;
  fineX=mat3(viewMatrix)*fineM[0].xyz/fineSize.x;fineY=mat3(viewMatrix)*fineM[1].xyz/fineSize.y;`)
 s.fragmentShader='varying vec3 finePos,fineN,fineX,fineY;flat in vec3 fineSize;uniform vec4 surf;uniform float brushed,bevel,coated;uniform sampler2D fineMap;\n'+s.fragmentShader
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  if(fineOn>.5){
   vec3 an=abs(fineN),gx=dFdx(finePos),gy=dFdy(finePos),along=vec3(1.);
   // Brushing follows the longest edge.
   if(brushed>0.)along=mix(vec3(1.),fineSize.x>max(fineSize.y,fineSize.z)?vec3(.045,1.,1.):fineSize.y>fineSize.z?vec3(1.,.045,1.):vec3(1.,1.,.045),brushed);
   vec3 at=finePos*along+fract(fineSize*7.31);gx*=along;gy*=along;
   bool ax=an.x>an.y&&an.x>an.z,ay=!ax&&an.y>=an.z;
   vec2 q=ax?at.zy:ay?at.xz:at.xy,qx=ax?gx.zy:ay?gx.xz:gx.xy,qy=ax?gy.zy:ay?gy.xz:gy.xy;
   vec4 near=textureGrad(fineMap,q*surf.z,qx*surf.z,qy*surf.z);
   vec4 far=textureGrad(fineMap,q*surf.z*.137+.37,qx*surf.z*.137,qy*surf.z*.137);
   vec2 slope=((near.xy-.5)+.45*(far.xy-.5))*surf.x*2.;
   mat3 toView=mat3(fineX,fineY,cross(fineX,fineY));
   vec3 push=ax?vec3(0.,slope.y,slope.x):ay?vec3(slope.x,0.,slope.y):vec3(slope,0.);
   float worn=0.;
   #ifdef USE_INSTANCING
    // Folded sheet and profiles have rounded edges that catch the light.
    float smallest=min(fineSize.x,min(fineSize.y,fineSize.z)),radius=min(.0055,.24*smallest);
    vec3 edge=clamp(1.-(fineSize*.5-abs(finePos))/radius,0.,1.)*(1.-step(.5,an));
    float seen=bevel*step(.999,max(an.x,max(an.y,an.z)))*(1.-smoothstep(.35,1.1,max(length(dFdx(finePos)),length(dFdy(finePos)))/radius));
    push+=sign(finePos)*edge*edge*.95*seen;
    worn=seen*max(edge.x,max(edge.y,edge.z));
   #endif
   // Tall posts are powder coated. Slender ones are rack uprights: rows of
   // hanging slots every 50 mm, faded out before they become smaller than a pixel.
   float hole=0.;
   if(coated>0.&&fineSize.y>1.9&&fineSize.y>5.*max(fineSize.x,fineSize.z)){
    push*=.35;roughnessFactor=max(roughnessFactor,.46);metalnessFactor*=.3;
    if(!ay&&abs(hallPos.x)<79.&&(hallPos.z<-60.||(hallPos.z<0.&&hallPos.x>-58.))&&fineSize.y>5.&&max(fineSize.x,fineSize.z)<.16&&min(fineSize.x,fineSize.z)>.04){
     vec2 u=vec2(abs(ax?finePos.z:finePos.x)-.2*(ax?fineSize.z:fineSize.x),mod(finePos.y,.05)-.025);
     float px=length(vec2(length(dFdx(finePos)),length(dFdy(finePos))));
     float d=length(vec2(u.x,max(abs(u.y)-.0075,0.)))-mix(.0065,.0045,smoothstep(.004,-.012,u.y));
     hole=(1.-smoothstep(-.5*px,.5*px+.0004,d))*(1.-smoothstep(.008,.022,px));
    }
   }
   push=toView*push;
   normal=normalize(normal+push-normal*dot(push,normal));
   #ifdef USE_ROUGHNESSMAP
    float vary=.4*surf.y;
   #else
    float vary=surf.y;
   #endif
   roughnessFactor=clamp(roughnessFactor+(near.b-.5)*vary+(far.b-.5)*vary*1.2*(1.-.7*brushed)+.05*worn,.05,1.);
   diffuseColor.rgb*=1.-.86*hole;roughnessFactor=mix(roughnessFactor,.95,hole);metalnessFactor*=1.-hole;
   // Dust settles on everything that faces up.
   float up=smoothstep(.72,.98,dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)));
   float dust=up*surf.w*clamp(.45+1.3*(far.a-.4)+.5*(near.a-.5),0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.325,.30)*(.6+.4*dot(diffuseColor.rgb,vec3(.33))),dust*.55);
   roughnessFactor=mix(roughnessFactor,.88,dust);metalnessFactor*=1.-.7*dust;
   // Paint near the floor carries rubber marks and scrapes from years of traffic.
   float scuff=coated*(1.-up)*(1.-smoothstep(.10,.85,hallPos.y))*step(abs(hallPos.x),79.9)*smoothstep(.42,.80,.4*far.a+.6*near.a)*smoothstep(-.25,.95,sin(hallPos.z*.37+hallPos.x*.29)+sin(hallPos.z*.113-hallPos.x*.171+1.7)*.8+sin(hallPos.z*1.31+hallPos.x*.97)*.35);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.08,.075),.42*scuff);roughnessFactor=mix(roughnessFactor,.8,scuff);
   diffuseColor.rgb*=1.+.07*(far.a-.5)*step(.001,surf.y)*(1.-brushed);
  }`)

}
// Three measured probes. Reflections are corrected for the box shape of the rooms.
const zones=`
#ifdef ENVMAP_TYPE_PMREM
uniform samplerCube envYard,envRoom;uniform vec3 probeGain;
uniform float fineOn;
float inYard(){return 1.-step(abs(hallPos.x),79.95)*step(${(hall.from+.05).toFixed(2)},hallPos.z)*step(hallPos.z,${(hall.to-.05).toFixed(2)});}
float inRoom(){return step(abs(hallPos.x),20.95)*step(11.04,hallPos.z)*step(hallPos.z,22.9)*step(5.59,hallPos.y)*step(hallPos.y,9.96);}
vec3 boxed(vec3 d,vec3 lo,vec3 hi,vec3 centre){
 vec3 far=max((hi-hallPos)/d,(lo-hallPos)/d);
 return hallPos+d*min(far.x,min(far.y,far.z))-centre;
}
vec3 parallax(vec3 d){
 d+=vec3(equal(d,vec3(0.)))*1e-4;
 vec3 o=d;
 if(fineOn>.5&&inYard()<.5)o=inRoom()>.5?boxed(d,vec3(-21.,5.6,11.),vec3(21.,10.,23.),PROBE_ROOM):hallPos.z<${fireWall.z.toFixed(1)}?boxed(d,vec3(-80.,0.,${hall.from.toFixed(1)}),vec3(80.,19.9,${fireWall.z.toFixed(1)}),PROBE_HALL):boxed(d,vec3(-80.,0.,${fireWall.z.toFixed(1)}),vec3(80.,19.9,${hall.to.toFixed(1)}),vec3(-4.,5.2,84.));
 return o;
}
vec4 zoneLight(vec3 d,vec3 aim,float lod){
 vec4 c;
 if(inYard()>.5)c=textureLod(envYard,aim,lod)*probeGain.z;
 else if(inRoom()>.5)c=textureLod(envRoom,aim,lod)*probeGain.y;
 else c=textureLod(envMap,aim,lod)*probeGain.x;
 return c;
}
#endif
`.replace('PROBE_ROOM','vec3(0.,7.5,16.6)').replace('PROBE_HALL','vec3(-4.,5.2,27.)')
export const stations={hall:[-4,5.2,27],room:[0,7.5,16.6],yard:[-104,3.2,-164]}

// Renders the finished scene in high dynamic range from one point, undoes the
// range compression and filters the result for every roughness.
export function photograph(r,scene,at,size=256){
 const type=T.HalfFloatType,first=new T.WebGLCubeRenderTarget(size*2,{type,generateMipmaps:false})
 const eye=new T.CubeCamera(.2,280,first);eye.position.set(...at);eye.updateMatrixWorld(true)
 eye.update(r,scene)
 const second=new T.WebGLCubeRenderTarget(size,{type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const box=new T.Scene(),shell=new T.Mesh(new T.BoxGeometry(5,5,5),new T.ShaderMaterial({side:T.BackSide,depthTest:false,
  uniforms:{raw:{value:first.texture}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // The sun itself is an analytic light and must not appear twice.
  fragmentShader:'varying vec3 d;uniform samplerCube raw;void main(){vec3 c=textureCube(raw,d).rgb;float m=min(3.7,max(c.r,max(c.g,c.b)));c/=1.-.25*m;gl_FragColor=vec4(min(c,vec3(9.)),1.);}'}))
 box.add(shell)
 const inner=new T.CubeCamera(.1,10,second);inner.update(r,box)
 const maker=new T.PMREMGenerator(r),out=maker.fromCubemap(second.texture).texture
 maker.dispose();first.dispose();second.dispose();shell.geometry.dispose();shell.material.dispose()
 return out
}

// First light from the painted sky, in the size of the later probes. Another
// size would make the library compile every material a second time.
export function skyLight(r,sky,size=256){
 const cube=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType}).fromEquirectangularTexture(r,sky)
 const maker=new T.PMREMGenerator(r),out=maker.fromCubemap(cube.texture).texture
 maker.dispose();cube.dispose()
 return out
}
