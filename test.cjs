// Exercise the actual scene and controls offline without a GPU or browser.
const fs=require('fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('warehouse.js','utf8')
 .replace(/new T.WebGLRenderer\(.*?\), scene/,'{shadowMap:{},setSize(){},setPixelRatio(){},setRenderTarget(){},render(){},domElement:{width:1920,height:1080}}, scene')
 .replace(/scene.environment=skyLight.*/,'')
const setup=`
// A clock of its own: fast forward computes for a certain time per picture, and would end elsewhere on a busy computer.
let clock=0;const performance={now:()=>clock+=+(process.env.CLOCK||.5)}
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
 // Both guided flights run to their end, move smoothly within a shot, at eye level through no wall, and give the
 // view back. After the first one the second one is offered, but not when somebody has stopped it.
 const offered=()=>Object.getOwnPropertyDescriptor(offer,'hidden')?.value===false,shots=[],train=annex.flow.train,inside=()=>cam.position.y<2.4&&blocks.find(([x,z,w,d])=>Math.min(w,d)<1&&Math.abs(x-cam.position.x)<w/2&&Math.abs(z-cam.position.z)<d/2)
 for(const which of ['rundflug','stationen']){
  // The route train on its way back to WA 08, below the frame over the chutes: its shot has to wait for a better place.
  for(let k=0;k<40000&&!(train.goal==='W'&&train.v>1);k++)annex.flow.step(.05,fleetTime,null)
  visit(4);const eye=cam.position.clone();if(which==='rundflug')onkeydown({code:'Enter',key:'Enter'});else flyTour(which);assert(tour.on&&follow&&tour.which===which);let shot=0,past=null,n=1
  for(let k=0;k<8000&&tour.on;k++){tour.step(.05);if(!tour.on)break;if(tour.shots[tour.i].ride==='train')annex.flow.step(.05,fleetTime,null);assert(!inside(),which+' runs through a wall in shot '+(tour.i+1)+' '+tour.shots[tour.i].title);if(tour.i!==shot){shot=tour.i;n++;past=null}if(past)assert(past.distanceTo(cam.position)<.16,which+' jumps in shot '+shot);past=cam.position.clone()}
  assert(!tour.on&&!follow,which+' does not end');assert(eye.distanceTo(cam.position)<.001,'View is not restored');assert.equal(offered(),which==='rundflug','offer after '+which);shots.push(n)
 }
 // In time lapse the ride beside the route train ends at its stop.
 flyTour('stationen');tour.go(tour.shots.findIndex(q=>q.ride==='train'));for(let k=0;k<198;k++){for(let j=0;j<8;j++)annex.flow.step(.05,fleetTime,null);tour.step(.05);assert(tour.shots[tour.i].ride==='train'&&!inside(),'time lapse runs through a wall')}tour.end()
 assert.equal(shots.join(),'33,20','shots of the flights');flyTour();tour.end();assert(!offered(),'offer after a stopped flight')
 onkeydown({code:'Enter',key:'Enter'});onkeydown({code:'KeyT',key:'t'});assert(!tour.on,'An order ends the flight');onkeydown({code:'KeyT',key:'t'});console.log('Guided flights OK',shots.join(' + '))
{// Layer of the four streams: Shift and P open the plan with it, closing the plan keeps it, the next press hides it.
 const ev=(code,shiftKey=false)=>onkeydown({code,key:code,shiftKey,preventDefault(){}}),paint=()=>{globalThis.studioImage=true;move(0);delete globalThis.studioImage}
 assert(!flows&&!plan);ev('KeyP',true);assert(flows&&plan&&!tracked,'layer does not open');paint();ev('KeyM');assert(flows&&!plan,'closing the plan forgets the layer');paint();ev('KeyP',true);assert(flows&&plan);ev('KeyP',true);assert(!flows&&plan,'layer does not close');paint();setPlan(false)
 // Links and the demonstration know the second flight, the demonstration also follows an order through the main hall.
 openLink('#start=stationen');assert(tour.on&&tour.which==='stationen');{const held=globalThis.location,links=[];globalThis.location={href:'https://demo.example/'};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>(links.push(t.split('#')[1]),Promise.resolve())}});copyLink();delete navigator.clipboard;globalThis.location=held;assert.equal(links[0].split('&')[0],'start=stationen')}
 flyTour();assert(tour.on&&tour.which==='rundflug','does not change the flight');flyTour();assert(!tour.on)
 const acts=[];ev('KeyM',true);for(let k=0;k<6;k++){if(k){fair.acts[fair.i].end();fair.step(.1)}acts.push(tour.on?tour.which:journey.on?journey.journey===parcelWay?'paket':'palette':desk.on?'leitstand':tracked&&follow?'auftrag':'nichts')}
 assert.equal(acts.join(' '),'rundflug paket leitstand palette auftrag stationen');ev('KeyM',true);assert(!fair.on&&!tour.on&&!tracked);console.log('Streams on the plan OK')}
{// The ride ahead of a crane rises over the fence at the end of the lane, 2.4 m high.
 const was=laneShown;let low=9;for(let k=0;k<2400;k++){inventory.advance(.1);for(const l of inventory.lanes){laneShown=l;const p=[7.2,1.5,.1];alongLane(p);if(Math.abs(p[0]-27.86)<.4)low=Math.min(low,p[1])}}
 laneShown=was;assert(low>2.6&&low<9,'ride through the fence at '+low.toFixed(2)+' m')}
{// Figures over the gates of hall A, through a change of every lorry: never more than fits, never fewer while it loads.
 const T0=fleetTime,tags=insight.tags.filter(t=>/WA (09|10|11)/.test(t.a.name)),count=q=>q.values[0][1].split(' / ').map(v=>+v.replace(/[^0-9]/g,'')),states=new Set();let past=null
 assert.equal(tags.length,3);assert(insight.tags.some(t=>t.a.name==='Palettierung'))
 for(let k=0;k<700;k++){updateOrders(fleetTime=T0+10*k);const now=tags.map(t=>insight.read(t));now.forEach((q,i)=>{const [n,all]=count(q);assert(n<=all,q.name+' too full');states.add(q.name+q.state);if(past&&q.state==='Verladung läuft'&&past[i].state===q.state)assert(n>=count(past[i])[0],q.name+' loses goods')});past=now}
 updateOrders(fleetTime=T0);assert.equal(states.size,6,'a gate does not change its lorry');{const held=transit.backpressure;transit.backpressure=true;for(const t of tags)assert.equal(insight.read(t).state,'Angehalten',t.a.name+' loads while the hall stands');transit.backpressure=held};console.log('Gate figures OK')}
{// Cues that may not touch the timetable choose a camera or a machine, over one lorry at WA 10 every view has its turn.
 tour.which='rundflug';const T0=fleetTime,q=tour.shots.find(q=>q.ride==='line'),seen=new Set(),grips=new Set();for(let k=0;k<900;k+=6){fleetTime=T0+k;const v=cues.line();cues.fill();seen.add(v);grips.add(gripShown);assert(!v||q.views[v],v);assert.equal(fleetTime,T0+k,'a cue moves the hall')}fleetTime=T0
 assert.equal([...seen].sort().join(),',gate,strap');assert.equal(grips.size,3)
 // Both gates of the pallet store: a load stands in front of an open gate, picked goods at WA 04.
 for(const [cue,d,manual] of [['wa03',0,false],['wa04',1,true]]){cues[cue]();const t=inventory.time;assert(gate(inventory.docks[d].active,t).door===1&&[...inventory.units].some(u=>u.trip===inventory.docks[d].active&&u.l.manual===manual&&u.go<=t),cue+' shows an empty gate')}
 onkeydown({code:'F6',key:'F6',shiftKey:true,preventDefault(){}});assert(cam.position.x===76.9&&cam.position.z===27.4,'key of WA 09');visit(1);gripShown=-1;flyTour();tour.go(tour.shots.findIndex(q=>q.ride==='fill'));assert(gripShown>=0,'a shot begins without its cue');tour.end();visit(1);console.log('Cues OK')}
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
 // Every place can be linked and reached from the hall and from the yard. While a person or a load stands there, the visitor ends up next to it.
 for(const from of [1,13])for(let i=0;i<spots.length;i++){visit(i);const p=cam.position.clone(),l=writeLink(...p.toArray(),yaw,pitch);visit(from);openLink(l);const own=cam.position.clone();cam.position.set(p.x<-80?p.x:999,1.67,p.x<-80?p.z:999);const taken=!free(p.x,p.z);cam.position.copy(own);assert(own.distanceTo(p)<(taken?3:.05),'Link to place '+i+' at '+p.x+', '+p.z+' from '+from+' ends '+own.distanceTo(p).toFixed(2)+' m away')}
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
{// The spur to the cross-belt sorter: a carton for the south is drawn once at every moment and goes on from the hall without a
 // jump, however long the pictures take. In the annex every one of them is there, from the hall those that one can see.
 const E=putWall.wall.spur,L=putWall.wall.line,Q=putWall.sorter.sorter,B=putWall.bigs,home=cam.position.clone(),step=dt=>{advanceFleet(dt);updateOrders(fleetTime);putWall.view(fleetTime,cam.position)}
 const left=r=>r.o?.south&&r.o.terminal?r.o.at+r.o.end-fleetTime:-1,wait=s=>{let r;for(let n=0;!(r=orders.find(r=>left(r)>s&&left(r)<s+2));n++){assert(n<3000,'nothing for the south');step(.05)}return r}
 const big=l=>l.filter(q=>q?.big).length,lying=l=>l.reduce((n,c)=>n+(c.load??[]).filter(q=>q.big&&q.on).length,0)
 for(const [place,dt] of [[33,.016],[0,.05],[33,.13]]){
  visit(place);const r=wait(1),o=r.o,far=place===0,a=B.spur.body.instanceMatrix.array;let past=r.cart.position.clone(),over=0
  for(let k=0;k<5/dt;k++){
   step(dt);const i=E.cartons.findIndex(c=>c.id===o.id);assert.equal(r.cart.visible,i<0,'drawn twice or not at all');const at=i<0?r.cart.position.clone():new T.Vector3(a[i*16+12],a[i*16+13],a[i*16+14]);if(i>=0)over++
   assert(at.distanceTo(past)<F.speed*dt+.003,'the carton jumps '+at.distanceTo(past)+' at '+at.toArray());past=at
   const moved=[Q.runner.cage,Q.loader.cage].filter(Boolean),cages=Q.cages.filter(c=>!moved.includes(c)&&!Q.docks.some(d=>d.d!==0&&d.cages.includes(c)))
   assert.equal(B.spur.body.count,E.cartons.length+(far?big(L.parcels.filter(p=>p.s>joinS-6&&p.s<joinS+5)):0));assert.equal(B.live.body.visible,!far)
   if(!far){assert.equal(B.live.body.count,big(L.parcels)+big(Q.parcels)+lying(moved)+putWall.wall.combine.cartons.filter(c=>c.shut).length);assert.equal(B.still.body.count,lying(cages))}
  }
  assert(over>2/dt,'it does not take the spur');assert.equal(labelOf(o.i,o.n),r.tag.no)
 }
 // Whoever follows such an order stays with the carton: the camera glides over, and the end gives the view back.
 {visit(4);const eye=cam.position.clone(),o=wait(3).o;selectLoad(o);let past=null;assert(o.path.at(-1)[1]>69,'the way on the map ends in the hall')
  for(let k=0;k<260;k++){step(.03);if(tracked&&transferAge(tracked,fleetTime)>=tracked.end)goSouth(tracked);if(tracked)focusLoad();if(journey.on)journey.step(.03,false);showProgress();if(past)assert(past.distanceTo(cam.position)<.35,'camera jumps '+past.distanceTo(cam.position));past=cam.position.clone()}
  assert(journey.on&&!tracked&&journey.journey===cartonWay&&cartonWay.order.id===o.id&&journeyMark.visible,'the carton is lost at the outlet');assert(cam.position.z<64)
  onkeydown({code:'ArrowRight',key:'ArrowRight',preventDefault(){}});for(let k=0;k<900&&cartonWay.stage<1;k++){advanceFleet(.03);journey.step(.03,false)}assert(cartonWay.stage>0&&cam.position.z>64.5,'the ring is not reached');onkeydown({code:'Escape',key:'Escape'});assert(!journey.on&&!follow&&eye.distanceTo(cam.position)<.001,'View is not restored')}
 // The sorter has no room: the order goes to a dock of the hall instead, also for those who follow it.
 {const r=wait(12),o=r.o,due=o.at+o.end;selectLoad(o);assert(E.transfer.refuse({id:o.id,due}));step(.05);assert(tracked===o&&r.o===o&&!o.south&&[25,45].includes(o.door)&&o.path.at(-1)[0]>74,'no way for the carton that stays');while(fleetTime<due+3){step(.05);focusLoad();assert(r.cart.visible&&!E.cartons.some(c=>c.id===o.id))}assert(subject.x>F.southX+1);stopWatch();stays.delete(o.id);stays.news++;updateOrders(fleetTime)}
 // Nothing fixed stands in the way, neither in the hall nor in the opening of the fire wall or on the belt behind it.
 {const long=wallZ-fromZ,way=s=>s<long?[F.southX,s<16?F.H:highY,fromZ+s]:[F.southX+s-long,highY,wallZ];require('./verify-static.cjs')(scene,{lanes:1,palletBeat:12,totePose:()=>[99,0,0],order:()=>({from:0,until:0,terminal:true,cartStart:0,end:long+9.8}),cartonPose:(o,t)=>way(t)},T,assert)}
 cam.position.copy(home);console.log('Spur OK',E.stats.come)
}
{const R=mobileRacks.racks;visit(23);cam.position.set(48.6,1.67,R.z[0]+.24);cam.rotation.set(0,-Math.PI/2,0,'YXZ');for(let i=0;i<9000&&(R.moving||R.open===0);i++)mobileRacks.step(.05,null);operate.update(true);assert.equal(operate.now?.text,'Gasse 1 öffnen');onkeydown({code:'Semicolon',key:'ö'});operate.update(true);assert.equal(operate.now?.text,null);assert(operate.press(),'A press while the racks travel is answered');for(let i=0;i<4000&&(R.open!==0||R.moving);i++)mobileRacks.step(.05,cam.position);assert.equal(R.open,0,'The visitor gets the aisle')
 // The route train stands until its cages are changed: board when it is about to leave. Nobody steps off inside a lorry:
 // with the high-lift trucks the ride goes on until they are out again.
 {let n=0;for(const v of ride.vehicles){if(v.name==='Routenzug')for(let i=0;i<30000&&!annex.flow.train.goal;i++)annex.flow.step(.05,annex.flow.fleet,null);const [x,z]=v.pose();cam.position.set(x+1,1.67,z);ride.board(v);yaw=0;move(.02);assert(ride.on);let past=cam.position.clone(),way=0;for(let i=0;i<6000&&(i<200||way<2||Math.abs(v.pose()[0])>78);i++){advanceFleet(.05);move(.05);const d=past.distanceTo(cam.position);assert(d<.35,'Ride jumps '+v.name+' '+d);way+=d;past=cam.position.clone()}assert(way>1,'Ride stands still '+v.name);assert.equal(ride.controls().length,1);assert.equal(ride.leave(),'Abgestiegen.');assert(!ride.on&&cam.position.y<1.7&&Math.hypot(cam.position.x-v.pose()[0],cam.position.z-v.pose()[1])<7.5);n++}console.log('Ride along OK',n)}
 visit(22);cam.position.set(50.7,1.67,-32.4);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Not-Halt drücken');operate.press();for(let i=0;i<20;i++)pickCell.step(.05);const p={...pickCell.cell.tip};for(let i=0;i<40;i++)pickCell.step(.05);assert.deepEqual({...pickCell.cell.tip},p,'The robot stands');operate.update(true);assert.equal(operate.now?.text,'Not-Halt entriegeln');operate.press()
 const m=amadeus.trucks[0];m.halt=true;for(let i=0;i<40;i++)amadeus.step(.05,null);const q=[m.x,m.z,m.a,m.lift];for(let i=0;i<40;i++)amadeus.step(.05,null);assert.deepEqual([m.x,m.z,m.a,m.lift],q,'The truck stands');cam.position.set(-40,1.67,8);operate.update(true);assert(!m.halt);console.log('Visitor controls OK')}
{// Eight articles to a tote: every one is there once, moves without a jump and appears or goes only behind a closed door.
 const back=fleetTime,shown=()=>{return new Map(articles.all.filter(g=>g.visible).map(g=>[g,g.position.clone()]))}
 const at=t=>{fleetTime=t;advanceFleet(0);updateOrders(t)},gone=new Set()
 let past=null,most=0,moved=0,gripped=0;const from=3600,step=.1
 for(let t=from;t<from+200;t+=step){
  at(t);const now=shown(),open=[0,1,2].map(k=>F.trailerPose(k,Math.ceil((t-F.supplyBase(k)-F.leaveAt)/F.palletBeat)+1,t));most=Math.max(most,now.size)
  if(past){
   for(const [g,p] of now){const q=past.get(g);if(!q){assert(p.x<-79,'An article appears in the hall '+p.toArray());continue}const v=p.distanceTo(q)/step;moved=Math.max(moved,v);assert(v<5.2,'An article jumps '+v+' at '+p.toArray())}
   // Whatever is gone has left with its parcel or its pallet, or in the closed carton that turns off to the south annex.
   for(const [g,p] of past)if(!now.has(g))assert(p.x>59||p.x<-79||Math.hypot(p.x-F.southX,p.y-F.H,p.z-47.8)<.3,'An article vanishes at '+p.toArray())
  }
  // In every tote lies what the plan says, and the block hangs on the cups of its gripper.
  if(Math.round((t-from)/step)%7===0){
   for(const r of orders)if(r.bin.visible){let n=0;for(const [g,p] of now)if(p.distanceTo(r.bin.position)<.46&&Math.abs(p.y-r.bin.position.y)<.42)n++;const l=F.perTote-r.o.picked-(r.age>=F.pickTime+.7?1:0);if(r.age<F.pickTime-1||r.age>F.returnTime&&r.age<r.o.until-1.4)assert.equal(n,l,'tote '+r.o.unit+' at '+r.age)}
   for(let k=0;k<3;k++){const f=Math.floor((t-F.supplyBase(k)-F.gripped)/F.fillBeat),{head,bars}=decanters[k];if(t>F.supplyBase(k)+F.fillBeat*f)continue
    const first=(k*F.lots+F.mod(f,F.lots))*F.perTote,block=articles.all.slice(first,first+F.perTote);gripped++
    for(const g of block)assert(g.visible&&Math.abs(g.position.y-head.position.y)<1e-6&&bars.some(b=>Math.abs(b.position.x+head.position.x-g.position.x)<1e-6)&&Math.abs(Math.abs(g.position.z-head.position.z)-.0935)<1e-6,'the gripper has lost an article')}
  }
  past=now
 }
 assert(most>1500&&gripped>100)
 // A jump in time leaves nothing behind: the same second looks the same again. Cartons that have gone over to the wall have a
 // state of their own, and with it the choice who goes over: they are left out.
 const E=putWall.wall.combine,look=t=>{at(t);for(const c of E.cartons.splice(0))E.part(c.id,E.pairs.get(c.id));updateOrders(t);const own=new Set(orders.filter(r=>F.crossOf(r.o.i,r.o.n,r.o.slot)).map(r=>r.sku));return [...shown()].filter(([g])=>!own.has(g)).map(([g,p])=>g.userData.no+':'+p.toArray().map(v=>v.toFixed(5))).sort().join()}
 const a=look(9000.4);assert(a.length>9000);at(3700);at(20000);assert(look(9000.4)===a,'left over after a jump')
 console.log('Articles OK: up to '+most+' in sight, fastest '+moved.toFixed(1)+' m/s');at(back)
}
{// Orders are followed whose article is repacked now and picked on the first visit of its tote. An empty tote is really empty.
 const back=fleetTime,long=[];
 for(let k=0;k<60;k++){fleetTime=4000+47.3*k;advanceFleet(0);updateOrders(fleetTime)
  for(const key of ['KeyT','KeyN']){onkeydown({code:key});const o=tracked,t=fleetTime-o.at;assert(o&&o.pallet===(key==='KeyT')&&!o.picked&&t<o.from&&t>o.from-75,'article is repacked too late');long.push(o.end-t);showProgress()}
  stopWatch();onkeydown({code:'KeyB'});assert(tracked&&F.drained(tracked)&&returnView,'the followed tote is not empty');showProgress();stopWatch()
 }
 assert(Math.max(...long)<840&&long.reduce((a,b)=>a+b)/long.length<490,'journeys '+Math.max(...long));console.log('Followed articles take '+Math.round(Math.min(...long))+' to '+Math.round(Math.max(...long))+' s')
 fleetTime=back;advanceFleet(0);updateOrders(back)
}
{// Whatever has rested far away and shows up beside the visitor is drawn at once: here the pallet that rolls out of its trailer.
 const back=fleetTime,eye=cam.position.clone(),from=F.supplyBase(1)+F.leaveAt+12*F.palletBeat,near=o=>o.visible&&Math.hypot(o.position.x-cam.position.x,o.position.z-cam.position.z)<28
 cam.position.set(-76.4,1.7,F.dockZ(1)+2.6);loose.rest.fill(100);let before=new Set(),came=0
 for(let n=-30;n<30;n++){fleetTime=from+n/60;advanceFleet(0);updateOrders(fleetTime);refreshLoose()
  const now=new Set(loose.list.filter((o,i)=>loose.up[i]<0&&near(o)));if(n>-20)loose.list.forEach((o,i)=>{if(!now.has(o))return;if(!before.has(o))came++;assert(loose.shown[i],'missing in a picture at '+o.position.toArray())});before=now}
 assert(came>10,'nothing has shown up');cam.position.copy(eye);fleetTime=back;advanceFleet(0);updateOrders(back)
}
{// A phone follows what is out of sight in every eighth picture only. What is in the picture must be the same as on a strong computer.
 // A margin around the picture is counted as in sight as well, there a fast shuttle may come in a little late.
 const back=fleetTime,eye=cam.position.clone(),turn=cam.quaternion.clone(),was=governor.thrifty,m4=new T.Vector3();let most=0,parts=0,skipped=0
 const picture=()=>{const all=new Map();dynamic.forEach((d,n)=>{const {slot,size,at,live,order}=d.runs;let sum=0;for(let j=0;j<live;j++){const i=order[j];assert.equal(at[i],sum,'gap in the buffer');sum+=size[i];if(loose.sight[slot[i]]===2)all.set(n+'/'+i,[...d.mesh.instanceMatrix.array.slice(at[i]*16+12,at[i]*16+15)])}assert.equal(d.mesh.count,sum)});return all}
 for(const [x,z,to] of [[0,20,0],[-20,40,2],[10,80,1],[-60,-40,3]])for(let n=0;n<45;n++){
  fleetTime+=1/30;advanceFleet(0);cam.position.set(x+n*.04,1.7,z);cam.rotation.set(0,to+n*.06,0,'YXZ');cam.updateMatrixWorld(true)
  governor.thrifty=true;animate(fleetTime);if(n%9<8)continue
  const few=picture();skipped+=loose.idle.reduce((a,b)=>a+b,0);const tick=loose.tick
  governor.thrifty=false;animate(fleetTime);const all=picture();loose.tick=tick
  for(const [k,p] of all){m4.set(...p).project(cam);if(Math.abs(m4.x)>1||Math.abs(m4.y)>1||m4.z>1)continue;const q=few.get(k);assert(q,'missing on a phone: '+k+' at '+p);most=Math.max(most,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));parts++}
 }
 // Far persons take turns: nobody rests twice in a row, and who comes near moves in every picture again.
 {let rested=0;const before=new Set();governor.thrifty=true;cam.position.set(0,1.7,20);cam.rotation.set(0,0,0);cam.updateMatrixWorld(true);for(let n=0;n<8;n++){fleetTime+=1/30;advanceFleet(0);animate(fleetTime);const now=workforce.filter(({model})=>model.doze);for(const w of now){rested++;if(n>1&&before.has(w))assert(false,'rests twice');assert(w.p.parent===scene&&w.p.position.distanceTo(cam.position)>18)}before.clear();now.forEach(w=>before.add(w))}
  governor.thrifty=false;animate(fleetTime);assert(rested>8&&!workforce.some(({model,p})=>model.doze||p.doze),'rested '+rested)}
 assert(parts>5000&&skipped>1e4,parts+' '+skipped);assert(most<.5,'far behind: '+most);console.log('Phones draw the same '+parts+' runs, at most '+most.toFixed(3)+' m behind')
 governor.thrifty=was;cam.position.copy(eye);cam.quaternion.copy(turn);cam.updateMatrixWorld(true);fleetTime=back;advanceFleet(0);updateOrders(back);animate(back)
}
{// Where the plant and the places take turns, everything that moves must be half way in one picture and there in the next.
 const back=fleetTime,eye=cam.position.clone(),turn=cam.quaternion.clone(),was=governor.thrifty,m=new T.Matrix4();let mids=0,ends=0,meshes=0
 const at=()=>{const all=new Map();dynamic.forEach((d,n)=>{const {slot,size,at,live,order}=d.runs,a=d.mesh.instanceMatrix.array;for(let j=0;j<live;j++){const i=order[j];all.set(n+'/'+i,[slot[i],a[at[i]*16+12],a[at[i]*16+13],a[at[i]*16+14],n,i])}});return all},near=(a,b,far)=>Math.hypot(a[1]-b[1],a[2]-b[2],a[3]-b[3])<far
 cam.position.set(0,1.7,14);cam.rotation.set(0,0,0);cam.updateMatrixWorld(true);governor.thrifty=true;relay.part=loose.part=0;animate(fleetTime);const t0=fleetTime;let old=null
 for(let n=0;n<40;n++){
  relay.part=loose.part=1;advanceFleet(1/30,null,1/15);updateOrders(fleetTime);animate(fleetTime);const start=at()
  if(old)for(const [k,p] of start){const {local,first}=dynamic[p[4]].runs;m.fromArray(local,first[p[5]]*16).premultiply(loose.list[p[0]].matrixWorld);if(loose.moved[p[0]]===loose.tick-1){assert(near(p,[0,m.elements[12],m.elements[13],m.elements[14]],1e-3),'has not arrived '+k);ends++}}
  assert.equal(relay.list.length,0)
  relay.part=loose.part=2;const time=fleetTime;advanceFleet(1/30,null,-1);assert.equal(fleetTime,time,'the plant has to wait');animate(fleetTime);const half=at();for(const o of relay.list){assert(o.goal);meshes++}
  // The same limit as in relay.mix, along the axes: what is put somewhere else does not travel, and what spins fast turns at once.
  const leapt=k=>[12,13,14].reduce((s,j)=>s+Math.abs(loose.now[k*16+j]-loose.past[k*16+j]),0)>1.2||[0,4,8].some(c=>{let q=0,l=0;for(let j=c;j<c+3;j++){q+=loose.now[k*16+j]*loose.past[k*16+j];l+=loose.now[k*16+j]**2}return q<.8*l})
  relay.part=loose.part=1;animate(fleetTime);const end=at()
  for(const [k,p] of half){const a=start.get(k),b=end.get(k);if(!a||!b||near(a,b,1e-6)||leapt(p[0]))continue;assert(near(p,[0,(a[1]+b[1])/2,(a[2]+b[2])/2,(a[3]+b[3])/2],.02),'not half way '+k+' '+[a,p,b].map(q=>q.slice(1,4)));mids++}
  old=end
 }
 assert(Math.abs(fleetTime-t0-40/15)<1e-6,'the plant loses time');assert(mids>400&&ends>400,[mids,ends,meshes].join())
 relay.part=loose.part=0;governor.thrifty=was;animate(fleetTime);assert(!relay.list.length);console.log('Shared pictures OK: '+mids+' runs half way, '+ends+' arrived, '+meshes+' single parts')
 cam.position.copy(eye);cam.quaternion.copy(turn);cam.updateMatrixWorld(true);fleetTime=back;advanceFleet(0);updateOrders(back);animate(back)
}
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
{// A carton for the put-to-light wall: drawn once at every moment with its articles, without a jump at the outlet, seen from
 // the hall and from the annex. At F1 it gets the pieces from its place in the wall and a lid.
 const E=putWall.wall.combine,D=putWall.combine,L=putWall.wall.line,home=cam.position.clone(),step=dt=>{advanceFleet(dt);updateOrders(fleetTime);putWall.view(fleetTime,cam.position)}
 const left=r=>r.o?.cross&&r.o.terminal?r.o.at+r.o.end-fleetTime:-1,wait=s=>{let r;for(let n=0;!(r=orders.find(r=>left(r)>s&&left(r)<s+2));n++){assert(n<6000,'nothing for the wall');step(orders.some(r=>left(r)>s&&left(r)<s+9)?.05:.4)}return r}
 const a=D.open.instanceMatrix.array,spot=c=>{const i=E.cartons.filter(c=>!c.shut).indexOf(c);return new T.Vector3(a[i*16+12],a[i*16+13],a[i*16+14])},of=o=>E.cartons.find(c=>c.id===o.id)
 for(const [place,dt] of [[0,.05],[33,.016],[33,.13]]){
  visit(place);const r=wait(1),o=r.o,sku=articles.of(o);let past=r.cart.position.clone(),apart=null
  for(let k=0;k<11/dt;k++){step(dt);const c=of(o);assert.equal(r.o===o&&r.cart.visible,!c,'drawn twice or not at all');const at=c?spot(c):r.cart.position.clone();assert(at.distanceTo(past)<1.02*F.speed*dt+.005,'the carton jumps '+at.distanceTo(past));past=at
   assert(sku.visible,'its article is gone');const d=sku.position.clone().sub(at);apart??=d;assert(d.distanceTo(apart)<.03,'the article does not ride along '+d.toArray());assert.equal(D.open.count,E.cartons.filter(c=>!c.shut).length)}
  assert(of(o),'it does not come over')
 }
 // Whoever follows such an order stays with the carton through the fire wall, and sees how both parts come together.
 // The camera of a journey glides over at most 13 m, that is 1.19 m in a step. Further away it cuts.
 {visit(4);const eye=cam.position.clone(),o=wait(3).o;selectLoad(o);let past=null;assert(o.path.at(-1)[1]>69,'the way on the map ends in the hall')
  const c=()=>joinedWay.box,see=(n,go)=>{for(let k=0;k<n&&!go();k++){step(.05);if(tracked&&transferAge(tracked,fleetTime)>=tracked.end)goSouth(tracked);if(tracked)focusLoad();if(journey.on)journey.step(.05,false);showProgress();const cut=past&&(past.z<64)!==(cam.position.z<64);if(past&&!cut)assert(past.distanceTo(cam.position)<1.19||past.distanceTo(cam.position)>9,'camera jumps '+past.distanceTo(cam.position));past=cam.position.clone()}assert(go(),'not reached: '+go)}
  see(200,()=>journey.on);assert(!tracked&&journey.journey===joinedWay&&joinedWay.order.id===o.id&&journeyMark.visible,'the carton is lost at the outlet')
  see(3000,()=>joinedWay.stage===2);assert(cam.position.z>64.5&&c().user,'nobody works on it');const lids=E.lids;see(1200,()=>c().shut);assert.equal(c().items.reduce((n,q)=>n+q.n,0),c().both.lines.reduce((n,l)=>n+l.qty,0));assert(E.lids===lids-1||E.lids>lids,'where is the lid from')
  see(3000,()=>joinedWay.stage>2);assert(L.parcels.includes(c()));onkeydown({code:'Escape',key:'Escape'});assert(!journey.on&&!follow&&eye.distanceTo(cam.position)<.001,'View is not restored')}
 // All places are taken: the carton is packed in the hall, the other half becomes a parcel of its own.
 {const r=wait(12),o=r.o,due=o.at+o.end;selectLoad(o);const q=E.pairs.get(o.id);assert(q?.order.both===o.id,'nothing ordered from the AutoStore');assert(E.transfer.refuse({id:o.id,due}));E.part(o.id,q);step(.05);assert(tracked===o&&!o.cross&&[25,45].includes(o.door)&&o.path.at(-1)[0]>74&&q.order.alone,'no way for the carton that stays')
  while(fleetTime<due+20){step(.05);focusLoad();assert(r.cart.visible&&!of(o))}stopWatch();stays.delete(o.id);stays.news++;updateOrders(fleetTime)}
 // Nothing fixed stands in the way overhead, in the opening of the fire wall, in the lift and on the floor.
 {const way=t=>t<liftAt?toWall(t,upY):t<liftAt+4?[F.crossX,upY-(upY-.7)*(t-liftAt)/4,crossFrom+liftAt]:toWall(Math.min(wallEnd,t-4),.7);require('./verify-static.cjs')(scene,{lanes:1,palletBeat:12,totePose:()=>[99,0,0],order:()=>({from:0,until:0,terminal:true,cartStart:0,end:wallEnd+4}),cartonPose:(o,t)=>way(t)},T,assert)}
 cam.position.copy(home);console.log('Two stores OK',E.stats.joined)
}
{
 // Put wall: every piece in a place is drawn, lights show where pieces go and what is complete.
 visit(31);move(0);assert.equal(dummy.textContent,'Put-to-Light-Wand');const g=autoStore.store,w=putWall.wall,{stock,lamps,belt}=putWall,l=w.line,supplies=[[11.3,86.6],[16.9,86.6]];let t=fleetTime,lit=0,most=0
 for(let i=0;i<3000;i++){
  autoStore.step(.05);t+=.05;if(i%10)continue;putWall.view(t,cam.position)
  assert.equal(stock.count,g.orders.reduce((n,o)=>n+Math.min(12,o.items.reduce((n,q)=>n+q.n,0)),0));most=Math.max(most,stock.count)
  const put=w.putters.reduce((n,m)=>n+m.lit.length,0);lit+=put;assert.equal(lamps.count,put+g.orders.filter(o=>!o.open).length)
  // Every carton is drawn once: closed ones on the belts, in the sorter, in hands and cages, open ones on both decks.
  assert.equal(belt.shells.count,l.parcels.filter(c=>c.shut&&!c.big).length)
  {const q=putWall.sorter,m=q.sorter,moved=[m.runner.cage,m.loader.cage].filter(Boolean),cages=m.cages.filter(c=>!moved.includes(c)&&!m.docks.some(d=>d.d!==0&&d.cages.includes(c)));assert.equal(q.frames.count,cages.length);const small=l=>l.reduce((n,c)=>n+c.n-2*(c.load??[]).filter(q=>q.big&&q.on).length,0);assert.equal(q.still.shells.count,small(cages));assert.equal(q.live.shells.count,m.parcels.filter(p=>!p.big).length+small(moved));assert.equal(q.pushed.count,moved.length)
   for(const f of [q.still.shells,q.live.shells,q.frames,q.bodies]){assert(f.count<=f.instanceMatrix.count);for(let k=0;k<f.count;k++){const x=f.instanceMatrix.array[k*16+12],z=f.instanceMatrix.array[k*16+14];assert(x>32&&x<88&&z>64.2&&z<87,'goods outside the sorter at '+[x,z])}}}
  assert.equal(belt.opens.count,l.empties.length+l.parcels.filter(c=>!c.shut).length+w.packers.filter(m=>m.box).length+(l.forming&&l.forming.u0+(l.forming.u-l.forming.u0)*Math.min(1,g.real/.05)>=.28?1:0)+supplies.length)
  // One of them stands at each place for goods in, beside whoever fills the bins there.
  for(const [u,v] of supplies){let n=0;for(let k=0;k<belt.opens.count;k++)n+=Math.hypot(belt.opens.instanceMatrix.array[k*16+12]-u,belt.opens.instanceMatrix.array[k*16+14]-v)<.1;assert.equal(n,1,'cartons for goods in at '+[u,v])}
  for(const f of [belt.shells,belt.opens,belt.flats,belt.loose,belt.labels]){assert(f.count<f.instanceMatrix.count,'too few instances');for(let k=0;k<f.count;k++){const x=f.instanceMatrix.array[k*16+12],z=f.instanceMatrix.array[k*16+14];assert(x>-26&&z>64.6&&z<88&&(x<(f===belt.loose?-7.6:-8)||f!==belt.opens&&f!==belt.loose&&z<70&&x<39||(f===belt.opens||f===belt.loose)&&supplies.some(([u,v])=>Math.hypot(x-u,z-v)<1.7)),'goods outside the station at '+[x,z])}}
 }
 assert(lit>0&&most>20);const [x,z]=putWall.panel;cam.position.set(x,1.67,z+1.1);cam.rotation.set(0,0,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Lampentest');operate.press();putWall.view(t+=.05,cam.position);assert.equal(lamps.count,336);for(let i=0;i<120;i++)autoStore.step(.05);assert.equal(w.test,0)
 // Along the aisle between ports and wall and round to the packing places. Someone may stand there for up to 20 s.
 const clear=(x,z)=>{for(let n=0;n<1200&&!free(x,z);n++)autoStore.step(.05);return free(x,z)}
 for(const [x,z] of [[-9.9,88],[-11.8,88.4],[-13.3,88],[-13.3,85],[-21.4,75],[-24.8,80.6],[-17,70]])assert(clear(x,z),'way to the wall blocked at '+[x,z]);assert(!free(-11.8,70)&&!free(-11.8,69.2),'the wall can be walked through')
 for(const [x,z] of [[-14.2,75],[-20,75],[-17,84],[-22.8,75],[-24.8,84],[-17,87]])assert(!free(x,z),'packing line can be walked through at '+[x,z])
 {const [x,z]=belt.panel;visit(32);move(0);assert.equal(dummy.textContent,'Packlinie 5');cam.position.set(x-1.1,1.67,z);cam.rotation.set(0,-Math.PI/2,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Packlinie 5 anhalten');operate.press();for(let i=0;i<40;i++)autoStore.step(.05);const s=l.parcels.map(c=>c.s);for(let i=0;i<20;i++)autoStore.step(.05);assert(l.halt&&s.length&&l.parcels.filter(c=>s.includes(c.s)).length>=s.length-1,'belts run on '+JSON.stringify([l.halt,s,l.parcels.map(c=>c.s)]));cam.position.set(-60,1.67,40);operate.update(true);for(let i=0;i<5;i++){move(.1);operate.update(true)}assert(!l.halt,'line stays halted')}
 // Sorter: around the ring and between the chutes and cages, through none of them; the button stops the ring.
 for(const [x,z] of [[39.4,67.2],[34,68],[30,74],[34,82],[72.7,70],[-20,67],[70,80],[72.7,85]])assert(clear(x,z),'way to the sorter blocked at '+[x,z]);for(const [x,z] of [[36,70.5],[52,74],[70.8,74],[50.75,69],[50.75,66.5],[33.2,74]])assert(!free(x,z),'sorter can be walked through at '+[x,z])
 {const q=putWall.sorter,m=q.sorter,[x,z]=q.panel;visit(33);move(0);assert.equal(dummy.textContent,'Quergurtsorter');cam.position.set(x,1.67,z-1);cam.rotation.set(0,Math.PI,0,'YXZ');operate.update(true);assert.equal(operate.now?.text,'Sorter anhalten');operate.press();for(let i=0;i<60;i++)autoStore.step(.05);const w=m.way;for(let i=0;i<20;i++)autoStore.step(.05);assert.equal(m.way,w,'ring runs on');cam.position.set(-60,1.67,40);for(let i=0;i<5;i++){move(.1);operate.update(true)}assert(!m.halt,'ring stays halted')}
 console.log('Put wall, packing line and sorter OK',most+' pieces in the places')
}
{
 // Double cycle as it is drawn: a loaded bot carries its tote, only empty ones use the high line, the storage lift has its
 // plate under the tote until the shelf takes over, and what rests in the rack is exactly where the plan has it.
 const back=fleetTime,near=(a,b,x,z)=>Math.hypot(a.x-b.x-(x||0),a.z-b.z-(z||0));let carried=0,returned=0,high=0,rested=0
 for(let k=0;k<96;k++){
  fleetTime=7000+k*1.37;advanceFleet(0);updateOrders(fleetTime)
  for(const r of orders){
   const o=r.o,q=r.age,w=o.trip,p=r.bin.position;if(!r.bin.visible)continue
   for(const [from,to,bot] of [[-w.ahead,w.combed-.68,o.bot],[w.up+.46,w.down-.68,w.outbound?o.escort:-1]])if(bot>=0&&q>from&&q<to){
    assert(near(p,bots[bot].position)<1e-6&&Math.abs(p.y-bots[bot].userData.deck.position.y)<1e-6,'tote '+o.unit+' is not on bot '+bot);if(bot===o.bot&&from<0)carried++;else returned++}
   if(q>F.outTime+6&&p.y>3.2&&p.z>12){high++;assert(F.drained(o),'part-used tote on the high line')}
   if(q<o.fetch?q>=o.put:q>=o.laid&&!F.drained(o)){rested++;const s=F.totePose(o,q);assert(Math.abs(p.x-s[0])+Math.abs(p.y-s[1])+Math.abs(p.z-s[2])<1e-9,'tote in the rack is not at its place')}
  }
 }
 assert(carried>500&&returned>400&&high>20&&rested>6000,'totes seen '+[carried,returned,high,rested])
 fleetTime=back;advanceFleet(0);updateOrders(back);console.log('Double cycle OK',carried+' full, '+returned+' part-used on bots, '+high+' empty on the high line')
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
// The exchange of the lorry at WA 09 as one sees it, and its loader on the way to WA 11 and back.
{const keep=fleetTime,past=cam.position.clone(),b=F.boxDoor(25),t0=b.opened+b.done,rig=rigs.get('E25')[0],e=docks.loaders.list[0],[man,mate]=docks.crew.map(c=>c.p.position),go=u=>{fleetTime=t0+u;advanceFleet(0)}
 const parts=[],hung=[...new Set(dynamic.flatMap(d=>[...d.runs.slot]))].filter(i=>{for(let p=loose.list[i];p;p=p.parent)if(p===rig)return true});rig.traverse(q=>{if(q.isMesh&&q.name==='rig')parts.push(q)});assert.equal(parts.length,5)
 // What the batches draw of the lorry: nothing at all while the dock is empty.
 // After a leap in time a part may need a second picture to go.
 const drawn=()=>{refreshLoose();refreshLoose();return hung.filter(i=>loose.shown[i]).length}
 cam.position.set(77.6,1.67,25.4)
 go(-30);assert(drawn()>3&&rig.visible&&rig.position.length()<1e-6&&man.x>79.5&&Math.abs(man.z-25)<1&&mate.x>79.5&&Math.abs(mate.z-45)<1,'loaders not in their trailers')
 go(24);assert(Math.hypot(man.x-78.22,man.z-27.87)<.05&&man.y<.01,'nobody at the panel');assert(rig.position.length()<1e-6)
 go(62);assert(rig.visible&&rig.position.length()>20&&parts.every(q=>q.visible),'lorry does not leave');cam.position.set(20,1.67,25);go(62.1);assert(parts.every(q=>!q.visible),'tractor drawn through the wall');cam.position.set(77.6,1.67,25.4)
 go(e.leave+24);assert(Math.abs(man.x-59.3)<.02&&man.y>2&&docks.blocked(man.x,man.z)&&!free(man.x,man.z),'loader not on the stairs')
 go(e.begin+40);assert(!rig.visible&&!drawn()&&man.x>85&&Math.abs(man.z-45)<1.1&&Math.hypot(man.x-mate.x,man.z-mate.z)>.75,'loaders do not share the open door')
 go(480);assert(rig.visible&&rig.position.length()>20);go(e.quit+e.back.time+5);assert(Math.hypot(man.x-78.22,man.z-27.87)<.05,'loader late at the panel')
 go(640);assert(drawn()>3&&rig.visible&&rig.position.length()<1e-6&&b.lorry(fleetTime)===b.lorry(t0-1)+1&&b.inTrailer(b.rel(fleetTime))<30&&man.x>90,'no empty lorry in the dock')
 // A visitor in front: the loader stops at arm's length, waits, and walks on faster afterwards.
 go(e.leave+9);const [x,z]=[man.x,man.z];cam.position.set(x-1.6,1.67,z);for(let k=0;k<50;k++)advanceFleet(.1);assert(e.blocked&&Math.hypot(man.x-cam.position.x,man.z-cam.position.z)>.55&&Math.hypot(man.x-x,man.z-z)<1.1,'loader runs into the visitor')
 cam.position.set(77.6,1.67,20);const late=e.lag;for(let k=0;k<60;k++)advanceFleet(.1);assert(late>3&&e.lag<late-1&&!e.blocked&&transit.due>fleetTime+5,'loader does not walk on')
 // In front of the panel nobody can be made up for: the plant stands until the way is free.
 go(8);cam.position.set(77.9,1.67,27.2);for(let k=0;k<250;k++)advanceFleet(.1);const held=fleetTime-t0;assert(held>9&&held<16&&Math.hypot(man.x-77.9,man.z-27.2)>.55&&transit.backpressure,'panel '+held)
 cam.position.set(74,1.67,20);for(let k=0;k<50;k++)advanceFleet(.1);assert(fleetTime-t0>held+4&&!transit.backpressure,'plant does not go on')
 cam.position.copy(past);fleetTime=keep;advanceFleet(0);console.log('Lorry exchange at WA 09 OK')}
// The tag of the put wall counts what can be emptied now, and a packer who waits for a lid does not lack cartons.
{const tag=insight.tags.find(t=>t.a.name==='Put-to-Light-Wand'),g=autoStore.store,m=putWall.wall.packers[1],{state}=m,all=g.orders;m.state='Wartet auf Deckel'
 g.orders=[{open:0,packer:null,both:'x',items:[],lines:[]}];assert.equal(insight.read(tag).state,'Alle fertigen Fächer geleert');assert.equal(cockpit.source('pack').load()[1],0)
 g.orders=[{open:0,packer:null,both:null,items:[],lines:[]}];assert.equal(insight.read(tag).state,'1 Fach bereit zum Leeren');m.state='Wartet auf leeren Karton';assert.equal(insight.read(tag).state,'Keine Leerkartons');m.state=state;g.orders=all;console.log('Put wall figures OK')}
// No gate opens onto the outside wall: nothing fixed stands at eye level between the hall and the lorry.
{const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Vector3(),moving=new Set(dynamic.map(d=>d.mesh)),shut=new Set()
 scene.traverse(o=>{if(!o.isInstancedMesh||moving.has(o))return
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,e);if(Math.abs(Math.abs(p.x)-80.2)<.2&&e.x<1&&Math.abs(p.y-1.5)<e.y/2)for(const z of gates(Math.sign(p.x)))if(Math.abs(p.z-z)<e.z/2+1)shut.add([Math.sign(p.x)*80,z].join(' '))}})
 assert.equal([...shut].join(', '),'','wall in a gate');console.log('Gates open into the lorries OK',gates(-1).length+gates(1).length)}
// Behind the goods the camera passes between the posts of the scan arch in front of WA 03 and WA 04.
for(const [mode,manual] of [['order',true],['order',false],['shipping'],['shipping']]){
 observeFreight(mode);if(mode==='order'){const next=()=>[...inventory.units].filter(u=>u.order&&!u.trip&&u.l.manual===manual).sort((a,b)=>(a.buffer??1e9)-(b.buffer??1e9))[0];for(let k=0;k<9000&&!next();k++)inventory.advance(.2);freight.u=next()}
 let n=0;for(let k=0;k<9000&&n<3;k++){inventory.advance(.2);focusFreight();const {x,y,z}=cam.position;if(y<2.4&&Math.abs(x-75.23)<.4){n++;assert(inventory.docks.some(d=>Math.abs(z-d.z-NORTH)<.6),'a post of the arch hides the goods '+[mode,x,z])}}
 assert(n===3,'camera does not pass the arch '+mode);if(mode==='order')stopWatch()}
stopWatch();console.log('Camera between the posts of the arch OK')
// People on their rounds never walk through each other.
{const l=extras.people,all=[...l,extras.clean],keep=all.map(o=>({...o}));let least=9
 for(let k=0;k<18000;k++){extras.step(.1,null);l.forEach((a,i)=>{for(let j=0;j<i;j++)least=Math.min(least,Math.hypot(a.x-l[j].x,a.z-l[j].z))})}
 all.forEach((o,i)=>Object.assign(o,keep[i]));assert(least>.9,'people on their rounds come as close as '+least.toFixed(2)+' m');console.log('People on their rounds OK',least.toFixed(2))}
// The person in the container at WE 04 goes from case to case, out for the change of vehicle and back in, and never jumps.
{const at=new T.Vector3(),l=inventory.lanes[3],seen=[],man=workforce.map(w=>w.p).find(p=>{p.updateWorldMatrix(true,false);at.setFromMatrixPosition(p.matrixWorld);return at.x< -76.5&&Math.abs(at.z-l.z+2.25-NORTH)<2})
 for(let n=0;n<20000&&!(l.swapAt>inventory.time);n++)inventory.advance(1)
 while(inventory.time<l.swapAt+100){
  inventory.advance(.05);wing.update();const {x,z}=man.position,a=man.rotation.y,[u,v,b]=seen.at(-1)||[x,z,a];seen.push([x,z,a])
  assert(Math.hypot(x-u,z-v)<.15&&Math.abs(Math.sin((a-b)/2))<.2,'person jumps '+[inventory.time-l.swapAt,u,v,b,x,z,a].map(q=>q.toFixed(2)))
 }
 assert(Math.max(...seen.map(p=>p[0]))> -77.5&&Math.min(...seen.map(p=>p[0]))< -90.5,'nobody leaves the container');console.log('Person in the container OK',seen.length)}
// Nobody who only looks at a station from its viewpoint may bring the plant to a halt.
for(const i of [0,1,2,8,18,19]){const [x,z]=spots[i],q=new transit.constructor(10.86);let held=0;for(let k=0;k<600;k++){q.step(.1,{x,z});if(q.backpressure)held++}assert.equal(held,0,'Viewpoint '+i+' blocks the FastBots')}console.log('Viewpoints clear of the lanes OK')
for(const i of [18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38]){visit(i);assert(free(cam.position.x,cam.position.z),'Destination '+i+' is blocked')}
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
{// WA 03 and WA 04: openings, lanes, loads, views and switches.
 const box3=new T.Box3(),m=new T.Matrix4(),size=new T.Vector3(),pieces=[]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{if(!o.isInstancedMesh||dynamic.some(d=>d.mesh===o)||o.count<1||/Wheel/.test(o.name))return;o.geometry.boundingBox||o.geometry.computeBoundingBox();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);box3.copy(o.geometry.boundingBox).applyMatrix4(m);if(box3.max.x>60&&box3.min.x<144&&box3.max.z>-125&&box3.min.z< -85)pieces.push(box3.clone())}})
 const inside=(x0,x1,y0,y1,z0,z1)=>pieces.filter(b=>b.min.x<x1&&b.max.x>x0&&b.min.y<y1&&b.max.y>y0&&b.min.z<z1&&b.max.z>z0)
 for(const d of inventory.docks){const z=d.z+NORTH
  // Nothing fixed stands in the opening, in the lane of the lorry with its mirrors or in the passage of the freight building.
  assert(isGate(1,z));for(const [what,...v] of [['opening',79.4,80.9,1.02,3.3,z-1.2,z+1.2],['lane',80.7,107,-1.08,3.38,z-1.32,z+1.32],['mirrors',92,107,.4,2.6,z-1.72,z+1.72],['passage',107,142,-1.1,4.6,z-3.3,z+3.3]]){const hit=inside(...v);assert.equal(hit.length,0,d.name+' '+what+': '+JSON.stringify(hit[0]))}
 }
 assert(inside(107,142,0,4,-222+115,-222+117).length>0,'no pier between the two passages')
 console.log('Gates and lanes free OK',pieces.length)
}
{// Views and switches of both gates. A closed gate takes nothing new, and opens again once the visitor has gone.
 const eye=cam.position.clone(),turn=[yaw,pitch],key=code=>onkeydown({code,key:code,preventDefault(){}}),said=id=>controls[id].textContent
 key('F4');const first=freight.dock;key('F4');assert(follow&&freight.dock===inventory.docks[1-inventory.docks.indexOf(first)],'F4 does not change the gate');
 for(const d of inventory.docks){
  if(freight.dock!==d)key('F4');let inYard=0,indoors=0
  for(let n=0;n<2600&&!(inYard>20&&indoors>20);n++){inventory.advance(.5);wing.update();focusFreight();const q=gate(d.active,inventory.time)
   assert(said('#bill').startsWith(d.name));assert(Math.abs(cam.position.z-NORTH-d.z)<15,'camera at the wrong gate')
   if(q.d>0){inYard++;assert(cam.position.x>80&&(cam.position.z-NORTH-d.z)*yardSide(d)>14,'the other lorry stands in the picture')}else if(q.bridge===1&&cam.position.x<80)indoors++}
  assert(inYard>20&&indoors>20,d.name+' '+[inYard,indoors])
 }
 stopWatch()
 for(const [k,d] of inventory.docks.entries()){const o=inventory.docks[1-k],tag=insight.tags.find(t=>t.a.name==='Versand · '+d.name)
  cam.position.set(63.36,1.67,d.z+NORTH+2.7);cam.rotation.set(0,0,0,'YXZ');assert(free(cam.position.x,cam.position.z),'no way to the switch of '+d.name)
  operate.update(true);assert.equal(operate.now?.text,d.name+' sperren');assert(operate.press()&&d.halt);assert.equal(insight.read(tag).state,'Tor gesperrt')
  const from=inventory.time,late=new Set(),went=new Set();for(let n=0;n<1500;n++){inventory.advance(1);for(const u of inventory.units)if(u.dock&&u.buffer>from)(u.dock===d?late:went).add(u.id)}
  assert(!late.size&&went.size>25,d.name+' closed: '+[late.size,went.size]);operate.update(true);assert.equal(operate.now?.text,d.name+' freigeben')
  cam.position.set(-20,1.67,-100);operate.update(true);assert(!d.halt,'the gate stays closed after the visitor has left')
  // An order that takes the long way is followed to the right gate.
  let u;for(let n=0;n<9000&&!(u=[...inventory.units].find(u=>u.dock===o&&+u.l.manual===k&&!u.delivered&&inventory.time>u.go));n++){d.halt=true;inventory.advance(.5)}
  d.halt=false;assert(u,'nobody takes the long way');follow=true;freight={u,mode:'order',source:'order',part:0,waiting:null};wing.update();focusFreight();assert(said('#unit').startsWith(o.name)&&said('#phase').endsWith(o.name),said('#unit')+' '+said('#phase'));stopWatch()
 }
 inventory.advance(900);wing.update();bridge=null;deck=false;cam.position.copy(eye);[yaw,pitch]=turn
 console.log('Gates WA 03 and WA 04, views and switches OK')
}
// While its article is packed into the tote, and when a tote changes hands in the rack, the camera stands beside it: any
// gate can fill for any station.
{
 const now=fleetTime,eye=cam.position.clone(),turn=cam.rotation.clone(),was=[tracked,follow,returnView];follow=true;returnView=false;const seen=new Set()
 for(let i=0;i<F.lanes;i++)for(let n=200;n<208;n++){
  const o=tracked=F.order(i,n),fresh=!o.picked;for(const s of fresh?[-3,.3]:[.3]){fleetTime=o.at+o.from+s;focusLoad();const d=cam.position.distanceTo(subject);assert(d<4,'article of station '+(i+1)+', gate WE 0'+(7+o.dock)+': camera '+d.toFixed(1)+' m away')}
  if(fresh)seen.add(o.dock)}
 assert.equal(seen.size,3);fleetTime=now;[tracked,follow,returnView]=was;cam.position.copy(eye);cam.rotation.copy(turn);console.log('Camera at the repacking gates OK')
}
// What is carried by hand passes over the end stops of the tour chutes and over the kitting bench, not through them.
{
 const f=annex.flow,eye=cam.position.clone(),who=m=>workforce.reduce((a,b)=>Math.hypot(a.p.position.x-m.x,a.p.position.z-m.z)<Math.hypot(b.p.position.x-m.x,b.p.position.z-m.z)?a:b).p
 const hands=[f.loader,f.builder].map(m=>[m,who(m).userData.carry]);let cartons=0,displays=0,low=9,sunk=9,held=false,t=f.fleet??fleetTime
 for(let k=0;k<30000&&(cartons<4||displays<1);k++){
  cam.position.set(55,1.7,5);annex.step(.05,t+=.05,null);annex.view(.05,cam.position)
  for(const [m,c] of hands){const {x,y,z}=c.position,a=c.rotation.y,b=Math.abs(Math.cos(a)),d=Math.abs(Math.sin(a))
   if(m.carry==='box'&&x+.267*b+.18*d>68.91&&x-.267*b-.18*d<68.95&&f.chutes.some(q=>Math.abs(q.z-z)<.35+.267*d+.18*b))low=Math.min(low,y-.26-.267*Math.abs(Math.sin(c.rotation.z)))
   if(m.carry==='display'&&x>38.6&&x<41.4&&z< -10.3){sunk=Math.min(sunk,y-.15);if(!held)displays++}
   if(m===f.builder)held=m.carry==='display';else if(m.carry==='box'&&!hands.box)cartons++}
  hands.box=f.loader.carry==='box'
 }
 assert(cartons>3&&displays,'nothing carried '+[cartons,displays]);assert(low>1.22,'carton through the end stop, base at '+low);assert(sunk>.905,'display in the bench, base at '+sunk)
 cam.position.copy(eye);console.log('Carried over end stops and bench OK: '+(100*(low-1.22)).toFixed(0)+' and '+(100*(sunk-.905)).toFixed(1)+' cm')
}
// Whoever opens or closes a port at its board and walks away leaves the ports staffed as before.
{
 const eye=cam.position.clone(),look=cam.rotation.clone(),open=()=>autoStore.stands.filter(s=>s.pick&&s.p.open).map(s=>s.p.id).join(),at=(x,z)=>{cam.position.set(x,1.67,z);operate.update(true);cockpit.hold()}
 cockpit.hold();const usual=open(),press=id=>{const s=autoStore.stands.find(s=>s.p.id===id);at(s.board[0]-1,s.board[1]);cam.rotation.set(0,-Math.PI/2,0,'YXZ');operate.update(true);assert(operate.now?.text.startsWith('Port '+id+' '),'board of '+id);operate.press();cockpit.hold()},leave=()=>{at(-60,40);return open()}
 press('P2');assert(open().includes('P2')&&cockpit.staffed===5);assert.equal(leave(),usual,'an opened port stays open');press('P2');press('P2');assert.equal(leave(),usual,'opens after it was closed');press('P3');assert(!open().includes('P3'));assert.equal(leave(),usual)
 cam.position.copy(eye);cam.rotation.copy(look);console.log('Boards of the ports OK: '+usual)
}
// The suction arm of the carton erector pulls every blank out and goes back for the next one without a jump.
{
 const l=putWall.wall.line,{arm}=putWall.belt;let far=0,was=null,way=0,n=l.stats.erected
 for(let k=0;k<20*60||k<20*900&&l.stats.erected-n<4;k++){autoStore.step(.05);putWall.belt.begin();putWall.belt.view(k*.05,.05,1,cam.position);putWall.belt.end();if(was!==null){far=Math.max(far,Math.abs(arm.position.z-was));way+=Math.abs(arm.position.z-was)}was=arm.position.z}
 n=l.stats.erected-n;assert(n>3&&way>2*n,'arm of the erector stands still');assert(far<.1,'arm of the erector jumps by '+far.toFixed(2)+' m');console.log('Arm of the carton erector OK: '+n+' cartons, at most '+(far*20).toFixed(1)+' m/s')
}
// The bridges over the lines can be crossed on foot both ways.
for(const c of crossovers.slice(0,5))for(const s of sides){
 const off=c.half+c.run+.7,from=[c.x-(c.alongX?s*off:0),c.z-(c.alongX?0:s*off)];bridge=null;deck=false;cam.position.set(from[0],1.67,from[1]);assert(free(...from),'Foot of the bridge at '+from)
 yaw=c.alongX?-s*Math.PI/2:s>0?Math.PI:0;keys={KeyW:true};let top=0;for(let k=0;k<60*3.6;k++){move(1/60);top=Math.max(top,cam.position.y)}
 const way=c.alongX?cam.position.x-from[0]:cam.position.z-from[1];assert(top>c.top+1.6&&way*s>2*off-.5&&!bridge&&cam.position.y<1.8,'Bridge '+[c.x,c.z,s]+': '+[top,way,cam.position.y])
}
keys={};console.log('Bridges over the lines OK')
// Relief and shift leader for a good round: past everything that stands, feet on the ground, one pair of hands at every
// station. Closed ports are covered, every cage in the sorter hangs with the slip of its tour.
{
 for(const w of workforce)w.model.asleep=w.model.doze=false // far from the camera they rest, cup included
 const M=relief.rounds,crew=[relief.spring,relief.leader],near=blocks.filter(([x,z,w,d])=>x>-70&&x<40&&z>-14&&z<92&&!(z>20.9&&z<22.8));let t=fleetTime,turns=0,sips=0,taps=0,steps=0
 const ground=(x,z)=>z>21.156&&z<22.6&&stations.some(c=>Math.abs(x-c)<2.33)?.155:0,rig=i=>operators[i].userData.worker.rig,was=new Map()
 const clear=(x,z,who)=>{const b=(z<20.9||z>22.8)&&near.find(([a,b,w,d])=>Math.abs(x-a)<w/2+.2&&Math.abs(z-b)<d/2+.2);assert(!b,who+' walks into '+b+' at '+[x,z])}
 for(let i=0;i<12;i++)for(const way of [M.toBreak(i),...[i-2,i-1,i+1,i+2].filter(j=>j>=0&&j<12).map(j=>M.across(i,j))])for(let s=0;s<way.long;s+=.08)clear(...way.at(s),'way from station '+i)
 for(const m of putWall.wall.putters)for(let s=.4;s<m.way.long;s+=.08)clear(...m.way.at(s),'way from port '+m.port.id)
 for(let k=0;k<20*60*9;k++){
  t+=.05;relief.step(.05,null,t);for(const m of M.people)clear(m.x,m.z,m.id)
  if(k%4)continue;for(const g of operators)g.userData.update(t);relief.view(t,cam.position);const g=M.guest,s=M.spring
  for(let i=0;i<12;i++)assert(rig(i).parent===(g?.at===i?relief.out:operators[i]),'figure of station '+i)
  if(g&&s.work===1&&s.at===g.at){turns++;assert(relief.spring.g.position.equals(operators[g.at].position),'relief beside the station')}
  if(g?.sip===1){sips++;assert(relief.cup.position.y>1.35&&relief.cup.position.distanceTo(relief.out.position)<1.7)}else if(!g?.sip&&!g?.sip0)assert(Math.abs(relief.cup.position.y-1.155)<1e-6)
  if(M.leader.tab===1)taps++;assert(relief.pad.position.length()<1.2&&relief.pad.position.y>.45)
  for(const q of crew){const p=q.g.position,m=q===crew[0]?s:M.leader;if(m.work>0)continue;steps++
   const y=q.arg.legs.map(({foot})=>{const x=p.x+Math.cos(q.g.rotation.y)*foot.x+Math.sin(q.g.rotation.y)*foot.z,z=p.z-Math.sin(q.g.rotation.y)*foot.x+Math.cos(q.g.rotation.y)*foot.z;return p.y+foot.y-.095-ground(x,z)});assert(Math.min(...y)>-.17&&Math.min(...y)<.06&&Math.max(...y)<.42,m.id+' floats or sinks '+y+' at '+[p.x,p.z])
   // The foot that carries stays where it is.
   for(const f of q.feet){const o=was.get(f);if(o&&f.on&&o.on&&f.k===0&&o.k===0)assert(Math.hypot(f.at[0]-o.x,f.at[2]-o.z)<1e-6,m.id+' slides');was.set(f,{on:f.on,k:f.k,x:f.at[0],z:f.at[2]})}}
 }
 assert(turns>100&&sips>5&&taps>100&&M.stats.rounds>0,[turns,sips,taps,M.stats.rounds].join())
 visit(30);for(let k=0;k<2400;k++)autoStore.step(.05);for(let k=0;k<40;k++)autoStore.view(t+=.1,cam.position);const shut=autoStore.stands.filter(s=>!s.p.on&&!s.p.tasks.length&&!s.p.work);assert.equal(autoStore.stands.filter(s=>s.pick&&s.p.open).length,4);assert(shut.length===2&&autoStore.stands.every(s=>s.cover.visible===shut.includes(s)&&(!shut.includes(s)||s.lid===1)),'covers of the ports')
 visit(33);putWall.view(t,cam.position);const {slips,sorter:m}=putWall.sorter,moved=[m.runner.cage,m.loader.cage],hung=m.cages.filter(c=>c.tour!==null&&!moved.includes(c)&&!m.docks.some(d=>d.d!==0&&d.cages.includes(c)));assert(hung.length>12);assert.equal(slips.mesh.geometry.drawRange.count/6,hung.length)
 operators.forEach(g=>g.userData.update(fleetTime));console.log('Relief OK: '+turns+' looks at the station of the break, '+M.stats.rounds+' round, '+steps+' looks at the feet, '+hung.length+' slips')
}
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
{
 // Names in the annex: what a tote, a pallet and a display of the sorter say is what the simulation holds. In front
 // of the case picking the chains lie below the rollers until they carry a pallet across.
 const q=toteLine,m=q.line,v=tourLanes,o=v.tours,u=casePick,p=u.pick,eye={x:-6,y:1.67,z:91};let t=fleetTime,named=0,rose=0
 const cell=(f,k)=>{const b=f.instanceColor.array[k*3+2];return Math.floor((b<=.0031308?b*12.92:1.055*Math.pow(b,1/2.4)-.055)*255+.5)},at=(f,k,i)=>f.instanceMatrix.array[k*16+12+i]
 for(let i=0;i<9000;i++){
  q.step(.05,null);t+=.05;if(i%36)continue;for(const w of [q,v,u])w.view(t,eye);const f=m.real/m.tick
  const seen=[...m.totes].filter(c=>c.x0+(c.x-c.x0)*f>=-26.3);assert.equal(q.labels.count,2*seen.length);seen.forEach((c,k)=>{for(const e of [0,1])assert.equal(cell(q.labels,2*k+e),c.group.job.shop,'wrong name on a tote')})
  m.lanes.forEach((l,k)=>{const g=m.taken[k];assert.equal(q.shown[k],g?g.id+':'+l.length:'','display '+(k+1));for(const c of l){named++;assert.equal(c.group.id,+q.shown[k].split(':')[0],'tote and display '+(k+1)+' disagree')}})
  const film=o.pallets.filter(c=>c.wrapped);assert.equal(v.outer.count,film.length);film.forEach((c,k)=>{assert.equal(cell(v.outer,k),c.tour*5+(c.at<12?4-Math.floor(c.at/4):c.at<15?1:0),'wrong store under the film');for(let e=0;e<4;e++)assert.equal(cell(v.labels,4*k+e),c.tour*18+c.at,'wrong label on a pallet')})
  assert.equal(u.strands.count,12);p.places.forEach((c,k)=>{const y=at(u.strands,3*k,1)+.007,b=p.pallets.find(b=>Math.abs(b.x-c.x)<.02&&Math.abs(b.z-91.85)<.01&&Math.abs(b.x-b.x0)<1e-9);if(c.up===1&&c.up0===1)rose++;assert(c.up||c.up0||y<.395,'chains stand above the rollers');if(b)assert(y<b.y0+(b.y-b.y0)*f+1e-4,'chains in the pallet')})
 }
 assert(named>200&&rose>2,'names '+named+', crossings '+rose);for(const [x,z] of [[-48.1,89.3],[-52,89],[-44,89],[-57.2,88.5]])assert(free(x,z),'way in front of the buffer places blocked at '+[x,z]);for(const x of [-51.52,-50.08,-46.12,-44.68])assert(!free(x,90.95),'buffer place can be walked through')
 console.log('Names and buffer places OK',named+' totes compared, '+rose+' times chains up')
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
  if(q>=o.until&&returnView)onkeydown({code:'KeyB'})
  advanceFleet(0);updateOrders(fleetTime);focusLoad()
  assert.equal(row.o,o)
  assert.equal(row.sku,sku);assert(sku.visible)
  assert.equal(row.bin.visible,q>=o.from&&q<o.until)
  assert(subject.distanceTo((q>=F.releaseTime&&q<o.until?row.bin:sku).position)<1e-5)
  assert.equal(row.cart.visible,o.terminal&&q>=o.cartStart)
  if(q>=o.cartStart){
   assert.equal(owner.o.id,o.id)
   assert(owner.cart.visible)
  }
  if(q>-o.trip.ahead&&q<o.trip.combed-.68)assert(row.bin.position.distanceTo(bots[o.bot].position.clone().setY(bots[o.bot].userData.deck.position.y))<.0001)
  const on=(carrier,h)=>carrier.position.clone().add(new T.Vector3(0,h,0).applyQuaternion(carrier.quaternion))
  if(q>=o.from&&q<F.pickTime){const [a,b]=F.spot(o.picked,o.picked,q);assert(sku.position.distanceTo(row.bin.position.clone().add(new T.Vector3(a,F.stockHeight,b).applyQuaternion(row.bin.quaternion)))<.0001)}
  if(q>=F.releaseTime)assert(sku.position.distanceTo(owner.cart.position.clone().add(new T.Vector3(o.offset,.095,0).applyQuaternion(owner.cart.quaternion)))<.0001)
  if(q>=o.packAt+o.ticket.delay+10.46)assert(owner.lid.position.distanceTo(on(owner.cart,.264))<.0001)
 }
 fleetTime=o.at+o.end+.02;updateOrders(fleetTime)
 assert(!sku.visible&&!row.cart.visible);assert.equal(row.bin.visible,o.end+.02<o.until)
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
const changeAt=prior.at+prior.until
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
{
 // Empties return at WE 20: drawn as calculated, the truck keeps clear of everything that stands in the hall, a visitor at
 // either view never stops it, the lorry leaves as a whole, button and fault stop what they name.
 const u=empties,q=u.station,m=q.truck,l=toteLine.line,parts=rigs.get('S20'),old=[...cam.position.toArray(),yaw,pitch];let t=fleetTime,held=0,looks=0
 const inside=(x,z)=>blocks.some(([a,b,w,d])=>a>-79&&Math.abs(x-a)<w/2-.01&&Math.abs(z-b)<d/2-.01),sum=s=>s.reduce((n,o)=>n+o.totes.length,0)
 const check=()=>{
  const s=Math.sin(m.a),c=Math.cos(m.a);for(const v of [-2.32,-1.85,-1.38,-.92])for(const w of [-.39,0,.39])assert(!inside(m.x+v*s+w*c,m.z+v*c-w*s),'truck drives into something at '+[m.x,m.z,m.a])
  u.view(t,cam.position);looks++;const shut=q.dock.door<.01,seen=q.pallets.filter(p=>!shut||!q.dock.list.includes(p))
  assert.equal(u.shells.count+12*u.loads.count,sum(seen.flatMap(p=>(p.stacks??[]).filter(o=>o.x===undefined)))+sum(q.loose)+(q.unit?q.unit.totes.filter(o=>!o.group).length:0),'totes drawn')
  assert.equal(u.woods[0].count+u.woods[1].count,seen.length+q.piles.filter(p=>!shut||p!==q.dock.swap).reduce((n,p)=>n+p.list.length,0),'pallets drawn')
  for(const f of [u.shells,u.loads,...u.woods]){assert(f.count<f.instanceMatrix.count,'too few instances');for(let k=0;k<f.count;k++){const x=f.instanceMatrix.array[k*16+12],y=f.instanceMatrix.array[k*16+13],z=f.instanceMatrix.array[k*16+14];assert(x>-119.5&&x<12.3&&z>89.5&&z<102&&y>=0&&y<3,'goods outside the station at '+[x,y,z])}}
  if(m.held){held++;const p=m.held,g=u.truck.p,f=l.real/l.tick,a=g.rotation.y;assert(Math.hypot(p.x0+(p.x-p.x0)*f-g.position.x+Math.sin(a)*.21,p.z0+(p.z-p.z0)*f-g.position.z+Math.cos(a)*.21)<.02,'load off the forks')}
 }
 for(let k=0;k<2;k++){
  visit(38);move(0);assert(free(cam.position.x,cam.position.z),'view '+k+' is blocked');if(!k)assert.equal(dummy.textContent,'Leergutrücknahme')
  const {x,z}=cam.position,d=cam.getWorldDirection(new T.Vector3()),eye={x,z,dx:d.x,dz:d.z,away:false},n=q.stats.stacks,j=q.stats.lorries;let i=0
  for(;i<2e5&&(q.stats.stacks<n+1||q.stats.lorries<j+1||q.dock.d);i++){toteLine.step(.05,eye);t+=.05;assert(m.state!=='Person erkannt','a visitor at view '+k+' stops the truck');if(i%10===0)check()}
  assert(i<2e5,'truck '+m.state+', gate '+q.dock.state)
 }
 assert(held>60,'nothing carried');for(const [x,z] of [[-61.5,89.4],[-60.4,93.5],[-66.5,93.8],[-71,90],[-57.4,98.8],[-60.4,100.6],[-68,100.4],[-75.5,97.5],[2.6,88.9],[3.7,91.9],[5,93.4],[0,90.3]])assert(free(x,z),'way at the empties blocked at '+[x,z]);for(const [x,z] of [[-68,97.9],[-72.8,97.9],[-64.8,97.4],[-61.6,96.9],[-60.4,98.3],[6.55,92],[6.55,96.9],[6.55,100.2],[8,93.65]])assert(!free(x,z),'through the empties at '+[x,z])
 {// Every part of the lorry drives off with it, behind a closed door, and comes back to the same place.
  const at=()=>parts.map(g=>g.position.x),until=f=>{let n=0;while(!f()&&n++<2e5){toteLine.step(.05,null);t+=.05}assert(f(),'lorry: '+q.dock.state);u.view(t,cam.position);return at()},still=()=>q.dock.d===0&&q.dock.d0===0,home=until(still),gone=until(()=>q.dock.d===1&&q.dock.d0===1)
  assert(q.dock.door<.01&&q.dock.bridge<.01,'door open without a lorry');gone.forEach((x,k)=>assert(Math.abs(home[k]-x-(home[0]-gone[0]))<.01&&home[k]-x>25,'a part of the lorry stays behind'));
  // Nor does anything hang in the air where it stood: its open doors have gone with it.
  const at0=new T.Vector3(),hangs=(x,y,z)=>{assert(!(x<-79.99&&x>-82.5&&y>.5&&y<3.4&&Math.abs(z-95)<1.6),'left behind at the empty gate: '+[x,y,z])},moving=new Set(dynamic.map(o=>o.mesh))
  scene.traverse(o=>{if(o.isInstancedMesh&&!moving.has(o)){const e=o.instanceMatrix.array;for(let k=0;k<o.count;k++)hangs(e[k*16+12],e[k*16+13],e[k*16+14])}})
  for(const {runs:{slot,size,first,local}} of dynamic)slot.forEach((n,i)=>{const p=loose.list[n];for(let g=p;g;g=g.parent)if(!g.visible)return;p.updateWorldMatrix(true,false);for(let k=first[i];k<first[i]+size[i];k++){at0.set(local[k*16+12],local[k*16+13],local[k*16+14]).applyMatrix4(p.matrixWorld);hangs(at0.x,at0.y,at0.z)}})
  until(still).forEach((x,k)=>assert(Math.abs(x-home[k])<.01))}
 {// Stop button: the whole line, released when the visitor leaves. Fault: the destacker alone, repaired at the same place.
  const [x,z]=u.panel,here=()=>{cam.position.set(x,1.67,z-1);cam.rotation.set(0,Math.PI,0,'YXZ');operate.update(true)},all=()=>JSON.stringify([q.pallets.map(p=>[p.x,p.y,p.z]),q.loose.map(s=>[s.x,s.z]),m.x,m.z,m.a,m.lift,q.grip.y,q.plate.z,q.dock.d])
  assert(free(x,z-1));here();assert.equal(operate.now?.text,'Leergutrücknahme anhalten');operate.press();for(let k=0;k<60;k++)toteLine.step(.05,null);const w=all();for(let k=0;k<20;k++)toteLine.step(.05,null);assert.equal(all(),w,'something moves on');operate.update(true);assert.equal(operate.now?.text,'Leergutrücknahme starten')
  cam.position.set(-60,1.67,40);for(let k=0;k<5;k++){move(.1);operate.update(true)}assert(!l.halt,'stays halted')
  cockpit.break_('empty',cockpit.clocks.grid);const n=q.stats.totes;for(let k=0;k<400;k++)toteLine.step(.05,null);assert(q.stats.totes<=n+1&&q.grip.state==='Störung');const tag=insight.tags.map(g=>insight.read(g)).filter(g=>g.state.startsWith('Störung'));assert.equal(tag.length,1);assert(tag[0].name.startsWith('Leergutrücknahme'));blink(1);assert(lamps.find(o=>o.f.key==='empty').g.visible)
  here();assert.equal(operate.now?.text,'Störung beheben: Entstapler klemmt');operate.press();assert(!cockpit.active.length&&!q.grip.fault);blink(1);for(let k=0;k<1200;k++)toteLine.step(.05,null);assert(q.stats.totes>n+3,'does not go on')}
 cam.position.set(old[0],old[1],old[2]);yaw=old[3];pitch=old[4];console.log('Empties return OK',looks+' looks, '+held+' with a load, '+q.stats.lorries+' lorries')
}
// A pedestrian crosses a loaded trip at floor level, using the real WASD mover.
fleetTime=8;advanceFleet(0);updateOrders(fleetTime)
onkeydown({code:'KeyR'})
assert(follow&&tracked&&fleetTime-tracked.at+tracked.trip.lead<5.05)
stopWatch()
// A bot with a tote on a straight piece of its lane, and nobody else near the place where the visitor steps in its way.
const meeting=(()=>{
 for(let i=0;i<F.lanes;i++)for(let n=6;n<14;n++){
  const o=F.order(i,n),r=o.trip,begin=o.at-r.ahead
  for(let s=r.wait+2;s<r.there-5;s+=.25){
   const a=r.at(s),b=r.at(s+2.6),c=r.at(s+3.4);if(Math.abs(a[1]-c[1])>1e-6||Math.abs(b[0]-c[0])<1.5)continue
   const [x,z]=b;if([1.9,1.2,.6,0,-.6,-1.2,-2.2].some(d=>!free(x,z+d)))continue
   if(F.net.bots.every(q=>q.id===o.bot||Array.from({length:18},(_,k)=>F.net.pose(q,begin+s+k*.5)).every(p=>Math.abs(p[0]-x)>2.4||Math.abs(p[1]-z)>4.4)))return {o,x,z,time:begin+s}}
 }})()
assert(meeting,'nowhere to step into the way of a bot')
fleetTime=meeting.time;advanceFleet(0);updateOrders(fleetTime)
cam.position.set(meeting.x,1.67,meeting.z+1.9);deck=false;yaw=0;pitch=0
const carrier=bots[meeting.o.bot],driver=transit.vehicles[meeting.o.bot],load=orders[meeting.o.i*F.poolSize+F.mod(meeting.o.n,F.poolSize)]
assert(load.o.n===meeting.o.n&&load.o.bot===meeting.o.bot)
function pedestrianStep(){
 advanceFleet(1/50,cam.position);updateOrders(fleetTime)
 move(1/50)
 assert(Math.hypot(cam.position.x-carrier.position.x,cam.position.z-carrier.position.z)>.758)
 if(load.age>=-load.o.trip.ahead&&load.age<=load.o.trip.combed-.68){
   const expected=carrier.position.clone().setY(carrier.userData.deck.position.y)
   assert(load.bin.position.distanceTo(expected)<1e-6)
   const [a,b]=F.spot(load.o.picked,load.o.picked,load.age)
   assert(load.sku.position.distanceTo(expected.add(new T.Vector3(a,F.stockHeight,b).applyQuaternion(load.bin.quaternion)))<1e-6)
 }
}
onkeydown({code:'KeyW'})
for(let j=0;j<200&&cam.position.z>meeting.z+.5;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<110;j++)pedestrianStep()
assert(driver.blocked&&driver.rate===0&&carrier.userData.stop.visible)
const held=carrier.position.clone(),heldBin=load.bin.position.clone()
const farBot=transit.vehicles.reduce((a,b)=>Math.hypot(b.x-meeting.x,b.z-meeting.z)>Math.hypot(a.x-meeting.x,a.z-meeting.z)?b:a),other=farBot.clock
for(let j=0;j<80;j++)pedestrianStep()
assert(held.equals(carrier.position)&&load.bin.position.equals(heldBin))
assert(farBot.clock>other+1.5)
onkeydown({code:'KeyW'})
for(let j=0;j<200&&cam.position.z>meeting.z-1.9;j++)pedestrianStep()
onkeyup({code:'KeyW'})
for(let j=0;j<83;j++)pedestrianStep()
assert(!driver.blocked&&held.distanceTo(carrier.position)>.9)
for(let j=0;j<2400&&load.age<load.o.trip.combed;j++)pedestrianStep()
for(let j=0;j<100;j++)pedestrianStep()
assert(load.age>load.o.trip.combed&&load.bin.position.z>11.42)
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
// From the start of a delivery: between two lorries the view would wait for the next one.
{const {yard}=inventory,past=yard.load;for(let k=0;k<20000&&(!yard.load||yard.load===past);k++){yard.call(inventory.time);inventory.advance(.25)}wing.update()}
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
// The route train in the finished hall: its key leads to the stop it stands at or drives to, all four places are free,
// and nothing else that moves in the hall gets close to it on a whole round.
{
 const A=annex.flow,t=A.train,seen=new Set(),others=[...extras.people,extras.clean,...amadeus.trucks,reachTruck.m];let least=9
 visit(1);for(const [x,z] of Object.values(routeTrain.spots))assert(free(x,z),'viewpoint of the route train blocked '+x+' '+z)
 for(let k=0;k<40000&&seen.size<3;k++){
  for(const part of [extras,amadeus,reachTruck])part.step(.05,null);annex.step(.05,fleetTime,null)
  if(!t.goal&&!seen.has(t.stop)){seen.add(t.stop);visit(19);const [x,z]=routeTrain.spots[t.stop];assert(cam.position.x===x&&cam.position.z===z,'key leads elsewhere');visit(1)}
  if(k%4===0&&t.v)for(const [x,z,r] of t.circles())for(const m of others)least=Math.min(least,Math.hypot(m.x-x,m.z-z)-r)
 }
 // Somebody at the viewpoints of the small parts, the lanes and the chutes holds nobody up either.
 for(const [x,z] of [14,15,17].map(i=>spots[i])){const B=new A.constructor();for(let k=0;k<12000;k++){B.step(.1,5000+k*.1,{x,z});const m=B.movers.find(m=>m.yielding);assert(!m,'viewpoint '+x+' '+z+' in the way of '+m?.name)}}
 assert(seen.size>2,'the route train only gets to '+[...seen]);assert(least>.5,'something else drives into the route train: '+least.toFixed(2));console.log('Route train in the hall OK',least.toFixed(2))
}
// The flight camera beside the route train swings round gently in every bend: it never jumps, stops or turns back.
{
 const t=annex.flow.train,keep=[t.way,t.s,trainRide];trainRide=undefined
 for(const w of ['WK','KT','KD','DK']){
  let past=null,way=null;t.way=trainLeg(w[0],w[1])
  for(t.s=8;t.s<t.way.len;t.s+=.15){const p=[5.6,3.2,2.6];besideTrain(p);const d=past&&[p[0]-past[0],p[2]-past[2]];if(way)assert(Math.hypot(...d)<.25&&way[0]*d[0]+way[1]*d[1]>0,'the camera beside the route train jerks on '+w+' at '+t.s.toFixed(1));way=d;past=p}
 }
 [t.way,t.s,trainRide]=keep
}
// Twenty-five minutes of the supporting areas inside the finished building: every
// way is free of fixtures and every load finds a model.
assert(workforce.length>=31)
{
 const A=annex.flow,hits=new Set(),slack={fork:.10,cage:.10,cart:.16,bot:.28,walk:.12,train:.12}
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




