// One original synthesized engine voice. No audio files or requests.
export function createPracticeAudio(AudioContext) {
  if(typeof AudioContext!=="function")return null;
  let context,oscillator,filter,gain;
  try {
    context=new AudioContext();
    oscillator=context.createOscillator();filter=context.createBiquadFilter();gain=context.createGain();
    oscillator.type="triangle";oscillator.frequency.value=30;filter.type="lowpass";filter.frequency.value=110;gain.gain.value=0;
    oscillator.connect(filter);filter.connect(gain);gain.connect(context.destination);oscillator.start();
  } catch {
    if(context)Promise.resolve(context.close()).catch(()=>{});
    return null;
  }
  let closed=false,audible=false,previousLoad=0;
  const quiet=()=>{
    if(closed||!audible)return;
    audible=false;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setValueAtTime(0,context.currentTime);
  };
  return {
    async enable(){
      if(closed)return false;
      try{await context.resume();return !closed&&context.state==="running";}catch{return false;}
    },
    quiet,
    update(rpm,throttle){
      if(closed||context.state!=="running")return;
      const engineRpm=Number.isFinite(rpm)?Math.min(9500,Math.max(0,rpm)):0;
      const load=throttle?1:0,time=context.currentTime;
      oscillator.frequency.setTargetAtTime(Math.max(28,engineRpm/30),time,.045);
      filter.frequency.setTargetAtTime(100+engineRpm*.055+load*210,time,.07);
      if(!audible||load!==previousLoad){
        audible=true;previousLoad=load;gain.gain.setTargetAtTime(.019+.034*load,time,.045);
      }
    },
    dispose(){
      if(closed)return;
      quiet();closed=true;
      oscillator.stop();oscillator.disconnect();filter.disconnect();gain.disconnect();
      Promise.resolve(context.close()).catch(()=>{});
    },
  };
}
