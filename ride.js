// Riding along: the visitor boards a vehicle, looks around freely and steps off again.
const PI=Math.PI,wrap=a=>a-2*PI*Math.round(a/(2*PI))

// vehicles: [{name, reach, pose:()=>[x,z,a], eye:[right,up,back], turn}], heading a looks to (-sin a,-cos a).
export function buildRide({cam,vehicles,free,toast}){
 let now=null,heading=0,shown=null,from=null
 const eye=v=>{const [x,z,a]=v.pose(),[r,u,b]=v.eye,c=Math.cos(a),s=Math.sin(a);return [x+r*c+b*s,u,z-r*s+b*c,a]}
 const stop=()=>{now=null;shown=null}
 return {vehicles,get on(){return !!now},get name(){return now?.name},stop,
  board(v){if(!now)from=cam.position.toArray();now=v;const [x,y,z,a]=eye(v);heading=a;shown=null;return 'Du fährst mit: '+v.name+'. Gehen oder Ö: absteigen'},
  // Holds the camera on the vehicle and returns how far the view has turned with it.
  hold(p){const first=shown===null,[x,y,z,a]=eye(now),d=wrap(a-heading);heading=a;shown=1;p.set(x,y,z);return first?null:d},
  get heading(){return heading},
  // Steps off to the nearest free place beside the vehicle.
  leave(){if(!now)return null;const [x,z,a]=now.pose(),p=cam.position,old=[p.x,p.y,p.z],on=now;now=null;p.set(999,1.67,999)
   for(let r=1.4;r<7;r+=.3)for(let k=0;k<16;k++){const w=a+PI/2+(k%2?1:-1)*Math.ceil(k/2)*PI/8,X=x-Math.sin(w)*r,Z=z-Math.cos(w)*r;if(free(X,Z)){p.set(X,1.67,Z);shown=null;return 'Abgestiegen.'}}
   p.set(...old);now=on;return 'Hier ist kein Platz zum Absteigen. Fahr noch ein Stück mit.'},
  // Off in any case: where there is no room, back to the place where the ride began.
  drop(){if(!now)return;this.leave();if(now){stop();cam.position.set(...from)}},
  // Vehicles within reach, as controls for the visitor's button.
  controls(){if(now)return [{x:cam.position.x,z:cam.position.z,r:1,text:'Absteigen',act:()=>this.leave()}]
   return vehicles.map(v=>{const [x,z,a]=v.pose(),b=v.step||0;return {x:x+b*Math.sin(a),z:z+b*Math.cos(a),r:v.reach,text:'Mitfahren: '+v.name,act:()=>this.board(v)}})}
 }
}
