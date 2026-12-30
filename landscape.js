// Sky, vegetation and the neighbourhood beyond the site fence. Everything is
// generated at start-up, so the single HTML file carries no panorama photo.
import * as T from 'three'
import {blank} from './surfaces.js'
import {weak} from './quality.js'
import {later,hollow} from './parcel.js'
import {finishOf} from './lighting.js'
import {apple} from './links.js'
import {times} from './daytime.js'

// The painted horizon has to dissolve into the same colour as the scene fog.
export const haze=new T.Color(0xa9b7c9)
const noise=`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
`
export {noise as noiseGLSL}
// later: only hands the program to the driver. The picture stays empty until 'paint' is called.
let painter
export function paintSky(renderer,s=times[0].sky,later){
 const wide=weak()?2048:4096,target=new T.WebGLRenderTarget(wide,wide/2,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping})
 target.texture.mapping=T.EquirectangularReflectionMapping
 const mesh=painter??=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{haze:{value:haze},sunDir:{value:s.sun},low:{value:s.low},high:{value:s.high},glow:{value:s.glow},disc:{value:s.disc},bright:{value:s.bright},dark:{value:s.dark},veilCol:{value:s.veil},landDim:{value:s.land},stars:{value:s.stars},over:{value:s.over??0}},
  vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 q;uniform vec3 haze,sunDir,low,high,glow,bright,dark,veilCol;uniform float disc,landDim,stars,over;${noise}
  // Periodic noise around the full circle, otherwise the panorama has a seam.
  float ring(float a,float f,float s){return fbm(vec2(cos(a),sin(a))*f+s);}
  void main(){
   float az=(q.x-.5)*6.2831853,el=(q.y-.5)*3.14159265;
   vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
   vec3 sun=normalize(sunDir);
   float mu=max(0.,dot(d,sun)),up=max(0.,d.y);
   vec3 sky=mix(low,high,1.-exp(-3.1*up));
   sky=mix(haze*1.55,sky,smoothstep(-.02,.23,d.y));
   sky+=glow*(.32*pow(mu,5.)+.55*pow(mu,38.))*(1.-.45*up);
   if(sunDir.y<0.){float side=.5+.5*dot(normalize(d.xz),normalize(sun.xz));sky+=glow*.95*exp(-up*9.)*pow(side,2.2)+vec3(.40,.17,.20)*.27*exp(-up*4.2)*side;}
   if(stars>0.){vec2 g=vec2(az*170.*max(.2,cos(el)),el*170.);vec2 id=floor(g),f=fract(g)-.5;float s=hash(id);if(s>.986){float b=pow(hash(id+7.),5.);sky+=vec3(.9,.95,1.)*stars*(.05+1.1*b)*smoothstep(.22,.0,length(f-(vec2(hash(id+3.),hash(id+5.))-.5)*.5))*smoothstep(.05,.3,up);}}
   sky+=vec3(1.,.86,.66)*disc*(24.*smoothstep(.99988,.99994,mu)+1.5*pow(mu,2600.)+.5*pow(mu,420.));
   // Fair-weather cumulus on a flat layer. A second sample towards the sun shades them.
   float h=d.y+.045;
   if(h>.03){
    vec2 p=d.xz/h*.82+vec2(3.1,8.7);
    float warp=fbm(p*.55+11.);
    float body=fbm(p*1.18+warp*1.25);
    float lit=fbm((p+normalize(sun.xz)*.17)*1.18+warp*1.25);
    float cover=smoothstep(.535,.70,body)*smoothstep(.035,.14,d.y);
    float shade=clamp(.62+(body-lit)*3.4,0.,1.);
    vec3 cloud=mix(dark,bright,shade)*(1.+.7*pow(mu,6.));
    sky=mix(sky,cloud,cover*.88);
    vec2 c=vec2(dot(p,vec2(.93,.36)),dot(p,vec2(-.36,.93)));
    float veil=smoothstep(.47,.86,fbm(c*vec2(.34,2.3)+4.))*smoothstep(.1,.42,d.y);
    sky=mix(sky,veilCol,veil*.34);
   }
   if(over>0.){vec2 p=d.xz/(max(0.,d.y)+.16)*.55;float a=fbm(p*1.3+fbm(p*.8+3.)*1.4),b=fbm(p*3.1+9.);
    vec3 deck=mix(dark,bright,smoothstep(.25,.72,a*.75+b*.25));sky=mix(sky,mix(haze*1.12,deck,smoothstep(.0,.34,d.y)),over);}
   // Three wooded ridges, each closer one lower, darker and rougher.
   for(int i=0;i<3;i++){
    float f=float(i);
    float top=mix(.074,.026,f*.5)*(.42+1.12*ring(az,2.2+f*2.1,3.+f*17.))+.0024*ring(az,60.+f*70.,9.)+(f>1.?.004*ring(az,210.,5.):0.);
    float cover=smoothstep(top+.0007,top-.0007,el);
    float field=smoothstep(.50,.56,ring(az,15.+f*9.,31.+f*3.)+el*2.);
    vec3 land=mix(vec3(.060,.092,.066),vec3(.165,.205,.092),field*.75);
    land*=.8+.5*ring(az+el*9.,90.+f*60.,2.);
    land*=landDim;
    land=mix(land,haze*1.18,f<.5?.86:f<1.5?.70:.50);
    land=mix(land,haze*1.12,.75*smoothstep(top,-.004,el));
    if(stars>0.&&i>0){vec2 g=vec2(az*230.,el*420.),id=floor(g);float town=smoothstep(.50,.66,ring(az,7.+f*5.,61.));if(hash(id+f*9.)>.965-.10*town)land+=mix(vec3(1.,.62,.28),vec3(.9,.95,1.),step(.8,hash(id+2.)))*(.25+.9*town)*smoothstep(.42,.1,length(fract(g)-.5))*smoothstep(top-.002,top-.010,el);}
    sky=mix(sky,land,cover);
   }
   sky=mix(sky,haze*1.05,smoothstep(.002,-.012,el));
   gl_FragColor=vec4(min(sky,vec3(24.)),1.);
  }`}))
 mesh.frustumCulled=false
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 for(const [k,v] of Object.entries({sunDir:s.sun,low:s.low,high:s.high,glow:s.glow,disc:s.disc,bright:s.bright,dark:s.dark,veilCol:s.veil,landDim:s.land,stars:s.stars,over:s.over??0}))mesh.material.uniforms[k].value=v
 const paint=()=>{renderer.setRenderTarget(target);renderer.render(mesh,camera);renderer.setRenderTarget(null)}
 if(later){renderer.setRenderTarget(target);renderer.compile(mesh,camera);renderer.setRenderTarget(null);target.texture.userData.paint=paint}else paint()
 target.texture.addEventListener('dispose',()=>target.dispose())
 return target.texture
}
// The sky as the cube the renderer draws. It would make the same one by itself, but keep the
// panorama next to it and add six depth buffers: 170 MB on the graphics card for nothing.
export function skyCube(renderer,sky){
 if(renderer.coordinateSystem===undefined)return sky // tests without a graphics card
 const cube=new T.WebGLCubeRenderTarget(weak()?640:sky.image.height,{depthBuffer:false}).fromEquirectangularTexture(renderer,sky)
 cube.texture.addEventListener('dispose',()=>cube.dispose());sky.dispose()
 return cube.texture
}

function randomiser(seed){return ()=>(seed=nextSeed(seed))/2147483647}
// Four leafy sprays share one atlas. The colour channel is bled under the
// transparent texels, otherwise distant crowns pick up a dark outline.
function sprayTexture(needles){
 const map=new T.DataTexture(null,512,512)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;if(apple())leafy(map,needles);else later(()=>leafy(map,needles));return map
}
function leafy(map,needles){
 const size=512,half=size/2,canvas=blank(size,size)
 const u=canvas.getContext('2d',{willReadFrequently:true}),rand=randomiser(needles?911:77)
 for(let n=0;n<4;n++){
  u.save();u.beginPath();u.rect(n%2*half,(n>>1)*half,half,half);u.clip()
  u.translate(n%2*half+half/2,(n>>1)*half+half*.97)
  const leaf=(x,y,a,l)=>{
   u.save();u.translate(x,y);u.rotate(a)
   const v=rand()
   const g=u.createLinearGradient(-l*.34,0,l*.34,0)
   const hue=78+v*26,light=17+rand()*13
   g.addColorStop(0,`hsl(${hue},${43+rand()*12}%,${light}%)`)
   g.addColorStop(.5,`hsl(${hue-5},46%,${light+9}%)`)
   g.addColorStop(1,`hsl(${hue+5},45%,${light-4}%)`)
   u.fillStyle=g;u.beginPath();u.moveTo(0,0)
   u.bezierCurveTo(-l*.44,-l*.26,-l*.34,-l*.72,0,-l);u.bezierCurveTo(l*.34,-l*.72,l*.44,-l*.26,0,0);u.fill()
   u.strokeStyle='rgba(190,200,120,.35)';u.lineWidth=.8;u.beginPath();u.moveTo(0,0);u.lineTo(0,-l*.9);u.stroke()
   u.restore()
  }
  const twig=(x,y,a,l,level)=>{
   const pieces=level?6:9
   u.strokeStyle='#54492f';u.lineWidth=level?1.4:2.6
   for(let k=1;k<=pieces;k++){
    const nx=x+Math.sin(a)*l/pieces,ny=y-Math.cos(a)*l/pieces
    u.beginPath();u.moveTo(x,y);u.lineTo(nx,ny);u.stroke();x=nx;y=ny;a+=(rand()-.5)*.22
    if(!level&&k>1&&k<8)for(const s of [-1,1])if(rand()<.88)twig(x,y,a+s*(.62+rand()*.42),l*(.48-.028*k),1)
    if(level||k>5)for(const s of [-1,1])leaf(x,y,a+s*(.75+rand()*.7),13+rand()*11)
   }
   leaf(x,y,a,17+rand()*7)
  }
  twig(0,0,(rand()-.5)*.2,half*.80,0)
  u.restore()
 }
 const image=u.getImageData(0,0,size,size),d=image.data
 if(d.length===size*size*4){
  // Pull coloured texels outwards a few pixels at zero alpha.
  for(let pass=0;pass<5;pass++){
   const old=d.slice()
   for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
    const i=4*(y*size+x)
    if(old[i+3]>2||old[i]+old[i+1]>0)continue
    let r=0,g=0,b=0,n=0
    for(const j of [i-4,i+4,i-4*size,i+4*size])if(old[j]+old[j+1]>0){r+=old[j];g+=old[j+1];b+=old[j+2];n++}
    if(n){d[i]=r/n;d[i+1]=g/n;d[i+2]=b/n}
   }
  }
  const data=new Uint8Array(d.length)
  for(let y=0;y<size;y++)data.set(d.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4)
  map.image.data=data;map.needsUpdate=true
 }
}
// Painted before the shaders go out: read back later, it would wait in Safari until they are translated.
let spray
export const growSpray=()=>spray??=sprayTexture(false)
// Grow a crown recursively and hang sprays on the outer twigs.
// 'thin' keeps every n-th spray and enlarges it, for trees seen from afar.
// One tree in several versions: 'thins' says for each that only every so many-th card remains.
function grow(seed,kind,thins=[1]){
 const versions=thins.map(()=>({wood:hollow({position:3,normal:3}),leaf:hollow({position:3,normal:3,uv:2,color:3})}))
 later(()=>sprout(versions,seed,kind,thins));return versions
}
function sprout(versions,seed,{height,spread,clear,density,limbs=4},thins){
 const rand=randomiser(seed),kits=thins.map(thin=>({thin,wood:{p:[],n:[],i:[]},leaf:{p:[],n:[],uv:[],c:[],i:[]}}))
 const V=T.Vector3,centre=new V(0,height*.62,0),tips=[]
 function limb(wood,points,radii){
  const sides=radii[0]>.09?9:5,first=wood.p.length/3
  const a=new V(),b=new V(),axis=new V()
  points.forEach((p,k)=>{
   axis.subVectors(points[Math.min(k+1,points.length-1)],points[Math.max(0,k-1)]).normalize()
   a.set(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();b.crossVectors(axis,a)
   for(let s=0;s<sides;s++){
    const t=s/sides*2*Math.PI,c=Math.cos(t),q=Math.sin(t)
    const nx=a.x*c+b.x*q,ny=a.y*c+b.y*q,nz=a.z*c+b.z*q
    wood.p.push(p.x+nx*radii[k],p.y+ny*radii[k],p.z+nz*radii[k]);wood.n.push(nx,ny,nz)
    if(k){const i=first+(k-1)*sides,j=(s+1)%sides;wood.i.push(i+s,i+j,i+s+sides,i+j,i+j+sides,i+s+sides)}
   }
  })
 }
 function branch(from,dir,length,radius,level){
  const n=level<2?6:4,points=[from.clone()],radii=[radius],d=dir.clone(),p=from.clone()
  for(let k=1;k<=n;k++){
   d.x+=(rand()-.5)*.30;d.z+=(rand()-.5)*.30;d.y+=(level?.075:.02)+(rand()-.5)*.12;d.normalize()
   p.addScaledVector(d,length/n);points.push(p.clone());radii.push(radius*(1-.62*k/n))
   if(level<4&&(level?k>1:p.y>clear)){
    const kids=level===0?3:level===1?2:2
    for(let c=0;c<kids;c++){
     const turn=rand()*2*Math.PI,open=.62+rand()*.42
     const side=new V(Math.cos(turn),0,Math.sin(turn)).addScaledVector(d,-(Math.cos(turn)*d.x+Math.sin(turn)*d.z)).normalize()
     const e=d.clone().multiplyScalar(Math.cos(open)).addScaledVector(side,Math.sin(open)).normalize()
     const crown=level?1:Math.sin(Math.PI*Math.min(1,.22+.70*(p.y-clear)/(height-clear)))
     branch(p,e,(level?length*(.50+rand()*.2):height*spread*crown*(.8+rand()*.35)),radii[k]*(level?.66:.52),level+1)
    }
   }
   if(level>=2)tips.push([p.clone(),d.clone(),level])
  }
  for(const {thin,wood} of kits)if(level<(thin>1?3:limbs))limb(wood,points,radii)
 }
 branch(new V(0,-.1,0),new V(0,1,0),height*.86,height*.0165+.03,0)
 // Thin the candidates to a stable card budget for every generated shape.
 const keep=Math.min(1,density/tips.length),q=new T.Quaternion(),x=new V(),y=new V(),z=new V(),out=new V()
 let card=0;const corners=[[-1,0],[1,0],[1,1],[-1,1]]
 for(const [p,d] of tips){
  if(rand()>keep)continue
  out.subVectors(p,centre);out.y*=.72
  const depth=Math.min(1,out.length()/(height*.36));out.normalize()
  y.copy(d).addScaledVector(out,.7);y.y-=.12;y.normalize()
  z.set(rand()-.5,rand()-.5,rand()-.5).addScaledVector(out,.55).cross(y).normalize()
  x.copy(z);z.crossVectors(x,y)
  const span=height*(.050+rand()*.031),cell=Math.floor(rand()*4),u=cell%2*.5,v=(cell>>1)*.5
  const under=Math.min(1,Math.max(0,(p.y-clear)/(height-clear)))
  const shade=(.24+.76*depth**1.9)*(.60+.4*under**.7)*(.86+rand()*.28),warm=rand()
  const at=card++
  for(const {thin,leaf} of kits){
   if(at%thin)continue
   const s=span*Math.sqrt(thin)*(thin>1?.93:1),base=leaf.p.length/3
   for(const [a,b] of corners){
    leaf.p.push(p.x+x.x*a*s*.62+y.x*(b*1.25-.18)*s,p.y+x.y*a*s*.62+y.y*(b*1.25-.18)*s,p.z+x.z*a*s*.62+y.z*(b*1.25-.18)*s)
    const n=out.clone().multiplyScalar(.82).addScaledVector(z,.18*Math.sign(z.dot(out)||1)).addScaledVector(x,a*.22).normalize()
    leaf.n.push(n.x,n.y,n.z);leaf.uv.push(u+(a+1)*.25,v+b*.5)
    leaf.c.push(shade*(.94+.13*warm),shade,shade*(.92-.1*warm))
   }
   leaf.i.push(base,base+1,base+2,base,base+2,base+3)
  }
 }
 const make=(b,g)=>{
  b.setAttribute('position',new T.Float32BufferAttribute(g.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(g.n,3))
  if(g.uv)b.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2))
  if(g.c)b.setAttribute('color',new T.Float32BufferAttribute(g.c,3))
  b.setIndex(g.i);b.computeBoundingSphere()
 }
 kits.forEach((k,i)=>{make(versions[i].wood,k.wood);make(versions[i].leaf,k.leaf)})
}
const wind={value:0}
function foliage(map,daylight){
 const m=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.38,roughness:.74,envMapIntensity:.6})
 m.alphaToCoverage=true
 finishOf.set(m,false);daylight(m)
 const prior=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  prior(s);s.uniforms.wind=wind
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   vec2 site=instanceMatrix[3].xz;
   #else
   vec2 site=vec2(0.);
   #endif
   // Indoor plants use the same material but stand still.
   float breeze=1.-step(abs(site.x),79.)*step(-62.,site.y)*step(site.y,158.);
   float swing=.0021*transformed.y*transformed.y*breeze;
   transformed.xz+=swing*vec2(sin(wind*.83+site.x*.21+site.y*.13),cos(wind*.67+site.x*.17))*(.55+.45*sin(wind*.31+site.y*.05));
   transformed+=.021*breeze*sin(wind*vec3(3.1,2.7,3.7)+position.yzx*vec3(2.1,1.7,2.4)+site.xyx)*min(1.,transformed.y*.3);`)
  // Sprays use crown normals. Do not mirror them for the back of a card.
  s.fragmentShader=s.fragmentShader
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec2 texel=vMapUv*512.;
    float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
    diffuseColor.a*=1.+level*.36;
    if(snow>.5&&(abs(hallPos.x)>80.5||hallPos.z>66.||hallPos.z<-166.)){
     float twig=smoothstep(-.02,.05,diffuseColor.r-diffuseColor.g*.94),dry=step(.90,wHash(floor(hallPos.xz*2.3)+floor(hallPos.y*2.3)*7.));
     diffuseColor.a*=max(twig,dry*.9);diffuseColor.rgb=mix(vec3(.13,.095,.07),vec3(.20,.12,.06),dry*(1.-twig));}`)
   .replace('#include <opaque_fragment>',`
    vec3 ray=normalize(hallPos-cameraPosition);
    float through=pow(max(0.,dot(ray,normalize(solar))),3.);
    outgoingLight+=diffuseColor.rgb*vColor.g*vec3(1.0,1.28,.26)*(.07+.62*through)*(1.-night);
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'foliage'
 return m
}
const facadeTexture=(base,rib,window)=>{
 const c=blank(512,256)
 const u=c.getContext('2d'),rand=randomiser(41)
 u.fillStyle=base;u.fillRect(0,0,512,256)
 for(let x=0;x<512;x+=8){u.fillStyle=rib;u.globalAlpha=.16+.1*rand();u.fillRect(x,0,2,256)}
 u.globalAlpha=1
 if(window)for(let x=10;x<512;x+=42){
  u.fillStyle='#2f4252';u.fillRect(x,56,34,30);u.fillStyle='#7f9bb0';u.fillRect(x,56,34,9+rand()*14)
 }
 u.globalAlpha=.2;u.fillStyle='#4b4c48';u.fillRect(0,236,512,20)
 for(let i=0;i<70;i++){u.globalAlpha=.05;u.fillRect(rand()*512,rand()*90,2+rand()*3,60+rand()*110)}
 u.globalAlpha=1
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 return t
}
function meshTexture(){
 // Double-rod mesh panel, 200 mm by 50 mm, one panel is 2.5 m wide.
 const c=blank(512,512)
 const u=c.getContext('2d');u.clearRect(0,0,512,512)
 u.fillStyle='#3c4a44'
 for(let x=0;x<512;x+=10.24)u.fillRect(x,0,2.3,512)
 for(let y=10;y<512;y+=51)u.fillRect(0,y,512,5)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8
 return t
}
import {yard,hall,LOFT,nextSeed} from './plan.js'
export function buildLandscape({scene,daylight,box,tube,cube,paint,S,D,K,W,pots}){
 const rand=randomiser(5381)
 // Distances of the greenery from both short ends of the site.
 const end=(s,d)=>yard.mid+s*(yard.length/2+d)
 // Neighbouring companies: centre, width, height, depth, facade.
 const firms=[[-178,-355.5,58,11,30,0],[-108,-367.5,62,14,36,1],[-32,-357.5,64,9.5,28,2],[52,-365.5,70,13,34,3],
  [-170,167.5,64,12.5,34,3],[-96,177.5,56,9,30,0],[-22,171.5,68,14.5,34,1],[66,175.5,66,10,32,2],[-262,-162,34,12,88,1],[-258,-34,30,10,78,2],[248,-102,34,13,120,0]]
 // Meadow. Broad mowing bands and dry patches prevent a visible texture tile.
 const turf=new T.MeshStandardMaterial({color:0x6f8a45,roughness:.96})
 finishOf.set(turf,false);daylight(turf)
 const plain=turf.onBeforeCompile
 if(!weak())turf.onBeforeCompile=s=>{
  plain(s)
  s.fragmentShader=noise+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 g=hallPos.xz;float far=clamp(fwidth(g.x)*6.+fwidth(g.y)*6.,0.,1.);
   vec2 g1=mat2(.80,.60,-.60,.80)*g,g2=mat2(.34,-.94,.94,.34)*g;g1+=.05*vec2(vnoise(g*7.),vnoise(g*7.+9.));
   float blades=mix(vnoise(g1*vec2(19.,41.))*.45+vnoise(g2*vec2(73.,31.))*.35+vnoise(g1.yx*113.)*.2,.5,far);
   float patches=fbm(g*.085),dry=smoothstep(.50,.74,fbm(g*.21+8.));
   diffuseColor.rgb*=(.52+.78*blades)*(.70+.62*patches);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.27,.12)*(.6+.6*blades),dry*.42);`)
 }
 if(!weak())turf.customProgramCacheKey=()=>'turf'
 const meadow=new T.Mesh(new T.PlaneGeometry(860,900),turf)
 meadow.rotation.x=-Math.PI/2;meadow.position.set(0,-1.36,yard.mid);meadow.receiveShadow=true;scene.add(meadow)
 const kinds=[{height:11.5,spread:.30,clear:2.5,density:3000},{height:14.2,spread:.24,clear:2.9,density:3500},{height:8.6,spread:.33,clear:1.9,density:2300}]
 const map=growSpray(),leaves=foliage(map,daylight)
 const bark=new T.MeshStandardMaterial({color:0x6d6353,roughness:.94});daylight(bark)
 const plants=[[],[],[]],bushes=[]
 const plant=(x,z,kind=Math.floor(rand()*3),scale=.82+rand()*.42)=>plants[kind].push([x,z,scale,rand()*6.28])
 for(const s of [-1,1]){
  const edge=end(s,6.5)
  for(let x=-214;x<6;x+=7.4+rand()*6.5)plant(x,edge+s*(5+rand()*9))
  // Behind the road, but not inside the neighbouring buildings.
  for(let x=-220;x<20;x+=15+rand()*14){const z=edge+s*(38+rand()*46);if(!firms.some(([a,b,w,,d])=>Math.abs(x-a)<w/2+3&&Math.abs(z-b)<d/2+3))plant(x,z)}
  for(let x=-199;x<-66;x+=.72)bushes.push([x+rand()*.3,edge-s*3.1+rand()*.3,.205+rand()*.055])
 }
 for(let z=yard.from+8;z<yard.to-4;z+=8+rand()*9)plant(-192-rand()*17,z,Math.floor(rand()*2),1+rand()*.34)
 for(const s of [-1,1])for(let x=90;x<200;x+=10+rand()*9)plant(x,end(s,6.5+rand()*20))
 for(let z=yard.from+24;z<yard.to-15;z+=12+rand()*10)plant(178+rand()*20,z)
 const trees=kinds.map((k,i)=>grow(2017+i*733,k,[1,2,5])),shapes=trees.map(t=>t[0]),distant=[1,2].map(n=>trees.map(t=>t[n]))
 // Hedge plants share the small crown, compressed into a clipped volume.
 const [hedge]=grow(9011,{height:6,spread:.36,clear:0,density:1500,limbs:2})
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color()
 const place=(geometry,material,list,shadow,squash=false)=>{
  const mesh=new T.InstancedMesh(geometry,material,list.length)
  list.forEach(([x,z,k,r=rand()*6.28],i)=>{
   q.setFromEuler(e.set(0,r,0))
   mesh.setMatrixAt(i,m.compose(new T.Vector3(x,-1.36,z),q,squash?new T.Vector3(k*1.12,k*1.5,k*1.12):new T.Vector3(k,k*(.94+.12*rand()),k)))
   if(material===leaves)mesh.setColorAt(i,c.setRGB(.86+rand()*.3,.88+rand()*.2,.80+rand()*.2))
  })
  mesh.castShadow=shadow;mesh.receiveShadow=true;later(()=>mesh.computeBoundingSphere());scene.add(mesh)
  return mesh
 }
 // Every tree switches between a detailed and a light version by distance.
 // Split per side so that the side behind the viewer costs nothing; the wood shows only from outside.
 const sides=[-1,1].map(s=>bushes.filter(b=>Math.abs(b[1]-end(s,6.5))<9)).filter(l=>l.length),twigs=sides.map(l=>place(hedge.wood,bark,l,false,true))
 const forest=[],outdoors=[...sides.map(l=>place(hedge.leaf,leaves,l,false,true)),...twigs],hedges=outdoors.slice()
 // The clipped hedge is dark and dense inside.
 for(const s of [-1,1])box(-132.5,-.62,end(s,6.5)-s*2.95,133.6,1.42,.52,0x18230f)
 shapes.forEach((g,i)=>{
  const list=plants[i],radius=kinds[i].height*.62
  const sets=[g,distant[0][i],distant[1][i]].map((s,far)=>[s.wood,s.leaf].map((geometry,part)=>{
   const mesh=new T.InstancedMesh(geometry,part?leaves:bark,list.length)
   if(part)mesh.setColorAt(0,c.setRGB(1,1,1))
   mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=!far;mesh.count=0
   scene.add(mesh);outdoors.push(mesh);return mesh
  }))
  const trees=list.map(([x,z,k,r])=>({
   matrix:new T.Matrix4().compose(new T.Vector3(x,-1.36,z),q.setFromEuler(e.set(0,r,0)),new T.Vector3(k,k*(.94+.12*rand()),k)),
   tint:new T.Color(.86+rand()*.3,.88+rand()*.2,.80+rand()*.2),
   ball:new T.Sphere(new T.Vector3(x,radius*k-1.36,z),radius*k*1.1)}))
  forest.push({sets,trees})
 })
 const frustum=new T.Frustum(),view=new T.Matrix4()
 function sortTrees(camera,outside,detail){
  // The hedges, 1.5 m high at both ends of the site, cannot be seen from the hall.
  for(const h of hedges)h.visible=outside
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const near=outside?64*detail:0
  for(const mesh of twigs)mesh.visible=outside&&mesh.boundingSphere.distanceToPoint(camera.position)<40
  for(const {sets,trees} of forest){
   const n=[0,0,0]
   for(const t of trees){
    const d=t.ball.center.distanceTo(camera.position),far=d<near?0:outside&&d<150?1:2
    // A close tree behind the camera can still throw a shadow into the picture.
    if(!frustum.intersectsSphere(t.ball)&&(far||d>45))continue
    for(const mesh of sets[far])mesh.setMatrixAt(n[far],t.matrix)
    sets[far][1].setColorAt(n[far]++,t.tint)
   }
   sets.forEach((pair,far)=>pair.forEach(mesh=>{
    mesh.count=n[far];mesh.visible=n[far]>0;mesh.castShadow=outside&&!far
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }))
  }
 }
 // Potted ficus in the control room.
 const g=distant[1][2]
 for(const [geometry,material] of [[g.wood,bark],[g.leaf,leaves]]){
  const mesh=new T.InstancedMesh(geometry,material,pots.length)
  pots.forEach(([x,z],i)=>mesh.setMatrixAt(i,m.compose(new T.Vector3(x,.40+LOFT[0],z),q.setFromEuler(e.set(0,i*1.9,0)),new T.Vector3(.17,.19,.17))))
  if(material===leaves)pots.forEach((_,i)=>mesh.setColorAt(i,c.setRGB(.8,.9,.85)))
  mesh.castShadow=true;mesh.receiveShadow=true;later(()=>mesh.computeBoundingSphere());scene.add(mesh)
 }

 // Fence, kerb and access road on both short sides of the site.
 const wire=new T.MeshStandardMaterial({map:meshTexture(),alphaTest:.3,side:T.DoubleSide,roughness:.5,metalness:.35})
 wire.alphaToCoverage=true;finishOf.set(wire,false);daylight(wire)
 for(const s of [-1,1]){
  const z=end(s,1.5)
  for(const from of [-197.5,80]){
   const width=117.5,g=new T.PlaneGeometry(width,1.83)
   const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*width/2.5)
   const f=new T.Mesh(g,wire);f.position.set(from+width/2,-.14,z);scene.add(f)
   for(let i=0;i<=47;i++)box(from+i*2.5,-.1,z+s*.045,.06,2.02,.06,0x33413b)
   box(from+width/2,-1.17,z,width,.29,.16,0x9a9c97)
  }
  box(-139,-1.255,end(s,.1),118,.24,.15,0xa6a59d);box(139,-1.255,end(s,.1),118,.24,.15,0xa6a59d)
  // Cantonal road with a pavement and street lighting.
  const road=end(s,28.5)
  box(0,-1.37,road,560,.05,7.2,0x55575a);box(0,-1.31,road-s*4.7,560,.13,2,0x8f908c)
  for(let x=-272;x<276;x+=9)box(x,-1.342,road,3,.012,.14,0xe4e4de)
  for(let x=-220;x<240;x+=31){
   tube(x,2.5,road-s*5.9,.13,7.9,.13,S);box(x,6.42,road-s*5.1,.24,.09,1.9,D)
  }
 }
 // Drained edge of the yards beside the hall: channel, kerb and a strip of gravel.
 for(const s of [-1,1])for(const [a,b] of [[yard.from,hall.from-.4],[hall.to+.4,yard.to]]){
  const z=(a+b)/2,l=b-a
  box(s*80.12,-1.19,z,.30,.03,l,0x4a4d4e);for(let k=a+.5;k<b;k+=1)box(s*80.12,-1.172,k,.30,.006,.02,0x8b9092)
  box(s*79.88,-1.16,z,.14,.20,l,0xaaa89f);box(s*79.35,-1.215,z,.9,.06,l,0x8c877b)
 }
 // Neighbouring companies. Facades carry ribs, windows and parapets in one map.
 const styles=[facadeTexture('#d9dcda','#6f777b',true),facadeTexture('#8a979f','#4b565e',false),facadeTexture('#c9bfae','#80776a',true),facadeTexture('#5d6b74','#333e46',true)]
 const roof=new T.MeshStandardMaterial({color:0x6b6e70,roughness:.95});daylight(roof)
 for(const [x,z,w,h,d,k] of firms){
  const wall=styles[k].clone();wall.needsUpdate=true;wall.repeat.set(Math.max(w,d)/14,1)
  const skin=new T.MeshStandardMaterial({map:wall,roughness:.6});daylight(skin)
  const block=new T.Mesh(new T.BoxGeometry(w,h,d),[skin,skin,roof,roof,skin,skin])
  block.position.set(x,h/2-1.36,z);scene.add(block)
  box(x,h-1.2,z,w+.5,.42,d+.5,k===0?0x43515b:0xb9bfc2)
  for(let i=0;i<3;i++)box(x-w*.3+i*w*.27,h-.3,z+(i-1)*d*.2,3.4,1.5,2.4,0xa7adb0)
 }
 return {outdoors,sway:t=>{wind.value=t},sortTrees}
}
