// The four streams through the hall, from gate to gate, and the stations beside them. Plan layer, guided flights, signs
// and README live on this list. The rates are typed in by hand; streams-test.cjs holds them against the model (at most
// 10 % off) and the ways against the tracks the goods really take. x east, z south, metres.
import {NORTH} from './plan.js'

// Goods in cubic metres: the common measure of totes, cartons and pallets, for the width of the lines.
export const cube={carton:.0551,collo:.0875,parcel:.0293,half:.0194}

const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)),north=l=>l.map(([x,z])=>[x,z+NORTH])
const aisle=i=>-53.2+5.6*i,desk=i=>-42+5.6*i,cells=[30,39,48],packs=[-16,-9,-2,5],southX=23.4
// Lanes of the pallet store: full pallets leave at WA 03, what is picked by hand at WA 04. While the lorry changes at one
// of the gates the other one takes over, that is the thin link between them.
const highbay=[73,88,103],narrow=[119,134,149],full=.254,picked=.080

// part: share of the stream that passes here, [a,b] where it changes on the way. back: empties, only a thin line. mute: no
// arrow, its neighbours have one.
// rates: [amount,unit] each hour. labels: rate written at the line, side -1/1 in the margin before a gate.
export const streams=[
 {no:1,key:'renner',name:'Renner',colour:'#ec7300',store:'SSI Flexi',lead:['pack'],volume:1800*cube.carton,
  role:'Was ständig gefragt ist, liegt griffbereit in Behältern. Zwölf Gassen liefern gleichzeitig.',
  rates:{unload:[38,'Paletten/h'],fill:[450,'Füllungen/h'],tote:[3600,'Behälter/h'],empty:[450,'Behälter/h'],pack:[1800,'Kartons/h'],tours:[113,'Kartons/h'],loose9:[544,'Kartons/h'],wood:[38,'Paletten/h'],loose11:[544,'Kartons/h'],south:[113,'Kartons/h'],joined:[38,'Kartons/h']},
  gates:{in:['WE 07','WE 08','WE 09'],out:['WA 08','WA 09','WA 10','WA 11','WA 14','WA 15']},
  area:[[-55.6,-56.2,10.9,-7.8]],mark:[-22.4,-33],
  stations:[['Umpacken',3],['SSI Flexi',0],['FastBots',1],['Pick Stations',2],['Verpackung'],['Sortierung',9],['Palettierung',5],['Tourenrutschen',17],['Paketverladung',39],['Quergurtsorter',33],['Versand',4]],
  ways:[
   ...[-35,-25,-15].map(z=>({at:[[-80,z],[-69.4,z],[-69.4,z+1.64],[-61.6,z+1.64]],part:1/3})),
   {at:[[-61.6,-13.36],[-61.6,-23.36]],part:1/3},{at:[[-61.6,-23.36],[-61.6,-33.36]],part:2/3},{at:[[-61.6,-33.36],[-61.6,-58.5]],part:1},
   {at:[[-61.6,-58.5],[aisle(11),-58.5]],part:[1,1/12]},
   ...row(12,i=>({at:[[aisle(i),-58.5],[aisle(i),2]],part:1/12})),{at:[[aisle(0),2],[aisle(1),2]],part:1/12},{at:[[aisle(1),2],[desk(10),2]],part:1/6},{at:[[desk(10),2],[desk(11),2]],part:1/12},
   ...row(12,i=>({at:[[desk(i),2],[desk(i),20.7],[desk(i)-1.9,20.7],[desk(i)-1.9,23.9]],part:1/12})),
   {at:[[desk(11)-1.9,23.9],[-46,23.9]],part:[1/12,1]},{at:[[-46,23.9],[-46,27.2],[packs[0],27.2]],part:1},
   {at:[[packs[0],27.2],[packs[3],27.2]],part:[3/4,1/4]},...packs.map(x=>({at:[[x,27.2],[x,47.8]],part:1/4})),{at:[[packs[0],47.8],[packs[3],47.8]],part:[1/4,3/4]},
   {at:[[packs[3],47.8],[southX,47.8]],part:1},{at:[[southX,47.8],[cells[0]-3,47.8]],part:.94},{at:[[cells[0]-3,47.8],[cells[2]-3,47.8]],part:[.86,.77]},{at:[[cells[2]-3,47.8],[62,47.8],[62,45]],part:.69},
   ...cells.map(x=>({at:[[x-3,47.8],[x-3,39.4],[x+2.15,39.4],[x+2.15,35]],part:1/12})),{at:[[cells[0]+2.15,35],[cells[2]+2.15,35]],part:[1/12,1/6]},{at:[[cells[2]+2.15,35],[80,35]],part:1/4},
   {at:[[62,45],[80,45]],part:.31},{at:[[62,45],[62,35]],part:.38},{at:[[62,35],[62,25]],part:.38},{at:[[62,25],[80,25]],part:.31},{at:[[62,25],[62,20.6],[69.5,20.6],[69.5,15],[80,15]],part:.0625},
   // The spur through the fire wall, then beside the parcels of stream 3 round the same ring to the same two gates.
   {at:[[southX,47.8],[southX,65.9]],part:.0625},{at:[[southX,65.9],[33.4,65.9],[38.9,71.4]],part:.0625,mute:true},{at:[[38.9,71.4],[70.1,71.4],[70.1,76.6],[38.9,76.6]],part:[.0625,.003],mute:true},
   {at:[[42,65.75],[71.7,65.75],[71.7,76.1],[79,76.1],[80,75]],part:[.003,.031]},{at:[[41,82.25],[71.7,82.25],[71.7,83.9],[79,83.9],[80,85]],part:[.003,.031]},
   // Cartons that are filled up at the put-to-light wall. From there on they are parcels of stream 3.
   {at:[[-22,27.2],[-22,88.1],[-14.2,88.1],[-14.2,86.95]],part:.021},
   {at:[[desk(11),18.3],[-61.6,18.3],[-61.6,-5],[-74.2,-5],[-74.2,-33.36],[-69.4,-33.36]],back:true}],
  labels:[
   {rate:'unload',gate:'WE 07–09',at:[-83,-25],side:-1},{rate:'tote',at:[-24,-63.2]},{rate:'pack',at:[17,52.4]},{rate:'joined',at:[-42,57]},
   {rate:'tours',gate:'WA 08',at:[83,15],side:1},{rate:'loose9',gate:'WA 09',at:[83,25],side:1},{rate:'wood',gate:'WA 10',at:[83,35],side:1},{rate:'loose11',gate:'WA 11',at:[83,45],side:1},{rate:'south',gate:'WA 14/15',at:[83,72.5],side:1}]},
 {no:2,key:'paletten',name:'Ganze Paletten',colour:'#429ffb',store:'Hochregal und Schmalgang',lead:['full','picked'],volume:(45*12+176)*cube.collo,
  role:'Was palettenweise bestellt wird, bleibt auf der Palette und wartet im Hochregal auf den Lastwagen.',
  rates:{unload:[41,'Paletten/h'],returns:[5,'Retouren/h'],container:[44,'Paletten/h'],full:[45,'Paletten/h'],picked:[176,'Kolli/h'],wa03:[40,'Paletten/h'],wa04:[150,'Kolli/h']},
  gates:{in:['WE 01','WE 02','WE 03','WE 04','WE 05','WE 06'],out:['WA 03','WA 04']},
  area:[...highbay,...narrow].map(z=>[-49.6,z-3.1+NORTH,24.4,z+3.1+NORTH]),mark:[-12.6,111+NORTH],
  stations:[['Wareneingang',13],['SSI Exyz',10],['Schmalgang',11],['Folienwickler'],['Versand WA 03/04',12]],
  ways:[
   ...highbay.map(z=>({at:north([[-80,z-2.25],[-52,z-2.25],[-52,z],[26,z],[26,z+2.25],[60,z+2.25]]),part:full})),
   ...narrow.map(z=>({at:north([[-80,z-2.25],[-52,z-2.25],[-52,z],[26,z],[26,z+2.25],[31,z+2.25],[31,z+3.98],[60,z+3.98]]),part:picked})),
   {at:north([[60,75.25],[60,90.25]]),part:full},{at:north([[60,90.25],[60,105.25]]),part:2*full},{at:north([[60,105.25],[60,111]]),part:3*full},
   {at:north([[60,152.98],[60,137.98]]),part:picked},{at:north([[60,137.98],[60,122.98]]),part:2*picked},{at:north([[60,122.98],[60,121]]),part:3*picked},{at:north([[60,111],[80,111]]),part:.73},{at:north([[60,111],[60,121]]),part:.03,mute:true},{at:north([[60,121],[80,121]]),part:.27},
   {at:north([[-80,63.15],[-67.75,63.15],[-67.75,70.75]]),part:.026},...narrow.map(z=>({at:north([[31,z+2.25],[-70,z+2.25],[-70,z-2.25]]),back:true}))],
  labels:[
   {rate:'returns',gate:'R 01',at:[-83,63.15+NORTH],side:-1},{rate:'unload',gate:'WE 01–03',at:[-83,85.75+NORTH],side:-1},{rate:'container',gate:'WE 04–06',at:[-83,131.75+NORTH],side:-1},
   {rate:'wa03',gate:'WA 03',at:[83,111+NORTH],side:1},{rate:'wa04',gate:'WA 04',at:[83,121+NORTH],side:1}]},
 {no:3,key:'langsamdreher',name:'Langsamdreher',colour:'#e65cba',store:'AutoStore',lead:['parcel'],volume:255*cube.parcel,
  role:'Viele Artikel, jeder selten gefragt: Im dichten Würfel brauchen sie am wenigsten Platz.',
  rates:{refill:[35,'Behälter/h'],pick:[620,'Behälter/h'],parcel:[255,'Pakete/h']},
  gates:{in:[],out:['WA 14','WA 15']},
  area:[[-7,66,26.8,85.2]],mark:[9.9,73],
  stations:[['AutoStore',30],['Put-to-Light-Wand',31],['Packlinie 5',32],['Quergurtsorter',33],['Versand WA 14/15']],
  ways:[
   ...[10.3,15.9].map(x=>({at:[[x,87.7],[x,83]],part:1/2})),
   ...[0,2,3,5].map(i=>({at:[[-6.6,67.7+2.88*i],[-14.2,67.7+2.88*i]],part:1/4})),{at:[[-14.2,67.7],[-14.2,82.1]],part:[1/4,3/4]},
   {at:[[-14.2,82.1],[-14.2,86.95],[-20,86.95],[-20,65],[33.8,65],[39.3,70.5]],part:1},{at:[[39.3,70.5],[71,70.5],[71,77.5],[38,77.5]],part:[1,.05]},
   {at:[[42,64.85],[72.6,64.85],[72.6,75],[80,75]],part:[.05,.5]},{at:[[41,83.15],[72.6,83.15],[72.6,85],[80,85]],part:[.05,.5]}],
  labels:[{rate:'refill',at:[37,89]},{rate:'parcel',gate:'WA 14/15',at:[83,80],side:1}]},
 {no:4,key:'filialen',name:'Filialware',colour:'#40ae6d',store:'Kanallager',lead:['load','tote'],volume:1030*cube.half,
  role:'Wenige Artikel in grossen Mengen: Acht gleiche Paletten stehen hintereinander im selben Kanal.',
  rates:{unload:[21,'Paletten/h'],tote:[515,'Behälter/h'],load:[33,'Paletten/h'],empty:[515,'Leerbehälter/h']},
  gates:{in:['WE 18','WE 19'],out:['WA 16']},
  area:[[-53.4,66.4,-30.6,84.2]],mark:[-48.4,72],
  stations:[['Paletten-Kanallager',36],['Case Picking',37],['Leergutrücknahme',38],['Behältertechnik',34],['Tourenpuffer',35],['Versand WA 16']],
  ways:[
   {at:[[-80,75],[-66.5,75],[-66.5,85]],part:1/2},{at:[[-80,85],[-66.5,85]],part:1/2},{at:[[-66.5,85],[-42.8,85],[-42.8,67.6]],part:1},
   {at:[[-41.2,67.6],[-41.2,85],[-40.58,85],[-40.58,91.85],[-45.4,91.85]],part:1},{at:[[-45.4,91.85],[-50.8,91.85],[-50.8,96.9]],part:1/2},{at:[[-45.4,91.85],[-45.4,96.9]],part:1/2},
   {at:[[-50.8,96.9],[-45.4,96.9]],part:1/2},{at:[[-45.4,96.9],[-11.4,96.9]],part:1},
   ...[93,100.8].map(z=>({at:[[-11.4,96.9],[-6,96.9],[-6,z],[2.6,z],[2.6,96.9]],part:1/2})),{at:[[2.6,96.9],[10,96.9]],part:1},
   ...[93.65,100.15].map(z=>({at:[[10,96.9],[11,96.9],[11,z],[23.25,z],[23.25,96.9]],part:1/2})),{at:[[23.25,96.9],[30.1,96.9]],part:1},
   ...row(6,k=>({at:[[30.1,96.9],[30.1,91.15+1.7*k],[62.7,91.15+1.7*k],[62.7,95]],part:1/6,mute:k%3!==1})),{at:[[62.7,95],[80,95]],part:1},
   {at:[[-80,95],[-73,95],[-73,97.9],[-65.3,97.9],[-65.3,96.9],[-50.8,96.9]],back:true}],
  labels:[{rate:'unload',gate:'WE 18/19',at:[-83,80],side:-1},{rate:'tote',at:[-26.5,91.6]},{rate:'empty',gate:'WE 20',at:[-83,95],side:-1},{rate:'load',gate:'WA 16',at:[83,95],side:1}]}
]
export const streamOf=no=>streams.find(s=>s.no===no)
// Area of a line in proportion to the goods that pass, so its width follows the root.
export const widest=2.5,widthOf=(s,part)=>Math.max(.55,widest*Math.sqrt(s.volume*part/100))

// The stations beside the streams: where their goods come from and go to, or plainly that they go round in a circle
// (own). The words stand on the sign at the station and in the flight round the stations: one line to change.
export const beside=[
 {key:'small',name:'Kleinteile',from:'Lift und Fachbodenregal',to:'WA 07 und WA 08'},
 {key:'empties',name:'Leergut',from:'Lastwagen an WA 07 und WA 08',to:'Kleinteile'},
 {key:'lids',name:'Packmittel',from:'Lastwagen an WE 15',to:'Packlinien 1 bis 4'},
 {key:'displays',name:'Konfektionierung',from:'Kleinteile',to:'WA 08'},
 {key:'train',name:'Routenzug',from:'Leergut von WA 08',to:'Tourengassen und WA 08'},
 {key:'pockets',name:'Taschensorter',own:'Dieselben Artikel laufen im Ring'},
 {key:'check',name:'Qualitätsprüfung',own:'Prüfregal, Prüfung und zurück'},
 {key:'washer',name:'Behälterwaschanlage',own:'Dieselben Behälter, immer wieder gewaschen'},
 {key:'baler',name:'Ballenpresse',from:'Kartons aus Filialen',to:'Entsorger, als Ballen'},
 {key:'long',name:'Langgutlager',from:'Stangen vom Lieferanten',to:'Zuschnitte zur Abholung'},
 {key:'heavy',name:'Schwerteile',own:'Inventur: wiegen und zurück'},
 {key:'cold',name:'Tiefkühllager',own:'Kartons ein- und wieder auslagern'},
 {key:'mobile',name:'Verschieberegal',own:'Behälter wechseln nur die Gasse'},
 {key:'reserve',name:'Reserveregal',own:'Vier Paletten wechseln das Fach'},
 {key:'piece',name:'Piece Picking',own:'Dauertest mit elf Artikeln'},
 {key:'school',name:'Staplerschulung',own:'Übungslast, keine Ware'}
]
export const besideOf=key=>beside.find(q=>q.key===key)
