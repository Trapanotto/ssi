// The concrete of the hall floor: painted grain and joints, laid over a measured slab.
import * as T from 'three'
import grain from './concrete.json'
import {attach,picture,later} from './parcel.js'
import {nextSeed} from './plan.js'
import {fit,weak} from './quality.js'
import {blank} from './surfaces.js'

// Two million random numbers: worked out only once the slab is there, not before the first step of the bar.
const w=1024
// Weak devices get a quarter of the points, with the mean of four grains in each.
function noise(w){
 let seed=31
 const rand=()=>(seed=nextSeed(seed))/2147483647
 const g=Float32Array.from({length:65536},()=>rand()-.5),v=new Float32Array(w*w)
 // Sum the octaves first. Lattice cells are resolved once per row and once per column.
 const cell=new Int32Array(w),next=new Int32Array(w),part=new Float32Array(w)
 for(let n=4;n<=256;n*=2){
  for(let x=0;x<w;x++){const u=x*n/w,i=Math.floor(u);cell[x]=i%n;next[x]=(i+1)%n;part[x]=u-i}
  for(let y=0,k=0;y<w;y++){
   const f=y*n/w,j=Math.floor(f),b=f-j,r=(j%n)*256,q=((j+1)%n)*256
   for(let x=0;x<w;x++,k++){
    const a=part[x],c=cell[x],d=next[x],top=g[c+r]+(g[d+r]-g[c+r])*a,low=g[c+q]+(g[d+q]-g[c+q])*a
    v[k]+=(top+(low-top)*b)*8
   }
  }
 }
 const k=1024/w;for(let i=0;i<w*w;i++){v[i]+=165+(rand()-.5)*17/k;if(rand()<.018*k*k)v[i]-=rand()*38/k/k}
 return v
}
export function buildStone(){
 const sheet=()=>blank(w,w)
 // base(i) is the brightness of the measured slab.
 const paint=(base,w=1024)=>{
  const v=noise(w),c=blank(w,w),u=c.getContext('2d'),data=u.createImageData(w,w),out=new Uint8ClampedArray(w*w*4)
  const joint=w<1024?.76:.52
  for(let i=0,k=0;i<w*w;i++,k+=4){
   let b=v[i]+.73*(base(i)-60);if(i%w===0||i<w)b*=joint
   out[k]=b;out[k+1]=b+1;out[k+2]=b+2;out[k+3]=255
  }
  data.data.set(out);u.putImageData(data,0,0);return c
 }
 const [slab,rough]=grain,packed=slab[0]==='@',headless=globalThis.studioImage
 const tiled=(t,space)=>{t.colorSpace=space;t.anisotropy=weak()?2:8;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
 let first
 if(packed){first=sheet();const u=first.getContext('2d');u.fillStyle='#a2a3a4';u.fillRect(0,0,w,w);first=fit(first,w/2)}
 const concrete=tiled(new T.CanvasTexture(first??paint((d=>{const side=Math.sqrt(d.length);return i=>d.charCodeAt(Math.floor(i%w*side/w)+side*Math.floor((i>>10)*side/w))})(atob(slab)))),T.SRGBColorSpace)
 let wear
 if(packed){
  // The offline test of the finished page has its pictures at hand.
  if(headless){const d=headless(slab).data;concrete.image=paint(i=>d[i*4])}
  else picture(slab,img=>later(()=>{
   const n=weak()?w/2:w,c=blank(n,n),u=c.getContext('2d',{willReadFrequently:true});u.imageSmoothingQuality='high';u.drawImage(img,0,0,n,n)
   const d=u.getImageData(0,0,n,n).data;concrete.image=paint(i=>d[i*4],n);concrete.needsUpdate=true
  }),Infinity,true)
  wear=attach(tiled(new T.Texture(),T.NoColorSpace),rough,w/2)
 }else{
  const c=sheet(),u=c.getContext('2d'),data=u.createImageData(w,w),d=atob(rough),out=new Uint8ClampedArray(w*w*4)
  for(let i=0,k=0;i<w*w;i++,k+=4){out[k]=out[k+1]=out[k+2]=128+(d.charCodeAt(i)-173)*1.94;out[k+3]=255}
  data.data.set(out);u.putImageData(data,0,0);wear=tiled(new T.CanvasTexture(fit(c,w/2)),T.NoColorSpace)
 }
 return {concrete,wear}
}
