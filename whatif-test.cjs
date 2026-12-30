// Planning game: its points are those of the real model, work comes in small slices, the text says what the curve shows.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"export * from './whatif.js';export {AutoStore,TICK} from './autostore.js'",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'}).outputFiles[0].text);return module.exports}
const {Study,fleets,warm,span,AutoStore,TICK}=load()
const s=new Study();assert.equal(s.share,0);assert.equal(s.words(6),'');assert(!s.work(5));s.start(6)
const times=[];let points=0,last=0;while(s.job){const t=performance.now();if(s.work(14))points++;times.push(performance.now()-t);assert(s.share>=last-1e-9||!s.job);last=s.share}
assert.equal(points,fleets.length);times.sort((a,b)=>a-b);assert(times[times.length>>1]<22,'slices take '+times[times.length>>1]+' ms')
const l=s.row(6);assert.deepEqual(l.map(q=>q.fleet),fleets);const g=new AutoStore({lines:Infinity,fleet:18,staff:6});let from=0;for(let i=1;i<=(warm+span)/TICK;i++){g.step(TICK,null);if(i===warm/TICK)from=g.stats.delivered}
assert.equal(l[2].rate,(g.stats.delivered-from)*3600/span,'differs from the plant itself');for(let k=1;k<l.length;k++)assert(l[k].rate>l[k-1].rate*.97,'curve falls '+l.map(q=>q.rate))
s.start(6);assert(!s.job,'runs twice');s.start(2);while(s.job&&s.row(2).length<2)s.work(50);s.stop();assert(!s.job);s.start(2);while(s.job)s.work(100)
const a=s.verdict(6),b=s.verdict(2);assert(a.enough>b.enough,'more ports need more robots');assert.equal(b.limit,'ports');assert(/30 Robotern/.test(s.words(2))&&!/NaN|undefined/.test(s.words(2)+s.words(6)))
console.log('Planning game OK: 6 ports '+l.map(q=>Math.round(q.rate)).join(' ')+', 2 ports '+s.row(2).map(q=>Math.round(q.rate)).join(' '));console.log(s.words(6));console.log(s.words(2))
