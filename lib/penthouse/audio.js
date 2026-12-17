// User-gesture unlocked Web Audio. Filtered noise supplies the apartment's
// air and water. The motor, contacts, footsteps and chime use oscillators.
export function roomAudio(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return null;
  const c=new Audio();
  const bed=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
  const data=bed.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const noise=c.createBufferSource(),filter=c.createBiquadFilter(),air=c.createGain();
  noise.buffer=bed;noise.loop=true;filter.type="lowpass";filter.frequency.value=370;
  air.gain.value=.014;noise.connect(filter).connect(air).connect(c.destination);noise.start();
  const motor=c.createOscillator(),hum=c.createGain();
  motor.frequency.value=75;hum.gain.value=0;motor.connect(hum).connect(c.destination);motor.start();
  function note(hz,volume=.038,duration=.12){
    const o=c.createOscillator(),level=c.createGain(),now=c.currentTime;
    o.frequency.value=hz;level.gain.setValueAtTime(.0001,now);
    level.gain.exponentialRampToValueAtTime(volume,now+.006);
    level.gain.exponentialRampToValueAtTime(.0001,now+duration);
    o.connect(level).connect(c.destination);o.start();o.stop(now+duration);
  }
  let cooking=false,foot=0;
  return {
    resume(){if(c.state==="suspended")c.resume().catch(()=>{});},
    suspend(){if(c.state==="running")c.suspend().catch(()=>{});},
    click(ok){note(ok?342:110);},
    update(s){
      const {flags,room}=s;
      const near=(x,z)=>1/(1+.2*Math.hypot(room.player.x-x,room.player.z-z));
      const flow=Math.max(flags.sink?near(-8,.76):0,flags.shower||s.flush||flags.basin?near(7,-.7):0);
      const now=c.currentTime;
      filter.frequency.setTargetAtTime(370+flow*3450,now,.09);
      air.gain.setTargetAtTime(.014+flow*.073,now,.09);
      hum.gain.setTargetAtTime(s.timer||s.brew||flags.fridge?.031*near(-8,2):.002,now,.05);
      if(cooking&&!s.timer){note(988,.054,.65);note(1480,.024,.65);}
      cooking=!!s.timer;
      if(s.moving&&room.steps>=foot){note(88,.036,.16);foot=room.steps+(s.running?17:24);}
    },
    dispose(){c.close().catch(()=>{});},
  };
}
