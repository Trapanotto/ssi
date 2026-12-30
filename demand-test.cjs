// Orders come at random: another article every time, sometimes three at once, sometimes none for a quarter of an hour.
// Five different days of twelve hours each. No aisle may ever get stuck, because replenishment brings what is short.
const assert=require('node:assert/strict')
const S=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['stock.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const hours=12,rates=[],gaps=[];let same=0,pairs=0,worst=0
for(const seed of [11,4711,90210,77,2026]){
 const I=new S.Inventory({seed}),from=I.time,start={...I.stats},done=new Set(I.units),issued=I.lanes.map(l=>l.issued),before=I.lanes.map(()=>null)
 const seen=I.lanes.map(l=>({trucked:l.trucked,front:l.front})),moved=I.lanes.map(()=>I.time)
 while(I.time<from+hours*3600){
  I.advance(.05);const t=I.time
  for(const l of I.lanes){
   const a=seen[l.i],i=l.i
   // Only the front pallet of a vehicle is fixed. What moves up behind it is the article that is shortest just then.
   if(l.trucked!==a.trucked){
    assert.equal(l.incoming.sku,a.front,l.name+' gets another article than the one at the front of its vehicle')
    const n=[0,1,2].map(k=>I.stock(l,k));assert.equal(n[l.front],Math.min(...n),l.name+' does not order what it is short of: '+n+' front '+l.front)
    a.trucked=l.trucked;a.front=l.front
   }
   assert.equal(l.front,a.front,'the front pallet changes while somebody may look at it')
   if(l.issued!==issued[i]){const q=l.queue.at(-1)??l.crane.u.order;if(before[i]){pairs++;if(before[i][1]===q.sku)same++;gaps.push(t-before[i][0])}before[i]=[t,q.sku];issued[i]=l.issued}
   // Stuck: orders wait, but nothing leaves the racking.
   if(!l.queue.length||l.crane&&!l.crane.put)moved[i]=t
   worst=Math.max(worst,t-moved[i]);assert(t-moved[i]<900,l.name+' is stuck at '+t.toFixed(0)+', seed '+seed)
   assert(I.room(l)>=0,l.name+' has no place left for what it is short of')
  }
 }
 const sent=I.stats.shipped-start.shipped,due=I.stats.requests-start.requests
 assert(sent>due-12,'only '+sent+' of '+due+' orders');rates.push(sent/hours)
}
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length,rate=mean(rates),spread=Math.sqrt(mean(gaps.map(g=>(g-mean(gaps))**2)))/mean(gaps)
assert(rate>85&&rate<92,'the mean of the day has changed: '+rate)
assert(spread>.7&&Math.abs(same/pairs-1/3)<.05,'demand does not vary: '+spread+' '+same/pairs)
// The same seed gives the same day, whatever the length of the steps. Another seed gives another one.
const run=(seed,step)=>{const I=new S.Inventory(seed&&{seed});while(I.time<7200-1e-6)I.advance(Math.min(step,7200-I.time));return JSON.stringify([I.stats,I.lanes.map(l=>[l.front,l.queue]),[...I.units].map(u=>[u.id,u.sku,u.state,...S.palletPose(u,I.time).map(v=>v.toFixed(3))])])}
assert.equal(run(77,.05),run(77,60));assert.equal(run(0,1),run(0,.4));assert.notEqual(run(77,60),run(78,60))
console.log('Demand OK: '+rates.map(r=>r.toFixed(1)).join(' / ')+' shipments an hour, longest wait for goods '+worst.toFixed(0)+' s, spread of the gaps '+spread.toFixed(2)+', same article again '+(100*same/pairs).toFixed(0)+' %')
