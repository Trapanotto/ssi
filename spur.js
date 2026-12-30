// The spur from the main hall to the cross-belt sorter. A quarter of the cartons of packing line 1 leaves the collecting
// line at southX, goes through the fire wall and joins the belt over the hall in front of the ring. Behind that point they
// are parcels like those of packing line 5: ring, chute, roll cage, WA 14 and WA 15.
//
// The hall says when a carton comes past (transfer.js), here every carton has a place on a belt. The label reader in front
// of the outlet decides: only if there will be a waiting place for the next one, it is taken over. All others stay on their
// way to WA 09 and WA 11. If the belt at the wall is taken, the cartons wait one behind the other, and then both belts go
// in turn. Distances, accelerations and the tours of the orders are assumptions for the demo.
import {southOf,southX,speed,lines,H} from './flow.js'
import {Transfer} from './transfer.js'
import {full,lineX,wallZ,highY,gap,wider,heightAt as beltAt} from './packline.js'
import {tours} from './sorter.js'
import {fireWall,hatch} from './plan.js'
// Length of the way, and the place on the belt of line 5 that it leads to.
export const fromZ=47.8,long=wallZ-fromZ,joinS=full.corners[2]+southX-lineX
// Waiting places. The first one lies between the fire wall and the belt, the second in front of the shutter: nobody ever
// stops where it closes. In front of the outlet enough room is left for those that go past.
export const places=[16.65,...Array.from({length:20},(_,k)=>15.6-.75*k)],apart=.5
// The label reader stands so far ahead of the outlet, in seconds. The first place is left without a stop from 'look' on.
export const notice=6,look=places[0]-.75,readX=southX-notice*speed
// Between these two places the rollers end for the blade of the shutter. Behind it the way leads down to the belt.
export const gapZ=[63.69,63.79],heightAt=s=>H-(H-highY)*Math.max(0,Math.min(1,(s+fromZ-gapZ[1])/(wallZ-.35-gapZ[1])))
// The tour follows from the number of the order. The step of the golden section spreads all shares evenly.
const total=tours.reduce((n,t)=>n+t.weight,0)
export function tourOf(o){let u=(3*Math.floor(o.n/8)+Math.floor(o.i/lines))*.6180339887%1;u=(u+1)%1*total;for(const t of tours)if((u-=t.weight)<0)return t.k;return 0}

export class Spur{
 constructor(tick,line,kept){
  this.tick=tick;this.line=line;this.cartons=[];this.passed=true;this.stats={come:0,refused:0,merged:0,back:0,most:0}
  this.transfer=new Transfer({lanes:[0,4,8],passes:o=>o.sortAt-(62-southX)/speed,takes:o=>southOf(o.i,o.slot),kept})
 }
 // Once in every picture, t is the time of the hall and rest the part of the next step that has already passed. A picture
 // shows the plant one step late, with this the carton goes on exactly where the hall leaves off.
 feed(t,rest=0){
  const T=this.transfer;if(t<T.time)this.back(t)
  for(const o of T.step(t))this.enter(o,t-o.due+this.tick-rest)
  let n=this.cartons.length
  for(const o of T.coming(notice)){if(!T.sure.has(o.id)&&n>=places.length){T.refuse(o);this.stats.refused++;continue}T.accept(o);n++}
  this.stats.most=Math.max(this.stats.most,n)
 }
 enter(o,late){
  const c={id:o.id,order:o.id,o,due:o.due,big:true,tour:tourOf(o),items:[{sku:{id:o.article},n:o.count}],claim:null,shut:true,s:0,v:speed},to=this.goal(this.cartons.length)
  const n=Math.floor(late/this.tick+1e-6);this.move(c,to,late-n*this.tick);c.s0=c.s-speed*this.tick;for(let k=0;k<n;k++){c.s0=c.s;this.move(c,to,this.tick)}
  this.cartons.push(c);this.stats.come++
 }
 // The clock of the hall was put back: there these cartons are still on their way.
 back(t){const n=this.cartons.length;this.cartons=this.cartons.filter(c=>c.due<=t);this.stats.back+=n-this.cartons.length;if(!this.cartons[0]?.go)this.line.gates.delete(joinS)}
 goal(k){const c=this.cartons[k-1];return Math.min(places[Math.min(k,places.length-1)],c?c.s-apart:Infinity)}
 move(c,to,dt){const d=to-c.s;c.v=d<=0?0:Math.min(speed,Math.sqrt(3*d),c.v+1.5*dt);c.s+=Math.min(Math.max(0,d),c.v*dt);if(d>0&&to-c.s<1e-4)c.s=to}
 // The first one closes the belt behind the last parcel that could not stop in time any more, and goes when that one is out
 // of the way. After it, somebody from the other belt has a turn if anybody is close.
 join(){
  const L=this.line,near=(a,b,f=()=>true)=>L.parcels.some(p=>p.s>joinS+a&&p.s<joinS+b&&f(p)),c=this.cartons[0]
  if(L.parcels.some(p=>p.s0<joinS&&p.s>=joinS))this.passed=true
  if(!c||c.go||c.s<look||L.halt)return
  if(!L.gates.has(joinS)){if(!this.passed&&near(-2.5,0)||near(-1.15,-.655,p=>p.v>0))return;L.gates.add(joinS)}
  if(!near(-.655,gap+2*wider))c.go=true
 }
 step(){
  this.join();this.cartons.forEach((c,k)=>{c.s0=c.s;this.move(c,c.go?long:this.goal(k),this.tick)})
  const c=this.cartons[0],L=this.line;if(!c?.go||c.s<long)return
  const k=L.parcels.findIndex(p=>p.s<joinS);this.cartons.shift();L.parcels.splice(k<0?L.parcels.length:k,0,Object.assign(c,{s:joinS,s0:joinS,v:0,go:false}));L.gates.delete(joinS);this.passed=false;this.stats.merged++
 }
}

// ---- Drawing. The two beds of rollers and the transfer at the outlet are laid in warehouse.js with all the other lines.
// Opening in the fire wall for a belt at the height 'belt', with its shutter.
export function shutter(api,{x:[l,r],y:[low,top]},belt){
 const {box,tube,sign,round,cube,K,D,W,S,Y,red}=api,PI=Math.PI,sides=[-1,1],grey=0x59636b,pale=0xb9bfc0,x=(l+r)/2,z=fireWall.z,mid=(low+top)/2
 // Frame of steel, on both faces a wider edge.
 for(const [u,v,w,h] of [[l+.02,mid,.04,top-low],[r-.02,mid,.04,top-low],[x,low+.02,r-l,.04],[x,top-.02,r-l,.04]])box(u,v,z,w,h,.33,grey)
 for(const s of sides)for(const [u,v,w,h] of [[l-.05,mid,.12,top-low+.22],[r+.05,mid,.12,top-low+.22],[x,low-.05,r-l,.12],[x,top+.05,r-l,.12]])box(u,v,z+s*.165,w,h,.03,grey)
 // Shutter on the side of the hall. It hangs open on a magnet and falls between the two beds when the fire alarm goes.
 const at=(gapZ[0]+gapZ[1])/2,h=top-low+.20,open=top+.14+h/2
 for(const s of sides){box(x+s*.70,low+.90,at+.03,.07,2.30,.14,D);box(x+s*.70,low-.21,at+.03,.13,.05,.17,grey)}
 box(x,open,at,1.32,h,.06,pale);for(let k=1;k<4;k++)box(x-.66+k*.33,open,at-.032,.012,h,.006,0x8d9496);for(let k=0;k<11;k++)box(x-.60+k*.12,open-h/2+.05,at-.033,.12,.09,.006,k%2?K:Y)
 box(x,low+2.09,at+.03,1.54,.10,.16,D);box(x-.30,low+2.21,at+.03,.34,.16,.15,grey,undefined,0,round);tube(x+.34,low+2.20,at+.03,.10,.13,.10,S);tube(x+.86,low+1.65,at+.06,.11,.42,.11,red);tube(x+1.02,low+2.45,z-.18,.13,.05,.13,W,undefined,0,PI/2)
 sign('BRANDSCHUTZSCHIEBER  ·  Schliessbereich freihalten',x,open+.12,at-.034,1.20,.15,undefined,PI,'#c8231c','#ffffff')
 for(const e of gapZ)tube(x,belt-.02,e+(e<at?-.022:.022),.04,.87,.04,S,undefined,PI/2)
}
export function buildSpur(api){
 const {M,bigs,box,tube,glow,sign,range,round,cube,K,D,W,S,Y,red}=api,PI=Math.PI,sides=[-1,1],grey=0x59636b,pale=0xb9bfc0,x=southX,z=fireWall.z,[low,top]=hatch.y
 shutter(api,hatch,H)
 // Where the cartons go and where they come from: at the outlet, above the shutter and on the wall of the annex.
 for(const s of sides)box(x+s*.53,H+.47,48.55,.045,1.24,.045,S);for(const s of sides)sign('QUERGURTSORTER  ·  WA 14 / 15',x,H+.95,48.55+s*.026,1.9,.27,undefined,s>0?0:PI,'#274f78','#ffffff')
 box(x,H+.95,48.55,1.9,.27,.04,D);sign('ZUM QUERGURTSORTER',x,low+2.62,z-.172,1.9,.27,undefined,PI,'#274f78','#ffffff');sign('KARTONS AUS HALLE A',x,top+.40,z+.172,1.9,.27,undefined,0,'#274f78','#ffffff')
 // Two arms on the wall carry the last bed, two beams between the brackets of the belt the transfer. Nothing stands on the floor.
 for(const s of sides){box(x+s*.36,H-.21,z+.42,.05,.08,.54,grey);box(x+s*.36,H-.34,z+.40,.04,.04,.52,grey,undefined,0,cube,undefined,-.46);box(x+.60,highY-.17,wallZ+s*.20,3.26,.10,.05,grey)}
 // Right-angled transfer in the belt of line 5: rollers for its own way, between them lifted belts for the way across.
 box(x,highY-.115,wallZ,.95,.03,.68,D);for(const s of sides){box(x+s*.4655,highY-.045,wallZ,.029,.08,.60,D);box(x,highY-.045-(s<0?.045:0),wallZ+s*.315,.96,s<0?.09:.15,.045,S)}
 box(x,highY+.15,wallZ+.315,.96,.03,.02,S);for(const s of sides)box(x+s*.42,highY+.08,wallZ+.315,.025,.14,.025,S);box(x,highY+.075,wallZ+.285,.90,.09,.012,K)
 range(45);for(let k=0;k<11;k++)tube(x-.42+k*.084,highY-.022,wallZ,.044,.56,.044,S,undefined,0,PI/2);for(let k=0;k<3;k++)box(x-.252+k*.252,highY-.003,wallZ,.022,.010,.56,0x1c7a5a)
 box(x+.10,highY-.20,wallZ,.26,.14,.20,0x42617d,undefined,0,round);range(300)
 // Light barriers: at the first waiting place and in front of the shutter.
 for(const s of [places[0]+.30,places[1]+.24])for(const e of sides){box(x+e*.55,heightAt(s)+.07,fromZ+s,.05,.09,.05,K);glow(x+e*.523,heightAt(s)+.08,fromZ+s,.004,.02,.02,0xff3021)}
 // In the hall one sees the spur from everywhere, and through the opening the next metres of the belt, also while the annex sleeps.
 const own=bigs.spur
 return {view(f,awake){
  own.begin();for(const c of M.cartons){const s=c.s0+(c.s-c.s0)*f;own.put(c.o,x,heightAt(s)+.004*s/long,fromZ+s,PI/2)}
  if(!awake)for(const c of M.line.parcels)if(c.big&&c.s>joinS-6&&c.s<joinS+5){const s=c.s0+(c.s-c.s0)*f,[u,v]=full.at(s);own.put(c.o,u,beltAt(s)+.004,v,PI/2)}
  own.end()
 }}
}
