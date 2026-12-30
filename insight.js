// Figures above the stations: name, state and two live values each. Everything shown
// is read from the running simulation, nothing is made up for the display.
export function buildInsight({document,T,cam,anchors,visit}){
 const host=document.querySelector('#insight'),v=new T.Vector3(),tags=anchors.map((a,i)=>{
  const e=document.createElement('button');e.type='button';e.className='tag';e.hidden=true;e.tabIndex=-1
  e.onclick=()=>{visit(a.to);e.blur?.()};host?.append?.(e);return {a,e,i,html:'',w:0,h:0}
 })
 let clock=0
 const me={on:false,count:0,tags,toggle(on=!me.on){me.on=on;clock=0;if(host)host.hidden=!on;if(!on)for(const t of tags)t.e.hidden=true;return on},
  read(t){const {name,state,values}=t.a,s=state();return {name,tone:s[0],state:s[1],values:values()}},
  // Nearest first; a tag that would cover a nearer one stays hidden.
  update(dt,w,h,touch,wide){
   if(!me.on)return
   clock-=dt;const fresh=clock<=0;if(fresh)clock=.5
   const list=[]
   for(const t of tags){v.set(...t.a.at);t.d=v.distanceTo(cam.position);v.project(cam);t.x=(v.x+1)/2*w;t.y=(1-v.y)/2*h;t.in=v.z<1&&t.x>90&&t.x<w-90&&t.y>60&&t.y<h-60&&t.d<(t.a.far||95)&&(Math.abs(cam.position.x)>80||t.a.at[2]>fireWall.z===cam.position.z>fireWall.z);if(t.in)list.push(t);else t.shown=false}
   list.sort((a,b)=>a.d-(a.shown?3:0)-b.d+(b.shown?3:0));const used=[],most=touch?4:9
   for(const t of list){
    const k=Math.max(.72,Math.min(1,1.12-t.d/150)),W=(touch?172:204)*k,H=(touch?74:84)*k,r=[t.x-W/2,t.y-H,t.x+W/2,t.y];t.shown=used.length<most&&!used.some(q=>r[0]<q[2]+6&&r[2]>q[0]-6&&r[1]<q[3]+6&&r[3]>q[1]-6)
    // Leave the buttons on the right free.
    if(!touch&&!wide&&r[2]>w-236||r[3]>h-(touch?70:140))t.shown=false
    if(!t.shown)continue
    used.push(r)
    if(fresh||!t.html){const q=me.read(t),html='<i class="'+q.tone+'"></i><b>'+q.name+'</b><small>'+q.state+'</small>'+q.values.map(([l,n])=>'<span>'+l+'<em>'+n+'</em></span>').join('');if(html!==t.html)t.e.innerHTML=t.html=html}
    t.e.style.transform='translate('+t.x.toFixed(1)+'px,'+t.y.toFixed(1)+'px) translate(-50%,-100%) scale('+k.toFixed(3)+')'
   }
   me.count=used.length;for(const t of tags)if(t.e.hidden===!!t.shown)t.e.hidden=!t.shown
  }}
 return me
}

import {fireWall} from './plan.js'
import {southX} from './flow.js'
import {places} from './spur.js'
import {most} from './combine.js'
import {deckX} from './packline.js'
const num=n=>Math.round(n).toLocaleString('de-CH').replace(/[’']/g,"'")
const ok='ok',warn='warn',idle='idle'
// One entry per station. 'to' is the number of the viewpoint it leads to.
export function stationFigures(s){
 const {pick,pickAt,channels,channelsAt,tours,toursAt,empties,emptiesAt,totes,totesAt,sort,sortAt,pack,packAt,put,putAt,grid,gridAt,F,inventory:I,transit,annex,amadeus,racks,cell,cellAt,racksAt,washer,washerAt,baler,balerAt,goods,goodsAt,freezer,freezerAt,lift,liftAt,practice,practiceAt,reachTruck,routeTrain,service,north,time,boxed}=s,A=annex.flow
 // The tote plant has one clock: when it waits, all of its stations wait. Rates are those of the last minute.
 const perHour=()=>3600/12*transit.share,hall=state=>()=>transit.backpressure?[warn,'Angehalten']:state()
 const rack=(from,to)=>{const q=I.lanes.slice(from,to).flatMap(l=>l.slots).filter(q=>!q.blocked);return [q.filter(q=>q.u).length,q.length]}
 const cranes=(from,to)=>I.lanes.slice(from,to).filter(l=>l.crane&&I.time<l.crane.end).length
 const store=(name,from,to,at,go,what)=>({name,at,to:go,state:()=>{const n=cranes(from,to);return n?[ok,n+' von '+(to-from)+' Gassen in Bewegung']:[idle,'Bereit']},values:()=>{const [a,b]=rack(from,to);return [['Umschlagplätze belegt',Math.round(100*a/b)+' %'],[what,a+' / '+b]]}})
 const dock=(d,name,at,go)=>({name,at,to:go,state:()=>d.state==='open'?[ok,'Verladung läuft']:[idle,'Fahrzeugwechsel'],values:()=>[['Auf der Ladefläche',d.slots.filter(q=>q.load).length+' / '+d.slots.length],['Fahrzeuge seit Start',num(d.visits)]]})
 // The gates of hall A follow the timetable, which also knows when the vehicle there changes. They wait with the totes.
 const gate=(name,z,what,all,loaded,state)=>({name,at:[78.6,4.6,z],to:4,state:hall(()=>state(time()).state==='open'?[ok,'Verladung läuft']:[idle,'Fahrzeugwechsel']),
  values:()=>{const t=time(),open=state(t).state==='open';let s=0;while(s<6000&&(state(t+s).state==='open')===open)s+=5;return [[what,num(loaded(t))+' / '+num(all(t))],[open?'Abfahrt in':'Bereit in',s<60?s+' s':Math.round(s/60)+' min']]}})
 // How many cartons a lorry gets depends on what the annex has turned away.
 const loose=(name,z)=>{const at=(t,f)=>{const b=F.boxDoor(z,t);return f(b,b.rel(t))};return gate(name,z,'Kartons im Auflieger',t=>at(t,b=>b.count),t=>at(t,(b,q)=>b.inTrailer(q)),t=>at(t,(b,q)=>b.gate(q)))},rolled=F.palletDoor()
 const robots=F.cells.map((_,k)=>3+4*k),perBeat=robots.reduce((n,i)=>n+[0,1,2,3,4,5,6,7].filter(j=>F.lineItem(i,j).terminal).length,0)/8
 return [
  {name:'SSI Flexi',at:[-22,8.4,-6.5],to:0,far:130,state:hall(()=>[ok,F.lanes+' Gassen in Betrieb']),values:()=>[['Auslagerung',num(F.lanes*perHour())+' /h'],['Behälter im Umlauf',num(F.toteCount)]]},
  {name:'FastBots',at:[-18,2.6,5],to:1,state:()=>transit.backpressure?[warn,'Rückstau']:transit.vehicles.some(v=>v.blocked)?[warn,'Person im Fahrweg']:[ok,'Freie Fahrt'],values:()=>[['Behälterfahrten',num(F.lanes*perHour()*(1+F.rounds.filter(r=>r.storing).length/F.rounds.length))+' /h'],['Fahrten beladen',Math.round(50*(1+F.rounds.filter(r=>r.storing).length/F.rounds.length))+' %']]},
  {name:'Pick Stations',at:[2.8,4.1,20.3],to:2,state:hall(()=>[ok,F.lanes+' Arbeitsplätze besetzt']),values:()=>[['Griffe je Platz',num(perHour())+' /h'],['Griffe gesamt',num(F.lanes*perHour())+' /h']]},
  {name:'Verpackung',at:[-9,4.2,36],to:9,state:hall(()=>Math.min(...A.magazine)<12?[warn,'Deckel nachfüllen']:[ok,F.lines+' Linien laufen']),values:()=>[['Deckel im Magazin',A.magazine.map(n=>num(n)).join(' · ')],['Kleinster Vorrat',num(Math.min(...A.magazine))]]},
  {name:'Packmittellager',at:[-43,3.2,44.3],to:16,state:()=>A.docks.lids.state==='open'?[ok,'Tor WE 15 offen']:[idle,'Fahrzeugwechsel'],values:()=>{const q=A.store.flat();return [['Deckelpaletten',q.filter(q=>q.load).length+' / '+q.length],['Fahrzeuge seit Start',num(A.docks.lids.visits)]]}},
  {name:'Kleinteile · Liftregale',at:[26,5.2,-45],to:14,state:()=>[ok,A.pickers.length+' Personen kommissionieren'],values:()=>[['Behälter gefüllt',num(A.picked)],['Tablarwechsel',num(A.lift.reduce((n,l)=>n+l.calls,0))]]},
  {name:'Versandpuffer',at:[64,3.2,-33],to:15,far:80,state:()=>{const n=A.lanes.filter(l=>l.ready).length;return n?[ok,n+' Touren bereit']:[idle,'Touren im Aufbau']},values:()=>[['Ladungsträger',num(A.lanes.reduce((n,l)=>n+l.slots.filter(q=>q.load).length,0))+' / '+A.lanes.reduce((n,l)=>n+l.slots.length,0)],['Verladen',num(A.shipped)]]},
  {name:'Routenzug',get at(){return [A.train.x,3.3,A.train.z]},to:19,state:()=>[A.train.yielding?warn:ok,A.train.yielding?'Person im Fahrweg':A.train.state],values:()=>[['Rollbehälter',A.train.slots.filter(s=>s.load).length+' / '+A.train.slots.length],['Gefahren',num(A.train.distance)+' m']]},
  {name:'Konfektionierung',at:[40.4,3.6,-10.9],to:19,state:()=>[A.builder.idle?idle:ok,A.builder.state],values:()=>[['Displays gebaut',num(A.kitting.made)],['Behälter mit Ware',num(A.kits.reduce((n,s)=>n+(s.load?.full||0),0))]]},
  {name:'Tourenrutschen',at:[66,4.4,20.8],to:17,state:()=>{const n=A.waiting();return A.parcel.ready?[ok,'Tour '+A.parcel.tour+' vollständig']:[ok,'Tour '+A.parcel.tour+' im Aufbau']},values:()=>[['Kartons der Tour',num(A.waiting())],['Kartons gesamt',num(A.parcels)]]},
  dock(A.docks.pallets,'Tor WA 07',[78.6,4.6,5],4),dock(A.docks.cages,'Tor WA 08',[78.6,4.6,15],4),
  loose('Tor WA 09',25),gate('Tor WA 10',35,'Paletten im Auflieger',()=>rolled.rows.length,t=>rolled.state(t).count,t=>rolled.state(t)),loose('Tor WA 11',45),
  {name:'Palettierung',at:[39,4.6,38.4],to:5,state:hall(()=>{const n=robots.filter(i=>F.cellTask(i,time()+F.phase(i)-F.gripTime(i)).age<6).length;return n?[ok,n+' von '+robots.length+' Robotern greifen']:[ok,'Wartet auf Kartons']}),values:()=>[['Kartons auf den Paletten',num(boxed())],['Leistung',num(perBeat*perHour())+' /h']]},
  store('SSI Exyz',0,3,[13,9.5,73+north],10,'Paletten'),store('Schmalganglager',3,6,[22,8.6,118+north],11,'Paletten'),
  ...I.docks.map(d=>({name:'Versand · '+d.name,at:[76.5,4.8,d.z+north],to:12,state:()=>{const f=d.active;return d.halt?[warn,'Tor gesperrt']:I.time<f.ready?[idle,'Fahrzeug fährt vor']:I.time>f.close?[idle,'Abfahrt']:[ok,'Verladung läuft']},values:()=>[['Abfahrten',num(d.departures)],['Wartezeit im Mittel',num(d.wait)+' s']]})),
  {name:'Westhof · RMA',at:[-99,4.5,64+north],to:13,far:120,state:()=>{const m=I.yard.mode;return m==='clear'?[idle,'Nächster Lastwagen in '+Math.max(1,Math.ceil((I.yard.next-I.time)/60))+' min']:m==='unloading'?[ok,'Entladung läuft']:[ok,'Lastwagen auf dem Hof']},values:()=>[['Retouren',num(I.stats.returns)],['Abgefertigt',num(I.yard.completed)]]},
  {name:'Qualitätsprüfung',at:[25,5.6,-59.5],to:21,state:()=>[ok,amadeus.trucks.filter(m=>!['Lädt'].includes(m.state)).length+' von '+amadeus.trucks.length+' FTF unterwegs'],values:()=>[['Geprüft',num(amadeus.flow.checked)],['Gesperrt',num(amadeus.flow.pallets.filter(p=>p.state==='gesperrt').length)]]},
  {name:'Piece Picking',at:[cellAt[0],3.5,cellAt[1]],to:22,state:()=>cell.halt?[warn,'Not-Halt']:[ok,cell.phase==='wechsel'?'Behälterwechsel':'Roboter greift'],values:()=>{const h=Math.max(cell.clock,1)/3600;return [['Griffe',num(cell.picks||0)],['Leistung',cell.clock>60?num((cell.picks||0)/h)+' /h':'wird gemessen']]}},
  {name:'Verschieberegal',at:[racksAt[0],3.9,racksAt[1]],to:23,state:()=>racks.fault?[warn,'Schutzhalt']:racks.moving?[ok,'Gasse '+(racks.goal+1)+' wird geöffnet']:[ok,'Gasse '+(racks.open+1)+' offen'],values:()=>[['Belegte Plätze',racks.boxes.length+' / '+racks.places],['Umlagerungen',num(racks.moves)]]},
  {name:'Staplerschulung',at:[practiceAt[0],3.6,practiceAt[1]],to:29,state:()=>practice.halt?[warn,'Person im Weg']:[ok,practice.state],values:()=>[['Übungsrunden',num(practice.rounds)],['Gefahren',num(Math.round(Math.abs(practice.truck.distance)))+' m']]},
  {name:'Packlinie 5',at:[packAt[0],2.9,packAt[1]],to:32,far:60,state:()=>pack.halt?[warn,'Angehalten']:pack.magazine<6?[warn,'Magazin fast leer']:[ok,'Läuft'],values:()=>[['Pakete zum Sorter',num(pack.stats.parcels)],['Kartons auf dem Band',num(pack.parcels.length)]]},
  {name:'Behältertechnik',at:[totesAt[0],4.4,totesAt[1]],to:34,far:60,state:()=>totes.halt?[warn,'Angehalten']:totes.blocked?[warn,'Palettenabgang voll']:[ok,'Läuft'],values:()=>[['Im Sequenzpuffer',totes.stored+' / 20'],['Paletten fertig',num(totes.stats.pallets)]]},
  {name:'Paletten-Kanallager',at:[channelsAt[0],9.6,channelsAt[1]],to:36,far:70,state:()=>totes.halt?[warn,'Angehalten']:[ok,channels.car.state],values:()=>[['Paletten',num(channels.stock)+" / 1'024"],['Ausgelagert',num(channels.stats.retrieved)]]},
  {name:'Case Picking',at:[pickAt[0],4.6,pickAt[1]],to:37,far:60,state:()=>totes.halt?[warn,'Angehalten']:pick.waits>1?[warn,'Wartet auf Paletten']:pick.late>9?[warn,'Rückstand '+num(pick.late)+' Behälter']:[ok,'Zwei Roboter greifen'],values:()=>[['Kartons gegriffen',num(pick.stats.cartons)],['Paletten im Puffer',pick.ready+' / 4']]},
  {name:'Tourenpuffer · WA 16',at:[toursAt[0]+8,4.9,toursAt[1]],to:35,far:60,state:()=>{const q=tours.dock,n=tours.lanes.filter(l=>l.state==='voll').length;return tours.cars.some(m=>m.state==='Person erkannt')?[warn,'Person im Fahrweg']:q.lane?[ok,q.state]:n?[ok,n+(n>1?' Touren bereit':' Tour bereit')]:[idle,q.state]},values:()=>[['Paletten im Puffer',tours.waiting+' / 108'],['Im Lastwagen',tours.dock.loaded.length+' / 18']]},
  {name:'Leergutrücknahme · WE 20',at:[emptiesAt[0],4.6,emptiesAt[1]],to:38,far:60,state:()=>totes.halt?[warn,'Angehalten']:empties.truck.state==='Person erkannt'?[warn,'Person im Fahrweg']:empties.feed.length?[ok,empties.dock.state]:[warn,'Wartet auf Leergut'],values:()=>[['Behälter vereinzelt',num(empties.stats.totes)],['Paletten in Reserve',empties.feed.length+' / 8']]},
  {name:'Verladung · WA 14 / 15',at:[78.2,4.9,80],to:33,far:60,state:()=>{const n=sort.docks.filter(q=>q.state==='Verladung').length;return n?[ok,sort.loader.state==='Bereit'?'Wartet auf Rollbehälter':sort.loader.state]:[idle,'Fahrzeugwechsel']},values:()=>[['Rollbehälter verladen',num(sort.stats.shipped+sort.docks.reduce((n,q)=>n+q.cages.filter(c=>c.n).length,0))],['Lastwagen seit Start',num(sort.stats.lorries)]]},
  {name:'Stich zum Quergurtsorter',at:[southX,5.3,52],to:9,far:60,state:()=>{const n=put.spur.cartons.length;return n>=places.length?[warn,'Voll, Kartons bleiben in Halle A']:n>3?[warn,'Rückstau, '+n+' Kartons warten']:[ok,'Läuft']},values:()=>[['Kartons nach Süden',num(put.spur.stats.come)],['Auf dem Stich',put.spur.cartons.length+' / '+places.length]]},
  {name:'Quergurtsorter',at:[sortAt[0],5.4,sortAt[1]],to:33,far:60,state:()=>sort.halt?[warn,'Angehalten']:sort.full?[warn,sort.full+(sort.full>1?' Rutschen voll':' Rutsche voll')]:[ok,'Läuft'],values:()=>[['Pakete sortiert',num(sort.stats.sorted)],['Nächster Abzug',sort.next]]},
  {name:'Put-to-Light-Wand',at:[putAt[0]-.6,3.1,putAt[1]],to:31,far:60,state:()=>{const n=grid.ready.length;return put.packers.some(m=>m.state==='Wartet auf leeren Karton')?[warn,'Keine Leerkartons']:[ok,n?n+(n>1?' Fächer':' Fach')+' bereit zum Leeren':'Alle fertigen Fächer geleert']},values:()=>[['Belegte Fächer',num(grid.orders.filter(o=>o.items.length).length)+' / 168'],['Kartons gepackt',num(put.stats.cartons)]]},
  {name:'Pakete aus zwei Lagern',at:[deckX,2.5,87.8],to:31,far:45,state:()=>{const n=put.combine.cartons.length;return n>=most?[warn,'Voll, Rest geht als Teillieferung']:put.combine.job()?[ok,'Bereit zum Vervollständigen']:n?[ok,n+(n>1?' Kartons':' Karton')+' aus Halle A']:[idle,'Wartet auf Karton']},values:()=>[['Vervollständigt',num(put.combine.stats.joined)],['Teillieferungen',num(put.combine.stats.split)]]},
  {name:'AutoStore',at:[gridAt[0]-14,8.3,gridAt[1]],to:30,far:80,state:()=>{const n=grid.ports.filter(p=>p.kind==='pick'&&p.on).length;return grid.halt?[warn,'Raster angehalten']:!n?[warn,'Kein Port besetzt']:grid.late>9?[warn,'Rückstand '+num(grid.late)+' Aufträge']:[ok,grid.robots.filter(r=>r.phase!=='Lädt'&&r.phase!=='Bereit').length+' von '+grid.robots.length+' Robotern unterwegs']},values:()=>[['Besetzte Ports',grid.ports.filter(p=>p.kind==='pick'&&p.on).length+' / 6'],['Aufträge fertig',num(grid.stats.orders)]]},
  {name:'Schwerteile',at:[liftAt[0],5.3,liftAt[1]],to:28,state:()=>lift.halt?[warn,'Person im Kranbereich']:[ok,lift.state],values:()=>[['Gewogen',num(lift.weighings)],['Nutzlast',lift.load?num(lift.load.kg)+' kg':'frei']]},
  {name:'Tiefkühllager',at:[freezerAt[0]-3,4.3,freezerAt[1]-3],to:27,state:()=>freezer.temp>-20.5?[warn,'Zu warm']:[ok,freezer.state],values:()=>[['Temperatur',freezer.temp.toFixed(1).replace('-','−').replace('.',',')+' °C'],['Kartons im Regal',num(freezer.cartons.filter(q=>q.slot!==null).length)]]},
  {name:'Langgutlager',at:[goodsAt[0],4.6,goodsAt[1]],to:26,state:()=>goods.halt?[warn,'Angehalten']:goods.saw.phase==='idle'?[ok,'Säge wartet auf Material']:[ok,'Säge läuft'],values:()=>[['Stangen im Regal',num(goods.stock.reduce((n,s)=>n+s.n*4,0))],['Zuschnitte',num(goods.cuts)]]},
  {name:'Ballenpresse',at:[balerAt[0]+.6,3.9,balerAt[1]],to:25,state:()=>baler.halt?[warn,'Angehalten']:['binden','frei'].includes(baler.phase)?[ok,'Ballen wird abgebunden']:baler.phase==='offen'?[ok,'Bereit zum Befüllen']:[ok,'Presst'],values:()=>[['Ballengewicht',num(Math.min(120,baler.mass+baler.loose)*2)+' kg'],['Ballen im Lager',baler.bales.length+' / 5']]},
  {name:'Behälterwaschanlage',at:[washerAt[0],3.6,washerAt[1]],to:24,state:()=>washer.halt?[warn,'Angehalten']:washer.running?[ok,washer.belt.length+' Behälter in der Anlage']:[warn,'Stau am Auslauf'],values:()=>[['Gewaschen',num(washer.washed)],['Fahrten TR 04',num(washer.robot.trips)]]}
 ]
}
