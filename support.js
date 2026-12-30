// Supporting areas of the shuttle building: vertical lift modules and shelving for
// slow movers, empties, battery charging, workshop, packaging store. Fixtures only; the loads,
// trucks and people that work here are in annex.js.
import {finishOf} from './lighting.js'
import {hall} from './plan.js'

export function buildSupport(api){
 const {T,daylight,scene,box,tube,glow,group,plane,sign,logoPlate,solid,shadow,line,post,fence,pallet,carton,tote,truck,robot,employee,texture,range,round,cube,cyl,paint,timber,paperMat,labelMat,binMat,K,D,W,S,Y,B,red,sides,rand}=api
 const PI=Math.PI,blue=0x274f78,zinc=0xa9b0b3

 // ---- LOGIMAT vertical lift modules for small parts, operator side facing south.
 const face=texture(512,320,(u,w,h)=>{
  u.fillStyle='#10212f';u.fillRect(0,0,w,h);u.fillStyle='#ffe000';u.fillRect(0,0,w,8)
  u.fillStyle='#fff';u.font='bold 34px Arial';u.fillText('LOGIMAT',24,56);u.font='24px Arial';u.fillStyle='#a9c0cf'
  ;['Tablar     27','Fach        C 4','Menge     12 St.'].forEach((t,i)=>u.fillText(t,24,110+i*42))
  u.fillStyle='#35c79c';u.fillRect(24,240,210,52);u.fillStyle='#0b1b27';u.font='bold 25px Arial';u.fillText('BESTÄTIGEN',48,275)
  for(let i=0;i<24;i++){u.fillStyle=i===14?'#ffd900':'#2f4a5d';u.fillRect(290+i%6*34,90+Math.floor(i/6)*48,29,42)}
 })
 function lift(x,z,n){
  const H=9.65,w=3.05,d=2.82,front=z+d/2
  // The cabinet is open over the tray, so the body is built around the operator bay.
  box(x,.39,z,w,.78,d,0xe3e5e3);box(x,(1.92+H)/2,z,w,H-1.92,d,0xe3e5e3);box(x,1.35,z-.48,w,1.14,d-.96,0x3c464c)
  for(const s of sides)box(x+s*(w/2-.08),1.35,front-.48,.16,1.14,.96,0xe3e5e3)
  box(x,.09,z,w+.04,.18,d+.04,D)
  for(let y=1.2;y<H;y+=1.21){box(x,y,z,w+.012,.012,d+.012,0x8d9599)}
  for(const s of sides){box(x+s*(w/2-.02),H/2,front+.01,.10,H,.05,0xcfd3d2);box(x,(1.98+H)/2,front+.004,.012,H-1.98,.012,0x9aa2a5)}
  box(x,H-.36,front+.012,w-.24,.6,.03,Y);logoPlate(x-.5,H-.36,front+.031,1.62);sign('LOGIMAT  '+String(n).padStart(2,'0'),x+.86,H-.36,front+.031,.9,.24)
  // Operator opening with a presented tray, light curtain and sliding door above.
  box(x,.80,front+.21,w-.34,.05,.44,S);box(x,.42,front+.02,w-.3,.74,.03,0xb9bfbf)
  glow(x,1.86,front-.05,w-.5,.02,.05,0xfff8e8);box(x,1.97,front+.03,w-.28,.13,.05,Y)
  for(const s of sides){box(x+s*(w/2-.22),1.36,front+.06,.06,1.12,.07,K);glow(x+s*(w/2-.262),1.36,front+.07,.006,.92,.02,0x7d1414)}
  box(x+w/2+.13,1.42,front+.20,.05,.05,.42,S);box(x+w/2+.13,1.52,front+.38,.48,.34,.04,K,scene,0,round);plane(face,x+w/2+.13,1.52,front+.402,.44,.28)
  box(x+w/2+.05,1.12,front+.03,.14,.24,.09,0xd7dad9,scene,0,round);tube(x+w/2+.05,1.17,front+.09,.075,.05,.075,red,scene,0,PI/2)
  box(x,H+.17,z-.2,1.5,.34,1.0,0x687378);for(let k=0;k<8;k++)box(x-.6+k*.17,H+.17,z+.302,.09,.24,.008,K)
  // Rubber mat, trolley, type plate.
  box(x,.011,front+1.0,2.5,.02,1.05,0x2b3033);for(const e of sides)box(x,.012,front+1.0+e*.5,2.5,.023,.05,Y)
  sign('max. 500 kg je Tablar',x-.86,2.19,front+.026,.86,.10,scene,0,'#f3f3ee','#1c2328')
  solid(x,z,w,d+.5);shadow(x,z,w+1.3,d+1.5)
 }
 for(let n=0;n<4;n++)lift(18.2+n*3.62,-54.9,n+1)
 function trolley(x,z){
  for(const y of [.24,.86]){box(x,y,z,.94,.03,.56,zinc);for(const s of sides)box(x,y+.05,z+s*.27,.94,.09,.012,zinc)}
  for(const s of sides)for(const e of sides){box(x+s*.45,.52,z+e*.26,.03,.86,.03,blue);tube(x+s*.40,.07,z+e*.22,.12,.035,.12,K,scene,0,PI/2)}
  box(x+.53,1.0,z,.03,.03,.5,K)
  for(let i=0;i<3;i++)box(x-.29+i*.28,.97,z,.25,.17,.36,[0xffd414,0x2f5f8c,0xb8bcbc][i],scene,0,cube,binMat)
  shadow(x,z,1.5,1.1);solid(x,z,1,.6)
 }
 trolley(34.6,-55.2);trolley(46.4,-55.2)

 // The open long sides of the shuttle racking are closed off by a mesh fence.
 for(const x of [-56.15,11.35]){const g=group(x,0,-32);g.rotation.y=PI/2;fence(0,0,47.6,2.4,g);solid(x,-32,.1,47.6);for(const z of [-20,0,20])sign('⚠  AUTOMATIKBEREICH  ·  Betreten verboten',z,1.75,x<0?-.04:.04,1.5,.24,g,x<0?PI:0,'#ffd400','#15191f')}

 // ---- Shelving with bins for slow movers, walked by pickers.
 function shelf(x0,x1,z,name){
  const len=x1-x0,bays=Math.round(len/1.3),mid=(x0+x1)/2,step=len/bays
  for(let i=0;i<=bays;i++)for(const e of sides){box(x0+i*step,1.25,z+e*.46,.045,2.5,.045,blue);box(x0+i*step,.02,z+e*.46,.09,.03,.09,D)}
  range(120)
  for(let k=0;k<6;k++){const y=.16+k*.45;box(mid,y,z,len,.035,.95,zinc);for(const e of sides)box(mid,y-.005,z+e*.478,len,.055,.008,0xd9dcda)}
  for(let i=0;i<bays;i++){box(x0+(i+.5)*step,1.25,z,.012,2.5,.012,S);box(x0+i*step+.024,1.33,z,.01,2.3,.9,0xb5bbbc)}
  range(34)
  for(let i=0;i<bays;i++)for(let k=0;k<5;k++)for(const e of sides){
   const kind=rand(),x=x0+(i+.5)*step,y=.18+k*.45,b=z+e*.235
   if(kind<.10)continue
   if(kind<.62)for(let j=0;j<3;j++){
    if(rand()<.08)continue
    const h=.17+.05*(k%2),a=x-.4+j*.4,c=[0xffd414,0x2f5f8c,0xb4b9b9,0x9f2f25][Math.floor(kind*37)%4]
    box(a,y+h/2,b,.37,h,.42,c,scene,0,cube,binMat);box(a,y+h*.55,b+e*.212,.12,.06,.004,W,scene,0,cube,labelMat)
   }else if(kind<.86)for(let j=0;j<2;j++){const h=.20+rand()*.17,w=.36+rand()*.18;box(x-.3+j*.6,y+h/2,b,w,h,.38,rand()<.5?0xc9a274:0xb58c5f,scene,0,cube,paperMat)}
   else for(let j=0;j<5;j++)tube(x-.5+j*.24,y+.13,b,.16,.25,.16,[0x33495c,0xd7d8d2][j%2])
  }
  range(300)
  for(const s of sides){box(mid+s*(len/2+.02),1.25,z,.02,2.5,.95,0xd4d8d7);box(mid+s*(len/2+.034),2.12,z,.012,.42,.5,Y);sign(name,mid+s*(len/2+.043),2.12,z,.46,.32,scene,s*PI/2)}
  solid(mid,z,len+.1,1);shadow(mid,z,len+1.2,2.1)
 }
 for(let i=0;i<6;i++)for(const [a,b,k] of [[14.6,27.6,'A'],[30.2,43.2,'B']])shelf(a,b,-44.8+i*2.72,k+String(i+1).padStart(2,'0'))
 // Stepladder, put aside at the end of the aisles.
 for(const s of sides){box(35.02,.66,-46.4+s*.24,.05,1.36,.03,zinc,scene,-.24);box(35.44,.64,-46.4+s*.24,.035,1.34,.03,zinc,scene,.22);box(34.86,.02,-46.4+s*.24,.07,.04,.05,K);box(35.585,.02,-46.4+s*.24,.07,.04,.05,K);box(35.22,.60,-46.4+s*.215,.46,.02,.006,S)}
 for(let k=0;k<4;k++)box(34.93+k*.066,.27+k*.27,-46.4,.14,.03,.46,zinc)
 box(35.24,1.33,-46.4,.30,.03,.50,zinc);box(35.24,1.351,-46.4,.27,.012,.46,K)
 for(const e of sides)box(35.52-(e+1)*.03,.30+(e+1)*.27,-46.4,.03,.03,.46,zinc)
 solid(35.1,-46.4,.9,.6);shadow(35.1,-46.4,1.3,1)
 
 for(const x of [28.9])for(let z=-47;z<-29;z+=4.5)sign('↑',x,.012,z,.7,.75,scene,0,'transparent','#ffffff',-PI/2)
 line(28.9,-38,.07,20,W);for(const x of [14,43.8])line(x,-38,.09,20,Y)
 sign('KLEINTEILELAGER',28.9,5.3,-29.6,5.6,.72,scene,0,'#233449','#ffffff')
 for(const s of sides)box(28.9+s*2.3,11.2,-29.6,.022,11.1,.022,K)

 // ---- Empties: pallet stacks behind barriers. The stack at the end is in use.
 range(150)
 for(let i=0;i<8;i++)for(let j=0;j<2;j++){
  const x=34.6+i*1.42,z=-22.1+j*1.5,n=4+Math.floor(rand()*9)
  if(i===7&&j||rand()<.12)continue
  for(let k=0;k<n;k++){
   const a=x+(rand()-.5)*.05,b=z+(rand()-.5)*.05,y=k*.168
   pallet(a,b,0,y+.0001)
  }
  shadow(x,z,2,1.7);solid(x,z,1.22,.86)
 }
 range(300)
 // Marked places: pallets being filled, returned empties, roll cages, pallet stacks.
 const mark=(x,z,w,d)=>{for(const e of sides){line(x,z+e*d/2,w,.07);line(x+e*w/2,z,.07,d)}}
 for(const x of [17.2,18.9,21.6,23.3,25,26.7])mark(x,-21.6,1.3,1.62)
 for(const x of [41.6,40.4,38,36.8,35.6,34.4])mark(x,-27.4,1.06,1.16)
 for(const [t,x,z,w] of [['KOMMISSIONIERT',18.05,-20.4,2.4],['LEERBEHÄLTER',24.1,-20.4,2.5],['ROLLBEHÄLTER',43.4,-26.35,2.2],['LEERGUT',34.4,-26.35,1.7]])sign(t,x,.013,z,w,.34,scene,0,'transparent','#ffd400',-PI/2)
 // The route train stops right behind the stacks.
 for(const z of [-22.75,-18.85])line(39.6,z,12.2,.09)
 line(33.5,-20.8,.09,3.9);sign('LEERPALETTEN',39.6,.013,-18.35,3.4,.5,scene,0,'transparent','#ffd400',-PI/2);post(33.4,-18.7,.95)
 range(300)

 // ---- Charging bays for the fork lift trucks at the south wall.
 line(0,58.1,41,.10);sign('BATTERIELADESTATION',-10,4.6,62.6,6.4,.8,scene,PI,'#ffffff','#1c2328')
 for(const s of sides)box(-10+s*2.6,10.8,62.6,.022,11.6,.022,K)
 for(let i=0;i<6;i++){
  const x=-19+i*3.6
  line(x-1.8,60.3,.09,4.4);if(i===5)line(x+1.8,60.3,.09,4.4)
  box(x,1.10,62.86,.82,1.36,.42,blue,scene,0,round);box(x,.21,62.86,.7,.42,.36,D);box(x,1.42,62.64,.5,.28,.02,K);glow(x-.12,1.44,62.626,.16,.10,.006,0x1c8c78)
  for(let k=0;k<3;k++)glow(x+.10+k*.07,1.44,62.626,.03,.03,.006,k===i%3?0x2dff86:0x24382f)
  for(let k=0;k<6;k++)box(x,.62+k*.06,62.645,.5,.014,.012,K)
  sign('L 0'+(i+1),x,1.92,62.64,.36,.17,scene,PI)
  // Cable hangs in a loop from a spring arm.
  box(x+.5,2.42,62.95,.05,.05,1.86,S);box(x+.5,2.36,63.87,.12,.34,.02,S);box(x+.5,2.25,63.62,.035,.035,.62,S,scene,0,cube,paint,-.60);{
   const at=a=>[x+.62+.10*Math.sin(a*PI),2.40-.75*Math.sin(a*PI)-.95*a,62.08+.52*a*a]
   for(let k=0;k<14;k++){
    const p=at(k/14),q=at((k+1)/14),dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],len=Math.hypot(dx,dy,dz)
    const g=group((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize());tube(0,0,0,.036,len+.01,.036,0x2c3236,g)
   }
  }
  box(x+.62,1.45,62.6,.10,.17,.12,red,scene,0,round);box(x+.52,1.40,62.70,.30,.04,.06,S);box(x+.62,1.37,62.60,.15,.10,.17,K,scene,0,round);box(x+.62,1.44,62.69,.15,.20,.02,K)
  box(x,.06,61.6,1.4,.12,.16,Y)
  solid(x,62.8,.9,.6)
  if(i===2||i===4)truck(x,60.05,PI)
 }
 box(3.6,1.28,63.87,.46,.70,.03,0x2f7f57);sign('+   AUGENDUSCHE',3.6,1.80,63.84,.62,.20,scene,PI,'#118a4a','#ffffff');box(3.6,1.80,63.865,.64,.22,.03,0xd5d8d6)
 tube(3.6,1.02,63.62,.30,.07,.30,0xe2e5e3);tube(3.6,1.052,63.62,.25,.012,.25,0x59646a);box(3.6,1.0,63.80,.07,.06,.14,S);tube(3.6,.50,63.80,.045,.98,.045,S);box(3.6,.012,63.80,.13,.024,.13,S)
 for(const s of sides){tube(3.6+s*.06,1.11,63.63,.03,.11,.03,S);tube(3.6+s*.06,1.17,63.63,.055,.02,.055,0x2f7f57)}
 tube(3.80,1.36,63.83,.03,.62,.03,S);box(3.84,1.06,63.56,.13,.16,.012,0xffd400);box(3.79,1.03,63.68,.02,.02,.26,S)
 for(const s of sides){line(3.6+s*.6,63.1,.07,1.27,0x2f7f57);line(3.6,63.1+s*.6,1.2,.07,0x2f7f57)}
 for(const [x,t] of [[6.1,'Rauchen, Feuer und offenes Licht verboten'],[6.1,'Gabelstapler vor dem Laden abstellen']])sign(t,x,t[0]==='R'?2.02:1.80,63.8,1.3,.17,scene,PI,t[0]==='R'?'#c8231c':'#1b5fa8','#ffffff')

 // ---- Workshop behind mesh, with a FastBot on the lifting table.
 const x0=8.2,x1=21,z0=51.2,z1=57.2,wm=(x0+x1)/2
 fence(wm-1.4,z0,x1-x0-2.8,2.4);fence(wm,z1,x1-x0,2.4)
 for(const x of [x0,x1]){const g=group(x,0,(z0+z1)/2);g.rotation.y=PI/2;fence(0,0,z1-z0,2.4,g);solid(x,(z0+z1)/2,.1,z1-z0)}
 solid(wm-1.4,z0,x1-x0-2.8,.1);solid(wm,z1,x1-x0,.1)
 sign('WERKSTATT  ·  Zutritt nur Instandhaltung',wm-1.4,2.12,z0-.04,3.4,.32,scene,PI,'#1b5fa8','#ffffff')
 box(12.2,.88,z1-.55,4.6,.06,.78,0xb08d5c,scene,0,cube,timber);for(const s of sides)for(const e of sides)box(12.2+s*2.2,.43,z1-.55+e*.33,.06,.86,.06,blue)
 for(let k=0;k<3;k++){box(10.7+k*1.5,.52,z1-.52,.56,.62,.66,blue);for(let j=0;j<4;j++)box(10.7+k*1.5,.29+j*.155,z1-.86,.48,.13,.02,0x3a6795)}
 box(12.2,1.62,z1-.09,4.6,1.2,.03,0x8c979c)
 // Tools hang on a perforated board, each in front of its painted outline.
 const outline=parts=>{const g=new T.ExtrudeGeometry(parts,{depth:.012,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1,curveSegments:10});g.translate(0,0,-.006);return g}
 const poly=(...p)=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y))),ring=(y,r,h)=>{const q=new T.Shape();q.absarc(0,y,r,0,2*PI);const k=new T.Path();k.absarc(0,y,h,0,2*PI);q.holes.push(k);return q}
 const spanner=outline([poly([-.009,.02],[.009,.02],[.009,.20],[-.009,.20]),ring(0,.024,.012),poly([-.010,.195],[-.028,.215],[-.026,.250],[-.012,.258],[-.012,.228],[.012,.228],[.012,.258],[.026,.250],[.028,.215],[.010,.195])])
 const pliers=outline([poly([-.030,0],[-.018,0],[-.003,.105],[-.012,.120],[-.010,.170],[-.001,.178],[-.001,.115]),poly([.030,0],[.018,0],[.003,.105],[.012,.120],[.010,.170],[.001,.178],[.001,.115]),ring(.112,.014,.004)])
 const head=outline([poly([-.060,.27],[-.055,.30],[.050,.30],[.052,.262],[.020,.262],[.012,.27])]),driver=outline([poly([-.004,0],[.004,0],[.003,.13],[-.003,.13])])
 for(let i=0;i<34;i++)for(let j=0;j<7;j++)box(10.05+i*.13,1.12+j*.165,z1-.1057,.010,.010,.002,0x59646a)
 const hang=(geo,x,y,col,m=.012)=>{range(30);box(x+m*.6,y-.004,z1-.107,1.10,1.06,.12,0x4c585e,scene,0,geo);box(x,y,z1-.122,1,1,1,col,scene,0,geo,api.steel);range(300)}
 for(let i=0;i<7;i++){range(30);const k=1.12-i*.08;for(const [q,col,m] of [[-.107,0x4c585e,paint],[-.122,S,api.steel]])box(10.32+i*.115,1.72,z1+q,k,k,q>-.11?.12:1,col,scene,0,spanner,m);range(300)}
 for(let i=0;i<3;i++){hang(pliers,11.35+i*.16,1.78,S);for(const s of sides)box(11.35+i*.16+s*.022,1.825,z1-.122,.013,.095,.019,[red,0x2b5fae,Y][i],scene,s*.09)}
 for(let i=0;i<2;i++){const x=12.05+i*.24;hang(head,x,1.62,0x767f84);box(x,1.76,z1-.122,.024,.30,.022,0xb98a52,scene,0,round,timber)}
 for(let i=0;i<6;i++){const x=12.55+i*.095;hang(driver,x,1.60,S);tube(x,1.775,z1-.125,.026,.10,.026,i%2?red:0x23282c)}
 // Cable reel, tape and a straightedge.
 tube(13.45,1.78,z1-.13,.26,.05,.26,K,scene,0,PI/2);tube(13.45,1.78,z1-.132,.10,.07,.10,Y,scene,0,PI/2);for(const [x,q] of [[13.75,K],[13.9,red]])tube(x,1.74,z1-.125,.11,.035,.11,q,scene,0,PI/2)
 box(11.6,1.32,z1-.115,1.0,.045,.012,0xc3c9cb)
 // Bench vice with swivel base, fixed and moving jaw, spindle and tommy bar.
 tube(10.6,.925,z1-.72,.17,.03,.17,blue);tube(10.6,.955,z1-.72,.12,.04,.12,D);box(10.6,1.0,z1-.68,.095,.07,.24,blue)
 box(10.6,1.055,z1-.70,.125,.075,.05,blue);box(10.6,1.055,z1-.79,.125,.075,.05,blue);for(const q of [-.727,-.763])box(10.6,1.085,z1+q,.125,.025,.008,S)
 tube(10.6,1.0,z1-.86,.026,.16,.026,S,scene,0,PI/2);tube(10.6,1.0,z1-.93,.013,.22,.013,S,scene,PI/2);for(const s of sides)tube(10.6+s*.11,1.0,z1-.93,.022,.016,.022,K,scene,PI/2)
 // Work in progress: a FastBot drive wheel, laptop with the fault log, cloth, cup of screws.
 tube(11.45,.945,z1-.66,.19,.065,.19,K);tube(11.45,.95,z1-.66,.11,.075,.11,S);tube(11.45,.985,z1-.66,.035,.05,.035,K);box(11.72,.935,z1-.56,.16,.05,.10,0x767f84,scene,0,round)
 box(13.75,.921,z1-.66,.35,.018,.24,0x2b3034);box(13.75,1.035,z1-.535,.35,.225,.012,0x2b3034,scene,0,cube,paint,.16);sign('Störmeldung   FTF 270',13.75,1.037,z1-.543,.32,.19,scene,PI,'#12344c','#d9f2ff')
 box(12.0,.918,z1-.74,.24,.012,.18,0xa23b2e,scene,0,round,paint,0,.35);tube(12.32,.95,z1-.42,.085,.08,.085,0x2f5f8c)
 carton(12.6,.91,z1-.5,.4,.22,.3);box(13.3,.96,z1-.6,.36,.10,.24,0x2f5f8c,scene,0,cube,binMat)
 for(let i=0;i<5;i++)tube(17.2+i*.10,.62,z1-.35,.08,1.1,.08,S,scene,.12)
 for(const y of [.4,1.1,1.8]){box(19.2,y,z1-.42,2.6,.04,.6,zinc);for(let i=0;i<6;i++)if(rand()<.8)box(18.15+i*.42,y+.14,z1-.42,.34,.22+rand()*.05,.46,[0xffd414,0x2f5f8c,0xc9a274][i%3],scene,0,cube,i%3===2?paperMat:binMat)}
 for(const s of sides)for(const e of sides)box(19.2+s*1.28,1.05,z1-.42+e*.28,.045,2.1,.045,blue)
 box(10.6,.53,54.3,.68,.74,.44,red);for(let j=0;j<5;j++){const h=j<2?.19:.115,y=j<2?.27+j*.20:.61+(j-2)*.125;box(10.6,y,54.072,.62,h,.016,0xd84a3e);box(10.6,y+h*.30,54.058,.46,.014,.016,S)}
 box(10.6,.915,54.3,.70,.03,.46,K);box(10.99,.80,54.3,.03,.03,.40,S);for(const e of sides){box(10.96,.80,54.3+e*.19,.05,.025,.025,S);for(const s of sides){tube(10.6+s*.27,.05,54.3+e*.16,.10,.035,.10,K,scene,PI/2);box(10.6+s*.27,.12,54.3+e*.16,.06,.05,.05,S)}}
 shadow(10.6,54.3,1.15,.9);solid(10.6,54.3,.75,.5)

 // ---- Packaging store west of the packing lines: carton blanks, film, void fill.
 sign('PACKMITTEL',-39,5.3,33.2,4.2,.66,scene,PI,'#233449','#ffffff');for(const s of sides)box(-39+s*1.7,11.2,33.2,.022,11.1,.022,K)
 // Film, void fill and tape for the packing lines stand along the south edge.
 for(let i=0;i<8;i++)for(let j=0;j<2;j++){
  const x=-49.6+i*1.72+(rand()-.5)*.08,z=43.7+j*1.35+(rand()-.5)*.07,kind=(i*2+j*5)%3
  if((i*7+j*3)%11===0)continue
  pallet(x,z,0)
  if(kind<2)for(let a=0;a<4;a++)for(let b=0;b<3;b++)for(let k=0;k<2;k++){if(k&&i%3===1)continue;tube(x-.42+a*.28,.43+k*.52,z-.26+b*.26,.25,.5,.25,kind?0xdfe4e6:0x3a4046);tube(x-.42+a*.28,.685+k*.52,z-.26+b*.26,.08,.012,.08,0x8c6a45)}
  else for(let k=0;k<3;k++)for(const e of sides){
   // Bagged air cushions in cartons, three layers with a label each.
   box(x+e*.29,.445+k*.54,z,.565,.53,.76,0xd9c39c,scene,0,cube,paperMat);box(x+e*.29,.712+k*.54,z,.06,.004,.762,0xe9dcc0)
   for(const d of sides)box(x+e*.29+.12,.50+k*.54,z+d*.3815,.148,.105,.003,W,scene,0,cube,labelMat)
   if(!k)for(const d of sides){box(x+e*.29-.12,.98,z+d*.3825,.013,1.60,.003,K);box(x+e*.29-.12,1.795,z,.013,.003,.765,K)}
  }
  if(kind<2){box(x,.955,z,1.16,.02,.78,0xc7a273,scene,0,cube,paperMat);if(i%3!==1)box(x,1.475,z,1.16,.02,.78,0xc7a273,scene,0,cube,paperMat)}
  solid(x,z,1.22,.86);shadow(x,z,2.1,1.7)
 }
 // Block storage lanes for lid blanks, open towards the east.
 for(let r=0;r<=4;r++)line(-46.3,34.5+r*1.4,8.2,.07);line(-50.4,37.3,.07,5.6)
 for(let r=0;r<4;r++)sign('D '+(r+1),-41.75,.013,35.2+r*1.4,.6,.4,scene,0,'transparent','#ffd400',-PI/2)
 mark(-42,40.9,1.62,1.06);sign('LEER',-40.7,.013,40.9,.8,.34,scene,0,'transparent','#ffd400',-PI/2)
 for(const x of api.packs)mark(x-2.15,43.2,1.06,1.5)

 // ---- Escape doors, extinguishers and hose reels along both long walls.
 for(const s of sides)for(const z of s<0?[-143.5,-113,-82.5,-52,3,51]:[-150,-128,-95,-73,-52,-30,-8]){
  const g=group(s*79.72,0,z);g.rotation.y=-s*PI/2
  box(0,1.12,0,1.36,2.3,.10,0x59646b,g);for(const k of sides){box(k*.31,1.09,.05,.60,2.12,.05,0x7f8b91,g);box(k*.31,1.55,.08,.34,.42,.012,0xa9c4cf,g)}
  box(0,1.03,.13,1.12,.045,.05,S,g);for(const k of sides)box(k*.52,1.03,.10,.05,.10,.08,K,g)
  api.exitPanel(0,2.66,.06,g)
  box(1.55,1.05,.12,.72,.9,.24,red,g,0,round);sign('F',1.55,1.72,.02,.24,.24,g,0,'#c8231c','#ffffff');tube(1.55,1.05,.25,.44,.03,.44,0x9e1c16,g,0,PI/2);tube(1.55,1.05,.27,.13,.03,.13,S,g,0,PI/2)
  tube(2.24,.62,.16,.17,.56,.17,red,g);tube(2.24,.95,.16,.05,.1,.05,K,g);box(2.24,.31,.12,.26,.04,.24,S,g);sign('F',2.24,1.32,.02,.18,.18,g,0,'#c8231c','#ffffff')
  line(s*78.5,z,2.0,1.5,0x3a8f5c)
 }

 // ---- Services on the long walls: cable tray, heaters, compressed air, down pipes.
 // Nothing on the wall may stand in front of a door, so it moves to the nearest free spot.
 const beside=(s,z,room)=>{for(let k=0;k<20;k++)for(const e of sides){const at=z+e*k*.25;if(!api.gates(s).some(g=>Math.abs(g-at)<room))return at}return z}
 for(const s of sides){
  const wx=s*79.62
  for(const e of sides)box(wx-s*(.19+e*.17),5.75,hall.mid,.03,.09,hall.length-4,zinc)
  range(90);for(let z=hall.from+4;z<hall.to-2;z+=1.2)box(wx-s*.19,5.72,z,.34,.02,.05,zinc);range(300)
  for(const [k,c] of [[.08,K],[.15,0x3b4247],[.22,K],[.29,0x8a4a20]])box(wx-s*k,5.755,hall.mid,.045,.045,hall.length-5,c)
  tube(wx-s*.12,6.12,hall.mid,.07,hall.length-5,.07,0x2f78b0,scene,0,PI/2)
  for(let v=hall.from+6;v<hall.to-2;v+=20){
   const z=beside(s,v,2.75)
   box(wx-s*.09,9.9,z,.16,19.6,.16,0xd4d8d8)
   for(const e of [.5,7,14])box(wx-s*.09,e+.6,z,.2,.05,.2,zinc)
  }
  for(let v=s<0?-142:-134;v<60;v+=26){
   // Heater pipes stay clear of the large signs.
   const c=[-35,5,45].find(c=>v>c-6&&v<c+13),z=c===undefined?v:c+13.2
   box(wx-s*.62,14.7,z,.78,1.0,1.05,0xdfe2df,scene,0,round);for(let k=0;k<9;k++)box(wx-s*1.015,14.3+k*.1,z,.02,.035,.9,0x50595e)
   box(wx-s*.3,15.3,z,.6,.05,.06,S);tube(wx-s*.2,10.1,z+.35,.05,8.4,.05,0xb06a3a);tube(wx-s*.2,10.1,z+.45,.05,8.4,.05,0xb06a3a)
  }
  for(let v=-154;v<60;v+=26){
   const z=beside(s,v,3.1)
   box(wx-s*.13,1.55,z,.26,1.5,.9,0xd3d7d6,scene,0,round);box(wx-s*.27,1.55,z,.012,1.4,.012,0x8d9599);sign('⚡',wx-s*.275,1.98,z+.2,.17,.17,scene,-s*PI/2,'#ffd400','#15191f')
   for(const e of [-.28,.0,.28])tube(wx-s*.1,3.98,z+e,.04,3.4,.04,0x9aa2a5)
  }
 }

 // ---- Dispatch buffer: finished tours wait in marked lanes, pallets and roll cages apart.
 for(let k=0;k<8;k++){
  const z=-52+k*5.6
  for(const e of sides)line(64,z+e*1.45,4.4,.09)
  line(61.8,z,.09,2.9);sign('T'+(k+1)+(k<4?'  ▪  PALETTEN':'  ▪  ROLLBEHÄLTER'),66.9,.013,z,2.4,.28,scene,PI/2,'transparent','#ffd400',-PI/2)
 }
 // Empty cages are pushed together in rows.
 mark(49.4,-39.8,5.2,5);sign('LEERE ROLLBEHÄLTER',49.4,.013,-36.9,3.6,.4,scene,0,'transparent','#ffd400',-PI/2)

 // ---- Parts for the extension of the pocket sorter next to it, waiting behind a chain.
 {
  const x0=25,x1=32.5,z0=13.6,z1=29.6,cx=(x0+x1)/2,cz=(z0+z1)/2
  for(const [z,l] of [[z0,x1-x0],[z1,x1-x0]])line(cx,z,l,.10);for(const x of [x0,x1])line(x,cz,.10,z1-z0)
  sign('MONTAGEFLÄCHE AUSBAUSTUFE 2',cx,.013,z0+.7,5.2,.40,scene,0,'transparent','#ffd400',-PI/2)
  // Posts with a chain on the side of the walkway.
  range(120)
  for(let k=0;k<9;k++){
   const z=z0+k*2;tube(x1,.02,z,.36,.04,.36,K);tube(x1,.52,z,.05,1.0,.05,k%2?W:0xc8322a);tube(x1,1.03,z,.08,.05,.08,0xc8322a);solid(x1,z,.3,.3)
   if(k<8)for(let j=0;j<28;j++){const u=(j+.5)/28;box(x1,.94-.62*u*(1-u),z+2*u,j%2?.012:.030,j%2?.030:.012,.092,Math.floor(j/4)%2?W:0xc8322a,scene,0,round,paint,.62*(1-2*u)/2)}
  }
  range(300)
  const at=20.6,board=group(x1+.02,0,at);box(0,1.42,0,.03,.86,1.3,W,board);for(const s of sides)box(-.03,.72,s*.5,.04,1.44,.04,S,board)
  sign('AUSBAUSTUFE 2',.017+x1+.02,1.68,at,1.2,.2,scene,PI/2,'#233449','#ffffff');sign('TASCHENSORTER  ·  AUSBAU AB KW 06',x1+.037,1.44,at,1.2,.12,scene,PI/2,'#ffffff','#1c2328');sign('ZUTRITT NUR FÜR MONTAGEPERSONAL',x1+.037,1.18,at,1.2,.12,scene,PI/2,'#ffd400','#1c2328')
  // Conveyor modules, strapped in pairs on squared timber.
  const plank=(x,z,y,l,g)=>box(x,y,z,.10,.10,l,0xb89467,g,0,cube,timber)
  const module=(g,y,l)=>{
   for(const s of sides)box(0,y,s*.42,l,.16,.05,S,g)
   range(38);for(let v=-l/2+.09;v<l/2;v+=.15)tube(v,y+.045,0,.05,.80,.05,S,g,0,PI/2);range(300)
   for(const s of sides)box(s*(l/2-.3),y-.05,0,.05,.06,.82,D,g)
  }
  const bundle=(x,z,turn,n,l)=>{
   const g=group(x,0,z);g.rotation.y=turn
   for(let k=0;k<n;k++){for(const s of sides)plank(s*l*.32,0,.05+k*.30,1.02,g);module(g,.20+k*.30,l)}
   range(70);for(const s of sides){box(s*l*.32,.02+n*.30,0,.03,.006,.94,0x1f6b46,g);for(const e of sides)box(s*l*.32,n*.15+.03,e*.468,.03,n*.30,.006,0x1f6b46,g)}
   sign('LINIE 5  ·  '+n+' × GF 800',0,.20+(n-1)*.30,.447,.62,.1,g,0,'#ffffff','#1c2328');range(300)
   shadow(0,0,l+.5,1.5,g);const c=Math.abs(Math.cos(turn))>.7;solid(x,z,c?l:1,c?1:l)
  }
  bundle(27.2,19.4,PI/2,3,3.0);bundle(28.9,19.5,PI/2+.03,2,3.0);bundle(27.1,15.9,PI/2,2,1.8)
  // Plywood cases with the machine heads, one of them opened for inspection.
  const crate=(x,z,w,h,d,turn,open)=>{
   const g=group(x,0,z);g.rotation.y=turn
   for(const s of [-1,0,1])plank(s*(w/2-.12),0,.05,d,g)
   box(0,.10+h/2,0,w,h,d,0xcfae7c,g,0,cube,timber)
   for(const e of sides){for(const s of sides)box(s*(w/2-.05),.10+h/2,e*(d/2+.011),.09,h,.022,0xb89467,g,0,cube,timber);for(const y of [.145,.055+h])box(0,y,e*(d/2+.012),w,.09,.022,0xb89467,g,0,cube,timber)
    for(const s of sides){box(e*(w/2+.011),.10+h/2,s*(d/2-.05),.022,h,.09,0xb89467,g,0,cube,timber)}}
   if(open){const lid=group(w/2+.42,0,.1,g);box(0,h*.46,0,.03,h*.96,d*.94,0xc8a572,lid,.24,cube,timber)}
   sign('▲ ▲   HIER OBEN',0,.10+h*.72,d/2+.024,w*.6,.13,g,0,'transparent','#1c2328');sign('SSI SCHÄFER  ·  PACK 0'+(5+Math.round(x)%4),0,.10+h*.46,d/2+.024,w*.7,.11,g,0,'transparent','#1c2328')
   shadow(0,0,w+.5,d+.5,g);solid(x,z,Math.max(w,d),Math.max(w,d))
  }
  crate(26.6,23.1,1.5,1.25,1.2,.04);crate(26.5,27.4,1.7,1.7,1.4,-.03,true);crate(29.6,27.9,1.2,.9,1.0,.21)
  // Pallet with cable trays and a drum of cable.
  pallet(29.6,16,0);for(let k=0;k<5;k++)box(29.55+(k%2)*.05,.18+k*.065,16,.34,.055,1.9,k%2?0xb3babd:0xa7afb3,scene,0,cube,paint,0,.06);solid(29.6,16,1.3,1.9);shadow(29.6,16,1.8,2.2)
  const reel=group(30.6,.42,21.6);reel.rotation.y=.5;for(const s of sides)tube(0,0,s*.26,.84,.04,.84,0xb08c5c,reel,0,PI/2);tube(0,0,0,.56,.48,.56,0x2a2f33,reel,0,PI/2);solid(30.6,21.6,.8,.8);shadow(30.6,21.6,1.2,1.0)
 }

 // ---- Left where they were last used.
 function jack(x,z,r){
  const g=group(x,0,z);g.rotation.y=r
  for(const s of sides){
   box(s*.19,.075,.10,.16,.045,1.05,Y,g);box(s*.19,.066,.68,.135,.03,.13,Y,g,0,round);box(s*.19,.049,.10,.10,.012,1.0,K,g)
   for(const v of [.47,.56])tube(s*.19,.041,v,.08,.068,.08,0x8a4a24,g,PI/2)
   box(s*.12,.25,-.46,.018,.30,.13,Y,g);tube(s*.055,.09,-.59,.18,.05,.18,K,g,PI/2);tube(s*.055,.09,-.59,.075,.056,.075,S,g,PI/2)
  }
  box(0,.10,-.44,.54,.08,.09,Y,g);box(0,.26,-.42,.27,.30,.02,Y,g);box(0,.415,-.47,.27,.03,.13,Y,g)
  sign('2500 kg',0,.27,-.4085,.20,.08,g,0,'#ffd400','#15191f')
  tube(0,.28,-.59,.095,.22,.095,K,g);tube(0,.41,-.575,.035,.14,.035,S,g);box(0,.47,-.54,.09,.035,.16,K,g)
  const bar=group(0,.26,-.66,g);bar.rotation.x=-.20
  tube(0,.44,0,.034,.86,.034,K,bar);tube(0,.87,0,.03,.24,.03,K,bar,PI/2);tube(0,1.05,0,.034,.30,.034,K,bar,PI/2)
  for(const s of sides)tube(s*.133,.96,0,.03,.20,.03,K,bar,s*-.16)
  box(0,.95,0,.022,.13,.022,red,bar,0,round);box(0,.02,.03,.09,.10,.09,K,bar)
  shadow(0,0,1.0,1.8,g);solid(x,z,.8,.8)
 }
 jack(53.8,-46.5,.5);jack(-52.6,43.4,1.8);jack(77.6,-19,2.7)
 function bins(x,z,r){
  const g=group(x,0,z);g.rotation.y=r
  ;[[0x2b5fae,'PAPIER'],[0xe0b400,'FOLIE'],[0x3a4046,'REST']].forEach(([c,t],i)=>{box(i*.68,.52,0,.58,.92,.62,c,g,0,round);box(i*.68,1.02,-.01,.62,.07,.68,c,g,0,round);sign(t,i*.68,.72,.316,.4,.12,g,0,'#ffffff','#20272c');for(const s of sides)tube(i*.68+s*.24,.09,-.27,.18,.05,.18,K,g,PI/2)})
  shadow(.68,0,2.5,1.2,g);solid(x+.68*Math.cos(r),z-.68*Math.sin(r),2,.8)
 }
 bins(46.1,-46.9,0);bins(-24.6,34.6,PI);bins(23,51,0)
 // Broom and shovel, a coil of strapping, scraps of cardboard and film.
 for(const [x,z] of [[21.3,52.4],[43.9,-31]]){box(x,.03,z,.42,.06,.07,0x9d3a26);tube(x,.74,z+.05,.025,1.42,.025,0xb8935f,scene,0,.05)}
 for(let i=0;i<9;i++){
  // Only next to the bins, the traffic areas are swept.
  const [x,z]=[[46.1+rand()*2,-46+rand()],[-25+rand()*2,33.4+rand()*.6],[23+rand()*2,51.7+rand()*.8]][i%3]
  box(x,.006,z,.05+rand()*.18,.006,.04+rand()*.13,[0xb18b5e,0xe5e8e6,0xc7a273][i%3],scene,0,cube,paperMat,0,rand()*3)
 }
 // Stickers with inspection dates and notes on cabinets.
 for(let i=0;i<4;i++){const x=18.2+i*3.62+1.32;sign('GEPRÜFT  11/26',x-2.55,1.0,-53.47+.02,.12,.08,scene,0,['#2b8f4e','#d9a400','#2b8f4e','#2b5fae'][i],'#ffffff')}
}

// Marks of years in use: tyre tracks, scuffs, spills and floor repairs as a few
// instanced decals. Every kind is one draw call.
export function buildWear({T,scene,daylight,texture,rand,NORTH}){
 const kinds={
  // Slightly curved pair of tyre marks.
  arc:texture(512,512,u=>{u.lineCap='round';for(const [r,w,a] of [[340,17,.34],[230,17,.30]]){for(let k=0;k<5;k++){u.strokeStyle='rgba(17,17,18,'+a*.45+')';u.lineWidth=w-k*3;u.beginPath();u.arc(512,512,r+(rand()-.5)*3,PI2*.52,PI2*.74);u.stroke()}}fade(u,512,512)}),
  skid:texture(512,64,u=>{for(let k=0;k<26;k++){u.strokeStyle='rgba(16,16,17,'+(.06+.10*rand())+')';u.lineWidth=1+rand()*6;const y=12+rand()*40,a=rand()*170;u.beginPath();u.moveTo(a,y);u.lineTo(a+130+rand()*200,y+(rand()-.5)*4);u.stroke()}fade(u,512,64)}),
  spill:texture(256,256,u=>{for(let k=0;k<46;k++){const r=6+rand()*48,a=rand()*6.3,d=rand()*62,g=u.createRadialGradient(128+d*Math.cos(a),128+d*Math.sin(a),0,128+d*Math.cos(a),128+d*Math.sin(a),r);g.addColorStop(0,'rgba(48,42,34,.075)');g.addColorStop(.8,'rgba(48,42,34,.05)');g.addColorStop(1,'rgba(48,42,34,0)');u.fillStyle=g;u.fillRect(0,0,256,256)}}),
  drip:texture(256,256,u=>{for(let k=0;k<30;k++){const x=30+k*6.6+rand()*9,y=128+(rand()-.5)*70,r=2+rand()*rand()*17;u.fillStyle='rgba(40,36,30,'+(.10+rand()*.22)+')';u.beginPath();u.ellipse(x,y,r*(1+rand()),r,rand()*3,0,7);u.fill()}}),
  scratch:texture(256,256,u=>{for(let k=0;k<17;k++){u.strokeStyle='rgba(235,236,232,'+(.12+.3*rand())+')';u.lineWidth=.6+rand()*1.5;const x=rand()*256,y=rand()*256,a=rand()*.6-.3,l=30+rand()*140;u.beginPath();u.moveTo(x,y);u.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));u.stroke()}}),
  patch:texture(256,256,u=>{u.fillStyle='rgba(172,170,162,.62)';u.beginPath();u.moveTo(30,38);u.lineTo(214,26);u.lineTo(230,190);u.lineTo(120,226);u.lineTo(26,204);u.fill();u.strokeStyle='rgba(60,58,54,.4)';u.lineWidth=3;u.stroke();for(let i=0;i<900;i++){u.fillStyle=rand()<.5?'rgba(90,88,82,.16)':'rgba(215,213,205,.16)';u.fillRect(30+rand()*190,34+rand()*180,2,2)}})}
 const list={arc:[],skid:[],spill:[],drip:[],scratch:[],patch:[]}
 const put=(kind,x,z,w,d,r=0)=>list[kind].push([x,z,w,d,r])
 const some=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
 // Turning manoeuvres in front of the docks and at the aisle ends.
 const docks=[-35,-25,-15,...[70.75,85.75,100.75,116.75,131.75,146.75].map(z=>z+NORTH)]
 for(const z of docks)some(3,()=>{put('skid',-74+rand()*8,z+(rand()-.5)*2.2,3+rand()*2.5,.34,rand()*.16)})
 for(const z of [5,15,25,35,45,55])some(3,()=>{put('skid',69+rand()*6,z+(rand()-.5)*3,3+rand()*2.5,.34,rand()*.16)})
 // Long wheel lanes on the main aisles.
 some(34,i=>put('skid',i%2?-66-rand()*3.4:73.6+rand()*3,-60+rand()*118,4+rand()*4,.42,PI2/4+(rand()-.5)*.07))
 some(30,()=>put('skid',-52+rand()*104,-62.2+(rand()-.5)*4,4+rand()*4,.42,(rand()-.5)*.09))
 some(16,()=>put('skid',10+rand()*34,-26.4+(rand()-.5)*2.6,3+rand()*3,.38,(rand()-.5)*.2))
 some(34,()=>put('drip',-76+rand()*152,-160+rand()*220,.5+rand()*1.6,.4+rand()*.9,rand()*6.3))
 some(26,()=>put('spill',-76+rand()*152,-160+rand()*220,.35+rand()*1.5,.3+rand()*1.3,rand()*6.3))
 some(80,()=>put('scratch',-76+rand()*152,-160+rand()*220,.7+rand()*1.6,.7+rand()*1.6,rand()*6.3))
 some(16,()=>put('patch',(rand()<.5?-1:1)*(62+rand()*12),-158+rand()*216,.4+rand()*1.1,.3+rand()*.7,rand()*.4))
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),plate=new T.PlaneGeometry()
 for(const k in list){
  const skin=new T.MeshStandardMaterial({map:kinds[k],transparent:true,depthWrite:false,roughness:k==='spill'?.45:.8,polygonOffset:true,polygonOffsetFactor:-.8,polygonOffsetUnits:-2})
  finishOf.set(skin,false);daylight(skin)
  const mesh=new T.InstancedMesh(plate,skin,list[k].length)
  list[k].forEach(([x,z,w,d,r],i)=>mesh.setMatrixAt(i,m.compose(new T.Vector3(x,.0045,z),q.setFromEuler(e.set(-Math.PI/2,0,r)),new T.Vector3(w,d,1))))
  mesh.layers.set(1);mesh.renderOrder=1;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh)
 }
}
const PI2=Math.PI*2
// Marks run out towards their ends.
function fade(u,w,h){
 u.globalCompositeOperation='destination-in'
 const g=u.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.2,'#000');g.addColorStop(.75,'#000');g.addColorStop(1,'rgba(0,0,0,0)')
 u.fillStyle=g;u.fillRect(0,0,w,h);u.globalCompositeOperation='source-over'
}
