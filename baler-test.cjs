// Cardboard loop over three hours: every sheet is counted, trolleys and people keep apart,
// the ram moves only behind closed gate and door, nothing jumps, bales reach their places.
const assert=require('node:assert/strict')
const M=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './baler.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports})()
const b=new M.Baler(),dt=.05;let past=null,top=0,baled=0,made=b.made,rounds=0
for(let t=0;t<10800;t+=dt){
 const before={ram:b.ram,gate:b.gate,door:b.door},eye=t%900>400&&t%900<430?{x:-71.2,z:6}:null
 b.step(dt,eye);const m=b.man
 if(b.made>made){made=b.made;baled+=M.baleSheets;assert(b.cart.bale)}
 const n=b.trolleys.reduce((n,q)=>n+q.sheets.length,0)+b.sliding.length+(m.held?.length||0)+b.loose
 assert.equal(n+b.fed-b.loose,b.serial,'sheets lost at '+t.toFixed(1))
 for(const q of b.trolleys){assert(q.sheets.length<=M.load);if(q.slot===null&&b.sliding.some(s=>s.to===q))assert.fail('trolley taken from under a sliding sheet')}
 if(Math.abs(b.ram-before.ram)>1e-6)assert(b.gate<1e-6&&(b.door<1e-6||b.ram<before.ram),'ram moves with an open gate or door at '+t.toFixed(1))
 const [p,q]=b.trolleys;assert(Math.abs(p.x-q.x)>.72||Math.abs(p.z-q.z)>1.22||Math.hypot(p.x-q.x,p.z-q.z)>1.4,'trolleys touch at '+t.toFixed(1))
 // The person stays outside trolleys, bales and the machine.
 for(const q of b.trolleys){const c=Math.cos(q.a),s=Math.sin(q.a),dx=m.x-q.x,dz=m.z-q.z,u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);assert(u>.48||v>.80,`person in a trolley at ${t.toFixed(1)}: ${u.toFixed(2)} ${v.toFixed(2)}`)}
 assert(m.x>M.press.front+.42||Math.abs(m.z-M.press.z)>1.2,'person in the baler at '+t.toFixed(1)+' '+m.x.toFixed(2))
 const now=[m.x,m.z,...b.trolleys.flatMap(q=>[q.x,q.z]),b.cart.x,b.cart.z,...b.load(),b.ram,b.gate,b.door]
 if(past)now.forEach((v,i)=>{const s=Math.abs(v-past[i])/dt;if(i<8)top=Math.max(top,s);assert(s<(i<2?2.1:i<8?1.5:3.6),`jump ${i} at ${t.toFixed(1)}: ${s.toFixed(2)} ${JSON.stringify(b.now)}`)});past=now
 if(b.bales.length===M.bales.length&&t%600<dt)b.collect()
 assert(new Set(b.bales.map(q=>q.at)).size===b.bales.length)
}
console.log(b.rounds,b.made,b.cycles)
assert(b.rounds>36&&b.made>8,'rounds '+b.rounds+' bales '+b.made)
console.log(`Cardboard loop OK: ${b.fed} sheets in 3 h, ${b.rounds} trolleys, ${b.made-2} bales, peak ${top.toFixed(2)} m/s`)
// Somebody stays: a full bale store is emptied all the same.
for(const d of [10,40]){const b=new M.Baler();let fed=0,still=0,worst=0,most=0;for(let t=0;t<18000;t+=.05){b.step(.05,null);if(b.due(d))b.collect();most=Math.max(most,b.bales.length);if(b.fed!==fed){fed=b.fed;still=0}else worst=Math.max(worst,still+=.05)}assert(b.made>8&&worst<(d>22?900:1500),`visitor at ${d} m: stands ${Math.round(worst)} s, ${b.made} bales`)}
console.log('Cardboard loop with a visitor who stays OK')
