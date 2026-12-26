// Keyboard-equivalent inputs sampled at 20 Hz. No changes to game state.
export function driftDriver(duration=11){
  let remaining=0,last=-1;
  return g=>{
    const {corner,index}=g.drift;
    if(corner && g.cars[0].s>=corner.a && index!==last){
      last=index;remaining=duration;
    }
    const handbrake=remaining>0;
    if(handbrake)remaining--;
    return {gas:true,steer:handbrake?corner.side:0,handbrake};
  };
}
