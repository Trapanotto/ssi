// What the viewer can see, a little wider than the picture itself. Stations ask before they place
// their moving parts, so nothing behind the viewer is drawn. Without a viewer everything is in sight.
import * as T from 'three'
import {fireWall,hatch} from './plan.js'
const wide=new T.PerspectiveCamera(),m=new T.Matrix4(),turn=new T.Quaternion(),frustum=new T.Frustum(),p=frustum.planes
let on=false,ex=0,ey=0,ez=0,side=0
// The fire wall parts the building from side to side and up to the roof. Through its gates and the hatch of the spur
// one sees little of the other hall. Windows and roof lights lead past it.
const wall=fireWall.z,gaps=[...fireWall.gates.map(([a,b])=>[a,b,0,fireWall.high]),[...hatch.x,...hatch.y]]
const low=(e,c,near,far)=>e+(c-e)*(c<e?far:near),high=(e,c,near,far)=>e+(c-e)*(c>e?far:near)
// Whether a ball lies out of sight behind the wall, straight and by way of the floor. 'slack' is how far the eye may still move.
export function walled(x,y,z,r,slack=0){
 if(side===0||(wall-z)*side<r+.2||(ez-wall)*side<slack+.3)return false
 const a=(wall-ez)/(z-r-ez),b=(wall-ez)/(z+r-ez),near=Math.min(a,b),far=Math.max(a,b)
 // From where to where the looks at the ball pass the wall: across, straight up and by way of the floor.
 const l=low(ex,x-r,near,far)-slack,h=high(ex,x+r,near,far)+slack;if(l<-79.6||h>79.6)return false
 const d=low(ey,y-r,near,far)-slack,u=high(ey,y+r,near,far)+slack,m=low(ey,-y-r,near,far)-slack,n=high(ey,r-y,near,far)+slack;if(u>19.4||m<-19.4)return false
 // By way of the floor the look may pass the wall before it meets the floor or after.
 for(let i=0;i<gaps.length;i++){const g=gaps[i];if(h>g[0]&&l<g[1]&&(u>g[2]&&d<g[3]||n>-g[3]&&m<-g[2]||n>g[2]&&m<g[3]))return false}
 return true
}
export function look(cam,all){
 on=!all;ex=cam.position.x;ey=cam.position.y;ez=cam.position.z
 side=on&&Math.abs(ex)<79.6&&ey<19.4&&Math.abs(ez-wall)>.3?Math.sign(ez-wall):0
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
 return !walled(x,y,z,r)
}
export const away=(x,y,z)=>on?(x-ex)**2+(y-ey)**2+(z-ez)**2:0
