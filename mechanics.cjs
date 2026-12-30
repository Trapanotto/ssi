// Test both rendered arms, hands and panels against the station in local metres. The twelve stations together
// take from all eight places in the tote and put to every place in the carton.
module.exports=function mechanics({F,T,assert,operators}){
 const gaps={},V=T.Vector3,places=new Set(),drops=new Set()
 function record(k,d,q){
   if(!gaps[k]||gaps[k].d>d)gaps[k]={d,q}
 }
 function wall(x,y,z,w,h,d){return new T.Box3().setFromCenterAndSize(new V(x,y,z),new V(w,h,d))}
 function sides(x,y,z,w,h,d,t){
   const a=[wall(x,y,z,w,.003,d)]
   for(const s of [-1,1])a.push(wall(x+s*(w-t)/2,y+h/2,z,t,h,d),wall(x,y+h/2,z+s*(d-t)/2,w,h,t))
   return a
 }
 const totes=[-1.1415,-.3805,.3805,1.1415].flatMap(x=>sides(x,.032,0,.694,.292,.498,.034))
 const rims=totes.filter(b=>b.max.y>.3)
 const v=new V(),rot=new T.Quaternion().setFromAxisAngle(new V(1,0,0),-F.pickAngle)
 for(let i=0;i<F.lanes;i++)for(const n of [40,41,42,43]){
   const {joints,update,body,stance}=operators[i].userData,g=operators[i],fine=i===5?100:40
   const o=F.order(i,n);places.add(o.picked);drops.add(o.offset.toFixed(3))
   let last,held
   for(let j=0;j<=6*fine;j++){
    const q=24+j/fine
    update(o.at+q)
    const base=g.position.clone();base.x-=o.sx
    const pose=F.cartonPose(o,q)
    const panels=[wall(0,1.144,20.65,3.192,.09,.104),wall(0,.796,21.108,3.206,.406,.129),
      wall(.89,2.04,20.334,.714,.44,.068),...sides(pose[0]-o.sx,pose[1]+.019,pose[2],.534,.245,.357,.006).slice(1)]
    for(let m=o.first;m<n;m++)panels.push(wall(pose[0]-o.sx+F.order(o.i,m).offset,pose[1]+.095,pose[2],.142,.152,.186))
    joints.forEach(({arm,shoulder,goal},side)=>{
     const name=side?'right ':'left '
     function check(pt,r,k){
       v.copy(pt).add(base)
       for(const b of panels)record(name+k+'-carton/worktop',b.distanceToPoint(v)-r,q)
       v.y-=F.pickY;v.z-=F.pickZ;v.applyQuaternion(rot)
       for(const b of totes)record(name+k+'-tote',b.distanceToPoint(v)-r,q)
     }
     for(let u=0;u<=20;u++){
       check(goal.clone().lerp(arm.position,u/20),.038+.017*Math.min(1,u/14),'forearm')
       check(arm.position.clone().lerp(shoulder,u/20),.054+.028*Math.sin(u/20*Math.PI),'sleeve')
     }
     record(name+'reach',.588-shoulder.distanceTo(goal),q)
     record(name+'elbow below shoulder',shoulder.y-arm.position.y,q)
     if(last)record(name+'elbow motion',.04-last[side].distanceTo(arm.position)*fine/100,q)
    })
    last=joints.map(a=>a.arm.position.clone())
    assert(Math.abs(body.rotation.x)<.16)
    assert(Math.abs(stance.position.z-21.413)<1e-6)
    if(q>=26&&q<=F.releaseTime){
      const sku=F.articlePose(o,q)
      const quat=new T.Quaternion().setFromAxisAngle(new V(1,0,0),sku[3]||0)
      for(const a of [-.071,.071])for(const b of [-.076,.076])for(const c of [-.093,.093]){
        v.set(a,b,c).applyQuaternion(quat).add(new V(...sku));v.x-=o.sx
        for(const wall of panels)record('article-carton/worktop',wall.distanceToPoint(v)-.001,q)
        v.y-=F.pickY;v.z-=F.pickZ;v.applyQuaternion(rot)
        for(const wall of rims)record('article-tote',wall.distanceToPoint(v)-.001,q)
      }
      // Out of the tote between the neighbours. Those behind come forward only when it is gone.
      v.set(sku[0]-o.sx-F.sourceX,sku[1]-F.pickY,sku[2]-F.pickZ).applyQuaternion(rot)
      const c=Math.cos(F.pickAngle-(sku[3]||0)),e=Math.sin(F.pickAngle-(sku[3]||0))
      for(let s=o.picked+1;s<F.perTote;s++){const [a,b]=F.spot(o.picked,s,q);record('article-next article',Math.max(Math.abs(v.x-a)-.142,Math.abs(v.y-F.stockHeight)-.076-.076*c-.093*e,Math.abs(v.z-b)-.093-.093*c-.076*e),q)}
      // Both wrists keep their place on the article until it is released.
      const grip=joints.map(a=>a.goal.clone().add(g.position).sub(new V(...sku)).applyQuaternion(quat.clone().invert()))
      if(q<=F.dropTime-.03){
        assert(Math.abs(grip[0].x+grip[1].x)<1e-5,'hands not centred on article at '+q)
        if(held)grip.forEach((p,k)=>assert(p.distanceTo(held[k])<1e-5,'article detached at '+q))
        held=grip
      }
      if(q>F.dropTime)assert(Math.abs(sku[1]-(.909+4.905*((F.releaseTime-F.dropTime)**2-(q-F.dropTime)**2)))<1e-6)
    }
   }
 }
 assert(places.size===F.perTote&&drops.size===5,'places '+[...places]+' drops '+[...drops])
 for(const [key,{d,q}] of Object.entries(gaps)){
   console.log(key,Math.round(d*1000),'mm remaining at',q)
 }
 assert(Object.values(gaps).every(a=>a.d>=-1e-6),'Arm collision or unreachable pick')
}
