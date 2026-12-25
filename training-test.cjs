// Practice ground over three hours: the truck stays inside its marks, clear of cones and people,
// follows its wheels without jumps, and the pallet always comes back to its place.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './training.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const b=new M.Training(),dt=.05;let past=null,halts=0,box=[99,-99,99,-99]
for(let t=0;t<10800;t+=dt){
 const eye=t%700>200&&t%700<230?{x:M.C.x+2.3,z:M.C.z-2.4}:null;b.step(dt,eye);const m=b.truck,p=b.pallet,c=Math.cos(m.a),s=Math.sin(m.a);if(b.halt)halts++
 for(const [f,w] of [[1.9,.55],[1.9,-.55],[-1.75,.56],[-1.75,-.56]]){const x=m.x+c*f-s*w,z=m.z+s*f+c*w;box=[Math.min(box[0],x),Math.max(box[1],x),Math.min(box[2],z),Math.max(box[3],z)];for(const q of M.watchers)assert(Math.hypot(x-q.x,z-q.z)>.6,'truck at a person '+t.toFixed(1))}
 for(const [qx,qz] of M.cones){const dx=qx-m.x,dz=qz-m.z,f=dx*c+dz*s,w=Math.abs(dz*c-dx*s);assert(f<-1.88||f>(p.on?2.15:1.95)||w>(f<1?.70:p.on?.56:.45),'cone run over at '+t.toFixed(1))}
 if(!p.on)assert(Math.hypot(p.x-M.stand.x,p.z-M.stand.z)<.02&&p.y<.02,'pallet off its place '+JSON.stringify(p))
 const now=[m.x,m.z,m.lift,p.x,p.z,p.y];if(past)now.forEach((v,i)=>{const q=Math.abs(v-past[i])/dt;assert(q<1.8,`jump ${i} at ${t.toFixed(1)}: ${q.toFixed(2)}`)});past=now
}
assert(box[0]>-14.2&&box[1]<-2.2&&box[2]>49.4&&box[3]<57.5,'leaves the ground '+box.map(v=>v.toFixed(2)));assert(b.rounds>=60&&halts>0,'rounds '+b.rounds)
console.log(`Truck training OK: ${b.rounds} rounds in 3 h, ground ${box.map(v=>v.toFixed(1)).join(' ')}`)
