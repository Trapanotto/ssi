import * as S from './stock.js'
import {NORTH} from './plan.js'
import {gate,dockX} from './outbound.js'
import {road,lorry,RMA} from './yard.js'
import {mod,lineTime,packs,packTime,phase,lanes} from './flow.js'

// Four-second, phase-continuous motor and conveyor loops. Envelope pulses
// are triggered by the material flow, including stoppages at occupied places.
const tau=Math.PI*2
const tone=(f,t)=>Math.sin(tau*f*t)
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
function sample(ctx,id){
 const sr=24000,buffer=ctx.createBuffer(1,4*sr,sr),a=buffer.getChannelData(0)
 let state=354452,low=0,bass=0,broad=0,drop=0
 for(let i=0;i<a.length;i++){
   const t=i/sr
   state=state*16807%2147483647
   const r=2*state/2147483647-1
   low+=(r-low)*.17;bass+=(low-bass)*.023;broad+=(r-broad)*.49
   const hiss=broad-low,rot=t+.00037*tone(1.5,t)+.00011*tone(8,t)
   const strike=t%.25,ratchet=t%.0625
   let y=0
   if(id==='air')y=.79*bass+.23*low+.031*tone(49.75,t)+.017*tone(99.5,rot)+.008*tone(284,t)
   if(id==='line')y=.45*low+.035*tone(74,rot)+.019*tone(497,rot)+(.19*tone(224,t)+.33*r)*Math.exp(-strike*64)+.31*low*Math.exp(-ratchet*132)
   if(id==='motor')y=.21*low+.51*bass+.12*tone(92,rot)+.064*tone(274,rot)+.023*tone(1034,rot)+.012*tone(2069,rot)
   if(id==='diesel')y=.34*bass+.064*low+.11*tone(38,rot)+(.18*tone(76,rot)+.054*tone(152,rot)+.08*low)*(.82+.21*tone(19,t))
   if(id==='carrier')y=.33*low+.09*tone(186,rot)+.068*tone(531,rot)+.019*tone(1589,rot)+.09*bass
   if(id==='ram')y=.38*broad+.091*tone(201,rot)+.047*tone(606,rot)+.013*tone(1032,rot)
   if(id==='alarm')y=.27*tone(1048,t)+.065*tone(2096,t)
   if(id==='clack')y=.49*tone(165,t)*Math.exp(-strike*32)+.26*tone(716,rot)*Math.exp(-strike*46)+.55*hiss*Math.exp(-strike*54)
   // Rain: an even hiss with single drops on metal and puddles.
   if(id==='rain'){if(r>.9975)drop=.5+.5*Math.abs(low);drop*=.985;y=.34*hiss+.20*low+drop*.5*r}
   if(id==='step')y=1.03*bass+.46*low+.13*hiss
   const edge=clip(Math.min(i,a.length-1-i)/140)
   a[i]=clip(y*edge,-.98,.98)
 }
 return buffer
}
export function createMix(ctx,around){
 const sum=ctx.createGain(),master=ctx.createGain(),buffers={},channels=new Map()
 master.gain.value=.001
 sum.connect(master);master.connect(ctx.destination)
 for(const id of ['air','diesel','line','motor','carrier','ram','alarm','clack','step','rain'])buffers[id]=sample(ctx,id)
 // Mirrored early reflections and a low-passed decay for the high roof.
 for(const [delay,gain,pan] of [[.039,.18,.62],[.064,.152,-.65],[.117,.112,.13],[.179,.084,-.27],[.245,.06,.43],[.33,.045,-.54],[.46,.028,.14],[.626,.016,-.33]]){
   const echo=ctx.createDelay(1),level=ctx.createGain(),filter=ctx.createBiquadFilter(),stereo=ctx.createStereoPanner()
   echo.delayTime.value=delay;level.gain.value=gain;filter.frequency.value=4100/(1+delay*5);stereo.pan.value=pan
   sum.connect(echo);echo.connect(filter);filter.connect(level);level.connect(stereo);stereo.connect(master)
 }
 function channel(id,key){
   const src=ctx.createBufferSource(),p=ctx.createStereoPanner(),v=ctx.createGain(),lp=ctx.createBiquadFilter()
   src.buffer=buffers[key];src.loop=true;v.gain.value=0
   src.connect(lp);lp.connect(v);v.connect(p);p.connect(sum);src.start(0,(channels.size*.7187)%4)
   const c={src,v,p,lp,live:0,id}
   channels.set(id,c);return c
 }
 let tick=0,previous=-1,stride=-1,stepAt=-1
 const ease=(param,value,tau=.035)=>param.setTargetAtTime(value,ctx.currentTime,tau)
 function mix(cam,sources,on=true){
   const a=cam.position,n=cam.matrixWorld.elements
   tick++
   const nearest=[]
   for(const item of sources){
     const [id,key,x,y,z,level,rate=1]=item
     const dx=x-a.x,dy=y-a.y,dz=z-a.z,d=Math.hypot(dx,dy,dz)
     if(d>27||level<=.001)continue
     const volume=level/(1+.21*d+.062*d*d)
     nearest.push({id,key,volume,rate,d,pan:clip((dx*n[0]+dy*n[1]+dz*n[2])/Math.max(1.3,d),-.98,.98)})
   }
   nearest.sort((a,b)=>b.volume-a.volume)
   for(const o of nearest.slice(0,14)){
     const ch=channels.get(o.id)||channel(o.id,o.key)
     ch.live=tick
     ease(ch.v.gain,o.volume,.022);ease(ch.p.pan,o.pan);ease(ch.src.playbackRate,o.rate,.063)
     ease(ch.lp.frequency,clip(9600/(1+.155*o.d),780,11200),.07)
   }
   for(const [id,c] of channels)if(c.live!==tick){
     if(c.live===tick-1)ease(c.v.gain,0)
     if(tick-c.live>32){c.src.stop();c.src.disconnect();c.p.disconnect();channels.delete(id)}
   }
   ease(master.gain,on?.41:0,.047)
 }
 function update(cam,bots,transit,inventory,t,steps,paused,follow,walking=true){
   if(ctx.currentTime-previous<.031)return
   previous=ctx.currentTime
   const a=cam.position,now=inventory.time
   const sources=[['air','air',a.x,a.y,a.z,.308]]
   if(stride!==Math.floor(steps/Math.PI)){
     stride=Math.floor(steps/Math.PI)
     if(!follow&&walking)stepAt=previous
   }
   const foot=previous-stepAt
   if(foot<.26)sources.push(['step','step',a.x+.24*(stride%2?1:-1),a.y-1.58,a.z,.693*Math.exp(-foot*17),stride%2?.91:1.04])
   for(let k=0;k<bots.length;k++){
     const p=bots[k].position,unit=transit.vehicles[k],v=unit.rate
     if(v>.05)sources.push(['b'+k,'carrier',p.x,.39,p.z,.53*v,.57+.47*v])
   }
   for(let i=0;i<lanes;i++){
     const x=-42+5.6*i,q=lineTime(t,i)
     sources.push(['aps'+i,'line',x,1.1,20.3,.29,.88+i%3*.03])
     if(q<.46||Math.abs(q-4.23)<.19)sources.push(['air'+i,'ram',x,1.24,20.4,.374,.94])
     sources.push(['rack'+i,'motor',x-11.2,2.3,-7.3,.31,.83+.18*Math.cos(q)])
   }
   for(const [k,x] of packs.entries()){
     const q=mod(t-packTime(k)+phase(k),4)
     sources.push(['pack'+k,'line',x,1,36,.33,.89])
     if(q<.19)sources.push(['tap'+k,'clack',x,1,36,.37])
   }
   const inner=sources.length
   for(const {active:f,z} of inventory.docks||[]){
     // The next lorry may have to wait outside with its engine idling until the yard is free.
     const a=gate(f,now),rolls=a.d&&a.state!=='Nächstes Fahrzeug erwartet'
     sources.push(['east'+z,'diesel',dockX+14.4+a.d,0,z,rolls?1.632:.24,rolls?1.15:.78])
     if(rolls&&now<f.ready&&now%1<.32)sources.push(['reverse'+z,'alarm',dockX+a.d,.5,z,.441])
     if(a.door>0&&a.door<1)sources.push(['door'+z,'motor',80,2.7,z,.91,.9])
     if(a.bridge>0&&a.bridge<1)sources.push(['lock'+z,'ram',80,1.04,z,.94,.71])
     if(a.bridge===1&&f.loaded<f.booked)sources.push(['bed'+z,'line',80,1,z,.75,.975])
   }
   if(inventory.yard){
     const yard=inventory.yard,rig=lorry(yard.progress),[x,z]=road(yard.tug)
     if(yard.mode!=='clear'){
       sources.push(['tractor','diesel',rig.x-14*Math.cos(rig.yaw),.14,rig.z+14*Math.sin(rig.yaw),yard.moving?1.55:.41,yard.moving?1.13:.83])
       if(yard.mode==='reverse'&&now%.96<.336)sources.push(['reserve','alarm',rig.x,.129,rig.z,.348,.919])
     }
     if(yard.open>0&&yard.open<1)sources.push(['section','motor',-80,3,RMA,.77,.81])
     if(yard.bridge>0&&yard.bridge<1)sources.push(['dock','ram',-80,.94,RMA,.79,.833])
     if(yard.picking)sources.push(['rma','line',-78,1,RMA,.772,.955])
     sources.push(['tug','carrier',x,-.63,z,yard.speed*.19,.71+yard.speed*.153])
   }
   for(const l of inventory.lanes){
     const z=l.z-2.25,q=now-l.truckAt
     sources.push(['in'+l.i,'line',-65,.97,z,.33])
     sources.push(['out'+l.i,'line',42,1,S.stageZ(l),l.output?.48:.076])
     if(q>=0&&q<27){
       const f=S.truckPose(q),last=S.truckPose(q-.05)
       const v=Math.abs(f.bodyX-last.bodyX)*20,h=Math.abs(f.lift-last.lift)*20
       sources.push(['truck'+l.i,'motor',f.bodyX,.64,z+f.bodyZ,.23+.284*v,.581+.391*v])
       if(h>.01)sources.push(['pump'+l.i,'ram',f.bodyX+1,1,z,.791*h,.777+.52*h])
       if((q>4.7&&q<10.2||q>17.6&&q<22.1)&&v>.13&&q%.937<.336)sources.push(['alarm'+l.i,'alarm',f.bodyX-.915,1.59,z,.19])
     }
     if(l.crane){
       const [x,y]=S.cranePose(l,now)
       sources.push(['crane'+l.i,'motor',x,y,l.z,.665,l.manual?1.11:1.26])
     }
     if(l.output&&!l.manual&&now-l.output.out>=S.wrapStart&&now-l.output.out<=S.wrapEnd)sources.push(['wrap'+l.i,'motor',S.wrapperX,.64,l.z+2.25,.493,.71])
   }
   for(let i=inner;i<sources.length;i++)sources[i][4]+=NORTH
   if(around)sources.push(...around(a))
   mix(cam,sources,!paused&&!document.hidden)
 }
 return {mix,update,channels,master}
}
export function hallSound(button,around){
 let ctx,engine,enabled=false
 function toggle(){
   if(!globalThis.AudioContext){button.textContent='Kein Web Audio';return}
   if(!engine){ctx=new AudioContext();engine=createMix(ctx,around)}
   enabled=!enabled
   button.setAttribute('aria-pressed',String(enabled));button.textContent=enabled?'Z   Ton an':'Z   Ton aus'
   if(enabled)ctx.resume()
   else ctx.suspend()
 }
 button.onclick=toggle
 if(typeof globalThis.document?.addEventListener==='function')document.addEventListener('visibilitychange',()=>{
    if(!enabled)return
    if(document.hidden)ctx.suspend();else ctx.resume()
 })
 return {toggle,frame(...args){if(enabled)engine.update(...args)}}
}
