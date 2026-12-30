// Totes on belts with waiting places. A way is a list of drives from rest to rest, one after the other, each of them
// [moment, seconds, share of the time for speeding up, from, to]. Between two drives the tote stands.
export const pitch=.85
const clamp=u=>Math.max(0,Math.min(1,u))
const ramp=(u,h)=>(u<h?u*u/(2*h):u>1-h?1-h-(1-u)**2/(2*h):u-h/2)/(1-h)
function unramp(u,h){const w=clamp(u)*(1-h);return w<h/2?Math.sqrt(2*h*w):w>1-1.5*h?1-Math.sqrt(2*h*Math.max(0,1-h-w)):w+h/2}
// The quickest drive over this distance at this speed and acceleration.
export function drive(at,from,to,speed=1.25,pull=1.5){
 const d=Math.abs(to-from),T=d<speed*speed/pull?2*Math.sqrt(d/pull):d/speed+speed/pull
 return [at,T,d<speed*speed/pull?.5:speed/pull/T,from,to]
}
export function along(way,t){let d=way[0];for(const e of way)if(e[0]<=t)d=e;else break;return d[3]+(d[4]-d[3])*ramp(clamp((t-d[0])/d[1]),d[2])}
// The latest moment at which a punctual tote is at this place.
export function latest(way,z){
 for(let k=way.length-1;k>=0;k--){const [at,T,h,p,q]=way[k],u=(z-p)/(q-p);if(u>=0||!k)return at+T*unramp(u,h)}
}
// The timetable of a queue. list: totes in the order in which they come, with the moment they do and the one at which
// they leave the foremost place. It repeats after 'cycle' seconds. places: from the foremost one to the last. A tote
// drives to the foremost place that is free by then and closes up as soon as the one ahead moves on. On a comb it can
// also wait where it was set down. pull: how briskly the first drive begins.
export function queue(list,from,places,cycle,comb=true,pull=1.5){
 // clear: so long after one tote has started from a place the next one may stop there without touching it.
 const left=places.map(()=>-1e9),ways=[],lag=.3,clear=1.5
 // Two rounds to warm up, the third one counts.
 for(let turn=-2;turn<=0;turn++)list.forEach(({come,go},n)=>{
  const g=go+turn*cycle,last=places.length-1;let c=come+turn*cycle;const need=left[last]+clear-drive(0,from,places[last],1.25,pull)[1];if(need>c){if(!comb)throw Error('No room on the belt');c=need}
  const ends=places.map(z=>c+drive(0,from,z,1.25,pull)[1]);let q=places.findIndex((_,q)=>left[q]+clear<=ends[q]+1e-9)
  const way=[drive(c,from,places[q],1.25,pull)];for(let p=q+1;p<places.length;p++)left[p]=Math.max(left[p],latest(way,places[p]))
  for(;q>0;q--){const at=Math.max(ends[q],left[q-1]+lag);left[q]=at;const d=drive(at,places[q],places[q-1]);way.push(d);ends[q-1]=at+d[1]}
  if(ends[0]>g+1e-6)throw Error('Too late at the end of the belt')
  left[0]=g;ways[n]=way
 })
 return ways
}
