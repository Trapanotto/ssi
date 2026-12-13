// Test the rendered arm, glove and panels against the station in local metres.
module.exports=function mechanics({F,T,assert,operators}){
 const g=operators[5],{hand,goal,arm,shoulder,update,fingers}=g.userData
 const gaps={},V=T.Vector3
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
 for(const n of [40,41,42]){
   const o=F.order(5,n)
   let last
   for(let j=0;j<=600;j++){
    const q=24+j/100
    update(o.at+q)
    const base=g.position.clone();base.x-=o.sx
    const pose=F.cartonPose(o,q)
    const panels=[wall(0,1.144,20.65,3.192,.09,.104),wall(0,.796,21.108,3.206,.406,.129),
      wall(.89,2.04,20.334,.714,.44,.068),...sides(pose[0]-o.sx,pose[1]+.019,pose[2],.534,.245,.357,.006).slice(1)]
    for(let m=o.first;m<n;m++)panels.push(wall(pose[0]-o.sx+F.order(o.i,m).offset,pose[1]+.095,pose[2],.142,.152,.186))
    function check(pt,r,k){
      v.copy(pt).add(base)
      for(const b of panels)record(k+'-carton/worktop',b.distanceToPoint(v)-r,q)
      v.y-=F.pickY;v.z-=F.pickZ;v.applyQuaternion(rot)
      for(const b of totes)record(k+'-tote',b.distanceToPoint(v)-r,q)
    }
    for(let u=0;u<=20;u++){
      check(goal.clone().lerp(arm.position,u/20),.038+.017*Math.min(1,u/14),'forearm')
      check(arm.position.clone().lerp(shoulder,u/20),.054+.028*Math.sin(u/20*Math.PI),'sleeve')
    }
    for(const side of [-1,1])for(const finger of fingers){
      for(const h of [-.064,-.028,.006])check(new V(finger.position.x,h,side*.047).applyQuaternion(hand.quaternion).add(hand.position),.0055,'finger')
      for(const h of [-.016,.016])check(new V(.065*Math.sign(finger.position.x),h,side*.049).applyQuaternion(hand.quaternion).add(hand.position),.003,'palm')
    }
    record('reach',.588-shoulder.distanceTo(goal),q)
    record('elbow below shoulder',shoulder.y-arm.position.y,q)
    assert(Math.abs(g.userData.body.rotation.x)<.16)
    assert(Math.abs(g.userData.stance.position.z-21.413)<1e-6)
    if(last)record('elbow motion',.04-last.distanceTo(arm.position),q)
    last=arm.position.clone()
    if(q>=26&&q<=F.releaseTime){
      const sku=F.articlePose(o,q)
      const quat=new T.Quaternion().setFromAxisAngle(new V(1,0,0),sku[3]||0)
      for(const a of [-.071,.071])for(const b of [-.076,.076])for(const c of [-.093,.093]){
        v.set(a,b,c).applyQuaternion(quat).add(new V(...sku));v.x-=o.sx
        for(const wall of panels)record('article-carton/worktop',wall.distanceToPoint(v)-.001,q)
        v.y-=F.pickY;v.z-=F.pickZ;v.applyQuaternion(rot)
        for(const wall of rims)record('article-tote',wall.distanceToPoint(v)-.001,q)
      }
      const ref=F.above(sku,.096)
      const delta=hand.position.clone().add(g.position).distanceTo(new V(...ref))
      if(q<=F.dropTime)assert(delta<.00001,'article detached at '+q+' / '+delta)
      else assert(Math.abs(sku[1]-(.909+4.905*((F.releaseTime-F.dropTime)**2-(q-F.dropTime)**2)))<1e-6)
    }
   }
 }
 for(const [key,{d,q}] of Object.entries(gaps)){
   console.log(key,Math.round(d*1000),'mm remaining at',q)
 }
 assert(Object.values(gaps).every(a=>a.d>=-1e-6),'Arm collision or unreachable pick')
}
