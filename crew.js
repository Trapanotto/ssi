import * as T from 'three'
import data from './studio/crew.json'
import logo from './logo.json'
import {fit,weak} from './quality.js'
import {attach,unpack,later,hollow} from './parcel.js'

// Coordinates are exported from the bind pose of the editable Blender armatures.
// Share geometry and textures across the shift. Each worker owns their skeleton.
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const bitmaps=new Map(),library=new Map()
function bitmap(name){
 if(bitmaps.has(name))return bitmaps.get(name)
 const t=new T.Texture()
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.flipY=true
 attach(t,data.images[name],/suit/.test(name)?1024:/skin/.test(name)?512:256)
 bitmaps.set(name,t)
 return t
}
// The shift is not in uniform. Every person gets a combination of their own; body and
// face come from four scans, clothes, hair, build and headgear from this wardrobe.
const shirts=[0x35485f,0x3b3f45,0x6d2a2c,0x8e9599,0x2c4a3c,0x23344f,0xb9bcb8,0x5a4636,0x4d6b86,0x26282c]
const trouserTones=[0x43474d,0x2b313c,0x6a6250,0x55585a,0x2a2b2d,0x3f4a5c]
const offices=[0xaebccf,0xc9cbcc,0x43536b,0xb8a0a0,0xdcd8cc,0x7e95a8,0x5c5f66]
const hairs=[0xffffff,0xc9a27a,0x6f5a4c,0xffd9a0,0xb0aeac,0x8a5638]
export function wardrobe(n){
 const at=(list,step,off=0)=>list[(n*step+off)%list.length]
 return {shirt:at(shirts,3),trousers:at(trouserTones,5,1),office:at(offices,3),hair:at(hairs,5,n>>2),vest:n%5===1||n%5===3?0xffff:0,
  sleeve:n%3===1||n%7===3?1:0,skin:[1,.93,1.05,.97,.88][n*2%5],build:[1,1.022,.985,1.012,.974,1.03][n*5%6],head:['helmet','cap','beanie','bare','helmet','bump','cap','bare'][n*3%8],glasses:n%4===2||n%9===5,ears:n%6===4}
}
// Counts the pictures. The renderer asks for the bones once in every pass, they move only from one picture to the next.
export const reel={at:0}
const plain=new Q(),one=new V(1,1,1),grown=new V(),up=new V(0,1,0),forward=new V(0,0,-1)
const normal=v=>v.clone().normalize(),delta=(a,b)=>b.clone().sub(a)
const frame=(z,y)=>{
 const a=normal(z),b=normal(y.clone().cross(a))
 return new Q().setFromRotationMatrix(new M().makeBasis(b,a.clone().cross(b),a))
}
// Print on the back of the vest. Drawn once from the vector logo.
let print
function backPrint(){
 if(print)return print
 const c=document.createElement('canvas');c.width=512;c.height=112
 const u=c.getContext('2d');u.fillStyle='#fff';u.fillRect(0,0,512,112);u.scale(512/198.43,112/42.43);u.fillStyle='#000'
 for(const [,path] of logo)u.fill(new Path2D(path),'evenodd')
 print=new T.CanvasTexture(c);print.anisotropy=8
 return print
}
// Weak devices leave out the creases: they are finer than their pixels.
const flatFolds=`
float ch(vec3 p){return .5;}float cn(vec3 p){return .5;}float crease(vec3 p){return 0.;}vec3 emboss(vec3 n,float h,vec3 eye,float face){return n;}
`
const folds=()=>weak()?flatFolds:wrinkles,wrinkles=`
float ch(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Creases run diagonally from the joints, never as isotropic lumps.
float crease(vec3 p){
 vec3 q=vec3(p.x*9.+p.y*5.,p.y*15.-abs(p.x)*9.,p.z*9.);
 float a=1.-abs(2.*cn(q+2.*cn(p*5.))-1.),b=1.-abs(2.*cn(q*2.1+7.)-1.);
 return a*a*.7+b*b*.3;}
vec3 emboss(vec3 n,float h,vec3 eye,float face){
 vec3 sx=dFdx(eye),sy=dFdy(eye),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*face;
 vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
`
// The cell of a point as one number, up to 3 m from the origin.
const place=(p,i,cell)=>((Math.round(p.getX(i)/cell)+32768)*65536+Math.round(p.getY(i)/cell)+32768)*65536+Math.round(p.getZ(i)/cell)+32768
// The base garment is a pair of dungarees over a T-shirt. Keep trousers and shirt,
// drop bib, straps and buckles, which would otherwise poke through the vest.
// The office shows a little less of the trousers' upper edge, everything else is the same.
function tailor(g,h){
 const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,low=h[1].y,span=h[21].y-low
 const root=Array.from({length:p.count},(_,i)=>i),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},seen=new Map()
 for(let i=0;i<p.count;i++){
  const k=place(p,i,1e-4)
  if(seen.has(k))root[find(i)]=find(seen.get(k));else seen.set(k,i)
 }
 for(let i=0;i<ix.length;i+=3){root[find(ix[i])]=find(ix[i+1]);root[find(ix[i+2])]=find(ix[i+1])}
 const size=new Map();for(let i=0;i<p.count;i++)size.set(find(i),(size.get(find(i))||0)+1)
 const [trousers,shirt]=[...size].sort((a,b)=>b[1]-a[1]).map(e=>e[0])
 const kind=Uint8Array.from({length:p.count},(_,i)=>find(i)===trousers?1:find(i)===shirt?2:0)
 const level=i=>(p.getY(i)-low)/span,hall=[],office=[]
 for(let i=0;i<ix.length;i+=3){
  const t=[ix[i],ix[i+1],ix[i+2]],k=kind[t[0]]
  if(k===2||k===1&&Math.max(...t.map(level))<.40){hall.push(...t);office.push(...t)}
  else if(k===1&&t.every(v=>level(v)<(p.getZ(v)<h[11].z?.64:.72)&&Math.abs(p.getX(v))<.12))hall.push(...t)
 }
 // The waistband slips under the shirt.
 for(let i=0;i<p.count;i++)if(kind[i]===1){
  const l=level(i),d=.016*T.MathUtils.smoothstep(l,.17,.29)-.009*T.MathUtils.smoothstep(l,.30,.36)
  p.setXYZ(i,p.getX(i)-n.getX(i)*d,p.getY(i),p.getZ(i)-n.getZ(i)*d)
 }
 g.userData.kind=kind;g.userData.cuts={hall,office}
}
const scaled=(a,by)=>{const f=new Float32Array(a.length);for(let i=0;i<f.length;i++)f[i]=a[i]/by;return f}
function model(which,day,outfit='hall'){
 const office=outfit==='office',key=which+(office?4:0)
 if(library.has(key))return library.get(key)
 const source=data.variants[which]
 const h=source.head.map(v=>new V(...v)),tail=source.tail.map(v=>new V(...v))
 const size=[1.005,1.128,.976,1.071][which]
 const beard=source.meshes.find(part=>part.name.startsWith('beard')),whiskers=beard&&unpack(beard.p,Int16Array)
 // The other outfit of the same person: only the trousers are cut differently and the gloves are missing.
 const twin=library.get((key+4)%8)?.meshes
 const meshes=source.meshes.filter(part=>part!==beard).map(part=>{
   const own=twin?.find(m=>m.name===part.name).g,suit=part.name==='male_worksuit01',skin=part.name==='skin',g=own&&!suit&&!skin?own:new T.BufferGeometry()
   const stand=()=>g.setAttribute('position',new T.BufferAttribute(scaled(unpack(part.p,Int16Array),15000),3))
   if(own&&own!==g){for(const k in own.attributes)g.setAttribute(k,own.attributes[k]);g.setIndex(own.index);g.userData=own.userData;if(skin)stand()}
   if(!own){
   stand()
   g.setAttribute('normal',new T.BufferAttribute(unpack(part.n,Int8Array),3,true))
   g.setAttribute('uv',new T.Float16BufferAttribute(unpack(part.uv,Uint16Array),2))
   g.setAttribute('skinIndex',new T.BufferAttribute(unpack(part.j,Uint8Array),4))
   g.setAttribute('skinWeight',new T.BufferAttribute(scaled(unpack(part.w,Uint8Array),255),4))
   g.setIndex(new T.BufferAttribute(unpack(part.i,Uint16Array),1))
   if(suit)tailor(g,h)
   }
   if(suit)g.setIndex(g.userData.cuts[office?'office':'hall'])
   if(skin){
     const p=g.attributes.position,n=g.attributes.normal
     // Work gloves have thickness: a padded shell with a cuff, not painted skin.
     if(!office)for(let i=0;i<p.count;i++){
       const y=p.getY(i),z=p.getZ(i),mask=((y-h[17].y)*.49+(z-h[17].z)*.62)*-.55+Math.abs(p.getX(i))-(Math.abs(h[17].x)-.085)
       if(mask<.034)continue
       const cuff=.0022*(1-T.MathUtils.smoothstep(mask,.05,.064)),d=(.0021*T.MathUtils.smoothstep(mask,.034,.044)+cuff)/size
       p.setXYZ(i,p.getX(i)+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d)
     }
     // Beard growth is shaded into the skin where the hair cards used to stand.
     // Only hair within 15 mm matters, so the hairs are sorted into cells of that size.
     if(!own){
     const stubble=new Float32Array(p.count)
     if(beard){
      const cells=new Map(),cell=v=>Math.floor(v/.015),name=(a,b,c)=>(a+512)*1048576+(b+512)*1024+c+512
      for(let k=0;k<whiskers.length;k+=6){
       const x=whiskers[k]/15000,y=whiskers[k+1]/15000,z=whiskers[k+2]/15000,id=name(cell(x),cell(y),cell(z))
       if(!cells.has(id))cells.set(id,[]);cells.get(id).push(x,y,z)
      }
      for(let i=0;i<p.count;i++){
       const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<h[21].y-.02||y>h[21].y+.17)continue
       let best=1
       for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){
        const list=cells.get(name(cell(x)+a,cell(y)+b,cell(z)+c));if(!list)continue
        for(let k=0;k<list.length;k+=3)best=Math.min(best,(x-list[k])**2+(y-list[k+1])**2+(z-list[k+2])**2)
       }
       stubble[i]=1-T.MathUtils.smoothstep(Math.sqrt(best),.003,.015)
      }
     }
     g.setAttribute('stubble',new T.BufferAttribute(stubble,1))
     }
   }
   const m=new T.MeshStandardMaterial({map:bitmap(part.tex),roughness:part.name==='skin'?.66:.81,alphaTest:part.alpha?.32:0,alphaToCoverage:!!part.alpha,
     side:part.alpha||part.name==='male_worksuit01'?T.DoubleSide:T.FrontSide})
   day(m)
   if(part.name==='skin'||part.name==='male_worksuit01'){
     // The measures of the four bodies are values, so everybody shares one program per garment.
     const prior=m.onBeforeCompile,arm=Math.abs(h[15].x),fit={office:{value:office?1:0},padded:{value:0},hip:{value:new T.Vector2(h[1].y,h[21].y-h[1].y)},wrist:{value:new T.Vector4(h[17].y,h[17].z,Math.abs(h[17].x)-.085,arm)}}
     m.onBeforeCompile=shader=>{
       prior(shader);Object.assign(shader.uniforms,fit)
       const hairy=part.name==='skin'
       shader.vertexShader='varying vec3 restPoint;\n'+(hairy?'attribute float stubble;varying float growth;uniform float longSleeve;uniform vec4 wrist;\n':'')+'uniform float padded;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;'+(hairy?'growth=stubble;transformed+=normalize(normal)*longSleeve*mix(.0055,.017,padded)*smoothstep(wrist.w-.03,wrist.w,abs(position.x))*(1.-smoothstep(.012,.028,dot(position-vec3(0.,wrist.xy),vec3(0.,.49,.62))*-.55+(abs(position.x)-wrist.z)));':'if(padded>0.)transformed+=normalize(normal)*.020*smoothstep(.05,.16,position.y);'))
       shader.fragmentShader=(hairy?'varying float growth;float sleeveAt=0.;\n':'')+'uniform vec3 shirtTone,trouserTone;uniform float longSleeve,gloved,office;uniform vec2 hip;uniform vec4 wrist;\n'+shader.fragmentShader
       shader.fragmentShader='varying vec3 restPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          float sx=abs(restPoint.x), y=restPoint.y;
          float level=(y-hip.x)/hip.y;
          float luma=dot(diffuseColor.rgb,vec3(.25,.61,.14));
          ${part.name==='skin'?`
            float glove=smoothstep(.038,.041, dot(restPoint.xyz-vec3(0.,wrist.xy),vec3(0.,.49,.62))*-.55+(sx-wrist.z))*gloved;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.043,.056)*(.66+luma),glove);
              float knit=sin(restPoint.y*3400.)*sin((restPoint.x+restPoint.z)*3400.)*(1.-smoothstep(.4,1.5,fwidth(restPoint.y)*3400.));
              diffuseColor.rgb*=1.+.22*knit*glove;
            float cloth=longSleeve*smoothstep(wrist.w-.02,wrist.w,sx)*(1.-smoothstep(.026,.029,dot(restPoint.xyz-vec3(0.,wrist.xy),vec3(0.,.49,.62))*-.55+(sx-wrist.z)));
              sleeveAt=cloth;diffuseColor.rgb=mix(diffuseColor.rgb,shirtTone*(.80+.35*cn(restPoint*vec3(31.,31.,23.))),cloth);
            float bristle=ch(floor(restPoint*vec3(2600.,900.,2600.)));
            float grown=growth*(1.-smoothstep(.25,.95,1.-growth)*.5);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.026,.019),clamp(grown*(.58+.34*mix(.5,bristle,1.-smoothstep(.0004,.0016,fwidth(restPoint.x)))),0.,1.));
          `:`
            float worn=clamp(pow(luma,.68)*1.67,.16,1.32);
            if(office>.5)worn=mix(.94+.06*worn,worn,step(level,0.));
            float weave=1.+.05*sin(restPoint.x*2300.+restPoint.y*2300.)*(1.-smoothstep(.3,1.3,fwidth(restPoint.y)*2300.));
            // Shirt and work trousers are two garments separated by a belt.
            vec3 shirt=shirtTone;
            vec3 trousers=trouserTone;
            float lower=1.-smoothstep(-.012,-.006,level);
            diffuseColor.rgb=mix(shirt,trousers,lower)*(.38+.72*worn)*weave;
            float belt=1.-smoothstep(.017,.020,abs(level+.010));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.017,.016),belt);
            if(office<.5&&level<-.36&&level>-.43)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.46,.48)*(.5+.5*worn),.85);
          `}
       `)
       shader.fragmentShader=folds()+shader.fragmentShader.replace('#include <normal_fragment_maps>',part.name==='skin'?`#include <normal_fragment_maps>
          normal=emboss(normal,mix(.00016*cn(restPoint*900.)*(1.-smoothstep(.0006,.0022,fwidth(restPoint.y))),.0060*crease(restPoint*1.3)*(1.-smoothstep(.003,.014,fwidth(restPoint.y))),sleeveAt),-vViewPosition,faceDirection);`:`#include <normal_fragment_maps>
          normal=emboss(normal,.0036*crease(restPoint)*(1.-smoothstep(.003,.014,fwidth(restPoint.y))),-vViewPosition,faceDirection);`)
       if(part.name==='skin')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          // Cheap subsurface tint: blood colour where light grazes the surface.
          float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*vec3(.20,.055,.030)*(.35+grazing);
          #include <opaque_fragment>`)
     }
     m.customProgramCacheKey=()=>part.name
   }
   return {g,m,name:part.name}
 })
 // High-visibility vest in the hall, a knitted slipover in the control room.
 meshes.push(vest(meshes.find(m=>m.name==='male_worksuit01').g,h,size,which,day,office,twin?.find(m=>m.name==='vest').g))
 const eyes=meshes.find(m=>m.name==='low-poly').g;eyes.computeBoundingBox()
 const b=eyes.boundingBox,out={meshes,h,tail,size,name:source.name,face:{y:(b.min.y+b.max.y)/2-h[22].y,z:b.min.z-h[22].z,x:b.max.x,ear:[.088,.080,.083,.084][which]}}
 for(const part of meshes)if(part.name==='vest'||part.g.index.count>4000)part.far=twin?.find(m=>m.g===part.g)?.far??thin(part.g,part.name==='skin'?.016:.022)
 library.set(key,out)
 return out
}
// Seen from more than 13 m: the same vertices, but all that lie within one small cell
// and face the same way share a corner. Only the index is new.
function thin(g,cell){const far=new T.BufferGeometry();far.attributes={...g.attributes};far.setIndex(g.index);later(()=>spare(far,g,cell));return far}
function spare(far,g,cell){
 const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,first=new Map(),rep=new Uint32Array(p.count),out=[]
 for(let i=0;i<p.count;i++){const k=place(p,i,cell)*4+2*(n.getX(i)>0)+(n.getZ(i)>0);let f=first.get(k);if(f===undefined)first.set(k,f=i);rep[i]=f}
 for(let i=0;i<ix.length;i+=3){const a=rep[ix[i]],b=rep[ix[i+1]],c=rep[ix[i+2]];if(a!==b&&b!==c&&a!==c)out.push(a,b,c)}
 for(const k in g.attributes)far.setAttribute(k,g.attributes[k]);far.setIndex(out)
}
// The high-visibility vest is a separate shell above the shirt. It shares the
// skin weights, so it follows every pose and still casts its own edge.
function vest(suit,h,size,which,day,knit,g=shell(suit,h,size,which)){
 const low=h[1].y,span=h[21].y-low
 const m=new T.MeshStandardMaterial({roughness:.78,side:T.DoubleSide,alphaToCoverage:true})
 day(m)
 const prior=m.onBeforeCompile,fit={knitted:{value:knit?1:0},padded:{value:0},body:{value:new T.Vector4(size,low,span,h[12].z)},yarn:{value:new T.Vector3(...[[.045,.06,.095],[.13,.14,.155],[.24,.225,.20],[.055,.085,.075]][which])},
  word:{value:null},wordTone:{value:new T.Color()},wordInk:{value:new T.Color()},wordy:{value:0}}
 m.onBeforeCompile=s=>{
  prior(s)
  s.uniforms.print={value:typeof document==='undefined'?null:backPrint()};Object.assign(s.uniforms,fit);s.uniforms.word={value:s.uniforms.print.value}
  s.vertexShader='varying vec3 restPoint;attribute float sheet;varying float upper;uniform float padded;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;upper=sheet;if(padded>0.)transformed+=normalize(normal)*.023*smoothstep(.05,.16,position.y);')
  s.fragmentShader='varying vec3 restPoint;varying float upper;uniform sampler2D print,word;float relief;uniform float vestTone,knitted,wordy;uniform vec4 body;uniform vec3 yarn,wordTone,wordInk;\n'+folds()+s.fragmentShader
   .replace('#include <map_fragment>',`
    float a=abs(restPoint.x)*body.x,level=(restPoint.y-body.y)/body.z;
    bool front=restPoint.z<body.w,knit=knitted>.5;
    // Cut lines: hem, armhole, V-neck and front closure.
    float arm=.188-.030*smoothstep(.42,.80,level)+.012*smoothstep(.86,1.,level)+.075*(1.-smoothstep(.50,.62,level));
    float neck=front?.062+.0*level-.30*(1.02-level):.070-.55*(1.-level);
    float edge=min(min(level*.5+.052,arm-a),front?a-max(neck,knit?-1.:.0012):a-neck);
    if(upper<.5)edge=level*.5+.052;
    float rim=clamp(edge/max(fwidth(edge),1e-5)+.5,0.,1.);if(rim<=0.||upper>.5&&level<.618)discard;
    diffuseColor.a=rim;
    float band=1.-smoothstep(.030,.032,abs(level-.13));band=max(band,1.-smoothstep(.030,.032,abs(level-.33)));
    float strap=(1.-smoothstep(.0225,.0240,abs(a-.112)))*smoothstep(.355,.36,level);
    float tape=knit?0.:max(band,strap);
    vec3 cloth=knit?yarn*(.86+.14*sin(restPoint.x*1500.)*(1.-smoothstep(.3,1.4,fwidth(restPoint.x)*1500.))):wordy>.5?wordTone:mix(vec3(1.,.205,.018),vec3(.80,.86,.012),vestTone);
    float glass=.88+.12*sin(restPoint.x*1900.)*sin(restPoint.y*1900.)*(1.-smoothstep(.3,1.4,fwidth(restPoint.y)*1900.));
    diffuseColor.rgb=mix(cloth,vec3(.60,.625,.64)*glass,tape);
    if(knit)diffuseColor.rgb*=1.-.28*(1.-smoothstep(.010,.013,edge));else{
    // Dark binding along all edges, zip and the seam beside each tape.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.05,.075),1.-smoothstep(.0058,.0068,upper<.5?min(level*.5+.052,a>arm-.012?(.633-level)*.5:9.):edge));
    if(front&&level<.80)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.045),1.-smoothstep(.0045,.0055,a));
    if(front&&abs(level-.62)<.085&&abs(a-.080)<.032&&restPoint.x>0.)diffuseColor.rgb*=.90+.10*step(abs(abs(level-.62)-.078),.004);
    vec2 logoAt=vec2(restPoint.x*body.x/.155+.5,(level-.555)/.075+.5);
    if(!front&&all(greaterThan(logoAt,vec2(0.)))&&all(lessThan(logoAt,vec2(1.))))diffuseColor.rgb=mix(vec3(.03,.045,.07),diffuseColor.rgb,texture2D(print,logoAt).r);
    float stitch=step(.5,fract(restPoint.x*190.+restPoint.y*190.))*(1.-smoothstep(.0008,.0018,abs(edge-.0088)))*(1.-smoothstep(.001,.003,fwidth(restPoint.y)));
    diffuseColor.rgb*=1.-.35*stitch;}
    if(wordy>.5){vec2 wordAt=vec2(restPoint.x*body.x/.31+.5,(level-.23)/.13+.5);
     if(!front&&all(greaterThan(wordAt,vec2(0.)))&&all(lessThan(wordAt,vec2(1.))))diffuseColor.rgb=mix(wordInk,diffuseColor.rgb,texture2D(word,wordAt).r);}
    if(!gl_FrontFacing)diffuseColor.rgb*=.34;
    relief=.0007*tape+.0010*(1.-smoothstep(.0052,.0070,edge))+(knit?.0020:.0085)*crease(restPoint*vec3(.8,.62,.8)+3.)*(1.-.45*tape);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(knitted>.5?.95:.80,.36,tape);`)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=emboss(normal,relief*(1.-smoothstep(.003,.014,fwidth(restPoint.y))),-vViewPosition,faceDirection);')
   .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*(tape*.10+(1.-tape)*(knitted>.5?0.:.055));
#include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'vest'
 return {g,m,name:'vest'}
}
function shell(suit,h,size,which){const g=hollow({position:3,normal:3,uv:2,sheet:1,skinIndex:4,skinWeight:4});later(()=>sew(g,suit,h,size,which));return g}
function sew(g,suit,h,size,which){
 const p=suit.attributes.position,n=suit.attributes.normal,idx=suit.index.array,low=h[1].y,span=h[21].y-h[1].y
 const kind=suit.userData.kind,level=i=>(p.getY(i)-low)/span,seam=.615,high=.635,drop=.785
 const xyz=[],nor=[],bone=[],mass=[],index=[],sheet=[]
 // Upper half: a shell that follows the shirt, free of the sleeves.
 const map=new Map()
 for(let i=0;i<idx.length;i+=3){
  const t=[idx[i],idx[i+1],idx[i+2]]
  if(kind[t[0]]!==2||Math.max(...t.map(level))<seam-.02||Math.min(...t.map(v=>Math.abs(p.getX(v))*size))>.215)continue
  for(const v of t){
   if(!map.has(v)){
    map.set(v,xyz.length/3)
    const f=(.013+.007*(1-T.MathUtils.smoothstep(level(v),.4,.95)))/size
    sheet.push(1);xyz.push(p.getX(v)+n.getX(v)*f,p.getY(v)+n.getY(v)*f*.7,p.getZ(v)+n.getZ(v)*f);nor.push(n.getX(v),n.getY(v),n.getZ(v))
    for(let k=0;k<4;k++){bone.push(suit.attributes.skinIndex.getComponent(v,k));mass.push(suit.attributes.skinWeight.getComponent(v,k))}
   }
   index.push(map.get(v))
  }
 }
 // Lower half: cloth hangs from the widest point above instead of hugging the waist.
 const body=[];let front=9,back=-9
 for(let i=0;i<p.count;i++){
  const l=level(i)
  if(kind[i]===0||kind[i]===2&&l>.68||kind[i]===1&&l>.64||l<-.2||Math.abs(p.getX(i))*size>(l>.3?.180:.205))continue
  body.push(i);if(l>0&&l<.4){front=Math.min(front,p.getZ(i));back=Math.max(back,p.getZ(i))}
 }
 const cz=(front+back)/2,A=72,rows=27,base=xyz.length/3,TAU=Math.PI*2
 const polar=body.map(i=>({l:level(i),a:Math.atan2(p.getZ(i)-cz,p.getX(i)),r:Math.hypot(p.getX(i),p.getZ(i)-cz)}))
 const radius=Array.from({length:rows+1},(_,row)=>{
  const l=high-row/rows*drop,close=polar.filter(q=>!(q.l<l-.03||q.l>l+.03+.11*Math.min(1,row/6)))
  let ring=Array(A).fill(0)
  // A point only reaches the columns next to it.
  for(const {a,r} of close)for(let c=Math.round(a/TAU*A)-2,n=0;n<5;n++){
   const k=(c+n+A)%A;let d=Math.abs(a-k/A*TAU);if(d>Math.PI)d=Math.abs(d-TAU)
   if(d<.11)ring[k]=Math.max(ring[k],r*Math.cos(d))
  }
  for(let pass=0;pass<4;pass++)ring=ring.map((r,k)=>.25*ring[(k+A-1)%A]+.5*r+.25*ring[(k+1)%A])
  return ring
 })
 // The bodies' points from the feet upwards.
 body.sort((a,b)=>p.array[a*3+1]-p.array[b*3+1]);const at=new Float64Array(body.length*3),near=new Int32Array(6),far=new Float64Array(6),{array:joints}=suit.attributes.skinIndex,{array:weights}=suit.attributes.skinWeight
 body.forEach((i,j)=>{at[j*3]=p.getX(i);at[j*3+1]=p.getY(i);at[j*3+2]=p.getZ(i)})
 for(let row=0;row<=rows;row++){
  const l=high-row/rows*drop,fall=row/rows
  // A row lies at one height: the search for the six nearest points starts there and goes up and down.
  let start=0;while(start<body.length&&at[start*3+1]<low+l*span)start++
  for(let k=0;k<A;k++){
   const a=k/A*TAU
   // Ease between the shirt shell at the seam and the free-hanging hem.
   const wave=.0050*fall*(Math.sin(a*7.+1.3)+.6*Math.sin(a*11.+which))
   const r=radius[row][k]+(.0145+.008*Math.min(1,row/5)+.006*fall+wave)/size
   const x=r*Math.cos(a),y=low+l*span,z=cz+r*Math.sin(a)
   sheet.push(0);xyz.push(x,y,z);nor.push(0,0,0)
   far.fill(Infinity)
   for(const step of [1,-1])for(let j=step>0?start:start-1;j>=0&&j<body.length;j+=step){
    const o=j*3,e=at[o+1]-y,c=e*e;if(c>=far[5])break
    const q=at[o]-x,w=at[o+2]-z,d=q*q+c+w*w;if(d>=far[5])continue
    let n=5;for(;n&&far[n-1]>d;n--){far[n]=far[n-1];near[n]=near[n-1]}
    far[n]=d;near[n]=body[j]
   }
   const sum=new Map()
   for(let n=0;n<6;n++)for(let k=0;k<4;k++){
    const w=weights[near[n]*4+k]/(far[n]+1e-4),b=joints[near[n]*4+k]
    // The side panel follows the torso, never the raised arm.
    if(w&&!(b>=15&&b<=20||b>=23&&b<=52))sum.set(b,(sum.get(b)||0)+w)
   }
   const top=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((a,b)=>a+b[1],0)
   for(let k=0;k<4;k++){bone.push(top[k]?.[0]||0);mass.push(top[k]?top[k][1]/total:0)}
   if(row<rows){const q=base+row*A+k,o=base+row*A+(k+1)%A;index.push(q,o,q+A,o,o+A,q+A)}
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));g.setAttribute('sheet',new T.Float32BufferAttribute(sheet,1))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(mass,4));g.setIndex(index)
 {
  const upper=g.attributes.normal.array.slice(0,base*3);g.computeVertexNormals();g.attributes.normal.array.set(upper)
 }
}
// Same program as the shared material, other colours. Deep-freeze jacket and trousers: a thick quilted shell over the same body.
function dye(m,name,wear,office){
 const c=m.clone(),first=m.onBeforeCompile,tone=v=>new T.Color(v)
 if(name.startsWith('short')||name.startsWith('pony')||name.startsWith('eyebrow'))c.color.set(wear.hair)
 if(name==='skin')c.color.setScalar(wear.skin)
 c.onBeforeCompile=s=>{first(s);Object.assign(s.uniforms,{shirtTone:{value:tone(office?wear.office:wear.shirt)},trouserTone:{value:office?new T.Color().setRGB(.052,.056,.066):tone(wear.trousers)},vestTone:{value:wear.vest?1:0},longSleeve:{value:wear.sleeve&&!office?1:0},gloved:{value:wear.gloves===false||office?0:1}},wear.padded&&{padded:{value:1}})}
 c.customProgramCacheKey=m.customProgramCacheKey
 return c
}
// People whom everybody has to find: a vest of another colour with a word between the reflective bands on the back.
export function badge(worker,text,tone,ink=0x080d14){
 const m=worker.draw.find(q=>q.name==='vest').material,prior=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  prior(s)
  const c=document.createElement('canvas');c.width=512;c.height=104;const u=c.getContext('2d');u.fillStyle='#fff';u.fillRect(0,0,512,104);u.fillStyle='#000';u.font='bold 86px Arial';u.textAlign='center';u.textBaseline='middle'
  u.fillText(text,256,56,500);const map=new T.CanvasTexture(c);map.anisotropy=8
  Object.assign(s.uniforms,{word:{value:map},wordTone:{value:new T.Color(tone)},wordInk:{value:new T.Color(ink)},wordy:{value:1}})
 }
}
export function makeCrew(parent,index,day,helmet,outfit,look=index){
 const {meshes,h,tail,size:scan,name,face}=model(index%4,day,outfit==='office'?outfit:undefined),wear={...wardrobe(look),gloves:outfit!=='pause'&&outfit!=='besuch',...outfit==='kalt'&&{shirt:0x2a5380,trousers:0x24466f,sleeve:1,vest:0xffff,padded:true},...outfit==='heben'&&{sleeve:1,vest:0xffff}},size=scan*(outfit?1:wear.build)
 const handPad=[.0016,0,.0016,.0006][index%4]
 const rig=new T.Group()
 rig.name='Schicht / '+name+' '+(index+1)
 parent.add(rig)
 const bones=data.names.map(n=>{const b=new T.Bone();b.matrixAutoUpdate=false;b.name=n;return b})
 const backs=bones.map(()=>new Q()),turned=new Q(),shifted=new V()
 // Nobody follows single fingers from afar: there they are set anew at every eighth step only and otherwise go along with the hand.
 // On phones they stay as they are from 8 m on.
 let lean=false,remote=false,slept=false,since=0,still=false
 const rot=bones.map(()=>new Q()),p=h.map(x=>x.clone())
 bones.forEach((b,i)=>(data.parents[i]===-1?rig:bones[data.parents[i]]).add(b))
 const skeleton=new T.Skeleton(bones,h.map(v=>new M().makeTranslation(-v.x,-v.y,-v.z)))
 let developed=-1;skeleton.update=function(){if(developed===reel.at)return;developed=reel.at;T.Skeleton.prototype.update.call(this)}
 const draw=[]
 for(const {g,m,name,far} of meshes){
   const mesh=new T.SkinnedMesh(g,dye(m,name,wear,outfit==='office'))
   mesh.name=name;if(far){mesh.userData.near=g;mesh.userData.far=far}
   mesh.bind(skeleton,new M())
   // The weights belong to the shared geometry: once is enough.
   if(!g.userData.even){g.userData.even=true;later(()=>mesh.normalizeSkinWeights())}
   // One generous ball for every posture: whoever is out of the picture is not drawn.
   mesh.boundingSphere=new T.Sphere(new V(0,.95,0),1.55);mesh.castShadow=true;mesh.receiveShadow=true
   rig.add(mesh);draw.push(mesh)
 }
 const crown=tail[22].y-h[22].y
 helmet(bones[22],crown,index,wear,face)
 function orient(i,a,b,base=plain){
   p[i].copy(a)
   rot[i].setFromUnitVectors(delta(h[i],tail[i]).normalize().applyQuaternion(base),delta(a,b).normalize()).multiply(base)
 }
 function inherited(i){
   const j=data.parents[i]
   p[i].copy(h[i]).sub(h[j]).multiplyScalar(size).applyQuaternion(rot[j]).add(p[j])
   rot[i].copy(rot[j])
 }
 const handBasis=[17,20].map((k,s)=>frame(delta(h[k],h[29+s]),delta(h[35+s],h[23+s])).invert())
 function fingers(side,wrist,tip,curl,twist,rim,press){
   const sign=side?1:-1,j=side?20:17
   const axis=delta(wrist,tip).normalize()
   const right=rim?rim.tangent.clone().negate():up.clone().applyQuaternion(twist)
   p[j].copy(wrist);rot[j].copy(frame(axis,right)).multiply(handBasis[side])
   if(still)return
   for(const [f,b] of [23,29,41,35,47].entries()){
     const thumb=f===4
     let pos
     const base=b+side
     const gripRadius=rim?.bar&&index%4===0?1.35:1.225
     const wrap=(r,y,z)=>rim.origin.clone().addScaledVector(rim.out,r*gripRadius).addScaledVector(rim.normal,y*gripRadius).addScaledVector(rim.tangent,z)
     const gap=(f-1.5)*.021
     if(rim)pos=thumb?wrap(-.028,.017,.044):wrap(.01,.032,gap)
     else pos=delta(h[j],h[base]).multiplyScalar(size).applyQuaternion(rot[j]).add(wrist)
     let closed=pos
     for(let n=0;n<3;n++){
       const k=base+n*2
       let end
       if(rim){
         end=thumb?wrap([-.032,-.029,-.012][n],[.007,-.016,-.028][n],[.019,-.003,-.018][n]):
           wrap([.029,.024,.003][n],[.012,-.014,-.026][n],gap)
         if(rim.open){
           // Uncurl around the handle by rotating each phalanx separately.
           const angle=(thumb?[-.33,-.84,-1.43]:[.66,1.19,1.92])[n]*rim.open
           const axis=rim.out.clone().cross(rim.normal)
           const link=delta(closed,end).applyAxisAngle(axis,angle)
           closed=end;end=pos.clone().add(link)
         }
       }else{
         const dir=delta(h[k],tail[k]).multiplyScalar(size).applyQuaternion(rot[j])
         const bend=thumb?.37:[.28,.63,.84][n]
         dir.applyAxisAngle(right,(thumb?-1:1)*sign*bend*curl*(thumb?1:.82+.12*f))
         if(press&&press.weight>0){
           // Lay each phalanx onto the touched surface; the thumb only yields to it.
           const long=dir.length(),n0=press.normal,height=pos.clone().sub(press.origin).dot(n0)
           const pad=(thumb?.0125:[.0120,.0120,.0100][n]+[.003,.003,.002,0][f])+handPad,drop=dir.dot(n0)
           const want=thumb?Math.max(drop,pad-height):pad-height
           // The surface only acts on fingers that are about to touch it.
           const near=press.weight*(1-T.MathUtils.smoothstep(height-pad,.045,.12)),most=.75*long
           const along=T.MathUtils.lerp(T.MathUtils.clamp(drop,-.97*long,.97*long),T.MathUtils.clamp(want,-most,most),near)
           dir.addScaledVector(n0,-drop)
           // Fingers close up while they press.
           if(!thumb)dir.normalize().lerp(axis,.86*near).addScaledVector(n0,-dir.dot(n0))
           dir.setLength(Math.sqrt(long*long-along*along)).addScaledVector(n0,along)
         }
         end=pos.clone().add(dir)
       }
       orient(k,pos,end,rot[j]);pos=end
     }
   }
 }
 function pose({hip,spine,face,arms,legs}){
   if(this?.doze)return
   const asleep=!!this?.asleep;if(slept&&!asleep)since=0;slept=asleep;still=asleep||remote&&(lean?since>0:since%8>0);if(!asleep)since++
   p[0].set(0,0,0)
   p[1].copy(hip);rot[1].copy(plain).slerp(spine,.27)
   for(const j of [10,11,12,13,14,21,22,53,54]){
     inherited(j)
     if(j===10||j===11||j===12){
       rot[j].copy(plain).slerp(spine,j===10?.58:j===11?.85:1)
     }
     if(j===21)rot[j].multiply(new Q().slerp(face,.31))
     if(j===22)rot[j].copy(spine).multiply(face)
   }
   for(let side=0;side<2;side++){
     const k=side?6:2,j=side?18:15
     const {knee,foot,ankle}=legs[side]
     inherited(k)
     orient(k,p[k],knee)
     orient(k+1,knee,foot)
     p[k+2].copy(foot);rot[k+2].copy(ankle);inherited(k+3)
     const {shoulder,elbow,wrist,tip,twist,curl,rim,press}=arms[side]
     orient(13+side,p[13+side],shoulder,spine)
     orient(j,shoulder,elbow,spine)
     orient(j+1,elbow,wrist,rot[j])
     fingers(side,wrist,tip,curl,twist,rim,press)
   }
   if(asleep)return
   grown.setScalar(size)
   for(let n=0;n<bones.length;n++){
     if(still&&n>22&&n<53)continue
     const b=bones[n],i=data.parents[n]
     backs[n].copy(rot[n]).conjugate()
     // Every bone carries the same scale, so between two of them only turn and distance are left.
     if(i<0)b.matrix.compose(p[n],rot[n],grown)
     else b.matrix.compose(shifted.copy(p[n]).sub(p[i]).applyQuaternion(backs[i]).divideScalar(size),turned.multiplyQuaternions(backs[i],rot[n]),one)
     b.matrixWorldNeedsUpdate=true
   }
 }
 function cull(metresSquared,thrifty=false){
   lean=thrifty;remote=metresSquared>(lean?8:14)**2
   for(const mesh of draw){
     mesh.visible=metresSquared<(mesh.name==='skin'||mesh.name==='male_worksuit01'||mesh.name==='vest'||mesh.name==='shoes03'?72**2:mesh.name.startsWith('eye')||mesh.name==='low-poly'?10**2:21**2)
     mesh.castShadow=metresSquared<24**2
     const {near,far}=mesh.userData;if(far){const g=metresSquared>(mesh.geometry===far?12**2:13.5**2)?far:near;if(mesh.geometry!==g)mesh.geometry=g}
   }
 }
 return {pose,sleep(){slept=true},rig,typing:false,skeleton,draw,cull,p,rot,size,scan,handleRise:index%4===0?.005:0,palm:handPad*5+.001}
}

// Resolve all points in the worker's own coordinate system. The anchors
// come from the pallet, steering wheel, scanner or station, never a clocked clip.
// Steps per metre walked, in radians. The planted foot runs back at exactly the
// speed of the floor, which fixes the length of the stride.
export const gait=5.2
const strideHalf=Math.PI/2/gait
export function footfall(phase){
 const s=(((phase-Math.PI/2)/Math.PI)%2+2)%2
 if(s<1){const heel=Math.max(0,s-.72)/.28,land=Math.max(0,1-s/.14);return {z:strideHalf*(2*s-1),y:.045*heel*heel,pitch:.20*land*land-.42*heel*heel}}
 const u=s-1,e=u-Math.sin(2*Math.PI*u)/(2*Math.PI)
 return {z:strideHalf*(1-2*e),y:.045*(1-u)*(1-u)+.085*Math.sin(Math.PI*u)**2,pitch:-.42+.62*u*u*(3-2*u)}
}
export function mobilePose(worker,seated){
 const pitch=new Q(),gaze=new Q()
 const drive=(v,w,height,span=.121,step=0,stride=0,look=0,steer=0,bar=false)=>{
   // Out of sight or resting for one picture: nobody asks for the joints.
   if(worker.doze)return
   if(worker.asleep&&worker.sleep){worker.sleep();return}
   // Bending down for low loads: knees and back share the way.
   const bend=drive.bend||0
   // Nobody stands like a statue: breathing, shifting weight, a look around.
   const life=drive.life||0,breath=life?Math.sin(life*1.45):0,shift=life&&!seated?Math.sin(life*.41)*.7+Math.sin(life*.17+2)*.3:0
   look+=(drive.glance||0)*(.42*Math.sin(life*.29)+.38*Math.sin(life*.13+1.3))
   pitch.setFromEuler(new T.Euler(.007*breath+(seated?-.036+(worker.recline||0)-(drive.peer||0)*.10:-.049-.80*bend-Math.max(0,-w-.404)*.76),0,.014*shift*(1-stride)+.021*Math.sin(step)*stride+(seated?.11*(drive.peer||0):0)))
   gaze.setFromEuler(new T.Euler(seated?-.066+(drive.nod||0):-.178+Math.min(.11,height-1.244),look-Math.atan2(v,-w)*.53,0))
   const hip=new V(.019*stride*Math.cos(step)+.020*shift*(1-stride),seated?.571:.923-.30*bend-stride*(.004+.048*Math.sin(step)**2),seated?.021:.20*bend)
   const legs=[],arms=[]
   for(const sign of [-1,1]){
     const stridePhase=step+(sign<0?Math.PI:0)
     const fall=footfall(stridePhase)
     // ground: height of the floor under this foot, on stairs.
     const foot=new V(sign*(seated?.141:.122),.095+(seated?0:stride*fall.y+(drive.ground?.(stride*fall.z)??0)),seated?-.43:stride*fall.z)
     const thigh=hip.clone().add(new V(.098*sign,0,0)),axis=delta(thigh,foot)
     const kneeAxis=new V(.15*sign,0,-1)
     kneeAxis.addScaledVector(axis,-axis.dot(kneeAxis)/axis.lengthSq()).normalize()
     const knee=seated?new V(.14*sign,.524,-.389):thigh.addScaledVector(axis,.5).addScaledVector(kneeAxis,Math.sqrt(Math.max(.001,.421**2-axis.lengthSq()/4)))
     const ankle=new Q().setFromEuler(new T.Euler(seated?0:stride*fall.pitch,-sign*.13,0))
     legs.push({knee,foot,ankle})
     const shoulder=new V(.179*sign,.479,-.019).applyQuaternion(pitch).add(hip)
     const tip=new V(v+span*sign,height,w-.028)
     const wrist=tip.clone().add(new V(-.022*sign,-.012,.111))
     // Empty hands hang beside the thighs and swing against the leg of the same side.
     const loose=!seated&&(drive.only&&drive.only!==sign?1:drive.loose)||0,sway=.14*Math.sin(stridePhase)*stride
     if(loose){wrist.lerp(new V(.262*sign,hip.y-.055,-.035+sway),loose);tip.lerp(new V(.250*sign,hip.y-.225,-.075+1.35*sway),loose)}
     let rim
     if(bar&&loose<=.02){
       const a=T.MathUtils.smoothstep(height,1.063,1.391)*.73
       const origin=new V(v+span*sign,height,w),out=new V(0,Math.sin(a),-Math.cos(a)),normal=new V(0,Math.cos(a),Math.sin(a)),tangent=new V(sign,0,0)
       rim={origin,out,normal,tangent,bar:true,open:bar.open}
       wrist.copy(origin).addScaledVector(normal,.046+worker.handleRise).addScaledVector(out,-.095)
       tip.copy(origin).addScaledVector(normal,.034+worker.handleRise).addScaledVector(out,.011)
     }else if(seated&&span===.144){
       // Transform the two contact patches with the actual tilted steering column.
       const c=Math.cos(.47),s=Math.sin(.47),a=Math.sin(steer),b=Math.cos(steer)
       const out=new V(sign*b,sign*a*s,-sign*a*c),normal=new V(0,c,s),tangent=new V(a,-b*s,b*c)
       const origin=new V(v,height,w).addScaledVector(out,span*(drive.rim??1))
       rim={origin,out,normal,tangent}
       tip.copy(origin).addScaledVector(out,.01).addScaledVector(normal,.032)
       wrist.copy(origin).addScaledVector(normal,.054).addScaledVector(tangent,.096).addScaledVector(out,-.012)
     }
     if(loose>.02&&bar)rim=undefined
     // The right hand moves from the wheel to the hydraulic mini levers.
     const lever=sign>0&&drive.lever||0
     if(lever>.02){
       rim=undefined
       wrist.lerp(new V(.335,.835,-.215),lever);tip.lerp(new V(.330,.80-.012*(drive.press||0),-.325-.018*(drive.press||0)*Math.sin((drive.life||0)*2.3)),lever)
     }
     if(worker.typing){
       tip.z-=.018;wrist.set(tip.x+.020*sign,height+.020,w+.106)
       // Right hand on the mouse, or both hands resting in the lap.
       const mouse=sign>0&&worker.mouse||0,lap=worker.lap||0
       if(mouse){tip.lerp(new V(.352+.012*Math.sin(w*900),.792,w-.035),mouse);wrist.lerp(new V(.336,.818,w+.105),mouse)}
       if(lap){tip.lerp(new V(.055*sign,.690,-.335),lap);wrist.lerp(new V(.150*sign,.705,-.225),lap)}
     }
     const reach=delta(shoulder,wrist)
     const spread=bar?T.MathUtils.smoothstep(height,1.236,1.536):0
     const pole=new V((.68+.31*spread)*sign,-1+.47*spread,.12+.06*spread)
     if(loose)pole.lerp(new V(.35*sign,-.2,1),loose)
     pole.addScaledVector(reach,-pole.dot(reach)/reach.lengthSq()).normalize()
     const elbow=shoulder.clone().addScaledVector(reach,.515).addScaledVector(pole,Math.sqrt(Math.max(.0008,.282**2-reach.lengthSq()/4)))
     // Palms face down on a keyboard, up under a tablet and inwards on a load.
     const roll=worker.typing?-1.42:lever>.02?-1.25:seated?1.047:span<.2?.82:.083+1.35*(drive.under||0)
     const twist=new Q().setFromAxisAngle(forward,sign*roll)
     if(loose)twist.slerp(new Q().setFromUnitVectors(up,new V(-.30*sign,0,-1).normalize()),loose)
     arms.push({shoulder,elbow,wrist,tip,rim,twist,curl:T.MathUtils.lerp(worker.typing?.36:drive.grasp?1.05:span>.21?.28:.91,.60,loose)})
   }
   worker.pose({hip,spine:pitch,face:gaze,legs,arms})
 }
 return drive
}
