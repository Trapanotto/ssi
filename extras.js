// Everyday life around the plant: a break area, a table for value-added services, a
// route train, a cleaning robot on its rounds, parked cars and traffic on the road.
import * as T from 'three'
import {mobilePose,gait} from './crew.js'
import {yard} from './plan.js'
import {sees} from './sight.js'

// Distance beyond a short end of the site, as in landscape.js.
const end=(s,d)=>yard.mid+s*(yard.length/2+d)

const PI=Math.PI,sides=[-1,1]
export function buildExtras(api){
 const {goods,scene,north,daylight,box,tube,glow,group,plane,sign,logoPlate,solid,shadow,line,texture,range,round,cube,cyl,paint,timber,paperMat,labelMat,binMat,employee,tote,carton,K,D,W,S,Y,red,finishOf}=api
 const zinc=0xa9b0b3,blue=0x274f78,updates=[]
 // Laminate stays clean: no scuffs from the hall floor.
 const cloth=new T.MeshStandardMaterial({roughness:.97});finishOf.set(cloth,false);daylight(cloth)
 const laminate=new T.MeshStandardMaterial({roughness:.42});finishOf.set(laminate,false);daylight(laminate)

 // ---- Break area. Screens all round, one opening of four metres to the south.
 const X0=18.4,X1=31.6,Z0=-12.9,ZB=-5.4,cx=(X0+X1)/2,cz=(Z0+ZB)/2
 {
  const floor=texture(256,256,u=>{u.fillStyle='#5f6f78';u.fillRect(0,0,256,256);for(let i=0;i<2600;i++){u.fillStyle=['#5a6a73','#64747d','#6d7b83','#5c6d76'][i%4];u.fillRect(i*97%256,i*61%251,2,2)}})
  floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(8,5)
  const vinyl=new T.MeshStandardMaterial({map:floor,roughness:.55});finishOf.set(vinyl,false);daylight(vinyl)
  const mat=new T.Mesh(new T.PlaneGeometry(X1-X0,ZB-Z0),vinyl);mat.rotation.x=-PI/2;mat.position.set(cx,.008,cz);mat.receiveShadow=true;scene.add(mat)
  for(const [x,z,w,d] of [[cx,ZB,X1-X0,.06],[X0,cz,.06,ZB-Z0],[X1,cz,.06,ZB-Z0]])box(x,.008,z,w,.016,d,zinc)
  // Partition: panel below, glass above, a rail on top. Glass is the pane of the forklift gates.
  const glass=new T.MeshPhysicalMaterial({color:0xa9c6d2,metalness:.2,roughness:.12,opacity:.17,transparent:true,depthWrite:false});daylight(glass)
  const wall=(x,z,l,turn)=>{
   const g=group(x,0,z);g.rotation.y=turn
   box(0,.52,0,l,1.0,.06,0xc3c8c6,g,0,cube,laminate);box(0,2.36,0,l,.07,.08,D,g);box(0,1.03,0,l,.045,.08,D,g);box(0,.05,0,l,.10,.075,D,g)
   const n=Math.round(l/1.32);for(let i=0;i<=n;i++)box(-l/2+i*l/n,1.18,0,.055,2.36,.08,D,g)
   const p=new T.Mesh(new T.PlaneGeometry(l,1.3),glass);p.position.y=1.69;p.material.side=T.DoubleSide;g.add(p)
   range(60);for(let i=0;i<l/.30-1;i++)box(-l/2+.2+i*.30,1.52,.004,.16,.045,.004,0xeef1f1,g);range(300)
  }
  // Towards the hall the screen leaves a way in of four metres.
  for(const s of sides){wall(cx+s*4.3,ZB,4.6,0);solid(cx+s*4.3,ZB,4.6,.2)}
  // Jackets on hooks, two bags, waste bins.
  {const hx=X1-.12;box(hx,1.72,-10.6,.03,.10,1.7,0x8c6a45,scene,0,cube,timber);for(let i=0;i<4;i++){const q=-11.25+i*.44;box(hx-.05,1.66,q,.08,.02,.02,S);if(i===2)continue;const c=[0x2b3a49,0xc9661f,0,0x4a4f45][i];box(hx-.10,1.36,q,.09,.60,.30,c,scene,0,round,cloth);box(hx-.10,1.60,q,.10,.13,.36,c,scene,0,round,cloth);box(hx-.11,1.67,q,.11,.09,.16,c,scene,0,round,cloth);for(const e of sides)box(hx-.10,1.33,q+e*.185,.085,.56,.085,c,scene,0,round,cloth,e*.07);box(hx-.148,1.34,q,.004,.54,.012,0x15191c);if(i===1)for(const h of [1.22,1.36])box(hx-.147,h,q,.006,.05,.29,0xd5d9d8)}
   for(const [q,c] of [[-9.4,0x2f5f8c],[-9.0,0x3f6b4a],[-8.6,0x5b6266]]){box(hx-.2,.34,q,.32,.66,.32,c,scene,0,round);box(hx-.2,.68,q,.30,.03,.30,K,scene,0,round)}solid(hx-.2,-9,.36,1.15)}
  wall(cx,Z0,X1-X0,0);wall(X0,cz,ZB-Z0,PI/2);wall(X1,cz,ZB-Z0,PI/2)
  solid(cx,Z0,X1-X0,.2);solid(X0,cz,.2,ZB-Z0);solid(X1,cz,.2,ZB-Z0)
  sign('PAUSENBEREICH',cx,2.62,ZB-.1,3.0,.42,scene,0,'#274f78','#ffffff');for(const s of sides)tube(cx+s*1.35,1.42,ZB-.13,.05,2.84,.05,D);for(const s of sides)tube(cx+s*1.35,.02,ZB-.13,.34,.03,.34,D),solid(cx+s*1.35,ZB-.13,.3,.3)
  box(cx,2.62,ZB-.115,3.06,.48,.02,D)
  // Vending machines with a lit window full of goods.
  const front=(kind)=>texture(256,512,u=>{
   u.fillStyle=kind?'#7d1f22':'#16384f';u.fillRect(0,0,256,512);u.fillStyle='#0c1216';u.fillRect(16,54,170,350)
   for(let r=0;r<6;r++)for(let c=0;c<5;c++){const x=22+c*33,y=62+r*57;u.fillStyle='#dfe9ee';u.fillRect(16,y+47,170,3);u.fillStyle=kind?['#d9482b','#e7b52b','#3f7fb5','#5d9a4c','#efe9dc'][(r*2+c)%5]:['#c9332c','#eef2f3','#2f7f4d','#d98d22','#2c5fa5'][(r+c)%5];if(kind)u.fillRect(x+2,y+10,26,36);else{u.beginPath();u.roundRect(x+7,y+4,15,42,5);u.fill();u.fillStyle='#fff9';u.fillRect(x+9,y+20,11,9)}}
   u.fillStyle='#fff';u.font='bold 34px Arial';u.fillText(kind?'SNACKS':'GETRÄNKE',18,40);u.fillStyle='#1b2226';u.fillRect(196,96,48,120);u.fillStyle='#7fe0c0';u.fillRect(200,102,40,22);for(let i=0;i<12;i++){u.fillStyle='#c5ccd0';u.fillRect(200+i%3*14,132+Math.floor(i/3)*18,11,13)}u.fillStyle='#090c0e';u.fillRect(24,430,150,52)
  })
  ;[0,1].forEach(k=>{const x=X0+.72+k*1.02,z=Z0+.52;box(x,.94,z,.94,1.84,.80,k?0x7d1f22:0x16384f,scene,0,round);box(x,.03,z,.86,.06,.72,K);plane(front(k),x,.94,z+.405,.88,1.76);solid(x,z,.96,.84);shadow(x,z,1.5,1.4)})
  // Kitchenette: base units, worktop, sink, coffee machines, microwave, fridge.
  const kx=X0+4.3,kz=Z0+.40
  box(kx,.44,kz,2.9,.80,.60,0xd4d6d3,scene,0,cube,laminate);box(kx,.05,kz-.02,2.86,.10,.54,K);box(kx,.86,kz+.01,2.96,.04,.64,0x6d5a47,scene,0,cube,timber);solid(kx,kz,2.96,.66);shadow(kx,kz,3.5,1.3)
  for(let i=0;i<5;i++){box(kx-1.45+(i+.5)*.58,.45,kz+.304,.565,.74,.012,i===2?0xc9ccc9:0xdfe0dd,scene,0,cube,laminate);box(kx-1.45+(i+.5)*.58,.77,kz+.318,.16,.014,.02,S)}
  box(kx-.95,.875,kz,.50,.02,.40,0xc4cbcd);box(kx-.95,.872,kz+.01,.38,.024,.28,0x4e5659);tube(kx-.95,1.0,kz-.2,.026,.26,.026,S);box(kx-.95,1.12,kz-.12,.024,.024,.18,S)
  for(const [x,c] of [[.02,0x20262a],[.46,0xb9c0c2]]){box(kx+x,1.07,kz-.03,.32,.38,.42,c,scene,0,round);box(kx+x,1.13,kz+.182,.22,.09,.01,0x0c1114);glow(kx+x,1.15,kz+.189,.09,.03,.004,0x55c8ff);box(kx+x,.94,kz+.20,.22,.02,.12,S)}
  box(kx+1.05,1.03,kz-.02,.50,.30,.38,0xd9dcda);box(kx+1.0,1.03,kz+.172,.34,.24,.01,0x14191c)
  range(30);for(let i=0;i<9;i++)tube(kx-.42+(i%3)*.085,.92,kz-.16+Math.floor(i/3)*.085,.072,.09,.072,[0xf1f0ea,0x2f6b9b,0xc7452f][i%3]);range(300)
  box(kx+1.86,.92,kz,.62,1.84,.62,0xe4e7e6,scene,0,round,laminate);box(kx+1.86,.03,kz+.01,.58,.06,.60,K);box(kx+1.86,1.16,kz+.314,.58,.012,.01,0x8d9496);for(const h of [.8,1.45])box(kx+1.62,h,kz+.335,.024,.34,.03,S);solid(kx+1.86,kz,.64,.66)
  // Shift notices.
  const board=texture(512,320,u=>{u.fillStyle='#b98d5c';u.fillRect(0,0,512,320);for(let i=0;i<900;i++){u.fillStyle=i%2?'#a57a4b':'#c99d6b';u.fillRect(i*83%512,i*47%320,2,2)}
   const note=(x,y,w,h,c,t,r)=>{u.save();u.translate(x,y);u.rotate(r);u.fillStyle='#0003';u.fillRect(3,4,w,h);u.fillStyle=c;u.fillRect(0,0,w,h);u.fillStyle='#24313a';u.font='bold 17px Arial';u.fillText(t,9,24);u.fillStyle='#8b959b';for(let i=0;i<(h-40)/13;i++)u.fillRect(9,36+i*13,w*(.55+.3*((i*7)%3)/2),5);u.fillStyle='#c7332a';u.beginPath();u.arc(w/2,5,5,0,7);u.fill();u.restore()}
   note(20,22,150,200,'#fbfaf5','SCHICHTPLAN',-.01);note(190,18,130,96,'#ffe27a','Kaffeekasse!',.03);note(192,134,140,164,'#f4f6f7','MENÜPLAN',-.02);note(350,24,138,124,'#dff0e3','Fussballturnier',.02);note(346,170,146,124,'#fbfaf5','SICHERHEIT',-.015);note(30,240,130,62,'#cfe3f4','Velo zu verk.',.02)})
  plane(board,X0+8.4,1.62,Z0+.055,1.9,1.18);for(const s of sides){box(X0+8.4,1.62+s*.60,Z0+.05,1.96,.035,.03,0x8c6a45);box(X0+8.4+s*.97,1.62,Z0+.05,.035,1.23,.03,0x8c6a45)}
  // Radio with the clock.
  tube(X0+10.6,1.95,Z0+.075,.36,.05,.36,W,scene,0,PI/2);tube(X0+10.6,1.95,Z0+.07,.39,.045,.39,K,scene,0,PI/2);range(30);for(let i=0;i<12;i++)box(X0+10.6+.145*Math.sin(i*PI/6),1.95+.145*Math.cos(i*PI/6),Z0+.102,.008,i%3?.018:.034,.003,K,scene,-i*PI/6);box(X0+10.6+.03,1.95+.03,Z0+.104,.010,.09,.003,K,scene,-.8);box(X0+10.6-.05,1.95+.03,Z0+.105,.007,.12,.003,K,scene,1.05);range(300)
  // Tables and chairs. A chair faces the table; 'turn' is where the sitter looks.
  const chair=(x,z,turn,c)=>{const g=group(x,0,z);g.rotation.y=turn;box(0,.455,0,.43,.035,.42,c,g,0,round);box(0,.80,.205,.42,.32,.03,c,g,0,round,paint,-.13);for(const s of sides){tube(s*.19,.22,-.17,.024,.45,.024,S,g,0,.05);tube(s*.19,.42,.20,.024,.86,.024,S,g,0,-.09);}shadow(0,0,.8,.8,g);solid(x,z,.44,.44)}
  const seats=[]
  const table=(x,z,shape)=>{
   if(shape){tube(x,.735,z,1.16,.03,1.16,0xd7c3a0,scene);tube(x,.38,z,.075,.70,.075,D);tube(x,.02,z,.62,.03,.62,D);solid(x,z,1.0,1.0)}
   else{box(x,.735,z,1.7,.03,.82,0xd7c3a0,scene,0,cube,timber);for(const s of sides)for(const e of sides)box(x+s*.78,.36,z+e*.34,.045,.72,.045,D);solid(x,z,1.7,.82)}
   shadow(x,z,2.2,1.8)
  }
  const cs=[0x33506b,0x33506b,0x59636a,0x33506b]
  table(21.0,-8.5);[[-.42,1],[.42,1],[-.42,-1],[.42,-1]].forEach(([dx,s],i)=>{chair(21+dx,-8.5+s*.62,s>0?0:PI,cs[i%2]);seats.push([21+dx,-8.5+s*.62,s>0?0:PI])})
  table(25.3,-7.6,true);for(let i=0;i<4;i++){const a=.5+i*PI/2,x=25.3+Math.sin(a)*.84,z=-7.6+Math.cos(a)*.84;chair(x,z,a,cs[2+i%2]);seats.push([x,z,a])}
  table(29.2,-9.2);[[-.42,1],[.42,1],[-.42,-1],[.42,-1]].forEach(([dx,s],i)=>{chair(29.2+dx,-9.2+s*(i===1?.95:.62),(s>0?0:PI)+(i===1?.4:0),cs[(i+1)%4]);seats.push([29.2+dx,-9.2+s*.62,s>0?0:PI])})
  // What people leave on tables.
  const mug=(x,z,c)=>{range(36);tube(x,.796,z,.078,.092,.078,c);tube(x,.838,z,.062,.012,.062,0x2c1a10);range(300)}
  const paper=(x,z,w,d,c,r=0)=>{range(36);box(x,.7525,z,w,.004,d,c,scene,0,cube,paint,0,r);range(300)}
  mug(20.72,-8.22,0xf1f0ea);mug(21.3,-8.80,0x2f6b9b);mug(25.1,-7.35,0xc7452f);mug(29.55,-9.45,0xf1f0ea);paper(21.2,-8.36,.21,.30,0xf4f3ee,.2);paper(29.0,-9.05,.40,.29,0xe7e4d8,.12);paper(29.02,-9.03,.18,.12,0xb0563c,.12)
  range(36);box(25.5,.79,-7.75,.19,.075,.13,0x3f7fb5,scene,0,round);box(25.5,.83,-7.75,.17,.012,.115,0xe8ecec,scene,0,round);tube(20.6,.86,-8.7,.066,.22,.066,0x9fd0dd);tube(20.6,.98,-8.7,.03,.03,.03,0x1d62a8);range(300)
  // Lockers for private things and a coat rail in the corner.
  for(let i=0;i<5;i++){const x=X1-.32-i*.42,z=Z0+.36;box(x,.96,z,.40,1.82,.48,0xb4babb,scene,0,cube,laminate);box(x,.96,z+.245,.385,1.78,.012,[0x33506b,0x8f9a9e][i%2]);for(let k=0;k<4;k++)box(x,1.62+k*.04,z+.253,.2,.012,.004,K);box(x+.13,.98,z+.256,.03,.09,.02,S)}solid(X1-1.16,Z0+.36,2.1,.5);shadow(X1-1.16,Z0+.36,2.6,1.1)
  // Three people on their break and one at the coffee machine.
  const rest=(k,index,habit)=>{
   const [x,z,a]=seats[k],p=group(x,.012,z);p.rotation.y=a
   const model=employee(p,index,'pause'),pose=mobilePose(model,true);model.typing=true;pose.glance=.5
   const cup=habit===1?group(0,0,0,p):null;if(cup){range(36);tube(0,0,0,.078,.092,.078,0xf1f0ea,cup);range(300)}
   updates.push((t,eye)=>{if((x-eye.x)**2+(z-eye.z)**2>70**2)return
    const q=t+k*7.3,talk=Math.sin(q*.21+k)*.32;model.lap=habit===2?.95:.30+.3*T.MathUtils.smoothstep(Math.sin(q*.13),.2,.6);model.recline=.10+.02*Math.sin(q*.7)
    pose(.008*Math.sin(q*.6),-.41+.006*Math.sin(q*.9),.80,.13,0,0,talk);if(cup)cup.position.set(-.21,.784,-.52)})
  }
  rest(0,1,0);rest(2,2,1);rest(5,3,2)
  {const p=group(kx+.25,0,kz+.82),pose=mobilePose(employee(p,0,'pause'),false);solid(kx+.25,kz+.82,.5,.4);shadow(0,0,.9,.8,p)
   updates.push((t,eye)=>{if((kx-eye.x)**2+(kz-eye.z)**2>70**2)return;const w=T.MathUtils.smoothstep(Math.sin(t*.27),-.2,.35);pose.life=t;pose.loose=pose.glance=1-w;pose(.02*Math.sin(t*.5)*w,-.42*w-.18*(1-w),.98+.02*Math.sin(t*1.1),.13,0,0,.3*(1-w)*Math.sin(t*.31))})}
 }

 // ---- Value-added services: two benches, labels, display building, goods behind.
 {
  const x0=35.0,z=-10.9
  line(x0+4.6,-5.6,12.4,.09);line(x0+4.6,-13.1,12.4,.09);for(const x of [x0-1.6,x0+10.8])line(x,-9.35,.09,7.5)
  sign('KONFEKTIONIERUNG',x0+4.6,.013,-5.15,4.6,.5,scene,0,'transparent','#ffd400',-PI/2)
  // Steel frame over the benches carries lights and signs.
  for(const x of [x0-.9,x0+3.0,x0+6.9]){tube(x,1.35,z-.5,.06,2.7,.06,S)}box(x0+3.0,2.68,z-.5,7.9,.06,.06,S);box(x0+3,2.44,z-.45,7.8,.05,.05,S)
  sign('KONFEKTIONIERUNG  ·  DISPLAYBAU',x0+3,2.95,z-.45,4.4,.40,scene,0,'#ffd400','#14202a');box(x0+3,2.95,z-.47,4.46,.46,.02,D)
  const screen=texture(256,170,u=>{u.fillStyle='#10212f';u.fillRect(0,0,256,170);u.fillStyle='#ffe000';u.fillRect(0,0,256,5);u.fillStyle='#fff';u.font='bold 21px Arial';u.fillText('DISPLAY 24 × ALBA',14,38);u.fillStyle='#a9c0cf';u.font='17px Arial';['1  Tray falten','2  24 Stk. einsetzen','3  Etikett rechts'].forEach((s,i)=>u.fillText(s,14,68+i*24));u.fillStyle='#35c79c';u.fillRect(14,132,150,24);u.fillStyle='#24394b';u.fillRect(164,132,78,24)})
  for(const k of [0,1]){
   const x=x0+1+k*4
   box(x,.88,z,2.3,.05,.85,0xc8b28e,scene,0,cube,timber);box(x,.78,z,2.2,.10,.74,zinc);for(const s of sides){box(x+s*1.05,.40,z-.3,.06,.8,.06,blue);box(x+s*1.05,.40,z+.3,.06,.8,.06,blue);box(x+s*1.05,.03,z,.08,.05,.8,D)}box(x,.26,z-.05,2.1,.03,.6,zinc)
   solid(x,z,2.3,.86);shadow(x,z,3,1.6);glow(x,2.40,z-.42,1.4,.03,.11,0xfff6e2)
   plane(screen,x+.78,1.42,z-.36,.44,.29);box(x+.78,1.42,z-.38,.48,.33,.035,K,scene,0,round);tube(x+.78,1.1,z-.42,.03,.5,.03,S)
   range(60)
   // Small bins in front of the operator, tape dispenser, scale or label printer.
   for(let i=0;i<4;i++)box(x-.95+i*.26,1.02,z-.17,.24,.15,.22,[0xffd414,0x2f5f8c,0xb8402f,0x4f6d58][(i+k)%4],scene,0,cube,binMat)
   if(k){box(x+.45,.98,z-.05,.42,.14,.36,0xdadedd,scene,0,round);box(x+.45,1.06,z-.05,.36,.02,.32,S);box(x+.45,1.0,z+.135,.18,.06,.01,0x0f1c16)}else{box(x+.42,1.02,z-.05,.26,.22,.30,0x2a3035,scene,0,round);box(x+.42,1.0,z+.11,.14,.05,.012,W)}
   box(x-.86,.95,z+.18,.09,.09,.20,0x24303a,scene,0,round);tube(x-.86,.98,z+.17,.11,.05,.11,0xc9a274,scene,PI/2)
   // Displays being filled: a tray with rows of retail packs.
   const full=k?9:15
   box(x-.12,.94,z+.05,.60,.07,.40,0xe7e3d8,scene,0,cube,paperMat);box(x-.12,1.17,z-.14,.60,.40,.012,0xb8402f,scene,0,cube,paperMat);sign('ALBA',x-.12,1.27,z-.132,.36,.13,scene,0,'transparent','#ffffff')
   for(let i=0;i<full;i++)box(x-.35+i%5*.115,1.04,z-.05+Math.floor(i/5)*.115,.105,.17,.10,[0xb8402f,0x2f7a86,0xd39a2e][Math.floor(i/5)],scene,0,cube,paperMat)
   for(let i=0;i<7;i++)box(x-.5+.018*(i%3),.29+i*.022,z,.62,.02,.42,i%2?0xc9a274:0xd6b184,scene,0,cube,paperMat);box(x+.45,.39,z,.5,.24,.42,0xc9a274,scene,0,cube,paperMat)
   range(300)
   box(x,.011,z+.95,1.9,.02,.95,0x2b3033);for(const e of sides)box(x,.012,z+.95+e*.45,1.9,.022,.05,Y)
  }
  // The worker takes packs from the bin and sets them into the tray.
  {const x=x0+1,p=group(x-.05,.02,z+.64),pose=mobilePose(employee(p,3,undefined),false),pack=group();solid(x-.05,z+.64,.5,.4);shadow(0,0,.9,.8,p)
   box(0,0,0,.105,.17,.10,0xd39a2e,pack,0,cube,paperMat)
   updates.push((t,eye)=>{if((x-eye.x)**2+(z-eye.z)**2>70**2)return
    const u=t%6.4/6.4,s=T.MathUtils.smoothstep,out=s(u,.06,.24)-s(u,.36,.58),side=.34*(s(u,.02,.22)-s(u,.32,.52)),h=.10*Math.sin(PI*s(u,.24,.56))
    const w=-.50-.27*out,y=1.05+h;pose.life=t;pose.loose=0;pose.side=0
    pose(-side,w,y,.062,0,0,.12*Math.sin(t*.4)-side*.5)
    pack.visible=u>.20&&u<.62;pack.position.set(p.position.x-side,y,p.position.z+w)})}
  // Gravity flow rack behind: six channels of cartons per level.
  const fx=x0+9.0,fz=-10.2
  for(const s of sides)for(const e of [-1,0,1]){box(fx+s*1.25,1.05,fz+e*1.0,.07,2.1,.07,blue)}
  for(let l=0;l<3;l++){const g=group(fx,.45+l*.62,fz);g.rotation.x=.07;for(const s of sides){box(s*1.22,0,0,.05,.09,2.2,S,g)}for(let c=0;c<=5;c++)box(-1.2+c*.48,.05,0,.02,.06,2.2,Y,g);box(0,-.02,1.09,2.44,.09,.04,0xe27423,g);range(45);for(let c=0;c<5;c++)for(let j=0;j<11;j++)tube(-.96+c*.48,.03,-1+j*.2,.035,.42,.035,S,g,PI/2);range(90)
   for(let c=0;c<5;c++)for(let j=0;j<4+((c*3+l)%3)-1;j++){const h=.22+.05*((c+l)%3);box(-.96+c*.48,.05+h/2,.86-j*.43,.38,h,.38,[0xd6b083,0xeef0ee,0xb8402f,0xc89d6b,0x2f6b9b][(c+l*2)%5],g,0,cube,paperMat);box(-.96+c*.48,.05+h*.5,1.052-j*.43,.14,.08,.004,W,g,0,cube,labelMat)};range(300)}
  solid(fx,fz,2.7,2.3);shadow(fx,fz,3.4,3)
  const put=(name,x,zz,turn)=>{const k=goods.kinds[name];range(110);goods.put({...k,tint:k.tints[0]},x,.168,zz,scene,turn);range(300);api.pallet(x,zz,0)}
  // Finished sales displays: base, four trays of goods, header card. One is half built.
  for(let i=0;i<5;i++){
   const x=x0+3.35+i*.74,zz=-6.42+(i%2)*.03,built=[4,4,3,4,1][i],c=[0xb8402f,0x2f7a86,0xb8402f,0xd39a2e,0x2f7a86][i];range(90)
   // Price strips and printed packs.
   range(30);for(let l=0;l<built;l++)for(let k=0;k<5;k++){box(x-.215+k*.108,.542+l*.25,zz+.192,.07,.03,.002,W);box(x-.215+k*.108,.625+l*.25,zz+.1515,.066,.05,.002,[0xf3efe2,0xffe08a,0xf3efe2,0xb8402f][(l+i)%4]);box(x-.215+k*.108,.575+l*.25,zz+.1515,.05,.012,.002,0x24292c)}range(90)
   box(x,.075,zz,.60,.05,.40,0xb98d62,scene,0,cube,timber);for(const s of sides)box(x+s*.24,.03,zz,.09,.06,.38,0xa87e55,scene,0,cube,timber)
   box(x,.30,zz,.58,.40,.38,c,scene,0,cube,cloth)
   for(let l=0;l<built;l++){const y=.51+l*.25;box(x,y,zz,.58,.02,.38,0xe7e3d8,scene,0,cube,cloth);box(x,y+.03,zz+.185,.58,.07,.01,c,scene,0,cube,cloth);for(const s of sides)box(x+s*.285,y+.12,zz-.02,.012,.25,.34,c,scene,0,cube,cloth);range(40);for(let k=0;k<10;k++)if((k*7+l*3+i)%11)box(x-.215+k%5*.108,y+.095,zz+.09-Math.floor(k/5)*.15,.098,.16,.12,[0xb8402f,0x2f7a86,0xd39a2e,0xeeeae0][(l+i)%4],scene,0,cube,cloth);range(90)}
   box(x,.31+(built*.25+.2)/2+.10,zz-.185,.58,built*.25+.2,.012,c,scene,0,cube,cloth)
   if(built===4){box(x,1.66,zz-.18,.58,.26,.014,c,scene,0,cube,cloth);sign('ALBA',x,1.66,zz-.171,.42,.17,scene,0,'transparent','#ffffff')}
   solid(x,zz,.62,.42);range(300)
  }
  shadow(x0+4.83,-6.42,4.2,1.1)
  put('retail',x0-.9,-6.55,.02);put('mixed',x0+6.7,-7.6,-.02);put('white',x0+8.3,-7.5,.01)
 }

 // ---- People under way. Two walk the green path between the shuttle building's docks,
 // one counts stock in the reserve racks, a guide shows visitors around.
 const paces=[]
 function walker(route,index,outfit,hold){
  // route: [x, z, pause in s, where to look during the pause (radians) or undefined]
  const p=group(route[0][0],hold.y||0,route[0][1]),pose=mobilePose(employee(p,index,outfit),false),m={k:0,wait:hold.start||0,v:0,a:route[0][3]??0,spin:0,step:0,stride:0,x:route[0][0],z:route[0][1],push:hold.tool==='cart',busy:hold.always?1:0}
  const push=hold.tool==='cart',tool=hold.tool&&!push?group(0,1.02,-.37,p):null,wheels=[]
  if(push){
   // Waste cage on castors: flattened cartons and film, handle at 1.02 m.
   const c=group(0,0,-.98,p);range(90);box(0,.17,0,.70,.05,.86,0x274f78,c);for(const s of sides)for(const e of sides)box(s*.33,.70,e*.41,.035,1.08,.035,0x274f78,c)
   for(const h of [.55,.90,1.22]){for(const s of sides){box(s*.33,h,0,.02,.02,.82,0x274f78,c);if(s<0)box(0,h,s*.41,.66,.02,.02,0x274f78,c)}}
   for(let i=0;i<9;i++)box(-.25+i*.052,.58+(i*5%4)*.03,.02,.022,.78+(i*7%5)*.05,.70-(i*3%4)*.05,i%3?0xc9a274:0xb58c5f,c,((i*5)%3-1)*.04,cube,cloth);box(.255,.42,.05,.14,.44,.66,0xd8dfe2,c,0,round)
   box(0,1.02,.53,.56,.03,.03,K,c,0,round);for(const s of sides)box(s*.26,1.02,.47,.025,.025,.13,0x274f78,c)
   for(const s of sides)for(const e of sides){const w=group(s*.28,.07,e*.34,c);tube(0,0,0,.13,.035,.13,K,w,PI/2);tube(0,0,0,.06,.04,.06,S,w,PI/2);box(s*.28,.135,e*.34,.05,.05,.06,S,c);wheels.push(w)}
   sign('KARTON  ·  FOLIE',0,.80,-.425,.5,.12,c,PI,'#274f78','#ffffff');range(300);shadow(0,-.98,1.3,1.5,p)
  }
  if(tool){range(40);if(hold.tool==='scanner'){box(0,0,0,.075,.03,.17,Y,tool,0,round);box(0,.017,.01,.06,.004,.10,K,tool);glow(0,.020,-.01,.05,.002,.06,0x9fe8d0,tool)}else{box(0,0,0,.255,.012,.185,K,tool,0,round);glow(0,.0072,0,.23,.001,.16,0xb9d6e4,tool)}range(300);tool.rotation.x=.6}
  shadow(0,0,.9,.8,p)
  paces.push((dt,eye)=>{
   const next=route[(m.k+1)%route.length],here=route[m.k];let want=0,face=m.a
   if(m.wait>0){m.wait-=dt;if(here[3]!==undefined)face=here[3]}
   else{
    const dx=next[0]-m.x,dz=next[1]-m.z,d=Math.hypot(dx,dz);face=Math.atan2(-dx,-dz)
    const off=face-m.a-2*PI*Math.round((face-m.a)/(2*PI)),reach=push?1.5:.9,block=eye&&Math.hypot(eye.x-m.x+Math.sin(m.a)*reach,eye.z-m.z+Math.cos(m.a)*reach)<(push?1.15:.95)
    want=block||Math.abs(off)>.9?0:Math.min(hold.speed||1.28,Math.sqrt(2*1.7*Math.max(0,d-.005)))
    if(d<.03){m.k=(m.k+1)%route.length;m.wait=route[m.k][2];want=0}
    const ds=Math.min(d,m.v*dt);if(d>1e-6){m.x+=dx/d*ds;m.z+=dz/d*ds}
    m.step+=ds*gait/Math.max(.35,m.stride);for(const w of wheels)w.rotation.x-=ds/.065
   }
   m.v+=Math.max(-3*dt,Math.min(1.8*dt,want-m.v));if(m.wait>0)m.v=0
   const off=face-m.a-2*PI*Math.round((face-m.a)/(2*PI)),rate=Math.sign(off)*Math.min(2.4,Math.sqrt(8*Math.abs(off)));m.spin+=Math.max(-7*dt,Math.min(7*dt,rate-m.spin));m.a+=Math.abs(off)<Math.abs(m.spin*dt)?off:m.spin*dt
   const turn=Math.abs(off)>.05?Math.abs(m.spin):0;m.step+=turn*dt*1.9;const s=Math.max(Math.min(1,m.v/1.1),Math.min(.38,turn*.32));m.stride+=Math.max(-4*dt,Math.min(4*dt,s-m.stride))
   m.busy+=Math.max(-1.6*dt,Math.min(1.6*dt,(tool&&(hold.always||m.wait>0&&here[3]!==undefined)?1:0)-m.busy))
  })
  updates.push((t,eye)=>{
   p.position.set(m.x,hold.y||0,m.z);p.rotation.y=m.a;if((m.x-eye.x)**2+(m.z-eye.z)**2>75**2)return
   const b=T.MathUtils.smoothstep(m.busy,0,1);pose.life=t+index*3.1;pose.loose=push?0:1-b;pose.glance=m.wait>0?1-.6*b:0
   const y=1.0+.16*b*T.MathUtils.smoothstep(Math.sin(t*.9),.1,.6)*(hold.tool==='scanner'?1:0)
   if(push){pose(0,-.45,1.02,.2,m.step,m.stride,m.wait>0?.2*Math.sin(t*.37):0);return}
   pose(0,-.36,y,hold.tool==='scanner'?.055:.135,m.step,m.stride,m.wait>0?.15*Math.sin(t*.37):0);if(tool){tool.visible=b>.5;tool.position.y=y+.035;tool.position.z=-.385}
  })
  return m
 }
 const walkers=[
  walker([[59.85,-11.4,5,PI/2],[59.85,20.6,3,-PI/2],[58.75,20.6,0],[58.75,-11.4,0]],1,undefined,{start:2}),
  walker([[58.75,14,0],[58.75,-10.4,6,PI/2],[59.85,-10.4,0],[59.85,19.4,4,PI/2],[58.75,19.4,0]],6,undefined,{tool:'tablet',always:true,start:1,speed:1.12})]
 walkers.push(walker([[-59.3,4.5,9,0],[-59.3,21.5,7,PI]],2,undefined,{tool:'cart',start:3,speed:1.05}))
 {const stops=[];for(let i=0;i<9;i++)stops.push([27.4+i*3.1,53.0,7+i%3*2,i%2?PI:0]);for(let i=7;i>0;i--)stops.push([27.4+i*3.1-1.2,53.0,6+i%2*3,i%2?0:PI]);walkers.push(walker(stops,7,undefined,{tool:'scanner',speed:1.05}))}
 {
  // The group stands beside the path with a view of the shuttle racking.
  const at=[[62.9,-3.2],[63.6,-1.9],[62.6,-.9]],guide=[61.6,-2.4]
  const stand=(x,z,a,index,outfit,tablet)=>walkers.push(walker([[x,z,1e9,a]],index,outfit,{tool:tablet,start:1e9}))
  at.forEach(([x,z],i)=>{stand(x,z,Math.atan2(x-guide[0],z-guide[1])*.7+.5,i+4,'besuch');solid(x,z,.5,.5)})
  stand(...guide,-PI/2-.25,3,undefined,'tablet');solid(...guide,.5,.5)
 }

 // Goods-in desk: papers, scanner cradle, screen; the checker compares and books.
 {const x=-77.6,q=-3.4;box(x,1.06,q,.55,.04,.95,0xc8b28e,scene,0,cube,timber);box(x-.05,.53,q,.42,1.02,.80,0x5b6a74,scene,0,round);box(x-.2,1.33,q+.1,.03,.32,.50,K,scene,0,round);plane(texture(256,160,u=>{u.fillStyle='#10212f';u.fillRect(0,0,256,160);u.fillStyle='#ffe000';u.font='bold 22px Arial';u.fillText('WARENEINGANG',14,32);u.fillStyle='#d9e6ee';u.font='17px Arial';['Avis 48213    12 Pal.','geprüft        9','gesperrt      1'].forEach((t,i)=>u.fillText(t,14,66+i*30))}),x-.18,1.33,q+.1,.46,.28,scene,PI/2)
  range(40);box(x+.10,1.085,q-.25,.21,.012,.30,0xf4f3ee);box(x+.06,1.10,q+.32,.10,.05,.17,Y,scene,0,round);range(300)
  sign('ANNAHME',x-.24,2.3,q,1.1,.30,scene,PI/2,'#274f78','#ffffff');solid(x,q,.6,1.0);shadow(x,q,1.2,1.6);for(const e of [-1.15,0,1.15]){const bx=x+1.55,bz=q+e;tube(bx,.5,bz,.16,1.0,.16,Y);for(const h of [.35,.62,.89])tube(bx,h,bz,.164,.09,.164,K);tube(bx,.012,bz,.30,.024,.30,S);solid(bx,bz,.24,.24);shadow(bx,bz,.7,.7)}
  walkers.push(walker([[x+.72,q-.1,1e9,PI/2]],10,undefined,{tool:'scanner',start:1e9}));solid(x+.72,q-.1,.5,.5)}

 // ---- North corner of the west yard: shelter with bench, bicycles, skip, two people.
 {const g0=-1.196,x=-83.2,q=-236.5,galv=0xa9b0b3
  range(230)
  for(const s of sides)for(const e of sides)box(x+s*1.15,g0+1.15,q+e*1.9,.07,2.3,.07,galv)
  box(x,g0+2.36,q,2.7,.06,4.3,0x4d5a63,scene,.05);for(const e of [-1,0,1])box(x,g0+2.29,q+e*1.9,2.4,.07,.05,galv)
  box(x+1.15,g0+1.10,q,.03,1.9,3.7,0x8fa6b0,scene,0,cube,laminate);for(let i=0;i<5;i++)box(x+1.12,g0+1.10,q-1.8+i*.9,.05,1.95,.04,galv)
  box(x+.75,g0+.47,q-.5,.38,.05,2.0,0x9c7347,scene,0,cube,timber);for(const e of sides)box(x+.75,g0+.22,q-.5+e*.8,.32,.44,.06,galv)
  tube(x+.80,g0+.50,q+1.35,.24,1.0,.24,0x5b6266);tube(x+.80,g0+1.01,q+1.35,.26,.03,.26,K)
  sign('RAUCHERBEREICH',x-1.32,g0+2.12,q,1.5,.22,scene,-PI/2,'#274f78','#ffffff');solid(x+1.0,q,.8,4);shadow(x,q,4,5.6,group(0,g0,0))
  // Bicycle stand: five hoops, three bicycles.
  const bike=(bx,bz,c)=>{const b=group(bx,g0,bz);b.rotation.y=PI/2;b.rotation.x=.06;range(70)
   const bar=(x1,y1,x2,y2,w,c)=>box((x1+x2)/2,(y1+y2)/2,0,Math.hypot(x2-x1,y2-y1),w,w,c,b,Math.atan2(y2-y1,x2-x1))
   for(const s of sides){for(let k=0;k<16;k++){const a=(k+.5)*PI/8;box(s*.52+.335*Math.cos(a),.35+.335*Math.sin(a),0,.030,.136,.030,0x16191b,b,a)}for(let k=0;k<6;k++)box(s*.52,.35,0,.64,.004,.004,0xb7bdc0,b,k*PI/6);tube(s*.52,.35,0,.05,.09,.05,S,b,0,PI/2)}
   bar(-.52,.35,-.08,.30,.022,c);bar(-.08,.30,-.22,.78,.032,c);bar(-.52,.35,-.20,.74,.018,c);bar(-.08,.30,.36,.68,.036,c);bar(-.20,.74,.34,.79,.032,c);bar(.52,.35,.34,.86,.030,K);bar(-.22,.78,-.25,.92,.026,S)
   box(-.25,.94,0,.26,.05,.14,K,b,0,round);box(.36,.98,0,.03,.03,.56,S,b);for(const s of sides)box(.31,.98,s*.24,.10,.032,.032,K,b);box(.35,.92,0,.03,.14,.03,S,b);tube(-.08,.30,0,.17,.02,.17,S,b,0,PI/2);for(const s of sides)box(-.08+s*.08,.30-s*.13,s*.10,.09,.02,.09,K,b);range(230)}
  for(let i=0;i<5;i++){const bz=-231.6+i*.75;for(const s of sides)tube(-81.6+s*.32,g0+.38,bz,.045,.76,.045,galv);box(-81.6,g0+.76,bz,.68,.045,.045,galv)}
  bike(-81.75,-231.45,0x2f6d8f);bike(-81.7,-229.95,0x9c2d25);bike(-81.8,-229.2,0x24292c);solid(-81.7,-230.1,1.9,3.6)
  // Skip of seven cubic metres with timber waste.
  const sx=-88.6,sz=-228.6,c=0x2f6b45
  for(const s of sides)box(sx,g0+.075,sz+s*.55,2.0,.15,.14,0x23462f);box(sx,g0+.20,sz,2.1,.10,1.7,c);shadow(sx,sz,2.7,2.1,group(0,g0+.004,0));for(let i=0;i<6;i++)box(sx-1.5+(i*41%29)/10,g0+.02,sz-1.25-(i*17%7)*.05,.32+(i%3)*.2,.03,.08,i%2?0xb08a5e:0x8f7350,scene,0,cube,timber,0,i*1.3);for(const s of sides){for(let i=0;i<12;i++)box(sx,g0+.22+i*.1,sz+s*.88,2.12+i*.104,.102,.05,c);for(let i=0;i<3;i++)box(sx-.9+i*.9,g0+.80,sz+s*.92,.07,1.2,.05,0x2a5f3d);box(sx,g0+1.43,sz+s*.89,3.5,.09,.10,c);box(sx+s*1.40,g0+.80,sz,.05,1.42,1.76,c,scene,-s*.48);tube(sx+s*.75,g0+1.05,sz+.97,.10,.16,.10,K,scene,0,PI/2);tube(sx+s*.75,g0+1.05,sz-.97,.10,.16,.10,K,scene,0,PI/2)}
  for(let i=0;i<16;i++)box(sx-1.15+(i*37%23)/10,g0+1.22+(i*7%5)*.07,sz-.5+(i*53%11)/10,.9+(i%4)*.22,.025,.10,i%3?0xb08a5e:0x8f7350,scene,((i*7)%5-2)*.12,cube,timber,0,(i*61%31)/10)
  box(sx-.4,g0+1.30,sz+.1,1.1,.10,.75,0xb08a5e,scene,.18,cube,timber,.1,.3);sign('ALTHOLZ',sx+.45,g0+.85,sz-.912,.74,.24,scene,PI,'#ffffff','#22303a');solid(sx,sz,3.6,2);shadow(sx,sz,5,3.4,group(0,g0,0));range(300)
  walkers.push(walker([[x-.15,q+.5,1e9,PI/2]],9,undefined,{start:1e9,y:g0}))
  walkers.push(walker([[-92.6,-242.2,14,.4],[-86,-233.4,0],[-85.7,-226.5,11,PI/2],[-86,-233.4,0]],8,undefined,{tool:'tablet',start:6,speed:1.2,y:g0}))
 }

 // ---- Maintenance: electric scissor lift at the east wall, a technician at a junction box.
 {const x=78.35,q=-3.3,H=4.35,orange=0xe2701f,g=group(x,0,q);range(110)
  box(0,.36,0,.74,.30,2.20,orange,g,0,round);box(0,.24,0,.60,.16,1.7,D,g);for(const e of sides)box(0,.58,e*1.0,.70,.14,.16,D,g)
  for(const s of sides)for(const e of sides){tube(s*.33,.19,e*.80,.38,.13,.38,0x23272a,g,0,0);tube(s*.33,.19,e*.80,.38,.13,.38,0x23272a,g,PI/2);tube(s*.40,.19,e*.80,.18,.02,.18,S,g,PI/2)}
  // Five pairs of arms, pins at the joints.
  const n=5,step=(H-.75)/n,len=1.86,run=Math.sqrt(len*len-step*step),tilt=Math.atan2(step,run)
  for(let i=0;i<n;i++)for(const s of sides)for(const e of sides){const y=.66+(i+.5)*step;box(s*(e>0?.26:.20),y,0,.045,.09,len,e>0?0x3b4146:0x4c5459,g,0,cube,paint,e*tilt)
   if(e>0){tube(s*.23,y,0,.06,.14,.06,S,g,PI/2);for(const k of sides)tube(0,y-step/2,k*run/2,.045,.56,.045,S,g,PI/2)}}
  tube(0,1.5,.15,.10,1.35,.10,S,g,0,.72)
  // Platform with guard rail, toe board and control box.
  box(0,H,0,.78,.09,2.26,orange,g);box(0,H+.055,0,.72,.02,2.2,0x6b7276,g)
  for(const s of sides){for(const h of [.55,1.10])box(s*.37,H+h,0,.035,.035,2.24,orange,g);box(s*.375,H+.13,0,.015,.15,2.24,orange,g);for(const e of [-1,-.33,.33,1])box(s*.37,H+.57,e*1.10,.035,1.10,.035,orange,g)}
  for(const e of sides){for(const h of [.55,1.10])box(0,H+h,e*1.10,.74,.035,.035,orange,g);box(0,H+.13,e*1.115,.74,.15,.015,orange,g)}
  box(-.30,H+1.02,.80,.18,.22,.26,K,g,0,round);box(-.31,H+1.15,.80,.05,.06,.05,red,g,0,round)
  box(.12,H+.17,-.80,.26,.20,.42,red,g,0,round);box(.12,H+.30,-.80,.03,.05,.26,K,g,0,round)
  sign('HAUSTECHNIK',-.376,.40,0,1.1,.17,g,-PI/2,'#e2701f','#ffffff');range(300)
  // Open junction box on the wall with a loose cable end.
  const bx=79.52;box(bx,H+1.32,q,.14,.52,.42,0xc9cfd0,scene,0,round);box(bx-.075,H+1.32,q,.01,.46,.36,0x3b4449);for(let i=0;i<4;i++)box(bx-.085,H+1.44-i*.08,q,.02,.045,.30,[W,0x2f6b9b,W,red][i]);box(bx-.10,H+1.32,q+.40,.03,.50,.40,0xbfc6c8,scene,0,round);tube(bx+.02,H+2.6,q,.04,2.1,.04,S)
  // Cones and chain keep a strip of floor clear.
  const cones=[[76.9,-5.1],[76.9,-3.3],[76.9,-1.5],[78.7,-5.2],[78.7,-1.4]]
  for(const [cx,cz] of cones){box(cx,.02,cz,.34,.04,.34,K);for(let i=0;i<7;i++)tube(cx,.07+i*.075,cz,.25-i*.031,.077,.25-i*.031,i===3||i===4?0xf4f4f0:0xe8551f);solid(cx,cz,.3,.3)}
  for(let k=0;k<2;k++)for(let i=0;i<12;i++){const u=(i+.5)/12,z=cones[k][1]+u*1.8;box(76.9,.52-.18*(1-(2*u-1)**2),z,.025,.03,.155,i%2?red:W,scene,0,cube,paint,.72*(2*u-1)*.45)}
  for(const e of sides)for(let i=0;i<12;i++){const u=(i+.5)/12,a=76.9+u*1.8;box(a,.52-.18*(1-(2*u-1)**2),q+e*(1.8+.1*u),.155,.03,.025,i%2?red:W,scene,.72*(2*u-1)*.45)}
  tube(76.2,.60,q,.035,1.2,.035,S);tube(76.2,.02,q,.36,.04,.36,K);box(76.2,1.28,q,.03,.44,.62,Y,scene,0,round);sign('ARBEITEN IN DER HÖHE',76.183,1.36,q,.56,.10,scene,-PI/2,'#ffd400','#14181b');sign('Durchgang gesperrt',76.183,1.20,q,.50,.08,scene,-PI/2,'#ffd400','#14181b');solid(76.2,q,.4,.4)
  solid(x,q,.95,2.5);shadow(x,q,1.7,3.2)
  const p=group(x-.12,H+.065,q),pose=mobilePose(employee(p,5,undefined),false),driver=group();p.rotation.y=-PI/2
  range(60);box(0,0,0,.022,.022,.11,red,driver,0,round);box(0,0,-.10,.007,.007,.12,S,driver);range(300)
  updates.push((t,eye)=>{if((x-eye.x)**2+(q-eye.z)**2>70**2)return
   const u=t%9/9,w=T.MathUtils.smoothstep(u,.05,.2)*(1-T.MathUtils.smoothstep(u,.72,.9)),r=-.36-.26*w,y=1.12+.16*w;pose.life=t;pose.loose=0;pose.glance=.4*(1-w)
   pose(0,r,y,.05,0,0,0);driver.position.set(x-.12-r+.07,H+.065+y+.01,q-.05);driver.rotation.set(0,-PI/2,w>.95?t*5:0)})
 }

 // ---- Autonomous scrubber-dryer: lanes 0.72 m apart, back over the same field.
 const bot=group(),xa=19.5,xb=54.5,za=-2.6,n=9,pitch=.72
 {
  const w=0xeceeec,o=0xe5651d
  box(0,.44,.02,.76,.58,1.10,w,bot,0,round);box(0,.17,.02,.80,.16,1.14,D,bot,0,round);box(0,.77,-.02,.70,.10,.98,o,bot,0,round);box(0,.84,.18,.50,.06,.44,K,bot,0,round)
  box(0,.62,.575,.60,.10,.03,K,bot,0,round);glow(0,.62,.592,.44,.022,.008,0x36b7ff,bot);tube(0,.90,.32,.12,.09,.12,K,bot);tube(0,.90,.32,.124,.02,.124,0x2a5f86,bot)
  box(0,.09,.40,.90,.12,.36,K,bot,0,round);box(0,.04,-.62,.98,.05,.05,K,bot,0,round);for(const s of sides){box(s*.32,.09,-.55,.04,.14,.18,S,bot);tube(s*.36,.13,-.12,.26,.07,.26,K,bot,0,0,cyl);tube(s*.38,.13,-.12,.26,.05,.26,K,bot,PI/2);box(s*.385,.60,.05,.012,.12,.62,o,bot);sign('REINIGUNGSROBOTER',s*.394,.60,.05,.58,.075,bot,s*PI/2,'transparent','#ffffff')}
  tube(0,1.02,-.40,.03,.34,.03,D,bot);tube(0,1.22,-.40,.09,.08,.09,0x2f8fe0,bot);box(0,.90,-.30,.30,.18,.02,K,bot,0,round,paint,-.6)
  shadow(0,0,1.4,1.8,bot)
 }
 const lamp=group(0,1.22,-.40,bot);glow(0,0,0,.094,.05,.094,0x4ab0ff,lamp)
 // Route as one closed polyline with half-circle turns: odd lanes out, even ones home.
 const path=[];{const lane=k=>za+k*pitch,order=[0,2,4,6,8,7,5,3,1];order.forEach((k,i)=>{const z=lane(k),next=lane(order[(i+1)%n]),right=i%2===0,a=right?xa:xb,b=right?xb:xa;for(let j=0;j<=70;j++)path.push([a+(b-a)*j/70,z]);const r=(next-z)/2;for(let j=1;j<16;j++){const u=j/16*PI;path.push([b+(right?1:-1)*Math.abs(r)*Math.sin(u),z+r*(1-Math.cos(u))])}})}
 if(n%2){const [x,z]=path.at(-1);for(let j=1;j<=70;j++)path.push([x+(xa-x)*j/70,za+pitch*(j<8?1-.5*j/8:.5)]);}
 const lengths=[0];for(let i=1;i<=path.length;i++){const a=path[i-1],b=path[i%path.length];lengths.push(lengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const total=lengths.at(-1),clean={s:40,v:0,x:xa,z:za,a:0,i:0}
 const at=s=>{s=(s%total+total)%total;let lo=0,hi=lengths.length-1;while(hi-lo>1){const m=lo+hi>>1;if(lengths[m]<=s)lo=m;else hi=m}const a=path[lo%path.length],b=path[(lo+1)%path.length],u=(s-lengths[lo])/Math.max(1e-6,lengths[lo+1]-lengths[lo]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
 function drive(dt,eye){
  const near=eye&&Math.hypot(eye.x-clean.x-Math.sin(clean.a)*.8,eye.z-clean.z-Math.cos(clean.a)*.8)<1.7
  const p=at(clean.s),q=at(clean.s+.55),want=Math.atan2(q[0]-p[0],q[1]-p[1]),d=want-clean.a-2*PI*Math.round((want-clean.a)/(2*PI)),bend=Math.min(1,Math.abs(d)*2.2)
  const goal=near?0:.95*(1-.6*bend);clean.v+=Math.max(-1.6*dt,Math.min(.5*dt,goal-clean.v));clean.s+=clean.v*dt
  clean.a+=clean.v>.01?d*Math.min(1,dt*3.4*clean.v/.6):0;[clean.x,clean.z]=at(clean.s)
 }
 for(let i=0;i<60;i++)drive(.05,null)

 // ---- Cars. One lofted body per type; paint and dark parts are two instanced meshes.
 const finish=new T.MeshStandardMaterial({roughness:.27,metalness:.12}),dark=new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.25,side:T.DoubleSide})
 for(const m of [finish,dark]){finishOf.set(m,false);daylight(m)}
 // Side view as [z, belt height, roof height, half width]; front is +z.
 const forms={
  hatch:{L:4.2,rows:[[2.08,.52,.53,.62],[2.0,.66,.68,.76],[1.55,.78,.82,.85],[.98,.88,.95,.88],[.35,.93,1.36,.89],[-.10,.94,1.46,.89],[-.75,.96,1.47,.89],[-1.40,.98,1.40,.88],[-1.82,.99,1.14,.85],[-2.02,.90,.92,.80],[-2.10,.56,.57,.70]]},
  estate:{L:4.7,rows:[[2.34,.50,.51,.64],[2.25,.64,.66,.79],[1.75,.77,.81,.88],[1.12,.87,.93,.90],[.42,.92,1.34,.91],[-.10,.93,1.45,.91],[-1.0,.95,1.46,.91],[-1.85,.97,1.41,.90],[-2.20,.98,1.12,.87],[-2.33,.90,.92,.83],[-2.38,.56,.57,.74]]},
  suv:{L:4.5,rows:[[2.24,.62,.63,.68],[2.15,.80,.82,.83],[1.62,.96,1.0,.91],[1.02,1.03,1.09,.93],[.42,1.06,1.52,.94],[-.10,1.07,1.64,.94],[-1.0,1.09,1.65,.94],[-1.70,1.11,1.58,.92],[-2.08,1.12,1.30,.89],[-2.20,1.0,1.02,.85],[-2.26,.64,.65,.76]]},
  van:{L:5.9,rows:[[2.93,.80,.82,.80],[2.86,.92,.95,.88],[2.35,1.16,1.22,.96],[1.95,1.24,1.62,.98],[1.45,1.27,2.28,.99],[1.0,1.28,2.44,.99],[-.5,1.28,2.46,.99],[-2.0,1.28,2.46,.99],[-2.80,1.28,2.44,.99],[-2.93,1.2,2.36,.96],[-2.96,.6,2.28,.92]],box:true}
 }
 function shape({L,rows,box:cargo}){
  const V=[],col=[],faces=[[],[]],ring=[],sill=.24
  const low=(z)=>Math.min(1,(L/2-Math.abs(z))/.5)
  rows.forEach(([z,b,r,w])=>{const cab=r-b>.12,top=cab?w*.74:w*.90,s=sill+(1-Math.max(0,low(z)))*.10
   const half=[[w*.93,s],[w,s+.16],[w*1.005,b*.72],[w*.985,b-.03],[w*.955,b],[top+(cab?.03:.02),r-.035],[top-.06,r],[top*.5,r+.018]];ring.push(V.length);for(const m of [1,-1])for(const [x,y] of (m>0?half:[...half].reverse()))V.push([m*x,y,z])})
  const N=16;for(let i=1;i<rows.length;i++)for(let j=0;j<N;j++){
   const a=ring[i-1]+j,b=ring[i-1]+(j+1)%N,c=ring[i]+(j+1)%N,d=ring[i]+j,open=[4,10].includes(j),ca=rows[i-1][2]-rows[i-1][1]>.12,cb=rows[i][2]-rows[i][1]>.12
   const side=open&&(ca||cb)&&(!cargo||rows[i][0]>.9&&rows[i][0]<2.3),shield=j>=5&&j<=9&&ca!==cb&&rows[i-1][0]>0&&!cargo||cargo&&j>=6&&j<=8&&rows[i][0]>1.3&&rows[i][0]<1.8,back=j>=5&&j<=9&&ca!==cb&&rows[i][0]<0&&!cargo
   if(j!==N-1)faces[side||shield||back?1:0].push([d,c,b,a]);else faces[1].push([d,c,b,a])}
  for(const e of [0,rows.length-1]){const r=Array.from({length:N},(_,k)=>ring[e]+k);for(let k=0;k<7;k++)faces[0].push(e?[r[15-k],r[14-k],r[k+1],r[k]]:[r[k],r[k+1],r[14-k],r[15-k]])}
  const nor=V.map(()=>new T.Vector3());const p=k=>new T.Vector3(...V[k]);for(const set of faces)for(const f of set){const n=p(f[1]).sub(p(f[0])).cross(p(f[2]).sub(p(f[0])));f.forEach(k=>nor[k].add(n))}
  const build=(set,extra)=>{const P=[],Q=[],C=[],I=[];const quad=(pts,ns,c)=>{const b=P.length/3;pts.forEach((v,k)=>{P.push(...v);Q.push(...ns[k]);C.push(...c)});I.push(b,b+1,b+2,b,b+2,b+3)}
   for(const f of set)quad(f.map(k=>V[k]),f.map(k=>nor[k].clone().normalize().toArray()),[.018,.024,.03]);extra?.(quad,P,Q,C,I)
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
  const parts=(quad,P,Q,C,I)=>{
   const add=(geo,m,c)=>{geo.applyMatrix4(m);const b=P.length/3;P.push(...geo.attributes.position.array);Q.push(...geo.attributes.normal.array);for(let i=0;i<geo.attributes.position.count;i++)C.push(...c);for(const i of geo.index.array)I.push(b+i)}
   const M=(x,y,z,rz=0)=>new T.Matrix4().makeRotationZ(rz).setPosition(x,y,z),axle=L*.29,w=rows[4][3],R=cargo?.35:.32
   for(const s of sides)for(const z of [axle+.08,-axle]){
    add(new T.CylinderGeometry(R+.065,R+.065,.05,20),M(s*(w-.012),R+.01,z,PI/2),[.010,.010,.011]);add(new T.CylinderGeometry(R,R,.20,22),M(s*(w-.075),R,z,PI/2),[.014,.014,.015])
    add(new T.CylinderGeometry(R*.66,R*.66,.206,18),M(s*(w-.074),R,z,PI/2),[.42,.44,.46]);for(let k=0;k<5;k++)add(new T.BoxGeometry(.21,R*1.16,.035),new T.Matrix4().makeRotationX(k*PI/5).setPosition(s*(w-.073),R,z),[.10,.105,.11])}
   const [zf,bf]=[rows[1][0],rows[1][1]],zb=rows.at(-2)[0],bb=cargo?1.35:rows.at(-2)[1]
   for(const s of sides){add(new T.BoxGeometry(.34,.11,.10),M(s*(w-.31),bf-.055,zf-.01),[.80,.84,.88]);add(new T.BoxGeometry(cargo?.10:.26,cargo?.40:.12,.07),M(s*(w-(cargo?.11:.26)),bb-.12,zb-.035),[.34,.018,.014]);add(new T.BoxGeometry(.10,.13,.19),M(s*(w+.09),(cargo?1.34:rows[3][1]+.13),cargo?1.72:.72),[.02,.022,.025])}
   for(const [z,y] of [[zf+.075,.46],[zb-.09,cargo?.9:.62]]){add(new T.BoxGeometry(.52,.115,.02),M(0,y,z),[.75,.75,.72])}
   add(new T.BoxGeometry(w*1.05,.12,.03),M(0,.56,zf+.05),[.012,.013,.015]);add(new T.BoxGeometry(w*1.7,.11,L*.96),M(0,.21,0),[.012,.012,.013])
   // Door joints and handles.
   if(!cargo)for(const s of sides)for(const z of [.62,-.32,-1.18])add(new T.BoxGeometry(.012,rows[5][1]-.32,.014),M(s*(w+.002),.30+(rows[5][1]-.32)/2,z),[.02,.02,.02])
   else for(const s of sides)for(const z of [1.95,.95,-.45])add(new T.BoxGeometry(.012,z<1?1.9:.9,.014),M(s*(w+.002),z<1?1.3:.8,z),[.02,.02,.02])
  }
  return {body:build(faces[0]),trim:build(faces[1],parts),L}
 }
 const models=Object.fromEntries(Object.entries(forms).map(([k,f])=>[k,shape(f)]))
 const paints=[0xe9ebea,0x1d2226,0x8b9296,0x243f63,0x8c1f1d,0x54616a,0xc9ccc9,0x2f4a3b,0xb9852c,0x3a3d42]
 const cars=[],park=(kind,x,y,z,turn,k)=>cars.push({kind,x,y,z,turn,colour:kind==='van'?[0xe9ebea,0xffd000,0xdfe2e0,0x243f63][k%4]:paints[k%paints.length]})
 // Staff car park in the north corner of the west yard, between containers and lanes.
 const pz=-24.6-222,ground=-1.196,types=['hatch','estate','suv','hatch','estate','hatch','suv','van']
 for(let i=0;i<=14;i++)box(-86.6-i*2.65,ground+.008,pz,.10,.009,5.0,W)
 for(let i=0;i<14;i++)if(![3,8,12].includes(i))park(types[(i*5+2)%8],-87.92-i*2.65+(i*37%5-2)*.05,ground,pz-.15+(i*53%7-3)*.06,i%4===1?PI:0,i*7+1)
 sign('P  MITARBEITENDE',-103.6,ground+2.1,pz-3.6,2.4,.55,scene,0,'#1f5fa8','#ffffff');for(const s of sides)tube(-103.6+s*1.05,ground+1.05,pz-3.63,.06,2.1,.06,S);box(-103.6,ground+2.1,pz-3.62,2.44,.59,.02,D)
 for(const c of cars)shadow(c.x,c.z,3.0,models[c.kind].L+1.0,(()=>{const g=group(0,ground,0);return g})())
 // Traffic on both roads, 45 to 55 km/h in both directions.
 const roads=[];for(const s of sides)for(let i=0;i<5;i++){const dir=i%2?1:-1;roads.push({kind:['hatch','suv','van','estate','hatch'][(i+(s>0?2:0))%5],z:end(s,28.5)+dir*s*1.75*-s,dir,v:12.6+(i*37%5)*.55,at:i*118+(s>0?61:0),colour:paints[(i*3+(s>0?4:1))%10],gap:560+(i>>1)*0})}
 // Same speed per lane, so nobody drives through the car in front.
 for(const q of roads)q.v=q.dir>0?13.4:12.7
 const meshes=[]
 for(const [k,m] of Object.entries(models)){
  const list=[...cars.filter(c=>c.kind===k),...roads.filter(c=>c.kind===k)].map(c=>Object.assign(c,{tone:new T.Color(c.colour)}));if(!list.length)continue
  const make=(g,mat)=>{const mesh=new T.InstancedMesh(g,mat,list.length);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh},a=make(m.body,finish),b=make(m.trim,dark)
  list.forEach((c,i)=>{a.setColorAt(i,c.tone);b.setColorAt(i,new T.Color(0xffffff))});meshes.push({list,a,b})
 }
 const mtx=new T.Matrix4(),qt=new T.Quaternion(),ey=new T.Euler(),ps=new T.Vector3(),one=new T.Vector3(1,1,1)
 const place=(mesh,i,x,y,z,a)=>{mtx.compose(ps.set(x,y,z),qt.setFromEuler(ey.set(0,a,0)),one);mesh.a.setMatrixAt(i,mtx);mesh.b.setMatrixAt(i,mtx)}
 const beams=api.nightlights?.traffic(roads.length)
 roads.forEach((c,i)=>c.beam=i)
 let time=0
 return {
  outdoors:meshes.flatMap(m=>[m.a,m.b]),clean,people:walkers,
  // The robot goes around nobody: it waits until the way is free.
  blocked:(x,z)=>Math.hypot(x-clean.x,z-clean.z)<.78||walkers.some(m=>Math.hypot(x-m.x,z-m.z)<.45||m.push&&Math.hypot(x-m.x+Math.sin(m.a)*.98,z-m.z+Math.cos(m.a)*.98)<.72),
  step(dt,eye){time+=dt;const d=Math.min(dt,.1);drive(d,eye);for(const go of paces)go(d,eye)},
  view(eye,outside){
   bot.position.set(clean.x,0,clean.z);bot.rotation.y=clean.a;bot.visible=(eye.x-clean.x)**2+(eye.z-clean.z)**2<110**2
   lamp.visible=time%1.1<.55
   for(const u of updates)u(time,eye)
   if(!outside)return
   for(const m of meshes){let n=0;m.list.forEach(c=>{if(!c.dir){if(sees(c.x,c.y+.8,c.z,3.4,24)){m.a.setColorAt(n,c.tone);place(m,n++,c.x,c.y,c.z,c.turn)}}else{const x=((c.at+c.v*time)%590+590)%590-295;if(sees(c.dir*x,-.6,c.z,3.4,24)){m.a.setColorAt(n,c.tone);place(m,n++,c.dir*x,-1.345,c.z,c.dir>0?PI/2:-PI/2)}beams?.place(c.beam,c.dir*x,c.z,c.dir>0?PI/2:-PI/2,models[c.kind].L,.62,-1.345)}});m.a.count=m.b.count=n;m.a.instanceMatrix.needsUpdate=m.b.instanceMatrix.needsUpdate=m.a.instanceColor.needsUpdate=true}
   beams?.flush()
  }
 }
}
