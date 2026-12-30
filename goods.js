// Goods on pallets. Every kind of load is one geometry with its base on the pallet
// deck, so a pallet costs one instance no matter how many parts it consists of. All
// kinds share one material: an atlas of surfaces times vertex and instance colour.
// Racks and floor hold the light version, mostly a printed box. Within 15 m of the
// viewer the same place is taken by the detailed one.
import * as T from 'three'

const TILE=256,PER=4,ROWS=7
const S={plain:0,kraft:1,kraftBig:2,white:3,retail:4,sack:5,crate:6,film:7,bottles:8,caps:9,paperRoll:10,rollEnd:11,label:12,drum:13,lid:14,octa:15,farCartons:16,farWhite:17,farRetail:18,farCrates:19,farSacks:20,farPails:21,farTyres:22,farIbc:23,farMesh:24}
function rng(seed){return ()=>(seed=seed*16807%2147483647)/2147483647}

export function goodsAtlas(texture){
 const rand=rng(4711)
 return texture(TILE*PER,TILE*ROWS,u=>{
  const tile=(name,draw)=>{const n=S[name];u.save();u.beginPath();u.rect(n%PER*TILE,Math.floor(n/PER)*TILE,TILE,TILE);u.clip();u.translate(n%PER*TILE,Math.floor(n/PER)*TILE);u.fillStyle='#fff';u.fillRect(0,0,TILE,TILE);draw(TILE);u.restore()}
  const speckle=(n,a,dark='#3a2a18')=>{for(let i=0;i<n;i++){u.globalAlpha=a*rand();u.fillStyle=rand()<.6?dark:'#fff';u.fillRect(rand()*TILE,rand()*TILE,1+rand()*3,1+rand()*1.5)}u.globalAlpha=1}
  const shade=(x,y,w,h,a,c='#000')=>{u.globalAlpha=a;u.fillStyle=c;u.fillRect(x,y,w,h);u.globalAlpha=1}
  const bars=(x,y,w,h)=>{u.fillStyle='#fff';u.fillRect(x,y,w,h);u.fillStyle='#222';for(let i=3;i<w-4;i+=2+rand()*4)u.fillRect(i+x,y+h*.14,1+rand()*2,h*.55);u.fillRect(x+5,y+h*.78,w*.6,h*.09)}
  tile('plain',()=>speckle(300,.07))
  tile('kraft',()=>{speckle(900,.10);shade(0,0,TILE,5,.32);shade(0,0,4,TILE,.32);shade(TILE-4,0,4,TILE,.3);shade(0,TILE-4,TILE,4,.38)
   u.fillStyle='#f3e6c8';u.globalAlpha=.75;u.fillRect(110,4,36,70);u.fillRect(110,212,36,40);u.globalAlpha=1;bars(160,140,70,46)
   u.fillStyle='#4a3520';u.globalAlpha=.7;u.font='bold 34px Arial';u.fillText('↑↑',22,226);u.globalAlpha=1})
  tile('kraftBig',()=>{speckle(1100,.10);shade(0,0,TILE,4,.35);shade(0,0,3,TILE,.35);shade(TILE-3,0,3,TILE,.33);shade(0,TILE-4,TILE,4,.4)
   u.fillStyle='#4a3520';u.globalAlpha=.72;u.font='bold 60px Arial';u.fillText('↑↑',26,92);u.lineWidth=4;u.strokeStyle='#4a3520';u.strokeRect(24,112,70,58);u.font='bold 19px Arial';u.fillText('FRAGILE',22,206)
   for(let i=0;i<4;i++)u.fillRect(140,40+i*17,[88,70,80,44][i],6);u.globalAlpha=1;bars(146,150,84,56)})
  tile('white',()=>{shade(0,0,TILE,4,.25);shade(0,0,3,TILE,.25);shade(TILE-3,0,3,TILE,.22);shade(0,TILE-4,TILE,4,.32);u.fillStyle='#2b5f93';u.fillRect(0,176,TILE,46);u.fillRect(22,34,104,24);u.fillStyle='#8c959c';for(let i=0;i<3;i++)u.fillRect(22,76+i*18,[90,120,66][i],7);bars(166,60,68,50);speckle(200,.05)})
  // Retail carton: the tint of the instance is the brand colour, print stays light.
  tile('retail',()=>{shade(0,0,TILE,5,.35);shade(0,0,4,TILE,.35);shade(TILE-4,0,4,TILE,.32);shade(0,TILE-5,TILE,5,.42);shade(0,150,TILE,106,.30);u.fillStyle='#fff';u.beginPath();u.ellipse(128,96,84,42,-.12,0,7);u.fill();u.fillStyle='#777';u.font='italic bold 44px Georgia';u.textAlign='center';u.fillText('Alba',128,112);u.textAlign='left';u.fillStyle='#fff';for(let i=0;i<3;i++)u.fillRect(24,176+i*20,[130,96,110][i],8);bars(180,178,54,46)})
  tile('sack',()=>{speckle(700,.09);for(let i=0;i<46;i++){const x=rand()*TILE,y=rand()*TILE;u.strokeStyle=rand()<.5?'#0004':'#fff8';u.lineWidth=1+rand()*3;u.beginPath();u.moveTo(x,y);u.quadraticCurveTo(x+20-rand()*40,y+16,x+34-rand()*68,y+34);u.stroke()}
   const g=u.createLinearGradient(0,0,0,TILE);g.addColorStop(0,'#0003');g.addColorStop(.28,'#0000');g.addColorStop(.7,'#0000');g.addColorStop(1,'#0006');u.fillStyle=g;u.fillRect(0,0,TILE,TILE)
   const e=u.createLinearGradient(0,0,TILE,0);e.addColorStop(0,'#0006');e.addColorStop(.05,'#0000');e.addColorStop(.95,'#0000');e.addColorStop(1,'#0006');u.fillStyle=e;u.fillRect(0,0,TILE,TILE)
   u.fillStyle='#2c5a44';u.globalAlpha=.7;u.fillRect(58,96,140,30);u.fillRect(58,140,96,14);u.globalAlpha=1})
  tile('crate',()=>{shade(0,0,TILE,TILE,.34);u.fillStyle='#fff';u.fillRect(0,0,TILE,34);u.fillRect(0,226,TILE,30);u.fillRect(0,0,20,TILE);u.fillRect(236,0,20,TILE);for(let x=20;x<236;x+=36)u.fillRect(x+26,34,10,192);u.fillRect(20,126,216,9)
   shade(84,8,88,22,.85);shade(20,34,216,7,.4);shade(0,248,TILE,8,.5);shade(0,0,5,TILE,.3);shade(251,0,5,TILE,.3)})
  // Stretch film: oblique tension folds and highlights.
  tile('film',()=>{for(let i=0;i<150;i++){const x=rand()*TILE*1.4-50,y=rand()*TILE,l=40+rand()*130,t=-.16+rand()*.32;u.strokeStyle=rand()<.52?'#ffffff':'#3c4650';u.globalAlpha=.07+.22*rand();u.lineWidth=.8+rand()*3.4;u.beginPath();u.moveTo(x,y);u.lineTo(x+l,y+l*t);u.stroke()}u.globalAlpha=1
   for(let y=20;y<TILE;y+=47)shade(0,y+rand()*12,TILE,2,.22);bars(150,108,62,44)})
  tile('bottles',()=>{u.fillStyle='#8fb4c4';u.fillRect(0,0,TILE,TILE);for(let k=0;k<8;k++){const x=k*32,g=u.createLinearGradient(x,0,x+32,0);g.addColorStop(0,'#28505f');g.addColorStop(.22,'#a9d0dd');g.addColorStop(.4,'#f4fbfd');g.addColorStop(.7,'#7fb0c0');g.addColorStop(1,'#234653');u.fillStyle=g;u.beginPath();u.moveTo(x+1,256);u.lineTo(x+1,74);u.quadraticCurveTo(x+4,40,x+11,24);u.lineTo(x+21,24);u.quadraticCurveTo(x+28,40,x+31,74);u.lineTo(x+31,256);u.fill();u.fillStyle='#1d62a8';u.fillRect(x+10,8,12,16);u.fillStyle='#2468a8';u.fillRect(x+1,112,30,66);u.fillStyle='#fff';u.fillRect(x+4,132,24,9);u.fillStyle='#e8c22a';u.fillRect(x+4,150,17,6)}
   for(let i=0;i<34;i++){u.globalAlpha=.10+.2*rand();u.strokeStyle='#fff';u.lineWidth=1+rand()*2;const y=rand()*TILE;u.beginPath();u.moveTo(rand()*90,y);u.lineTo(90+rand()*170,y+12-rand()*24);u.stroke()}u.globalAlpha=1})
  tile('caps',()=>{u.fillStyle='#5d8493';u.fillRect(0,0,TILE,TILE);for(let i=0;i<8;i++)for(let j=0;j<8;j++){u.fillStyle='#a9cfdb';u.beginPath();u.arc(16+i*32,16+j*32,14,0,7);u.fill();u.fillStyle='#1d62a8';u.beginPath();u.arc(16+i*32,16+j*32,6,0,7);u.fill()}u.globalAlpha=.16;u.fillStyle='#fff';for(let i=0;i<22;i++)u.fillRect(rand()*TILE,rand()*TILE,70,2);u.globalAlpha=1})
  tile('paperRoll',()=>{speckle(200,.05);for(let y=0;y<TILE;y+=2)shade(0,y,TILE,1,.05*rand());shade(0,0,TILE,5,.3);shade(0,251,TILE,5,.4);bars(100,96,70,50)})
  tile('rollEnd',()=>{for(let r=126;r>34;r-=3){u.strokeStyle='#5a5348';u.globalAlpha=.12+.2*rand();u.lineWidth=1;u.beginPath();u.arc(128,128,r,0,7);u.stroke()}u.globalAlpha=1;u.fillStyle='#a98a62';u.beginPath();u.arc(128,128,34,0,7);u.fill();u.fillStyle='#1b1712';u.beginPath();u.arc(128,128,27,0,7);u.fill()})
  tile('label',()=>{u.strokeStyle='#555';u.lineWidth=4;u.strokeRect(6,6,244,244);bars(20,140,216,96);u.fillStyle='#222';u.font='bold 40px Arial';u.fillText('SKU 0'+(4000+Math.floor(rand()*900)),18,56);for(let i=0;i<3;i++)u.fillRect(20,76+i*18,[170,120,150][i],8)})
  tile('drum',()=>{for(const y of [0,82,164,244])shade(0,y,TILE,9,.32);for(const y of [9,91,173])shade(0,y,TILE,5,.55,'#fff');u.fillStyle='#fff';u.fillRect(84,100,92,56);u.fillStyle='#d9a41c';u.save();u.translate(108,128);u.rotate(.785);u.fillRect(-13,-13,26,26);u.restore();u.fillStyle='#333';for(let i=0;i<4;i++)u.fillRect(130,108+i*11,[38,30,34,20][i],5)})
  tile('lid',()=>{u.strokeStyle='#0008';u.lineWidth=7;u.beginPath();u.arc(128,128,118,0,7);u.stroke();u.lineWidth=4;u.beginPath();u.arc(128,128,96,0,7);u.stroke();for(const [x,y] of [[82,82],[170,176]]){u.fillStyle='#0009';u.beginPath();u.arc(x,y,17,0,7);u.fill();u.fillStyle='#ddd';u.beginPath();u.arc(x,y,11,0,7);u.fill()}})
  tile('octa',()=>{speckle(1000,.10);for(let y=0;y<TILE;y+=7)shade(0,y,TILE,1.5,.06);shade(0,0,TILE,5,.35);shade(0,0,3,TILE,.35);shade(253,0,3,TILE,.35);u.fillStyle='#235c8a';u.globalAlpha=.75;u.fillRect(40,60,176,16);u.font='bold 44px Arial';u.fillText('GRANULAT',14,124);u.font='26px Arial';u.fillText('1000 kg',74,166);u.globalAlpha=1})
  // Whole sides of a load, composed from the tiles above.
  // Every tile is cut out once: a picture drawn onto itself is copied as a whole each time.
  const cuts=new Map(),cut=from=>{
   if(cuts.has(from))return cuts.get(from)
   const all=u.canvas,k=all.width/(TILE*PER),n=S[from],c=document.createElement('canvas'),side=c.width=c.height=Math.round((TILE-4)*k)
   c.getContext('2d').drawImage(all,(n%PER*TILE+2)*k,(Math.floor(n/PER)*TILE+2)*k,(TILE-4)*k,(TILE-4)*k,0,0,side,side);cuts.set(from,c);return c
  }
  const copy=(from,x,y,w,h,v=1)=>{if(typeof document!=='undefined')u.drawImage(cut(from),x,y,w,h);else{const n=S[from];u.drawImage(u.canvas,n%PER*TILE+2,Math.floor(n/PER)*TILE+2,TILE-4,TILE-4,x,y,w,h)}if(v<1){u.fillStyle='rgba(0,0,0,'+(1-v)+')';u.fillRect(x,y,w,h)}}
  const grid=(name,from,nx,ny)=>tile(name,()=>{for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)copy(from,i*TILE/nx,j*TILE/ny,TILE/nx,TILE/ny,.86+.14*rand())})
  grid('farCartons','kraft',3,4);grid('farWhite','white',2,5);grid('farRetail','retail',4,4);grid('farCrates','crate',2,5)
  tile('farSacks',()=>{for(let j=0;j<7;j++)for(let i=0;i<2+j%2;i++)copy('sack',i*TILE/(2+j%2),j*TILE/7,TILE/(2+j%2),TILE/7,.88+.12*rand())})
  tile('farPails',()=>{u.fillStyle='#3a3d3e';u.fillRect(0,0,TILE,TILE);for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=i*64,y=j*85.3,g=u.createLinearGradient(x,0,x+64,0);g.addColorStop(0,'#8a8d8d');g.addColorStop(.3,'#ffffff');g.addColorStop(.7,'#e6e8e8');g.addColorStop(1,'#7c7f80');u.fillStyle=g;u.beginPath();u.moveTo(x+2,y+9);u.lineTo(x+62,y+9);u.lineTo(x+57,y+85);u.lineTo(x+7,y+85);u.fill();u.fillStyle='#c9cdcd';u.fillRect(x,y+1,64,9);u.fillStyle='#444';u.fillRect(x+22,y+40,20,14)}})
  tile('farTyres',()=>{for(let j=0;j<5;j++){const g=u.createLinearGradient(0,j*51.2,0,j*51.2+51.2);g.addColorStop(0,'#111');g.addColorStop(.25,'#fff');g.addColorStop(.75,'#ddd');g.addColorStop(1,'#111');u.fillStyle=g;u.fillRect(0,j*51.2,TILE,51.2)}})
  tile('farIbc',()=>{u.fillStyle='#e2e6e2';u.fillRect(0,0,TILE,TILE);u.fillStyle='#fff';u.fillRect(34,84,74,68);u.fillStyle='#333';u.fillRect(42,94,58,20);u.fillStyle='#9aa2a4';for(let i=0;i<9;i++)u.fillRect(i*31.4,0,4,TILE);for(let j=0;j<6;j++)u.fillRect(0,j*46+8,TILE,5)})
  tile('farMesh',()=>{u.fillStyle='#2b3135';u.fillRect(0,0,TILE,TILE);for(let j=0;j<2;j++)for(let i=0;i<2;i++){u.fillStyle=(i+j)%2?'#b08a5e':'#476b8c';u.fillRect(14+i*116,122+j*66,112,62)}u.fillStyle='#8397a5';for(let i=0;i<=11;i++)u.fillRect(i*23,0,2,TILE);for(let j=0;j<10;j++)u.fillRect(0,j*26,TILE,2);u.fillRect(0,0,TILE,12);u.fillRect(0,128,TILE,6);u.fillRect(0,0,12,TILE);u.fillRect(244,0,12,TILE)})
 })
}

// Collects parts into one indexed geometry with position, normal, uv and colour.
class Kit{
 constructor(){this.p=[];this.n=[];this.t=[];this.c=[];this.i=[]}
 face(q,tile,tint,norm,uv=[0,0,1,1]){
  const b=this.p.length/3,e=.012,[u0,v0,u1,v1]=uv
  const at=(u,v)=>[(tile%PER+e+u*(1-2*e))/PER,1-(Math.floor(tile/PER)+1-e-v*(1-2*e))/ROWS]
  const co=q.length===4?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:q.map((_,k)=>[.5+.5*Math.cos(k/q.length*2*Math.PI),.5+.5*Math.sin(k/q.length*2*Math.PI)])
  q.forEach((v,k)=>{this.p.push(...v);this.n.push(...(Array.isArray(norm[0])?norm[k]:norm));this.t.push(...at(...co[k]));this.c.push(...tint)})
  for(let k=1;k<q.length-1;k++)this.i.push(b,b+k,b+k+1)
 }
 // Box with its base at y. 'side', 'end' and 'top' are surfaces; no bottom face.
 box(x,y,z,w,h,d,o={}){
  const tint=o.tint||[1,1,1],s=S[o.side||'plain'],e=S[o.end||o.side||'plain'],t=S[o.top||'plain'],X=w/2,Z=d/2,a=o.turn||0,co=Math.cos(a),si=Math.sin(a)
  const v=(px,py,pz)=>[x+px*co+pz*si,y+py,z-px*si+pz*co],n=(px,py,pz)=>[px*co+pz*si,py,-px*si+pz*co],c=o.round||0
  const rx=o.rx||1,rz=o.rz||1
  for(const k of [1,-1]){
   for(let j=0;j<rx;j++){const l=-X+c+(w-2*c)*j/rx,r=-X+c+(w-2*c)*(j+1)/rx;this.face([v(k*l,c,k*Z),v(k*r,c,k*Z),v(k*r,h-c,k*Z),v(k*l,h-c,k*Z)],s,tint,n(0,0,k))}
   for(let j=0;j<rz;j++){const l=Z-c-(d-2*c)*j/rz,r=Z-c-(d-2*c)*(j+1)/rz;this.face([v(k*X,c,k*l),v(k*X,c,k*r),v(k*X,h-c,k*r),v(k*X,h-c,k*l)],e,tint,n(k,0,0))}
  }
  this.face([v(-X+c,h,Z-c),v(X-c,h,Z-c),v(X-c,h,-Z+c),v(-X+c,h,-Z+c)],t,o.topTint||tint,[0,1,0])
  if(!c)return
  const q=[0,0,1,.10],up=[0,.9,1,1]
  for(const k of [1,-1]){
   this.face([v(-k*(X-c),h-c,k*Z),v(k*(X-c),h-c,k*Z),v(k*(X-c),h,k*(Z-c)),v(-k*(X-c),h,k*(Z-c))],s,tint,[n(0,0,k),n(0,0,k),[0,1,0],[0,1,0]],up)
   this.face([v(k*X,h-c,k*(Z-c)),v(k*X,h-c,-k*(Z-c)),v(k*(X-c),h,-k*(Z-c)),v(k*(X-c),h,k*(Z-c))],e,tint,[n(k,0,0),n(k,0,0),[0,1,0],[0,1,0]],up)
   this.face([v(-k*(X-c),0,k*(Z-c)),v(k*(X-c),0,k*(Z-c)),v(k*(X-c),c,k*Z),v(-k*(X-c),c,k*Z)],s,tint,[n(0,-.8,k*.6),n(0,-.8,k*.6),n(0,0,k),n(0,0,k)],q)
   this.face([v(k*(X-c),0,k*(Z-c)),v(k*(X-c),0,-k*(Z-c)),v(k*X,c,-k*(Z-c)),v(k*X,c,k*(Z-c))],e,tint,[n(k*.6,-.8,0),n(k*.6,-.8,0),n(k,0,0),n(k,0,0)],q)
   for(const m of [1,-1]){
    const A=v(m*(X-c),c,k*Z),B=v(m*X,c,k*(Z-c)),C=v(m*X,h-c,k*(Z-c)),D=v(m*(X-c),h-c,k*Z),E=v(m*(X-c),h,k*(Z-c)),G=v(m*(X-c),0,k*(Z-c)),nz=n(0,0,k),nx=n(m,0,0)
    if(m*k>0){this.face([A,B,C,D],s,tint,[nz,nx,nx,nz],[.94,0,1,1]);this.face([D,C,E,E],s,tint,[nz,nx,[0,1,0],[0,1,0]],up)}
    this.face(m*k>0?[G,G,B,A]:[G,G,A,B],s,tint,[[0,-1,0],[0,-1,0],m*k>0?nx:nz,m*k>0?nz:nx],[0,0,1,.1])
    if(m*k<0){this.face([B,A,D,C],s,tint,[nx,nz,nz,nx],[.94,0,1,1]);this.face([C,D,E,E],s,tint,[nx,nz,[0,1,0],[0,1,0]],up)}
   }
  }
 }
 // Turned body: profile of [radius, height], optional end cap.
 lathe(x,y,z,sides,rows,o={}){
  const tint=o.tint||[1,1,1],s=S[o.side||'plain'],H=rows.at(-1)[1],a0=o.turn||0,oval=o.oval||1
  const pt=(r,h,k)=>{const a=a0+k/sides*2*Math.PI;return [x+r*Math.sin(a),y+h,z+r*Math.cos(a)*oval]}
  for(let j=1;j<rows.length;j++){
   const [r0,h0]=rows[j-1],[r1,h1]=rows[j],sl=Math.atan2(r0-r1,h1-h0)
   for(let k=0;k<sides;k++){
    const nn=m=>{const a=a0+(o.flat?k+.5:m)/sides*2*Math.PI;return [Math.sin(a)*Math.cos(sl),Math.sin(sl),Math.cos(a)*Math.cos(sl)]}
    const each=o.flat?[0,h0/H,1,h1/H]:[k/sides,h0/H,(k+1)/sides,h1/H]
    this.face([pt(r0,h0,k),pt(r0,h0,k+1),pt(r1,h1,k+1),pt(r1,h1,k)],s,tint,[nn(k),nn(k+1),nn(k+1),nn(k)],each)
   }
  }
  const [r,h]=rows.at(-1);this.face(Array.from({length:sides},(_,k)=>pt(r,h,k)),S[o.top||'plain'],o.topTint||tint,[0,1,0])
 }
 done(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.t,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i)
  return g
 }
}
const both=[-1,1],lin=c=>new T.Color(c).toArray()
const label=(k,y,x=.2)=>{for(const s of both)k.face([[s*(x-.1),y,s*.4695],[s*(x+.1),y,s*.4695],[s*(x+.1),y+.15,s*.4695],[s*(x-.1),y+.15,s*.4695]],S.label,[1,1,1],[0,0,s])}
const straps=(k,h,c='#23282b')=>{for(const s of both)k.box(s*.33,0,0,.022,h+.004,.934,{tint:lin(c),topTint:lin(c)})}

// Every maker returns the height of the load above the pallet deck.
const makers={
 cartons(k,r){for(let l=0;l<4;l++)for(let i=0;i<3;i++)for(let j=0;j<2;j++){const v=.88+.14*r();k.box(-.392+i*.392+(r()-.5)*.006,l*.262,-.235+j*.47+(r()-.5)*.006,.388,.26,.462,{side:'kraft',tint:[v,v,v],turn:(r()-.5)*.012})}straps(k,1.048);label(k,.62);return 1.05},
 white(k,r){for(let l=0;l<5;l++)for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=.94+.06*r();k.box(-.293+i*.586,l*.215,-.232+j*.464,.582,.213,.459,{side:'white',tint:[v,v,v],turn:(r()-.5)*.01})}label(k,.44,-.3);return 1.075},
 retail(k,r){for(let l=0;l<4;l++)for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(i%3&&j===1&&l<3)continue;const v=.9+.1*r();k.box(-.441+i*.294,l*.245,-.312+j*.312,.291,.243,.308,{side:'retail',tint:[v,v,v]})}k.box(0,.98,0,1.18,.012,.93,{tint:lin('#c39a68')});return .992},
 appliance(k,r){for(let i=0;i<2;i++){const v=.93+.07*r();k.box(-.297+i*.594,0,0,.588,1.12,.90,{side:'kraftBig',tint:[v,v,v],rz:1})}straps(k,1.12,'#dfe3e4');return 1.12},
 mixed(k,r){
  const rows=[[[-.40,.36,.46],[0,.40,.30],[.40,.34,.40]],[[-.38,.40,.30],[.03,.36,.42],[.41,.34,.26]]]
  rows.forEach((row,j)=>row.forEach(([x,w,h],i)=>{const v=.8+.25*r(),kind=['kraft','white','kraftBig','plain','kraft','retail'][i+j*3],t=kind==='plain'?lin('#46657f'):kind==='retail'?lin('#c4543a'):kind==='white'?[1.15,1.2,1.3]:[v,v,v]
   k.box(x,0,-.24+j*.47,w,h,.44,{side:kind,tint:t,turn:(r()-.5)*.03})
   if((i+j)%2===0)k.box(x+.01,h,-.24+j*.47,w*.86,.24,.38,{side:j?'white':'kraft',tint:[v,v,v],turn:(r()-.5)*.09})}))
  k.box(-.05,.70,-.02,.5,.22,.36,{side:'kraft',tint:[.9,.9,.9],turn:.05});return .92},
 sacks(k,r){for(let l=0;l<7;l++){const v=.86+.14*r();k.box((r()-.5)*.02,l*.137,(r()-.5)*.02,1.17+.03*r(),.146,.92+.02*r(),{side:'sack',top:'sack',round:.042,rx:l%2?3:2,rz:l%2?1:2,tint:[v,v,v]})}return .97},
 crates(k,r){for(let l=0;l<5;l++)for(const i of both)for(const j of both)k.box(i*.297,l*.232,j*.233,.588,.228,.46,{side:'crate',top:'plain',topTint:[.35,.35,.35],tint:Array(3).fill(.86+.14*r())});return 1.16},
 bottles(k){for(let l=0;l<3;l++){k.box(0,l*.335,0,1.16,.318,.92,{side:'bottles',top:'caps',rx:3,rz:2});k.box(0,l*.335+.318,0,1.17,.012,.93,{tint:lin('#b08a5c')})}k.box(0,1.0,0,1.13,.012,.89,{top:'caps'});for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=(i-3.5)*1.13/8,z=(j-3.5)*.89/8;k.lathe(x,1.012,z,8,[[.050,0],[.020,.030]],{tint:lin('#a9cfdb')});k.lathe(x,1.040,z,8,[[.021,0],[.021,.024]],{tint:lin('#1d62a8')})}return 1.01},
 wrapped(k,r){k.box(0,0,0,1.17,1.0,.92,{side:'film',top:'film',round:.05});k.box(-.2,.99,.02,.62,.17,.66,{side:'film',top:'film',round:.04});return 1.16},
 drums(k){for(const x of [-.395,0,.395])for(const z of [-.228,.228])for(let l=0;l<2;l++)k.lathe(x,l*.51,z,10,[[.178,0],[.19,.03],[.19,.46],[.165,.50]],{side:'drum',top:'lid'});return 1.01},
 pails(k,r){for(let l=0;l<3;l++)for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(l<2&&j===1&&i%3)continue;k.lathe(-.44+i*.293,l*.30,-.31+j*.31,8,[[.118,0],[.136,.262],[.145,.264],[.145,.293]],{side:'paperRoll',top:'lid',topTint:lin(l%2?'#d8dcdc':'#e9ecec')})}return .893},
 reels(k){for(const x of [-.395,0,.395])for(const z of [-.228,.228])k.lathe(x,0,z,14,[[.192,0],[.192,.92]],{side:'paperRoll',top:'rollEnd'});return .92},
 tyres(k,r){const rows=[];for(let l=0;l<5;l++)rows.push([.245,l*.205+.006],[.292,l*.205+.045],[.292,l*.205+.158],[.245,l*.205+.199]);for(const s of both)k.lathe(s*.296,0,(r()-.5)*.02,16,rows,{side:'plain',top:'plain',tint:lin('#25282a'),topTint:lin('#0b0c0d')});return 1.03},
 octabin(k){k.lathe(0,0,0,8,[[.607,0],[.607,1.04]],{side:'octa',flat:true,oval:.80,turn:Math.PI/8,top:'kraft'});k.lathe(0,.90,0,8,[[.618,0],[.618,.15]],{side:'plain',flat:true,oval:.80,turn:Math.PI/8,top:'kraft',tint:lin('#c39a68')});return 1.05},
 // Tank container and mesh box bring their own feet and stand without a wooden pallet.
 ibc(k){
  const zinc=lin('#a3abad');k.box(0,-.165,0,1.19,.035,.95,{tint:lin('#3a4145')});for(const x of [-.52,0,.52])k.box(x,-.13,0,.13,.10,.94,{tint:lin('#3a4145')})
  k.box(0,-.03,0,1.19,.03,.95,{tint:zinc});k.box(0,0,0,1.13,.96,.89,{side:'plain',top:'plain',round:.07,tint:lin('#e4e8e4')});k.lathe(0,.96,0,12,[[.10,0],[.10,.05]],{top:'lid',tint:lin('#1f2427')})
  for(const s of both){for(let j=0;j<6;j++){k.box(0,.05+j*.17,s*.468,1.19,.018,.018,{tint:zinc});k.box(s*.588,.05+j*.17,0,.018,.018,.94,{tint:zinc})}for(let j=0;j<9;j++)k.box(-.58+j*.145,0,s*.468,.018,.93,.018,{tint:zinc});for(let j=1;j<7;j++)k.box(s*.588,0,-.468+j*.134,.018,.93,.018,{tint:zinc})}
  for(const s of both)k.box(-.28,.38,s*.482,.34,.30,.006,{side:'label',tint:[1,1,1]});k.box(.02,.02,.46,.12,.12,.08,{tint:lin('#b3261f')});return 1.01},
 meshbox(k,r){
  const c=lin('#5f7484');k.box(0,-.05,0,1.19,.05,.95,{tint:c});for(const x of both)for(const z of both){k.box(x*.565,-.165,z*.45,.07,1.10,.055,{tint:c});k.box(x*.565,-.165,z*.45,.11,.03,.10,{tint:c})}
  for(const s of both){k.box(0,.90,s*.46,1.19,.045,.03,{tint:c});k.box(s*.58,.90,0,.03,.045,.93,{tint:c});k.box(0,.44,s*.46,1.12,.03,.02,{tint:c})
   for(let j=0;j<11;j++)k.box(-.5+j*.1,0,s*.46,.008,.9,.008,{tint:c});for(let j=0;j<8;j++)k.box(0,.06+j*.105,s*.46,1.1,.008,.008,{tint:c})
   for(let j=0;j<8;j++)k.box(s*.58,0,-.35+j*.1,.008,.9,.008,{tint:c});for(let j=0;j<8;j++)k.box(s*.58,.06+j*.105,0,.008,.008,.88,{tint:c})}
  for(let l=0;l<3;l++)for(const i of both)for(const j of both)if(l<2||i+j!==0){const v=.8+.2*r();k.box(i*.26,l*.25,j*.205,.49,.245,.39,{side:(i+l)%2?'kraft':'crate',tint:(i+l)%2?[v,v,v]:lin('#476b8c')})}
  k.box(-.35,.55,.474,.24,.16,.005,{side:'label'});return .95}
}
// The light versions: same outline, same height, at most a hundred triangles.
const far={
 cartons(k){k.box(0,0,0,1.176,1.048,.934,{side:'farCartons',top:'kraft'})},
 white(k){k.box(0,0,0,1.17,1.073,.925,{side:'farWhite'})},
 retail(k){k.box(0,0,0,1.176,.98,.935,{side:'farRetail',topTint:lin('#c39a68')})},
 appliance(k){for(const s of both)k.box(s*.297,0,0,.588,1.12,.90,{side:'kraftBig'})},
 sacks(k){k.box(0,0,0,1.18,.97,.92,{side:'farSacks',top:'sack'})},
 crates(k){k.box(0,0,0,1.18,1.156,.926,{side:'farCrates',topTint:[.35,.35,.35]})},
 bottles(k){for(let l=0;l<3;l++)k.box(0,l*.335,0,1.16,.33,.92,{side:'bottles',top:'caps',rx:3,rz:2})},
 wrapped(k){k.box(0,0,0,1.16,1.0,.91,{side:'film',top:'film'});k.box(-.2,.99,.02,.60,.17,.64,{side:'film',top:'film'})},
 drums(k){for(const x of [-.395,0,.395])for(const z of [-.228,.228])k.lathe(x,0,z,7,[[.186,0],[.186,1.01]],{side:'drum',top:'lid'})},
 pails(k){k.box(0,0,0,1.15,.89,.90,{side:'farPails',topTint:[.8,.82,.82]})},
 reels(k){for(const x of [-.395,0,.395])for(const z of [-.228,.228])k.lathe(x,0,z,8,[[.19,0],[.19,.92]],{side:'paperRoll',top:'rollEnd'})},
 tyres(k){for(const s of both)k.lathe(s*.296,0,0,18,[[.285,0],[.285,1.03]],{side:'farTyres',tint:lin('#25282a'),topTint:lin('#0b0c0d')})},
 octabin:makers.octabin,mixed:makers.mixed,
 ibc(k){k.box(0,-.165,0,1.19,.14,.95,{tint:lin('#3a4145')});k.box(0,-.02,0,1.18,.98,.94,{side:'farIbc',topTint:lin('#e4e8e4')})},
 meshbox(k){k.box(0,-.08,0,1.18,1.02,.94,{side:'farMesh',topTint:lin('#5a4a38')});for(const x of both)for(const z of both)k.box(x*.565,-.165,z*.45,.09,.09,.08,{tint:lin('#5f7484')})}
}
// Tint per kind. The first entries are the most common ones.
const kraft=[0xd6b083,0xc89d6b,0xdcbb92,0xbb9060]
const tints={cartons:kraft,white:[0xf4f4f0,0xe9ebec],retail:[0xb8402f,0x2f6b9b,0x3d7f56,0xd99a2b,0x6b4a86],appliance:[0xdec29c,0xeeeeea],mixed:[0xd6b083,0xe0c39d],sacks:[0xe6dcc4,0xf2f1ec,0xcdb189],crates:[0x2f6fae,0xb5362b,0x3c8a55,0x8d9396,0xd9a81f],bottles:[0xffffff,0xd9efdc],wrapped:[0xdfe5e6,0xc9d6da,0x2c3134],drums:[0x2360a8,0x2b2f31,0xd9dad4],pails:[0xf1f2ee,0xe4d7a8],reels:[0xe9e4d8,0xd9dfe2],tyres:[0xffffff],octabin:[0xd2ab7b],ibc:[0xffffff],meshbox:[0xffffff,0xd9c7b0]}
// Relative frequency in the racks. Neighbouring slots hold the same article.
const share={cartons:15,white:12,retail:12,appliance:6,mixed:7,sacks:11,crates:10,bottles:9,wrapped:12,drums:6,pails:6,reels:5,tyres:3,octabin:5,ibc:4,meshbox:5}

export function createGoods({texture,box,range}){
 const material=new T.MeshStandardMaterial({map:goodsAtlas(texture),vertexColors:true,roughness:.74})
 const kinds={},bag=[]
 for(const [name,make] of Object.entries(makers)){const kit=new Kit(),height=make(kit,rng(97+name.length*131+name.charCodeAt(0)));const light=new Kit();far[name](light,rng(97+name.length*131+name.charCodeAt(0)));kinds[name]={name,geometry:kit.done(),light:light.done(),height,own:name==='ibc'||name==='meshbox',tints:tints[name]};for(let i=0;i<share[name];i++)bag.push(name)}
 const hash=(a,b,c)=>{const s=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return s-Math.floor(s)}
 const pick=(a,b=0,c=0,only)=>{const list=only||bag,name=list[Math.floor(hash(a,b,c)*list.length)],k=kinds[name];return {...k,tint:k.tints[Math.floor(hash(c,a+3.7,b)*k.tints.length)]}}
 // y is the top of the pallet deck.
 const put=(k,x,y,z,p,turn=0)=>{range(110);box(x,y,z,1,1,1,k.tint,p,0,k.light,material,0,turn);range(300)}
 // After assembly: 'list' are the meshes made of light versions.
 const pools=[],eye=new T.Vector3(1e9,0,0),near=15,most=72,gone=new T.Matrix4().makeScale(0,0,0),m=new T.Matrix4(),c=new T.Color()
 function gather(scene){
  const byGeo=new Map(Object.values(kinds).map(k=>[k.light,k]))
  scene.traverse(o=>{
   if(!o.isInstancedMesh||o.material!==material)return
   const kind=byGeo.get(o.geometry);if(!kind)return
   let pool=pools.find(p=>p.kind===kind)
   if(!pool){const mesh=new T.InstancedMesh(kind.geometry,material,most);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.setColorAt(0,c.set(0xffffff));pool={kind,mesh,from:[]};pools.push(pool)}
   pool.from.push({mesh:o,at:o.instanceMatrix.array.slice(),shown:new Uint8Array(o.count)})
  })
  for(const p of pools)scene.add(p.mesh)
 }
 function follow(at){
  if(eye.distanceToSquared(at)<.8)return
  eye.copy(at)
  for(const {mesh,from} of pools){
   let n=0
   for(const f of from){
    const s=f.mesh.boundingSphere,close=!s||s.center.distanceTo(at)<s.radius+near;let changed=false
    if(!close&&!f.any)continue
    f.any=false
    for(let i=0,o=0;i<f.shown.length;i++,o+=16){
     const dx=f.at[o+12]-at.x,dy=f.at[o+13]-at.y,dz=f.at[o+14]-at.z,d=dx*dx+dy*dy+dz*dz,on=close&&n<most&&d<(f.shown[i]?(near+1)**2:near**2)
     if(on){m.fromArray(f.at,o);mesh.setMatrixAt(n,m);f.mesh.getColorAt(i,c);mesh.setColorAt(n++,c);f.any=true}
     if(on!==!!f.shown[i]){f.shown[i]=on?1:0;f.mesh.setMatrixAt(i,on?gone:m.fromArray(f.at,o));changed=true}
    }
    if(changed)f.mesh.instanceMatrix.needsUpdate=true
   }
   mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
  }
 }
 return {material,kinds,pick,put,hash,gather,follow}
}
