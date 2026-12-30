// Every German text of the scene has its English counterpart, and nothing changes without ?en.
// The parser that comes with Node reads the sources: node --expose-internals.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
if(!process.execArgv.includes('--expose-internals'))process.exit(spawnSync(process.execPath,['--expose-internals',__filename,...process.argv.slice(2)],{stdio:'inherit'}).status)
const acorn=require('internal/deps/acorn/acorn/dist/acorn'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const bundle=require('esbuild').buildSync({stdin:{contents:"export * from './english.js';export {default as words} from './words.js'",resolveDir:__dirname},bundle:true,platform:'node',write:false}).outputFiles[0].text,box={exports:{}}
new Function('module','exports',bundle)(box,box.exports);const {translator,words,joints,on,german,other}=box.exports
assert(!on)
// What is written the same in both languages: names, codes, places, and words that only the program reads.
const same=new Set(read('english-test.cjs').split('/* same\n')[1].split('\n*/')[0].split(/\s*\|\s*|\n/))
const files=new Set(),todo=['warehouse.js'];while(todo.length){const f=todo.pop();if(files.has(f)||f==='words.js'||f==='english.js')continue;files.add(f);for(const m of read(f).matchAll(/from\s*'\.\/([\w-]+\.js)'/g))todo.push(m[1])}
const texts=new Map(),flat=n=>n.type==='BinaryExpression'&&n.operator==='+'?[...flat(n.left),...flat(n.right)]:[n]
const inner=new Set(['querySelector','querySelectorAll','getElementById','addEventListener','createElement','getAttribute','setAttribute','replace','getContext','getObjectByName','startsWith','endsWith','includes','split'])
for(const f of files){
 const add=(t,n)=>{t=t.trim();if(/[A-Za-zÄÖÜäöüß]{2}/.test(t.replace(/\{\}/g,''))&&!/gl_|vec[234]|#include|float |uniform|\bvoid\b|attribute mat4|instanceMatrix|modelMatrix|^#|^\.|^(bold|italic|\d+ \d*px|rgb|hsl)|px Arial|px,|^data:|https?:|\.(js|json|glb|png|jpg|webp)$/.test(t)&&!/^[a-z][\w-]*(\{\})*$/.test(t)&&!/^(Key|Digit|Arrow|Shift|F\d)\S*$/.test(t))texts.set(t,f+':'+n.loc.start.line)}
 const walk=n=>{
  if(!n||typeof n!=='object')return
  if(Array.isArray(n))return n.forEach(walk)
  if(!n.type||/^(Import|Export(All|Named)Declaration$)/.test(n.type)&&n.source)return
  if(n.type==='Literal'){if(typeof n.value==='string')add(n.value,n);return}
  if(n.type==='TemplateLiteral'){add(n.quasis.map(q=>q.value.cooked).join('{}'),n);return walk(n.expressions)}
  if(n.type==='BinaryExpression'&&/^([!=]==?|in)$/.test(n.operator)){for(const q of [n.left,n.right])if(q.type!=='Literal')walk(q);return}
  if(n.type==='BinaryExpression'&&n.operator==='+'){
   // A choice between two words gives two texts: 'FTF 0'+n+(halt?' freigeben':' anhalten').
   const parts=flat(n),word=q=>q.type==='Literal'&&typeof q.value==='string';let list=[''],any=false
   for(const p of parts){
    const either=p.type==='ConditionalExpression'&&word(p.consequent)&&word(p.alternate),more=word(p)?[p.value]:p.type==='TemplateLiteral'?[p.quasis.map(q=>q.value.cooked).join('{}')]:either?[p.consequent.value,p.alternate.value]:['{}']
    list=list.flatMap(t=>more.map(m=>t+m));if(more[0]!=='{}')any=true
    if(p.type==='TemplateLiteral')walk(p.expressions);else if(either)walk(p.test);else if(!word(p))walk(p)
   }
   if(any)for(const t of list)add(t,n);return
  }
  if(n.type==='CallExpression'&&inner.has(n.callee.property?.name)){walk(n.callee);for(const a of n.arguments)if(!/Literal$/.test(a.type))walk(a);return}
  if(n.type==='MemberExpression'&&n.computed&&n.property.type==='Literal')return walk(n.object)
  if(n.type==='SwitchCase')return walk(n.consequent)
  if(n.type==='Property'&&!n.computed)return walk(n.value)
  for(const k in n)if(k!=='type'&&k!=='loc')walk(n[k])
 }
 const source=read(f);for(const m of source.matchAll(/^\/\/@step [\d.]+ (.*)$/gm))texts.set(m[1],f+': step')
 walk(acorn.parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true,allowAwaitOutsideFunction:true}))
}
const tidy=t=>t.trim().replace(/(\{\})+/g,'{}'),atoms=new Map(),{say}=translator(words)
const put=(t,at)=>{t=tidy(t);if(/[A-Za-zÄÖÜäöüß]{2}/.test(t.replace(/\{\}/g,'')))atoms.set(t,at)}
const line=(t,at)=>{if(/[.!?]$/.test(t.trim())&&/ /.test(t.trim()))return put(t,at);t.split(joints).forEach((p,i)=>i%2||put(p,at))}
const html=(t,at)=>{for(const m of t.matchAll(/(?:aria-label|title)="([^"]*)"/g))line(m[1],at);for(const p of t.replace(/<(style|script|kbd)[\s\S]*?<\/\1>/g,'\0').replace(/<[^>]*>/g,'\0').replace(/&nbsp;/g,'\u00a0').replace(/&lt;/g,'<').split('\0'))line(p,at)}
for(const [t,at] of texts)/<\/?\w/.test(t)?html(t,at):line(t,at)
html(read('shell.html').replace(/<svg[\s\S]*?<\/svg>/g,''),'shell.html')
// {} is replaced by a number: the text must come out without the translator missing a word.
const open=[];for(const [t,at] of atoms){const {say,missing}=translator(words);say(t.replace(/\{\}/g,'7'));if(missing.size&&!same.has(t)&&![...missing].every(m=>same.has(m)))open.push(at+'  '+t)}
if(process.argv[2]==='list'){console.log(open.map(l=>l.split('  ').slice(1).join('  ')).join(' | '));process.exit()}
assert.equal(open.length,0,'without English:\n'+open.join('\n'))
// Both sides insert the same number of things.
for(const [de,en] of Object.entries(words))assert.equal(de.split('{}').length,en.split('{}').length,de)
// Compound texts, capitals, numbers.
for(const [de,en] of [
 ['WE 03   /   LKW-Entladung','WE 03   /   Truck unloading'],['WARENEINGANG   /   WE 07','GOODS IN   /   WE 07'],['Fachhöhe   1,87 m','Shelf height   1.87 m'],
 ['PALETTEN-KANALLAGER  ·  1\'024 PLÄTZE','PALLET CHANNEL STORE  ·  1,024 PLACES'],['T \u00a0 Auftrag verfolgen','T \u00a0 Follow an order'],['Auftrag 4711 · Roboter 3: Hebt Behälter','Order 4711 · Robot 3: Lifting bin'],
 ['N\u00a0Wechsel','N Switch'],['Rollbehälter 3: 7 von 12 Plätzen','Roll cage 3: 7 of 12 places'],['Packlinie 5 öffnen','Open Packing line 5'],['FTF 03 steht.','AGV 03 has stopped.'],['FTF 03 anhalten','Stop AGV 03'],['WA 04 sperren','Close WA 04'],['Port 2 schliessen','Close port 2'],['Störung: Folienriss am Wickler','Fault: Film break at the wrapper'],['13:42 Uhr','13:42'],['12:05','12:05'],['Lausanne','Lausanne'],['','']
])assert.equal(say(de),en)
// German stays the source: no text is touched, and the switch leads to the same view.
globalThis.location={href:'file:///ssi/index.html#blick=1,2'};assert.equal(other('#ziel=versand'),'file:///ssi/index.html?en#ziel=versand')
assert.equal(german({textContent:'Versand'}),'Versand')
console.log('English OK:',atoms.size,'texts,',Object.keys(words).length,'entries')
/* same
BackgroundCubeMaterial | KHR_parallel_shader_compile | (pointer:coarse) | linear-gradient(90deg,{}) | WE 01–03 | WE 04–06 | WE 07–09 | WE 18/19 | WA 14/15 | 3 min | 5 min
YXZ | SSI SCHÄFER | =ROB+S1 | 50 Hz | daylight plain | (prefers-reduced-motion | reduce) | 16px monospace | SSI FLEXI | FB {} | FASTBOT | IN | FASTBOTS | WAMAS
APS {} | ergonomics@work! | ADVANCED PICK STATION | APS | WE | WA | PACK | PACK {} | STANDBY | ROB {} | ROB | 3000 kg | 9000 kg | Picks
FastBots | SSI Flexi | LIVE | Tractor | Wheel{} | ZH | TG | SG | LU | AG | BE | CHSU | CH | FLEXI
MCC | WE 09 | WE 0{} | PAL 0{} | WE 07 | PAL | WA 10 | WA 03 | TOUR {} | Tour | WE 04 | WE 01 | SSI Exyz | Tour {}
Transport | Pause | II | FastBot {} | WA 08 | Pack {} | WA {} | Pos. {} | Flexi | Period | &licht={} | image/png | Port {} | Tab
Enter | Space | IntlBackslash | Escape | {}px | 0px | Zone {} | AutoStore | WA 16 | Case Picking | AUTOSTORE | SORTER | CASE PICKING | AS-{}
{} kg | growth=stubble;{} | {}padded | prints {} | Lift&Run | Aarau | Baden | Brugg | Lenzburg | Zofingen | Bern West | Thun | Burgdorf | Langenthal
Emmen | Sursee | Zug | Cham | Uster | Bülach | Dietikon | Horgen | RobotBase | RobotColumn | RobotArm | RobotRear | RobotKnee | RobotFore
RobotTop | RobotWrist | RobotTool | surf.x*2. | surf.x*2.*(1.-sheet) | Chassis | Mast | Carriage | Steering | XYZ | Snacks | LIFT&RUN | SSI | Aargau
Bern | EXV | PACKER {} | Packer {} | Winterthur | Schaffhausen | Frauenfeld | Kreuzlingen | Wil | St. Gallen | Rorschach | Herisau | Buchs SG | Chur
Davos | Glarus | Rapperswil | Wetzikon | Olten | Basel | Liestal | Solothurn | Biel | Schwyz | Lausanne | Lugano | Bellinzona | WA 14
WA 15 | SCANNER | No model left for {} | FastBot 270 | WA 07 | WE 15 | Lift {} | CH-{} | Pack buffer capacity exceeded {} | Duplicate discharge window | Unstable pack schedule | One filling lane per dock | No even refilling for the ring of lane {} | A ring without a filling lane | Shuttle | Trailer change too long {} | Trailer too full {}
Unstable pallet plan | RESERVE | Status | Normal | &lt; | &amp; | −{} min | Station | In {} min | {} min | {} Ports | class="now" | Port | Ports
AMADEUS | OK | RZ 50 | 50 kg | ST {} | 1238 kg | Alarm | TK 01 | TK 02 | LG 0{} | 1450 mm | RMA | TR 04 | VR {}
DS | AUTOMOTION | QS | 6000 kg | Scan | RT | SNACKS | DISPLAY 24 | ALBA | FRAGILE | Alba | SKU 0{} | 1000 kg | LOGIMAT
GF 800 | PACK 0{} | 2500 kg | SSI EXYZ | CONTAINER | ISO | CROSS-DOCK | ALPENFRACHT | RHEIN CARGO | NORDLINIE | HLRU | GESU | TRIU | STOP
WEST | PL-{} | RMA-{} | AU-{} | NS-{} | Incomplete load {} | J. Keller | S. Tanaka | D. Mbeki | L. Frei | Ultra | Auto | (pointer:coarse) and (hover:none) | WEBGL_debug_renderer_info
EXT_disjoint_timer_query_webgl2 | 6 min | Exyz | A shuttle is too slow | Open ring of totes | No room on the belt | Too late at the end of the belt | Open ring | Link | Esc | fault on
*/
