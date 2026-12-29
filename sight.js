// What the viewer can see, a little wider than the picture itself. Stations ask before they place
// their moving parts, so nothing behind the viewer is drawn. Without a viewer everything is in sight.
import * as T from 'three'
const wide=new T.PerspectiveCamera(),m=new T.Matrix4(),turn=new T.Quaternion(),frustum=new T.Frustum(),p=frustum.planes
let on=false,ex=0,ey=0,ez=0
export function look(cam,all){
 on=!all;ex=cam.position.x;ey=cam.position.y;ez=cam.position.z
 wide.fov=Math.min(150,cam.fov+14);wide.aspect=cam.aspect*1.08;wide.near=.02;wide.far=cam.far;wide.updateProjectionMatrix()
 wide.position.copy(cam.position);wide.quaternion.copy(cam.getWorldQuaternion(turn));wide.updateMatrixWorld()
 frustum.setFromProjectionMatrix(m.multiplyMatrices(wide.projectionMatrix,wide.matrixWorldInverse))
}
// 'near' keeps parts around the viewer whose shadow may reach into the picture. The floor is a
// mirror: what stands above the picture can still show below.
export function sees(x,y,z,r,near=0){
 if(!on)return true
 if(near&&(x-ex)**2+(z-ez)**2<near*near)return true
 let real=true,mirrored=true
 for(let i=0;i<6;i++){
  const {normal:n,constant:c}=p[i],a=n.x*x+n.z*z+c
  if(real&&a+n.y*y<-r)real=false
  if(mirrored&&a-n.y*y<-r)mirrored=false
  if(!real&&!mirrored)return false
 }
 return true
}
export const away=(x,y,z)=>on?(x-ex)**2+(y-ey)**2+(z-ez)**2:0
