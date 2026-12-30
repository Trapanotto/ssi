// Guided flights through the plant. Every shot is a slow camera move with a title and one sentence; a short dip to black
// joins them, so no move has to cross walls or racks. The first flight follows the four streams of streams.js from the
// store to the gate, the second one visits the stations beside them.
import {NORTH} from './plan.js'
import {streams,streamOf,besideOf} from './streams.js'

// stream, rate: number of the stream and which of its rates the caption gives. beside: station of streams.js.
// ride: camera and target are relative to a vehicle, a lane or a door, or the station is shown at work (tracks and cues
// in warehouse.js). views: other cameras for a shot, its cue names the one that has more going on. from, to: camera; at, on: point looked at in the beginning and at the end; s: seconds.
const store=no=>({stream:no,title:streamOf(no).store,text:streamOf(no).role})
export const flights={
 rundflug:{name:'Rundflug',shots:[
  {title:'Vier Wege zum Tor',text:'Eine Halle, 160 × 268 Meter, vier Lager. Jede Ware liegt dort, wo sie am schnellsten wieder hinauskommt.',s:9,from:[-57,9.6,17.6],to:[-49,8.9,16.2],at:[0,0,-10],on:[8,0,-7]},
  {...store(1),s:9,from:[-57,6.6,4.6],to:[-50,6.0,4.0],at:[-20,2,-12],on:[-12,2,-12]},
  {stream:1,ride:'fill',rate:'fill',title:'Umpacken WE 07 bis 09',text:'Der Greifer hebt acht gleiche Artikel auf einmal in einen leeren Behälter. Erst wenn alle acht entnommen sind, kommt er wieder hierher.',s:9,from:[-66.4,5.2,-22.4],to:[-66.9,5.3,-22.9],at:[-69.4,3.8,-24.4],on:[-69.4,4,-24]},
  {stream:1,rate:'tote',title:'FastBots',text:'52 Fahrzeuge fahren von jeder Gasse zu jedem Arbeitsplatz. Zurück nehmen sie angebrochene Behälter mit, darum fahren sie fast nie leer.',s:9,from:[-4.5,1.45,11.9],to:[-4.5,1.2,10.7],at:[-7,.4,3],on:[-9,.4,1]},
  {stream:1,title:'Pick Stations',text:'Die Ware kommt zur Person. Artikel und Menge stehen auf dem Bildschirm. Zwei Behälter warten schon davor.',s:9,from:[5.4,2.3,24.3],to:[4.3,2.1,23.7],at:[2.8,1.5,20.4],on:[2.8,1.6,20.2]},
  {stream:1,rate:'empty',title:'Behälterrücklauf',text:'Nur leere Behälter fahren über Kopf zurück und werden neu gefüllt. Angebrochene bringt ein FastBot wieder ins Lager.',s:8,from:[-52.5,6.5,23.0],to:[-56.5,6.7,22.2],at:[-60,4.8,14],on:[-62,4.7,9]},
  {stream:1,title:'Verpackung',text:'Kartons erhalten Deckel und Etikett und werden kontrolliert gewogen.',s:8,from:[8.4,2.3,33.4],to:[7.5,2.0,34.7],at:[5,1.4,36],on:[5,1.4,36.3]},
  {stream:1,rate:'pack',title:'Sortierung',text:'Der Sorter lenkt jeden Karton an sein Ziel: lose ins Tor, auf eine Palette oder in eine Tourenrutsche.',s:9,from:[57.5,5.4,51],to:[57.8,5.0,46.5],at:[63.5,2.4,42],on:[64.5,2.2,36]},
  {stream:1,ride:'cell',title:'Palettierung',text:'Der Roboter setzt zwölf Kartons in drei Lagen auf jede Palette. Danach wird sie umreift.',s:8,from:[29.2,3.4,43.9],to:[29.2,3.2,43.2],at:[30.8,1.25,38.4],on:[30.8,1.2,38.2]},
  {stream:1,rate:'wood',ride:'line',title:'Umreifung und WA 10',text:'Ein Band sichert die Kartons, dann rollt die Palette zum Tor.',s:9,from:[46.0,4.5,30.4],to:[47.2,4.1,30.9],at:[54.5,1.0,36.4],on:[55.0,1.0,36.2],
   views:{strap:{from:[53.4,2.5,31.9],to:[54.6,2.3,32.4],at:[58.0,1.0,35.2],on:[56.8,1.0,35]},gate:{from:[70.4,2.5,38.8],to:[73.0,2.3,37.8],at:[81,1.1,34.8],on:[83.6,1.0,34.8]}}},
  {stream:1,rate:'tours',title:'Tourenrutschen und WA 08',text:'Vier Rutschen, eine je Stopp der Tour. Im Rollbehälter gehen die Kartons in den Lastwagen.',s:9,from:[70.4,2.3,17],to:[70.1,1.8,13.4],at:[68.8,1.6,26],on:[68.8,1.4,24]},
  {stream:1,rate:'loose11',ride:'loose',title:'WA 09 und WA 11',text:'Jeder Karton wird von Hand zu Wänden gestapelt, das Band weicht mit. Ist der Auflieger voll, hilft die Person am Nachbartor.',s:10,from:[76.2,2.35,1.0],to:[77.4,2.1,.75],at:[88,1.1,0],on:[90,1.1,0]},
  {stream:1,rate:'south',title:'Stich zu WA 14 und WA 15',text:'Ein Teil der Kartons biegt vor dem Sorter ab und fährt durch die Brandwand. Dahinter verteilt der Quergurtsorter sie auf zwölf Touren.',s:9,from:[20.0,5.6,44.6],to:[19.9,5.5,45.8],at:[23.4,3.4,55],on:[23.4,3.5,57]},
  {...store(2),s:9,from:[-58.5,5.0,96+NORTH],to:[-50.5,4.4,96+NORTH],at:[-30,3.6,95+NORTH],on:[-22,3.6,95+NORTH]},
  {stream:2,rate:'unload',title:'Wareneingang WE 01 bis 06',text:'Stapler holen die Paletten aus dem Lastwagen. Jede wird vermessen, was nicht passt, geht auf den Prüfplatz.',s:9,from:[-61,4.6,110+NORTH],to:[-62.5,3.8,103.5+NORTH],at:[-77,1.3,94+NORTH],on:[-76,1.2,88+NORTH]},
  {stream:2,ride:'crane',title:'SSI Exyz',text:'In drei Gassen lagern Regalbediengeräte Paletten automatisch ein und aus.',s:9,from:[7.2,1.5,.1],to:[5.6,1.9,.1],at:[0,1.6,0],on:[0,1.6,0]},
  {stream:2,ride:'vna',rate:'picked',title:'Schmalganglager',text:'Schmalgangstapler versorgen die Pickplätze. Kommissioniert wird zu Fuss.',s:9,from:[6.4,2.0,.35],to:[4.6,1.7,.3],at:[-.6,1.35,0],on:[-.6,1.35,0]},
  {stream:2,ride:'wrap',title:'Folienwickler',text:'Sechs Umläufe Folie halten die Ladung zusammen, bevor sie auf die Strasse geht.',s:8,from:[4.6,2.7,4.6],to:[3.4,2.3,4.0],at:[0,1.3,0],on:[0,1.2,0]},
  {stream:2,ride:'wa03',rate:'wa03',title:'Versand WA 03',text:'Sechs Gassen laufen auf ein Band zusammen, das zwei Tore bedient. Volle Paletten rollen ohne Stapler in den Auflieger.',s:9,from:[62.6,3.4,117.3+NORTH],to:[66.4,2.8,116.2+NORTH],at:[68,1.2,111+NORTH],on:[74.5,1.3,111+NORTH]},
  {stream:2,ride:'wa04',rate:'wa04',title:'Versand WA 04',text:'Kommissionierte Ware hat ein eigenes Tor. Wechselt dort der Lastwagen, übernimmt WA 03, und umgekehrt.',s:9,from:[64.6,3.5,126.6+NORTH],to:[67.4,2.9,125.6+NORTH],at:[69,1.2,121+NORTH],on:[75.5,1.3,121+NORTH]},
  {...store(3),s:9,from:[27.6,8.2,82.4],to:[24.6,7.7,77.2],at:[12,5.4,73],on:[9,5.6,73.5]},
  {stream:3,title:'Put-to-Light-Wand',text:'Licht zeigt, in welches der 168 Fächer ein Artikel gehört. Ist ein Auftrag komplett, leuchtet es hinten grün und das Fach wird geleert.',s:10,from:[-9.5,2.5,89.2],to:[-9.7,2.1,85.4],at:[-11.0,1.3,80.5],on:[-10.8,1.25,77.5]},
  {stream:3,ride:'both',title:'Ein Paket aus zwei Lagern',text:'Der Karton kommt aus dem Flexi, der Rest aus dem AutoStore.',s:8,from:[-17.5,5.6,70],to:[-10.6,2.5,89.4],at:[-22,5,66],on:[-14.2,1,87.5]},
  {stream:3,rate:'parcel',title:'Packlinie 5',text:'Der Aufrichter faltet Kartons aus flachen Zuschnitten. Gefüllt laufen sie über Waage, Verschliesser und Etikettierer und dann über Kopf zum Sorter.',s:10,from:[-29.8,2.3,78.4],to:[-26.4,2.2,80.5],at:[-24.4,1.1,83.4],on:[-20.0,1.0,77.2]},
  {stream:3,title:'Quergurtsorter',text:'Zwölf Touren haben je drei Rutschen, eine davon füllt sich. Nach spätestens einer Stunde geht der Rollbehälter zum Tor, und die nächste Rutsche übernimmt.',s:10,from:[36.2,4.0,65.6],to:[39.6,2.9,66.4],at:[46,1.3,71],on:[50,1.0,69.6]},
  {stream:3,rate:'parcel',ride:'cage',title:'Versand WA 14 und WA 15',text:'Eine Person schiebt die Rollbehälter über die Rampe in den Lastwagen und bringt leere zurück.',s:9,from:[68.8,3.0,90.4],to:[70.4,2.2,88.6],at:[78,1.3,81.5],on:[79.5,1.2,83.5]},
  {...store(4),s:9,from:[-35.4,4.4,90.6],to:[-38.6,2.6,89.8],at:[-42,3.4,79],on:[-42,2.6,82]},
  {stream:4,rate:'unload',title:'Wareneingang WE 18 und WE 19',text:'Sortenreine Paletten rollen vom Lastwagen direkt auf die Strecke zum Lager.',s:8,from:[-68.2,3.2,89.6],to:[-69.6,2.8,88.6],at:[-78,1.3,81.5],on:[-79,1.3,81.5]},
  {stream:4,rate:'empty',title:'Leergutrücknahme WE 20',text:'Die Lastwagen der Touren bringen leere Behälter aus den Filialen zurück. Ein Entstapler vereinzelt sie, dann gehen sie ins Case Picking.',s:10,from:[-61.6,3.3,87.6],to:[-62.6,2.6,89.0],at:[-66.5,1.1,96.6],on:[-73.5,1.2,96.0]},
  {stream:4,rate:'tote',ride:'pick',title:'Case Picking',text:'Zwei Roboter nehmen Kartons von den Paletten und legen je zwei in einen Behälter. Auf dem Pufferplatz gegenüber wartet schon die nächste Palette.',s:9,from:[-40.6,3.6,87.9],to:[-42.4,3.2,88.3],at:[-46.6,1.0,92.6],on:[-47.2,1.0,93.0]},
  {stream:4,title:'Behältertechnik',text:'Riemen ordnen die Behälter nach Gewicht. Der Leser weist jedem Stapel einen von 20 Plätzen zu.',s:10,from:[-15.4,3.6,92.2],to:[-9.2,3.9,91.4],at:[-13,.9,96.9],on:[4,1.0,97.4]},
  {stream:4,title:'Palettierroboter',text:'Eine Maschine stapelt die Behälter, ein Roboter setzt vier Stapel für dieselbe Filiale auf eine Palette.',s:9,from:[5.2,4.3,89.6],to:[8.4,3.7,90.8],at:[12.4,1.1,97.2],on:[15.3,1.2,97]},
  {stream:4,rate:'load',ride:'load',title:'Tourenpuffer und WA 16',text:'Ein fahrerloser Hochhubwagen sortiert die gewickelten Paletten nach Touren in sechs Bahnen. Sind 18 beisammen, wird verladen, die letzte Filiale zuerst.',s:11,from:[72.6,3.1,101.0],to:[69.6,2.5,99.4],at:[59,1.3,94.2],on:[75.5,1.3,95.2]}
 ]},
 stationen:{name:'Stationen',shots:[
  {beside:'small',title:'Kleinteile',text:'Zwei Personen sammeln Artikel am Vertikallift und im Fachbodenregal.',s:10,from:[47,3.8,-24.6],to:[43.4,3.3,-27.4],at:[31,1,-40],on:[28,1,-42]},
  {ride:'ship',title:'Versand WA 07 und WA 08',text:'Fertige Touren gehen als Paletten und Rollbehälter in die Auflieger.',s:9,from:[67.2,2.7,11.2],to:[68.2,2.4,10.4],at:[0,1.1,0],on:[0,1.1,0]},
  {beside:'empties',title:'Leergut',text:'Die Auflieger bringen Leerbehälter, Leerpaletten und Rollbehälter zurück.',s:8,from:[47.4,3.8,-17.4],to:[44.8,3.6,-17.6],at:[37,.9,-26.6],on:[35.6,.9,-27]},
  {beside:'lids',title:'Packmittel',text:'Zuschnitte für die Deckel, gebündelt zu 40 Stück. Von hier werden die vier Packlinien nachgefüllt.',s:9,from:[-52.4,3.1,42.6],to:[-50.6,2.7,42.0],at:[-42,.8,37],on:[-40,.8,37.4]},
  {beside:'displays',title:'Konfektionierung',text:'Aus 24 Packungen wird ein Display. Der Routenzug bringt die Ware und nimmt die Displays mit auf die Tour.',s:9,from:[36.6,2.5,-7.4],to:[37.9,2.1,-8.3],at:[40.6,1.1,-10.8],on:[41.2,1.05,-10.8]},
  {beside:'train',ride:'train',title:'Routenzug',text:'Er zieht bis zu vier Rollbehälter: leer zur Kleinteilezone, voll in die Tourengassen.',s:10,from:[5.6,3.2,2.6],to:[3.6,2.7,2.9],at:[-2.5,.9,0],on:[-2.7,.9,0]},
  {beside:'pockets',title:'Taschensorter',text:'Jeder Auftrag wartet in einer von fünf Bahnen, bis er abgerufen wird.',s:10,from:[46.0,4.3,21.4],to:[43.4,4.1,20.9],at:[41.4,4.0,16],on:[40,4.0,15.5]},
  {beside:'check',ride:'ftf',title:'AMADEUS',text:'Zwei fahrerlose Hochhubwagen von DS AUTOMOTION bringen Paletten zur Qualitätsprüfung und lagern sie wieder ein.',s:11,from:[-3.8,2.0,2.0],to:[-3.1,1.75,1.75],at:[.2,1.0,-.2],on:[.2,1.0,-.2]},
  {beside:'washer',title:'Behälterwaschanlage',text:'Verschmutzte Behälter laufen kopfüber durch vier Zonen. Ein Roboter tauscht die Rollwagen.',s:10,from:[58.0,2.9,-47.4],to:[55.6,2.5,-47.9],at:[52.2,1.0,-51.6],on:[50.4,1.0,-51.4]},
  {beside:'piece',ride:'grip',title:'Piece Picking',text:'Im Dauertest greift ein Roboter einzelne Artikel. Eine 3D-Kamera zeigt ihm, wo sie liegen.',s:10,from:[51.35,1.95,-32.5],to:[50.65,1.80,-32.95],at:[50.35,1.0,-34.5],on:[50.3,.95,-34.5]},
  {beside:'mobile',ride:'press',title:'Verschieberegal',text:'Sechs Regale teilen sich eine Gasse. Solange jemand darin steht, fährt keines.',s:10,from:[46.9,3.0,12.6],to:[47.0,2.5,15.2],at:[52,1.0,17.6],on:[52.5,1.0,18.4]},
  {beside:'long',title:'Langgutlager',text:'Der Seitenstapler fährt quer aus dem Regalgang und versorgt die Säge mit sechs Meter langen Stangen.',s:10,from:[21.6,3.4,28.2],to:[20.6,2.7,30.2],at:[14.6,1.4,35.4],on:[15.2,1.3,36.4]},
  {beside:'reserve',title:'Reserveregal',text:'Ein Schubmaststapler lagert Paletten ein und aus.',s:8,from:[60.6,3.4,57.2],to:[58.9,3.9,57.2],at:[46,2.0,57],on:[46,2.4,57]},
  {beside:'reserve',ride:'drone',title:'Inventurdrohne',text:'Auf der Rückseite des Regals liest sie die Platzetiketten und zählt so den Bestand.',s:9,from:[1.45,.38,1.35],to:[1.05,.3,1.15],at:[-.3,-.1,-.4],on:[-.3,-.1,-.4]},
  {beside:'school',title:'Staplerschulung',text:'Achterfahrt um die Pylonen, erst leer, dann mit Übungslast. Der Ausbilder schaut genau hin.',s:10,from:[-1.5,2.7,50.8],to:[-2.6,2.1,50.6],at:[-8.4,.9,54.0],on:[-8.8,.9,54.1]},
  {beside:'heavy',ride:'crane2',title:'Schwerteile',text:'Der Hallenkran trägt Motoren, Getriebe und Kisten dicht über dem Boden zur Waage. Der Kranführer geht mit Abstand hinterher.',s:11,from:[-30.4,3.0,48.3],to:[-29.3,2.2,46.4],at:[-27.4,1.4,40.8],on:[-27.5,1.3,39.4]},
  {beside:'cold',ride:'cold',title:'Tiefkühllager',text:'Hinter dem Schnelllauftor herrschen 24 Grad unter null. Jede Runde: acht Kartons einlagern, acht entnehmen, aufwärmen.',s:10,from:[-50.3,2.0,20.0],to:[-50.0,1.85,20.7],at:[-49.2,1.05,23.6],on:[-49.1,1.05,24.0]},
  {beside:'baler',title:'Ballenpresse',text:'Leere Kartons aus den Filialen rutschen in Sammelwagen. Die Presse macht Ballen von rund 240 Kilogramm daraus.',s:10,from:[-72.6,2.9,14.2],to:[-73.6,2.4,15.6],at:[-78.4,1.2,19.6],on:[-78.4,1.2,20.4]},
  {title:'Westhof',text:'Hier kommen die Lieferungen an. Ein Schleppzug pendelt über den Hof.',s:10,from:[-106,6.5,-152],to:[-106,5,-126],at:[-100,1,-112],on:[-112,.5,-95]},
  {title:'Leitstand',text:'Hier laufen Aufträge, Bestände und Retouren zusammen.',s:9,from:[-11.3,7.35,11.5],to:[-11.7,7.2,11.6],at:[-14.6,6.75,17.6],on:[-14.2,6.7,17.6]}
 ]}
}
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// Constant speed with soft ends.
const glide=u=>{const e=.18;u=Math.max(0,Math.min(1,u));const v=1/(1-e);return u<e?v*u*u/(2*e):u>1-e?1-v*(1-u)**2/(2*e):v*(u-e/2)}
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
export const DIP=.55
export function frameOf(q,t){
 const u=glide(t/q.s)
 return {eye:mix(q.from,q.to,u),at:mix(q.at,q.on,u),dark:1-smooth(Math.min(t,q.s-t)/DIP)}
}
export const length=shots=>shots.reduce((a,q)=>a+q.s,0)
// The bar under the caption: one stretch for each stream in its colour, the visitor sees how far it goes.
export function stretches(shots){
 const all=length(shots),out=[];let s=0
 for(const q of shots){const c=streamOf(q.stream)?.colour??'#ffda00',a=100*s/all,b=100*(s+=q.s)/all,l=out.at(-1);if(l?.c===c)l.b=b;else out.push({c,a,b})}
 return out
}
// What the caption adds in numbers and ways: the rate of the stream, or where the goods of a station come from and go to.
export function factOf(q){
 if(q.rate)return streamOf(q.stream).rates[q.rate].join(' ')
 const w=q.beside&&besideOf(q.beside);return !w?'':w.own?'Eigener Kreislauf · '+w.own:'Kommt von: '+w.from+' · Geht nach: '+w.to
}

export function buildTour({document,cam,start,finish,tracks,prepare={}}){
 const part=id=>document.querySelector(id),box=part('#tour'),dip=part('#tourDip'),card=part('#tourCard'),track=part('#tourTrack'),bar=part('#tourBar'),row=part('#tourStreams'),chips=streams.map(s=>part('#tourStream'+s.no))
 const me={on:false,which:'rundflug',i:0,t:0,get shots(){return flights[me.which].shots},
  begin(which='rundflug'){me.which=which;me.on=true;me.i=0;me.t=0;box.hidden=false;paint();label();start()},
  // whole: the flight has run to its end, nobody has stopped it.
  end(whole=false){if(!me.on)return;me.on=false;box.hidden=true;finish(whole)},
  skip(d){me.go(me.i+d)},go(i){if(!me.on)return;me.i=Math.max(0,Math.min(me.shots.length-1,i));me.t=0;label()},
  step(dt){
   const shots=me.shots;me.t+=dt;if(me.t>=shots[me.i].s){if(++me.i>=shots.length){me.i=0;return me.end(true)}me.t=0;label()}
   const q=shots[me.i],f=frameOf(me.view,me.t),on=tracks[q.ride];if(on)for(const p of [f.eye,f.at])on(p);cam.position.set(...f.eye);cam.up.set(0,1,0);cam.lookAt(...f.at)
   dip.style.opacity=f.dark.toFixed(3);card.style.opacity=(1-f.dark).toFixed(3)
   bar.style.left=(100*(length(shots.slice(0,me.i))+me.t)/length(shots)).toFixed(1)+'%'
  }}
 function paint(){row.hidden=me.which!=='rundflug';track.style.background='linear-gradient(90deg,'+stretches(me.shots).map(l=>l.c+' '+l.a.toFixed(1)+'% '+l.b.toFixed(1)+'%').join(',')+')'}
 function label(){
  const q=me.shots[me.i],s=streamOf(q.stream),best=prepare[q.ride]?.();me.view={...q,...q.views?.[best]}
  part('#tourNo').textContent=flights[me.which].name+'  '+(me.i+1)+' / '+me.shots.length;part('#tourTitle').textContent=q.title;part('#tourText').textContent=q.text;const f=part('#tourFact');f.textContent=factOf(q);f.hidden=!f.textContent
  // Number and name of the running stream, the others only with their number: colour alone would not do.
  streams.forEach((c,k)=>{const on=c===s,e=chips[k];e.textContent=on?c.no+'  '+c.name:String(c.no);e.className=on?'on':'';e.style.background=on?c.colour:'';e.style.borderColor=c.colour});card.style.borderLeftColor=s?.colour??'#ffda00'
 }
 part('#tourEnd').onclick=()=>me.end()
 chips.forEach((e,k)=>{e.onclick=()=>me.go(me.shots.findIndex(q=>q.stream===streams[k].no))})
 return me
}
