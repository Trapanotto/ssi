// The route train between WA 08, the small parts, the tour lanes and the kitting: a day from several starting times, one of
// them with a visitor who keeps standing in the way. Nobody waits for ever, nothing gets lost and nobody walks through the train.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const M=(()=>{const m={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({stdin:{contents:"export * as T from 'three';export * from './ancillary.js';export {buildRouteTrain} from './routetrain.js'",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text)(m,m.exports,require);return m.exports})()
const {T,Ancillary,leg,along,stops,frames,perCage}=M,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const pools=Function('return '+/size=(\{pallet:[^}]*\})/.exec(fs.readFileSync(path.join(__dirname,'annex.js'),'utf8'))[1])()
// Distance ahead of and beside a part of the train.
const beside=([x,z,a],u,v)=>[(u-x)*Math.cos(a)+(v-z)*Math.sin(a),(v-z)*Math.cos(a)-(u-x)*Math.sin(a)]

function day(start,guest){
 const a=new Ancillary(),t=a.train,m=a.runner,b=a.builder,hours=24,dt=.1,since=new Map(),spots=[],seen={},most={}
 // The visitor stands on the track, beside the frames, in the aisles of the people and in the yard, four minutes each time.
 for(const w of ['WK','KT','TW','KD','DK']){const l=leg(...w);for(let s=1;s<l.len;s+=4){const [x,z]=along(l,s);spots.push([x,z],[x+.9,z+.4])}}
 spots.push([72.35,8],[72.35,12],[76.6,11],[74.8,15.2],[66,-20],[66,-24],[41,-25.7],[36,-25.7],[43,-12],[45,-9.2],[41.5,-9.4],[76.6,15],[73.5,-15.6],[59.3,-15.6],[59.3,-27])
 let visitor=null,halt=0,longest=0,wait=0,trips=0,seven=0,full=0,last=null,loads=new Map(),km=0,early=0,late=0,on=0,total,debt=0
 for(let k=0;k<hours*36000;k++){
  const before=[m.x,m.z,m.aboard]
  if(guest&&k%6000===0){const p=spots[(k/6000*37)%spots.length];visitor=k/6000%5===4?null:{x:p[0],z:p[1]}}if(guest&&k%6000===2400)visitor=null
  a.step(dt,start+k*dt,visitor)
  const at='after '+(a.time/3600).toFixed(2)+' h from '+start
  for(const q of a.movers){if(!q.blocked){since.delete(q);continue}if(!since.has(q))since.set(q,a.time);const w=a.time-since.get(q);if(w>wait)wait=w;assert(w<(guest?600:300),q.name+' waits for ever for '+q.blocker+' '+at)}
  if(t.v>.001){assert(m.aboard,'drives off without its driver '+at);if(halt){longest=Math.max(longest,halt);halt=0;trips++
    const tour=t.slots.map(s=>s.load?.tour).filter(Boolean);if(t.stop==='T'&&tour.length){seven++;assert(tour.length===4&&new Set(tour).size===1,'half a tour leaves the lanes '+at)}if(t.stop==='K'&&t.goal==='T'){on++;full+=tour.length}
    assert(t.stop!=='K'||t.slots.every(s=>!s.load||s.load.tour||s.load.kit),'a returned cage finds no place in the picking zone '+at)}}
  else{halt+=dt;assert(halt<1200,'the train stands at '+stops[t.stop].name+' for ever: '+m.state+' '+at)}
  const p=[t.x,t.z,t.a];if(last){assert(Math.hypot(p[0]-last[0],p[1]-last[1])<.17,'the train jumps '+at);assert(Math.abs(wrap(p[2]-last[2]))<.09,'the train snaps round '+at)}last=p
  if(!m.aboard&&!before[2])km+=Math.hypot(m.x-before[0],m.z-before[1])/1000
  // On foot the driver keeps out of the frames, and out of the tractor unless it is to step on or off.
  if(!m.aboard){const x=m.x-.38*Math.cos(m.a),z=m.z-.38*Math.sin(m.a)
   for(const d of /^Steigt/.test(m.state)?frames:[0,...frames]){const [u,v]=beside(d?t.pose(d):p,x,z);assert(Math.abs(u)>(d?.75:1.2)||Math.abs(v)>.74,'the driver walks through the train '+at+' '+m.state)}}
  if(k%5===0){
   const held=[...a.fill.flat(),...a.empties.flat(),...a.lanes.flatMap(l=>l.slots),a.stack,a.used,...a.block,...a.store.flat(),...a.supply,...a.parcel.slots,...a.near,...a.yard.slots,...a.kits,...t.slots,...Object.values(a.docks).flatMap(d=>d.slots),...a.movers].map(s=>s.load).filter(Boolean)
   assert(held.length===a.loads.size&&new Set(held).size===held.length,'a load has no place or two '+at)
   for(const l of a.loads){const q=loads.get(l);if(q)assert(Math.hypot(l.x-q[0],l.z-q[1])<1.2,l.type+' jumps '+at);loads.set(l,[l.x,l.z])}for(const l of loads.keys())if(!a.loads.has(l))loads.delete(l)
   // Full against empty: a cage that is not in the hall is owed by the carrier.
   const cages=[...a.loads].filter(l=>['cage','parcels','displays'].includes(l.type)).length+a.owed.cages;assert.equal(cages,total??=cages,'a roll cage is missing '+at);debt=Math.max(debt,a.owed.cages)
   // Kitting: every full tote that came in is waiting, in work or has become a display, and every display is accounted for.
   // A delivery counts as soon as the driver has let go of it.
   const c=a.kitting,work=c.goods-c.made-a.kits.reduce((n,s)=>n+(s.load?.kit?0:s.load?.full||0),0),shown=[...a.loads].reduce((n,l)=>n+l.displays,0)
   assert(work===0||work===1,'kitting has '+work+' totes in work '+at);assert.equal(c.made,shown+a.displays,'a display is missing '+at)
  }
  if(k%600===0){const n={};for(const l of a.loads)n[l.type]=(n[l.type]||0)+1;for(const q in n)most[q]=Math.max(most[q]||0,n[q]);if(k<36000*4)early=Math.max(early,a.loads.size);if(k>36000*20)late=Math.max(late,a.loads.size)}
 }
 for(const q in most)assert(most[q]<=pools[q],most[q]+' loads of the type '+q+', but only '+pools[q]+' models')
 assert(late<early+8,'more and more loads: '+early+' at first, '+late+' in the end')
 assert(debt<=22&&a.block.filter(s=>s.load).length>7,'the carrier owes '+debt+' cages, the reserve holds '+a.block.filter(s=>s.load).length)
 const per=n=>(n/hours).toFixed(1),line=`${guest?'with a visitor ':''}from ${start}: ${per(a.picked)} totes, ${per(a.displays)} displays and ${per(trips)} trips per hour, ${(full/on).toFixed(1)} cages to the lanes, longest stop ${Math.round(longest)} s, longest wait ${Math.round(wait)} s, driver on foot ${per(km)} km/h, models in use: ${Object.keys(pools).map(q=>q+' '+(most[q]||0)+'/'+pools[q]).join(', ')}`
 console.log('Route train a day OK '+line)
 assert(a.picked>hours*(guest?115:130),'only '+per(a.picked)+' totes per hour');assert(a.displays>hours*7,'only '+per(a.displays)+' displays per hour');assert(seven>hours*1.8&&trips>hours*9,'too few trips');assert(km<hours*1.4,'the driver walks as far as before')
}
if(process.argv[2]){day(+process.argv[2],!!process.argv[3]);process.exit()}

// ---- The track: no bend tighter than the frames can follow, every leg starts and ends exactly at its stops.
for(const w of ['WK','KT','TW','KD','DK']){
 const l=leg(...w),a=new Ancillary(),t=a.train,[p,q]=[along(l,l.len),stops[w[1]].at];assert(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6,w+' misses its stop')
 let bend=0,off=0;for(let s=.5;s<l.len-.5;s+=.1)bend=Math.max(bend,Math.abs(wrap(along(l,s+.25)[2]-along(l,s-.25)[2]))/.5)
 t.way=l;for(t.s=7.2;t.s<l.len;t.s+=.1)for(const d of frames){const [x,z]=t.pose(d),[u,v]=along(l,t.s-d);off=Math.max(off,Math.hypot(x-u,z-v))}
 assert(bend<1/2.3,w+' bends too sharply: '+(1/bend).toFixed(2)+' m');assert(off<.05,w+' frame leaves the track by '+off.toFixed(3)+' m')
}
// ---- What is drawn: every cage sits in its frame, and the rails carry it instead of running through its floor.
{
 const none=()=>{},scene=new T.Group(),group=(x=0,y=0,z=0,p=scene)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g},a=new Ancillary(),t=a.train
 const r=M.buildRouteTrain({scene,train:t,group,box:none,tube:none,glow:none,sign:none,logoPlate:none,line:none,solid:none,shadow:none,range:none}),eye=new T.Vector3();let rides=0,lifted=0
 for(let k=0;k<72000;k++){a.step(.05,5000+k*.05,null);if(k%4)continue;r.view(k*.05,eye.set(t.x+3,1.7,t.z))
  t.slots.forEach((s,i)=>{const l=s.load;if(!l)return;const {t:g,rails}=r.cars[i];assert(Math.hypot(g.position.x-l.x,g.position.z-l.z)<.01,'cage beside its frame');assert(Math.abs(wrap(2*(-g.rotation.y-l.a)+Math.PI))<.02,'cage crooked in its frame')
   const gap=.175+l.y-(.165+rails.position.y);assert(gap>-.001,'rail in the floor of a cage');if(t.v>.1){rides++;if(gap<.001)lifted++}})
  // Riding or not, the driver stands where the platform is.
  if(a.runner.aboard){const [u,v]=beside([t.x,t.z,t.a],a.runner.x-.38*Math.cos(a.runner.a),a.runner.z-.38*Math.sin(a.runner.a));assert(Math.abs(u+.3)<.01&&Math.abs(v)<.01,'driver beside the platform')}
 }
 assert(rides>1000&&lifted===rides,'cages roll along on the floor')
 // The four viewpoints beside the stops hold nobody up.
 for(const [k,[x,z]] of Object.entries(r.spots)){const b=new Ancillary();let way=0,held=0;for(let i=0;i<24000;i++){const p=[b.train.x,b.train.z];b.step(.1,5000+i*.1,{x,z});way+=Math.hypot(b.train.x-p[0],b.train.z-p[1]);held=b.movers.some(m=>m.yielding)?held+.1:0;assert(held<.5,'the viewpoint at '+stops[k].name+' holds up '+b.movers.filter(m=>m.yielding).map(m=>m.name))}assert(way>300,'only '+way.toFixed(0)+' m with somebody at '+stops[k].name)}
 console.log('Route train: tracks, frames, cages and viewpoints OK')
}
// ---- Lanes and picking zone full to the last place, with few or many empty totes, or with the last cage still in the
// lorry: everything gets moving again.
for(const [laden,out] of [[0,0],[6,0],[5,1]]){
 const a=new Ancillary(),fill=(s,f)=>{if(!s.load)a.create('cage',s);Object.assign(s.load,f)},drop=s=>{a.loads.delete(s.load);s.load=null}
 for(const l of a.lanes.slice(4)){for(const s of l.slots)fill(s,{totes:perCage,full:perCage,tour:l.tour});l.ready=true}
 for(const s of a.fill[1])fill(s,{totes:perCage,full:perCage})
 a.empties[1].forEach((s,i)=>{if(i<a.empties[1].length-out)fill(s,{totes:i<laden?perCage:0});else if(s.load)drop(s)})
 for(const s of a.docks.cages.slots.slice(out))if(s.load)drop(s)
 assert.equal(a.circuit().cages,a.zone);for(let k=0;k<108000;k++)a.step(.1,5000+k*.1,null);assert(a.picked>3*115,'full to the last place with '+laden+' cages of empty totes: only '+a.picked+' totes in three hours')
}
console.log('Route train: full to the last place OK')
// ---- Somebody steps in front of the train or between it and the yard: it stops short of them and goes on afterwards.
for(const ahead of [1.7,3,5]){
 const a=new Ancillary(),t=a.train;let n=0;while(!(t.v>1.6&&t.stop==='W')&&n++<20000)a.step(.05,5000+n*.05,null)
 const [x,z]=along(t.way,t.s+ahead),guest={x,z};let near=9;for(let k=0;k<2400;k++){a.step(.05,6000+k*.05,guest);const [u,v]=beside([t.x,t.z,t.a],x,z);if(Math.abs(v)<.8)near=Math.min(near,u-.97)}
 assert(t.v===0&&near>.15,'the train runs into somebody '+ahead+' m ahead: '+near.toFixed(2));const s=t.s;for(let k=0;k<1200;k++)a.step(.05,7000+k*.05,null);assert(t.s>s+5||t.stop!=='W','the train does not go on')
}
console.log('Route train: stops for people OK')
for(const args of [[5000],[333],[1000,'visitor']])require('node:child_process').spawn(process.execPath,[__filename,...args],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
