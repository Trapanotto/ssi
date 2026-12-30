// The closed shipping carton of the main hall as one geometry for many instances. In the hall it is put together from parts
// that move on their own. Behind the outlet to the cross-belt sorter it stays closed, and there it is drawn with this: the
// same size, the same colours and the same label, so that nobody sees where one takes over from the other.
import {merged} from './packline.js'
import {mod,poolSize} from './flow.js'
const PI=Math.PI
// Number of the label, one of 32. It belongs to the place in the pool that draws carton n of aisle i in the hall.
export const labelOf=(i,n)=>(i*5+mod(n,poolSize)*7)%32
// Middle, size and colour of the parts, x along the long side as in the hall. The print stands out a little, seen from far
// away it would flicker otherwise.
const parts=[[0,.132,0,.524,.264,.356,0xca9c68],[0,.268,0,.55,.008,.379,0xddb987]]
for(const s of [-1,1])parts.push([s*.2645,.132,0,.005,.264,.357,s<0?0xcca06a:0xd4a66f],[s*.272,.244,0,.0055,.041,.379,0xbf8e59],[0,.244,s*.187,.538,.041,.0055,s<0?0xbb8b5b:0xc89462],[-.12,.17,s*.1795,.17,.05,.003,0x6d5236],[.17,.10,s*.1795,.045,.055,.003,0x6d5236])

export function buildCartons({T,scene,cube,paperMat,labelMat,finish,finishOf}){
 const tone=new T.Color(),geo=merged(T,cube,parts.map(p=>p.slice(0,6))),n=cube.attributes.position.count,colour=new Float32Array(parts.length*n*3)
 parts.forEach((p,k)=>{tone.setHex(p[6]);for(let i=0;i<n;i++)tone.toArray(colour,(k*n+i)*3)});geo.setAttribute('color',new T.BufferAttribute(colour,3))
 const slip=cube.clone().scale(.16,.0022,.133).translate(.12,.2731,0),skin=new T.MeshStandardMaterial({map:paperMat.map,roughness:paperMat.roughness,vertexColors:true});finishOf.set(skin,finishOf.get(paperMat));finish(skin)
 // In the annex everything that lies on a belt with the heading 'west' has its long side along x.
 for(const g of [geo,slip])g.rotateY(-PI/2)
 const m=new T.Matrix4(),q=new T.Quaternion(),tip=new T.Quaternion(),up=new T.Vector3(0,1,0),lean=new T.Vector3(),at=new T.Vector3(),one=new T.Vector3(1,1,1)
 // The same carton before it is closed: floor and walls of board, with light edges. And its lid, which lies on it later.
 const shaded=list=>{const g=merged(T,cube,list.map(p=>p.slice(0,6))),c=new Float32Array(list.length*n*3);list.forEach((p,k)=>{tone.setHex(p[6]);for(let i=0;i<n;i++)tone.toArray(c,(k*n+i)*3)});g.setAttribute('color',new T.BufferAttribute(c,3));return g.rotateY(-PI/2)}
 const tray=[[0,.0095,0,.534,.019,.357,0xb0895d]],top=[parts[1]]
 for(const s of [-1,1]){tray.push([s*.264,.1415,0,.005,.245,.357,0xcc9f6a],[0,.1415,s*.1755,.522,.245,.005,0xc79966],[s*.264,.2645,0,.0052,.0012,.357,0xecd9b6],[0,.2645,s*.1755,.522,.0012,.0052,0xecd9b6],[-.12,.17,s*.1785,.17,.05,.001,0x6d5236],[.17,.10,s*.1785,.045,.055,.001,0x6d5236]);top.push([s*.272,.244,0,.0055,.041,.379,0xbf8e59],[0,.244,s*.187,.538,.041,.0055,s<0?0xbb8b5b:0xc89462])}
 // Up to 'most' cartons within the sphere 'ball'. The base of a carton follows a slope p in the direction (dx,dz).
 const set=(most,ball)=>{
  const body=new T.InstancedMesh(geo,skin,most),label=new T.InstancedMesh(slip,labelMat,most);label.setColorAt(0,tone);body.castShadow=true
  for(const f of [body,label]){f.instanceMatrix.setUsage(T.DynamicDrawUsage);f.boundingSphere=ball;f.receiveShadow=true;f.count=0;scene.add(f)}
  return {body,label,
   begin(){body.count=label.count=0},
   put(o,x,y,z,a,dx=0,dz=0,p=0,read=true){
    const k=body.count;if(k>=most)return
    q.setFromAxisAngle(up,a);if(p)q.premultiply(tip.setFromAxisAngle(lean.set(-dz,0,dx),p));m.compose(at.set(x,y,z),q,one)
    body.setMatrixAt(k,m);body.count=k+1;if(!read)return
    const l=label.count++;label.setMatrixAt(l,m);label.setColorAt(l,tone.setHex(0xffff00|8*labelOf(o.i,o.n)))
   },
   end(){body.instanceMatrix.needsUpdate=label.instanceMatrix.needsUpdate=label.instanceColor.needsUpdate=true},
   show(on){body.visible=label.visible=on}}
 }
 // Trays and lids without a label.
 const plain=list=>{const g=shaded(list);return (most,ball)=>{const f=new T.InstancedMesh(g,skin,most);f.instanceMatrix.setUsage(T.DynamicDrawUsage);f.boundingSphere=ball;f.castShadow=f.receiveShadow=true;f.count=0;scene.add(f);return {f,put(x,y,z,a,p=0){if(f.count>=most)return;q.setFromAxisAngle(up,a);if(p)q.premultiply(tip.setFromAxisAngle(lean.set(-1,0,0),p));m.compose(at.set(x,y,z),q,one);f.setMatrixAt(f.count++,m)}}}}
 return {set,tray:plain(tray),lid:plain(top)}
}
