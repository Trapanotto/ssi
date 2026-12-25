// Controls that visitors may use themselves. One button appears as soon as something
// within reach can be operated: a click, a tap or the key Ö does the same.
export function buildOperate({document,cam,stations,release,toast}){
 const button=document.querySelector('#act');let now=null,shown=null
 const press=()=>{if(!now)return false;const said=now.act();if(said)toast(said);shown=null;return true}
 if(button)button.onclick=()=>{press();button.blur?.()}
 return {press,get now(){return now},
  // The nearest control in front of the visitor counts.
  update(on){
   now=null;release()
   if(on){let best=9;const fx=-Math.sin(cam.rotation.y),fz=-Math.cos(cam.rotation.y)
    for(const q of stations()){const dx=q.x-cam.position.x,dz=q.z-cam.position.z,d=Math.hypot(dx,dz);if(d<q.r&&d<best&&(d<.6||(dx*fx+dz*fz)/d>.35)){best=d;now=q}}}
   const text=now?.text||null;if(text!==shown){shown=text;if(button){button.hidden=!text;if(text)button.innerHTML='<kbd>Ö</kbd> '+text}}
  }}
}
