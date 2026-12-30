// Trade-fair mode, links and the size of photographs.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:[__dirname+'/show.js'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text);return module.exports}
const {Fair,rest,longest,readLink,writeLink,find,photoSize}=load()
{
 const seen=[];let rounds=0,left=0,live=null
 const act=(name,s)=>({begin(){seen.push(name);live=name;left=s},running:()=>live===name&&left>0,end(){live=null}}),acts=[act('a',20),act('b',1e9),act('c',0),act('d',30)]
 const f=new Fair(acts,()=>rounds++),run=(s,busy)=>{for(let t=0;t<s;t+=.1){left-=.1;f.step(.1,busy)}}
 run(200);assert(!f.on&&!seen.length,'starts by itself');f.arm();assert(f.on&&seen.join()==='a');run(21);assert.equal(seen.join(),'a,b')
 // An act that never ends is ended, one that cannot start is passed over.
 run(longest+1);assert.equal(seen.join(),'a,b,c,d');assert.equal(rounds,0);run(31);assert.equal(seen.at(-1),'a');assert.equal(rounds,1)
 f.input();assert(!f.on&&live===null,'act goes on under the visitor');run(rest-1);assert(!f.on);f.input();run(rest-1);assert(!f.on,'input does not count');run(1.2);assert(f.on&&seen.at(-1)==='b','programme does not go on')
 f.input();run(rest*3,true);assert(!f.on,'interrupts the game');run(longest-rest*3+1,true);assert(f.on,'waits for ever');f.input();assert(!f.on);f.disarm();run(rest*3);assert(!f.on);const n=new Fair([act('x',0)]);n.arm();assert(!n.on);console.log('Fair OK: '+seen.join(' '))
}
{
 // No act is cut off: the longest journey of an order through the main hall fits with a minute to spare. The timetable
 // decides how long it is, raise the limit in show.js when it grows.
 const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:[__dirname+'/flow.js'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text);const F=module.exports;let most=0
 for(let i=0;i<F.lanes;i++)for(let n=0;n<8;n++){const o=F.order(i,n);most=Math.max(most,o.end-o.start)}assert(most>300&&most+60<longest,'journey of '+most+' s');console.log('Journey fits: '+most.toFixed(0)+' s of '+longest)
}
{
 const P=['SSI Flexi','FastBots','AutoStore · 30 Roboter','Quergurtsorter','Sortierung','Tiefkühllager','Behältertechnik · 2 Ansichten'],L=['Nachmittag','Morgen','Abend','Nachtschicht','Regen','Schneefall'],r=h=>readLink(h,P,L)
 assert.deepEqual(r(''),{});assert.deepEqual(r('#autostore'),{place:2});assert.deepEqual(r('#rundflug&licht=nacht'),{start:'rundflug',light:3});assert.deepEqual(r('#ziel=Tiefk%C3%BChllager&licht=SCHNEE'),{place:5,light:5});assert.deepEqual(r('#ziel=sorter'),{place:3});assert.deepEqual(r('#start=paket'),{start:'paket'});for(const h of ['#start=stationen','#stationen'])assert.deepEqual(r(h),{start:'stationen'})
 for(const bad of ['#%E0%A4%A','#blick=1,2,3','#blick=a,b,c,d,e','#blick=1,,3,4,5','#blick=1,2,3,4,1e9','#ziel=','#licht=','#start=<script>','#&&=&','#ziel=gibtesnicht'])assert.deepEqual(r(bad),{},bad)
 for(let k=0;k<200;k++){const v=[Math.random()*150-75,1.67,Math.random()*250-150,Math.random()*40-20,Math.random()*2-1],q=r(writeLink(...v,k%2?'Abend':'')),a=q.view;assert(Math.hypot(a[0]-v[0],a[1]-v[1],a[2]-v[2])<.01&&Math.cos(a[3]-v[3])>.99999&&Math.abs(a[4]-v[4])<.001);assert.equal(q.light,k%2?2:undefined)}
 assert.equal(find(P,'sortierung'),4);console.log('Links OK')
}
{
 for(const a of [.46,1,1.33,1.78,3.5])for(const m of [2048,4096,16384])for(const s of [false,true]){const [w,h]=photoSize(a,m,s);assert(w<=m&&h<=m&&w%2===0&&h%2===0&&Math.abs(w/h/a-1)<.01&&w*h<=(s?3.71e6:8.31e6),[a,m,w,h].join())}
 assert.deepEqual(photoSize(16/9,16384),[3840,2160]);console.log('Photo size OK')
}
