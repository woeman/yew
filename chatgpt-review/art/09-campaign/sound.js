// Call once from the title. The existing menu owns the mute button and M shortcut.
function installSound(){
  if(window.yewSound?.weatherLoop)return;
  let inside=false,outer,inner,entry,ctx,bus,chime,enabled=false,last=-1;
  function wave(data){
    // Both embedded assets are mono 16-bit PCM WAVs with canonical 44-byte headers.
    const raw=atob(data),buf=ctx.createBuffer(1,(raw.length-44)/2,22050);
    const ch=buf.getChannelData(0);
    for(let i=0,p=44;i<ch.length;i++,p+=2){
      const s=raw.charCodeAt(p)|(raw.charCodeAt(p+1)<<8);
      ch[i]=(s>32767?s-65536:s)/32768;
    }
    return buf;
  }
  function init(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    ctx=new AC();
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
    const bed=ctx.createBufferSource(),level=ctx.createGain();
    bed.buffer=wave('STORM_WAV');
    chime=wave('PRESS_WAV');
    level.gain.value=.71;
    outer=level;inner=ctx.createGain();inner.gain.value=0;
    const room=ctx.createBufferSource();room.buffer=wave('ROOM_WAV');room.loop=true;
    room.connect(inner);inner.connect(bus);room.start();
    entry=wave('ENTER_WAV');
    bed.loop=true;bed.connect(level);level.connect(bus);bed.start();
  }
  function volume(){
    if(!bus)return;
    const active=enabled&&!document.hidden,t=ctx.currentTime;
    if(active&&ctx.state!=='running')ctx.resume().catch(()=>{});
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(active?.84:0,t,active?.074:.016);
  }
  window.yewSound=(on,hall=false)=>{
    enabled=!!on;
    if(enabled&&!ctx)init();
    if(ctx){
      const t=ctx.currentTime;
      outer.gain.setTargetAtTime(hall?0:.71,t,.26);
      inner.gain.setTargetAtTime(hall?.83:0,t,.22);
      if(enabled&&hall&&!inside){
       const a=ctx.createBufferSource();a.buffer=entry;a.connect(bus);a.start(t)
      }
    }
    inside=hall;volume();
  };
  window.yewSound.weatherLoop=true;
  document.addEventListener('visibilitychange',volume);
  window.addEventListener('pageshow',volume);
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('button');
    if(!enabled||!bus||document.hidden||!button||button.disabled||button.id==='sound')return;
    const time=ctx.currentTime;
    if(time-last<.075)return;
    last=time;
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    const press=ctx.createBufferSource(),gain=ctx.createGain();
    press.buffer=chime;
    press.playbackRate.value=button.matches('.slab')?.965:1.095;
    gain.gain.value=button.matches('.slab')?.87:.62;
    press.connect(gain);gain.connect(bus);
    press.start(time);
  },true);
}
