import {atlasOf} from './shaders.js'
// Printed labels as instances. All texts of one kind share a picture, one cell each, and the colour of an
// instance carries the number of its cell. So hundreds of labels with names on them stay one draw call.
export function tags({T,texture,finish},n,columns,w,h,draw){
 const rows=Math.ceil(n/columns),map=texture(columns*w,rows*h,u=>{
  u.fillStyle='#fff';u.fillRect(0,0,columns*w,rows*h);u.textBaseline='alphabetic'
  for(let k=0;k<n;k++){u.save();u.translate(k%columns*w,Math.floor(k/columns)*h);draw(u,k);u.restore()}})
 const m=finish(new T.MeshStandardMaterial({map,roughness:.7}))
 atlasOf.set(m,[columns,rows,1])
 return m
}
// Flat pictures that all come from one texture, as a single geometry. Each entry: middle, size, facing +z or -z,
// and its part of the picture from the top left corner, in shares of width and height.
export function panes(T,list){
 const p=[],n=[],uv=[],at=[];for(const [x,y,z,w,h,f,u0,v0,u1,v1] of list){
  const k=p.length/3;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+f*i*w/2,y+j*h/2,z);n.push(0,0,f);uv.push(i<0?u0:u1,j<0?1-v1:1-v0)}at.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(at);return g
}
