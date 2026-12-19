function signals(media){
 let context,bank={},bus,sources=[],base;
 function unlock(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  if(!context){
   context=new AC();
   bus=context.createGain();bus.gain.value=.55;
   const stop=context.createDynamicsCompressor();stop.threshold.value=-7;stop.ratio.value=6;
   bus.connect(stop);stop.connect(context.destination);
   for(let key of ['bed','replay','release','wheel','block','hit','breach','victory']){
     let bytes=atob(media[key]),audio=context.createBuffer(1,(bytes.length-44)/2,22050);
     let out=audio.getChannelData(0);
     for(let i=0,p=44;i<out.length;i++,p+=2){
       out[i]=((bytes.charCodeAt(p)|(bytes.charCodeAt(p+1)<<8))<<16>>16)/32768
     }
     bank[key]=audio
   }
  }
  context.resume().catch(()=>{})
 }
 function cue(key,delay=0,volume=1,start=0){
  if(!context||!bank[key])return;
  let sound=context.createBufferSource(),level=context.createGain();level.gain.value=volume;
  sound.buffer=bank[key];sound.connect(level);level.connect(bus);
  sound.start(context.currentTime+delay,start);sources.push(sound)
 }
 function stop(){for(let sound of sources)sound.stop();sources=[]}
 function sync(state){
   stop();
   if(state.mute)return;
   if(state.phase==='film'){unlock();cue('replay',0,1,state.t);return}
   if(state.phase!=='play')return;
   unlock();cue('bed',0,1,state.t);
   state.s.shots.forEach((shot,i)=>{
    let d=shot.t+shot.flight-state.t;
    if(d>0)cue(shot.lane<2?'wheel':shot.block?'block':'hit',d)
   })
 }
 return {sync,stop,cue}
}
