// English on request: index.html?en. The scene is written in German; signs, screens and controls are translated
// at the moment they are drawn or shown. Without ?en nothing here is active.
import words from './words.js'
export const on=/[?&]en\b/.test(String(globalThis.location?.search??''))
// Texts are put together from parts: "WE 03   /   LKW-Entladung", "Tour 12 · Verladung".
export const joints=/(\s{2,}|\s*[·→▸►◄⚠↑↓⇧↵|]\s*|\s+\/\s+|:\s+|\s+[–×]\s+|\n)/
const letters=/[A-Za-zÄÖÜäöüß]{2}/,esc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
export function translator(words){
 const exact=new Map(),forms=[],cache=new Map(),missing=new Set()
 const add=(k,v)=>{
  if(!k.includes('{}')){if(!exact.has(k))exact.set(k,v);return}
  const parts=k.split('{}');forms.push({test:RegExp('^'+parts.map(esc).join('([\\s\\S]*?)')+'$'),v,size:parts.join('').length})
 }
 for(const k in words)add(k,words[k])
 for(const k in words)if(k!==k.toUpperCase())add(k.toUpperCase(),words[k].toUpperCase())
 // The form with the most fixed letters fits best.
 forms.sort((a,b)=>b.size-a.size)
 const fit=t=>{
  if(!letters.test(t))return t
  t=t.replace(/\u00a0/g,' ')
  const e=exact.get(t);if(e!==undefined)return e
  for(const f of forms){const m=f.test.exec(t)
   // Short forms stay within one part of a compound text: "{} Behälter" is not all of "Roboter 3: Hebt Behälter".
   if(m&&(f.size>20||!m.slice(1).some(h=>joints.test(h)))){let i=1;return f.v.replace(/\{\}/g,()=>part(m[i++]??''))}}
 }
 // Numbers before and after a word do not matter: "Paletten 12", "3 steht."
 const part=t=>{
  const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(t),core=m[2];let e=fit(core)
  if(e===undefined&&joints.test(core))e=core.split(joints).map((p,i)=>i%2?p:part(p)).join('')
  if(e===undefined){
   const n=/^([\d\s.,'’%+−-]*)([\s\S]*?)([\d\s.,'’%+−-]*)$/.exec(core)
   if((n[1]||n[3])&&n[2]){const end=n[1]?fit(n[2]+n[3]):undefined;e=n[1]+(end??(fit(n[2])??(missing.add(n[2]),n[2]))+n[3])}
  }
  if(e===undefined){missing.add(core);e=core}
  return m[1]+e+m[3]
 }
 const number=t=>t.replace(/(\d),(\d)/g,'$1.$2').replace(/(\d)['’](?=\d{3}(?!\d))/g,'$1,')
 const say=t=>{
  t=String(t);let e=cache.get(t);if(e!==undefined)return e
  if(cache.size>2e4)cache.clear()
  e=number(part(t));cache.set(t,e);return e
 }
 return {say,missing}
}
const germanOf=new WeakMap()
// The German text of an element, for links and everything else that has to work in both languages.
export const german=el=>{if(!el)return '';let t='';const walk=n=>{if(n.nodeType===3)t+=germanOf.get(n)?.[0]??n.data;else for(const c of n.childNodes)walk(c)};if(!on||!el.childNodes)return el.textContent??'';walk(el);return t}
export let missing=new Set()
if(on){
 const {say,missing:unknown}=translator(words),C=CanvasRenderingContext2D.prototype,{fillText,measureText}=C;missing=unknown;globalThis.untranslated=unknown
 C.fillText=function(t,x,y,max){
  const e=say(t);if(e===String(t))return max===undefined?fillText.call(this,t,x,y):fillText.call(this,t,x,y,max)
  // A longer word is drawn narrower, so it stays on its sign.
  const was=measureText.call(this,t).width,now=measureText.call(this,e).width;fillText.call(this,e,x,y,Math.min(max??1e5,Math.max(was*1.1,now*.8)))
 }
 C.measureText=function(t){return measureText.call(this,say(t))}
 const attributes=['title','aria-label','placeholder']
 const text=n=>{const s=germanOf.get(n);if(s&&s[1]===n.data)return;const e=say(n.data);germanOf.set(n,[n.data,e]);if(e!==n.data)n.data=e}
 const label=(n,a)=>{const v=n.getAttribute(a);if(!v)return;const s=germanOf.get(n)??{};if(s[a]===v)return;s[a]=say(v);germanOf.set(n,s);if(s[a]!==v)n.setAttribute(a,s[a])}
 const all=n=>{if(n.nodeType===3)return text(n);if(n.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName))return;for(const a of attributes)label(n,a);for(const c of n.childNodes)all(c)}
 document.documentElement.lang='en';document.title=say(document.title);all(document.body)
 new MutationObserver(list=>{for(const m of list)if(m.type==='characterData')text(m.target);else if(m.type==='attributes')label(m.target,m.attributeName);else for(const n of m.addedNodes)all(n)})
  .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes})
}
// The same place in the other language.
export function other(hash=''){const u=String(location.href).split('#')[0].split('?'),rest=(u[1]??'').split('&').filter(p=>p&&!/^en\b/.test(p));if(!on)rest.push('en');return u[0]+(rest.length?'?'+rest.join('&'):'')+hash}
