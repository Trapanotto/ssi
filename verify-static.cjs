// Test the load interior against fixed, axis-aligned box geometry on all routes.
// Called with the real instanced meshes by test.cjs.
module.exports=function verifyStatic(scene,F,T,assert){
const list=[],lookup=new Map(),key=(x,z)=>Math.floor(x)*1000+Math.floor(z)
scene.traverse(m=>{
 if(!m.isInstancedMesh||!m.frustumCulled||m.geometry.type!=='BoxGeometry')return
 const p=new T.Matrix4()
 for(let i=0;i<m.count;i++){
  m.getMatrixAt(i,p)
  const e=p.elements
  if(Math.abs(e[1])+Math.abs(e[2])+Math.abs(e[4])+Math.abs(e[6])+Math.abs(e[8])+Math.abs(e[9])>.001)continue
  const [x,y,z]=e.slice(12,15),w=e[0]/2,h=e[5]/2,d=e[10]/2
  if(y+h<.36||y-h>7.5||w<.01||h<.01||d<.01)continue
  const b=[x,y,z,w,h,d,list.length]
  list.push(b)
  for(let a=Math.floor(x-w-.36);a<=x+w+.36;a++)for(let c=Math.floor(z-d-.27);c<=z+d+.27;c++){
   const k=key(a,c)
   if(!lookup.has(k))lookup.set(k,[])
   lookup.get(k).push(b)
  }
 }
})
const seen=new Set(),rows=new Set()
// Totes repeat after eight takts, cartons after a whole pallet with all its layers.
for(let i=0;i<F.lanes;i++)for(let n=0;n<F.palletBeat/12;n++){
 const o=F.order(i,n)
 for(const [fn,start,end,w,h,d] of [[F.totePose,o.from,o.until,.313,.278,.221],[F.cartonPose,o.cartStart,o.end,.238,.237,.16]]){
  if(fn===F.cartonPose?!o.terminal:n>7)continue
  for(let t=start;t<=end;t+=.075){
   const [x,y,z,,yaw=0,lean=0]=fn(o,t)
   // A tote that lies across the belt leans along z.
   const across=Math.abs(Math.sin(yaw))>.999,tilt=across?-lean*Math.sign(Math.sin(yaw)):lean,[wx,dz]=across?[d,w]:[w,d]
   if(Math.abs(x)>84.75)continue
   for(const [a,b,c,u,v,r,id] of lookup.get(key(x,z))||[]){
    if(seen.has(id)||Math.abs(a-x)>=u+wx||Math.abs(c-z)>=r+dz||y+h<=b-v||y+.038>=b+v)continue
    // Reject a corner below the inclined bottom contact plane.
    const [p,q]=across?[z-c,r]:[x-a,u],dx=tilt>0?Math.min(w,p+q):Math.max(-w,p-q)
    if(y+.038-dx*Math.tan(tilt)>=b+v)continue
    seen.add(id)
    const k=[u,v,r].map(s=>s.toFixed(3)).join(' ')
    if(!rows.has(k)){
     rows.add(k)
     console.log(fn.name,i,n,t.toFixed(2), 'at', [x,y,z].map(s=>s.toFixed(2)).join(' '),'obstacle', [a,b,c].map(s=>s.toFixed(2)).join(' '), k)
    }
   }
  }
 }
}
console.log('Static obstructions',seen.size)
assert.equal(seen.size,0)
}
