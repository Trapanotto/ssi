// Following goods through the south annex, on two ways: an article from the channel store to its lorry, and an order
// from the AutoStore to the parcel service (Parcel, further down). A carton of the main hall that leaves over the spur joins the
// second way at the belt (Carton). The article: a pallet leaves the channel store, a robot puts two cartons of it
// into a tote, the tote becomes part of a stack, the stack part of a pallet and the pallet part of a tour.
// The class only watches: it finds out in every step where the goods are, nothing is moved or invented for
// it. While they stand still the plant runs faster, never slower or backwards.
import {goals,names as shops} from './totes.js'
import {articles,names} from './channel.js'
import {regions,full} from './tours.js'
import {CLOCK,fireWall} from './plan.js'
import {carry,centre,deskH,TICK} from './autostore.js'
import {spotOf,face,back} from './putwall.js'
import {full as belt,heightAt,riseS} from './packline.js'
import {across,cageAt,aisle,berth as inLorry,reach as drive,perCage} from './sorter.js'
import {fromZ,heightAt as spurAt} from './spur.js'
import {southX} from './flow.js'
import {place as toWall,down as liftS} from './combine.js'
export const stages=[
 ['Kanallager','Das Lagergerät fährt vor den Kanal. Ein flaches Shuttle holt die vorderste Palette heraus.'],
 ['Zum Depalettierer','Die Palette wartet auf dem Pufferplatz ihrer Klasse, bis der Roboter die nächste braucht.'],
 ['Depalettierer','Der Roboter greift zwei Kartons auf einmal und legt sie in einen leeren Behälter.'],
 ['Zur Behältertechnik','Der Behälter fährt die Steigung hinauf, über den Gang und im Lift wieder hinunter.'],
 ['Sequenzpuffer','Riemen schieben ihn zur Seite, bis die schwereren Behälter seines Stapels vor ihm liegen.'],
 ['Behältersorter','Die Anzeige nennt seinen Stapelplatz. Dort biegt er ab und wartet auf den Rest des Stapels.'],
 ['Stapelmaschine','Vier Behälter derselben Filiale werden aufeinandergestellt, der schwerste zuunterst.'],
 ['Palettierroboter','Vier Stapel kommen auf eine Palette, alle für dieselbe Filiale.'],
 ['Folienwickler','Der Ring wickelt Folie um die Palette, danach folgt das Etikett.'],
 ['Tourenpuffer','Ein fahrerloses Fahrzeug bringt die Palette in die Bahn ihrer Tour.'],
 ['Verladung','Alle 18 Paletten der Tour sind da. An WA 16 kommt die letzte Filiale zuerst in den Lastwagen.'],
 ['Abfahrt','Die Tour ist vollständig. Der Lastwagen fährt vom Hof.']]
export const calm=2.5,quick=60

// What both ways have in common: the watched goods stand still for a while, then the plant runs faster.
class Track{
 begin(){this.stage=0;this.still=0;this.from=this.time;this.done=false;this.at=[...this.where()]}
 get minutes(){return Math.round((this.time-this.from)/60)}
 // After every step of the plant.
 watch(dt){
  if(this.done)return
  const s=this.look();if(s>=this.stages.length){this.done=true;return}this.stage=Math.max(this.stage,s)
  const p=this.where(),d=Math.hypot(...p.map((v,i)=>v-this.at[i]));this.at=p;this.still=d>.05*dt?0:this.still+dt
 }
 get waits(){return this.still>calm&&!this.done}
 get said(){return 'Die Ware war '+this.minutes+' Minuten in der Anlage unterwegs.'}
}
export class Journey extends Track{
 constructor(line,pick,tours){super();Object.assign(this,{line,pick,tours,stages,title:'Vom Kanallager auf die Strasse',tick:line.tick,lift:[1.3,1.25,.45,.42,.42,.42,.6,.7,1.15,1.15,1.15,2.4]});this.reset()}
 run(){this.line.step()}
 get time(){return this.line.time}
 get part(){return Math.max(0,Math.min(1,this.line.real/this.line.tick))}
 view(p){return view(this.stage,p,this)}
 reset(){this.source=this.tote=this.item=this.pallet=null;this.refused=new Set();this.begin()}
 // Lets the plant run until the machine sets off to fetch a pallet.
 prepare(){const m=this.pick.store.car;this.line.halt=false;for(let i=0;i<9000&&!m.state.startsWith('Lagert aus');i++)this.line.step();this.reset()}

 // How long a pallet of this tour will wait in its lane: the fuller the lane, the shorter.
 near(t){return this.tours.lanes.some(l=>l.tour===t.group.job.tour&&l.state==='füllt'&&l.pallets.length>=9)}
 look(){
  const {line,pick,tours}=this,S=pick.store,m=S.car
  if(!this.source){if(m.held&&/^(Lagert aus|Fährt zur Abgabe|Gibt ab)/.test(m.state))this.source=m.held;return 0}
  if(!this.item&&!this.tote){
   const p=this.source,k=pick.places.findIndex(q=>q.pallet===p);if(k<0)return m.held===p?0:1
   // Its first cartons go into a tote that is on its way to a lane with many pallets. Not every one will do.
   const t=pick.totes.find(t=>t.taken&&!t.full&&t.rank===k&&!this.refused.has(t)&&pick.arms[t.robot].load);if(t){if(this.near(t)||this.refused.size>=9||p.left<3)this.tote=t;else this.refused.add(t)}
   return 2
  }
  if(!this.item){
   if(pick.totes.includes(this.tote))return this.tote.full?3:2
   this.item=[...line.totes].find(t=>t.group===this.tote.group&&t.rank===this.tote.rank)??null;return 3
  }
  const t=this.item
  if(!this.pallet){
   if(line.arm.load?.totes.includes(t))return 7
   const p=line.pallets.find(p=>p.totes.includes(t));if(p){this.pallet=p;return 7}
   if(line.line.includes(t)?!t.free:line.moves.some(m=>m.t===t)||line.buffer.some(b=>b.tote===t)||line.gates.some(b=>b.tote===t)||line.ways.some(l=>l.includes(t)))return 4
   return line.line.includes(t)||line.lanes.some(l=>l.includes(t))?5:6
  }
  const p=this.pallet
  if(line.places.some(q=>q.pallet===p))return 7
  if(tours.dock.loaded.includes(p))return /ab$/.test(tours.dock.state)?11:10
  if(tours.cars[1].held===p)return 10
  if(tours.cars[0].held===p||tours.lanes.some(l=>l.pallets.includes(p)))return 9
  return tours.pallets.includes(p)||line.pallets.includes(p)||line.sides.some(s=>s.exit.includes(p)||s.moving===p)?8:12
 }
 // Middle of the goods, f is the part of the step that has passed.
 where(f=1){
  const mix=(o,k)=>o[k+'0']===undefined?o[k]:o[k+'0']+(o[k]-o[k+'0'])*f,at=(o,h)=>[mix(o,'x'),mix(o,'y')+h,mix(o,'z')],m=this.pick.store.car
  if(!this.source)return [m.x+mix(m,'orb'),mix(m,'y')+.5,mix(m,'z')]
  if(this.pallet){const p=this.pallet,y=p.y??.4;return [mix(p,'x'),(p.y===undefined?y:mix(p,'y'))+.85,mix(p,'z')]}
  if(this.item)return at(this.item,.2)
  if(this.tote){const a=this.pick.arms[this.tote.robot];return a.load&&!this.tote.full?at(a.load,.12):at(this.tote,.2)}
  return at(this.source,.75)
 }
 // One line about what it is right now.
 get facts(){
  const name=this.source&&names[Math.floor(this.source.article/2)],t=this.tote,q=this.tours
  if(!name)return this.pick.store.car.state
  if(!t)return 'Palette '+name+(this.stage<2?'':', noch '+2*this.source.left+' Kartons')
  if(this.stage<6)return 'Behälter mit '+name+' für '+shops[t.group.job.shop]
  const tour=regions[t.group.job.tour],shop=shops[t.group.job.shop];if(this.stage<8)return 'Stapel für '+shop+', Tour '+tour
  const l=q.lanes.find(l=>l.pallets.includes(this.pallet));return 'Palette für '+shop+' · Tour '+tour+(l?' · '+l.pallets.length+' von '+full+' beisammen':this.stage>9?' · '+q.dock.loaded.length+' von '+full+' geladen':'')
 }
}

// ---- Camera: a place for every station, given the goods at x, y, z.
const mid=96.9,near=z=>Math.min(102.3,z)
export function view(stage,[x,y,z],j){
 switch(stage){
  case 0:return [[-42.5,y+1.9,Math.min(90.6,z+7.5)],[x,y+.3,z]]
  case 1:return [[x+4.3,2.9,z<90?90.4:88.5],[x,y-.1,z]]
  case 2:{const r=x<-48?-50.8:-45.4;return [[r+1.7,4.5,90.0],[r,.9,94.7]]}
  case 3:return [[x-3.0,y+1.6,mid+3.9],[x+.3,y,z]]
  case 4:return [[x-1.9,3.0,mid+3.5],[x+.2,y,z]]
  case 5:{const s=goals[j.item?.group.goal??0].side;return [[x-3.0,4.2,mid+s*5.3],[x,y-.1,z]]}
  case 6:return [[x-2.4,3.3,mid+5.1],[x,y,z]]
  case 7:return [[8.4,4.4,mid+5.2],[x,y,z]]
  case 8:return [[x+3.6,3.4,near(z+4.8)],[x,y,z]]
  case 9:return j.waits?[[31.5,7.2,101.9],[47,.4,95.2]]:[[x-5.2,4.3,near(z+4.6)],[x,y,z]]
  case 10:return [[Math.min(x-5.4,73.5),3.1,z<96?z+2.2:z-2.2],[x,y,z]]
  default:return [[104,3.4,82.5],[Math.min(x+3,112),1.2,95]]
 }
}

// ---- An order: the robot digs out the bin with its last article, a person at the port takes the pieces, the put
// wall collects them, a packer makes a parcel of them, the ring takes it to the cage of its tour and the lorry at last.
export const parcelStages=[
 ['AutoStore','Ein Roboter holt den Behälter mit dem letzten Artikel, der diesem Auftrag noch fehlt.'],
 ['Port','Der Behälter senkt sich zum Arbeitsplatz. Eine Person entnimmt die Stücke.'],
 ['Put-to-Light-Wand','Ein Licht zeigt das Fach des Auftrags. Die Person legt die Stücke hinein.'],
 ['Auftrag vollständig','Alle Artikel sind da. Auf der Rückseite leuchtet das Fach zum Packen.'],
 ['Packen','Aus dem Fach wandert alles in einen frisch aufgerichteten Karton.'],
 ['Packlinie 5','Wiegen, verschliessen, Etikett drauf.'],
 ['Band über der Halle','Das Paket steigt auf 3,6 Meter und fährt am AutoStore vorbei zum Sorter.'],
 ['Quergurtsorter','Der Scanner liest das Etikett. Dann fährt es mit, bis die Rutsche seiner Tour kommt.'],
 ['Rutsche','Unten nimmt eine Person das Paket und stapelt es in den Rollbehälter.'],
 ['Rollbehälter','Hier wartet es, bis der Behälter voll ist, höchstens eine Stunde.'],
 ['Zum Tor','Der Behälter rollt zu den Plätzen vor dem Tor seiner Tour.'],
 ['Verladung','Eine Person schiebt ihn über die Rampe in den Lastwagen.'],
 ['Abfahrt','Das Tor schliesst, das Paket ist unterwegs.']]
export class Parcel extends Track{
 constructor(grid){super();const wall=grid.wall;Object.assign(this,{grid,wall,pack:wall.line,sort:wall.sorter,stages:parcelStages,title:'Vom AutoStore zum Paketdienst',tick:TICK,time0:0,lift:[.5,.55,.6,.35,.35,.35,.35,.35,.4,1.35,1.35,1.35,2.4]});this.reset()}
 run(){this.grid.step(TICK,null)}
 get time(){return this.sort.time}
 get part(){return Math.max(0,Math.min(1,this.grid.real/TICK))}
 view(p){return parcelView(this.stage,p,this)}
 reset(){this.order=this.task=this.robot=this.box=this.cage=this.bay=this.last=null;this.begin()}
 get ready(){return !!this.order}
 prepare(){
  this.grid.halt=this.pack.halt=this.sort.halt=false;this.reset()
  for(let n=0;n<24000&&!this.order;n++){for(const r of this.grid.robots){const t=r.job?.task,l=t?.port.kind==='pick'&&!r.bin&&r.phase==='Fahrt zum Stapel'&&t.lines.find(({line:l,n})=>l.order.open===n);if(l){this.order=l.line.order;this.task=t;this.robot=r;break}}if(!this.order)this.run()}
  this.begin()
 }
 look(){
  const {order:o,task:t,sort:S}=this;if(!o)return 0
  if(this.cage){
   if(this.bay)return this.bay.cages.includes(this.cage)?this.bay.state==='Verladung'?11:12:parcelStages.length
   const q=S.docks.find(q=>q.cages.includes(this.cage));if(q){this.bay=q;return 11}
   if(S.loader.cage===this.cage)return 11
   return S.chutes[this.box.chute].cage===this.cage?9:10
  }
  if(!this.box){
   this.box=this.pack.parcels.find(c=>c.order===o.id)??null
   if(!this.box){if(o.packer)return this.stage<3?3:4;if(!o.open)return 3;const m=this.wall.at(t.port);if(m.hand.some(h=>h.order===o))return 2;return t.port.arrived===t.bin||t.port.work===t.bin?1:this.stage}
  }
  const c=this.box;if(this.pack.parcels.includes(c))return c.s<riseS?5:6
  if(S.load.includes(c)||c.phase==='out')return 7
  if(S.chutes[c.chute].queue.includes(c)||S.stackers.some(m=>m.box===c))return 8
  this.cage=S.chutes[c.chute].cage;return 9
 }
 where(f=1){
  const {order:o,sort:S}=this,mix=(q,k)=>q[k+'0']+(q[k]-q[k+'0'])*f,held=(m,h,d)=>{const a=mix(m,'a');return [mix(m,'x')-Math.sin(a)*d,h,mix(m,'z')-Math.cos(a)*d]}
  if(!o)return [0,carry+.4,76]
  if(this.cage){
   if(this.bay){const k=this.bay.cages.indexOf(this.cage),b=k<0?this.last??{x:85,z:0}:this.last=inLorry(k),d=k<0?1:mix(this.bay,'d');return [b.x+drive*d,1,this.bay.z+b.z]}
   for(const m of [S.runner,S.loader])if(m.cage===this.cage)return held(m,1,.95)
   const p=S.docks.flatMap(q=>q.places).find(p=>p.cage===this.cage);if(p)return [p.x,1,p.z]
   const c=S.chutes[this.box.chute];return [c.x,1,across(c.side,cageAt)]
  }
  if(this.box){
   const c=this.box,k=S.load.indexOf(c);if(this.pack.parcels.includes(c)){const s=c.s0+(c.s-c.s0)*f,[x,z]=belt.at(s);return [x,heightAt(s)+.12,z]}
   const m=S.stackers.find(m=>m.box===c);if(m)return held(m,mix(m,'y')||1.1,.5);if(c.phase===undefined)return this.at;const q=S.place(c,f,Math.max(0,k));return [q.x,q.y+.12,q.z]
  }
  const t=this.task,p=t.port,m=o.packer;if(m){const q=m.box;if(q&&!this.grid.orders.includes(o))return held(m,1.12,.45)}
  if(!o.open){const s=spotOf(o.slot);return [(face+back)/2,s.y+.17,s.z]}
  const w=this.wall.at(p);if(w.hand.some(h=>h.order===o))return held(w,1.2,.4)
  const [x,z0]=centre(...p.into);if(p.arrived===t.bin)return [x,deskH+.2,z0+(p.z-z0)*p.shift[0]/2];if(p.work===t.bin||this.stage>=1)return [x,deskH+.2,p.z]
  const r=this.robot,h=r.phase==='Senkt zum Port'?r.hook:0;return [mix(r,'x'),carry+.3-h,mix(r,'z')]
 }
 get facts(){
  const {order:o,sort:S}=this;if(!o)return ''
  if(this.stage<1)return 'Auftrag '+o.id+' · Roboter '+(this.robot.id+1)+': '+this.robot.phase
  if(this.stage<5)return 'Auftrag '+o.id+' · Fach '+(o.slot+1)+' · '+o.lines.reduce((n,l)=>n+l.qty,0)+' Stück'
  if(this.stage<7)return 'Paket '+o.id;const t=S.tours[this.box.tour],tour='Tour '+(t.k+1)+' · '+t.name
  if(this.stage===9){const m=Math.ceil(S.left(S.chutes[this.box.chute])/60);return tour+' · '+this.cage.n+' von '+perCage+' Plätzen · '+(m<Infinity&&m?'Abzug in '+m+' min':'Wird abgeholt')}
  return tour+(this.bay?' · '+this.bay.name:'')
 }
}
// ---- A carton of the main hall behind the outlet: first the spur, then the same stations as a parcel.
export const cartonStages=[
 ['Stich zum Sorter','Der Karton verlässt die Sammelstrecke, fährt durch die Brandwand und fädelt zwischen die Pakete der Linie 5 ein.'],
 ['Quergurtsorter','Der Scanner liest das Etikett. Der Ring nimmt den Karton mit, bis die Rutsche seiner Tour kommt.'],
 ['Rutsche','Unten nimmt eine Person den Karton und stapelt ihn in den Rollbehälter.'],
 ['Rollbehälter','Er braucht so viel Platz wie zwei Pakete und wartet, bis der Behälter voll ist, höchstens eine Stunde.'],
 parcelStages[10],parcelStages[11],
 ['Abfahrt','Das Tor schliesst, der Karton ist unterwegs.']]
const before=parcelStages.length-cartonStages.length
export class Carton extends Parcel{
 constructor(grid){super(grid);Object.assign(this,{stages:cartonStages,title:'Von Packlinie 1 zum Paketdienst',lift:[.45,...this.lift.slice(before+1)]})}
 // Takes over the carton of order o as soon as it has left the hall.
 take(o){const c=this.wall.spur.cartons.find(c=>c.id===o.id);if(!c)return false;this.reset();this.order=o;this.box=c;this.begin();return true}
 get ready(){return !!this.box}
 prepare(){}
 look(){
  const c=this.box,S=this.sort;if(!c||this.wall.spur.cartons.includes(c))return 0
  // It is not always watched step by step: after a leap in time its cage may have gone on already, or left with the lorry.
  if(!this.cage&&c.spot?.on&&!(this.cage=[...S.chutes,S.runner,S.loader,...S.docks.flatMap(q=>q.places)].map(q=>q.cage).concat(S.docks.flatMap(q=>q.cages)).find(q=>q?.load?.includes(c.spot))))return this.stages.length
  return Math.max(0,super.look()-before)
 }
 where(f=1){const c=this.box;if(!c||!this.wall.spur.cartons.includes(c))return super.where(f);const s=c.s0+(c.s-c.s0)*f;return [southX,spurAt(s)+.14,fromZ+s]}
 view(p){
  if(this.stage)return parcelView(this.stage+before,p,this)
  // Beside the spur up to the wall, from there on above the belt behind it.
  const [x,y,z]=p;return z<64.9?[[x-2.0,y+.9,Math.min(z+1.7,60.8)],[x,y,z]]:[[x-4.4,y+1.6,65.1],[x+.8,y,z]]
 }
 // Station of order o in one word, also when the camera is somewhere else.
 word(o){return this.order!==o?'An Quergurtsorter übergeben':this.done?'Abgefahren':this.stages[this.stage][0]}
 get facts(){
  const {sort:S}=this,t=S.tours[this.box?.tour??0],tour='Tour '+(t.k+1)+' · '+t.name
  if(this.stage===3){const m=Math.ceil(S.left(S.chutes[this.box.chute])/60);return tour+' · '+this.cage.n+' von '+perCage+' Plätzen · '+(m<Infinity&&m?'Abzug in '+m+' min':'Wird abgeholt')}
  return this.stage<1?'Karton K'+this.order.id.slice(2)+' · '+tour:tour+(this.bay?' · '+this.bay.name:'')
 }
 get said(){return 'Vom Aussortierer bis zur Abfahrt vergingen '+this.minutes+' Minuten.'}
}
// ---- A carton that the main hall has begun: overhead to the put-to-light wall, where the articles from the AutoStore come in.
// From packing line 5 on it goes the way of every parcel.
export const joinedStages=[
 ['Über die Packlinien','Der Karton hat seine Artikel aus dem Flexi und ist noch offen. Er fährt über der Halle durch die Brandwand.'],
 ['Zum Warteplatz','Der Senkrechtförderer bringt ihn auf Arbeitshöhe. Im blau leuchtenden Fach liegt der Rest des Auftrags.'],
 ['Ein Paket aus zwei Lagern','Eine Person legt die Artikel aus dem AutoStore dazu und setzt den Deckel auf.'],
 ...parcelStages.slice(5)]
const skipped=parcelStages.length-joinedStages.length
export class Joined extends Parcel{
 constructor(grid){super(grid);Object.assign(this,{stages:joinedStages,title:'Aus zwei Lagern zum Paketdienst',lift:[.45,.45,.45,...this.lift.slice(skipped+3)]})}
 take(o){const c=this.wall.combine.cartons.find(c=>c.id===o.id);if(!c)return false;this.reset();this.order=o;this.box=c;this.begin();return true}
 get ready(){return !!this.box}
 prepare(){}
 get early(){return this.wall.combine.cartons.includes(this.box)}
 look(){
  const c=this.box,S=this.sort;if(!c)return 0
  if(this.early)return c.user||c.shut?2:c.s<liftS?0:1
  // After a leap in time its cage may have gone on already, or left with the lorry.
  if(!this.cage&&c.spot?.on&&!(this.cage=[...S.chutes,S.runner,S.loader,...S.docks.flatMap(q=>q.places)].map(q=>q.cage).concat(S.docks.flatMap(q=>q.cages)).find(q=>q?.load?.includes(c.spot))))return this.stages.length
  return Math.max(0,super.look()-skipped)
 }
 where(f=1){const c=this.box;if(!c||!this.early)return super.where(f);const [x,y,z]=toWall(c.s0+(c.s-c.s0)*f,c.y0+(c.y-c.y0)*f);return [x,y+.14,z]}
 view(p){
  const [x,y,z]=p;if(this.stage>2)return parcelView(this.stage+skipped,p,this)
  if(this.stage===2)return [[-10.6,2.5,89.4],[x,1.0,z]]
  // Beside the belt, on both sides of the fire wall, then in front of the lift and along the waiting places.
  return this.stage?[[Math.max(-19.4,x+1.2),2.5,90.9],[x,Math.min(y,2.6),z]]:z<64.9?[[x+2.4,y+1.1,Math.min(z-2.6,60.8)],[x,y,z]]:[[x-3.0,y+1.2,Math.max(65.6,z-2.8)],[x,y,z]]
 }
 word(o){return this.order!==o?'An die Put-to-Light-Wand übergeben':this.done?'Abgefahren':this.stages[this.stage][0]}
 get facts(){
  const {sort:S,box:c}=this;if(!c)return ''
  if(this.stage<3){const from=`${this.order.count} aus dem Flexi, ${c.both.lines.reduce((n,l)=>n+l.qty,0)} aus dem AutoStore`;return 'Karton K'+this.order.id.slice(2)+' · '+from+(this.stage?' · Fach '+(c.both.slot+1):'')}
  const t=S.tours[c.tour],tour='Tour '+(t.k+1)+' · '+t.name;if(this.stage<5)return 'Karton K'+this.order.id.slice(2)+' · '+tour
  if(this.stage===7){const m=Math.ceil(S.left(S.chutes[c.chute])/60);return tour+' · '+this.cage.n+' von '+perCage+' Plätzen · '+(m<Infinity&&m?'Abzug in '+m+' min':'Wird abgeholt')}
  return tour+(this.bay?' · '+this.bay.name:'')
 }
 get said(){return 'Vom Abzweig in der Halle bis zur Abfahrt vergingen '+this.minutes+' Minuten.'}
}
export function parcelView(stage,[x,y,z],j){
 const side=j.box?.tour===undefined?1:j.sort.tours[j.box.tour].dock?1:-1,lane=across(side,aisle)
 switch(stage){
  case 0:return y>4?[[x-4.6,8.7,z+4.2],[x+.5,y-.2,z]]:[[-10.4,2.6,z-2.4],[x,Math.min(y,2.4),z]]
  case 1:return [[-10.4,2.4,z-2.4],[x,y,z]]
  case 2:return [[-9.3,2.7,z+3.3],[x-.3,y-.1,z]]
  case 3:return [[-9.5,2.1,z+1.9],[x,y,z]]
  case 4:return [[-13.1,2.7,z+3.1],[x,y,z]]
  case 5:return [[x+(x>-15?1.5:2.7),2.6,z+2.5],[x,y,z]]
  case 6:return x<-17.5?[[x+2.6,y+1.8,z+3.0],[x,y,z]]:[[x-4.4,y+1.6,Math.max(65.1,z-1)],[x+.8,y,z]]
  // From the middle of the ring, below the boards of the tours.
  case 7:return [[x-2.2,3.4,z<74?73.4:74.6],[x,y,z]]
  case 8:return [[x+2.5,2.5,lane],[x,y,z]]
  case 9:return [[x+2.3,2.6,lane],[x,y,z]]
  case 10:return [[x-3.7,2.9,z+(z<74?.7:-.7)],[x,y,z]]
  case 11:return [[Math.min(x-4.2,76),2.8,j.bay?j.bay.z:z],[x,y,z]]
  default:return [[104,3.4,j.bay.z-11.5],[Math.min(x+3,112),1.2,j.bay.z]]
 }
}

export function buildJourney({document,cam,marker,ways,start,finish,go=()=>{}}){
 let M=ways[0]
 const part=id=>document.querySelector(id),box=part('#journey'),dots=part('#journeyDots'),clock=t=>{const m=Math.floor((CLOCK+t)/60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
 let eye=null,at=null,dark=1,hold=0,shown='',pace=1,skip=-1,end=0
 const near_=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
 const me={on:false,get journey(){return M},begin(k=0,from=null){M=ways[k];M.prepare();if(M.ready===false)return false;me.on=true;eye=from?.eye??null;at=from?.at;dark=from?0:1;pace=1;skip=-1;end=0;shown='';box.hidden=false;marker.visible=true;start();return true},end(){if(!me.on)return;me.on=false;box.hidden=true;marker.visible=false;finish()},
  // On to the next station: the plant runs on in the dark.
  next(){if(me.on&&!M.done&&skip<0){skip=M.stage;go()}},
  step(dt,paused){
   // Regular steps of the plant happen elsewhere. Here come the extra ones, as many as the time of a picture allows.
   M.watch(paused?0:dt)
   if(!paused&&!M.done){
    pace=M.waits||skip>=0?Math.min(quick*3,pace*(1+2.5*dt)+dt*8):Math.max(1,pace*(1-6*dt)-dt*12)
    if(skip>=0&&dark<.98)pace=1
    let n=Math.floor((pace-1)*dt/M.tick+(hold%1));hold=(pace-1)*dt/M.tick+hold%1;const t0=performance.now(),most=skip>=0?26:9
    if(skip>=0&&dark>=.98)n=4000
    for(let i=0;i<n&&!M.done;i++){M.run();M.watch(M.tick);if(skip>=0?M.stage>skip:!M.waits)break;if(i%8===7&&performance.now()-t0>most)break}
    if(skip>=0&&(M.stage>skip||M.done)){skip=-1;eye=null}
   }
   const f=M.part,p=M.where(f);let [e,a]=M.view(p)
   // A cut for long ways, and never through the fire wall.
   if(!eye||Math.hypot(...e.map((v,i)=>v-eye[i]))>13||(eye[2]<fireWall.z)!==(e[2]<fireWall.z)){dark=Math.max(dark,eye?1:dark);eye=e;at=a}
   eye=near_(eye,e,1-Math.exp(-1.9*dt));at=near_(at,a,1-Math.exp(-4.5*dt))
   dark=Math.max(0,Math.min(1,dark+(skip>=0&&!paused?3:-2.2)*dt));cam.position.set(...eye);cam.up.set(0,1,0);cam.lookAt(...at)
   marker.position.set(p[0],p[1]+M.lift[M.stage]+.05*Math.sin(M.time*3),p[2]);marker.rotation.y+=dt*1.4
   part('#journeyDip').style.opacity=dark.toFixed(3);if(M.done&&(end+=dt)>9)return me.end()
   const fast=pace>1.6,txt=[M.stage,M.facts,M.done,fast?Math.round(pace/5):0,skip>=0,M.minutes].join('|');if(txt===shown)return;shown=txt
   part('#journeyNo').textContent=M.done?'Angekommen':'Station '+(M.stage+1)+' von '+M.stages.length+'  ·  '+clock(M.time)+' Uhr';part('#journeyTitle').textContent=M.done?M.title:M.stages[M.stage][0]
   part('#journeyText').textContent=M.done?M.said:M.stages[M.stage][1];part('#journeyFacts').textContent=M.done?'':M.facts
   part('#journeyPace').hidden=!fast&&skip<0;part('#journeyPace').textContent=skip>=0?'Vorlauf':'Zeitraffer '+Math.max(2,Math.round(pace/5)*5)+'×'
   if(dots)dots.innerHTML=M.stages.map((s,i)=>'<i class="'+(i<M.stage||M.done?'done':i===M.stage?'now':'')+'"></i>').join('')
  }}
 part('#journeyEnd').onclick=()=>me.end();part('#journeyNext').onclick=()=>me.next()
 return me
}
