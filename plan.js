// Site plan in metres. West is -x, north is -z. The shuttle building uses site
// coordinates. The pallet building in the north keeps its own frame: every z in
// stock.js, yard.js, outbound.js, wing.js, apron.js, forecourt.js and dispatch.js
// lies NORTH metres away from the site coordinate.
export const NORTH=-222
export const hall={from:-164,to:104,mid:-30,length:268}
export const yard={from:-274,to:110,mid:-82,length:384}
// The former south wall is the fire wall between the main hall and the south annex. Two
// gates lead through it, 'high' is their clear height.
export const fireWall={z:64,gates:[[-62,-58],[28.5,31.5]],high:4.6}
// Opening above the way for the spur to the cross-belt sorter, see spur.js.
export const hatch={x:[22.85,23.95],y:[3.34,4.14]}
// The same for the cartons that go to the put-to-light wall, see combine.js.
export const wallHatch={x:[-22.55,-21.45],y:[4.615,5.415]}
const inside=({from,to,mid,length})=>({from:from-NORTH,to:to-NORTH,mid:mid-NORTH,length})
// The same two extents seen from the pallet building.
export const shell=inside(hall),court=inside(yard)
// Docks of the shuttle building seen from there, north to south.
export const southDocks=[-35,-25,-15].map(z=>z-NORTH)
// Dock of the packaging store in the west of the shuttle building, WE 15.
export const lidGate=45-NORTH
// Docks of the south annex in the west, WE 18 to WE 20.
export const annexGates=[75,85,95].map(z=>z-NORTH)
// The control room is drawn at ground level around z=57 and hangs above the pick
// stations: its frame lies this far away. 'room' is the space inside on the site.
export const LOFT=[5.6,-40]
export const room={x:21,from:11,to:23,low:5.6,high:10}
// Time of day when the simulation starts, 13:15. Used by the wall clock and the boards.
export const CLOCK=47700
// The wall clocks follow the chosen time of day.
export const clock={shift:0}
// Next state of the random numbers: s*16807%2147483647, but without the division of floats, which takes four times as long.
export const nextSeed=s=>{const p=s*16807,h=Math.floor(p/2147483648),n=p-h*2147483648+h;return n<2147483647?n:n-2147483647}
