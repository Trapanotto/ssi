// The articles of the pick stations as objects. Each one stays the same from the trailer at WE 07-09 through the
// tote, which it shares with seven others, until its parcel or pallet has left. flow.js says where it is.
import * as F from './flow.js'

export function buildArticles({group,article,place,leap=()=>{},rise=()=>{}}){
 // The fillings of a dock take their turns in the pool. Its length is a multiple of the range, so article number
 // and appearance always belong together.
 const pool=[0,1,2].map((_,k)=>Array.from({length:F.lots},(_,f)=>Array.from({length:F.perTote},()=>{
  const g=group();article(g,F.articleIndex(k,f));g.matrixAutoUpdate=false;g.visible=false;return g
 })))
 // turn: the step in which somebody last claimed the article. On a pallet it is held until the pallet lets go.
 const all=pool.flat(2),stamp=new Int32Array(all.length),held=-1
 all.forEach((g,i)=>g.userData.no=i)
 const lot=(k,f)=>pool[k][F.mod(f,F.lots)]
 let turn=0
 // Most of the pool is out at any time. 'lit' knows it without asking every single object, and whoever shows up says so.
 const lit=new Uint8Array(all.length)
 const show=(g,by=turn)=>{const n=g.userData.no;stamp[n]=by;if(!lit[n]){lit[n]=1;g.visible=true;rise(g)}}
 // Position and matrix by hand, m gives the rotation. What stands still keeps its matrix and is not drawn anew.
 function set(g,x,y,z,m){
  const e=g.matrix.elements
  if(e[12]===x&&e[13]===y&&e[14]===z&&e[0]===(m?m[0]:1)&&e[5]===(m?m[5]:1))return
  leap(g,x,y,z)
  if(m)for(let i=0;i<11;i++)e[i]=m[i];else{e[0]=e[5]=e[10]=1;e[1]=e[2]=e[4]=e[6]=e[8]=e[9]=0}
  e[12]=x;e[13]=y;e[14]=z;g.position.set(x,y,z);g.matrixWorldNeedsUpdate=true
 }
 // Pallets in the trailers, on the way to the gantry and under it.
 const stacks=[0,1,2].map(()=>Array.from({length:F.stacks},()=>({m:null,left:0,aboard:false,x:0,y:0,z:0})))
 function incoming(k,t){
  const a=t-F.supplyBase(k),now=Math.floor((a-F.gripped)/F.fillBeat),changed=[]   // now: the last filling the gripper has taken
  for(let i=0,m=Math.floor((now+1)/F.blocks);i<F.stacks;i++,m++){
   const s=stacks[k][F.mod(m,F.stacks)],age=a-F.palletBeat*m,aboard=age<F.leaveAt
   const p=aboard?F.trailerPose(k,m,t):F.supplyPose(k,age),left=p?Math.max(0,now+1-m*F.blocks):F.blocks
   if(s.m===m&&s.left===left&&s.aboard===aboard&&(!p||s.x===p[0]&&s.y===p[1]&&s.z===p[2]))continue
   if(s.m!==null)for(let j=s.left;j<F.blocks;j++)for(const g of lot(k,s.m*F.blocks+j))stamp[g.userData.no]=0
   Object.assign(s,{m,left,aboard});if(p){[s.x,s.y,s.z]=p;changed.push(s)}
  }
  // Only when all have let go: after a jump in time two pallets may stand for the same articles.
  for(const s of changed)for(let j=s.left;j<F.blocks;j++)lot(k,s.m*F.blocks+j).forEach((g,n)=>{
   if(s.aboard&&F.enclosed(j,n))return
   const at=F.packed(j,n);set(g,s.x+at[0],s.y+at[1],s.z+at[2]);show(g,held)
  })
  if(a<F.fillBeat*now+1e-6)lot(k,now).forEach((g,n)=>{set(g,...F.incomingArticle(k,now,n,t));show(g)})
 }
 return {all,
  begin(t){turn++;for(let k=0;k<pool.length;k++)incoming(k,t)},
  of:o=>lot(o.dock,o.fill)[o.picked],
  // What lies in the tote of order o besides the article it is picked for. The tote has its matrix already.
  ride(o,q,bin){
   const m=bin.matrix.elements,items=lot(o.dock,o.fill)
   for(let n=o.picked+(q<F.pickTime?0:1);n<F.perTote;n++){
    const [x,z]=F.spot(o.picked,n,q),y=F.stockHeight,g=items[n]
    set(g,m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m);show(g)
   }
  },
  rest(o,q){const items=lot(o.dock,o.fill);for(let n=o.picked+(q<F.pickTime?0:1);n<F.perTote;n++)show(items[n])},
  hold(g,p){
   const {position:a,rotation:r}=g
   if(a.x!==p[0]||a.y!==p[1]||a.z!==p[2]||r.x!==(p[3]||0)||r.y!==(p[4]||0)||r.z!==(p[5]||0)){place(g,p);g.updateMatrix()}
   show(g)
  },
  // Whether nobody needs it in this step. After a jump in time an old carton in the annex and a new pallet share articles.
  free:g=>stamp[g.userData.no]!==turn&&stamp[g.userData.no]!==held,
  // Whatever nobody has claimed in this step is gone, also after a jump in time.
  end(){for(let i=0;i<all.length;i++)if(lit[i]&&stamp[i]!==turn&&stamp[i]!==held){lit[i]=0;all[i].visible=false}}
 }
}
