import {CLOCK,clock} from './plan.js'
import {gate,targetX} from './outbound.js'
import {yardStatus} from './yard.js'
import {status,casePose,palletPose} from './stock.js'

// Render the second bank of control-room monitors from the simulation clock.
// All charts represent live reservations, physical locations or recorded events.
export function operations(texture){
 const boards=Array.from({length:4},()=>texture(960,540,()=>{}))
 const white='#f6fbff',mint='#62e6bc',amber='#ffda18',pale='#aecadd',steel='#24475e',fault='#ff8567'
 let last=-1
 function update(inventory){
   const {time:t,lanes,docks,yard,units,stats}=inventory
   const now=Math.floor(t*3)+clock.shift*1e-6
   if(now===last)return
   last=now
   boards.forEach((tex,n)=>{
     const pen=tex.image.getContext('2d')
     const rect=(x,y,w,h,color)=>{pen.fillStyle=color;pen.fillRect(x,y,w,h)}
     const label=(x,y,text,s=26,color=white,weight=600)=>{
       pen.font=weight+' '+s+'px Arial';pen.fillStyle=color;pen.fillText(String(text),x,y)
     }
     const row=(i)=>{const y=139+53*i;rect(27,y,906,49,i%2?'#142f42':'#1d3c51');return y+34}
     const stamp=(a)=>String(Math.floor(a)).padStart(2,'0')
     rect(0,0,960,540,'#0c202f')
     rect(0,0,960,7,amber)
     label(29,57,'WAMAS   /   '+['Umschlagplätze je Gasse','Auftragssteuerung','Retouren   ·   R01','Verladekontrolle   ·   WA 03 / 04'][n],32,amber)
     {const c=t+CLOCK+clock.shift+86400;label(782,55,stamp(c/3600%24)+':'+stamp(c/60%60)+':'+stamp(c%60),28,mint)}
     if(n===0){
       label(33,112,'Gasse',22,pale)
       for(let j=0;j<12;j++)label(167+j*56,112,stamp(j+1),21,pale)
       label(854,112,'Frei',22,pale)
       lanes.forEach((l,i)=>{
         const y=row(i);label(44,y,l.name)
         let free=0
         l.slots.forEach(({blocked,u},j)=>{
           const x=158+j*56
           const c=blocked?fault:!u?steel:u.state==='stock'?mint:amber
           rect(x,y-28,46,36,c)
           if(!u&&!blocked)free++
           else label(x+7,y-2,blocked?' × ':u.code.slice(-3),17,'#102638',700)
         })
         label(865,y,free,26,mint)
       })
       for(const [k,name] of ['Bestand','Reserviert','Frei','Gesperrt'].entries()){
         rect(40+k*222,484,21,21,[mint,amber,steel,fault][k]);label(75+k*222,504,name,23)
       }
     }else if(n===1){
       for(const [x,a] of [[42,'Gasse'],[169,'Offen'],[301,'Auftrag'],[550,'Prozess']])label(x,112,a,23,pale)
       lanes.forEach((l,i)=>{
         const y=row(i),u=l.output||l.crane?.u||l.incoming
         label(44,y,l.name);label(185,y,l.queue.length,26,l.queue.length>=4?amber:white)
         label(301,y,u?.order?.id||u?.restock||'–',24,mint)
         label(550,y,u?status(u,t):'Bereit',21)
       })
       label(34,504,stats.requests+' Aufträge   /   '+stats.empties+' Leerpaletten   /   '+stats.restored+' Retouren im Bestand',24,pale)
     }else if(n===2){
       label(32,112,yardStatus(yard),29,mint)
       const active=Array.from(units).filter(u=>u.rma).reverse().slice(0,4)
       for(const [i,u] of active.entries()){
         const y=row(i)
         label(46,y,u.restock,23);label(303,y,u.carrier,23,pale)
         label(521,y,status(u,t),22)
       }
       for(const [i,[title,value]] of [['Rolltor',yard.open],['Brücke',yard.bridge],['Hof',yard.reserved?1:0]].entries()){
         const x=32+309*i
         label(x,412,title,22,pale);label(x+127,412,i===2?(value?'Belegt':'Frei'):Math.round(value*100)+' %',22,white)
         rect(x,429,271,13,steel);rect(x,429,271*value,13,i===2?amber:mint)
       }
       label(32,507,stats.returns+(stats.returns===1?' Ankunft':' Ankünfte')+'    /    '+yard.completed+(yard.completed===1?' Abfahrt':' Abfahrten')+'    /    '+yard.waits+' Halte des Schleppzugs',24)
     }else{
       // One trailer from the side for each gate, with its orders below in two columns, front loads first.
       for(const [i,d] of docks.entries()){
         const f=d.active,g=gate(f,t),top=80+231*i,scale=851/13.6
         label(34,top+27,d.name+'   ·   Tour '+String(f.number).padStart(4,'0')+'    /    '+(d.halt?'Tor gesperrt':g.state),25,d.halt?fault:mint)
         label(740,top+27,f.loaded+' / '+f.booked+' Einheiten',22)
         rect(45,top+41,873,62,steel);rect(51,top+46,858,52,'#091923')
         let j=0
         for(const u of [...units].filter(u=>u.trip===f).sort((a,b)=>b.berth-a.berth)){
           const a=27+456*(j%2),y=top+130+28*(j>>1)
           rect(a,y-21,450,26,(j++>>1)%2?'#142f42':'#1d3c51')
           label(a+12,y,u.order.id,20);label(a+130,y,u.l.name,20,amber)
           label(a+196,y,u.l.manual?'4 × Kolli':'1 × Palette',19)
           label(a+326,y,u.delivered?'Verladen':t>=u.go?'Zulauf':'Reserviert',20,u.delivered?mint:amber)
           for(let k=0;k<(u.l.manual?4:1);k++){
             const slot=targetX(u,k),x=58+(slot-80.21)*scale,w=(u.l.manual?.69:1.29)*scale
             rect(x-w/2,top+51,w,42,'#35506a')
             if(t>=u.go){
               const p=u.l.manual?casePose(u,t,k):palletPose(u,t)
               if(p[0]>80.21)rect(58+(p[0]-g.d-80.21)*scale-w/2,top+51,w,42,u.l.manual?amber:mint)
             }
           }
         }
       }
     }
     tex.needsUpdate=true
   })
 }
 return {boards,update}
}
