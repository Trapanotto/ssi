// Showing the plant without anybody at the controls (trade-fair mode), links that open at a chosen place, and
// photographs in high resolution. The rules are plain classes and functions; warehouse.js supplies the actions.
// longest: only a safety net. A journey of an order takes up to nineteen minutes, those that are followed at most fourteen.
export const rest=90,longest=1200

// ---- Trade-fair mode: the acts follow one another without end. Any key or touch hands over to the visitor, after
// a minute and a half without input the programme goes on with the next act.
export class Fair{
 // acts: {begin(),running(),end()}; around(): called whenever the programme starts from the front again.
 constructor(acts,around=()=>{}){Object.assign(this,{acts,around,armed:false,on:false,i:-1,age:0,idle:0,alone:0})}
 arm(){this.armed=true;this.i=-1;this.next()}
 disarm(){this.halt();this.armed=false}
 next(){
  for(let k=0;k<this.acts.length;k++){
   this.i=(this.i+1)%this.acts.length;if(this.i===0&&this.age)this.around();this.age=0;this.idle=this.alone=0;this.on=true;const a=this.acts[this.i];a.begin();if(a.running())return
  }
  this.on=false
 }
 // The visitor takes over.
 halt(){if(!this.on)return;this.on=false;this.idle=this.alone=0;const a=this.acts[this.i];if(a.running())a.end()}
 input(){this.idle=this.alone=0;if(this.on)this.halt()}
 // busy: something runs that needs no input, such as a flight or the game. That counts for a while, nobody knows
 // whether somebody is still watching.
 step(dt,busy=false){
  if(!this.armed)return
  if(this.on){this.age+=dt;const a=this.acts[this.i];if(a.running()&&this.age>longest)a.end();if(!a.running())this.next();return}
  this.alone+=dt;this.idle=busy?0:this.idle+dt;if(this.idle>=rest||this.alone>=longest)this.next()
 }
}

// ---- Links: #start=rundflug, #start=stationen, #ziel=autostore, #blick=x,y,z,yaw,pitch and #licht=abend, joined with &.
export const slug=t=>t.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
export const starts=['rundflug','stationen','auftrag','paket','palette','leitstand','schicht','messe']
const plain=t=>{try{return decodeURIComponent(t)}catch{return ''}}
// The whole name counts first, then its beginning, then any part of it.
export function find(names,word){const w=slug(word);if(!w)return -1;const l=names.map(slug);for(const f of [n=>n===w,n=>n.startsWith(w),n=>n.includes(w)]){const i=l.findIndex(f);if(i>=0)return i}return -1}
export function readLink(hash,places,lights){
 const out={};for(const part of String(hash||'').replace(/^#/,'').split('&')){
  const i=part.indexOf('='),k=slug(plain(i<0?part:part.slice(0,i))),v=plain(i<0?'':part.slice(i+1)).trim()
  if(i<0){if(starts.includes(k))out.start=k;else{const n=find(places,k);if(n>=0)out.place=n}}
  else if(k==='start'&&starts.includes(slug(v)))out.start=slug(v)
  else if(k==='ziel'){const n=find(places,v);if(n>=0)out.place=n}
  else if(k==='licht'){const n=find(lights,v);if(n>=0)out.light=n}
  else if(k==='blick'){const q=v.split(',').map(t=>t.trim()===''?NaN:+t);if(q.length===5&&q.every(n=>Number.isFinite(n)&&Math.abs(n)<1000))out.view=q}
 }
 return out
}
const short=(v,n)=>String(+v.toFixed(n))
export const writeLink=(x,y,z,yaw,pitch,light)=>{const a=2*Math.PI;return '#blick='+[short(x,2),short(y,2),short(z,2),short(yaw-a*Math.round(yaw/a),3),short(pitch,3)].join(',')+(light?'&licht='+slug(light):'')}

// ---- Size of a photograph: as wide as 4K where the graphics card allows it, in the proportions of the window.
export function photoSize(aspect,most,small=false){
 const area=small?3.7e6:8.3e6,h=Math.sqrt(area/aspect),k=Math.min(1,most/(h*aspect),most/h);return [Math.floor(h*aspect*k/2)*2,Math.floor(h*k/2)*2]
}
