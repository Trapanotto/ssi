// Post-processing chain. Order: scene (HDR) > motion vectors > ambient occlusion,
// sun contact shadows and haze > composition > temporal anti-aliasing >
// motion blur > bloom > exposure > film curve.
import * as T from 'three'
import {hall} from './plan.js'
import {day} from './daytime.js'

// Finer texture level than the inner picture asks for: the temporal filter resolves it.
T.ShaderChunk.map_fragment=T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -.6 )')

const NEAR=.133,FAR=286,SPREAD=1.24974
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
const buffer=(options={})=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,...options})

export function createPost({r,scene,cam,dynamic,groups,apertures,unpack,fog,calm}){
 const target=buffer({samples:4,depthBuffer:true,depthTexture:new T.DepthTexture(1,1)})
 const occlusion=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const movers=buffer({depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const flow=buffer({minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const composed=buffer(),blurred=buffer(),tileA=buffer({minFilter:T.NearestFilter,magFilter:T.NearestFilter}),tileB=buffer({minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const history=[buffer(),buffer()],light=[buffer(),buffer()],down=Array.from({length:6},()=>buffer()),up=Array.from({length:5},()=>buffer())
 const M=()=>new T.Matrix4()
 const uniforms={...day,eye:{value:cam.position},rotCam:{value:new T.Matrix3()},rgb:{value:target.texture},depth:{value:target.depthTexture},ao:{value:occlusion.texture},
  px:{value:new T.Vector2()},fine:{value:new T.Vector2()},gain:{value:1},aspect:{value:1},soften:{value:1.6},aoSteps:{value:20},hazeSteps:{value:36},contactSteps:{value:12},tick:{value:0},
  moved:{value:movers.texture},flow:{value:flow.texture},past:{value:null},lit:{value:composed.texture},tile:{value:tileB.texture},source:{value:null},wide:{value:null},
  toWorld:{value:M()},now:{value:M()},before:{value:M()},valid:{value:0},shutter:{value:0},taps:{value:9},step2:{value:new T.Vector2()},
  meter:{value:light[0].texture},speed:{value:1},bloom:{value:up[0].texture},jitter:{value:new T.Vector2()},first:{value:0},grid:{value:new T.Vector2()}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 quad.frustumCulled=false
 const plain=fragmentShader=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 uv0;uniform vec2 px;uniform float aspect,tick;uniform sampler2D depth;\nfloat distanceAt(vec2 uv){return ('+NEAR+'*'+FAR+'.)/('+FAR+'.-texture2D(depth,uv).r*('+FAR+'.-'+NEAR+'));}\nfloat luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}\n'+fragmentShader})
 const pass=fragment=>plain(`uniform vec3 eye,airTint,sunGlow;uniform mat3 rotCam;
 ${apertures}
 uniform sampler2D rgb,ao;uniform float soften;uniform int aoSteps,hazeSteps,contactSteps;
 ${unpack}vec3 viewAt(vec2 uv){return vec3((uv-.5)*vec2(aspect,1.)*${SPREAD},-1.)*distanceAt(uv);}
 `+fragment)
 const contact=pass(`
 void main(){
 // Stay on depth texel centres. A half-size buffer would sample exactly between two.
 vec2 uv=(floor(uv0/px)+.5)*px;
 vec3 p=viewAt(uv);
 vec3 a=viewAt(uv+vec2(px.x,0.))-p,b=p-viewAt(uv-vec2(px.x,0.));
 vec3 c=viewAt(uv+vec2(0.,px.y))-p,d=p-viewAt(uv-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 // The pattern moves every frame, the temporal filter averages it.
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+tick*.61803);
 float rot=6.283*grain;
 vec2 dir=vec2(cos(rot),sin(rot));float occ=0.;
 for(int j=0;j<aoSteps;j++){
  dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
  float f=(float(j)+.7)/float(aoSteps);
  vec2 shift=dir*vec2(1./aspect,1.)*(1.6*px.y+min(.22,1./-p.z)*f*f);
  vec3 v=viewAt(uv+shift)-p;
  float len=length(v);
  occ+=max(0.,dot(n,v)/max(.0001,len)-.075)*(1.-smoothstep(.0,1.45,len));
 }
 vec3 ray=rotCam*normalize(p);
 // Short march towards the sun: closes the gap under tyres, feet and cartons
 // that is smaller than a texel of the shadow map.
 vec3 sun=normalize(normalize(solar)*rotCam);float close=0.;
 if(-p.z<60.&&dot(n,sun)>.03){
  float reach=mix(.16,.85,clamp(-p.z/32.,0.,1.));
  vec3 from=p+n*(.004-.0016*p.z);
  for(int i=0;i<contactSteps;i++){
   float t=(float(i)+grain)/float(contactSteps);
   vec3 s=from+sun*reach*t;
   vec2 at=vec2(s.x/aspect,s.y)/(-s.z*${SPREAD})+.5;
   if(at.x<0.||at.x>1.||at.y<0.||at.y>1.)break;
   float behind=-s.z-distanceAt(at);
   if(behind>.004-.0008*p.z&&behind<.09-.004*p.z){close=1.-t*t;break;}
  }
  close*=sunlit(eye+ray*length(p))*smoothstep(.03,.2,dot(n,sun))*(1.-smoothstep(40.,60.,-p.z));
 }
 float phase=pow(max(0.,dot(ray,normalize(solar))),6.);
 float haze=0.,end=min(94.,length(p));
 float noise=fract(rot*1.414);
 for(int i=0;i<hazeSteps;i++){
  float d=(float(i)+noise)*end/float(hazeSteps);
  vec3 point=eye+d*ray;
  // Spread sideways: air scatters, so a single girder leaves no hard dark wedge.
  vec2 stray=fract(vec2(noise*7.13+float(i)*.618,noise*3.77+float(i)*.755))-.5;
  haze+=sunlit(point+vec3(1.2*stray.x,0.,4.4*stray.y))*mix(.045,1.,(1.-smoothstep(80.,83.,abs(point.x)))*step(${hall.from.toFixed(1)},point.z)*step(point.z,${hall.to.toFixed(1)}))*exp(-.021*d)*(1.-.61*smoothstep(16.,20.,point.y));
 }
 haze*=end/float(hazeSteps)*(.0036+.019*phase);
 gl_FragColor=vec4(1.-min(.74,occ*2.9/float(aoSteps)),min(haze,1.),close,1.);
 }`)
 const compose=pass(`
 void main(){
 vec3 col=unpack(texture2D(rgb,uv0).rgb);
 float z=distanceAt(uv0),sum=0.;vec3 air=vec3(0.);
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 q=uv0+vec2(float(j),float(k))*px*soften;
  float w=1./(1.+abs(distanceAt(q)-z)*30.);
  sum+=w;air+=w*texture2D(ao,q).rgb;
 }
 air/=sum;
 // Light bounces between bright surfaces, so their creases stay lighter.
 vec3 tint=clamp(col,0.,.85);
 vec3 open=max(vec3(air.r),((air.r*(2.04*tint-.332)-(4.795*tint-.6417))*air.r+(2.755*tint+.69))*air.r);
 col*=open*(1.-.44*air.b);
 // Aerial perspective: air between viewer and object glows towards the sun
 // and thickens near the ground outside.
 vec3 ray=rotCam*normalize(vec3((uv0-.5)*vec2(aspect,1.)*${SPREAD},-1.));
 if(z<${FAR-2}.){
  float dist=z/max(.2,-dot(normalize(vec3((uv0-.5)*vec2(aspect,1.)*${SPREAD},-1.)),vec3(0.,0.,1.)));
  vec3 at=eye+ray*dist;
  float outside=1.-step(abs(at.x),80.)*step(abs(eye.x),80.);
  float mu=max(0.,dot(ray,normalize(solar)));
  float air2=1.-exp(-pow(dist*mix(${fog},.0026,smoothstep(79.,83.,abs(eye.x))),2.));
  float low=(1.-exp(-dist*.0021*exp(-max(0.,min(at.y,eye.y))*.16)))*outside;
  col=mix(col,airTint,low*.55);
  col+=(1.-night)*vec3(1.,.72,.42)*(.30*pow(mu,5.)+.22*pow(mu,24.))*(air2+low)*outside;
 }
 col+=sunGlow*air.g;
 gl_FragColor=vec4(any(isnan(col))?vec3(0.):clamp(col,0.,64.),1.);
 }`)
 // Screen motion of every pixel: rendered for moving parts, derived from the
 // depth for everything that stands still.
 const vectors=plain(`uniform sampler2D moved;uniform mat4 toWorld,now,before;uniform float valid;
 void main(){
 vec4 m=texture2D(moved,uv0);vec2 v=m.xy;
 if(m.z<.5){
  vec4 w=toWorld*vec4(vec3(uv0,texture2D(depth,uv0).r)*2.-1.,1.);w/=w.w;
  vec4 a=now*w,b=before*w;v=(a.xy/a.w-b.xy/b.w)*.5;
 }
 gl_FragColor=vec4(v*valid,m.z,1.);
 }`)
 const temporal=plain(`uniform sampler2D lit,past,flow;uniform float valid,gain;uniform vec2 fine,jitter;
 vec3 squash(vec3 c){return c/(1.+luma(c));}
 vec3 expand(vec3 c){return c/max(1e-3,1.-luma(c));}
 vec3 ycc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}
 vec3 rgbOf(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
 // Sharp history lookup with five bilinear taps.
 vec3 recall(vec2 uv){
  vec2 p=uv/fine,c=floor(p-.5)+.5,f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
  vec2 a=(c-1.)*fine,b=(c+w2/w12)*fine,d=(c+2.)*fine;
  vec4 s=vec4(texture2D(past,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(past,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y
   +vec4(texture2D(past,b).rgb,1.)*w12.x*w12.y+vec4(texture2D(past,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(past,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y;
  return max(s.rgb/s.w,vec3(0.));
 }
 void main(){
 // The inner picture is smaller than the output by the factor gain. Its samples lie
 // half a texel plus the jitter off the grid; near ones count, and an output pixel
 // without a sample close by leans on its history until a later frame hits it.
 vec3 here=vec3(0.),broad=vec3(0.),mean=vec3(0.),square=vec3(0.),lo=vec3(9.),hi=vec3(-9.);
 float best=2.,sum=0.,all_=0.,near=9.;vec2 at=uv0,spot=uv0/px-jitter,base=floor(spot)+.5;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 texel=base+vec2(float(j),float(k)),q=texel*px,off=texel-spot;
  vec3 c=ycc(squash(texture2D(lit,q).rgb));
  float gap=dot(off,off),weight=exp(-2.3*gain*gap);
  here+=weight*c;sum+=weight;float round_=exp(-1.9*gap);broad+=round_*c;all_+=round_;near=min(near,gap);
  mean+=c;square+=c*c;lo=min(lo,c);hi=max(hi,c);
  float d=texture2D(depth,q).r;if(d<best){best=d;at=q;}
 }
 here/=sum;broad/=all_;
 mean/=9.;vec3 spread=sqrt(max(vec3(0.),square/9.-mean*mean));
 // The motion of the nearest neighbour keeps silhouettes intact.
 vec2 v=texture2D(flow,at).xy,from=uv0-v;
 float speed=length(v/px);
 vec3 old=ycc(squash(recall(from)));
 float finer=clamp(gain-1.,0.,1.);
 float width=mix(1.35+.55*finer,.85+.25*finer,clamp(speed*.12,0.,1.));
 lo=max(lo,mean-width*spread);hi=min(hi,mean+width*spread);
 vec3 centre=.5*(lo+hi),half_=.5*(hi-lo)+1e-5,shift=old-centre,unit=abs(shift/half_);
 float over=max(unit.x,max(unit.y,unit.z));
 if(over>1.)old=centre+shift/over;
 // Where the history had to be refused, the few samples of one frame would show as blocks.
 here=mix(here,broad,finer*clamp((over-1.)*.8,0.,1.));
 float fresh=mix(.065,.16,clamp(speed*.08,0.,1.))*mix(1.,2.1*exp(-1.6*gain*gain*near)+.12,finer);
 if(from.x<0.||from.x>1.||from.y<0.||from.y>1.||valid<.5){fresh=1.;here=mix(here,broad,finer);}
 gl_FragColor=vec4(expand(max(rgbOf(mix(old,here,fresh)),vec3(0.))),1.);
 }`)
 // Largest motion per tile, first along x, then along y with its neighbours.
 const longest=(axis,count)=>plain(`uniform sampler2D source;uniform vec2 step2;
 void main(){
 vec2 best=vec2(0.);float top=0.;
 for(int i=0;i<${count};i++){
  vec2 v=texture2D(source,uv0+${axis}*((float(i)+.5)/${count}.-.5)*step2).xy;float l=dot(v/px,v/px);
  if(l>top){top=l;best=v;}
 }
 gl_FragColor=vec4(best,0.,1.);
 }`)
 const across=longest('vec2(1.,0.)',16),upright=longest('vec2(0.,1.)',24)
 const smear=plain(`uniform sampler2D source,flow,tile;uniform float shutter;uniform int taps;
 void main(){
 vec3 col=texture2D(source,uv0).rgb;
 vec2 main_=vec2(0.);float top=0.;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+tick*.61803);
 for(int j=-1;j<=1;j++){vec2 v=texture2D(tile,uv0+vec2(float(j)*16.*px.x,0.)).xy;float l=dot(v/px,v/px);if(l>top){top=l;main_=v;}}
 main_*=shutter;
 // Never longer than two per cent of the picture, so aisles stay readable.
 main_*=min(1.,.02/max(1e-6,length(main_)));
 float length_=length(main_/px);
 if(length_>.75){
  float z=distanceAt(uv0),own=length(texture2D(flow,uv0).xy/px)*shutter,sum=1.;
  for(int i=0;i<taps;i++){
   float t=(float(i)+grain)/float(taps)-.5;vec2 q=uv0+main_*t;
   float zq=distanceAt(q),other=length(texture2D(flow,q).xy/px)*shutter,far=abs(t)*length_;
   float front=clamp(1.-(zq-z)/(.03*z+.02),0.,1.),back=clamp(1.-(z-zq)/(.03*z+.02),0.,1.);
   float w=front*clamp(1.+other-far,0.,1.)+back*clamp(1.+own-far,0.,1.);
   col+=w*texture2D(source,q).rgb;sum+=w;
  }
  col/=sum;
 }
 gl_FragColor=vec4(col,1.);
 }`)
 const shrink=plain(`uniform sampler2D source;uniform vec2 step2;uniform float first;
 vec3 tap(float x,float y){return min(texture2D(source,uv0+vec2(x,y)*step2).rgb,vec3(24.));}
 void main(){
 vec3 a=tap(-2.,2.),b=tap(0.,2.),c=tap(2.,2.),d=tap(-2.,0.),e=tap(0.,0.),f=tap(2.,0.),g=tap(-2.,-2.),h=tap(0.,-2.),i=tap(2.,-2.),j=tap(-1.,1.),k=tap(1.,1.),l=tap(-1.,-1.),m=tap(1.,-1.);
 if(first>.5){
  // Weighting by brightness stops single bright pixels from flickering.
  vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25;
  float w0=.5/(1.+luma(q0)),w1=.125/(1.+luma(q1)),w2=.125/(1.+luma(q2)),w3=.125/(1.+luma(q3)),w4=.125/(1.+luma(q4));
  gl_FragColor=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.);
 }else gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);
 }`)
 const grow=plain(`uniform sampler2D source,wide;uniform vec2 step2;
 vec3 tap(float x,float y){return texture2D(wide,uv0+vec2(x,y)*step2).rgb;}
 void main(){
 vec3 soft=(tap(0.,0.)*4.+(tap(1.,0.)+tap(-1.,0.)+tap(0.,1.)+tap(0.,-1.))*2.+tap(1.,1.)+tap(-1.,1.)+tap(1.,-1.)+tap(-1.,-1.))/16.;
 gl_FragColor=vec4(mix(texture2D(source,uv0).rgb,soft,.62),1.);
 }`)
 // Centre-weighted light meter that adapts like an eye, within narrow limits.
 const measure=plain(`uniform sampler2D source,meter;uniform float speed;
 void main(){
 float sum=0.,weight=0.;
 for(int j=0;j<9;j++)for(int k=0;k<7;k++){
  vec2 q=(vec2(float(j),float(k))+.5)/vec2(9.,7.);float w=1.-1.1*dot(q-.5,q-.5);
  sum+=w*log(max(.004,luma(texture2D(source,q).rgb)));weight+=w;
 }
 float now=exp(sum/weight),old=texture2D(meter,vec2(.5)).r;
 gl_FragColor=vec4(old>0.?mix(old,now,speed):now,0.,0.,1.);
 }`)
 const finish=plain(`uniform sampler2D source,bloom,meter;uniform vec2 fine;uniform float gain;
 // Film curve after the ACES reference transform (fit by Stephen Hill).
 vec3 film(vec3 c){
  c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;
  c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 }
 void main(){
 vec3 col=texture2D(source,uv0).rgb;
 // Contrast-adaptive sharpening gives back what temporal filtering softens.
 vec3 n=texture2D(source,uv0+vec2(0.,fine.y)).rgb,s=texture2D(source,uv0-vec2(0.,fine.y)).rgb,e=texture2D(source,uv0+vec2(fine.x,0.)).rgb,w=texture2D(source,uv0-vec2(fine.x,0.)).rgb;
 vec3 lo=min(col,min(min(n,s),min(e,w))),hi=max(col,max(max(n,s),max(e,w)));
 float amount=(.17+.05*clamp(gain-1.,0.,1.))*sqrt(clamp(min(luma(lo),1.)/max(.02,luma(hi)),0.,1.));
 col=clamp(col+(4.*col-n-s-e-w)*amount,lo*.92,hi*1.06);
 col=mix(col,texture2D(bloom,uv0).rgb,.052);
 float key=texture2D(meter,vec2(.5)).r;
 col*=clamp(pow(.40/max(key,.01),.42),.70,1.42);
 vec2 l=uv0-.5;
 col*=vec3(1.022,1.004,.992)*1.30*(1.-.38*dot(l,l));
 float light=luma(col);
 col=film(col);
 // Slightly cool shadows, protected colour in the brand yellow.
 col=mix(vec3(luma(col)),col,1.06);
 col+=vec3(.0015,.0035,.0075)*(1.-smoothstep(.0,.25,light));
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy+tick*5.588,vec2(.06711,.00584))))-.5;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 #include <colorspace_fragment>
 // Dither against banding, in display steps: about one of 255 at every brightness.
 gl_FragColor.rgb+=noise*.0075;
 }`)
 function run(material,to){quad.material=material;r.setRenderTarget(to);r.render(quad,ortho)}

 // ---- Motion vectors of moving parts -------------------------------------
 const stage=new T.Scene();stage.matrixWorldAutoUpdate=false
 const velocityUniforms={now:uniforms.now,before:uniforms.before,depth:uniforms.depth,px:uniforms.px}
 const velocity=kind=>new T.ShaderMaterial({uniforms:{...velocityUniforms,previous:{value:M()},bonesBefore:{value:null}},side:T.DoubleSide,
  vertexShader:(kind==='instanced'?'attribute mat4 instancePast;':'uniform mat4 previous;')+`uniform mat4 now,before;varying vec4 a,b;
  #include <skinning_pars_vertex>
  ${kind==='skinned'?`uniform highp sampler2D bonesBefore;
  mat4 pastBone(float i){int size=textureSize(bonesBefore,0).x,j=int(i)*4,x=j%size,y=j/size;
   return mat4(texelFetch(bonesBefore,ivec2(x,y),0),texelFetch(bonesBefore,ivec2(x+1,y),0),texelFetch(bonesBefore,ivec2(x+2,y),0),texelFetch(bonesBefore,ivec2(x+3,y),0));}`:''}
  void main(){
   vec4 here=vec4(position,1.),there=here;
   ${kind==='instanced'?'here=instanceMatrix*here;there=instancePast*there;':kind==='skinned'?`
   #include <skinbase_vertex>
   vec4 bound=bindMatrix*here;
   here=modelMatrix*(bindMatrixInverse*(boneMatX*bound*skinWeight.x+boneMatY*bound*skinWeight.y+boneMatZ*bound*skinWeight.z+boneMatW*bound*skinWeight.w));
   there=pastBone(skinIndex.x)*bound*skinWeight.x+pastBone(skinIndex.y)*bound*skinWeight.y+pastBone(skinIndex.z)*bound*skinWeight.z+pastBone(skinIndex.w)*bound*skinWeight.w;`:'here=modelMatrix*here;there=previous*there;'}
   a=now*here;b=before*there;gl_Position=projectionMatrix*viewMatrix*here;
  }`,
  fragmentShader:`varying vec4 a,b;uniform sampler2D depth;uniform vec2 px;
  float far(float d){return ${NEAR*FAR}/(${FAR}.-d*(${FAR}.-${NEAR}));}
  void main(){
   float seen=far(texture2D(depth,gl_FragCoord.xy*px).r),own=far(gl_FragCoord.z);
   if(own>seen*1.012+.02)discard;
   gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,1.,1.);
  }`})
 const crowd=velocity('instanced'),rigid=velocity('rigid'),twins=[],loose=[],people=[]
 let ready=false
 function prepare(){
  ready=true
  for(const d of dynamic){
   if(d.mesh.material.transparent)continue
   const total=d.runs.color.length/3,g=new T.BufferGeometry(),source=d.mesh.geometry
   g.setAttribute('position',source.attributes.position);g.setIndex(source.index)
   const past=new T.InstancedBufferAttribute(new Float32Array(total*16),16);past.setUsage(T.DynamicDrawUsage)
   g.setAttribute('instancePast',past)
   const twin=new T.InstancedMesh(g,crowd,total)
   twin.instanceMatrix.setUsage(T.DynamicDrawUsage);twin.frustumCulled=false;twin.visible=false
   stage.add(twin);twins.push({d,twin,past})
  }
  scene.traverse(o=>{
   if(o.isSkinnedMesh){
    const s=o.skeleton,twin=new T.SkinnedMesh(o.geometry,velocity('skinned'))
    // Without a ball of its own the library works one out from every posed vertex, just to sort.
    twin.bind(s,o.bindMatrix);twin.boundingSphere=o.boundingSphere;twin.frustumCulled=twin.visible=false;twin.matrixAutoUpdate=false
    people.push({o,twin,s});stage.add(twin)
   }else if(o.isMesh&&!o.isInstancedMesh&&o.parent!==scene&&!o.material.isShaderMaterial&&!o.material.transparent&&!o.material.polygonOffset){
    // Lettering and screens lie flat on a part that draws its own motion.
    loose.push({o,twin:null,version:-1,was:M()})
   }
  })
 }
 const pastBones=new WeakMap(),at=new T.Vector3(),seen=new T.Frustum(),sight=new T.Matrix4(),body=new T.Sphere(new T.Vector3(),1.5)
 const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
 // Affine product of one parent, starting at k, with n local matrices.
 function multiply(a,k,b,i,out,o,n){
  const a0=a[k],a1=a[k+1],a2=a[k+2],a4=a[k+4],a5=a[k+5],a6=a[k+6],a8=a[k+8],a9=a[k+9],a10=a[k+10],a12=a[k+12],a13=a[k+13],a14=a[k+14]
  for(const end=i+n*16;i<end;i+=4,o+=4){
   const x=b[i],y=b[i+1],z=b[i+2],w=b[i+3]
   out[o]=a0*x+a4*y+a8*z+a12*w;out[o+1]=a1*x+a5*y+a9*z+a13*w;out[o+2]=a2*x+a6*y+a10*z+a14*w;out[o+3]=w
  }
 }
 function collect(reach){
  if(!ready)prepare()
  let any=0
  const eye=cam.position,fine=target.height*.8/.25
  // Less than a quarter of a pixel is no motion the filter could lose.
  const creeps=(a,b,i,size,x,y,z)=>{
   let turn=0;for(let k=0;k<11;k++)turn+=Math.abs(a[i+k]-b[i+k])
   const go=Math.abs(a[i+12]-b[i+12])+Math.abs(a[i+13]-b[i+13])+Math.abs(a[i+14]-b[i+14])+turn*size
   return (go*fine)**2<x*x+y*y+z*z
  }
  for(const {d,twin,past} of twins){
   let count=0
   const {slot,size,first,at:place,local}=d.runs,{now,past:before,moved,reach:bulk,part}=groups,tick=groups.tick-1
   for(let j=0,{order,live}=d.runs;j<live;j++){
    const i=order[j],k=slot[i],a=k*16
    if(moved[k]!==tick)continue
    if(Math.abs(now[a+12]-before[a+12])+Math.abs(now[a+13]-before[a+13])+Math.abs(now[a+14]-before[a+14])>2||(now[a+12]-eye.x)**2+(now[a+14]-eye.z)**2>reach||creeps(now,before,a,bulk[k],now[a+12]-eye.x,now[a+13]-eye.y,now[a+14]-eye.z))continue
    // Where two pictures share one step, each shows half of it.
    const mid=part?groups.group(k):null,to=part===2?mid:now,from=part===1?mid:before
    multiply(to,part===2?0:a,local,first[i]*16,twin.instanceMatrix.array,count*16,size[i]);multiply(from,part===1?0:a,local,first[i]*16,past.array,count*16,size[i]);count+=size[i]
   }
   twin.count=count;twin.visible=count>0
   if(count){
    any++
    for(const a of [twin.instanceMatrix,past]){a.clearUpdateRanges();a.addUpdateRange(0,count*16);a.needsUpdate=true}
   }
  }
  for(const e of loose){
   const o=e.o;if(e.twin)e.twin.visible=false
   if(e.version===o.version)continue
   if(e.version>=0){
    at.setFromMatrixPosition(o.matrixWorld)
    const jump=Math.abs(at.x-e.was.elements[12])+Math.abs(at.y-e.was.elements[13])+Math.abs(at.z-e.was.elements[14])
    if(jump<2&&at.distanceToSquared(eye)<reach&&shown(o)){
     if(!e.twin){
      const twin=e.twin=new T.Mesh(o.geometry,rigid);twin.matrixAutoUpdate=false;twin.frustumCulled=o.frustumCulled
      twin.before=M();twin.onBeforeRender=()=>{rigid.uniforms.previous.value.copy(twin.before);rigid.uniformsNeedUpdate=true};stage.add(twin)
     }
     e.twin.visible=true;e.twin.geometry=o.geometry;e.twin.matrixWorld.copy(o.matrixWorld);e.twin.before.copy(e.was);any++
    }
   }
   e.next=true
  }
  seen.setFromProjectionMatrix(sight.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const {o,twin,s} of people){
   twin.visible=o.visible&&o.material.visible!==false&&!!s.boneTexture&&at.setFromMatrixPosition(o.matrixWorld).distanceToSquared(eye)<2000&&shown(o)
   if(twin.visible){body.center.copy(at);body.center.y+=.9;twin.visible=seen.intersectsSphere(body)}
   if(!twin.visible)continue
   s.close=stamp
   const old=pastBones.get(s)
   if(!old){twin.visible=false;continue}
   if(old.age!==stamp-1){twin.visible=false;continue}
   twin.matrixWorld.copy(o.matrixWorld);twin.bindMatrixInverse.copy(o.bindMatrixInverse);twin.material.uniforms.bonesBefore.value=old.texture;any++
  }
  return any
 }
 let stamp=0
 // Bones are stored in world space, because the worker as a whole may walk too.
 function remember(){
  for(const e of loose)if(e.next){e.next=false;e.version=e.o.version;e.was.copy(e.o.matrixWorld)}
  const done=new Set()
  for(const {o,s} of people){
   // Only who may be asked about in the next picture.
   if(s.close!==stamp||done.has(s)||!o.visible||!s.boneTexture)continue;done.add(s)
   let old=pastBones.get(s)
   if(!old){
    const {width,height}=s.boneTexture.image,texture=new T.DataTexture(new Float32Array(width*height*4),width,height,T.RGBAFormat,T.FloatType)
    pastBones.set(s,old={texture,age:-1})
   }
   // 'there' skips the model matrix: fold it into the stored bones.
   toWorld.multiplyMatrices(o.matrixWorld,o.bindMatrixInverse)
   const from=s.boneMatrices,out=old.texture.image.data,m=toWorld.elements
   for(let i=0;i<s.bones.length*16;i+=4){
    const x=from[i],y=from[i+1],z=from[i+2],w=from[i+3]
    out[i]=m[0]*x+m[4]*y+m[8]*z+m[12]*w;out[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13]*w;out[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14]*w;out[i+3]=w
   }
   old.texture.needsUpdate=true;old.age=stamp
  }
 }
 const toWorld=M(),clean=M(),view=M(),lastEye=new T.Vector3(1e6,0,0),lastTurn=new T.Quaternion(),turn=new T.Quaternion()
 let level={blur:9,bloom:6,contact:12},index=0,phases=16
 return {uniforms,target,occlusion,
  // Hands every pass to the driver at once, so it can compile them in parallel.
  compile(blur=true,people=true){
   const set=new T.Scene()
   // Levels without motion blur do without its three passes.
   for(const m of [contact,compose,vectors,temporal,...blur?[across,upright,smear]:[],shrink,grow,measure])set.add(new T.Mesh(quad.geometry,m))
   set.add(new T.InstancedMesh(quad.geometry,crowd,1),new T.Mesh(quad.geometry,rigid));if(people)set.add(new T.SkinnedMesh(quad.geometry,velocity('skinned')))
   r.setRenderTarget(composed);r.compile(set,ortho)
   set.clear();set.add(new T.Mesh(quad.geometry,finish));r.setRenderTarget(null);r.compile(set,ortho)
  },
  // The same passes one by one, to start each program before the first picture.
  rehearse(){
   const trial=new T.Mesh(quad.geometry,rigid)
   const u=uniforms,from=(m,source,to)=>()=>{u.source.value=source.texture;run(m,to)}
   const twin=pick=>()=>{if(!ready)prepare();const t=pick();if(!t)return;const n=t.count;t.visible=true;if(t.isInstancedMesh)t.count=1;r.setRenderTarget(movers);r.render(stage,cam);t.visible=false;if(t.isInstancedMesh)t.count=n}
   return [twin(()=>twins[0]?.twin),twin(()=>people[0]?.twin),()=>{stage.add(trial);r.setRenderTarget(movers);r.render(stage,cam);stage.remove(trial)},()=>run(contact,occlusion),()=>run(compose,composed),()=>run(vectors,flow),()=>{u.past.value=history[0].texture;run(temporal,history[1])},
    ...level.blur?[from(across,flow,tileA),from(upright,tileA,tileB),from(smear,composed,blurred)]:[],from(shrink,composed,down[0]),()=>{u.wide.value=down[1].texture;from(grow,down[0],up[0])()},()=>{u.meter.value=light[0].texture;from(measure,down[0],light[1])()},()=>{u.bloom.value=up[0].texture;from(finish,composed,null)()},()=>this.reset()]
  },
  reset(){uniforms.valid.value=0;lastEye.x=1e6},
  resize(w,h,next,W=w,H=h){
   level=next
   uniforms.fine.value.set(1/W,1/H);uniforms.gain.value=W/w;phases=Math.min(64,Math.round(16*Math.max(1,(W/w)**2)))
   uniforms.px.value.set(1/w,1/h);uniforms.aspect.value=cam.aspect
   for(const t of [target,movers,flow,composed])t.setSize(w,h)
   for(const t of [blurred,...history])t.setSize(W,H)
   occlusion.setSize(Math.round(w*level.occlusion),Math.round(h*level.occlusion))
   tileA.setSize(Math.ceil(w/16),h);tileB.setSize(Math.ceil(w/16),Math.ceil(h/16))
   let a=W,b=H
   down.forEach((t,i)=>{a=Math.max(2,Math.ceil(a/2));b=Math.max(2,Math.ceil(b/2));t.setSize(a,b);up[i]?.setSize(a,b)})
   uniforms.aoSteps.value=level.ao;uniforms.hazeSteps.value=level.haze;uniforms.contactSteps.value=level.contact;uniforms.taps.value=Math.max(1,level.blur)
   uniforms.soften.value=1.15/level.occlusion
   this.reset()
  },
  render(dt=1/60){
   const {width:w,height:h}=target,u=uniforms
   stamp++;index=index%phases+1;u.tick.value=stamp%64
   u.rotCam.value.setFromMatrix4(cam.matrixWorld)
   // A jump to another place must not drag the old picture along.
   cam.getWorldQuaternion(turn)
   const cut=lastEye.distanceToSquared(cam.position)>6||Math.abs(turn.dot(lastTurn))<.92
   lastEye.copy(cam.position);lastTurn.copy(turn)
   clean.copy(cam.projectionMatrix)
   view.copy(cam.matrixWorld).invert()
   u.before.value.copy(u.now.value);u.now.value.multiplyMatrices(clean,view)
   u.valid.value=cut?0:1
   const jx=halton(index,2)-.5,jy=halton(index,3)-.5
   u.jitter.value.set(jx,jy)
   cam.projectionMatrix.elements[8]+=2*jx/w;cam.projectionMatrix.elements[9]+=2*jy/h
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   u.toWorld.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
   r.setRenderTarget(target);r.render(scene,cam)
   let busy=0
   // Every level needs the vectors of moving parts: without them the filter would throw
   // away what it has gathered of a vehicle and show the coarse inner picture instead.
   busy=collect(level.blur?4900:1200);const auto=r.shadowMap.autoUpdate
   r.setRenderTarget(movers);r.shadowMap.autoUpdate=false
   if(cut)for(const c of stage.children)c.visible=false
   r.render(stage,cam)
   r.shadowMap.autoUpdate=auto
   remember()
   cam.projectionMatrix.copy(clean);cam.projectionMatrixInverse.copy(clean).invert()
   run(contact,occlusion);run(compose,composed);run(vectors,flow)
   u.past.value=history[0].texture;run(temporal,history[1]);history.reverse()
   let picture=history[0]
   // Exposure time 1/110 s, independent of the frame rate.
   u.shutter.value=calm?0:Math.min(.6,1/110/Math.max(.004,dt))
   if(level.blur&&u.shutter.value&&!cut){
    u.source.value=flow.texture;u.step2.value.set(1/tileA.width,0);run(across,tileA)
    u.source.value=tileA.texture;u.step2.value.set(0,3/tileB.height);run(upright,tileB)
    u.source.value=picture.texture;run(smear,blurred);picture=blurred
   }
   let from=picture;const n=level.bloom
   for(let i=0;i<n;i++){
    u.source.value=from.texture;u.step2.value.set(1/from.width,1/from.height);u.first.value=i?0:1
    run(shrink,down[i]);from=down[i]
   }
   for(let i=n-2;i>=0;i--){
    u.source.value=down[i].texture;u.wide.value=from.texture;u.step2.value.set(1/from.width,1/from.height)
    run(grow,up[i]);from=up[i]
   }
   u.source.value=down[Math.min(n-1,4)].texture;u.meter.value=light[0].texture;u.speed.value=cut?1:1-Math.exp(-dt*1.6)
   run(measure,light[1]);light.reverse()
   u.source.value=picture.texture;u.bloom.value=from.texture;u.meter.value=light[0].texture
   run(finish,null)
   // Rain and snow go on top: the temporal filter would wipe out such small, fast things.
   if(this.veil?.mesh.visible){const auto=r.autoClear,sh=r.shadowMap.needsUpdate;r.autoClear=false;this.veil.depth.value=target.depthTexture;this.veil.px.value.copy(u.fine.value);r.render(this.veil.scene,cam);r.autoClear=auto;r.shadowMap.needsUpdate=sh}
   return busy
  }}
}
