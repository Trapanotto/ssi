// Layer "Materialfluss" of the plan: the four streams as lines, the wider the more goods pass, with arrows, numbers and
// rates, and the key beside the plan. All of it comes from streams.js. Painted once per size, afterwards only copied.
import {streams,widthOf} from './streams.js'
import {hall} from './plan.js'

export const ground='#101a25',back=.8,font=5
// A way with rounded corners as points [x,z,metres so far].
export function trace(at,r=1.7){
 const out=[[...at[0],0]],add=(x,z)=>{const p=out.at(-1),d=Math.hypot(x-p[0],z-p[1]);if(d>.001)out.push([x,z,p[2]+d])}
 for(let i=1;i<at.length;i++){
  const a=at[i-1],b=at[i],c=at[i+1];if(!c){add(...b);break}
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.min(r,l/2,m/2)
  for(let j=0;j<=4;j++){const u=j/4,v=1-u,p=q=>b[q]+(a[q]-b[q])*k/l*v*v+(c[q]-b[q])*k/m*u*u;add(p(0),p(1))}
 }
 return out
}
export const partAt=(w,u)=>Array.isArray(w.part)?w.part[0]+(w.part[1]-w.part[0])*u:w.part??0
// Where the arrows sit: one in the middle of a short way, one every 26 m on a long one.
export function arrows(w){
 const p=trace(w.at),long=p.at(-1)[2],n=long<7||w.mute?0:w.back||partAt(w,.5)<.2?Math.ceil(long/70):Math.max(1,Math.round(long/26))
 return Array.from({length:n},(_,i)=>{const s=long*(i+.5)/n,k=p.findIndex(q=>q[2]>=s),a=p[k-1],b=p[k],u=(s-a[2])/(b[2]-a[2]);return {x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,a:Math.atan2(b[1]-a[1],b[0]-a[0]),part:partAt(w,s/long)}})
}
// Rows of text on the plan: the number of the stream, then the gate and the rate. measure(text,bold) in metres.
export function labels(measure){
 return streams.flatMap(s=>s.labels.map(l=>{
  const [n,unit]=s.rates[l.rate],rate=n+' '+unit,a=l.gate?measure(l.gate,true)+1.8:0,w=a+measure(rate,false)+1.6,r=3,side=l.side??0,long=w+2*r+1.2
  const left=side<0?l.at[0]-long:side>0?l.at[0]:l.at[0]-long/2,x=side<0?left:left+2*r+1.2
  return {s,gate:l.gate,rate,r,z:l.at[1],dot:side<0?left+long-r:left+r,box:[x,l.at[1]-font*.68,w,font*1.36],text:x+.8,next:x+.8+a}
 }))
}
// size: 'small' beside the picture, 'plan' opened, 'large' opened on a small screen: numbers only, the key has the rates.
export function drawStreams(c,size='plan'){
 const thin=size==='small',broad=w=>thin?Math.max(2.4,w*1.35):w
 c.lineJoin='round';c.lineCap='round'
 for(const s of streams){
  c.fillStyle=s.colour+'2b';for(const [x0,z0,x1,z1] of s.area)c.fillRect(x0,z0,x1-x0,z1-z0)
  // First the dark edge of all ways of a stream, then their colour: junctions stay open.
  for(const edge of [thin?1.2:.9,0])for(const w of s.ways){
   if(w.back&&thin)continue;const p=trace(w.at),long=p.at(-1)[2],even=!Array.isArray(w.part)
   c.strokeStyle=edge?ground:s.colour;c.setLineDash(w.back&&!edge?[2.2,1.9]:[])
   for(let i=1,n=p.length;i<n;i++){
    const a=p[i-1],b=p[i],parts=even?1:Math.ceil((b[2]-a[2])/5)
    if(even){if(i===1){c.lineWidth=(w.back?back:broad(widthOf(s,w.part)))+edge;c.beginPath();c.moveTo(a[0],a[1])}c.lineTo(b[0],b[1]);if(i===n-1)c.stroke();continue}
    for(let k=0;k<parts;k++){const q=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];c.lineWidth=broad(widthOf(s,partAt(w,(a[2]+(b[2]-a[2])*(k+.5)/parts)/long)))+edge;c.beginPath();c.moveTo(...q(k/parts));c.lineTo(...q((k+1)/parts));c.stroke()}
   }
  }
  c.setLineDash([])
 }
 if(thin)return
 for(const s of streams)for(const w of s.ways)for(const q of arrows(w)){
  const h=w.back?1.5:1.15+.62*widthOf(s,q.part);c.save();c.translate(q.x,q.z);c.rotate(q.a);c.beginPath();c.moveTo(1.25*h,0);c.lineTo(-.85*h,h);c.lineTo(-.85*h,-h);c.closePath()
  c.lineWidth=.9;c.strokeStyle=ground;c.stroke();c.fillStyle=s.colour;c.fill();c.restore()
 }
 const disc=(s,x,z,r)=>{c.beginPath();c.arc(x,z,r,0,7);c.fillStyle=s.colour;c.fill();c.lineWidth=.6;c.strokeStyle=ground;c.stroke();c.fillStyle='#0b1218';c.font='bold '+r*1.5+'px Arial';c.textAlign='center';c.fillText(s.no,x,z+r*.53)}
 const bold='bold '+font+'px Arial',plain=font+'px Arial'
 if(size==='plan')for(const l of labels((t,b)=>{c.font=b?bold:plain;return c.measureText(t).width})){
  c.fillStyle='#0c151ee6';c.fillRect(...l.box);c.textAlign='left';c.fillStyle='#fff'
  if(l.gate){c.font=bold;c.fillText(l.gate,l.text,l.z+font*.35)}
  c.font=plain;c.fillText(l.rate,l.next,l.z+font*.35);disc(l.s,l.dot,l.z,l.r)
 }
 for(const s of streams){
  const [x,z]=s.mark,r=size==='large'?9:5;disc(s,x,z,r)
  if(size==='plan'){c.font=bold;const w=c.measureText(s.store).width;c.fillStyle='#0c151ee6';c.fillRect(x-w/2-1.2,z+r+1,w+2.4,font*1.36);c.fillStyle='#fff';c.fillText(s.store,x,z+r+1+font*1.03)}
 }
 if(size==='plan'){
  // How wide is how much: three sample lines in the free corner, and the line of what goes back.
  c.textAlign='left';c.font=plain;c.fillStyle='#c9d5de';c.fillText('Strichbreite nach Warenvolumen',86,hall.from+6)
  ;[100,50,10,0].forEach((v,i)=>{const z=hall.from+15+8*i;c.strokeStyle='#c9d5de';c.lineCap='butt';c.lineWidth=v?widthOf({volume:v},1):back;c.setLineDash(v?[]:[2.2,1.9]);c.beginPath();c.moveTo(86,z);c.lineTo(104,z);c.stroke();c.setLineDash([]);c.fillText(v?v+' m³/h':'Leergut und Rücklauf',108,z+font*.35)})
 }
}
// The layer as a picture of its own, painted again only when the size changes.
export function streamSheet(document,scale){
 let sheet=null,was=''
 return (map,size)=>{
  if(size!==was){
   was=size;sheet??=document.createElement('canvas');sheet.width=1280;sheet.height=1008;const c=sheet.getContext('2d')
   c.scale(2,2);c.translate(320,252);c.scale(scale,scale);c.translate(0,-hall.mid);drawStreams(c,size)
  }
  map.save();map.setTransform(1,0,0,1,0,0);map.drawImage(sheet,0,0);map.restore()
 }
}
// The key: number, store and why the goods lie there, then the stations to visit.
export function streamKey({document,box,visit}){
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
 for(const s of streams){
  const a=el('article'),h=el('h3'),p=el('p'),n=el('b',String(s.no));n.style.background=s.colour
  h.append(n,el('span',s.name),el('em',s.lead.map(k=>s.rates[k].join(' ')).join(' · ')))
  const stops=[...(s.gates.in.length?[[span(s.gates.in)]]:[]),...s.stations.filter(q=>!/^Versand|^Wareneingang/.test(q[0])),[span(s.gates.out)]]
  stops.forEach(([name,j],i)=>{if(i)p.append(' → ');const b=el(j===undefined?'span':'button',name);if(j!==undefined)b.onclick=()=>visit(j);p.append(b)})
  a.append(h,el('p',s.role),p);box.append(a)
 }
}
// "WE 01–06" for gates in a row, "WA 08, 10" otherwise.
export function span(gates){
 const [kind]=gates[0].split(' '),n=gates.map(g=>+g.split(' ')[1]),two=v=>String(v).padStart(2,'0')
 return kind+' '+(n.length>2&&n.every((v,i)=>!i||v===n[i-1]+1)?two(n[0])+'–'+two(n.at(-1)):n.map(two).join('/'))
}
