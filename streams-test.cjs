// streams.js against the model. The list is typed in by hand, this keeps it true: rates at most 10 % off, gates and ways
// where the goods really run, colours to tell apart, and a map, flights, signs and a README that say the same.
const assert=require('node:assert/strict'),read=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,f),'utf8')
const files=['streams','flowmap','tour','waysigns','plan','south','yard','flow','loading','ancillary','stock','autostore','packline','sorter','totes','tours','depal','channel','spur','combine']
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:files.map(f=>`export * as ${f} from './${f}.js'`).join('\n'),resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const {streams,streamOf,beside,besideOf,cube}=M.streams,{NORTH}=M.plan,near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),dt=.05
// Where goods have been, on a grid of half a metre. Empties apart: they have ways of their own.
const track={},seen=(key,x,z)=>{assert(Number.isFinite(x+z),key);(track[key]??=new Set()).add(Math.round(2*x)+','+Math.round(2*z))}
// rate: what the model does each hour. load: cubic metres an hour that every stream sends through its gates.
const rate={},load={}
// node streams-test.cjs halle|paletten|pakete|filialen|texte: one part on its own, without a name all of them. Stream 1 is
// measured in two places: in the main hall, and from the spur on together with the parcels of the annex.
const parts=['halle','paletten','pakete','filialen','texte'],only=process.argv.slice(2);for(const p of only)assert(parts.includes(p),'unknown part '+p)
const on=p=>!only.length||only.includes(p),measured=streams.filter((s,i)=>on(parts[i])||i===0&&on('pakete'))
const due=(s,annex)=>s.no!==1||on(annex?'pakete':'halle')
// ---- Rates and tracks: main hall, from the timetable over one turn of the lorries at WA 09 and WA 11.
if(on('halle')){
 const F=M.flow,L=M.loading,h=3600/L.boxPeriod,n={item:0,fill:0,box:0,tour:0,pallet:0,south:0,cross:0},wood=F.palletDoor()
 for(let i=0;i<F.lanes;i++)for(let k=0;k<L.boxPeriod/12;k++){const o=F.order(i,k);n.item++;if(F.drained(o))n.fill++;if(!o.terminal)continue;n.box++;if(o.pallet)n.pallet++;else if(o.south)n.south++;else if(o.cross)n.cross++;else if(o.chute>=0)n.tour++}
 // Every tote comes back from the stations, part-used ones by bot. Only the empty ones cross the hall, to be filled again. A pallet of a lorry fills twelve of them.
 rate.renner={unload:3*3600/F.palletBeat,fill:n.fill*h,tote:n.item*h,empty:n.fill*h,pack:n.box*h,tours:n.tour*h,loose9:F.boxDoor(25).count*h,wood:wood.rows.length*3600/wood.period,loose11:F.boxDoor(45).count*h}
 assert(Math.abs(rate.renner.fill*F.perTote/F.palletSize/rate.renner.unload-1)<.01,'more is filled than comes in');assert(Math.abs(n.pallet*h/F.perPallet/rate.renner.wood-1)<.01,'pallets and their cartons')
 load.renner=Object.fromEntries([['WA 08',rate.renner.tours],['WA 09',rate.renner.loose9],['WA 10',n.pallet*h],['WA 11',rate.renner.loose11]].map(([g,k])=>[g,k*cube.carton]))
 for(let i=0;i<F.lanes;i++)for(let k=0;k<8;k++){
  const o=F.order(i,k);for(let t=o.start;t<o.end;t+=.4){const p=F.articlePose(o,t);seen('renner',p[0],p[2])}
  for(let t=F.releaseTime;t<o.until;t+=.4){const p=F.totePose(o,t);seen('renner back',p[0],p[2])}
 }
 // The cartons of the four chutes go on to WA 08 in roll cages, by hand.
 const a=new M.ancillary.Ancillary();for(let k=0,t=5000;k<54000;k++){a.step(.1,t+=.1);if(k%10)continue;for(const c of a.chutes)for(const b of c.queue)seen('renner',M.ancillary.slide.pose(b.s)[0],c.z);for(const l of a.loads)if(l.boxes)seen('renner',l.x,l.z)}
 // What the packing lines close leaves the hall again, one way or another.
 const out=rate.renner.tours+rate.renner.loose9+rate.renner.loose11+(n.pallet+n.south+n.cross)*h;assert(Math.abs(out/rate.renner.pack-1)<.01,'cartons get lost: '+out+' of '+rate.renner.pack)
}
// ---- Pallet store: five hours after one hour of start-up.
if(on('paletten')){
 const I=new M.stock.Inventory(),P=M.stock,hours=5,done=new Set(),out=[[0,0],[0,0]],each=f=>{for(const l of I.lanes)f(l)};let first
 for(let k=0;k<(hours+1)*7200;k++){
  I.advance(.5);if(k===7200){first=[...I.lanes.map(l=>l.arrivals),I.stats.returns];for(const u of I.units)if(u.delivered)done.add(u)}
  if(k<7200)continue
  for(const u of I.units)if(u.delivered&&!done.has(u)){done.add(u);out[I.docks.indexOf(u.dock)][+u.l.manual]++}
  if(k%2)continue
  for(const u of I.units){
   const p=P.palletPose(u,I.time),empty=u.l.manual&&u.out!==undefined;if(p)seen(empty?'paletten back':'paletten',p[0],p[2]+NORTH)
   // The empty pallet moves over to the gate, under the next cartons it is a load again.
   if(p&&u.l.manual&&I.time-u.start<6)seen('paletten back',p[0],p[2]+NORTH)
   // Cartons out of a container, and those picked by hand.
   if(u.l.manual&&(u.state==='input'||empty&&!u.delivered))for(let j=0;j<4;j++){const c=P.casePose(u,I.time,j);if(c)seen('paletten',c[0],c[2]+NORTH)}
  }
 }
 const came=manual=>{let n=0;I.lanes.forEach((l,i)=>{if(!!l.manual===manual)n+=l.arrivals-first[i]});return n/hours}
 const back=(I.stats.returns-first.at(-1))/hours,[[a,b],[c,d]]=out;rate.paletten={unload:came(false)-back,returns:back,container:came(true),full:(a+c)/hours,picked:4*(b+d)/hours,wa03:a/hours,wa04:4*d/hours}
 load.paletten=Object.fromEntries(out.map(([full,manual],k)=>[I.docks[k].name,(12*full+4*manual)/hours*cube.collo]))
}
// ---- Annex: both halves on their own, two hours after one and a half.
if(on('pakete')){
 const g=new M.autostore.AutoStore(),wall=g.wall,pack=wall.line,sort=wall.sorter,start=5400,hours=2;let a
 // The hall hands over its cartons at the spur, its clock runs on beside that of the annex.
 const spur=wall.spur,both=wall.combine,count=()=>[g.stats.filled,g.stats.delivered,pack.stats.parcels,spur.stats.merged,both.stats.joined]
 for(let k=0;k<(start+hours*3600)/dt;k++){
  if(k===start/dt)a=count();g.step(dt,null);spur.feed(5000+k*dt,g.real);both.feed(5000+k*dt,g.real);if(k%20||k<start/dt)continue
  for(const c of spur.cartons)seen('renner',M.flow.southX,M.spur.fromZ+c.s)
  for(const c of both.cartons){const [x,,z]=M.combine.place(c.s,c.y);seen('renner',x,z)}
  for(const r of g.robots)if(r.held)seen('langsamdreher',r.x,r.z);for(const p of g.ports)for(const c of [p.into,p.out])seen('langsamdreher',...M.autostore.centre(...c))
  for(const m of [...wall.putters.filter(m=>m.hand.length),...wall.packers.filter(m=>m.order)])seen('langsamdreher',m.x,m.z)
  for(const p of pack.parcels)seen(p.big&&!p.both?'renner':'langsamdreher',...M.packline.full.at(p.s))
  sort.load.forEach((p,i)=>{if(p){const q=sort.place(p,1,i);seen(p.big&&!p.both?'renner':'langsamdreher',q.x,q.z)}});for(const m of sort.people)for(const who of ['langsamdreher','renner'])seen(who,m.x,m.z)
 }
 const b=count().map((v,i)=>(v-a[i])/hours);rate.langsamdreher={refill:b[0],pick:b[1],parcel:b[2]};Object.assign(rate.renner??={},{south:b[3],joined:b[4]})
 M.sorter.docks.forEach((d,k)=>{const part=M.sorter.tours.reduce((n,t)=>n+(t.dock===k?t.weight:0),0)/sort.weight;(load.langsamdreher??={})[d.name]=b[2]*cube.parcel*part;(load.renner??={})[d.name]=b[3]*cube.carton*part})
}
if(on('filialen')){
 const line=new M.totes.ToteLine(dt,1150),tours=new M.tours.Tours(line),pick=new M.depal.CasePick(line),store=pick.store,start=5400,hours=4;let a
 const count=()=>[store.stats.stored,line.stats.in,tours.stats.loaded,pick.back.stats.totes]
 for(let k=0;k<(start+hours*3600)/dt;k++){
  if(k===start/dt)a=count();line.step();if(k%20||k<start/dt)continue
  for(const l of [line.totes,line.pallets,tours.pallets,pick.pallets,store.main,store.docks.flatMap(d=>d.d?[]:d.list),[store.car.held]])for(const o of l)if(o)seen('filialen',o.x,o.z);for(const o of [...pick.totes,...pick.back.pallets,...pick.back.loose])seen(o.full?'filialen':'filialen back',o.x,o.z)
 }
 const b=count().map((v,i)=>(v-a[i])/hours);rate.filialen={unload:b[0],tote:b[1],load:b[2],empty:b[3]};load.filialen={'WA 16':2*b[1]*cube.half}
}
const rates=s=>Object.entries(s.rates).filter(([k])=>due(s,k==='south'||k==='joined'))
for(const s of measured){
 assert.deepEqual(rates(s).map(([k])=>k).sort(),Object.keys(rate[s.key]).sort(),s.name+': every rate has its measurement')
 for(const [k,[n,unit]] of rates(s)){const m=rate[s.key][k];assert(Math.abs(n/m-1)<=.10,s.name+' '+k+': the list says '+n+' '+unit+', the model does '+m.toFixed(1))}
}
if(measured.length)console.log('Rates OK',measured.map(s=>s.no+': '+rates(s).map(([k,[n]])=>k+' '+n+'/'+rate[s.key][k].toFixed(0)).join(', ')).join(' | '))
// ---- Gates: number and place as on the doors.
const gate={'R 01':[-80,M.yard.RMA+NORTH]},two=n=>String(n).padStart(2,'0');M.stock.gateZ.forEach((z,k)=>gate['WA '+two(3+k)]=[80,z+NORTH])
M.stock.rows.forEach((z,i)=>gate['WE '+two(i+1)]=[-80,z-2.25+NORTH]);for(const k of [0,1,2])gate['WE '+two(7+k)]=[-80,M.flow.dockZ(k)];[5,15,25,35,45].forEach((z,k)=>gate['WA '+two(7+k)]=[80,z])
for(const [side,z,name] of M.south.annexDocks)gate[name.replace(/ +/,' ')]=[80*side,z]
for(const s of on('texte')?streams:measured){
 const own=[...s.gates.in,...s.gates.out],ends=s.ways.flatMap(w=>[w.at[0],w.at.at(-1)]).filter(p=>Math.abs(p[0])===80)
 for(const g of own)assert(gate[g]&&ends.some(p=>near(p,gate[g])<.1),s.name+': no way ends at '+g)
 // The line is as wide at the gate as the goods that leave there.
 for(const g of s.gates.out)if(load[s.key]&&due(s,/1[45]$/.test(g))){const v=s.volume*s.ways.filter(w=>!w.back&&near(w.at.at(-1),gate[g])<.1).reduce((n,w)=>n+M.flowmap.partAt(w,1),0);assert(Math.abs(v/load[s.key][g]-1)<=.10,s.name+': '+v.toFixed(1)+' m³/h drawn at '+g+', the model sends '+load[s.key][g].toFixed(1))}
 for(const p of ends)assert([...own,'R 01','WE 20'].some(g=>near(p,gate[g])<.1),s.name+': unknown gate at '+p)
 for(const w of s.ways)if(!w.back){const [p,q]=[w.at[0],w.at.at(-1)];assert(p[0]!==80&&q[0]!==-80,'a way runs in at the exit '+p)}
 // Labels in the margin stand level with their gates.
 for(const l of s.labels)if(l.gate){const z=l.gate.match(/\d+/g).map(n=>gate[l.gate.split(' ')[0]+' '+two(+n)][1]);assert(l.at[1]>=Math.min(...z)-3.7&&l.at[1]<=Math.max(...z)+3.7,'label '+l.gate+' is not at its gate')}
}
// ---- Ways: every one lies where goods really move, hangs together, and no busy stretch of the plant is missing.
const {trace,partAt}=M.flowmap,far=(set,x,z,most=8)=>{let best=most;const i=Math.round(2*x),j=Math.round(2*z),n=2*Math.ceil(best);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const d=Math.hypot(a,b)/2;if(d<best&&set.has((i+a)+','+(j+b)))best=d}return best}
const line=(a,b,p)=>{const [x,z]=[b[0]-a[0],b[1]-a[1]],u=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return near(p,[a[0]+u*x,a[1]+u*z])}
const inside=(s,p,m=0)=>s.area.some(([x0,z0,x1,z1])=>p[0]>x0-m&&p[0]<x1+m&&p[1]>z0-m&&p[1]<z1+m)
// Stream 1 from its two outlets on.
const spurred=([x,z])=>z>64||z>48.5&&Math.abs(x-M.flow.southX)<1||z>27.5&&Math.abs(x-M.flow.crossX)<1
const report=[]
for(const s of measured){
 let worst=0
 for(const w of s.ways){
  const set=track[s.key+(w.back?' back':'')]
  for(const [x,z] of trace(w.at))if(due(s,spurred([x,z]))){const d=far(set,Math.max(-79,Math.min(79,x)),z);worst=Math.max(worst,d);assert(d<=3,s.name+': nothing runs at '+[x,z].map(v=>v.toFixed(1))+(w.back?' (empties)':'')+', nearest '+d)}
  if(w.back)continue
  // Where ways meet end to end nothing gets lost and nothing is added.
  for(const p of [w.at[0],w.at.at(-1)])if(Math.abs(p[0])!==80&&!inside(s,p,5)){
   const own=s.ways.filter(v=>!v.back),at=(v,q)=>near(q,p)<.05;if(own.some(v=>!at(v,v.at[0])&&!at(v,v.at.at(-1))&&v.at.some((q,i)=>i&&line(v.at[i-1],q,p)<.05)))continue
   const into=own.filter(v=>at(v,v.at.at(-1))).reduce((n,v)=>n+partAt(v,1),0),on=own.filter(v=>at(v,v.at[0])).reduce((n,v)=>n+partAt(v,0),0);if(into&&on)assert(Math.abs(into-on)<.03,s.name+': '+into.toFixed(2)+' come to '+p+', '+on.toFixed(2)+' go on')
  }
  // Along the sorter the goods leave over chutes: a way with next to nothing left on it may end or begin anywhere.
  for(const [p,part] of [[w.at[0],partAt(w,0)],[w.at.at(-1),partAt(w,1)]])assert(part<.06||Math.abs(p[0])===80||inside(s,p,5)||s.ways.some(v=>v!==w&&!v.back&&v.at.some((q,i)=>i&&line(v.at[i-1],q,p)<.7)),s.name+': loose end at '+p)
 }
 // The other way round: goods outside their store run along a line of the plan. Room for buffers and pick places.
 const paths=s.ways.map(w=>trace(w.at)),all=[...track[s.key]].map(c=>c.split(',').map(v=>v/2)).filter(p=>Math.abs(p[0])<79&&!inside(s,p,2)),off=all.filter(p=>!paths.some(q=>q.some((b,i)=>i&&line(q[i-1],b,p)<4)))
 report.push(s.no+': '+worst.toFixed(1)+' m, '+(100*off.length/all.length).toFixed(1)+' %');assert(off.length<.05*all.length,s.name+': goods run off the plan at '+off.slice(0,8).map(p=>p.join('/')).join(' '))
}
if(measured.length)console.log('Ways OK, furthest from the goods and goods beside every way',report.join(' | '))
// ---- Colours: legible on the plan by day and night, over dimmed racks too, and told apart with red-green blindness.
if(on('texte')){
 const lin=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4,rgb=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16))),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
 const against=(a,b)=>{const [x,y]=[lum(rgb(a)),lum(rgb(b))].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
 const lab=([r,g,b])=>{const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
 // Machado, Oliveira and Fernandes 2009, full deficiency.
 const eyes={normal:[1,0,0,0,1,0,0,0,1],protan:[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],deutan:[.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881]}
 const look=(h,m)=>{const c=rgb(h);return lab([0,3,6].map(i=>Math.max(0,Math.min(1,m[i]*c[0]+m[i+1]*c[1]+m[i+2]*c[2]))))},least={}
 for(const [who,m] of Object.entries(eyes)){least[who]=Infinity;for(const a of streams)for(const b of streams)if(a.no<b.no)least[who]=Math.min(least[who],100*Math.hypot(...look(a.colour,m).map((v,i)=>v-look(b.colour,m)[i])))}
 assert(least.normal>15&&least.protan>8&&least.deutan>8,'colours too close '+JSON.stringify(least))
 // 3:1 for lines and arrows, 4.5:1 for the dark number on its disc.
 const dimmed=read('warehouse.js').match(/flows\?'(#[0-9a-f]{6})'/)?.[1];assert(dimmed,'colour of the racks under the layer')
 for(const s of streams)for(const [b,min] of [[M.flowmap.ground,3],[dimmed,3],['#262f39',3],['#0b1218',4.5]])assert(against(s.colour,b)>=min,s.name+' on '+b+' '+against(s.colour,b).toFixed(2))
 console.log('Colours OK, smallest distance',Object.entries(least).map(([k,v])=>k+' '+v.toFixed(1)).join(', '))
}
// ---- Labels: inside the sheet, none on another one, in German and with longer English words.
if(on('texte')){
 const c=require('@napi-rs/canvas').createCanvas(10,10).getContext('2d'),of=grow=>M.flowmap.labels((t,b)=>{c.font=(b?'bold ':'')+M.flowmap.font*10+'px Arial';return grow*c.measureText(t).width/10})
 for(const grow of [1,1.12]){const l=of(grow).map(q=>[Math.min(q.dot-q.r,q.box[0]),q.box[1],Math.max(q.dot+q.r,q.box[0]+q.box[2]),q.box[1]+q.box[3],(q.gate??'')+' '+q.rate]);l.forEach((a,i)=>l.slice(i+1).forEach(b=>assert(a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1],'labels on each other: '+a[4]+' / '+b[4])))}
}
// ---- Flights: the first one stream after the other, from its store to its gate, the second one past the stations.
if(on('texte')){
 const {flights,length,stretches,factOf}=M.tour,{rundflug:a,stationen:b}=flights,colour=stretches(a.shots).map(l=>l.c)
 assert(a.shots.length>=23&&a.shots.length<=33&&length(a.shots)>=240&&length(a.shots)<=300&&length(b.shots)<=230,'length '+a.shots.length+' '+length(a.shots)+' '+length(b.shots))
 assert.deepEqual(colour.slice(1),streams.map(s=>s.colour),'one stretch for each stream, in order')
 for(const s of streams){
  const l=a.shots.filter(q=>q.stream===s.no),last=l.at(-1);assert(l[0].title===s.store&&l[0].text===s.role,s.name+' begins with its store');assert(s.gates.out.some(g=>last.title.includes(g)),s.name+' ends at its gate: '+last.title)
  for(const g of s.gates.out)assert(l.some(q=>q.title.includes(g)||/WA (\d+) (und|bis) WA (\d+)/.test(q.title)&&q.title.includes(g)),s.name+': '+g+' is not on the flight')
 }
 for(const q of [...a.shots,...b.shots]){assert(q.title&&/[.!]$/.test(q.text)&&q.s>=8&&q.s<=12,q.title);if(q.rate)assert(streamOf(q.stream).rates[q.rate],q.title+' '+q.rate);if(q.beside)assert(besideOf(q.beside)&&factOf(q),q.title)}
 for(const q of beside)assert(b.shots.some(p=>p.beside===q.key),q.name+' is on neither flight')
 // No FastBot runs through a camera standing low between their lanes, whenever the flight comes by: 0.8 m to its nose.
 {
  const F=M.flow,ways=F.net.bots.map(b=>Array.from({length:480},(_,k)=>F.net.pose(b,k*.2)));let least=99
  for(const q of [...a.shots,...b.shots])if(!q.ride)for(let u=0;u<=1;u+=.1){
   const [x,y,z]=q.from.map((v,i)=>v+(q.to[i]-v)*u);if(y<1.7&&z>-8&&z<22&&Math.abs(x)<60)for(const way of ways)for(const p of way)least=Math.min(least,Math.hypot(x-p[0],z-p[1]))
  }
  assert(least>1.3&&least<9,'a FastBot comes as close to the camera as '+least.toFixed(2)+' m')
 }
 // The minutes in the menu.
 const page=read('shell.html');for(const f of [a,b])assert(page.includes((f===a?'; Rundflug':'>Rundflug Stationen')+' · '+Math.round(length(f.shots)/60)+' min<'),'minutes of '+f.name)
 console.log('Flights OK',a.shots.length,length(a.shots)+' s',b.shots.length,length(b.shots)+' s')
}
// ---- Signs: one place for every station that has no sign of its own yet, and either a circle or both ends.
for(const q of beside)assert(q.own?!q.from&&!q.to:q.from&&q.to,q.name);for(const k of Object.keys(M.waysigns.places))assert(besideOf(k),k)
assert.deepEqual(beside.map(q=>q.key).filter(k=>!M.waysigns.places[k]),['small','empties','lids'],'stations without a board')
// ---- README: the table of the streams is the list.
if(on('texte')){
 const table=read('README.md').split('\n').filter(l=>/^\| [1-4] /.test(l)&&l.includes('/h'));assert.equal(table.length,streams.length)
 streams.forEach((s,i)=>{const l=table[i];assert(l.includes(s.name)&&l.includes(s.store),s.name+' in the README');for(const k of s.lead)assert(l.includes(s.rates[k].join(' ')),'README: '+s.name+' '+s.rates[k].join(' '));for(const g of s.gates.out)assert(l.includes(g.slice(-2)),'README: '+g)})
}
console.log('Streams OK',only.join(' '))
