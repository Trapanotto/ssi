import * as T from 'three'
import data from './studio/crew.json'

// Coordinates are exported from the bind pose of the editable Blender armatures.
// Share geometry and textures across the shift. Each worker owns their skeleton.
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const bitmaps=new Map(),library=new Map()
const unpack=(s,type)=>new type(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer)
function bitmap(name){
 if(bitmaps.has(name))return bitmaps.get(name)
 const t=new T.Texture()
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.flipY=true
 const src=data.images[name]
 if(globalThis.studioImage){t.image=globalThis.studioImage(src);t.needsUpdate=true}
 else if(typeof Image!=='undefined'){
   const img=new Image()
   img.onload=()=>{t.image=img;t.needsUpdate=true}
   img.src='data:image/'+(name.endsWith('.jpg')?'jpeg':'webp')+';base64,'+src
 }
 bitmaps.set(name,t)
 return t
}
const plain=new Q(),one=new V(1,1,1),up=new V(0,1,0),forward=new V(0,0,-1)
const normal=v=>v.clone().normalize(),delta=(a,b)=>b.clone().sub(a)
const frame=(z,y)=>{
 const a=normal(z),b=normal(y.clone().cross(a))
 return new Q().setFromRotationMatrix(new M().makeBasis(b,a.clone().cross(b),a))
}
function model(which,day){
 if(library.has(which))return library.get(which)
 const source=data.variants[which]
 const h=source.head.map(v=>new V(...v)),tail=source.tail.map(v=>new V(...v))
 const size=[1.005,1.128,.976,1.071][which]
 const meshes=source.meshes.map(part=>{
   const g=new T.BufferGeometry()
   const xyz=Float32Array.from(unpack(part.p,Int16Array),x=>x/15000)
   g.setAttribute('position',new T.BufferAttribute(xyz,3))
   g.setAttribute('normal',new T.BufferAttribute(unpack(part.n,Int8Array),3,true))
   g.setAttribute('uv',new T.Float16BufferAttribute(unpack(part.uv,Uint16Array),2))
   g.setAttribute('skinIndex',new T.BufferAttribute(unpack(part.j,Uint8Array),4))
   g.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(unpack(part.w,Uint8Array),n=>n/255),4))
   g.setIndex(new T.BufferAttribute(unpack(part.i,Uint16Array),1))
   const m=new T.MeshStandardMaterial({map:bitmap(part.tex),roughness:part.name==='skin'?.66:.81,alphaTest:part.alpha?.32:0,
     side:part.alpha||part.name==='male_worksuit01'?T.DoubleSide:T.FrontSide})
   day(m)
   if(part.name==='skin'||part.name==='male_worksuit01'){
     const prior=m.onBeforeCompile
     m.onBeforeCompile=shader=>{
       prior(shader)
       shader.vertexShader='varying vec3 restPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;')
       shader.fragmentShader='varying vec3 restPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          float sx=abs(restPoint.x), y=restPoint.y;
          float level=(y-${h[1].y.toFixed(5)})/${(h[21].y-h[1].y).toFixed(5)};
          float size=${size.toFixed(4)};
          float luma=dot(diffuseColor.rgb,vec3(.25,.61,.14));
          ${part.name==='skin'?`
            float glove=smoothstep(.038,.041, dot(restPoint.xyz-vec3(0.,${h[17].y.toFixed(5)},${h[17].z.toFixed(5)}),vec3(0.,.49,.62))*-.55+(sx-${(Math.abs(h[17].x)-.085).toFixed(5)}));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.043,.056)*(.66+luma),glove);
          `:`
            float a=sx*size;
            float worn=clamp(pow(luma,.68)*1.67,.16,1.32);
            vec3 twill=vec3(.039,.071,.114)*worn;
            float band=1.-smoothstep(.023,.027,abs(level-.315));
            band=max(band,1.-smoothstep(.023,.027,abs(level-.44)));
            float vertical=(1.-smoothstep(.014,.017,abs(a-.111)))*smoothstep(.46,.48,level);
            float hi=step(.075,level)*(1.-smoothstep(.181,.186,a))*smoothstep(.005,.009,a);
            vec3 coat=mix(${which%2===0?'vec3(1.0,.192,.012)':'vec3(.91,.715,.009)'},vec3(.584,.655,.675),max(band,vertical));
            float trim=1.-smoothstep(.007,.012,abs(level-.074));
            diffuseColor.rgb=mix(twill,coat*(.28+.83*worn),hi*(1.-trim));
            if(level<-.36 && level>-.43) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.384,.433)*worn,.72);
          `}
       `)
     }
   }
   return {g,m,name:part.name}
 })
 const out={meshes,h,tail,size,name:source.name}
 library.set(which,out)
 return out
}
export function makeCrew(parent,index,day,helmet){
 const {meshes,h,tail,size,name}=model(index%4,day)
 const rig=new T.Group()
 rig.name='Schicht / '+name+' '+(index+1)
 parent.add(rig)
 const bones=data.names.map(n=>{const b=new T.Bone();b.matrixAutoUpdate=false;b.name=n;return b})
 const globals=bones.map(()=>new M()),inverses=bones.map(()=>new M())
 const rot=bones.map(()=>new Q()),p=h.map(x=>x.clone())
 bones.forEach((b,i)=>(data.parents[i]===-1?rig:bones[data.parents[i]]).add(b))
 const skeleton=new T.Skeleton(bones,h.map(v=>new M().makeTranslation(-v.x,-v.y,-v.z)))
 const draw=[]
 for(const {g,m,name} of meshes){
   const mesh=new T.SkinnedMesh(g,m)
   mesh.name=name
   mesh.bind(skeleton,new M())
   mesh.normalizeSkinWeights()
   mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
   rig.add(mesh);draw.push(mesh)
 }
 const crown=tail[22].y-h[22].y
 helmet(bones[22],crown,index)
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
 function fingers(side,wrist,tip,curl,twist,top,rim){
   const sign=side?1:-1,j=side?20:17
   const axis=delta(wrist,tip).normalize()
   const right=rim?rim.tangent.clone().negate():top?new V(0,0,-1).applyQuaternion(twist):up.clone().applyQuaternion(twist)
   p[j].copy(wrist);rot[j].copy(frame(axis,right)).multiply(handBasis[side])
   const origin=top&&top.at
   for(const [f,b] of [23,29,41,35,47].entries()){
     const thumb=f===4
     let pos
     const base=b+side
     const world=(x,y,z)=>new V(x,y,z).applyQuaternion(twist).add(origin)
     const gripRadius=rim?.bar&&index%4===0?1.28:1.15
     const wrap=(r,y,z)=>rim.origin.clone().addScaledVector(rim.out,r*gripRadius).addScaledVector(rim.normal,y*gripRadius).addScaledVector(rim.tangent,z)
     const gap=(f-1.5)*.021
     if(rim)pos=thumb?wrap(-.028,.017,.044):wrap(.01,.032,gap)
     else if(top){
       const x=thumb?-1:1
       pos=world(x*(thumb?.029:.056),.018,thumb?.014:(f-1.5)*.022)
     }else pos=delta(h[j],h[base]).multiplyScalar(size).applyQuaternion(rot[j]).add(wrist)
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
       }else if(top){
         const out=[.0836,.0815,.0848,.0823][index%4]+.012*(1-curl),d=(f-1.5)*.022
         end=thumb?world(-[.051,out,out][n],[.012,-.003,-.042][n],.012):
             world([out,out+.004,out][n],[.004,-.029,-.055][n],d)
       }else{
         const dir=delta(h[k],tail[k]).multiplyScalar(size).applyQuaternion(rot[j])
         const bend=thumb?.37:[.28,.63,.84][n]
         dir.applyAxisAngle(right,(thumb?-1:1)*sign*bend*curl)
         end=pos.clone().add(dir)
       }
       orient(k,pos,end,rot[j]);pos=end
     }
   }
 }
 function pose({hip,spine,face,arms,legs}){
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
     const {shoulder,elbow,wrist,tip,twist,curl,top,rim}=arms[side]
     orient(13+side,p[13+side],shoulder,spine)
     orient(j,shoulder,elbow,spine)
     orient(j+1,elbow,wrist,rot[j])
     fingers(side,wrist,tip,curl,twist,top,rim)
   }
   for(let n=0;n<bones.length;n++){
     const b=bones[n],i=data.parents[n]
     globals[n].compose(p[n],rot[n],one.clone().multiplyScalar(size))
     inverses[n].copy(globals[n]).invert()
     if(i<0)b.matrix.copy(globals[n])
     else b.matrix.multiplyMatrices(inverses[i],globals[n])
     b.matrixWorldNeedsUpdate=true
   }
 }
 function cull(metresSquared){
   for(const mesh of draw){
     mesh.visible=metresSquared<(mesh.name==='skin'||mesh.name==='male_worksuit01'||mesh.name==='shoes03'?72**2:mesh.name.startsWith('eye')||mesh.name==='low-poly'?10**2:21**2)
     mesh.castShadow=metresSquared<24**2
   }
 }
 return {pose,rig,skeleton,draw,cull,p,rot,size,handleRise:index%4===0?.005:0}
}

// Resolve all points in the worker's own coordinate system. The anchors
// come from the pallet, steering wheel, scanner or station, never a clocked clip.
export function mobilePose(worker,seated){
 const pitch=new Q(),gaze=new Q()
 return (v,w,height,span=.121,step=0,stride=0,look=0,steer=0,bar=false)=>{
   pitch.setFromEuler(new T.Euler(seated?-.036:-.049-Math.max(0,-w-.404)*.76,0,.021*Math.sin(step)*stride))
   gaze.setFromEuler(new T.Euler(seated?-.066:-.178+Math.min(.11,height-1.244),look-Math.atan2(v,-w)*.53,0))
   const hip=new V(.019*stride*Math.cos(step),seated?.571:.923-.019*stride*Math.sin(step)**2,seated?.021:0)
   const legs=[],arms=[]
   for(const sign of [-1,1]){
     const stridePhase=step+(sign<0?Math.PI:0)
     const foot=new V(sign*(seated?.141:.122),.095+stride*.102*Math.max(0,Math.cos(stridePhase)),seated?-.43:-.268*Math.sin(stridePhase)*stride)
     const thigh=hip.clone().add(new V(.098*sign,0,0)),axis=delta(thigh,foot)
     const kneeAxis=new V(.15*sign,0,-1)
     kneeAxis.addScaledVector(axis,-axis.dot(kneeAxis)/axis.lengthSq()).normalize()
     const knee=seated?new V(.14*sign,.524,-.389):thigh.addScaledVector(axis,.5).addScaledVector(kneeAxis,Math.sqrt(Math.max(.001,.421**2-axis.lengthSq()/4)))
     const ankle=new Q().setFromEuler(new T.Euler(stride*.24*Math.sin(stridePhase)*Math.max(0,Math.cos(stridePhase)),-sign*.13,0))
     legs.push({knee,foot,ankle})
     const shoulder=new V(.179*sign,.479,-.019).applyQuaternion(pitch).add(hip)
     const tip=new V(v+span*sign,height,w-.028)
     const wrist=tip.clone().add(new V(-.022*sign,-.012,.111))
     let rim
     if(bar){
       const a=T.MathUtils.smoothstep(height,1.063,1.391)*.73
       const origin=new V(v+span*sign,height,w),out=new V(0,Math.sin(a),-Math.cos(a)),normal=new V(0,Math.cos(a),Math.sin(a)),tangent=new V(sign,0,0)
       rim={origin,out,normal,tangent,bar:true,open:bar.open}
       wrist.copy(origin).addScaledVector(normal,.046+worker.handleRise).addScaledVector(out,-.095)
       tip.copy(origin).addScaledVector(normal,.034+worker.handleRise).addScaledVector(out,.011)
     }else if(seated&&span===.144){
       // Transform the two contact patches with the actual tilted steering column.
       const c=Math.cos(.47),s=Math.sin(.47),a=Math.sin(steer),b=Math.cos(steer)
       const out=new V(sign*b,sign*a*s,-sign*a*c),normal=new V(0,c,s),tangent=new V(a,-b*s,b*c)
       const origin=new V(v,height,w).addScaledVector(out,span)
       rim={origin,out,normal,tangent}
       tip.copy(origin).addScaledVector(out,.01).addScaledVector(normal,.032)
       wrist.copy(origin).addScaledVector(normal,.054).addScaledVector(tangent,.096).addScaledVector(out,-.012)
     }
     const reach=delta(shoulder,wrist)
     const spread=bar?T.MathUtils.smoothstep(height,1.236,1.536):0
     const pole=new V((.68+.31*spread)*sign,-1+.47*spread,.12+.06*spread)
     pole.addScaledVector(reach,-pole.dot(reach)/reach.lengthSq()).normalize()
     const elbow=shoulder.clone().addScaledVector(reach,.515).addScaledVector(pole,Math.sqrt(Math.max(.0008,.282**2-reach.lengthSq()/4)))
     arms.push({shoulder,elbow,wrist,tip,rim,twist:new Q().setFromAxisAngle(forward,sign*(seated?1.047:span<.2?.82:.083)),curl:span>.21?.28:.91})
   }
   worker.pose({hip,spine:pitch,face:gaze,legs,arms})
 }
}
