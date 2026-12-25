// Vehicle lights in the dark: dipped beams on the road, tail lamps, reversing
// light, the glow around a lamp. The beams are additive pictures lying on the
// ground, so they cost no light source.
import * as T from 'three'
const sides=[-1,1]

export function buildNightlights({texture,scene,ground=-1.196}){
 const glare=draw=>new T.MeshBasicMaterial({map:draw,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const spot=(u,x,y,r,rgb,a)=>{const q=u.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(1,`rgba(${rgb},0)`);u.fillStyle=q;u.fillRect(0,0,u.canvas.width,u.canvas.height)}
 // Two dipped cones that spread and merge; the picture's lower edge is the bumper.
 const beamMap=texture(128,256,u=>{u.fillStyle='#000';u.fillRect(0,0,128,256);u.globalCompositeOperation='lighter'
  for(const x of [-1,1])for(let i=0;i<64;i++){const v=i/63;spot(u,64+x*(13+15*v),250-v*206,12+34*v,'255,240,212',.095*(1-v)**1.2*Math.min(1,v*8+.25))}})
 const softMap=texture(64,64,u=>{u.fillStyle='#000';u.fillRect(0,0,64,64);spot(u,32,32,31,'255,255,255',.9)})
 // Reversing light: a short fan, brightest right behind the bumper.
 const fanMap=texture(128,128,u=>{u.fillStyle='#000';u.fillRect(0,0,128,128);u.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const v=i/39;for(const x of [-1,1])spot(u,64+x*(14+10*v),112-v*78,13+17*v,'255,255,255',.085*(1-v)**1.3*Math.min(1,v*6+.35))}})
 const beamMat=glare(beamMap),fan=glare(fanMap),red=glare(softMap),halo=glare(softMap),redHalo=glare(softMap)
 red.color.setRGB(.11,.007,.004);fan.color.setRGB(.42,.40,.36);halo.color.setRGB(1.5,1.38,1.15);redHalo.color.setRGB(.9,.05,.03)
 // Unit pictures: on the ground with the beam towards +z, and facing +z.
 const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).rotateY(Math.PI),upright=new T.PlaneGeometry(1,1)
 const put=(g,m,p,x,y,z,w,h,d,turn=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=turn;o.renderOrder=3;p.add(o);return o}
 const sets=[]
 return {
  // front, back: distances of the bumpers from the origin; dir: heading in the vehicle's frame.
  vehicle(parent,{front,back,half,lamp,tail,floor=0,dir=0,length=17,width=9,size=.62,reversing}){
   const g=new T.Group();g.rotation.y=dir;parent.add(g)
   if(front!==undefined){put(flat,beamMat,g,0,floor+.03,front+length/2-.3,width,1,length);for(const s of sides)put(upright,halo,g,s*half,lamp,front+.03,size,size,1)}
   let glowing=null;if(back!==undefined){glowing=put(flat,red,g,0,floor+.035,-back-1.1,3.6,1,3.4);for(const s of sides)put(upright,redHalo,g,s*half,tail,-back-.03,.50,.50,1,Math.PI)}
   const r=reversing&&put(flat,fan,g,0,floor+.04,-back-2.6,6.4,1,5.6,Math.PI)
   g.visible=false;sets.push({g,r,glowing,reversing})
  },
  // Cars on the road as instances; list entries carry their half length and lamp height.
  traffic(count){
   const make=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.renderOrder=3;o.visible=false;scene.add(o);return o}
   const beams=make(flat,beamMat,count),front=make(upright,halo,count*2),rear=make(upright,redHalo,count*2),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k=new T.Vector3()
   sets.push({many:[beams,front,rear]})
   return {
    place(i,x,z,heading,L,y,road){
     const c=Math.cos(heading),s=Math.sin(heading),at=(o,j,side,h,ahead,turn,w,hh,d)=>o.setMatrixAt(j,m.compose(v.set(x+c*side+s*ahead,h,z-s*side+c*ahead),q.setFromEuler(e.set(0,heading+turn,0)),k.set(w,hh,d)))
     at(beams,i,0,road+.04,L/2+7,0,6.5,1,14.5)
     for(const [j,o] of [[0,-.62],[1,.62]]){at(front,i*2+j,o,road+y,L/2+.06,0,.8,.8,1);at(rear,i*2+j,o,road+y+.12,-L/2-.06,Math.PI,.55,.55,1)}
    },
    flush(){for(const o of [beams,front,rear])o.instanceMatrix.needsUpdate=true}
   }
  },
  view(night,outside){for(const s of sets){if(s.many)for(const o of s.many)o.visible=night&&outside;else{s.g.visible=night;if(s.r)s.glowing.visible=!(s.r.visible=s.reversing())}}}
 }
}
