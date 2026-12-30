// The south annex, 160 x 40 m: fire wall with two gates, closed docks, lanes and the areas
// kept free for the trades that follow. grundriss-anbau.svg shows the finished layout.
import {fireWall,hatch,wallHatch,hall} from './plan.js'
const PI=Math.PI,sides=[-1,1]
// Docks of the annex: side, z, label. All of them are in use: WE 18 and WE 19 in channel.js, WE 20 in empties.js, WA 14 and WA 15 in sorter.js, WA 16 in tours.js.
export const annexDocks=[[-1,75,'WE   18',true],[-1,85,'WE   19',true],[-1,95,'WE   20',true],[1,75,'WA   14',true],[1,85,'WA   15',true],[1,95,'WA   16',true]]
// Reserved areas: name, what is planned, x, z, width, depth.
export const reserved=[]

export function buildSouth(api){
 const {box,tube,glow,group,sign,logoPlate,line,solid,shadow,post,texture,plane,range,still,round,K,D,W,S,Y,B,red}=api
 const F=fireWall,z=F.z,H=20,grey=0x59636b,pale=0xd2d4d1
 // ---- Fire wall: concrete panels up to the roof, gates with a lintel and a sliding fire door.
 still(true)
 let x=-79.9
 for(const [a,b] of [...F.gates,[79.9,79.9]]){
  const w=a-x,c=(a+x)/2
  const own=[wallHatch,hatch].filter(h=>h.x[0]>x&&h.x[1]<a),ends=[x,...own.flatMap(h=>h.x),a]
  for(const [p,q,u,v] of ends.slice(1).flatMap((e,k)=>k%2?[[ends[k],e,0,own[k>>1].y[0]],[ends[k],e,own[k>>1].y[1],H]]:[[ends[k],e,0,H]]))box((p+q)/2,(u+v)/2,z,q-p,v-u,.30,pale)
  solid(c,z,w,.36)
  for(const s of sides){box(c,.14,z+s*.158,w,.28,.02,0x6f777a);box(c,1.02,z+s*.156,w,.06,.012,0x9aa1a3)}
  // Joints of the panels, 6 x 2.5 m.
  for(const s of sides){for(let y=2.5;y<H;y+=2.5)box(c,y,z+s*.151,w,.022,.004,0xa3a7a5);for(let k=Math.ceil((x+.2)/6)*6;k<a;k+=6)box(k,H/2,z+s*.151,.022,H,.004,0xa3a7a5)}
  x=b
 }
 for(const [a,b] of F.gates){const c=(a+b)/2,w=b-a;box(c,(H+F.high)/2,z,w,H-F.high,.30,pale);for(const s of sides)box(c,F.high+.17,z+s*.156,w+.3,.34,.02,grey)}
 still(false)
 for(const [a,b] of F.gates){
  const c=(a+b)/2,w=b-a,m=F.high
  for(const e of sides){const q=e<0?a:b
   box(q-e*.03,m/2,z,.10,m,.42,grey);for(const s of sides){post(q+e*.42,z+s*.62);for(let j=0;j<7;j++)box(q-e*.03,.18+j*.28,z+s*.213,.10,.14,.006,j%2?K:Y)}}
  // The door waits open on its rail beside the gate, on the annex side.
  const door=b+w/2+.55,rail=(a+b)/2+w/2+.5
  box(rail,m+.30,z+.30,2*w+1.2,.12,.10,D);box(door,m/2+.04,z+.27,w+.3,m+.1,.10,0xb9bfc0);solid(door,z+.27,w+.3,.2)
  for(let k=1;k<4;k++)box(door-w/2+k*w/4,m/2+.04,z+.324,.014,m,.006,0x8d9496)
  for(const e of sides)tube(door+e*w*.35,m+.26,z+.30,.13,.05,.13,S,undefined,0,PI/2)
  sign('BRANDSCHUTZTOR  ·  Schliessbereich freihalten',door,1.75,z+.332,Math.min(w,2.6),.20,undefined,0,'#c8231c','#ffffff')
  tube(a-.24,m+.45,z+.30,.15,.42,.15,red)
  for(const s of sides){glow(c,m+.40,z+s*.175,.5,.05,.012,0xffe9b8);sign(s>0?'HALLE A':'ANBAU SÜD',c,m+.98,z+s*.17,Math.min(3.2,w),.62,undefined,s>0?0:PI,'#274f78','#ffffff')}
  for(let k=0;k<Math.floor(w/.6);k++)line(a+.3+k*.6,z,.30,1.7,k%2?W:Y)
 }
 for(const [q,s] of [[-9,-1],[-4,1]])sign('BRANDABSCHNITT '+(s<0?'1':'2'),q,11.2,z+s*.17,7,.9,undefined,s>0?0:PI,'#d2d4d1','#8f2b22')

 // ---- Docks, closed and secured.
 for(const [s,q,label,open] of annexDocks){
  const x=79.55*s
  if(!open)box(x,2.356,q,.447,4.715,4.821,D)
  if(!open)for(let k=0;k<13;k++){box(x-.245*s,.18+k*.341,q,.085,.326,4.223,0xa5abad);if(k===5)for(const m of [-1,0,1]){box(x-.304*s,1.89,q+1.263*m,.075,.318,1.112,D);box(x-.348*s,1.89,q+1.263*m,.032,.267,1.035,0x87b1c7)}}
  if(!open)box(s*78.365,.012,q,1.71,.022,3.168,B);box(x-s*.522,5.352,q,.124,.991,2.692,D);sign(label,x-s*.589,5.352,q,2.544,.835,undefined,-s*PI/2,'#252b33','white')
  for(const e of sides){post(s*78.46,q+e*2.365);line(s*75.4,q+e*2.21,6.4,.083)}
  if(!open)box(s*79.07,1.33,q+2.71,.35,.521,.275,K);if(!open)for(let k=0;k<3;k++)box(s*78.891,1.199+k*.143,q+2.71,.035,.068,.068,k===2?red:Y)
  solid(s*79.4,q,.9,4.9)
  if(!open)sign(/WA   1[45]/.test(label)?'Verladung folgt':'Noch nicht in Betrieb',x-s*.352,2.62,q,1.5,.20,undefined,-s*PI/2,'#ffd400','#15191f')
  // Outside: frame, shutter, rubber buffers and the number.
  const o=s*80.36;if(!open)box(o,1.95,q,.14,3.9,3.6,0x3c474d);if(!open)for(let k=0;k<11;k++)box(o+s*.08,.22+k*.33,q,.04,.31,3.1,0xc3c8c9);for(const e of sides)box(o+s*.16,-.18,q+e*1.25,.24,.55,.26,K)
  if(s>0)sign(label.replace(/ +/,' '),o+s*.09,4.35,q,1.7,.62,undefined,s*PI/2,'#252b33','#ffffff')
 }
 // ---- Lanes, foot ways and the areas that stay free.
 for(const [a,b,to] of [[-62,-58,82.8],[28.5,31.5,88.2]]){for(const q of [a,b])line(q,(z+1+to)/2,.12,to-z-1);for(let k=z+6;k<to-3;k+=9)sign('↑',(a+b)/2,.012,k,.85,.89,undefined,0,'transparent','#ffffff',-PI/2)}
 for(const [x0,x1,q,w] of [[-57,-8.5,64.98,1.45],[-79.4,79.4,102.85,1.6]]){line((x0+x1)/2,q,x1-x0,w,0x477774);for(const e of sides)line((x0+x1)/2,q+e*(w/2+.04),x1-x0,.08,W)}
 range(150)
 for(const a of reserved){
  const cx=a.x+a.w/2,cz=a.z+a.d/2
  // Dashed outline, corner angles, the name on the floor and a notice at the edge.
  for(const e of sides){for(let k=.6;k<a.w-.6;k+=1.6)line(a.x+k+.4,cz+e*a.d/2,.8,.12,W);for(let k=.6;k<a.d-.6;k+=1.6)line(cx+e*a.w/2,a.z+k+.4,.12,.8,W);for(const f of sides){line(cx+e*(a.w/2-.45),cz+f*a.d/2,.9,.12);line(cx+e*a.w/2,cz+f*(a.d/2-.45),.12,.9)}}
  const big=Math.min(12,a.w*.62);sign(a.name,cx,.012,cz-.4,big,big*.105,undefined,0,'transparent','#ffffff',-PI/2)
  sign('Reserviert  ·  '+a.text,cx,.012,cz+big*.075+.3,big*.8,big*.045,undefined,0,'transparent','#ffd400',-PI/2)
 }
 range(300)
 // ---- One board per gate explains what comes.
 const plan=texture(1024,640,(u,w,h)=>{
  u.fillStyle='#f4f5f2';u.fillRect(0,0,w,h);u.fillStyle='#274f78';u.fillRect(0,0,w,92);u.fillStyle='#fff';u.font='bold 46px Arial';u.fillText('ANBAU SÜD  ·  160 × 40 m',30,62)
  const k=5.9,X=v=>512+v*k,Z=v=>140+(v-z)*k
  u.fillStyle='#fff';u.fillRect(X(-80),Z(z),160*k,40*k);u.strokeStyle='#26323d';u.lineWidth=5;u.strokeRect(X(-80),Z(z),160*k,40*k)
  u.textAlign='center';u.textBaseline='middle'
  const field=(a,c,built)=>{u.fillStyle=c;u.globalAlpha=built?1:.35;u.fillRect(X(a.x),Z(a.z),a.w*k,a.d*k);u.globalAlpha=1;u.fillStyle=built?'#fff':'#1c2328';u.font='bold '+(built?26:15)+'px Arial';u.fillText(a.name,X(a.x+a.w/2),Z(a.z+a.d/2),a.w*k-8)}
  ;reserved.forEach(a=>field(a,'#6f45a0'));field({name:'KANALLAGER',x:-53.3,z:66.5,w:22.6,d:17.6},'#a86a10',true);field({name:'CASE PICKING',x:-54.2,z:90.1,w:25.6,d:9.1},'#5d3a8c',true);field({name:'LEERGUT',x:-78,z:91,w:18.6,d:8.2},'#2f6b4a',true);field({name:'AUTOSTORE',x:-7,z:66,w:33.84,d:19.2},'#c8374d',true);field({name:'WAND',x:-15.2,z:66.5,w:7.4,d:19.9},'#148577',true);field({name:'LINIE 5',x:-26.4,z:66.5,w:10.8,d:20.8},'#0f6a5f',true);field({name:'SORTER',x:32.4,z:66,w:39.2,d:16},'#2b63b0',true);field({name:'BEHÄLTER',x:-27.4,z:92.6,w:50,d:8.6},'#b0561a',true);field({name:'TOUREN',x:33.6,z:90.2,w:27.2,d:10.4},'#6f45a0',true)
  u.textAlign='left';u.fillStyle='#1c2328';u.font='bold 25px Arial';u.fillText('In Betrieb: alle Gewerke und alle sechs Tore',34,440);u.font='28px Arial'
  ;['Kanallager und Depalettierer speisen die Behältertechnik.','WA 14 und WA 15 verladen Pakete in Rollbehältern.','WA 16 verlädt ganze Touren auf Paletten.','WE 20 nimmt die leeren Behälter der Filialen zurück.'].forEach((t,i)=>u.fillText(t,34,490+i*42))
 })
 for(const [bx,bz,a] of [[-56.4,67.6,-PI/2],[32.4,86.2,-PI/2]]){
  const g=group(bx,0,bz);g.rotation.y=a
  for(const e of sides){tube(e*1.0,1.05,0,.06,2.1,.06,grey,g);tube(e*1.0,.02,0,.42,.04,.42,D,g)}
  box(0,1.62,0,2.5,1.58,.05,grey,g,0,round);for(const e of sides)plane(plan,0,1.62,e*.029,2.42,1.51,g,e>0?0:PI)
  solid(bx,bz,.4,2.5);shadow(bx,bz,1.2,3)
 }
 sign('ANBAU SÜD',0,11.6,hall.to-.29,14,1.9,undefined,PI,'#274f78','#ffffff')
}
