// Exercise the actual scene and controls offline without a GPU or browser.
const fs=require('fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('warehouse.js','utf8')
 .replace(/new T.WebGLRenderer\(.*?\), scene/,'{shadowMap:{},setSize(){},setPixelRatio(){},setRenderTarget(){},render(){},domElement:{width:1920,height:1080}}, scene')
 .replace(/scene.environment=skyLight.*/,'')
const setup=`
class Path2D{};const devicePixelRatio=1;let onkeydown,onkeyup,onblur,onmouseup,onmousemove,onresize
const dummy=new Proxy({},{get:(o,k)=>k==='data'||k==='classList'?dummy:k==='textContent'?o[k]:()=>dummy})
const controls=Object.fromEntries(['#item0','#item1','#item2','#pickNow','#phase','#unit','#start','#bill'].map(id=>[id,{classList:dummy}]))
const document={body:dummy,createElement:()=>dummy,querySelector:id=>controls[id]||dummy}
const innerWidth=1920,innerHeight=1080,requestAnimationFrame=()=>{}
`
const test=`
require('./mechanics.cjs')({F,T,assert,operators})
let total=0
scene.traverse(o=>{if(o.isInstancedMesh){total+=o.count;o.computeBoundingSphere();assert(Number.isFinite(o.boundingSphere.radius))}})
console.log(total,'instances')
{
 // The guided flight runs to its end, moves smoothly within a shot and gives the view back.
 visit(4);const eye=cam.position.clone();onkeydown({code:'Enter',key:'Enter'});assert(tour.on&&follow);let shot=0,past=null,shots=1
 for(let k=0;k<8000&&tour.on;k++){tour.step(.05);if(!tour.on)break;if(tour.i!==shot){shot=tour.i;shots++;past=null}if(past)assert(past.distanceTo(cam.position)<.16,'Flight jumps in shot '+shot);past=cam.position.clone()}
 assert(!tour.on&&!follow&&shots===35,'Flight ends '+shots);assert(eye.distanceTo(cam.position)<.001,'View is not restored')
 onkeydown({code:'Enter',key:'Enter'});onkeydown({code:'KeyT',key:'t'});assert(!tour.on,'An order ends the flight');onkeydown({code:'KeyT',key:'t'});console.log('Guided flight OK',shots)
{// Following one article: Shift and Enter start it, the plant runs on, the end restores the view.
 const eye=cam.position.clone(),key=(code,shiftKey=false)=>onkeydown({code,key:code,shiftKey,preventDefault(){}});key('Enter',true);assert(journey.on&&follow&&!tour.on);const s0=journey.journey.stage
 for(let k=0;k<200;k++){advanceFleet(.03);journey.step(.03,false);assert(cam.position.z>66&&cam.position.z<103,'journey camera outside')}
 key('ArrowRight');for(let k=0;k<900&&journey.journey.stage===s0;k++){advanceFleet(.03);journey.step(.03,false)}assert(journey.on&&journey.journey.stage>s0,'next station not reached');assert(journeyMark.visible)
 key('Escape');assert(!journey.on&&!follow&&!journeyMark.visible);assert(eye.distanceTo(cam.position)<.001,'View is not restored');key('Enter',true);key('KeyT');assert(!journey.on);key('KeyT');key('KeyT',true);assert(journey.on&&journey.journey.order);for(let k=0;k<200;k++){advanceFleet(.03);journey.step(.03,false);assert(cam.position.z>64.5&&cam.position.z<90,'parcel camera outside')}key('Escape');assert(!journey.on);console.log('Journey OK')}
{// Control room of the annex: F9 opens it, a fault lights its lamp and stops the machine, nobody releases it by leaving.
 const key=(code,shiftKey=false)=>onkeydown({code,key:code,shiftKey,preventDefault(){}});key('F9',true);assert(desk.on);for(let k=0;k<20;k++){advanceFleet(.05);cockpit.advance(.05,cockpit.clocks.grid);desk.step(.05,false)}
 cockpit.break_('ring',cockpit.clocks.grid);operate.update(true);cockpit.hold();blink(1);assert.equal(insight.tags.map(t=>insight.read(t)).filter(q=>q.state.startsWith('Störung')).length,1);assert(putWall.sorter.sorter.halt&&lamps.find(l=>l.f.key==='ring').g.visible);key('Escape');assert(!desk.on)
 const [,,,x,z]=troubles.ring;visit(33);cam.position.set(x,1.67,z+1);cam.rotation.set(0,0,0);operate.update(true);assert(operate.now?.text.startsWith('Störung beheben'),operate.now?.text);operate.press();assert(!cockpit.active.length&&!putWall.sorter.sorter.halt);blink(1);assert(lamps.every(l=>!l.g.visible))
 globalThis.studioImage=true;setPlan(true);move(0);setPlan(false);delete globalThis.studioImage;duty.start(3);openDesk(true);desk.refresh();duty.age=3599.9;duty.step(.2);desk.refresh();assert(duty.result&&!cockpit.random);key('F9',true);assert(!desk.on);key('F9',true);key('Digit1');assert(!desk.on,'a station closes the panel');key('Escape');console.log('Cockpit OK');{const ev=(code,shiftKey=false)=>onkeydown({code,key:/^Key/.test(code)?code[3].toLowerCase():code,shiftKey,preventDefault(){}});ev('KeyM',true);assert(fair.on&&tour.on,'Show does not start');ev('KeyW');assert(!fair.on&&fair.armed&&!tour.on,'The visitor does not get the controls');onkeyup({code:'KeyW'});fair.step(89);assert(!fair.on);fair.step(2);assert(fair.on&&journey.on&&journey.journey.order,'Show does not go on');
 journey.end();fair.step(.1);assert(desk.on&&desk.fast===10);fair.step(39);assert(desk.on&&fair.on);fair.step(1.1);assert(!desk.on&&journey.on&&journey.journey.pick);ev('KeyM',true);assert(!fair.armed&&!fair.on&&!journey.on);
 visit(33);const p=cam.position.clone(),q=[yaw,pitch];const link=writeLink(...p.toArray(),yaw,pitch);visit(0);openLink(link);assert(cam.position.distanceTo(p)<.02&&Math.abs(Math.cos(yaw-q[0])-1)<1e-5&&!deck,'Link leads elsewhere');visit(8);const d=cam.position.clone(),up=writeLink(...d.toArray(),yaw,pitch);visit(0);openLink(up);assert(deck&&cam.position.distanceTo(d)<.02,'Link to the gallery');
 const e=cam.position.clone();openLink('#blick=0,1.67,76,0,0');assert(deck&&cam.position.distanceTo(e)<.001,'Link into the storage grid');openLink('#start=paket');assert(journey.on);openLink('#start=rundflug');assert(tour.on&&!journey.on);tour.end();visit(4);
 // Every place can be linked and reached from the hall and from the yard.
 for(const from of [1,13])for(let i=0;i<spots.length;i++){visit(i);const p=cam.position.clone(),l=writeLink(...p.toArray(),yaw,pitch);visit(from);openLink(l);assert(cam.position.distanceTo(p)<.05,'Link to '+placeNames()[i]+' from '+from)}
 visit(1);ev('Enter');ev('ShiftLeft',true);assert(tour.on,'Shift ends the flight');onkeyup({code:'ShiftLeft'});{const held=globalThis.location,links=[];globalThis.location={href:'https://demo.example/#alt'};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>(links.push(t.split('#')[1]),Promise.resolve())}});copyLink();ev('Escape');copyLink();follow1(1);copyLink();ev('Escape');openDesk(true);copyLink();openDesk(false);
  assert.equal(links[0].split('&')[0],'start=rundflug');assert(links[1].startsWith('blick='));assert.equal(links[2].split('&')[0],'start=paket');assert.equal(links[3].split('&')[0],'start=leitstand');onkeydown({code:'KeyE',shiftKey:true,preventDefault(){}});assert(location.href.startsWith('https://demo.example/?en#blick='),'language: '+location.href);delete navigator.clipboard;globalThis.location=held}
 visit(33);openDesk(true);const w=cam.position.clone();ev('KeyW');for(let k=0;k<40;k++)move(.05);onkeyup({code:'KeyW'});assert(desk.on&&cam.position.distanceTo(w)<1e-6,'walks behind the panel');openDesk(false);
 // The next station ends a pause. Closed ports do not keep a parcel from starting.
 for(const {p} of autoStore.stands)p.open=false;for(let k=0;k<6000&&autoStore.store.ports.some(p=>p.kind==='pick'&&p.tasks.length);k++)autoStore.store.step(.1,null);follow1(1);assert(journey.on&&journey.journey.order,'no parcel with closed ports');ev('Space');assert(paused);ev('ArrowRight');assert(!paused,'next station waits for ever');ev('Escape');
 // Time lapse and journeys: the curves count the time the plant has really run.
 {cockpit.advance(0,0);const g=cockpit.clocks.grid,c=autoStore.store.clock;for(let k=0;k<200;k++)autoStore.store.step(.05,null);cockpit.advance(.05,g);assert(Math.abs(cockpit.clocks.grid-g-(autoStore.store.clock-c))<.2,'clock of the control room')}
 // Inside a lorry nobody can step off. A flight from there ends where the ride began.
 {const v=ride.vehicles.find(v=>v.name==='Hochhubwagen');visit(35);ev('Escape');const p=cam.position.clone();let n=0;while(n++<60000&&v.pose()[0]<86)advanceFleet(.1);assert(v.pose()[0]>=86,'no lorry loaded');updateOrders(fleetTime);ride.board(v);move(.016);assert(/kein Platz/.test(ride.leave())&&ride.on,'steps off inside the lorry');ev('Enter');assert(tour.on);ev('Escape');assert(!ride.on&&!tour.on&&cam.position.distanceTo(p)<.01,'stays in the lorry')}
 {before=3;rate=8;toggleFair();assert(fair.on&&rate===1&&!before);ev('KeyW');onkeyup({code:'KeyW'});toggleFair();assert(!fair.armed)}
 // The given viewpoints keep out of the protective fields: vehicles go on while somebody stands there.
 for(const [i,least,at,step] of [[29,150,()=>training.practice.truck,()=>training.step(.1,cam.position)],[24,80,()=>washer.washer.robot,()=>washer.step(.1,cam.position)],[6,150,()=>annex.flow.movers.find(m=>m.kind==="bot"),null]]){
  let near6=fleetTime,way=0;visit(i);assert(free(cam.position.x,cam.position.z),'viewpoint '+i+' blocked');move(0);if(i!==6)assert.equal(dummy.textContent,i===29?'Staplerschulung':'Behälterwaschanlage');for(let k=0;k<6000;k++){const m=at(),[x,z]=[m.x,m.z];i===6?annex.step(.1,near6+=.1,cam.position):step();way+=Math.hypot(m.x-x,m.z-z)}assert(way>least,'stands still at viewpoint '+i+': '+way)}
 visit(4);console.log('Show and links OK')}}
}
{const R=mobileRacks.racks;visit(23);cam.position.set(48.6,1.67,R.z[0]+.24);cam.rotation.set(0,-Math.PI/2,0,'YXZ');for(let i=0;i<9000&&(R.moving||R.open===0);i++)mobileRacks.step(.05,null);operate.update(true);assert.equal(operate.now?.text,'Gasse 1 öffnen');onkeydown({code:'Semicolon',key:'ö'});operate.update(true);assert.equal(operate.now?.text,null);assert(operate.press(),'A press while the racks travel is answered');for(let i=0;i<4000&&(R.open!==0||R.moving);i++)mobileRacks.step(.05,cam.position);assert.equal(R.open,0,'The visitor gets the aisle')
 {let n=0;for(const v of ride.vehicles){const [x,z]=v.pose();cam.position.set(x+1,1.67,z);ride.board(v);yaw=0;move(.02);assert(ride.on);let past=cam.position.clone(),way=0;for(let i=0;i<6000&&(i<200||way<2);i++){advanceFleet(.05);move(.05);const d=past.distanceTo(cam.position);assert(d<.35,'Ride jumps '+v.name+' '+d);way+=d;past=cam.position.clone()}assert(way>1,'Ride stands still '+v.name);assert.equal(ride.controls().length,1);assert.equal(ride.leave(),'Abgestiegen.');assert(!ride.on&&cam.position.y<1.7&&Math.hypot(cam.position.x-v.pose()[0],cam.position.z-v.pose()[1])<7.5);n++}console.log('Ride along OK',n)}
 visit(22);cam.position.set(50.7,1.67,-32.4);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Not-Halt drücken');operate.press();for(let i=0;i<20;i++)pickCell.step(.05);const p={...pickCell.cell.tip};for(let i=0;i<40;i++)pickCell.step(.05);assert.deepEqual({...pickCell.cell.tip},p,'The robot stands');operate.update(true);assert.equal(operate.now?.text,'Not-Halt entriegeln');operate.press()
 const m=amadeus.trucks[0];m.halt=true;for(let i=0;i<40;i++)amadeus.step(.05,null);const q=[m.x,m.z,m.a,m.lift];for(let i=0;i<40;i++)amadeus.step(.05,null);assert.deepEqual([m.x,m.z,m.a,m.lift],q,'The truck stands');cam.position.set(-40,1.67,8);operate.update(true);assert(!m.halt);console.log('Visitor controls OK')}
{let seen=0;for(const g of insight.tags){const q=insight.read(g);assert(q.name&&q.state&&['ok','warn','idle'].includes(q.tone)&&q.values.length===2,q.name);for(const [l,v] of q.values)assert(l&&v!==undefined&&!/NaN|undefined|Infinity/.test(v),q.name+' '+l+' '+v);seen++}
 insight.toggle(true);for(const i of [0,4,12,23,24]){visit(i);cam.updateMatrixWorld(true);insight.update(.6,1600,900,false);assert(insight.count<=9)}insight.toggle(false);console.log('Live figures OK '+seen)}
{
 // AutoStore: what is drawn matches the logic, the panels work, the annex can be reached on foot.
 visit(30);move(0);assert.equal(dummy.textContent,'AutoStore');const g=autoStore.store,{slot,owner,shown,walls}=autoStore.drawn,nx=48,nz=40,layers=14
 const matches=()=>{let n=0;const of=(i,j)=>i<0||j<0||i>=nx||j>=nz||g.closed[j*nx+i]?0:g.stacks[j*nx+i].length
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(g.closed[k])continue;assert.equal(shown[k],g.stacks[k].length);const low=Math.min(of(i-1,j),of(i+1,j),of(i,j-1),of(i,j+1));for(let q=0;q<layers;q++){const s=slot[k*layers+q];if(q>=shown[k])assert.equal(s,-1,'A bin is drawn where none is');else if(q>=low||q===shown[k]-1&&s>=0)assert(s>=0,'A bin in sight is missing');if(s>=0){assert.equal(owner[s],k*layers+q);n++}}}
  assert.equal(n,walls.count);return n}
 let t=fleetTime;autoStore.view(t,cam.position);const first=matches();for(let i=0;i<2400;i++){autoStore.step(.05);t+=.05;if(i%20===0){autoStore.view(t,cam.position);if(i%200===0)matches()}}
 autoStore.view(t,cam.position);for(const o of autoStore.fleet){const r=o.r;assert(Math.abs(o.g.position.x-r.x)<.2&&Math.abs(o.g.position.z-r.z)<.2,'Robot off its place');assert.equal(o.bin.g.visible,!!r.bin)}
 const at=(x,z)=>{cam.position.set(x,1.67,z);operate.update(true)}
 {const [x,z]=autoStore.panel;at(x,z+1);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Raster anhalten');operate.press();for(let i=0;i<60;i++)autoStore.step(.05);const p=g.robots.map(r=>[r.x,r.z,r.hook]);for(let i=0;i<60;i++)autoStore.step(.05);assert.deepEqual(g.robots.map(r=>[r.x,r.z,r.hook]),p,'The grid stands');operate.update(true);assert.equal(operate.now?.text,'Raster freigeben');operate.press();assert(!g.halt)}
 {const s=autoStore.stands[2];at(s.board[0]-1,s.board[1]);cam.rotation.set(0,-Math.PI/2,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Port P3 schliessen');operate.press();assert(!s.p.open);at(-60,40);assert(s.p.open,'Ports open again once the visitor has left')}
 // Through both gates and up the platform beside the grid.
 for(const x of [-60,30]){bridge=null;deck=false;cam.position.set(x,1.67,60.2);yaw=Math.PI;keys={KeyW:true};for(let k=0;k<130;k++)move(1/60);assert(cam.position.z>66,'Gate at '+x+' is blocked')}
 cam.position.set(27.66,1.67,65.6);yaw=Math.PI;keys={KeyW:true};let up=0;for(let k=0;k<700&&cam.position.z<84;k++){move(1/60);up=Math.max(up,cam.position.y)}assert(up>7.2,'Platform '+up);for(let k=0;k<60;k++)move(1/60);assert(cam.position.y<1.8);keys={}
 cam.position.set(0,1.67,62);yaw=Math.PI;keys={KeyW:true};for(let k=0;k<90;k++)move(1/60);assert(cam.position.z<64,'The fire wall holds');keys={}
 console.log('AutoStore OK',first+' bins drawn, '+autoStore.fleet.length+' robots')
}
{
 // Put wall: every piece in a place is drawn, lights show where pieces go and what is complete.
 visit(31);move(0);assert.equal(dummy.textContent,'Put-to-Light-Wand');const g=autoStore.store,w=putWall.wall,{stock,lamps,belt}=putWall,l=w.line;let t=fleetTime,lit=0,most=0
 for(let i=0;i<3000;i++){
  autoStore.step(.05);t+=.05;if(i%10)continue;putWall.view(t,cam.position)
  assert.equal(stock.count,g.orders.reduce((n,o)=>n+Math.min(12,o.items.reduce((n,q)=>n+q.n,0)),0));most=Math.max(most,stock.count)
  const put=w.putters.reduce((n,m)=>n+m.lit.length,0);lit+=put;assert.equal(lamps.count,put+g.orders.filter(o=>!o.open).length)
  // Every carton is drawn once: closed ones on the belts, in the sorter, in hands and cages, open ones on both decks.
  assert.equal(belt.shells.count,l.parcels.filter(c=>c.shut).length)
  {const q=putWall.sorter,m=q.sorter,moved=[m.runner.cage,m.loader.cage].filter(Boolean),cages=m.cages.filter(c=>!moved.includes(c)&&!m.docks.some(d=>d.d!==0&&d.cages.includes(c)));assert.equal(q.frames.count,cages.length);assert.equal(q.still.shells.count,cages.reduce((n,c)=>n+c.n,0));assert.equal(q.live.shells.count,m.parcels.length+moved.reduce((n,c)=>n+c.n,0));assert.equal(q.pushed.count,moved.length)
   for(const f of [q.still.shells,q.live.shells,q.frames,q.bodies]){assert(f.count<=f.instanceMatrix.count);for(let k=0;k<f.count;k++){const x=f.instanceMatrix.array[k*16+12],z=f.instanceMatrix.array[k*16+14];assert(x>32&&x<88&&z>64.2&&z<87,'goods outside the sorter at '+[x,z])}}}
  assert.equal(belt.opens.count,l.empties.length+l.parcels.filter(c=>!c.shut).length+w.packers.filter(m=>m.box).length+(l.forming&&l.forming.u0+(l.forming.u-l.forming.u0)*Math.min(1,g.real/.05)>=.28?1:0))
  for(const f of [belt.shells,belt.opens,belt.flats,belt.loose,belt.labels]){assert(f.count<f.instanceMatrix.count,'too few instances');for(let k=0;k<f.count;k++){const x=f.instanceMatrix.array[k*16+12],z=f.instanceMatrix.array[k*16+14];assert(x>-26&&z>64.6&&z<88&&(x<(f===belt.loose?-7.6:-8)||f!==belt.opens&&f!==belt.loose&&z<70&&x<39),'goods outside the station at '+[x,z])}}
 }
 assert(lit>0&&most>20);const [x,z]=putWall.panel;cam.position.set(x,1.67,z+1.1);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Lampentest');operate.press();putWall.view(t+=.05,cam.position);assert.equal(lamps.count,336);for(let i=0;i<120;i++)autoStore.step(.05);assert.equal(w.test,0)
 // Along the aisle between ports and wall and round to the packing places.
 for(const [x,z] of [[-9.9,88],[-11.8,88.4],[-13.3,88],[-13.3,85],[-21.4,75],[-24.8,80.6],[-17,70]])assert(free(x,z),'way to the wall blocked at '+[x,z]);assert(!free(-11.8,70)&&!free(-11.8,69.2),'the wall can be walked through')
 for(const [x,z] of [[-14.2,75],[-20,75],[-17,84],[-22.8,75],[-24.8,84],[-17,87]])assert(!free(x,z),'packing line can be walked through at '+[x,z])
 {const [x,z]=belt.panel;visit(32);move(0);assert.equal(dummy.textContent,'Packlinie 5');cam.position.set(x-1.1,1.67,z);cam.rotation.set(0,-Math.PI/2,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Packlinie 5 anhalten');operate.press();for(let i=0;i<40;i++)autoStore.step(.05);const s=l.parcels.map(c=>c.s);for(let i=0;i<20;i++)autoStore.step(.05);assert(l.halt&&s.length&&l.parcels.filter(c=>s.includes(c.s)).length>=s.length-1,'belts run on');cam.position.set(-60,1.67,40);operate.update(true);for(let i=0;i<5;i++){move(.1);operate.update(true)}assert(!l.halt,'line stays halted')}
 // Sorter: around the ring and between the chutes and cages, through none of them; the button stops the ring.
 for(const [x,z] of [[39.4,67.2],[34,68],[30,74],[34,82],[72.7,70],[-20,67],[70,80],[72.7,85]])assert(free(x,z),'way to the sorter blocked at '+[x,z]);for(const [x,z] of [[36,70.5],[52,74],[70.8,74],[50.75,69],[50.75,66.5],[33.2,74]])assert(!free(x,z),'sorter can be walked through at '+[x,z])
 {const q=putWall.sorter,m=q.sorter,[x,z]=q.panel;visit(33);move(0);assert.equal(dummy.textContent,'Quergurtsorter');cam.position.set(x,1.67,z-1);cam.rotation.set(0,Math.PI,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Sorter anhalten');operate.press();for(let i=0;i<60;i++)autoStore.step(.05);const w=m.way;for(let i=0;i<20;i++)autoStore.step(.05);assert.equal(m.way,w,'ring runs on');cam.position.set(-60,1.67,40);for(let i=0;i<5;i++){move(.1);operate.update(true)}assert(!m.halt,'ring stays halted')}
 console.log('Put wall, packing line and sorter OK',most+' pieces in the places')
}
{
 // Tote line: every tote in sight is drawn at its place, fork and stack stay together, the button stops everything.
 visit(34);move(0);assert.equal(dummy.textContent,'Behältertechnik');const q=toteLine,m=q.line;let t=fleetTime,carried=0
 const pos=(f,k)=>[12,13,14].map(i=>f.instanceMatrix.array[k*16+i])
 for(let i=0;i<4800;i++){
  q.step(.05,null);t+=.05;if(i%12)continue;q.view(t,cam.position);const shown=[...m.totes].filter(o=>o.x0>-26.3&&o.x>-26.3)
  assert(Math.abs(q.crates.count-shown.length)<=1);for(const f of [q.crates,q.woods,q.goods,q.labels])assert(f.count<f.instanceMatrix.count,'too few instances')
  assert.equal(q.woods.count,m.pallets.length+m.sides[0].n+m.sides[1].n)
  for(let k=0;k<q.crates.count;k++){const [x,y,z]=pos(q.crates,k);assert(x>-26.4&&x<25.8&&z>92.6&&z<101.2&&y>.5&&y<3,'tote outside the line at '+[x,y,z])}
  if(m.arm.load){carried++;q.fork.updateWorldMatrix(true,false);const p=new T.Vector3(0,.15-1.65,0).applyMatrix4(q.fork.matrixWorld),o=m.arm.load.totes[0],f=m.real/m.tick;assert(Math.hypot(p.x-o.x0-(o.x-o.x0)*f,p.z-o.z0-(o.z-o.z0)*f)<.03&&Math.abs(p.y-o.y0-(o.y-o.y0)*f)<.03,'fork and stack apart '+[p.x-o.x,p.y-o.y,p.z-o.z])}
 }
 assert(carried>20,'robot idle');for(const [x,z] of [[-15,93.6],[-24,94.5],[-24,99.5],[0,91.6],[5.5,93.5],[5.5,100.3],[27.2,99.6],[8,102.8],[-10.9,91.6]])assert(free(x,z),'way around the tote line blocked at '+[x,z]);for(const [x,z] of [[-26.6,96.9],[-23,96.9],[-16,96.9],[-6,95],[-6,99],[0,93],[2.6,95],[4.5,96.9],[7,96.9],[11,99],[18,93.65],[18,100.15]])assert(!free(x,z),'tote line can be walked through at '+[x,z])
 q.panels.forEach(([x,z],i)=>{const out=i?1:-1;cam.position.set(x,1.67,z+out);cam.rotation.set(0,i?0:Math.PI,0,'YXZ');assert(free(x,z+out),'panel '+i);operate.update(true);assert.equal(operate.now?.text,'Behältertechnik anhalten');operate.press();for(let k=0;k<40;k++)q.step(.05,null);const s=JSON.stringify([...m.totes].map(o=>[o.x,o.y,o.z]));for(let k=0;k<20;k++)q.step(.05,null);assert.equal(JSON.stringify([...m.totes].map(o=>[o.x,o.y,o.z])),s,'line runs on');operate.update(true);assert.equal(operate.now?.text,'Behältertechnik starten');cam.position.set(-60,1.67,40);operate.update(true);assert(!m.halt,'released when the visitor leaves')})
 visit(34);visit(34);assert(free(cam.position.x,cam.position.z));console.log('Tote line OK',q.crates.count+' totes drawn')
 // Tour area: what is drawn stands where it is calculated, forks and load stay together, the ways are free.
 {
  visit(35);move(0);assert.equal(dummy.textContent,'Tourenpuffer · WA 16');const u=tourLanes,o=u.tours;let held=0,most=0
  for(let i=0;i<9000;i++){
   q.step(.05,null);t+=.05;if(i%30)continue;u.view(t,cam.position);assert.equal(u.woods.count,o.pallets.length,'pallets drawn');assert.equal(u.stacks.count,o.pallets.filter(p=>p.wrapped).length);most=Math.max(most,u.films.count)
   const f=m.real/m.tick;for(const car of o.cars)if(car.held){held++;const p=car.held,s=Math.sin(car.a),c=Math.cos(car.a);assert(Math.hypot(p.x-car.x+s*.21,p.z-car.z+c*.21)<.02&&Math.abs(p.y-car.y-car.lift)<.12,'load off the forks')}
  }
  assert(held>20&&most>60);for(const [x,z] of [[29,89.6],[31.4,102.9],[62,90],[68,95],[75,100],[47,102.85],[27.2,99.6],[33,88.8]])assert(free(x,z)||u.blocked(x,z),'way in the tour area blocked at '+[x,z]);for(const [x,z] of [[25.4,96.9],[23.2,95],[47,94],[47,99.6]])assert(!free(x,z),'through the machines at '+[x,z])
  const [px,pz]=u.panel;cam.position.set(px,1.67,pz+1);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert(operate.now?.text==='Förderstrecke anhalten'||operate.now?.text==='FTF 03 anhalten',operate.now?.text);visit(35);visit(35);console.log('Tour area OK',o.pallets.length+' pallets drawn')
 }
 // Channel store and case picking: drawn as calculated, the lorries drive with their loads, ways free, the button stops all.
 {
  visit(36);move(0);assert.equal(dummy.textContent,'Paletten-Kanallager');visit(37);move(0);assert.equal(dummy.textContent,'Case Picking');const u=casePick,o=u.pick,s=u.store,ch=u.channel;let load=0,away=0
  for(let i=0;i<9000;i++){
   q.step(.05,null);t+=.05;if(i%30)continue;u.view(t,cam.position);const f=m.real/m.tick
   assert.equal(ch.racked[0].count,s.stock);assert.equal(ch.moved[0].count,s.moving.length);assert(Math.abs(ch.car.position.z-(s.car.z0+(s.car.z-s.car.z0)*f))<1e-6)
   for(const g of [...ch.racked,...ch.moved,u.goods])assert(g.count<g.instanceMatrix.count,'too few instances')
   for(const [k,a] of o.arms.entries())if(a.load){load++;u.arms[k].tool.updateWorldMatrix(true,false);const p=new T.Vector3(0,-.31,0).applyMatrix4(u.arms[k].tool.matrixWorld),c=a.load,w=n=>c[n+'0']+(c[n]-c[n+'0'])*f;assert(Math.hypot(p.x-w('x'),p.z-w('z'))<.03&&Math.abs(p.y-w('y')-c.h)<.03,'gripper and cartons apart '+[p.x-c.x,p.y-c.y-c.h,p.z-c.z])}
  }
  // Every part of a lorry drives off with it, behind a closed door, and comes back to the same place.
  // With room in the rack the lorry is unloaded without a break.
  {s.target=1000;const d=s.docks[0],parts=rigs.get('S18'),until=f=>{let n=0;while(!f()&&n++<40000)q.step(.05,null);assert(f(),'lorry at '+d.state);u.view(t,cam.position);return parts.map(g=>g.position.x)},still=()=>d.d===0&&d.d0===0,home=until(still),gone=until(()=>d.d===1&&d.d0===1);assert(d.door<.01&&d.bridge<.01,'door open without a lorry');gone.forEach((x,k)=>assert(Math.abs(Math.abs(x-home[k])-8.5)<.01,'a part of the lorry stays behind'));until(still).forEach((x,k)=>assert(Math.abs(x-home[k])<.01));away=1;s.target=720}
  assert(load>40&&away>0,'robots '+load+', lorries '+away);assert(rigs.get('S18').length>2,'lorry without its tractor')
  for(const [x,z] of [[-60,70],[-60,80],[-56.8,71.5],[-70,80],[-70,88.5],[-57.2,88.5],[-47,89.3],[-37.5,89.4],[-33,99.5],[-29,86],[-29.4,75],[-46,100.5],[-58,98]])assert(free(x,z),'way in the west blocked at '+[x,z]);for(const [x,z] of [[-45,75],[-42,70],[-60,85],[-66.5,80],[-72,75],[-50,94],[-55,96.9],[-40.6,88],[-41,96.9],[-26.6,96.9]])assert(!free(x,z),'through the machines at '+[x,z])
  const [px,pz]=u.panel;cam.position.set(px,1.67,pz+1);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Case Picking anhalten');operate.press();for(let k=0;k<40;k++)q.step(.05,null);const w=()=>JSON.stringify([o.totes.map(t=>t.s),s.car.z,s.car.orb,o.arms.map(a=>[a.x,a.h])]),at=w();for(let k=0;k<20;k++)q.step(.05,null);assert.equal(w(),at,'case picking runs on');cam.position.set(-60,1.67,40);operate.update(true);assert(!m.halt)
  for(const i of [36,37])for(let k=0;k<2;k++){visit(i);assert(free(cam.position.x,cam.position.z),'view '+i)}console.log('Channel store and case picking OK',s.stock+' pallets in the rack')
 }
}
// Nobody who only looks at a station from its viewpoint may bring the plant to a halt.
for(const i of [0,1,2,8,18,19]){const [x,z]=spots[i],q=new transit.constructor(10.86);let held=0;for(let k=0;k<600;k++){q.step(.1,{x,z});if(q.backpressure)held++}assert.equal(held,0,'Viewpoint '+i+' blocks the FastBots')}console.log('Viewpoints clear of the lanes OK')
for(const i of [18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37]){visit(i);assert(free(cam.position.x,cam.position.z),'Destination '+i+' is blocked')}
for(let j=1;j<=10;j++){
 onkeydown({code:'Digit'+(j%10),key:String(j)})
 const p=cam.position, start=p.clone()
 move(0);assert.equal(dummy.textContent,["SSI Flexi","FastBots","Pick Station","Wareneingang","Versand","Palettierung","Ladestationen","Leitstand","Besuchergalerie","Sortierung"][j-1]);assert(free(p.x,p.z),'Start '+j)
 onkeydown({code:'KeyW'})
 for(let k=0;k<90;k++){move(1/60);assert(free(p.x,p.z))}
 onkeyup({code:'KeyW'})
 assert(p.distanceTo(start)>.1,"walk "+j)
 console.log(j,p.distanceTo(start))
}
visit(2);visit(2);move(0);assert.equal(dummy.textContent,"Pick Station")
visit(8);visit(8);move(0);assert.equal(dummy.textContent,"Besuchergalerie");assert(free(cam.position.x,cam.position.z))
setPlan(true);let fixed=cam.position.clone();keys.KeyW=true;move(.1);assert(cam.position.equals(fixed));setPlan(false)
deck=false;let min=Infinity
for(let t=0;t<36;t+=.05){
 fleetUpdates.forEach(f=>f(t))
 for(let i=0;i<bots.length;i++){
  for(let j=i+1;j<bots.length;j++)min=Math.min(min,bots[i].position.distanceTo(bots[j].position))
 }
}
console.log('Min. centre distance',min)
assert(min>1.15)
cam.position.copy(bots[0].position);assert(!free(cam.position.x,cam.position.z))

cam.position.set(57.8,1.67,9.57);deck=false;yaw=Math.PI/2;keys={KeyW:true}
for(let j=0;j<234;j++)move(1/60)
assert(deck&&cam.position.y>7)
yaw=-Math.PI/2
for(let j=0;j<234;j++)move(1/60)
assert(!deck&&cam.position.y<1.8)
console.log('Gallery ascent and descent OK')
// The bridges over the lines can be crossed on foot both ways.
for(const c of crossovers.slice(0,4))for(const s of sides){
 const off=c.half+c.run+.7,from=[c.x-(c.alongX?s*off:0),c.z-(c.alongX?0:s*off)];bridge=null;deck=false;cam.position.set(from[0],1.67,from[1]);assert(free(...from),'Foot of the bridge at '+from)
 yaw=c.alongX?-s*Math.PI/2:s>0?Math.PI:0;keys={KeyW:true};let top=0;for(let k=0;k<60*3.6;k++){move(1/60);top=Math.max(top,cam.position.y)}
 const way=c.alongX?cam.position.x-from[0]:cam.position.z-from[1];assert(top>c.top+1.6&&way*s>2*off-.5&&!bridge&&cam.position.y<1.8,'Bridge '+[c.x,c.z,s]+': '+[top,way,cam.position.y])
}
keys={};console.log('Bridges over the lines OK')
// From the main hall everybody gets on foot to every station inside the building, over the bridges where lines
// cut the floor. Cells of 10 cm, closed where a fixture leaves no room for a person.
{
 const D=.1,x0=-78.2,z0=hall.from+.6,nx=1565,nz=Math.round((hall.to-.6-z0)/D)+1,shut=new Uint8Array(nx*nz),X=i=>x0+i*D,Z=j=>z0+j*D,I=x=>Math.round((x-x0)/D),J=z=>Math.round((z-z0)/D)
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=X(i),z=Z(j);if(Math.abs(x)>78.19||z<hall.from+.62||z>hall.to-.62||x>53&&x<stairFoot+.2&&z>8.24&&z<10.96&&!(x>stairFoot-.6&&z>=8.73&&z<=10.47))shut[j*nx+i]=1}
 for(const [a,b,w,d] of blocks)for(let j=Math.max(0,J(b-d/2-.21));j<=Math.min(nz-1,J(b+d/2+.21));j++)for(let i=Math.max(0,I(a-w/2-.21));i<=Math.min(nx-1,I(a+w/2+.21));i++)if(Math.abs(X(i)-a)<w/2+.21&&Math.abs(Z(j)-b)<d/2+.21)shut[j*nx+i]=1
 const near=(x,z)=>{let best=-1,far=1e9;for(let b=-6;b<=6;b++)for(let a=-6;a<=6;a++){const i=I(x)+a,j=J(z)+b;if(i>=0&&j>=0&&i<nx&&j<nz&&!shut[j*nx+i]&&a*a+b*b<far){far=a*a+b*b;best=j*nx+i}}return best}
 const seen=new Uint8Array(nx*nz),feet=crossovers.map(c=>[-1,1].map(s=>near(c.x+(c.alongX?s*(c.half+c.run+.35):0),c.z+(c.alongX?0:s*(c.half+c.run+.35)))))
 const flood=k=>{if(k<0||seen[k])return;const l=[k];seen[k]=1;while(l.length){const k=l.pop(),i=k%nx;for(const m of [i?k-1:-1,i<nx-1?k+1:-1,k-nx,k+nx])if(m>=0&&m<seen.length&&!shut[m]&&!seen[m]){seen[m]=1;l.push(m)}}}
 flood(near(...spots[1]));for(let more=true;more;){more=false;for(const [a,b] of feet)for(const [p,q] of [[a,b],[b,a]])if(p>=0&&q>=0&&seen[p]&&!seen[q]){flood(q);more=true}}
 const missed=spots.map(([x,z],i)=>[i,x,z]).filter(([i,x,z])=>Math.abs(x)<78&&!seen[near(x,z)]);assert.deepEqual(missed,[],'cannot be reached on foot')
 let room=0,cut=0;for(let k=0;k<seen.length;k++)if(!shut[k]){room++;if(!seen[k])cut++}
 assert(cut*D*D<1800,'islands of '+Math.round(cut*D*D)+' m²');console.log('Every station can be reached on foot, '+Math.round((1-cut/room)*100)+' % of the floor')
}
// Exercise the same pooled objects and the live tracking controls throughout both routes.
for(const key of ['KeyT','KeyN']){
 const before=fleetTime
 onkeydown({code:key})
 assert(follow && (tracked.pallet === (key==='KeyT')))
 assert.equal(fleetTime,before)
 const row=orders.find(r=>r.o===tracked)
 const sku=row.sku
 const o=tracked
 const owner=orders[o.i*F.poolSize+F.mod(o.last,F.poolSize)]
 onkeydown({code:'KeyB'})
 assert(returnView&&tracked===o&&fleetTime===before)
 for(let q=row.age;q<o.end;q+=.5){
  fleetTime=o.at+q
  if(q>=F.emptyEnd(o.i)&&returnView)onkeydown({code:'KeyB'})
  advanceFleet(0);updateOrders(fleetTime);focusLoad()
  assert.equal(row.o,o)
  assert.equal(row.sku,sku);assert(sku.visible)
  assert.equal(row.bin.visible,q>=F.fillAt(o.i)&&q<F.emptyEnd(o.i))
  assert(subject.distanceTo((q>=F.releaseTime&&q<F.emptyEnd(o.i)?row.bin:sku).position)<1e-5)
  assert.equal(row.cart.visible,o.terminal&&q>=o.cartStart)
  if(q>=o.cartStart){
   assert.equal(owner.o.id,o.id)
   assert(owner.cart.visible)
  }
  if(q>5.24&&q<16.2)assert(row.bin.position.distanceTo(bots[o.bot].position.clone().setY(bots[o.bot].userData.deck.position.y))<.0001)
  const on=(carrier,h)=>carrier.position.clone().add(new T.Vector3(0,h,0).applyQuaternion(carrier.quaternion))
  if(q>=F.fillAt(o.i)&&q<24.21)assert(sku.position.distanceTo(on(row.bin,F.stockHeight))<.0001)
  if(q>=F.releaseTime)assert(sku.position.distanceTo(owner.cart.position.clone().add(new T.Vector3(o.offset,.095,0).applyQuaternion(owner.cart.quaternion)))<.0001)
  if(q>=o.packAt+o.ticket.delay+10.46)assert(owner.lid.position.distanceTo(on(owner.cart,.264))<.0001)
 }
 fleetTime=o.at+o.end+.02;updateOrders(fleetTime)
 assert(!sku.visible && !row.cart.visible && !row.bin.visible)
 console.log('Shipment',o.id,'delivered to WA',o.door===35?10:o.door===25?9:11)
}
const beforePick=fleetTime
onkeydown({code:'KeyP'})
assert.equal(fleetTime,beforePick)
assert(tracked.count>1&&fleetTime-tracked.at<26)
const sampling=tracked
const worldTime=fleetTime
const nextPart=(sampling.part+1)%sampling.count
chips[nextPart].onclick()
assert.equal(tracked.part,nextPart)
assert.equal(tracked.id,sampling.id)
assert.equal(fleetTime,worldTime)
chips[sampling.part].onclick()
assert.equal(tracked,sampling)
fleetTime=sampling.at+sampling.lag+28.7
advanceFleet(0);updateOrders(fleetTime);focusLoad();showProgress()
const groupRows=orders.filter(row=>row.o.id===sampling.id)
assert.equal(groupRows.length,sampling.count)
assert.equal(groupRows.filter(row=>row.cart.visible).length,1)
assert(groupRows.every(row=>row.sku.visible))
assert.equal(new Set(groupRows.map(row=>row.sku.position.x.toFixed(3))).size,sampling.count)
for(let j=0;j<sampling.count;j++)assert(chips[j].textContent.includes('Im Karton'))
console.log('Consolidated',sampling.id,sampling.count,'distinct articles in one carton')
const waiting=F.order(7,42)
fleetTime=waiting.at+waiting.packAt+11
advanceFleet(0);updateOrders(fleetTime)
selectLoad(orders[7*F.poolSize+42].o)
focusLoad();showProgress()
assert(packMonitors[3].hold.visible&&packMonitors[3].sensors[2].visible)
assert(phaseLabel.textContent.includes('Warten'))
const queued=subject.clone()
fleetTime+=2
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(queued.equals(subject))
fleetTime+=4
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(subject.z>queued.z&&subject.z<36)
fleetTime=waiting.at+waiting.packAt+waiting.ticket.d
advanceFleet(0);updateOrders(fleetTime);focusLoad()
assert(Math.abs(subject.z-36)<1e-6)
console.log('Queue released in sequence, time preserved on camera changes')
const atL=fleetTime
onkeydown({code:'KeyL'})
assert(follow&&tracked.terminal&&fleetTime===atL&&fleetTime>tracked.at+tracked.packAt)
for(const n of [41,42]){
 const o=F.order(7,n),row=orders[7*F.poolSize+n]
 const {head,bridge,jaws,roll}=packMonitors[3].machine
 const scheduled=o.at+o.packAt+o.ticket.delay
 let last,tagged=0
 for(let j=0;j<=340;j++){
   const s=7+j/50
   fleetTime=scheduled+s
   advanceFleet(0);updateOrders(fleetTime)
   assert.equal(row.o.n,n)
   assert(row.cart.visible&&row.lid.visible)
   const p=row.lid.position,b=row.cart.position
   if(last)assert(p.distanceTo(last)<.054,'Cover position jump')
   last=p.clone()
   if(s<F.capPickup)assert(Math.hypot(p.x-o.pack-F.magazineX,p.y-F.magazineY,p.z-36)<1e-6)
   if(s>=F.capPickup&&s<F.capRelease){
     assert.equal(head.position.x,bridge.position.x)
     assert(Math.hypot(p.x-head.position.x,p.y+F.capTop-head.position.y,p.z-head.position.z)<1e-6,'Suction lost')
     assert(head.position.y+.834>=bridge.position.y)
   }
   if(s>9.74&&s<10.32){
     assert(Math.abs(b.z-36)<1e-6)
     for(const jaw of jaws)assert(Math.abs(Math.abs(jaw.position.x-b.x)-.284)<1e-6)
   }
   if(s>F.capSeat)assert(p.distanceTo(b.clone().add(new T.Vector3(0,.264,0)))<1e-6)
   if(b.z<38.2335)assert(!row.tag.visible)
   if(row.tag.visible){
     tagged++
     assert(row.tag.scale.z>0&&row.tag.scale.z<=1)
     if(row.tag.scale.z<1)assert(Math.abs(row.tag.position.z-.0665*row.tag.scale.z-roll.position.z)<1e-6)
   }
 }
 assert(tagged>5&&row.tag.scale.z===1)
}
console.log('Magazine, vacuum contact, centring, pressure, release and rolling label OK')
stopWatch()
onkeydown({code:'KeyB'})
assert(tracked&&returnView&&follow)
const oldBin=orders.find(r=>r.o===tracked).bin,prior=tracked
const changeAt=prior.at+F.emptyEnd(prior.i)
for(let dt of [-.08,-.001,.001,.08]){
 fleetTime=changeAt+dt;advanceFleet(0);updateOrders(fleetTime);focusLoad()
 const current=orders.find(r=>r.o===tracked)
 assert.equal(current.bin,oldBin)
 assert(current.bin.visible)
 assert.equal(tracked.unit,prior.unit)
 assert.equal(tracked===prior,dt<0)
}
stopWatch()
console.log('Live tote retained across refill and job switch')
// A pedestrian crosses a loaded trip at floor level, using the real WASD mover.
fleetTime=8;advanceFleet(0);updateOrders(fleetTime)
onkeydown({code:'KeyR'})
assert(follow&&tracked&&fleetTime-tracked.at<5.05)
stopWatch()
cam.position.set(-48,1.67,5.04);deck=false;yaw=0;pitch=0
const carrier=bots[0],driver=transit.vehicles[0],load=orders[0]
assert.equal(load.o.n,0)
function pedestrianStep(){
 advanceFleet(1/50,cam.position);updateOrders(fleetTime)
 move(1/50)
 assert(Math.hypot(cam.position.x-carrier.position.x,cam.position.z-carrier.position.z)>.758)
 if(load.age>=5.24&&load.age<=16.2){
   const expected=carrier.position.clone().setY(carrier.userData.deck.position.y)
   assert(load.bin.position.distanceTo(expected)<1e-6)
   assert(load.sku.position.distanceTo(expected.add(new T.Vector3(0,F.stockHeight,0)))<1e-6)
 }
}
onkeydown({code:'KeyW'})
for(let j=0;j<45;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<52;j++)pedestrianStep()
assert(driver.blocked&&driver.rate===0&&carrier.userData.stop.visible)
const held=carrier.position.clone(),heldBin=load.bin.position.clone()
const other=transit.vehicles[33].clock
for(let j=0;j<80;j++)pedestrianStep()
assert(held.equals(carrier.position)&&load.bin.position.equals(heldBin))
assert(transit.vehicles[33].clock>other+1.5)
onkeydown({code:'KeyW'})
for(let j=0;j<49;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<83;j++)pedestrianStep()
assert(!driver.blocked&&held.distanceTo(carrier.position)>.9)
for(let j=0;j<380;j++)pedestrianStep()
assert(load.age>F.transferOut&&load.bin.position.z>11.42)
console.log('WASD crossing, independent stop, loaded restart and delivery OK')
for(const [key,id] of [['KeyX',10],['KeyC',11],['KeyU',12]]){
 onkeydown({code:key});move(0)
 assert(free(cam.position.x,cam.position.z),'Pallet area spawn '+id)
 assert.equal(cam.position.x,spots[id][0])
}
for(const [key,mode] of [['KeyI','pallet'],['KeyJ','case'],['KeyO','order']]){
 const now=inventory.time
 onkeydown({code:key});assert(follow&&freight.mode===mode)
 assert.equal(now,inventory.time)
 for(let j=0;j<50;j++){
   inventory.advance(.1);wing.update();focusFreight()
   assert(Number.isFinite(cam.position.z))
   const {u,part}=freight
   const g=wing.used.get(u)
   if(g&&follow){
     const pos=mode==='pallet'||!u.l.manual?g.base.position:g.cases[mode==='case'?part:3].position
     assert(Math.hypot(subject.x-pos.x,subject.z-pos.z-NORTH)<1e-5)
   }
 }
 stopWatch()
}
console.log('Pallet store navigation and order, article and pallet tracking OK')
onkeydown({code:'F3',preventDefault(){}})
move(0)
assert(cam.position.x<-80&&Math.abs(cam.position.y-6.28)<.03)
onkeydown({code:'KeyW'})
for(let i=0;i<100;i++)move(.02)
onkeyup({code:'KeyW'})
assert(cam.position.z>=66.43+NORTH&&cam.position.z<66.56+NORTH&&free(cam.position.x,cam.position.z))
const saved=cam.position.clone()
onkeydown({code:'F2',preventDefault(){}})
assert(follow&&freight.u===inventory.yard.load)
const rma=freight.u
let base=wing.used.get(rma).base
for(let n=0;n<340;n++){
 inventory.advance(.25);wing.update();focusFreight()
 assert(freight.u===rma&&wing.used.get(rma).base===base)
 assert(Number.isFinite(cam.position.x)&&base.visible)
 assert(Math.hypot(base.position.x-subject.x,base.position.z+NORTH-subject.z)<.001)
}
stopWatch()
assert(cam.position.distanceTo(saved)<.001)
onkeydown({code:'KeyY'})
focusFreight()
assert(follow&&freight.mode==='pallet'&&!freight.u.l.manual)
for(let n=0;n<800&&(freight.waiting||inventory.time-freight.u.out<Stock.wrapStart);n++){
 inventory.advance(.5);wing.update();focusFreight()
}
assert(!freight.waiting&&Math.abs(subject.x-Stock.wrapperX)<.01)
stopWatch()
console.log('West yard, guardrail, R01 load identity, follow and wrapping station OK')
onkeydown({code:'F4',preventDefault(){}})
assert(freight.mode==='shipping'&&follow)
let crossings=0,loaded=0,dispatched=0
const retained=new Map()
for(let n=0;n<1400;n++){
 inventory.advance(.25);wing.update();focusFreight()
 assert(Number.isFinite(cam.position.x))
 const t=inventory.time
 for(const u of inventory.units){
   if(!u.trip||t<u.go||t>=u.trip.gone)continue
   const g=wing.used.get(u)
   for(let k=0;k<(u.l.manual?4:12);k++){
     const c=g.cases[k],key=u.id+'-'+k
     if(c.position.x<73)continue
     if(retained.has(key))assert(retained.get(key)===c)
     retained.set(key,c)
     assert(c.visible)
     if(c.position.x<81)crossings++
     if(u.delivered)loaded++
     if(t>u.trip.close+5)dispatched++
   }
 }
}
assert(crossings>0&&loaded>0&&dispatched>0)
stopWatch()
console.log('WA19 trailer, load continuity and departure OK',retained.size)
// Twenty-five minutes of the supporting areas inside the finished building: every
// way is free of fixtures and every load finds a model.
assert(workforce.length>=31)
{
 const A=annex.flow,hits=new Set(),slack={fork:.10,cage:.10,cart:.16,bot:.28,walk:.12}
 const fixed=blocks.filter(([x,z,w,d])=>!(Math.abs(x+47.257)<.1&&Math.abs(z-13.41)<.1)&&!(Math.abs(x-14.6)<.1&&Math.abs(z-53.9)<.1))
 // Only the fixtures near a circle are compared: cells of 4 m, each with everything that reaches within 2 m of it.
 const cells=new Map(),near=(x,z)=>{const i=Math.floor(x/4),j=Math.floor(z/4),key=i*4096+j;let l=cells.get(key);if(!l)cells.set(key,l=fixed.filter(([a,b,w,d])=>Math.abs(i*4+2-a)<=w/2+4&&Math.abs(j*4+2-b)<=d/2+4));return l}
 // Vehicles cut across the green walkways only where the floor says so.
 const was=new Map();let cuts=0
 for(let k=0;k<15000;k++){
  annex.step(.1,A.fleet+.1,null)
  for(const m of A.movers){const x=was.get(m);was.set(m,m.x);if(m.kind==='walk'||x===undefined)continue;for(const s of sides)if((x-s*59.3)*(m.x-s*59.3)<0&&Math.abs(m.z)<61){cuts++;assert(truckCrossings.some(([e,z])=>e===s&&Math.abs(z-m.z)<1.3),m.name+' crosses the walkway at '+[m.x,m.z].map(v=>v.toFixed(1)))}}
  if(k%20===0)annex.view(2,cam.position)
  if(k%3===0)for(const m of A.movers)for(const [x,z,r] of m.circles())for(const [a,b,w,d] of (assert(r<2),near(x,z))){
   if(Math.abs(x-a)>w/2+r||Math.abs(z-b)>d/2+r)continue
   if(Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-d/2))<r-slack[m.kind])hits.add(m.name+' '+[a,b,w,d].map(v=>v.toFixed(1)))
  }
 }
 assert.deepEqual([...hits],[])
 assert(A.shipped>0&&A.repaired>1&&cuts>15,cuts+' crossings')
 console.log('Supporting areas: free ways, models for',A.loads.size,'loads OK')
}
require('./verify-static.cjs')(scene,F,T,assert)
scene.updateMatrixWorld()
scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
`
eval(require('esbuild').buildSync({stdin:{contents:setup+source+test,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)




