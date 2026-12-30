// The queue of the graphics programs, with a card that takes its time.
const assert=require('node:assert/strict'),load=require('esbuild').buildSync({entryPoints:['links.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text,m={exports:{}};new Function('module','exports',load)(m,m.exports)
const DONE=0x91B1,wait=ms=>new Promise(o=>setTimeout(o,ms))
function card(parallel){
 const log=[],until=new Map(),gl={SYNC_STATUS:1,SIGNALED:2,flush(){},isContextLost:()=>false,
  getExtension:n=>n==='KHR_parallel_shader_compile'&&!parallel?null:{},compileShader:s=>log.push('shader '+s),linkProgram:p=>{log.push(p);until.set(p,performance.now()+15)},
  getAttachedShaders:p=>['v'+p,'f'+p],getShaderParameter:()=>true,getProgramParameter:(p,what)=>what===DONE?performance.now()>(until.get(p)??1e9):7,
  fenceSync:()=>({at:performance.now()+15}),getSyncParameter:s=>performance.now()>s.at?2:1,deleteSync(){}}
 return {gl,log}
}
;(async()=>{
 for(const parallel of [true,false]){
  const {gl,log}=card(parallel);m.exports.paceLinks(gl,3);assert(gl.getExtension('KHR_parallel_shader_compile'),'nobody can ask what is ready')
  const all=[...'abcdefgh'];for(const p of all){gl.compileShader('v'+p);gl.compileShader('f'+p);gl.linkProgram(p)}
  if(!parallel)assert.equal(log.length,0,'shaders are sent before it is their turn')
  // The three of the first picture, and one that somebody draws with out of turn: it must not take a place of theirs.
  gl.paced.first=3;gl.paced.prefer(['f','g','h']);assert.equal(gl.getProgramParameter('b',DONE),false);assert.equal(gl.getProgramParameter('b',5),7)
  const sent=()=>log.filter(x=>x.length===1),done=p=>gl.getProgramParameter(p,DONE);for(let k=0;k<100&&!['f','g','h'].every(done);k++)await wait(10)
  assert(['f','g','h'].every(done),'the first picture waits for ever');assert.equal(sent().slice(0,4).sort().join(''),'bfgh','sent '+sent())
  gl.paced.first=Infinity;for(let k=0;k<150&&!all.every(done);k++)await wait(10);assert(all.every(done));assert.equal(sent().length,8,'sent twice')
  if(!parallel)for(const p of all)assert(log.indexOf('shader v'+p)<log.indexOf(p)&&log.includes('shader f'+p),'program before its shaders')
 }
 console.log('Queue of the programs OK')
})().catch(e=>{console.error(e);process.exit(1)})
