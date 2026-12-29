import {lanes,drive,mod,phase,transferIn,transferOut} from './flow.js'

// Each of the 36 vehicles runs on its own local clock. The route is periodic,
// but delays belong to a specific trip. Never skip a piece of a loaded trip.
const dtMax=1/50, period=36, resolution=24, N=period*resolution
const site=i=>-53.2+5.6*i
const offset=id=>phase(Math.floor(id/3))+12*(id%3)
const pose=(id,t)=>drive(mod(t+offset(id),period),site(Math.floor(id/3)))

// Precompute right of way for intersecting routes. The predecessor must
// have vacated every portion of the path swept by the following vehicle.
// The space allowance includes sampling and chassis rotation.
function crossings(){
 const path=Array.from({length:N},(_,j)=>drive(j/resolution))
 const bounds=new Map()
 for(let di=-2;di<=2;di++)for(let dj=-2;dj<=2;dj++){
   if(!di&&!dj)continue
   const delta=Math.round((phase(di)+12*dj)*resolution)
   const table=new Float32Array(N)
   let found=false
   for(let j=0;j<N;j++){
     const [x,z]=path[j]
     let gap=13
     for(let k=0;k<resolution*13;k++){
       const [a,b]=path[mod(j+delta-k,N)]
       if((a+di*5.6-x)**2+(b-z)**2<1.37**2){
         gap=(k-1)/resolution
         found=true;break
       }
     }
     table[j]=gap
   }
   if(!found)continue
   // Brake ahead of a reservation and make the follower's constraint
   // monotone so it can never be required to reverse to restore the gap.
   for(let k=N*2-1;k>=0;k--){
    const j=k%N
    table[j]=Math.min(table[j],table[(j+1)%N]+1/resolution)
   }
   bounds.set(di*8+dj,table)
 }
 return bounds
}
const bounds=crossings()
export class Transit {
 constructor(t){
  this.vehicles=Array.from({length:lanes*3},(_,id)=>({id,offset:offset(id),peers:[]}));this.minute=[]
  for(const a of this.vehicles)for(const b of this.vehicles){
    const di=Math.floor(b.id/3)-Math.floor(a.id/3)
    const table=bounds.get(di*8+(b.id%3)-(a.id%3))
    if(table)a.peers.push({b,table})
  }
  this.reset(t)
 }
 reset(t){
  this.time=t;this.backpressure=false
  for(const a of this.vehicles)Object.assign(a,{clock:t,rate:1,hold:0,blocked:false,waiting:false,angle:0})
 }
 age(o,t){
  if(t<=transferIn||t>=23.14)return t
  const s=this.vehicles[o.bot].clock-o.at
  // A waiting tote stays on the comb. The discharge belt has reserve
  // speed, so the tote can use a later part of the same pick window.
  return Math.min(t,Math.max(transferIn,s+1.15*Math.max(0,s-transferOut)))
 }
 step(dt,person){
  const from=this.time,asked=dt
  while(dt>1e-9){
    const h=Math.min(dtMax,dt)
    this.tick(h,person)
    dt-=h
  }
  this.note(asked,this.time-from)
  return this.time
 }
 // The last minute in parts of a second: how long the plant should have run and how long it has.
 note(asked,ran){
  const l=this.minute;if(l.length&&l.at(-1)[0]<1){l.at(-1)[0]+=asked;l.at(-1)[1]+=ran}else l.push([asked,ran])
  if(l.length>60)l.shift()
 }
 get share(){const sum=k=>this.minute.reduce((n,q)=>n+q[k],0);return sum(0)?sum(1)/sum(0):1}
 tick(h,person){
  let limit=Infinity
  for(const a of this.vehicles){
    const f=mod(a.clock+a.offset,period)
    const [x,z]=drive(f,site(Math.floor(a.id/3)))
    let stop=false
    if(person&&Math.abs(x-person.x)<5&&Math.abs(z-person.z)<5){
      const d2=(x-person.x)**2+(z-person.z)**2
      stop=d2<(a.hold>0?1.65:1.39)**2
      for(let j=1;j<=5&&!stop;j++){
        const [u,v]=pose(a.id,a.clock+.12*j)
        const gap=(u-person.x)**2+(v-person.z)**2
        stop=gap<1.32**2&&gap<d2
      }
      a.near=d2<1.03**2
    }else a.near=false
    a.hold=stop?.38:Math.max(0,a.hold-h)
    a.blocked=a.hold>0
    a.x=x;a.z=z
    // A full approach cannot take another tote, and a station cannot
    // pick until the preceding delivery can physically reach it.
    const cycle=a.clock-f
    if(f<20.16)limit=Math.min(limit,cycle+(f<6.5?15.3:20.29+.94*Math.max(0,f-transferOut)))
    limit=Math.min(limit,a.clock+10)
  }
  // Back-pressure only when the last free buffer/transfer window is
  // exhausted. Local clocks and pedestrian release timers continue.
  this.backpressure=limit<=this.time+1e-7
  const target=this.time+Math.min(h,Math.max(0,limit-this.time))
  for(const a of this.vehicles){
   const f=mod(a.clock+a.offset,period)
   const k=Math.floor(f*resolution)
   let free=Infinity,brake=Infinity
   for(const {b,table} of a.peers){
    const available=b.clock-a.clock+table[k]-1/resolution
    free=Math.min(free,available)
    brake=Math.min(brake,available+(b.blocked||b.waiting?0:b.rate*.18))
   }
   const maximum=1+Math.min(.25,(this.time-a.clock)*1.7+.04)
   const want=a.blocked?0:Math.min(maximum,Math.sqrt(Math.max(0,6*brake)))
   a.waiting=want<.28&&!a.blocked
   a.rate=a.near?0:Math.max(0,Math.min(a.rate+1.65*h,Math.max(want,a.rate-3.1*h)))
   a.next=Math.max(a.clock,Math.min(target,a.clock+h*a.rate,a.clock+Math.max(0,free)))
  }
  for(const a of this.vehicles){
    const [x,z]=pose(a.id,a.next)
    a.angle+=Math.hypot(x-a.x,z-a.z)/.097
    a.clock=a.next
  }
  this.time=target
 }
}

