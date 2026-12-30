// Control room for the south annex: the throughput of every station over the last two hours, what it is behind
// with, and what the person on duty can do about it: how many ports are staffed, how many orders come in, faults
// and their repair. All figures are counted in the running plant, all faults stop the real machine.
import {CLOCK} from './plan.js'
import {staffing,usual} from './autostore.js'
import {buildStudy} from './whatif.js'
import {beat} from './depal.js'
// Demand: order lines per hour for the AutoStore and the time between two totes for the shops, compared with normal.
export const every=30,windowS=600,keep=240,loads=[['Ruhig',320,1.5],['Normal',640,1],['Spitze',1200,.8]]
const totesPerHour=k=>Math.round(3600/loads[k][2]/(beat[0]+beat[1]/2)/10)*10
const num=n=>Math.round(n).toLocaleString('de-CH'),stamp=t=>{const m=Math.floor((CLOCK+t)/60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}

export class Cockpit{
 // grid: the AutoStore with put wall, packing line and sorter. line: the tote line with everything behind it.
 constructor({grid,line,pick,tours,seed=5}){
  Object.assign(this,{grid,line,pick,tours,seed});const wall=grid.wall,pack=wall.line,sort=wall.sorter,S=pick.store
  this.clocks={grid:0,line:0};this.log=[];this.random=false;this.due=900;this.pause=null;this.version=0;this.asked=false
  this.picks=grid.ports.filter(p=>p.kind==='pick');this.shut=new Set(this.picks.filter(p=>!p.open));this.lent=new Set()
  // late: what should have been started by now and waits, with its unit. Less than ten is the usual up and down.
  const src=(key,name,unit,clock,count,load,to,late)=>({key,name,unit,clock,count,load,to,late,list:[],marks:[],n0:0})
  this.sources=[
   src('store','AutoStore','Stück','grid',()=>grid.stats.units,()=>['Ports besetzt',this.picks.filter(p=>p.on).length,this.picks.length],30,()=>[grid.late,'Aufträge']),
   src('pack','Packlinie 5','Pakete','grid',()=>pack.stats.parcels,()=>['Aufträge zum Packen',grid.ready.length,null],32),
   src('ring','Quergurtsorter','Pakete','grid',()=>sort.stats.sorted,()=>['Volle Rutschen',sort.full,sort.chutes.filter(c=>c.tour!==null).length],33),
   src('cages','Verladung WA 14/15','Rollbehälter','grid',()=>sort.stats.shipped+sort.docks.reduce((n,q)=>n+q.cages.filter(c=>c.n).length,0),()=>['Warten vor den Toren',sort.docks.reduce((n,q)=>n+q.places.filter(p=>p.cage).length,0),16],33),
   src('rack','Kanallager','Bewegungen','line',()=>S.stats.stored+S.stats.retrieved,()=>['Plätze belegt',S.stock,1024],36),
   src('arms','Case Picking','Kartons','line',()=>pick.stats.cartons,()=>['Behälter unterwegs',pick.totes.length,null],37,()=>[pick.late,'Behälter']),
   src('totes','Behältersorter','Behälter','line',()=>line.stats.sorted,()=>['Sequenzpuffer',line.stored,20],34),
   src('tours','Tourenpuffer','Paletten','line',()=>tours.stats.stored,()=>['Paletten in den Bahnen',tours.lanes.reduce((n,l)=>n+l.pallets.length,0),tours.lanes.length*18],35)]
  const fault=(key,name,at,near,what,set)=>({key,name,at,near,what,set,on:false,phase:'',left:0,since:0})
  // 'at' names the station that the beacon stands above, 'near' the one whose curve suffers first.
  this.faults=[
   fault('robots','Sechs Roboter auf dem Raster','store','store','Sechs Roboter stehen und versperren den anderen den Weg.',on=>{if(on&&!this.down){const l=grid.robots.filter(r=>!r.fault&&!r.job?.charger);this.down=Array.from({length:6},()=>l.splice(Math.floor(this.rand()*l.length),1)[0]).filter(Boolean)}for(const r of this.down??[])r.fault=on;if(!on)this.down=null}),
   fault('pack','Kartonaufrichter klemmt','pack','pack','Packlinie 5 steht. Fertige Aufträge sammeln sich in der Wand.',on=>{pack.halt=on}),
   fault('ring','Antrieb des Quergurtsorters','ring','ring','Der Ring steht. Pakete stauen sich auf dem Band über der Halle.',on=>{sort.halt=on}),
   fault('lift','Lagergerät im Kanallager','rack','rack','Das Lagergerät steht. Case Picking lebt rund zwölf Minuten von den Paletten an den Plätzen und im Puffer.',on=>{S.car.halt=on}),
   fault('arm','Greifer eines Depalettierers','arms','arms','Ein Roboter steht. Seine Behälter halten die ganze Strecke auf.',on=>{pick.arms[0].fault=on}),
   fault('film','Folienriss am Wickler','tours','tours','Der Folienwickler steht. Paletten stauen sich bis zum Palettierroboter.',on=>{tours.wrapper.fault=on})]
  this.start()
 }
 // From here on it counts. The hall says so once the stations have done their head start.
 start(){this.from=this.line.clock;this.since=this.grid.clock;for(const s of this.sources){s.n0=s.count();s.list=[{t:0,n:s.n0,r:null}]}}
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 source(key){return this.sources.find(s=>s.key===key)}
 behind(s){const [n,what]=s.late?.()??[0];return n<10?'':'Rückstand '+num(n)+' '+what}
 say(now,text,tone='ok'){this.log.unshift({t:now,text,tone});this.log.length=Math.min(this.log.length,30);this.version++}
 get staffed(){return this.picks.length-this.shut.size}
 // Orders pile up at the AutoStore: one more port helps. With all of them staffed nobody fills the bins any more.
 get hint(){return this.grid.late>=10&&this.staffed<this.picks.length?['Zweiten Port öffnen','Dritten Port öffnen','Vierten Port öffnen','Fünften Port öffnen','Sechsten Port öffnen'][this.staffed-1]:''}
 get idle(){const n=this.grid.refills.length;return n>=10&&this.staffed>usual?'Einlagerung wartet: '+num(n)+' Behälter':''}
 // What the control room says holds at once, whatever a visitor has done at the boards of the ports.
 staff(n,now=0){n=Math.max(1,Math.min(this.picks.length,n));this.lent.clear();for(const p of this.picks)p.open=!this.shut.has(p);if(n===this.staffed)return;const l=staffing.map(id=>this.picks.find(p=>p.id===id));while(this.staffed>n){const p=l.findLast(p=>!this.shut.has(p));this.shut.add(p);p.open=false}while(this.staffed<n){const p=l.find(p=>this.shut.has(p));this.shut.delete(p);p.open=true}this.say(now,n+' von '+this.picks.length+' Ports besetzt')}
 get load(){return loads.findIndex(l=>l[1]===this.grid.lines)}
 // More orders are released at once, fewer with the next wave.
 demand(k,now=0){const g=this.grid;if(loads[k][1]===g.lines)return;if(loads[k][1]>g.lines)g.nextWave=Math.min(g.nextWave,g.time+30);g.lines=loads[k][1];this.pick.pace=loads[k][2];this.say(now,'Auftragslage: '+loads[k][0]+', '+loads[k][1]+' Positionen und '+totesPerHour(k)+' Behälter je Stunde')}
 // ---- Faults: reported, somebody is sent, the repair takes its time.
 break_(key,now=0){
  const f=this.faults.find(f=>f.key===key);if(!f||f.on)return false
  Object.assign(f,{on:true,phase:'Gemeldet',age:0,arrive:90+120*this.rand(),fix:240+240*this.rand(),since:now});f.set(true);const s=this.source(f.near);f.mark={from:this.clocks[s.clock],to:null};s.marks.push(f.mark);this.say(now,'Störung: '+f.name,'warn');return true
 }
 repair(key,now=0,by='Technik'){const f=this.faults.find(f=>f.key===key);if(!f?.on)return false;f.on=false;f.phase='';f.set(false);f.mark.to=this.clocks[this.source(f.near).clock];this.say(now,'Behoben ('+by+'): '+f.name+' nach '+Math.max(1,Math.round(f.age/60))+' min');return true}
 get active(){return this.faults.filter(f=>f.on)}
 // Visitors release what they have stopped, but not a machine with a fault or a port without anybody.
 hold(){for(const f of this.faults)if(f.on)f.set(true);for(const p of this.shut)p.open=false}
 // At its board a visitor opens or closes a port until they leave, then it is staffed as before.
 press(p){p.open=!p.open;if(this.shut.delete(p))this.lent.add(p);else if(this.lent.delete(p))this.shut.add(p)}
 leave(){for(const p of this.lent)this.shut.add(p);this.lent.clear()}
 // dt: time for faults and repairs. The curves go by what each side of the plant has really run, a journey may
 // have taken one of them ahead.
 advance(dt,now=0){
  this.clocks.grid=this.grid.clock-this.since;this.clocks.line=this.line.clock-this.from
  for(const f of this.faults)if(f.on){f.age+=dt;const p=f.age<30?'Gemeldet':f.age<f.arrive?'Technik unterwegs':'Reparatur läuft';if(p!==f.phase){f.phase=p;this.version++}if(f.age>f.arrive+f.fix)this.repair(f.key,now)}
  if(!this.grid.due)this.asked=false;else if(this.hint&&!this.asked){this.asked=true;this.say(now,'Rückstand am AutoStore: '+this.hint,'warn')}
  if(this.random&&(this.due-=dt)<=0){const [a,b]=this.pause??[600,900];this.due=a+b*this.rand();const l=this.faults.filter(f=>!f.on);if(l.length&&this.active.length<2)this.break_(l[Math.floor(this.rand()*l.length)].key,now)}
  for(const s of this.sources){
   const t=this.clocks[s.clock],n=s.count();let q=s.list.at(-1);if(t-q.t<every)continue
   // After a jump the points in between lie on a straight line.
   const steps=Math.floor((t-q.t)/every),n0=q.n,t0=q.t;for(let k=1;k<=steps;k++){const at=t0+k*every,v=n0+(n-n0)*(at-t0)/(t-t0);s.list.push({t:at,n:v,r:null});const p=s.list.at(-1),back=s.list.findLast(o=>at-o.t>=windowS)??s.list[0];p.r=at-back.t<120?null:(v-back.n)*3600/(at-back.t)}
   while(s.list.length>keep+windowS/every)s.list.shift();s.marks=s.marks.filter(m=>m.to===null||m.to>t-keep*every);this.version++
  }
 }
 figures(s){const l=s.list.filter(p=>p.r!==null),t=this.clocks[s.clock];return {now:l.at(-1)?.r??null,mean:t>120?(s.list.at(-1).n-s.list[0].n)*3600/(s.list.at(-1).t-s.list[0].t||1):null,peak:l.length?Math.max(...l.map(p=>p.r)):null,sum:s.count()-s.n0}}
}

// ---- The panel. Each station has the same small chart with its own scale from zero.
export const W=300,H=84
export function curve(s,t){
 const span=Math.max(1800,Math.min(keep*every,t)),l=s.list.filter(p=>p.r!==null&&p.t>=t-span),raw=Math.max(1,...l.map(p=>p.r)),step=10**Math.floor(Math.log10(raw)),top=[1,1.5,2,3,4,5,6,8,10].map(k=>k*step).find(v=>v>=raw*1.04)??raw*1.1
 const x=v=>W-(t-v)/span*W,y=r=>H-r/top*(H-6),p=l.map(q=>x(q.t).toFixed(1)+' '+y(q.r).toFixed(1));return {span,top,x,y,list:l,path:p.length>1?'M'+p.join('L'):'',area:p.length>1?'M'+x(l[0].t).toFixed(1)+' '+H+'L'+p.join('L')+'L'+x(l.at(-1).t).toFixed(1)+' '+H+'Z':''}
}
export function buildCockpit({document,cockpit:M,shift:G,visit,now,extra,store}){
 const part=id=>document.querySelector(id),box=part('#cockpit'),grid=part('#cockpitTiles'),tiles=[],esc=s=>String(s).replace(/[<&]/g,c=>c==='<'?'&lt;':'&amp;')
 let shown='',clock=0,table=false,plan=false
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 for(const s of M.sources){
  const e=make('article'),head=make('button','name',s.name),big=make('b'),unit=make('span','unit',s.unit+' je Stunde'),plot=make('div','plot'),foot=make('div','foot');head.type='button';head.title='Zur Station gehen';head.onclick=()=>{me.toggle(false);visit(s.to)}
  plot.tabIndex=0;const q={s,e,big,unit,plot,foot,at:null};e.append(head,big,unit,plot,foot);grid?.append?.(e);tiles.push(q)
  plot.onpointermove=v=>{const r=plot.getBoundingClientRect();q.at=(v.clientX-r.left)/r.width;draw(q)};plot.onpointerleave=plot.onblur=()=>{q.at=null;draw(q)};plot.onkeydown=v=>{if(v.code==='ArrowLeft'||v.code==='ArrowRight'){q.at=Math.max(0,Math.min(1,(q.at??1)+(v.code==='ArrowLeft'?-.03:.03)));draw(q);v.stopPropagation();v.preventDefault()}}
 }
 const faults=M.faults.map(f=>{const e=make('button','fault');e.type='button';e.onclick=()=>{if(f.on){if(M.repair(f.key,now(),G.on?'Schnelleinsatz':'Leitstand')&&G.on)G.quick++}else if(!G.on)M.break_(f.key,now());me.refresh()};part('#cockpitFaults')?.append?.(e);return {f,e}})
 const segs=(id,names,pick)=>names.map((n,k)=>{const e=make('button','',n);e.type='button';e.onclick=()=>{pick(k);me.refresh()};part(id)?.append?.(e);return e})
 const staff=segs('#cockpitStaff',M.picks.map((p,k)=>String(k+1)),k=>M.staff(k+1,now())),load=segs('#cockpitLoad',loads.map(l=>l[0]),k=>{if(!G.on)M.demand(k,now())}),fast=segs('#cockpitFast',['Normal','10×','30×'],k=>{me.fast=[1,10,30][k]}),chance=segs('#cockpitChance',['Aus','Ein'],k=>{if(G.on)return;M.random=!!k;if(k)M.due=60+240*M.rand()}),view=segs('#cockpitView',['Verlauf','Tabelle','Planspiel'],k=>{table=k===1;plan=k===2;if(plan)study.draw()}),study=buildStudy({document,box:part('#cockpitStudy'),ports:M.picks.length,blocked:()=>G.on})
 function draw(q){
  const {s}=q,t=M.clocks[s.clock],c=curve(s,t),f=M.figures(s),bad=M.active.filter(a=>a.near===s.key),[label,n,most]=s.load(),shift=now()-t
  let pin=null;if(q.at!==null&&c.list.length){const want=t-c.span*(1-q.at);pin=c.list.reduce((a,b)=>Math.abs(b.t-want)<Math.abs(a.t-want)?b:a)}
  q.big.textContent=pin?num(pin.r):f.now===null?'–':num(f.now);q.unit.textContent=s.unit+' je Stunde'+(pin?' um '+stamp(pin.t+shift):'')
  const bands=s.marks.map(m=>{const a=Math.max(0,c.x(m.from)),b=Math.min(W,c.x(m.to??t));return b>0?'<rect class="down" x="'+a.toFixed(1)+'" y="0" width="'+Math.max(1.5,b-a).toFixed(1)+'" height="'+H+'"/>':''}).join('')
  q.plot.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(s.name)+': Verlauf der letzten '+Math.round(c.span/60)+' Minuten"><line class="grid" x1="0" x2="'+W+'" y1="'+c.y(c.top)+'" y2="'+c.y(c.top)+'"/><line class="grid" x1="0" x2="'+W+'" y1="'+c.y(c.top/2)+'" y2="'+c.y(c.top/2)+'"/>'+bands+'<path class="area" d="'+c.area+'"/><path class="curve" d="'+c.path+'"/><line class="base" x1="0" x2="'+W+'" y1="'+H+'" y2="'+H+'"/>'+(pin?'<line class="pin" x1="'+c.x(pin.t)+'" x2="'+c.x(pin.t)+'" y1="0" y2="'+H+'"/>':'')+'</svg><i>'+num(c.top)+'</i>'+(c.path?'':'<em>Erste Werte nach zwei Minuten</em>')+'<u>−'+Math.round(c.span/60)+' min</u><u class="r">jetzt</u>'
  const late=M.behind(s),more=s.key==='store'?M.hint||M.idle:'';q.foot.innerHTML='<span>'+label+'<b>'+num(n)+(most?' / '+num(most):'')+'</b></span>'+(late?'<strong>'+late+'</strong>':'')+(more?'<strong style="color:#ffb84d">'+more+'</strong>':'')+(bad.length?'<strong>⚠ '+esc(bad[0].phase)+'</strong>':'')
  q.e.className=bad.length?'bad':''
 }
 function list(){
  const n=v=>v===null?'–':num(v);return '<table><thead><tr><th>Station</th><th>Einheit</th><th>jetzt /h</th><th>Mittel /h</th><th>Spitze /h</th><th>Summe</th><th>Bestand</th></tr></thead><tbody>'+M.sources.map(s=>{const f=M.figures(s),[l,a,b]=s.load(),late=M.behind(s);return '<tr><th>'+esc(s.name)+'</th><td>'+s.unit+'</td><td>'+n(f.now)+'</td><td>'+n(f.mean)+'</td><td>'+n(f.peak)+'</td><td>'+n(f.sum)+'</td><td>'+l+' '+num(a)+(b?' / '+num(b):'')+(late?' · '+late:'')+'</td></tr>'}).join('')+'</tbody></table>'
 }
 // ---- The game: a bar while it runs, a card with the result afterwards.
 const clockOf=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),stars=n=>'★'.repeat(n)+'☆'.repeat(3-n)
 let best=+(store?.get?.()??0)||0,known=null
 function game(){
  const r=G.result,bar=part('#cockpitShift');box?.classList?.toggle?.('playing',G.on);part('#cockpitPlay').textContent=G.on?'Schicht abbrechen':'Schicht leiten';bar.hidden=!G.on&&!r;if(bar.hidden)return
  if(G.on){const n=G.next;bar.className='';bar.innerHTML='<b>'+clockOf(G.left)+'</b><span>verbleiben</span><b>'+num(G.points)+'</b><span>Punkte</span><p>'+(n?'In '+Math.max(1,Math.ceil(n.s/60))+' min: Auftragslage «'+loads[n.k][0]+'»':'Letzte Welle der Schicht')+'. Öffne Ports, bevor der Rückstand wächst, und schliesse sie danach wieder.</p><small>Besetzter Port −'+String(price.port).replace('.',',')+' je Minute · Rückstand −'+price.late+' je Auftrag und Stunde · Schnelleinsatz −'+price.quick+' · selbst vor Ort beheben kostenlos</small>';return}
  if(known!==r){known=r;if(r.points>best){r.record=true;best=r.points;store?.set?.(best)}}
  bar.className='done';bar.innerHTML='<strong>'+stars(r.stars)+'</strong><b>'+num(r.points)+'</b><span>Punkte · '+(ranks[r.stars-1]?.[1]??'Da liegt mehr drin')+(r.record?' · neuer Bestwert':' · Bestwert '+num(best))+'</span><table>'+r.items.map(([t,n,p])=>'<tr><td>'+t+'</td><td>'+(n%1?n.toFixed(1).replace('.',','):num(n))+'</td><td>'+(p<0?'−':'+')+num(Math.abs(p))+'</td></tr>').join('')+'</table>'
 }
 const press=(l,k)=>l.forEach((e,i)=>e.setAttribute?.('aria-pressed',i===k))
 const me={on:false,fast:1,tiles,study,get busy(){return me.fast>1||plan&&study.busy},
  toggle(on=!me.on){me.on=on;if(box)box.hidden=!on;if(!on)me.fast=1;else me.refresh();return on},
  refresh(){
   shown='';clock=.5;part('#cockpitTime').textContent=stamp(now())+' Uhr';grid.hidden=table||plan;part('#cockpitTable').hidden=!table;part('#cockpitStudy').hidden=!plan;if(table)part('#cockpitTable').innerHTML=list();else if(!plan)for(const q of tiles)draw(q)
   game();press(staff,M.staffed-1);staff.forEach((e,k)=>{if(e.style)e.style.boxShadow=M.hint&&k===M.staffed?'0 0px 0 2px #ffb84d inset':''});press(load,M.load);press(fast,[1,10,30].indexOf(me.fast));press(chance,M.random?1:0);press(view,plan?2:table?1:0)
   for(const {f,e} of faults){const k=f.on?'<b>⚠ '+esc(f.name)+'</b><span>'+f.phase+' · '+Math.max(1,Math.ceil((f.arrive+f.fix-f.age)/60))+' min</span><em>'+(G.on?'Schnelleinsatz, −'+price.quick+' Punkte':'Sofort beheben')+'</em>':'<b>'+esc(f.name)+'</b><span>'+esc(f.what)+'</span>'+(G.on?'':'<em>Auslösen</em>');if(e.k!==k){e.innerHTML=e.k=k;e.className='fault'+(f.on?' on':'')}}
   const log=M.log.slice(0,7).map(l=>'<li class="'+l.tone+'"><time>'+stamp(l.t)+'</time>'+(l.tone==='warn'?'⚠ ':'')+esc(l.text)+'</li>').join('')||'<li>Noch keine Ereignisse</li>';if(me.log!==log)part('#cockpitLog').innerHTML=me.log=log
  },
  // The annex alone runs faster, as far as the computer keeps up.
  step(dt,paused){
   if(!me.on)return;let add=0;if(!paused&&me.fast>1){const t0=performance.now(),want=dt*(me.fast-1);while(add<want-1e-9&&performance.now()-t0<(document.hidden?14:36)){const d=Math.min(.1,want-add);extra(d);add+=d}if(add){M.advance(add,now());G.step(add)}if(!G.on&&G.result&&known!==G.result)me.fast=1}
   if(plan)study.step(dt,document.hidden?8:me.fast>1?8:16);if((clock-=dt)<=0)me.refresh()
  }}
 part('#cockpitPlay').onclick=()=>{if(G.on)G.end(false);else{G.start();me.fast=30;table=plan=false}me.refresh()}
 if(part('#cockpitClose'))part('#cockpitClose').onclick=()=>me.toggle(false)
 return me
}

// ---- One hour as shift leader. The orders come in as planned, faults come as they like. Goods that leave and bins
// that are filled again count, staffed ports, waiting orders and quick repairs cost. Points to compare, six shifts on
// average: 90 without any intervention, 430 with four ports and 410 with six and quick repairs, 470 with two more ports
// for the peak only, 505 if the faults are also repaired on site.
export const hour=3600,waves=[[0,0],[600,2],[2100,1]],price={parcel:1,pallet:8,cage:3,refill:1,port:.5,late:15,quick:5},ranks=[[300,'Schicht im Griff'],[400,'Starke Schicht'],[500,'Schicht des Jahres']]
export class Shift{
 constructor(M){this.M=M;this.on=false;this.result=null}
 // Cartons from the main hall reach the ring only while the hall runs, not in the time lapse. They do not count here.
 count(){const s=k=>this.M.source(k).count();return {parcel:s('ring')-this.M.grid.wall.sorter.stats.big,pallet:s('tours'),cage:s('cages'),refill:this.M.grid.stats.filled}}
 start(seed=1+Math.floor(Math.random()*2147483000)){
  const M=this.M;for(const f of M.active)M.repair(f.key,M.clocks.grid,'Übergabe');M.staff(usual,M.clocks.grid);M.seed=seed;M.random=true;M.due=150+150*M.rand();M.pause=[270,240]
  this.on=true;this.result=null;this.age=0;this.wave=-1;this.port=0;this.late=0;this.quick=0;this.from=this.count();M.log.length=0;M.say(M.clocks.grid,'Schicht übernommen: eine Stunde');this.step(0)
 }
 step(dt){
  if(!this.on)return;const M=this.M;this.age+=dt;this.port+=M.staffed*dt/60;this.late+=M.grid.late*dt/3600;const w=waves.findLastIndex(w=>this.age>=w[0]);if(w!==this.wave){this.wave=w;M.demand(waves[w][1],M.clocks.grid)}
  if(this.age>=hour-1e-6)this.end()
 }
 get left(){return Math.max(0,hour-this.age)}
 get next(){const w=waves.find(w=>w[0]>this.age);return w&&{k:w[1],s:w[0]-this.age}}
 get items(){const n=this.count(),d=k=>n[k]-this.from[k];return [['Pakete sortiert',d('parcel'),d('parcel')*price.parcel],['Paletten im Tourenpuffer',d('pallet'),d('pallet')*price.pallet],['Rollbehälter verladen',d('cage'),d('cage')*price.cage],['Behälter nachgefüllt',d('refill'),d('refill')*price.refill],['Portstunden',this.port/60,-this.port*price.port],['Auftragsstunden im Rückstand',this.late,-this.late*price.late],['Schnelleinsätze',this.quick,-this.quick*price.quick]]}
 get points(){return Math.round(this.items.reduce((n,i)=>n+i[2],0))}
 end(done=true){if(!this.on)return;this.on=false;const M=this.M;M.random=false;M.pause=null;M.demand(1,M.clocks.grid);if(done){const p=this.points;this.result={points:p,items:this.items,stars:ranks.filter(r=>p>=r[0]).length};M.say(M.clocks.grid,'Schicht beendet: '+p+' Punkte')}}
}

// ---- The same curves on the video wall of the control room upstairs.
export function paintWall(canvas,M,[w,h]=[canvas.width,canvas.height]){
 const u=canvas.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,w,h);u.fillStyle='#ffdf00';u.fillRect(0,0,w,8);u.textAlign='left'
 u.font='bold 34px Arial';u.fillText('ANBAU SÜD',26,56);u.font='24px Arial';u.fillStyle='#b0cbd8';u.fillText('Durchsatz je Stunde',262,56);u.textAlign='right';u.font='bold 28px Arial';u.fillStyle='#fff';u.fillText(stamp(M.clocks.grid)+' Uhr',w-26,56);u.textAlign='left'
 const W1=(w-26*2-18*3)/4,H1=206
 M.sources.forEach((s,k)=>{
  const x=26+k%4*(W1+18),y=82+Math.floor(k/4)*(H1+18),f=M.figures(s),bad=M.active.some(a=>a.near===s.key),c=curve(s,M.clocks[s.clock]),X=v=>x+16+v/W*(W1-32),Y=v=>y+98+v/H*92
  u.fillStyle=bad?'#5a1f25':'#1b3546';u.fillRect(x,y,W1,H1);u.font='20px Arial';u.fillStyle='#b0cbd8';u.fillText((bad?'⚠ ':'')+s.name,x+16,y+32);u.font='bold 38px Arial';u.fillStyle='#fff';u.fillText(f.now===null?'–':num(f.now),x+16,y+74)
  u.strokeStyle='#ffffff30';u.lineWidth=1.5;u.beginPath();u.moveTo(x+16,Y(H));u.lineTo(x+W1-16,Y(H));u.stroke();if(c.list.length>1){u.strokeStyle='#ffdf00';u.lineWidth=3.5;u.lineJoin='round';u.beginPath();c.list.forEach((q,i)=>u[i?'lineTo':'moveTo'](X(c.x(q.t)),Y(c.y(q.r))));u.stroke()}
 })
 const l=M.active,late=M.sources.map(s=>M.behind(s)).filter(Boolean),y=h-90;u.fillStyle=l.length?'#b3261e':'#148577';u.fillRect(26,y,w-52,64);u.fillStyle='#fff';u.font='bold 28px Arial';u.fillText(l.length?'⚠ '+l.map(f=>f.name+': '+f.phase).join('   ·   '):[...(late.length?[]:['Keine Störung']),M.staffed+' von '+M.picks.length+' Ports besetzt',...late,...[M.hint].filter(Boolean)].join('   ·   '),46,y+42,w-92)
}
