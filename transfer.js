// Hand-over from the hall to a station with a state of its own. In the hall every carton is a pure function of time,
// behind this point it becomes an object. A transfer finds the cartons that have come past since the last step, each one
// exactly once and in their order, however long the step was. After a jump in time it starts afresh: what came past in
// between is not delivered late.
//   lanes   aisles whose cartons come past, every one has some that go over
//   passes  seconds after o.at at which carton o comes past
//   takes   whether the timetable sends carton o over
//   kept    order numbers that have been turned away, 'news' counts them. The hall hands in 'stays', a copy of the plant
//           has its own list.
import {order} from './flow.js'
// Cartons of the hall that stay on their normal way, although the timetable sends them over. order() has to ask here.
export const stays=new Map()
const beat=12,leap=30,memory=3*3600
export class Transfer{
 constructor({lanes,passes,takes,kept=new Map()}){Object.assign(this,{lanes,passes,takes,kept});this.sure=new Set();this.start(NaN)}
 start(t){
  this.time=t;this.list=[];this.sure.clear();if(t!==t)return
  // Back from now to the last carton that has already come past.
  this.next=this.lanes.map(i=>{let n=Math.ceil((t-order(i,0).at)/beat);for(let k=0;k<100;k++,n--){const o=order(i,n-1);if(this.mine(o)&&o.at+this.passes(o)<=t)break}return this.pull({i,n})})
 }
 mine(o){return o.terminal&&this.takes(o)}
 pull(l){let o;do o=order(l.i,l.n++);while(!this.mine(o));l.o=Object.assign(o,{due:o.at+this.passes(o)});return l}
 // Everything due up to the time t. Cartons of one lane never overtake each other.
 fill(t){const n=this.list.length;for(const l of this.next)while(l.o.due<=t){this.list.push(l.o);this.pull(l)}if(this.list.length>n)this.list.sort((a,b)=>a.due-b.due)}
 // Cartons since the last step, 'due' is the moment at which each of them came past. Whoever has said nothing takes them.
 step(t){
  if(!(t>=this.time&&t-this.time<=leap)){this.start(t);return []}
  this.time=t;this.fill(t);const out=[]
  while(this.list[0]?.due<=t){const o=this.list.shift();this.sure.delete(o.id);if(!this.kept.has(o.id))out.push(o)}
  // The lorry with a carton that was turned away has left long ago.
  for(const [id,at] of this.kept){if(at>t-memory)break;this.kept.delete(id)}
  return out
 }
 // Those that will come past within the next s seconds, as far ahead as the station wants to know.
 coming(s){if(!this.next)return [];this.fill(this.time+s);return this.list.filter(o=>o.due<=this.time+s&&!this.kept.has(o.id))}
 // The decision about a carton from this list falls once and before it comes past. Both say whether it is as wished.
 accept(o){if(this.kept.has(o.id))return false;if(o.due>this.time)this.sure.add(o.id);return true}
 refuse(o){if(this.kept.has(o.id))return true;if(this.sure.has(o.id)||!(o.due>this.time))return false;this.kept.set(o.id,o.due);this.kept.news=(this.kept.news??0)+1;return true}
}
