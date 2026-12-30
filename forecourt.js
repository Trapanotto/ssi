// Fixed equipment of the west yard: dock furniture, the opposite cross-dock
// building, parked semitrailers and container stacks.
import {shell,court,yard} from './plan.js'
import {machine} from './machines.js'
import {noiseGLSL} from './landscape.js'
import {blank} from './surfaces.js'
import {fit,weak} from './quality.js'

// Asphalt with a concrete loading apron. All wear is evaluated in world
// coordinates, so neither the photo tile nor the slab grid repeats visibly.
// 'mirror' supplies the reflected yard; it is only sampled where water stands.
export function weatheredGround(material,{paving,mirror}){
 const initial=material.onBeforeCompile
 // Weak devices: asphalt and slabs with their joints and wear, without cracks, drips and puddles.
 if(weak()){
  material.onBeforeCompile=s=>{
   initial(s);s.uniforms.abraded={value:paving}
   s.fragmentShader='uniform sampler2D abraded;\n'+noiseGLSL+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 g=hallPos.xz,pixel=fwidth(g);float stone=dot(diffuseColor.rgb,vec3(.33)),middle=.5*vnoise(g*.31+4.)+.3*vnoise(g*.09),near=1.-smoothstep(.02,.12,max(pixel.x,pixel.y));
    float wear=texture2D(abraded,vec2((g.x+197.75)/118.,(${yard.to.toFixed(1)}-g.y)/${yard.length.toFixed(1)})).r;
    vec2 edge=(.5-abs(fract(vec2((g.x+104.45)/6.1,(g.y+1.)/5.))-.5))*vec2(6.1,5.),aa=max(vec2(.011),pixel*.75),joint=(1.-smoothstep(vec2(.006),vec2(.006)+aa,edge))*min(vec2(1.),.017/aa);
    vec3 bitumen=vec3(.208,.203,.193)*(.55+3.1*stone)*(.88+.45*middle),cement=vec3(.505,.487,.448)*(.72+.45*middle)*(.80+1.1*stone)*(1.-.72*max(joint.x,joint.y));
    diffuseColor.rgb=mix(bitumen,cement,step(-104.45,g.x))*mix(wear,.42+.58*wear,near*.35);`)
  }
  material.customProgramCacheKey=()=>'yard';return
 }
 material.onBeforeCompile=s=>{
  initial(s)
  s.uniforms.abraded={value:paving};s.uniforms.reflected=mirror.map;s.uniforms.mirrorMatrix=mirror.matrix
  s.vertexShader='uniform mat4 mirrorMatrix;varying vec4 mirrorUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmirrorUV=mirrorMatrix*vec4(position,1.);')
  s.fragmentShader='uniform sampler2D abraded,reflected;varying vec4 mirrorUV;float puddle,damp;\n'+mirror.unpack+noiseGLSL+cellsGLSL+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec2 g=hallPos.xz,pixel=fwidth(g);
    float near=1.-smoothstep(.02,.12,max(pixel.x,pixel.y));
    vec3 second=texture2D(map,g.yx*.083+.37).rgb;
    float stone=dot(mix(diffuseColor.rgb,second,.45),vec3(.33));
    float wear=texture2D(abraded,vec2((g.x+197.75)/118.,(${yard.to.toFixed(1)}-g.y)/${yard.length.toFixed(1)})).r;
    float large=fbm(g*.047),middle=fbm(g*.31+4.),fine=fbm(g*2.3);
    // Bituminous surface, bleached by the sun outside the wheel paths.
    vec3 bitumen=vec3(.205,.203,.198)*(.55+3.1*stone)*(.70+.40*large+.22*middle);
    bitumen=mix(bitumen,vec3(dot(bitumen,vec3(.33)))*vec3(1.05,1.,.93),.5);
    // Rectangular reinstatements above service trenches.
    vec4 cut=vec4(0.);
    cut.x=step(abs(g.x+121.3),1.05)*step(abs(g.y+64.),21.);
    cut.y=step(abs(g.x+137.),6.2)*step(abs(g.y+.4),.8);
    cut.z=step(abs(g.x+113.6),2.3)*step(abs(g.y+120.),3.4);
    cut.w=step(abs(g.x+127.),1.7)*step(abs(g.y-33.),5.);
    bitumen*=1.-.27*max(max(cut.x,cut.y),max(cut.z,cut.w));
    // Paver lanes of 4.4 m with bitumen-sealed joints, transverse joints at day ends.
    float lane=g.x+.05*sin(g.y*.21)+.03*vnoise(g*vec2(.4,1.3));
    float track=abs(fract(lane/4.4)-.5)*4.4;
    float across=abs(fract((g.y+.06*vnoise(g*1.7))/37.+.31*hash(vec2(floor(lane/4.4),2.)))-.5)*37.;
    float wide=max(pixel.x,pixel.y)*.75;
    float ragged=.018+.014*vnoise(g*vec2(5.,5.))+wide*.5;
    float seal=max((1.-smoothstep(ragged,ragged+.008+wide,track))*step(.35,hash(vec2(floor(lane/4.4+.5),floor(g.y/19.)))),
     1.-smoothstep(ragged,ragged+.008+wide,across))*min(1.,.03/(.012+wide));
    bitumen*=1.-.55*seal;
    // Fatigue cracking: a net of angular pieces in overloaded spots only.
    float tired=smoothstep(.69,.78,fbm(g*.083+23.));
    if(tired>0.){
     float net=min(edgeCells(g*4.4+.8*vnoise(g*5.1)),1.3*edgeCells(g*9.7+.6*vnoise(g*13.)+4.));
     bitumen*=1.-.42*tired*(1.-smoothstep(.02,.09+9.*wide,net))*min(1.,.012/(.004+wide));
    }
    // Aggregate. Each octave fades out before it would alias.
    vec3 scale=1.-smoothstep(vec3(.30),vec3(.80),sqrt(pixel.x*pixel.y+.3*pow(max(pixel.x,pixel.y),2.))*vec3(95.,37.,14.));
    float chips=scale.x*(hash(floor(g*95.))-.5)*.62+scale.y*(vnoise(g*37.)-.5)*.62+scale.z*(vnoise(g*14.)-.5)*.42;
    chips+=scale.x*.55*step(.93,hash(floor(g*70.)+9.));
    bitumen*=1.+chips+.30*(fbm(g*1.7+50.)-.5);
    // Oil drips where vehicles stop.
    vec2 spotCell=floor(g*.9),spotAt=fract(g*.9)-.5-(vec2(hash(spotCell+3.),hash(spotCell+5.))-.5)*.6;
    float oil=(1.-smoothstep(.4,1.,length(spotAt)/(.05+.22*pow(hash(spotCell+7.),4.))))*step(.72,hash(spotCell+11.));
    bitumen*=1.-.36*oil*vnoise(g*9.);
    // Cast slabs, 6 by 5 metres, with sealed joints and individual tone.
    vec2 cell=vec2((g.x+104.45)/6.1,(g.y+1.)/5.);
    vec2 edge=abs(fract(cell)-.5);edge=(.5-edge)*vec2(6.1,5.);
    vec2 jointAA=max(vec2(.011),pixel*.75);
    vec2 joint=(1.-smoothstep(vec2(.006),vec2(.006)+jointAA,edge))*min(vec2(1.),.017/jointAA);
    float slabTone=hash(floor(cell)+.37);
    float grit=1.+.45*chips;
    vec3 cement=grit*vec3(.505,.487,.448)*(.80+.17*slabTone)*(.66+.42*middle+.24*large)*(.80+1.1*stone);
    cement*=1.-.30*smoothstep(.55,.77,fbm(g*vec2(.23,1.1)+30.));
    cement*=1.-.18*(1.-smoothstep(.0,.34,min(edge.x,edge.y)))*fine;
    cement*=1.-.72*max(joint.x,joint.y);
    float apron=step(-104.45,g.x);
    diffuseColor.rgb=mix(bitumen,cement,apron);
    diffuseColor.rgb*=mix(wear,.42+.58*wear,near*.35);
    diffuseColor.rgb*=1.-.22*smoothstep(-82.6,-80.4,g.x);
    // Water stays in shallow ruts and beside the drainage channel.
    float low=fbm(g*.135+61.)+.09*exp(-abs(g.x+104.9)*.8)+.05*(1.-wear);
    puddle=smoothstep(.708,.750,low+.028*fine+.105*wet)*smoothstep(-82.,-84.,g.x)*(1.-snow);
    damp=max(smoothstep(.630,.728,low+.045*fine),.78*wet)*(1.-.7*snow);
    diffuseColor.rgb*=(1.-.46*damp)*(1.-.30*puddle);`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    // Water shows the mirrored yard instead of the studio environment.
    reflectedLight.indirectSpecular*=1.-max(puddle,damp);reflectedLight.directSpecular*=1.-.85*puddle;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(clamp(.80+.16*middle-.22*damp-.25*seal,.42,.97),.06,puddle);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(mix(normal,nonPerturbedNormal,max(puddle,.45*damp)));`)
   .replace('#include <opaque_fragment>',`
    vec2 ripple=(vec2(vnoise(g*3.1),vnoise(g*3.1+40.))-.5)*(.0035+.006*wet);
    if(wet>.5)for(int k=0;k<2;k++){vec2 q=g*2.6+float(k)*vec2(3.7,1.9),id=floor(q);float t=rainTime*1.4+hash(id+float(k)*9.)*7.,n=floor(t);t-=n;
     vec2 o=fract(q)-.5-(vec2(hash(id+n),hash(id+n+17.))-.5)*.5;float r=length(o),ring=sin((r-t*.42)*46.)*smoothstep(.10,.0,abs(r-t*.42))*(1.-t);ripple+=o/max(r,.01)*ring*.011;}
    vec2 mirrorAt=mirrorUV.xy/mirrorUV.w+ripple;
    float slope=clamp(dot(normalize(cameraPosition-hallPos),vec3(0.,1.,0.)),0.,1.);
    float grazing=.025+.975*pow(1.-slope,5.);
    vec3 still=unpack(texture2D(reflected,mirrorAt).rgb),blurred=unpack(texture2D(reflected,mirrorAt,4.5).rgb);
    blurred=mix(blurred,unpack(texture2D(reflected,mirrorAt+vec2(0.,.012),3.2).rgb),wet*.6);
    outgoingLight=mix(outgoingLight,blurred,(.34+.60*wet)*damp*(1.-puddle)*mix(grazing,.10+.90*pow(1.-slope,3.2),wet));
    outgoingLight=mix(outgoingLight,still*.84,puddle*grazing);
    #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=>'yard'+material.id
}
// Distance to the nearest edge of an irregular cell pattern.
const cellsGLSL=`
float edgeCells(vec2 p){
 vec2 b=floor(p),f=fract(p),r=vec2(0.);float best=9.,d=9.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),v=o+vec2(hash(b+o),hash(b+o+31.))-f;float q=dot(v,v);if(q<best){best=q;r=v;}}
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 o=vec2(float(i),float(j)),v=o+vec2(hash(b+o),hash(b+o+31.))-f,e=v-r;if(dot(e,e)>1e-4)d=min(d,dot(.5*(v+r),normalize(e)));}
 return d;
}
`
export function wornPaint(T,daylight){
 const m=new T.MeshStandardMaterial({roughness:.72,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 daylight(m)
 if(weak())return m
 const first=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  first(s)
  s.fragmentShader=noiseGLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 g=hallPos.xz;float crumb=fbm(g*7.3)+.42*fbm(g*.9+5.);
   float gone=smoothstep(.69,.83,crumb);
   diffuseColor.rgb=mix(diffuseColor.rgb*(.62+.3*fbm(g*2.1)),vec3(.17,.168,.16),gone*.86);`)
 }
 m.customProgramCacheKey=()=>'wornpaint'
 return m
}
function panelTexture(T){
 const c=blank(1024,1024)
 const u=c.getContext('2d');let seed=77;const rand=()=>(seed=seed*16807%2147483647)/2147483647
 // 8 by 11 metres of horizontal sandwich panels with vertical butt joints.
 u.fillStyle='#c3cacd';u.fillRect(0,0,1024,1024)
 for(let i=0;i<10;i++){
  const y=i*102.4
  u.fillStyle='#000';u.globalAlpha=.015+.035*rand();u.fillRect(0,y,1024,102.4)
  for(let k=0;k<8;k++){u.globalAlpha=.05;u.fillRect(0,y+12.8*k,1024,2);u.fillStyle='#fff';u.globalAlpha=.09;u.fillRect(0,y+12.8*k+2,1024,2);u.fillStyle='#000'}
  u.globalAlpha=.42;u.fillRect(0,y,1024,3);u.fillStyle='#fff';u.globalAlpha=.35;u.fillRect(0,y+3,1024,2)
 }
 u.fillStyle='#000';u.globalAlpha=.36;u.fillRect(0,0,4,1024);u.fillRect(512,0,4,1024)
 for(let i=0;i<90;i++){
  const x=rand()*1024,y=Math.floor(rand()*10)*102.4,h=60+rand()*230
  const g=u.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(60,62,56,.17)');g.addColorStop(1,'rgba(60,62,56,0)')
  u.globalAlpha=.6;u.fillStyle=g;u.fillRect(x,y,2+rand()*7,h)
 }
 const g=u.createLinearGradient(0,880,0,1024);g.addColorStop(0,'rgba(74,68,56,0)');g.addColorStop(1,'rgba(74,68,56,.42)')
 u.globalAlpha=1;u.fillStyle=g;u.fillRect(0,880,1024,144)
 const t=new T.CanvasTexture(fit(c,512));t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 return t
}
// Profiled wall sheet: 250 mm pitch, joints every metre and rain marks.
export function trapezoid({T,daylight},height){
 const canvas=(draw,srgb)=>{
  const c=blank(1024,512);draw(c.getContext('2d'))
  const t=new T.CanvasTexture(fit(c,512));t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=16;t.repeat.set(shell.length/4,1)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  return t
 }
 let seed=1777;const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const map=canvas(u=>{
  u.fillStyle='#bcc5c9';u.fillRect(0,0,1024,512)
  for(let i=0;i<16;i++){
   const x=i*64
   u.globalAlpha=.10;u.fillStyle='#000';u.fillRect(x+36,0,10,512);u.globalAlpha=.16;u.fillStyle='#fff';u.fillRect(x+4,0,7,512)
   if(i%4===0){u.globalAlpha=.4;u.fillStyle='#2c353a';u.fillRect(x+48,0,2,512)}
   for(let j=0;j<4;j++){u.globalAlpha=.5;u.fillStyle='#66727a';u.fillRect(x+52,30+j*150,3,4)}
  }
  for(let i=0;i<70;i++){
   const x=rand()*1024,h=90+rand()*330,g=u.createLinearGradient(0,0,0,h)
   g.addColorStop(0,'rgba(66,64,54,.30)');g.addColorStop(1,'rgba(66,64,54,0)');u.globalAlpha=.5;u.fillStyle=g;u.fillRect(x,0,3+rand()*13,h)
  }
  const g=u.createLinearGradient(0,400,0,512);g.addColorStop(0,'rgba(70,66,56,0)');g.addColorStop(1,'rgba(70,66,56,.24)')
  u.globalAlpha=1;u.fillStyle=g;u.fillRect(0,400,1024,112)
 },true)
 const relief=canvas(u=>{
  u.fillStyle='rgb(128,128,255)';u.fillRect(0,0,1024,512)
  for(let i=0;i<16;i++){u.fillStyle='rgb(206,128,226)';u.fillRect(i*64+36,0,10,512);u.fillStyle='rgb(50,128,226)';u.fillRect(i*64+1,0,10,512)}
 })
 const m=new T.MeshStandardMaterial({map,normalMap:relief,roughness:.46,metalness:.22});daylight(m)
 return m
}
function corrugated(T,folds){
 // One unit wide sheet along x. The depth of the trapezoid is one unit in z.
 const g=new T.BufferGeometry(),p=[],ix=[],q=[[0,0],[.28,0],[.5,1],[.78,1]]
 const pts=[];for(let i=0;i<folds;i++)for(const [a,b] of q)pts.push([(i+a)/folds-.5,b-.5])
 pts.push([.5,-.5])
 for(let i=0;i<pts.length-1;i++){
  const [a,b]=pts[i],[c,d]=pts[i+1],v=p.length/3
  p.push(a,-.5,b,c,-.5,d,c,.5,d,a,.5,b);ix.push(v,v+1,v+2,v,v+2,v+3)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix)
 const uv=[];for(let i=0;i<p.length;i+=3)uv.push(p[i]+.5,p[i+1]+.5)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
export function buildForecourt(api,{docks,longDock,glass,paintMark}){
 const {T,scene,daylight,box,tube,glow,group,sign,logoPlate,shadow,round,cube,paint,K,D,W,S,Y,red}=api
 const pi=Math.PI,both=[-1,1],ground=-1.196,navy=0x20384a
 const mark=(x,z,w,d,c,ry=0,dy=0)=>box(x,ground+.007+dy,z,w,.008,d,c,scene,0,cube,paintMark,0,ry)

 // ---- Docks of the hall: tractor units, bumpers, wheel guides, chocks.
 const liveries=[0xf1f2ef,0x274a78,0xb3261f,0xf1f2ef,0x4d5a63,0xe9e6da,0x1f5a4a,0xf1f2ef,0xc9a227]
 docks.forEach((b,i)=>{
  for(const k of both){
   box(-80.42,-.24,b+k*1.02,.26,.62,.30,K,scene,0,round)
   for(const h of [-.42,-.06])for(const n of both)tube(-80.555,h,b+k*1.02+n*.085,.035,.02,.035,S,scene,pi/2)
   // Galvanised tube guides, flared at the entry.
   tube(-83.35,-1.02,b+k*1.62,.168,3.9,.168,Y,scene,pi/2)
   box(-85.72,-1.02,b+k*1.735,1.0,.168,.168,Y,scene,0,round,paint,0,k*.25)
   for(const x of [-81.6,-83.3,-85.0]){box(x,-1.17,b+k*1.62,.24,.03,.3,S);tube(x,-1.10,b+k*1.62,.09,.16,.09,S)}
   if(i%3===1)for(let j=0;j<5;j++)mark(-87.5-j*3.1,b+k*2.2,1.1,.10,W)
  }
  // Chock on its chain beside a free bay, in front of the trailer wheels otherwise.
  // The lorry of WE 20 comes and goes, its chock hangs on the wall.
  const rest=longDock(i)>6&&longDock(i)
  for(const k of rest?both:[1])box(rest?-85.13:-80.62,-1.06,b+k*(rest?1.12:2.32),.42,.24,.2,Y,scene,rest?-.42:.42,round)
  box(-80.34,-.62,b+2.32,.03,.7,.03,S)
  box(-80.36,1.35,b+2.42,.12,.42,.22,D,scene,0,round)
  glow(-80.43,1.46,b+2.42,.03,.12,.12,i%4===3?0xff2a16:0x20ff72);tube(-80.43,1.24,b+2.42,.12,.02,.12,K,scene,pi/2)
  if(!longDock(i))return
  const g=group(-80.21-longDock(i),0,b)
  api.rigs?.get(i>docks.length-4?'S'+(i-docks.length+21):i<3?'W'+i:'B'+(i-4))?.push(g)
  g.add(machine('Tractor',daylight,liveries[i%liveries.length]).clone())
  for(const s of both){
   for(const x of [-3.21,-.15])wheel(g,x,s*1.01,s)
  }
  sign(['ZH','TG','SG','LU','AG','BE'][i%6]+'  ·  '+(214308+i*7919),-4.765,-.166,0,.52,.112,g,-pi/2,'#ececea','#18232c')
  shadow(-1.7,0,8.6,4.6,group(0,ground,0,g))
 })
 function wheel(parent,x,z,s,axis=0){
  const p=machine('Wheel'+s,daylight).clone()
  p.scale.set(1.64,1.79,1.79);p.rotation.order='YXZ';p.rotation.y=-pi/2+axis;p.position.set(x,-.657,z);parent.add(p)
 }
 // Linear drain between asphalt and slabs, gullies in front of the building.
 box(-104.62,ground+.004,court.mid,.34,.012,court.length-11,0x6d7171,scene,0,cube,paintMark)
 for(let z=court.from+6;z<court.to-6;z+=.5)box(-104.62,ground+.012,z,.22,.006,.19,0x191c1d)
 for(const [x,z] of [[-116.8,3.5],[-138.4,84],[-113.5,128],[-97,172],[-264.6,214],[-116,240],[-97,30]]){
  tube(x,ground+.006,z,.78,.012,.78,0x5b5f60,scene);tube(x,ground+.010,z,.62,.012,.62,0x2b2e2f,scene)
  for(let i=-2;i<=2;i++)box(x+i*.11,ground+.018,z,.028,.006,.5,0x606566)
 }

 // ---- Opposite cross-dock building with the covered access bay.
 const cladding=panelTexture(T),skin=new T.MeshStandardMaterial({map:cladding,roughness:.52,metalness:.12})
 daylight(skin)
 const wall=(from,to,y0,y1)=>{
  const g=new T.PlaneGeometry(to-from,y1-y0),uv=g.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(from+uv.getX(i)*(to-from))/8,(y0+1.196+uv.getY(i)*(y1-y0))/11)
  const m=new T.Mesh(g,skin);m.rotation.y=pi/2;m.position.set(-144.86,(y0+y1)/2,(from+to)/2);m.receiveShadow=true;scene.add(m)
 }
 for(const [a,b] of [[-34,7],[39,268]]){
  wall(a,b,-1.196,9.76)
  box(-144.70,-.86,(a+b)/2,.22,.68,b-a,0x8b8c87)
  box(-144.72,9.94,(a+b)/2,.62,.46,b-a+.3,0x34454f)
  box(-144.60,9.60,(a+b)/2,.24,.18,b-a,0x9aa6ac)
  for(let z=a+3;z<b;z+=15.2){
   tube(-144.60,4.25,z,.13,10.7,.13,S);tube(-144.60,-.35,z,.19,1.6,.19,0x50585c)
  }
  for(let z=a+6.6;z<b-(b>200?34:4);z+=10.2)crossDock(z,Math.round((z+40)/10.2))
 }
 wall(7,39,7.3,9.76);box(-144.72,9.94,23,.62,.46,32.3,0x34454f)
 for(const z of [7.35,38.65]){box(-144.7,3.0,z,.5,8.5,.7,0x34454f);for(let i=0;i<6;i++)box(-144.43,-.95+i*.4,z,.03,.4,.72,i%2?K:Y)}
 box(-144.6,7.22,23,.35,.22,31.4,Y)
 // Hazard stripes are printed on the beam, the height limit is a round traffic sign.
 const strip=blank(256,64);{const u=strip.getContext('2d');u.fillStyle='#ffd000';u.fillRect(0,0,256,64);u.fillStyle='#14171b'
  for(let i=-1;i<5;i++){u.beginPath();u.moveTo(i*64,64);u.lineTo(i*64+32,64);u.lineTo(i*64+96,0);u.lineTo(i*64+64,0);u.fill()}}
 const stripes=new T.CanvasTexture(strip);stripes.colorSpace=T.SRGBColorSpace;stripes.wrapS=T.RepeatWrapping;stripes.repeat.set(35,1);stripes.anisotropy=8
 const stripeSkin=new T.MeshStandardMaterial({map:stripes,roughness:.55});daylight(stripeSkin)
 const band=new T.Mesh(new T.PlaneGeometry(31.4,.22),stripeSkin);band.rotation.y=pi/2;band.position.set(-144.42,7.22,23);scene.add(band)
 const disc=blank(256,256);{const u=disc.getContext('2d');u.clearRect(0,0,256,256);u.fillStyle='#c4161c';u.beginPath();u.arc(128,128,126,0,7);u.fill();u.fillStyle='#f6f6f2';u.beginPath();u.arc(128,128,94,0,7);u.fill()
  u.fillStyle='#15181b';u.font='bold 62px Arial';u.textAlign='center';u.textBaseline='middle';u.fillText('4,2 m',128,132);for(const k of [-1,1]){u.beginPath();u.moveTo(128-20,128+k*82);u.lineTo(128+20,128+k*82);u.lineTo(128,128+k*50);u.fill()}}
 const limit=new T.CanvasTexture(disc);limit.colorSpace=T.SRGBColorSpace;limit.anisotropy=8
 for(const z of [6.1,39.9]){
  const m=new T.MeshStandardMaterial({map:limit,alphaTest:.5,roughness:.5});daylight(m)
  const d=new T.Mesh(new T.PlaneGeometry(.95,.95),m);d.rotation.y=pi/2;d.position.set(-144.38,3.3,z);scene.add(d)
 }
 // Through road behind the gate: portal frames, crash rail and wall lights.
 for(let z=9;z<39;z+=5){box(-182.8,3.2,z,.35,9,.35,0x4d5a63);for(const k of both)box(-164,6.95,z+k*.09,37,.32,.05,0x4d5a63)}
 for(const [z,e] of [[7,1],[39,-1]]){
  for(let x=-147;x>-177;x-=2.5)box(x,2.7,z+e*.012,.05,7.8,.024,0x6d7a82)
  for(const h of [1.6,4.2])box(-161,h,z+e*.012,31.8,.03,.024,0x74818a)
  box(-161,-.80,z+e*.09,31.8,.8,.18,0x8b8c87);box(-161,-.18,z+e*.13,31.8,.26,.10,Y)
  for(let x=-149;x>-176;x-=5){box(x,4.5,z+e*.09,1.3,.12,.16,D);glow(x,4.43,z+e*.10,1.2,.03,.11,0xffedc8)}
 }
 box(-182.7,-.35,23,.14,.32,31.5,Y);box(-182.7,-.95,23,.2,.5,31.5,0x8b8c87)
 for(let z=11.5;z<37;z+=5)glow(-182.75,3.6,z,.06,.16,1.2,0xffedc8)
 for(let i=0;i<5;i++){glow(-151-i*5,6.9,15,.24,.05,2.6,0xfff4dc);glow(-151-i*5,6.9,31,.24,.05,2.6,0xfff4dc)}
 function crossDock(z,n){
  box(-144.66,1.72,z,.22,3.44,3.0,0x9fa9ae)
  for(let i=1;i<7;i++)box(-144.54,i*.49,z,.02,.022,3.0,0x707a80)
  for(let j=-1;j<=1;j++)box(-144.53,2.2,z+j*.86,.03,.26,.58,0x1f2c36,scene,0,cube,glass)
  for(const k of both){
   box(-144.32,1.75,z+k*1.80,.72,3.95,.62,K,scene,0,round)
   box(-143.95,1.75,z+k*1.62,.03,3.4,.09,Y)
   box(-144.42,-.32,z+k*1.05,.3,.56,.32,K,scene,0,round)
   tube(-141.9,-1.03,z+k*1.62,.15,3.2,.15,Y,scene,pi/2)
  }
  box(-144.32,3.92,z,.72,.72,4.2,K,scene,0,round)
  sign(String(n).padStart(2,'0'),-144.70,5.12,z,1.35,.82,scene,pi/2,'#1e2f3d','#ffffff')
  glow(-144.62,2.5,z+2.55,.05,.16,.16,n%3?0x22ff77:0xff2a16)
  box(-144.66,2.42,z+2.55,.08,.62,.26,D)
 }
 // Office end with two glazed storeys and a canopy above the entrance.
 for(const y of [2.2,6.1]){
  box(-144.72,y,251.6,.2,2.15,22,0x2a3a45)
  for(let i=0;i<11;i++)box(-144.58,y,241.7+i*2,.08,1.95,1.86,W,scene,0,cube,glass)
 }
 box(-143.6,2.95,264.6,2.6,.16,4.4,0x34454f);for(const k of both)tube(-142.5,.87,264.6+k*2,.1,4.1,.1,S)
 box(-144.66,.85,264.6,.16,3.9,2.3,0x1f2c36,scene,0,cube,glass)
 box(-143.7,-1.08,264.6,2.2,.24,3.2,0xa5a6a1)
 sign('CROSS-DOCK   /   DISPOSITION',-144.68,8.45,250,13.5,1.05,scene,pi/2,'#1e2f3d','#ffffff')
 // Roof plant that breaks the straight parapet.
 for(const [z,l,h] of [[-22,5.6,1.9],[-7,3.2,1.5],[55,4.2,1.7],[83,7.2,2.3],[104,3.4,1.6],[131,5,1.8],[158,6.4,2.2],[187,3.2,1.5],[214,7.2,2.2],[243,4.2,1.7]]){
  box(-153,10.0+h/2,z,3.4,h,l,0xaeb6ba)
  for(let i=0;i<Math.floor(l/.5);i++)box(-151.28,10.05+h*.5,z-l/2+.3+i*.5,.04,h*.62,.34,0x5e686e)
  tube(-153,10.1+h,z,1.2,.3,1.2,D)
 }

 // ---- Semitrailers without tractor on the north parking row.
 const fold=corrugated(T,40),foldEnd=corrugated(T,8)
 const curtain=[0x2b5b8c,0xd8dad6,0x9f2b25,0xd9a520,0x3b4a52,0x2f6b52]
 function trailer(x,z,colour,name){
  // Rear doors at +z. The front rests on its landing gear.
  const L=13.6,half=L/2
  shadow(x,z,4.4,L+1.8);const lift=group(x,ground,z);shadow(0,0,3.7,L+1,lift)
  box(x,.02,z,2.50,.17,L,0x33393d)
  for(const k of both){
   box(x+k*.48,-.17,z,.14,.36,L-.5,0x272c30)
   box(x+k*1.262,1.58,z-.05,.035,2.62,L-.32,colour)
   box(x+k*1.262,.16,z,.05,.22,L,0xb4bbbe);box(x+k*1.262,2.96,z,.055,.20,L,0xb4bbbe)
   for(let j=0;j<22;j++){
    const a=z-half+.42+j*.61
    box(x+k*1.287,1.52,a,.012,2.62,.045,0x22282c);box(x+k*1.297,.30,a,.018,.12,.055,0x9aa3a8)
   }
   for(const e of both)box(x+k*1.22,1.58,z+e*(half-.05),.1,2.9,.12,0xb4bbbe)
   for(const h of [-.62,-.33])box(x+k*1.2,h,z-.5,.035,.12,4.4,0xc0c6c8)
   for(const a of [-2.55,-.55,1.4])box(x+k*1.17,-.44,z+a,.05,.6,.06,0x4a5358)
   box(x+k*.92,-.56,z-half+2.7,.13,.98,.13,0x4d565b);box(x+k*.92,-1.1,z-half+2.7,.34,.05,.3,0x4d565b)
   for(const a of [2.35,3.66,4.97]){
    const p=group(x+k*1.02,0,z+a);wheel(p,0,0,k,pi/2)
    box(x+k*1.04,-.08,z+a,.42,.035,1.14,K);box(x+k*1.04,-.32,z+a+.6,.4,.5,.03,K)
   }
   box(x+k*.62,1.52,z+half+.02,1.2,2.72,.05,0xd6d9d8)
   for(const a of [.32,.88])tube(x+k*a,1.5,z+half+.07,.032,2.62,.032,S)
   box(x+k*1.0,-.34,z+half-.06,.42,.14,.06,0x8d1a12)
   for(let j=0;j<6;j++)glow(x+k*1.29,.03,z-half+1.2+j*2.2,.012,.04,.09,0x9a5210)
   const ry=k>0?pi/2:-pi/2
   if(name==='SSI')logoPlate(x+k*1.31,1.75,z-.4,6.4,scene,ry)
   else sign(name,x+k*1.31,1.72,z-.4,7.6,1.12,scene,ry,'transparent',colour===0xd8dad6||colour===0xd9a520?'#20384a':'#f3f3ee')
  }
  box(x,3.02,z,2.55,.07,L,0xd8dad8);box(x,1.55,z-half-.03,2.5,2.95,.07,0xc9cdcd)
  box(x,-.62,z+half-.12,2.3,.13,.1,0xc0c6c8)
  for(let i=0;i<6;i++)box(x-1.0+i*.4,-.62,z+half-.06,.2,.13,.012,i%2?W:red)
 }
 const names=['SSI','ALPENFRACHT','SSI','RHEIN CARGO','SSI','NORDLINIE'],slots=[0,1,3,4,6,8]
 // West of the turning area of the annex docks, along the south fence.
 const px=-131,pz=24
 for(let i=0;i<=10;i++)mark(px-i*4.05,287.5+pz,.12,17,W)
 slots.forEach((n,i)=>trailer(px-2.02-n*4.05,289+pz+(i%3)*.35,name(i)==='SSI'?0xd8dad6:curtain[i],name(i)))
 function name(i){return names[i]}
 for(let i=0;i<10;i++){
  sign('P '+String(i+1).padStart(2,'0'),px-2.02-i*4.05,-1.183,277.7+pz,1.7,.7,scene,0,'transparent','#ece9dc',-pi/2)
  box(px-2.02-i*4.05,-1.12,297.4+pz,2.3,.15,.18,0xb7b7b0)
  box(px-2.02-i*4.05,-1.185,282.4+pz,2.6,.022,1.1,0x9d9b94)
 }
 // ---- Containers, 40 foot high cube, on the south side.
 function container(x,y,z,colour,code){
  const L=12.19,H=2.896,B=2.438
  const plate=(px,pz,w,ry,g)=>box(px,y+H/2,pz,w,H-.3,.045,colour,scene,0,g,sheet,0,ry)
  for(const k of both){
   plate(x,z+k*(B/2-.03),L-.3,k>0?0:pi,fold)
   for(const h of [.08,H-.06])box(x,y+h,z+k*(B/2-.05),L,.16,.1,colour,scene,0,cube,sheet)
   for(const e of both){
    box(x+e*(L/2-.08),y+H/2,z+k*(B/2-.08),.16,H,.16,colour,scene,0,cube,sheet)
    for(const h of [.06,H-.06])box(x+e*(L/2-.08),y+h,z+k*(B/2-.08),.19,.13,.18,0x4b4f51)
   }
   for(const a of [.32,.92])tube(x+L/2+.03,y+H/2,z+k*a,.034,H-.3,.034,0xa9b0b3)
   box(x+L/2-.02,y+H/2,z+k*.58,.05,H-.32,1.1,colour,scene,0,cube,sheet)
   for(const h of [.8,1.3])box(x+L/2+.07,y+h,z+k*.62,.03,.045,.42,0xa9b0b3)
   sign(code,x+L/2-2.4,y+2.46,z+k*(B/2+.012),2.6,.26,scene,k>0?0:pi,'transparent','#f0f0ea')
  }
  plate(x-L/2+.04,z,B-.3,-pi/2,foldEnd)
  box(x,y+H-.03,z,L-.2,.05,B-.2,colour,scene,0,cube,sheet);box(x,y+.12,z,L-.2,.12,B-.2,0x3b3d3c)
 }
 const sheet=new T.MeshStandardMaterial({roughness:.58,metalness:.18,side:T.DoubleSide})
 daylight(sheet)
 const base=sheet.onBeforeCompile
 if(!weak())sheet.onBeforeCompile=s=>{
  base(s)
  s.fragmentShader=noiseGLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 v=vec2(hallPos.x+hallPos.z*.7,hallPos.y);
   float streak=fbm(vec2(v.x*3.1,v.y*.42)),speck=fbm(v*4.7+9.);
   diffuseColor.rgb*=.70+.52*streak;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.050,.024)*(.6+speck),smoothstep(.76,.83,speck+.16*streak)*.7);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.22);`)
 }
 if(!weak())sheet.customProgramCacheKey=()=>'container'
 const paints=[0x8d2f22,0x1f4f7d,0x2f6a55,0xb5642a,0x5d676c,0x7a1f2b]
 const stack=[[-98,-37.7,2],[-98,-40.7,2],[-98,-43.7,1],[-111.6,-40.7,2],[-111.6,-43.7,2],[-125.2,-43.7,1],[-125.2,-40.7,1]]
 let id=0
 for(const [x,z,n] of stack)for(let j=0;j<n;j++)container(x,ground+.02+j*2.91,z,paints[id%6],['CHSU  627194 3','HLRU  804417 2','GESU  551860 8','TRIU  938205 1'][id++%4])
 // Empty pallets, a waste compactor and lane protection along the hedge.
 for(let a=0;a<5;a++)for(let j=0;j<12-a%3*3;j++){
  const x=-138-a*1.35,y=ground+j*.146
  for(const k of [-.36,0,.36])box(x,y+.045,-41.5+k,1.18,.09,.1,0x9b7c55)
  for(let n=-2;n<=2;n++)box(x+n*.25,y+.115,-41.5,.13,.022,.8,0xb0906a)
 }
 box(-90,-.05,304.7+pz,5.4,2.1,2.2,0x2f6a4a,scene,0,round);box(-86.4,-.35,304.7+pz,1.8,1.5,2.0,0x3c474d,scene,0,round)
 for(const [z,k] of [[court.from+5.1,1],[court.to-5.1,-1]]){
  box(-139,-.62,z,113,.31,.05,0xb9c0c3);box(-139,-.62,z+k*.05,113,.09,.05,0xa2aaae)
  for(let x=-195;x<-83;x+=2.6)box(x,-.86,z-k*.06,.1,.72,.12,0x9aa2a6)
 }
}
