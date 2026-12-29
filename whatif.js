// Planning game: how many robots does the cube storage need? The same model that runs in the hall is run again
// with other numbers of robots and staffed ports, at full load, a few milliseconds in every picture.
import {AutoStore,TICK,robots} from './autostore.js'
export const fleets=[6,12,18,24,30,36,42],warm=600,span=2400,today=robots
const num=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,"'")
export class Study{
 constructor(){this.rows=new Map();this.job=null}
 row(p){return this.rows.get(p)??[]}
 done(p){return this.row(p).length===fleets.length}
 start(p){if(this.done(p))return;if(this.job?.p===p)return;this.job={p,g:null,n:0,from:0}}
 stop(){this.job=null}
 get share(){const j=this.job;return j?(this.row(j.p).length+j.n*TICK/(warm+span))/fleets.length:0}
 // At most this many milliseconds. True when a point has been added.
 work(ms,clock=()=>performance.now()){
  const end=clock()+ms;let news=false
  while(this.job&&clock()<end){
   const j=this.job,l=this.row(j.p)
   if(!j.g){j.g=new AutoStore({lines:Infinity,fleet:fleets[l.length]});j.g.ports.filter(q=>q.kind==='pick').forEach((q,k)=>q.open=k<j.p);j.n=0;continue}
   for(let k=0;k<20;k++){j.g.step(TICK,null);j.n++;if(j.n===Math.round(warm/TICK))j.from=j.g.stats.delivered}
   if(j.n*TICK>=warm+span-1e-6){this.rows.set(j.p,[...l,{fleet:fleets[l.length],rate:(j.g.stats.delivered-j.from)*3600/span}]);j.g=null;j.n=0;news=true;if(this.done(j.p))this.job=null}
  }
  return news
 }
 // What the curve says, once it is complete. One run scatters by a few per cent, so near the top is good enough.
 verdict(p){
  if(!this.done(p))return null;const l=this.row(p),top=Math.max(...l.map(q=>q.rate)),enough=l.find(q=>q.rate>=.93*top),now=l.find(q=>q.fleet===today)
  return {top,enough:enough.fleet,now:now.rate,limit:enough.fleet===fleets.at(-1)?'robots':'ports'}
 }
 words(p){
  const v=this.verdict(p);if(!v)return '';const ports=p===1?'einem Port':p+' Ports'
  return 'Mit '+ports+' '+(v.limit==='robots'?'steigt die Leistung bis '+v.enough+' Roboter. Hier fehlen eher Roboter als Ports.':'genügen etwa '+v.enough+' Roboter. Mehr bringen kaum etwas, denn die Ports sind ausgelastet.')+' Die gebaute Anlage mit '+today+' Robotern schafft '+num(v.now)+' Behälter je Stunde.'
 }
}
export function buildStudy({document,box,ports,blocked}){
 const M=new Study(),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 let chosen=ports,at=null
 const head=make('div','ask'),title=make('h3','','Wie viele Roboter braucht der AutoStore?'),seg=make('div','seg'),go=make('button','go'),plot=make('div','plan'),grid=make('table'),say=make('p'),note=make('small','','Volllast, je Punkt 40 simulierte Minuten nach 10 Minuten Anlauf. Einzelne Läufe streuen um einige Prozent. Im Dauerbetrieb sind es rund 5 % weniger, weil die Roboter zwischendurch laden.')
 const keys=Array.from({length:ports},(_,k)=>{const e=make('button','',String(k+1));e.type='button';e.setAttribute?.('aria-label',(k+1)+' besetzte Ports');e.onclick=()=>{chosen=k+1;at=null;if(M.job)M.start(chosen);draw()};seg.append?.(e);return e})
 go.type='button';go.onclick=()=>{if(M.job)M.stop();else M.start(chosen);draw()}
 head.append?.(title,make('span','','Besetzte Ports'),seg,go);box?.append?.(head,plot,say,grid,note)
 plot.onpointermove=v=>{const r=plot.getBoundingClientRect();at=v.clientX-r.left;draw()};plot.onpointerleave=()=>{at=null;draw()}
 function draw(){
  const w=Math.max(280,plot.clientWidth||720),h=250,L=44,R=62,B=34,T=14,all=[...M.rows.values()].flat(),raw=Math.max(400,...all.map(q=>q.rate)),top=Math.ceil(raw*1.05/200)*200
  const X=f=>L+(f-fleets[0])/(fleets.at(-1)-fleets[0])*(w-L-R),Y=r=>h-B-r/top*(h-B-T),line=l=>l.map((q,i)=>(i?'L':'M')+X(q.fleet).toFixed(1)+' '+Y(q.rate).toFixed(1)).join('')
  let s='';for(let v=0;v<=top;v+=top>800?400:200)s+='<line class="'+(v?'grid':'base')+'" x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="'+(L-7)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+num(v)+'</text>'
  for(const f of fleets)s+='<text x="'+X(f)+'" y="'+(h-B+17)+'" text-anchor="middle"'+(f===today?' class="now"':'')+'>'+f+'</text>'
  s+='<line class="today" x1="'+X(today)+'" x2="'+X(today)+'" y1="'+T+'" y2="'+(h-B)+'"/><text class="now" x="'+(X(today)+5)+'" y="'+(T+8)+'">gebaut</text><text x="'+(L+(w-L-R)/2)+'" y="'+(h-2)+'" text-anchor="middle">Roboter</text>'
  // Finished curves of other numbers of ports stay as a comparison; their names keep apart.
  const ends=[...M.rows].filter(([,l])=>l.length>1).map(([p,l])=>({p,l,y:Y(l.at(-1).rate)})).sort((a,b)=>a.y-b.y);for(let k=1;k<ends.length;k++)ends[k].y=Math.max(ends[k].y,ends[k-1].y+13)
  for(const {p,l,y} of ends.sort((a,b)=>(a.p===chosen)-(b.p===chosen))){const own=p===chosen;s+='<path class="'+(own?'curve':'other')+'" d="'+line(l)+'"/><text class="'+(own?'own':'')+'" x="'+(X(l.at(-1).fleet)+8)+'" y="'+(y+4)+'">'+p+(p===1?' Port':' Ports')+'</text>'}
  const l=M.row(chosen);for(const q of l)s+='<circle cx="'+X(q.fleet)+'" cy="'+Y(q.rate)+'" r="4"/>'
  if(at!==null&&l.length){const q=l.reduce((a,b)=>Math.abs(X(b.fleet)-at)<Math.abs(X(a.fleet)-at)?b:a),right=X(q.fleet)>w*.6;s+='<circle class="pin" cx="'+X(q.fleet)+'" cy="'+Y(q.rate)+'" r="6"/><text class="tip" x="'+(X(q.fleet)+(right?-10:10))+'" y="'+Math.max(T+10,Y(q.rate)-(right?12:-24))+'" text-anchor="'+(right?'end':'start')+'">'+q.fleet+' Roboter: '+num(q.rate)+' je Stunde</text>'}
  plot.innerHTML='<b>Behälter je Stunde</b><svg width="'+w+'" height="'+h+'" role="img" aria-label="'+(l.map(q=>q.fleet+' Roboter '+num(q.rate)+' Behälter je Stunde').join(', ')||'Noch keine Werte')+'">'+s+'</svg>'
  const rows=[...M.rows].filter(([,l])=>l.length).sort((a,b)=>a[0]-b[0]);grid.hidden=!rows.length
  const cells='<thead><tr><th>Behälter je Stunde</th>'+fleets.map(f=>'<th'+(f===today?' class="now"':'')+'>'+f+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([p,l])=>'<tr'+(p===chosen?' class="now"':'')+'><th>'+p+(p===1?' Port':' Ports')+'</th>'+fleets.map((f,k)=>'<td>'+(l[k]?num(l[k].rate):'–')+'</td>').join('')+'</tr>').join('')+'</tbody>';if(grid.was!==cells)grid.innerHTML=grid.was=cells
  keys.forEach((e,k)=>e.setAttribute?.('aria-pressed',k+1===chosen));const stop=blocked?.()
  go.disabled=!!stop&&!M.job;go.textContent=M.job?'Anhalten · '+Math.round(M.share*100)+' %':M.done(chosen)?'Berechnet':'Durchrechnen';go.hidden=M.done(chosen)&&!M.job
  say.textContent=stop?'Während der Schicht rechnet das Planspiel nicht.':M.words(chosen)||(M.job?'Der Computer rechnet die Anlage mit '+(fleets[M.row(M.job.p).length]??today)+' Robotern durch.':'Wähle die Zahl der Ports und rechne die Anlage mit 6 bis 42 Robotern durch.')
 }
 let beat=0
 return {study:M,draw,get busy(){return !!M.job},step(dt,ms=14){if(blocked?.())M.stop();if(M.job&&M.work(ms)||(beat+=dt)>.4){beat=0;draw()}}}
}
