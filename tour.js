// Guided flight through the plant. Every shot is a slow camera move with a title and one
// sentence; a short dip to black joins them, so no move has to cross walls or racks.
import {NORTH} from './plan.js'

// ride: camera and target are relative to a vehicle (metres ahead on the track of the
// train, an offset from the drone).
// from, to: camera; at, on: point looked at in the beginning and at the end; s: seconds.
export const shots=[
 {title:'Logistikzentrum',text:'Eine Halle, 160 × 268 Meter. Behälter, Kartons und Paletten laufen unter einem Dach.',s:11,from:[-52,12.5,54],to:[-34,11.5,47],at:[0,1,14],on:[14,1,10]},
 {title:'Westhof',text:'Elf Tore im Wareneingang. Ein Schleppzug pendelt über den Hof.',s:10,from:[-106,6.5,-152],to:[-106,5,-126],at:[-100,1,-112],on:[-112,.5,-95]},
 {title:'Wareneingang',text:'Artikel werden aus Mischpaletten in Behälter umgepackt und eingelagert.',s:9,from:[-61.5,4.8,-19.5],to:[-63,4.4,-21],at:[-69.4,3.4,-25],on:[-69.4,3.2,-25]},
 {title:'Ballenpresse',text:'Leere Kartons aus den Filialen rutschen in Sammelwagen. Die Presse macht Ballen von rund 240 Kilogramm daraus.',s:10,from:[-72.6,2.9,14.2],to:[-73.6,2.4,15.6],at:[-78.4,1.2,19.6],on:[-78.4,1.2,20.4]},
 {title:'Tiefkühllager',text:'Hinter dem Schnelllauftor herrschen 24 Grad unter null. Jede Runde: acht Kartons einlagern, acht entnehmen, aufwärmen.',s:10,ride:'cold',from:[-50.3,2.0,20.0],to:[-50.0,1.85,20.7],at:[-49.2,1.05,23.6],on:[-49.1,1.05,24.0]},
 {title:'Schwerteile',text:'Der Hallenkran trägt Motoren, Getriebe und Kisten dicht über dem Boden zur Waage. Der Kranführer geht mit Abstand hinterher.',s:12,ride:'crane2',from:[-30.4,3.0,48.3],to:[-29.3,2.2,46.4],at:[-27.4,1.4,40.8],on:[-27.5,1.3,39.4]},
 {title:'Staplerschulung',text:'Achterfahrt um die Pylonen, erst leer, dann mit Übungslast. Der Ausbilder schaut genau hin.',s:10,from:[-1.5,2.7,50.8],to:[-2.6,2.1,50.6],at:[-8.4,.9,54.0],on:[-8.8,.9,54.1]},
 {title:'Langgutlager',text:'Der Seitenstapler fährt quer aus dem Regalgang und versorgt die Säge mit sechs Meter langen Stangen.',s:10,from:[21.6,3.4,28.2],to:[20.6,2.7,30.2],at:[14.6,1.4,35.4],on:[15.2,1.3,36.4]},
 {title:'SSI Flexi',text:'Zwölf Gassen Behälterlager für Shuttles.',s:9,ride:'flexi',from:[.0,.75,3.4],to:[.0,.55,2.6],at:[0,.05,-.6],on:[0,.05,-.6]},
 {title:'FastBots',text:'36 Fahrzeuge verbinden das Lager mit den Arbeitsplätzen. Ihre Fahrpläne greifen ineinander, nur für Personen halten sie an.',s:9,from:[-12,.95,4.6],to:[1,.85,4.2],at:[-3,.35,-.6],on:[10,.35,0]},
 {title:'Piece Picking',text:'Im Dauertest greift ein Roboter einzelne Artikel. Eine 3D-Kamera zeigt ihm, wo sie liegen.',s:10,ride:'grip',from:[51.35,1.95,-32.5],to:[50.65,1.80,-32.95],at:[50.35,1.0,-34.5],on:[50.3,.95,-34.5]},
 {title:'Pick Stations',text:'Die Ware kommt zur Person. Artikel und Menge stehen auf dem Bildschirm.',s:10,from:[5.4,2.3,24.3],to:[4.3,2.1,23.7],at:[2.8,1.5,20.4],on:[2.8,1.6,20.2]},
 {title:'Verpackung',text:'Kartons erhalten Deckel und Etikett und werden kontrolliert gewogen.',s:9,from:[8.4,2.3,33.4],to:[7.5,2.0,34.7],at:[5,1.4,36],on:[5,1.4,36.3]},
 {title:'Taschensorter',text:'Jeder Auftrag wartet in einer von fünf Bahnen, bis er abgerufen wird.',s:11,from:[46.0,4.3,21.4],to:[43.4,4.1,20.9],at:[41.4,4.0,16],on:[40,4.0,15.5]},
 {title:'Routenzug',text:'Er bringt etwa alle 80 Sekunden Nachschub und nimmt leere Behälter wieder mit.',s:10,ride:'train',from:[4.6,2.3,2.7],to:[3.2,1.9,2.9],at:[-1.7,.8,0],on:[-1.9,.8,0]},
 {title:'Palettierung',text:'Der Roboter setzt vier Kartons auf jede Palette. Danach wird sie umreift.',s:9,from:[29.2,3.35,43.9],to:[29.2,3.05,43.0],at:[30.8,1.25,38.4],on:[30.8,1.2,38.2]},
 {title:'Tourenrutschen',text:'Der Sorter verteilt die Kartons einer Tour auf vier Rutschen, eine je Stopp. Im Rollbehälter gehen sie in den Lastwagen.',s:9,from:[70.4,2.3,17],to:[70.1,1.8,13.4],at:[68.8,1.6,26],on:[68.8,1.4,24]},
 {title:'Reserveregal',text:'Ein Schubmaststapler lagert Paletten ein und aus.',s:8,from:[60.6,3.4,57.2],to:[58.9,3.9,57.2],at:[46,2.0,57],on:[46,2.4,57]},
 {title:'AMADEUS',text:'Zwei fahrerlose Hochhubwagen von DS AUTOMOTION bringen Paletten zur Qualitätsprüfung und lagern sie wieder ein.',s:12,ride:'ftf',from:[-3.8,2.0,2.0],to:[-3.1,1.75,1.75],at:[.2,1.0,-.2],on:[.2,1.0,-.2]},
 {title:'Behälterwaschanlage',text:'Verschmutzte Behälter laufen kopfüber durch vier Zonen. Ein Roboter tauscht die Rollwagen.',s:11,from:[58.0,2.9,-47.4],to:[55.6,2.5,-47.9],at:[52.2,1.0,-51.6],on:[50.4,1.0,-51.4]},
 {title:'Verschieberegal',text:'Sechs Regale teilen sich eine Gasse. Solange jemand darin steht, fährt keines.',s:11,ride:'press',from:[46.9,3.0,12.6],to:[47.0,2.5,15.2],at:[52,1.0,17.6],on:[52.5,1.0,18.4]},
 {title:'Inventurdrohne',text:'Auf der Rückseite des Regals liest sie die Platzetiketten und zählt so den Bestand.',s:9,ride:'drone',from:[1.45,.38,1.35],to:[1.05,.3,1.15],at:[-.3,-.1,-.4],on:[-.3,-.1,-.4]},
 {title:'SSI Exyz',text:'In drei Gassen lagern Regalbediengeräte Paletten automatisch ein und aus.',s:10,ride:'crane',from:[7.2,1.5,.1],to:[5.6,1.9,.1],at:[0,1.6,0],on:[0,1.6,0]},
 {title:'Schmalganglager',text:'Schmalgangstapler versorgen die Pickplätze. Kommissioniert wird zu Fuss.',s:9,ride:'vna',from:[6.4,2.0,.35],to:[4.6,1.7,.3],at:[-.6,1.35,0],on:[-.6,1.35,0]},
 {title:'Versand',text:'Fertige Touren gehen als Paletten und Rollbehälter in die Auflieger an WA 07 und WA 08.',s:9,ride:'ship',from:[67.2,2.7,11.2],to:[68.2,2.4,10.4],at:[0,1.1,0],on:[0,1.1,0]},
 {title:'AutoStore',text:'30 Roboter fahren auf dem Raster, graben Behälter aus und bringen sie an sechs Ports.',s:12,from:[27.6,8.2,82.4],to:[24.6,7.7,77.2],at:[12,5.4,73],on:[9,5.6,73.5]},
 {title:'Put-to-Light-Wand',text:'Licht zeigt, in welches der 168 Fächer ein Artikel gehört. Ist ein Auftrag komplett, leuchtet es hinten grün und das Fach wird geleert.',s:12,from:[-9.5,2.5,89.2],to:[-9.7,2.1,85.4],at:[-11.0,1.3,80.5],on:[-10.8,1.25,77.5]},
 {title:'Packlinie 5',text:'Der Aufrichter faltet Kartons aus flachen Zuschnitten. Gefüllt laufen sie über Waage, Verschliesser und Etikettierer und dann über Kopf zum Sorter.',s:12,from:[-29.8,2.3,78.4],to:[-26.4,2.2,80.5],at:[-24.4,1.1,83.4],on:[-20.0,1.0,77.2]},
 {title:'Quergurtsorter',text:'120 Wagen laufen im Ring und werfen jedes Paket in die Rutsche seiner Tour. Zwei Personen stapeln, eine dritte tauscht die vollen Rollbehälter.',s:12,from:[36.2,4.0,65.6],to:[39.6,2.9,66.4],at:[46,1.3,71],on:[50,1.0,69.6]},
 {title:'Verladung Pakete',text:'Volle Rollbehälter warten vor WA 14 und 15. Eine Person schiebt sie über die Rampe in den Lastwagen und bringt leere zurück.',s:11,ride:'cage',from:[68.8,3.0,90.4],to:[70.4,2.2,88.6],at:[78,1.3,81.5],on:[79.5,1.2,83.5]},
 {title:'Paletten-Kanallager',text:'Ein Gerät fährt durch die Gasse, ein flaches Shuttle holt die Palette aus dem Kanal. 128 Kanäle liegen acht Paletten tief.',s:12,from:[-35.4,4.4,90.6],to:[-38.6,2.6,89.8],at:[-42,3.4,79],on:[-42,2.6,82]},
 {title:'Case Picking',text:'Zwei Roboter nehmen Kartons von den Paletten und legen je zwei in einen Behälter. Die leeren Behälter kommen aus den Filialen zurück.',s:13,ride:'pick',from:[-41.4,3.9,101.0],to:[-45.4,3.3,100.6],at:[-47,1.2,94.6],on:[-49.4,1.1,94.4]},
 {title:'Behältertechnik',text:'Riemen schieben Behälter auf 20 Pufferplätze und bringen sie in die richtige Reihenfolge. Nach dem Sorter setzt ein Roboter die Stapel auf Paletten.',s:13,from:[-15.4,3.6,92.2],to:[-9.2,3.9,91.4],at:[-13,.9,96.9],on:[4,1.0,97.4]},
 {title:'Tourenpuffer',text:'Ein fahrerloser Hochhubwagen sortiert die gewickelten Paletten nach Touren in sechs Bahnen. Sind 18 beisammen, wird an WA 16 verladen.',s:13,ride:'load',from:[72.6,3.1,101.0],to:[69.6,2.5,99.4],at:[59,1.3,94.2],on:[75.5,1.3,95.2]},
 {title:'Leitstand',text:'Hier laufen Aufträge, Bestände und Retouren zusammen.',s:9,from:[-11.3,7.35,11.5],to:[-11.7,7.2,11.6],at:[-14.6,6.75,17.6],on:[-14.2,6.7,17.6]}
]
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// Constant speed with soft ends.
const glide=u=>{const e=.18;u=Math.max(0,Math.min(1,u));const v=1/(1-e);return u<e?v*u*u/(2*e):u>1-e?1-v*(1-u)**2/(2*e):v*(u-e/2)}
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
export const DIP=.55
export function frameOf(i,t){
 const q=shots[i],u=glide(t/q.s)
 return {eye:mix(q.from,q.to,u),at:mix(q.at,q.on,u),dark:1-smooth(Math.min(t,q.s-t)/DIP)}
}
export const total=shots.reduce((a,q)=>a+q.s,0)

export function buildTour({document,cam,start,finish,tracks,prepare={}}){
 const part=id=>document.querySelector(id),box=part('#tour'),dip=part('#tourDip'),card=part('#tourCard'),bar=part('#tourBar')
 const me={on:false,i:0,t:0,begin(){me.on=true;me.i=0;me.t=0;box.hidden=false;label();start()},end(){if(!me.on)return;me.on=false;box.hidden=true;finish()},skip(d){if(!me.on)return;me.i=Math.max(0,Math.min(shots.length-1,me.i+d));me.t=0;label()},step(dt){
  me.t+=dt;if(me.t>=shots[me.i].s){if(++me.i>=shots.length){me.i=0;return me.end()}me.t=0;label()}
  const f=frameOf(me.i,me.t),on=tracks[shots[me.i].ride];if(on)for(const p of [f.eye,f.at])on(p);cam.position.set(...f.eye);cam.up.set(0,1,0);cam.lookAt(...f.at)
  dip.style.opacity=f.dark.toFixed(3);card.style.opacity=(1-f.dark).toFixed(3)
  let done=me.t;for(let k=0;k<me.i;k++)done+=shots[k].s;bar.style.width=(100*done/total).toFixed(1)+'%'
 }}
 function label(){prepare[shots[me.i].ride]?.();part('#tourNo').textContent='Rundflug  '+(me.i+1)+' / '+shots.length;part('#tourTitle').textContent=shots[me.i].title;part('#tourText').textContent=shots[me.i].text}
 part('#tourEnd').onclick=()=>me.end()
 return me
}
