// User-gesture unlocked Web Audio. Filtered noise supplies the apartment's
// air and water. The motor, contacts, footsteps and chime use oscillators.
import { ESPRESSO_MACHINE } from "./layout.js";

const RADIO_NOTES=[146.83,174.61,196,220,196,174.61,130.81,164.81];

function proximity(player,x,z){
  return 1/(1+.36*Math.hypot(player.x-x,player.z-z));
}

export function kitchenAudio({flags,room,brew,timer}){
  const at=room.player;
  return {
    hum:Math.max(timer ? .029*proximity(at,-8.1,2.66):0,flags.fridge ? .013*proximity(at,-8.27,3.82):0),
    pump:brew ? .025*proximity(at,ESPRESSO_MACHINE.x,ESPRESSO_MACHINE.z-.19):0,
  };
}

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
  const espresso=c.createOscillator(),pump=c.createGain();
  espresso.type="triangle";espresso.frequency.value=92;pump.gain.value=0;
  espresso.connect(pump).connect(c.destination);espresso.start();
  function note(hz,volume=.038,duration=.12){
    const o=c.createOscillator(),level=c.createGain(),now=c.currentTime;
    o.frequency.value=hz;level.gain.setValueAtTime(.0001,now);
    level.gain.exponentialRampToValueAtTime(volume,now+.006);
    level.gain.exponentialRampToValueAtTime(.0001,now+duration);
    o.connect(level).connect(c.destination);o.start();o.stop(now+duration);
    return o;
  }
  let cooking=false,brewing=false,foot=0,radioBeat=0,radioNext=0,radioTone=null;
  function updateRadio(on,now){
    if(!on){
      radioTone?.stop(now);
      radioTone=null;radioBeat=0;radioNext=0;
    }else if(c.state==="running"&&now>=radioNext){
      // Audio time freezes when the room is suspended; there is no timer
      // left playing or queuing notes behind Room 07 or another window.
      radioTone=note(RADIO_NOTES[radioBeat++%RADIO_NOTES.length],.05,.36);
      radioNext=now+.45;
    }
  }
  return {
    resume(){if(c.state==="suspended")c.resume().catch(()=>{});},
    suspend(){if(c.state==="running")c.suspend().catch(()=>{});},
    click(ok){note(ok?342:110);},
    update(s){
      const {flags,room}=s;
      const near=(x,z)=>1/(1+.2*Math.hypot(room.player.x-x,room.player.z-z));
      const flow=Math.max(flags.sink?near(-8,.76):0,flags.shower||s.flush||flags.basin?near(7,-.7):0);
      const now=c.currentTime;
      updateRadio(flags.radio,now);
      filter.frequency.setTargetAtTime(370+flow*3450,now,.09);
      air.gain.setTargetAtTime(.014+flow*.073,now,.09);
      const kitchen=kitchenAudio(s);
      hum.gain.setTargetAtTime(kitchen.hum,now,.05);
      pump.gain.setTargetAtTime(kitchen.pump,now,.05);
      if(brewing&&!s.brew&&flags.coffee)note(784,.033,.28);
      brewing=!!s.brew;
      if(cooking&&!s.timer){note(988,.054,.65);note(1480,.024,.65);}
      cooking=!!s.timer;
      if(s.moving&&room.steps>=foot){note(88,.036,.16);foot=room.steps+(s.running?17:24);}
    },
    dispose(){c.close().catch(()=>{});},
  };
}
