// What a tote holds. Eight equal articles lie in one layer, two rows of four. Every visit to a pick station
// takes one, and only an empty tote is filled again. When that happens is up to circuit.js.
const mod=(n,m)=>((n%m)+m)%m
export const perTote=8,articleSize=[.142,.152,.186]

// Places in the tote, in the frame of the tote: x along it, z towards the operator. The front row goes first,
// from the left to the right. What lies behind slides down to the front stop as soon as the place is free,
// so the second round is taken there as well, from the right to the left.
export const columns=[0,1,2,3,3,2,1,0]
const [wide,,deep]=articleSize,wall=.3205,rim=.31,slack=.002
export const pitch=.157,frontStop=.112,behind=deep+.001,rowAt=[.0935,-.0935]
const even=c=>(c-1.5)*pitch
// Fingers need this much on both sides of an article. They push its neighbours aside, and there those stay.
export const fingers=.028
// layout[l]: columns of the front row before the pick and while the hands hold article l.
export const layout=(()=>{
 const list=[]
 let at=columns.slice(0,4).map(even)
 for(let l=0;l<perTote;l++){
  const g=columns[l],here=[0,1,2,3].filter(c=>l<4||columns.indexOf(c,l)>=0),rest=[...at],held=[...at]
  for(const s of [-1,1]){
   // The outermost neighbour may touch the wall. Without a neighbour the hand itself passes the rim.
   const side=here.filter(c=>(c-g)*s>0).length,limit=side?wall-slack-wide/2-(side-1)*(wide+slack)-wide-fingers:rim-fingers-wide/2
   if(held[g]*s>limit)held[g]=limit*s
  }
  for(const s of [-1,1])for(let c=g+s,last=held[g],room=wide+fingers;here.includes(c);c+=s,room=wide+slack){held[c]=s*Math.max(s*rest[c],s*last+room);last=held[c]}
  list.push({rest,held});at=[...held]
  if(l<4)at[g]=even(g)
 }
 return list
})()
// Is article s in the front row when l articles are gone?
export const forward=(s,l)=>s<4||7-s<l

// A supplier's pallet brings twelve articles, a block of eight each. The range repeats after 61 of them: totes that meet
// in one shipping carton were filled up to 72 blocks apart, but never 61, so their articles always differ.
export const blocks=12,assortment=61
export const articleIndex=(k,f)=>mod(f+20*k,assortment)
