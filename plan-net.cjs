// Finds the cyclic timetable of the FastBots and writes net-table.js. It assigns the totes of the aisles to the beats of
// the stations and the bots to their next aisle. Then it replans small groups of rounds until no two bots come too close.
// Last step: which stored tote leaves next, so that every tote gives exactly eight articles before it comes back empty.
//   node plan-net.cjs [seed] [seconds] [file]
const fs=require('fs'),esbuild=require('esbuild')
const N=(()=>{const module={exports:{}};new Function('module','exports',esbuild.buildSync({entryPoints:['net.js'],platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(module,module.exports);return module.exports})()
const {period:P,beats,beat,aisles,count,lanes,turnS,turnA,setDown,combOut,combIn,arrive,later,stored,leaves}=N,mod=(a,b)=>((a%b)+b)%b,sum=l=>l.reduce((a,b)=>a+b,0)
const [,,no=1,seconds=120,file='net-table.js']=process.argv;let seed=no*7919;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=l=>l[Math.floor(rnd()*l.length)]
// longest: seconds a bot may wait at a comb, brief: at the one where it takes a tote back, so that the next tote can close
// up in time. slow: it may also take the way back more slowly. clear: two bots stay so far
// apart, even if one is half a second early or late (a little more than the 1.6 m of the test, because the map is coarse).
// gap: seconds between two arrivals at a station. often: so many totes per period may go the same way.
const longest=5,brief=3.25,spare=2,slow=.9,clear=1.7,gap=6,often=1
const out=[],goal=[];for(let i=0;i<aisles;i++)for(let k=0;k<beats;k++){out.push({i,k,t:mod(N.startOf(i,k),P),x:N.aisleX(i)});goal.push({j:i,m:k,t:mod(N.beatOf(i,k),P),x:N.stationX(i)})}
const S=2*turnS.r,A=2*turnA.r,span=arrive[1]-arrive[0],memo=new Map()
const ways=(x0,x1)=>lanes.map((l,n)=>n).filter(n=>x0===x1||lanes[n][1]===Math.sign(x1-x0))
const quickest=(x0,z0,x1,z1,dir,v=N.limits.v)=>{const key=[x0,x1,dir,v].join();if(!memo.has(key))memo.set(key,Math.min(...ways(x0,x1).map(l=>N.leg(x0,z0,x1,z1,l,dir,v)?.run.time??Infinity)));return memo.get(key)}
const there=(o,g)=>quickest(o.x,combOut,g.x,combIn,1),home=(g,o,v)=>quickest(g.x+S,combIn,o.x+A,combOut,-1,v)
// How long after the opening of the window the tote can reach the station. What comes too early may wait at the aisle.
const slip=(o,g)=>mod(o.t+there(o,g)+setDown-g.t-arrive[0]+P/2,P)-P/2
// ---- First guess: the cheapest assignment (Hungarian method), then trades, because every aisle shall serve many stations.
function assign(C){const n=C.length,u=Array(n+1).fill(0),v=Array(n+1).fill(0),p=Array(n+1).fill(0),way=Array(n+1).fill(0)
 for(let i=1;i<=n;i++){p[0]=i;let j0=0;const low=Array(n+1).fill(Infinity),used=Array(n+1).fill(false)
  do{used[j0]=true;const i0=p[j0];let d=Infinity,j1=0;for(let j=1;j<=n;j++)if(!used[j]){const c=C[i0-1][j-1]-u[i0]-v[j];if(c<low[j]){low[j]=c;way[j]=j0}if(low[j]<d){d=low[j];j1=j}}
   for(let j=0;j<=n;j++)if(used[j]){u[p[j]]+=d;v[j]-=d}else low[j]-=d;j0=j1}while(p[j0])
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0)}
 const a=Array(n);for(let j=1;j<=n;j++)a[p[j]-1]=j-1;return a}
function mixed(C,from,to,more=()=>0){
 const a=assign(C),n=C.length,many=new Int16Array(1024),key=(x,y)=>from[x]*32+to[y],fee=c=>6*Math.max(0,c-often);a.forEach((y,x)=>many[key(x,y)]++)
 let extra=more(a);for(let it=0,M=150000;it<M;it++){const T=4*(1-it/M)+.02,u=Math.floor(rnd()*n),v=Math.floor(rnd()*n),p=a[u],q=a[v];let e=C[u][q]+C[v][p]-C[u][p]-C[v][q];if(u===v||e>50)continue
  const [b,c,d,f]=[key(u,p),key(v,q),key(u,q),key(v,p)];if(new Set([b,c,d,f]).size===4)e+=fee(many[b]-1)-fee(many[b])+fee(many[c]-1)-fee(many[c])+fee(many[d]+1)-fee(many[d])+fee(many[f]+1)-fee(many[f])
  if(e>40)continue;a[u]=q;a[v]=p;const x=more(a);e+=x-extra;if(e<=0||rnd()<Math.exp(-e/T)){extra=x;many[b]--;many[c]--;many[d]++;many[f]++}else{a[u]=p;a[v]=q}}
 return a}
const slips=out.map(o=>goal.map(g=>slip(o,g)))
const order=a=>{const c=new Float64Array(count);a.forEach((y,x)=>c[y]=Math.max(0,slips[x][y]));let s=0;for(let y=0;y<count;y++){const w=c[y%beats?y-1:y+beats-1]+gap-beat-c[y];if(w>0)s+=w>longest-1?40+w:2*w}return s}
const to=mixed(out.map((o,x)=>goal.map((g,y)=>{const w=slips[x][y];return (w>span||w<1-longest?1e4+Math.abs(w):Math.max(0,-w)*.6)+there(o,g)+3*rnd()})),out.map(o=>o.i),goal.map(g=>g.j),order)
const U=out.map((o,n)=>({n,o,g:goal[to[n]]}))
const then=mixed(U.map(({o,g})=>out.map(q=>{const T=home(g,q),w=mod(q.t-turnA.time-(o.t+there(o,g)+Math.max(0,-slip(o,g))+turnS.time)-T,P);return w<spare||w>home(g,q,slow)-T+longest-1?1e4+w:w+T+3*rnd()})),U.map(u=>u.g.j),out.map(o=>o.i))
U.forEach((u,n)=>u.next=then[n])
// ---- Everything on quarters of a second. map: how many bots are near a square at a moment, half a second early and late.
const dt=.25,Q=P/dt,H=2,cell=.2,X0=-56,Z0=-8.5,W=Math.ceil(82/cell),D=Math.ceil(25/cell),map=new Uint8Array(Q*W*D),base=(x,z)=>(Math.floor((z-Z0)/cell)*W+Math.floor((x-X0)/cell))*Q
function paint(s,x,z,w){const a=Math.ceil((z-clear-Z0)/cell-.5),b=Math.floor((z+clear-Z0)/cell-.5),s0=mod(s-H,Q),wrap=s0+2*H>=Q
 for(let r=a;r<=b;r++){const dz=Z0+(r+.5)*cell-z,half=Math.sqrt(clear*clear-dz*dz),c0=Math.ceil((x-half-X0)/cell-.5),c1=Math.floor((x+half-X0)/cell-.5)
  for(let o=(r*W+c0)*Q,e=(r*W+c1)*Q;o<=e;o+=Q)if(wrap)for(let h=0;h<=2*H;h++)map[o+(s0+h)%Q]+=w;else for(let h=o+s0,g=h+2*H;h<=g;h++)map[h]+=w}}
const sampled=(f,n)=>{const p=new Float32Array(2*n);for(let k=0;k<n;k++){const [x,z]=f(k*dt);p[2*k]=x;p[2*k+1]=z}return p},bases=(p,n,x=0)=>Int32Array.from({length:n},(_,k)=>base(p[2*k]+x,p[2*k+1]))
const nS=turnS.time/dt,nA=turnA.time/dt,most=longest/dt,few=brief/dt,spinS=sampled(t=>N.turning(0,combIn,1,turnS,t),nS),spinA=sampled(t=>N.turning(0,combOut,-1,turnA,t),nA),drives=new Map()
// All drives between two combs: every lane, every speed down to the slowest.
function choices(x0,z0,x1,z1,dir,low){const key=[x0,x1,dir].join();if(!drives.has(key)){const l=[];for(const lane of ways(x0,x1))for(let k=0,v;(v=Math.round((N.limits.v-.15*k)*100)/100)>=low-.001;k++){const q=N.leg(x0,z0,x1,z1,lane,dir,v);if(q){const n=q.run.time/dt,p=sampled(t=>q.way.at(q.run.at(t)),n+1);l.push({lane,v,n,p,b:bases(p,n)})}}drives.set(key,l)}return drives.get(key)}
// Everything that follows from the station and the next aisle of a round. False if the times do not fit.
function setup(u){
 const {o,g}=u,q=out[u.next],x1=q.x+A,T=there(o,g);u.slip=slip(o,g);if(u.slip>span||u.slip< -longest)return false
 const back=home(g,q),least=T+Math.max(0,-u.slip)+turnS.time,w=mod(q.t-turnA.time-(o.t+least)-back,P);if(w>home(g,q,slow)-back+2*longest+1)return false
 u.fast=T/dt;u.long=least+turnA.time+back+w;u.st=o.t/dt;u.mid=Math.round(u.long/dt)-nA
 u.outs=choices(o.x,combOut,g.x,combIn,1,1.5);u.backs=choices(g.x+S,combIn,x1,combOut,-1,slow);u.b=[base(o.x,combOut),bases(spinS,nS,g.x),base(g.x+S,combIn),base(x1,combOut)]
 u.T0=Math.min(...u.outs.map(a=>a.n));u.T1=Math.max(...u.outs.map(a=>a.n))+most;return true}
const fail=n=>{console.log(`Seed ${no}: no way for round ${n}`);process.exit(1)}
for(const u of U)if(!setup(u))fail(u.n)
// The turns at the aisles never change.
for(const u of U){const x=out[u.next].x+A;for(let k=0;k<nA;k++)paint(u.st+u.mid+k,spinA[2*k]+x,spinA[2*k+1],1);u.c=u.slip}
const link=()=>{const at=new Map(U.map(u=>[u.g.j*beats+u.g.m,u]));for(const u of U){u.before=at.get(u.g.j*beats+mod(u.g.m-1,beats));u.after=at.get(u.g.j*beats+mod(u.g.m+1,beats))}};link()
// Totes must reach a station in the order of its beats.
const wrong=(u,c)=>(beat+c-u.before.c<gap?30:0)+(beat+u.after.c-c<gap?30:0)
const run=new Int32Array(512),turn=new Int32Array(512),waitS=new Int32Array(512),waitA=new Int32Array(512),low=new Float64Array(512),via=[]
// The map summed up along the squares b, for the starts s0, s0+1, ...
const along=(b,n,s0,many,sums)=>{sums.fill(0,0,many);for(let r=0;r<n;r++){let o=b[r],s=(s0+r)%Q,left=many,j=0;while(left>0){const m=Math.min(left,Q-s);for(let e=j+m,q=o+s;j<e;j++,q++)sums[j]+=map[q];left-=m;s=0}}}
const standing=(b,s0,many,sums)=>{sums[0]=0;for(let j=0;j<many;j++)sums[j+1]=sums[j]+map[b+(s0+j)%Q]}
// The best way of this round between all others: lane, speed and waits, out and back. The later at the station, the worse.
function plan(u){
 const {T0,T1,mid,st}=u,nT=T1-T0+1;along(u.b[1],nS,st+T0,nT,turn);standing(u.b[0],st,most,waitS);low.fill(1e9,0,nT)
 for(const a of u.outs){along(a.b,a.n,st,most+1,run);const e=.4*rnd()+(N.limits.v-a.v)*.3;for(let w=0;w<=most;w++){const T=w+a.n,c=u.slip+(T-u.fast)*dt;if(c<0||c>span||T+nS>=mid)continue;const v=waitS[w]+run[w]+turn[T-T0]+wrong(u,c)+e+w*.02+c*.02;if(v<low[T-T0]){low[T-T0]=v;via[T-T0]={a,w,T,c}}}}
 const from=T0+nS,room=mid-from;let m=1e9;if(room<=0)return false;standing(u.b[2],st+from,room,waitS);standing(u.b[3],st+from,room,waitA)
 for(const b of u.backs){const lo=Math.max(0,room-b.n-most),hi=room-b.n;if(hi<0)continue;along(b.b,b.n,st+from+lo,hi-lo+1,run);const e=.4*rnd()+(N.limits.v-b.v)*.1
  for(let d=lo;d<=hi;d++){const c=run[d-lo]+waitA[room]-waitA[d+b.n]+e;if(c<m)for(let w=0;w<=few&&w<=d;w++){const k=d-w;if(k>=nT||low[k]>=1e9)continue;const v=low[k]+waitS[d]-waitS[k]+c+w*.02;if(v<m){m=v;Object.assign(u,via[k],{h:b,y:w})}}}}
 if(m>=1e9)return false;build(u);return true}
function build(u){const {a,w,T,h,y,mid}=u,p=new Float32Array(2*mid),x=u.g.x;for(let k=0;k<mid;k++){const s=k-T-nS,[q,r,dx]=s<-nS?[a.p,Math.max(0,k-w),0]:s<0?[spinS,k-T,x]:[h.p,Math.max(0,Math.min(h.n,s-y)),0];p[2*k]=q[2*r]+dx;p[2*k+1]=q[2*r+1]}u.p=p}
const put=(u,w)=>{for(let k=0;k<u.mid;k++)paint(u.st+k,u.p[2*k],u.p[2*k+1],w)}
// Overlaps with the others. At both ends a round touches its own turns at the aisles, six counts altogether.
const cost=(u,own)=>{let c=wrong(u,u.c)-(own?0:6);for(let k=0;k<u.mid;k++)c+=map[base(u.p[2*k],u.p[2*k+1])+(u.st+k)%Q]-own;return c}
const total=()=>sum(U.map(u=>u.cost=cost(u,2*H+1)))
const near=(u,v)=>{let m=99;for(let k=0;k<u.mid;k++)for(let q=mod(u.st+k-v.st,Q);q<v.mid;q+=Q)m=Math.min(m,(u.p[2*k]-v.p[2*q])**2+(u.p[2*k+1]-v.p[2*q+1])**2);return Math.sqrt(m)}
const many=new Int16Array(2048),book=(u,w)=>{many[u.o.i*32+u.g.j]+=w;many[1024+u.g.j*32+out[u.next].i]+=w},fees=()=>{let c=0;for(const v of many)c+=Math.max(0,v-often);return 2*c}
const save=u=>{const {g,next,a,w,T,c,h,y,p}=u;return [u,{g,next},{a,w,T,c,h,y,p}]},load=(list,all)=>{for(const [u,g] of list){Object.assign(u,g);if(all)setup(u)}for(const [u,,p] of list)Object.assign(u,p);if(all)link()}
for(const u of U)book(u,1);const begin=Date.now();for(const u of [...U].sort(()=>rnd()-.5)){if(!plan(u))fail(u.n);put(u,1)}
let now=total(),best=now,price=fees(),steps=0,kept=U.map(save),since=0;const first=now
while(best>0&&Date.now()-begin<seconds*1000){steps++
 // Cool down three times, each time from the best timetable so far.
 const part=(Date.now()-begin)/seconds/1000*3,heat=4*Math.max(0,.75-part%1)**2+.02;if(Math.floor(part)>since){since=Math.floor(part);for(const u of U){put(u,-1);book(u,-1)}load(kept,true);for(const u of U){put(u,1);book(u,1)}price=fees();now=total()}
 const bad=U.filter(u=>u.cost>0),u=pick(bad),set=new Set([u]),kind=rnd()<.5?rnd()<.65?1:2:0;let v=null
 // Trade the next aisle with another round, or the station together with it.
 const trade=()=>{[u.next,v.next]=[v.next,u.next];if(kind===2)[u.g,v.g]=[v.g,u.g]}
 if(kind){let ok=false;for(let t=0;t<40&&!ok;t++){v=pick(U);if(v===u)continue;trade();ok=setup(u)&&setup(v);trade();setup(u);setup(v)}if(!ok)continue;set.add(v)}
 if(rnd()<.6)for(const w of bad)if(set.size<5&&w!==u&&near(u,w)<clear+.6)set.add(w);const size=1+Math.floor(rnd()*rnd()*(kind?5:9))
 while(set.size<size){const v=pick([...set]),l=U.filter(q=>!set.has(q)&&(q.g.j===v.g.j||q.o.i===v.o.i||out[q.next].i===out[v.next].i||Math.abs(q.g.x-v.g.x)<7&&rnd()<.3));if(!l.length)break;set.add(pick(l))}
 const group=[...set],old=group.map(save),done=[];let was=price,is=0;for(const q of group){put(q,-1);was+=cost(q,0)}
 if(kind){book(u,-1);book(v,-1);trade();setup(u);setup(v);book(u,1);book(v,1);if(kind===2){link();[u.c,v.c]=[v.c,u.c]}}
 const fee=fees();is=fee;for(const q of group.sort(()=>rnd()-.5)){if(!plan(q)){is=Infinity;break}is+=cost(q,0);put(q,1);done.push(q)}
 if(is>was&&rnd()>Math.exp((was-is)/heat)){for(const q of done)put(q,-1);if(kind){book(u,-1);book(v,-1)}load(old,kind);if(kind){book(u,1);book(v,1)}for(const q of group)put(q,1)}else price=fee
 now=total();if(now<best){best=now;kept=U.map(save)}}
load(kept,true)
const kinds=(f,g)=>{const l=Array.from({length:aisles},()=>new Set());U.forEach(u=>l[f(u)].add(g(u)));return l.map(s=>s.size).join(' ')}
console.log(`Seed ${no}: ${sum(U.map(u=>u.long))/P} bots, conflicts ${first} -> ${best} after ${steps} steps in ${((Date.now()-begin)/1000).toFixed(0)} s, aisles per station ${kinds(u=>u.g.j,u=>u.o.i)}, back to ${kinds(u=>u.g.j,u=>out[u.next].i)}, mean ways ${(sum(U.map(u=>Math.abs(u.o.x-u.g.x)))/count).toFixed(1)} m and ${(sum(U.map(u=>Math.abs(out[u.next].x+A-u.g.x-S)))/count).toFixed(1)} m, latest arrival ${(Math.max(...U.map(u=>u.c))+arrive[0]).toFixed(1)}`)
if(best)process.exit(1)
// ---- The circuit of the totes, see net.js. One choice for each aisle and level: how long a tote stays in the rack.
const key=(a,b)=>a*beats+mod(b,beats),byGoal=new Map(U.map(u=>[key(u.g.j,u.g.m),u])),byOut=new Map(U.map(u=>[key(u.o.i,u.o.k),u]))
const back=U.map(u=>out[byGoal.get(key(u.g.j,u.g.m+later)).next]),swap=new Uint8Array(aisles*4)
const next=n=>{const {i,k}=back[n];return byOut.get(key(i,k+stored+leaves[swap[i*4+mod(k+stored,4)]])).n}
const rings=()=>{const seen=new Set(),l=[];for(let n=0;n<count;n++)if(!seen.has(n)){const c=[];let m=n;do{seen.add(m);c.push(m);m=next(m)}while(m!==n);l.push(c)}return l}
const off=l=>l.reduce((s,v)=>s+(v-1)**2,0)
// Every ring is cut into eights. Best: in every period one empty tote per station and one refilled per aisle.
const rate=()=>{const R=rings(),odd=R.filter(r=>r.length%8).length,st=Array(aisles).fill(0),ai=Array(aisles).fill(0),cut=[];if(odd)return [100+20*odd+R.length]
 for(const r of R){let b=null;for(let o=0;o<8;o++){const s=[...st],a=[...ai];r.forEach((n,k)=>{if(k%8===o)s[U[n].g.j]++;if(k%8===(o+1)%8)a[U[n].o.i]++});const c=off(s)+off(a);if(!b||c<b[0])b=[c,s,a,o]}st.splice(0,aisles,...b[1]);ai.splice(0,aisles,...b[2]);r.forEach((n,k)=>cut[n]=mod(k-b[3]-1,8))}
 // One of the articles for the pallets has to be picked on the first visit of its tote, because that is the one to follow.
 return [off(st)+off(ai)+(U.some(u=>!cut[u.n]&&u.g.j%4===3)?0:4),cut]}
let at=rate(),good=at,keep=swap.slice();for(let t=0,M=400000;t<M&&good[0];t++){const T=3*(1-t/M)+.3,a=Math.floor(rnd()*48),b=rnd()<.6?Math.floor(rnd()*48):a;swap[a]^=1;if(b!==a)swap[b]^=1;const c=rate();if(c[0]<=at[0]||rnd()<Math.exp((at[0]-c[0])/T)){at=c;if(c[0]<good[0]){good=c;keep=swap.slice()}}else{swap[a]^=1;if(b!==a)swap[b]^=1}}
swap.set(keep);console.log(`Totes: deviation ${good[0]}, rings of ${rings().map(r=>r.length).join(' ')}`);if(good[0])process.exit(1)
const rows=U.map(u=>[u.o.i,u.o.k,u.g.j,u.g.m,u.a.lane,u.a.v,u.w*dt,u.next,u.h.lane,u.h.v,u.y*dt,next(u.n),swap[u.o.i*4+u.o.k%4],good[1][u.n]])
fs.writeFileSync(file,'// Written by plan-net.cjs, do not edit. One row for each of the 96 rounds: aisle, beat, station, its beat, lane, speed, wait,\n// next round of the bot, lane back, speed back, wait at the station, next round of the tote, longer in the rack, articles taken before.\nexport const table=[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n')
