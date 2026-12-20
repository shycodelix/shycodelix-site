// Original Web Audio synthesis. No samples or network fetches.
export function streetSound() {
  const ctx = new window.AudioContext();
  const hum = ctx.createOscillator(), level = ctx.createGain(), pan = ctx.createStereoPanner();
  hum.frequency.value=108;
  level.gain.value=0;
  hum.connect(level).connect(pan).connect(ctx.destination);
  hum.start();
  function note(hz, end, gain, duration) {
    const osc=ctx.createOscillator(), amp=ctx.createGain(), t=ctx.currentTime;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    amp.gain.setValueAtTime(gain,t);
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(); osc.stop(t+duration);
  }
  return {
    update(player,machine) {
      const x=machine.x-player.x,z=machine.z-player.z,d=Math.hypot(x,z);
      const side=(x*Math.cos(player.yaw)+z*Math.sin(player.yaw))/Math.max(.01,d);
      pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,side)),ctx.currentTime,.05);
      level.gain.setTargetAtTime(.064/(1+d*d*.24),ctx.currentTime,.08);
    },
    foot:()=>{note(134,39,.08,.105);note(710,104,.012,.075);},
    play(phase){
      if(phase==="opened"){note(2120,240,.046,.11); note(860,103,.026,.32);}
      else if(phase==="ready") note(235,61,.092,.16);
      else note(610,920,.035,.09);
    },
    resume:()=>ctx.resume(), pause:()=>ctx.suspend(), dispose:()=>ctx.close(),
  };
}
