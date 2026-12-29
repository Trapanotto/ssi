// Times of day. One set of uniforms is shared by every material, the sky, the
// haze and the glazing, so nothing in the picture keeps the light of another hour.
import * as T from 'three'
import {clock} from './plan.js'
const v=(x,y,z)=>new T.Vector3(x,y,z)
// solar points to the light. night: the lamps of hall and yard take over.
export const day={
 solar:{value:v(-1,.343,-.18)},night:{value:0},outBounce:{value:v(1.12,1,.72)},airTint:{value:v(.60,.70,.84)},
 sunGlow:{value:v(1,.726,.409)},paneSky:{value:v(1,1,1)},snow:{value:0},wet:{value:0},rainTime:{value:0},cabin:{value:new T.Vector4(0,0,1,0)}
}
const lampsIn=v(-.30,1,-.17),lampsWest=v(.42,1,.20),lampsEast=v(-.42,1,.20)
export const times=[
 {name:'Nachmittag',night:0,solar:v(-1,.343,-.18),sun:0xffd59b,power:7.68,ambient:.22,fog:0xa9b7c9,out:v(1.12,1,.72),air:v(.60,.70,.84),glow:v(1,.726,.409),pane:v(1,1,1),
  sky:{sun:v(-1,.343,-.18),low:v(.55,.70,.92),high:v(.115,.255,.60),glow:v(1,.70,.38),disc:1,bright:v(1.28,1.17,1.02),dark:v(.50,.565,.68),veil:v(1.03,1.03,1.04),land:1,stars:0}},
 {name:'Morgen',shift:-19980,night:0,solar:v(1,.262,.46),sun:0xffc08a,power:6.9,ambient:.22,fog:0xb9b6bf,out:v(1.02,.95,.88),air:v(.74,.71,.76),glow:v(1,.66,.36),pane:v(.95,.90,.93),
  sky:{sun:v(1,.262,.46),low:v(.74,.72,.82),high:v(.16,.27,.56),glow:v(1,.56,.32),disc:1,bright:v(1.30,1.02,.86),dark:v(.50,.48,.60),veil:v(1.10,.94,.90),land:.86,stars:0}},
 {name:'Abend',shift:14760,night:1,solar:lampsIn,sun:0xf3f4ff,power:1.0,gain:1.85,ambient:.10,fog:0x39425c,out:v(.34,.36,.46),air:v(.16,.17,.25),glow:v(.05,.05,.055),pane:v(.13,.135,.20),
  sky:{sun:v(-1,-.055,-.18),low:v(.22,.235,.34),high:v(.022,.042,.13),glow:v(1.0,.40,.16),disc:0,bright:v(.46,.29,.24),dark:v(.065,.07,.125),veil:v(.28,.21,.25),land:.14,stars:.25}},
 {name:'Nachtschicht',shift:-39780,night:1,solar:lampsIn,sun:0xf1f4ff,power:1.0,gain:1.85,ambient:.08,fog:0x10151f,out:v(.085,.095,.13),air:v(.030,.036,.052),glow:v(.045,.047,.055),pane:v(.016,.020,.032),
  sky:{sun:v(.55,.62,-.56),low:v(.030,.036,.058),high:v(.0045,.0075,.018),glow:v(.018,.021,.028),disc:.035,bright:v(.060,.066,.082),dark:v(.013,.016,.024),veil:v(.03,.034,.045),land:.030,stars:1}},
 {name:'Regen',shift:-9540,night:0,wet:1,gain:1.18,solar:v(-1,1.7,-.5),sun:0xdde6f2,power:.85,ambient:.24,fog:0x8b949d,out:v(.92,.97,1.05),air:v(.50,.55,.60),glow:v(.10,.11,.12),pane:v(.50,.535,.58),
  sky:{sun:v(-1,1.7,-.5),low:v(.50,.54,.59),high:v(.30,.34,.40),glow:v(0,0,0),disc:0,bright:v(.62,.66,.71),dark:v(.27,.30,.345),veil:v(.5,.54,.58),land:.62,stars:0,over:1}},
 {name:'Schneefall',shift:-14220,night:0,snow:1,gain:1.18,solar:v(-1,1.7,-.5),sun:0xe6eefa,power:1.05,ambient:.26,fog:0xc3cad2,out:v(.98,1.02,1.10),air:v(.74,.78,.83),glow:v(.10,.11,.12),pane:v(.62,.66,.72),
  sky:{sun:v(-1,1.7,-.5),low:v(.80,.84,.89),high:v(.60,.65,.72),glow:v(0,0,0),disc:0,bright:v(.92,.95,1.0),dark:v(.60,.64,.71),veil:v(.8,.84,.88),land:1.0,stars:0,over:1}}
]
// Lamps on the hall front and on the masts of the yard, as pools of light.
export const lampsGLSL=`
uniform vec3 solar,outBounce;uniform float night,snow,wet,rainTime;uniform vec4 cabin;
float pools(vec3 p){
 float d=abs(p.x)-80.,z=mod(p.z+10.,20.)-10.;
 float sum=1.5*pow(1.+(d-4.5)*(d-4.5)/62.+z*z/46.,-1.7)*step(0.,d+.6)*smoothstep(13.,9.,p.y);
 if(p.x<-92.)for(int i=0;i<8;i++){
  float a=i==0?-236.:i==1?-202.:i==2?-143.:i==3?-102.:i==4?-57.:i==5?-12.:i==6?27.:67.;
  for(int j=0;j<2;j++){vec2 r=p.xz-vec2(j==0?-114.18:-135.68,a);sum+=1.75*pow(1.+dot(r,r)/52.,-1.75)*smoothstep(10.2,9.4,p.y);}
 }
 return min(sum,1.7);
}
// The lamps on the hall front also graze the wall they hang on.
float wash(vec3 p){
 float d=abs(p.x)-80.,z=mod(p.z+10.,20.)-10.,drop=8.6-p.y;
 return 1.7*smoothstep(1.6,.1,abs(d))*step(0.,drop)*exp(-drop*.17)*exp(-z*z/(6.+7.*max(0.,drop)))+.5*smoothstep(3.,.0,-drop)*step(drop,0.)*smoothstep(1.6,.1,abs(d))*exp(-z*z/9.);
}
`
export function lampSide(x){return x<-80?lampsWest:x>80?lampsEast:lampsIn}
export function applyTime(t){
 clock.shift=t.shift??0;day.night.value=t.night;day.snow.value=t.snow??0;day.wet.value=t.wet??0
 if(!t.night)day.solar.value.copy(t.solar)
 day.outBounce.value.copy(t.out);day.airTint.value.copy(t.air);day.sunGlow.value.copy(t.glow);day.paneSky.value.copy(t.pane)
}

// Falling rain and snow around the viewer. The drops wrap in a box that follows the
// eye, so a few thousand are enough. Under roofs none are drawn.
export function buildWeather(){
 const scene=new T.Scene(),n=9000,g=new T.InstancedBufferGeometry(),at=new Float32Array(n*4)
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3])
 for(let i=0;i<n*4;i++){const a=Math.sin(i*12.9898+4.1)*43758.5453;at[i]=a-Math.floor(a)}
 g.setAttribute('seat',new T.InstancedBufferAttribute(at,4));g.instanceCount=n
 const u={time:{value:0},snow:day.snow,eye:{value:v(0,0,0)},wind:{value:v(1.1,0,.5)},depth:{value:null},px:{value:new T.Vector2()}}
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`attribute vec4 seat;uniform float time,snow;uniform vec3 eye,wind;varying vec2 q;varying float fade,away;
  void main(){
   vec3 size=mix(vec3(36.,16.,36.),vec3(32.,15.,32.),snow);
   float fall=mix(8.5+2.*seat.w,.85+.6*seat.w,snow);
   vec3 p=seat.xyz*size-vec3(0.,fall*time,0.)+wind*time*mix(1.2,.6+.5*seat.w,snow);
   p.xz+=snow*.35*vec2(sin(time*(.7+seat.w)+seat.x*40.),cos(time*(.6+seat.w)+seat.z*40.));
   p=mod(p-eye,size)-size*.5+eye;
   vec4 c=viewMatrix*vec4(p,1.);
   // Rain is a streak along its fall, snow a soft disc.
   vec3 along=normalize((viewMatrix*vec4(wind*1.2-vec3(0.,fall,0.),0.)).xyz);
   vec3 across=normalize(cross(along,vec3(0.,0.,1.)));
   away=-c.z;float r=.012+.016*seat.w;
   c.xyz+=mix(across*position.x*.0075+along*position.y*(.20+.12*seat.w),vec3(position.xy*2.*r,0.),snow);
   gl_Position=projectionMatrix*c;q=position.xy*2.;
   bool roofed=abs(p.x)<81.2||p.y<-1.2||(p.x<-144.&&p.y<9.);
   fade=roofed?0.:smoothstep(.5,1.6,-c.z)*(1.-smoothstep(.36,.5,length(p.xz-eye.xz)/size.x));
   if(roofed)gl_Position=vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`uniform float snow;uniform sampler2D depth;uniform vec2 px;varying vec2 q;varying float fade,away;
  void main(){float z=(.133*286.)/(286.-texture2D(depth,gl_FragCoord.xy*px).r*(286.-.133));if(z<away)discard;float a=snow>.5?smoothstep(1.,.35,length(q))*.85:(1.-abs(q.x))*(1.-q.y*q.y)*.62;vec3 c=snow>.5?vec3(.95,.965,.98):vec3(.74,.79,.84);gl_FragColor=vec4(c,a*fade);}`}))
 m.frustumCulled=false;m.renderOrder=20;m.visible=false;scene.add(m)
 return {mesh:m,scene,depth:u.depth,px:u.px,follow(eye,time){day.rainTime.value=time%600;m.visible=(day.snow.value||day.wet.value)&&Math.abs(eye.x)>62&&!(Math.abs(eye.x)<95.5&&eye.y>1.2&&eye.y<2.8);if(m.visible){g.instanceCount=day.snow.value?n:8200;u.eye.value.copy(eye);u.time.value=time%4096}}}
}
