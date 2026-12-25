import {loadAsset} from './assets.js';
// Yew • original rain, gallop, longbow and impact recordings from Arrowstorm.
// YAW1: little-endian u16 rate, u8 count and one reserved byte. Each clip has
// an 8-byte name, u32 frames, u8 channels and 3 reserved bytes, then planar
// IMA ADPCM, high nibble first. Each channel starts at index and sample zero.
// Decoding in place keeps the exact loop points at every device sample rate.
const STEP = [
  7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,
  73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,
  449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,
  2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,
  7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,
  24623,27086,29794,32767
];
const INDEX = [-1,-1,-1,-1,2,4,6,8];
const LAYERS = ['Storm','Eclipse','Lead','Charge','Draw','Flight'];
const HITS = ['Earth','Oak','Plate','Split','Stakes','Linen'];
const CALLS = ['Nock','Horn','Victory','Defeat','Nock'];
const clamp = x => Math.max(0, Math.min(1, x));
const vary = width => (Math.random()*2-1)*width;

function decodeBank(ctx, raw) {
  const data = new DataView(raw), bytes = new Uint8Array(raw);
  if (data.getUint32(0) !== 0x59415731) throw Error('Unknown sound bank');
  const rate = data.getUint16(4, true), count = bytes[6], clips = Object.create(null);
  let ptr = 8;
  for (let c=0; c<count; c++) {
    const name = String.fromCharCode(...bytes.subarray(ptr,ptr+8)).replace(/\0+$/, '');
    const n = data.getUint32(ptr+8,true), channels = bytes[ptr+12];
    ptr += 16;
    if ((n & 1) || channels < 1 || channels > 2 || ptr+n*channels/2>raw.byteLength) {
      throw Error('Invalid sound data');
    }
    const clip = clips[name] = ctx.createBuffer(channels,n,rate);
    for (let ch=0; ch<channels; ch++) {
      const dest = clip.getChannelData(ch);
      let sample=0, index=0;
      for (let j=0; j<n; j++) {
        const code = j&1 ? bytes[ptr++]&15 : bytes[ptr]>>4;
        const step = STEP[index];
        let change = step>>3;
        if (code&4) change += step;
        if (code&2) change += step>>1;
        if (code&1) change += step>>2;
        sample = Math.max(-32768, Math.min(32767, sample + (code&8 ? -change : change)));
        index = Math.max(0,Math.min(88,index+INDEX[code&7]));
        dest[j] = sample / 32768;
      }
    }
  }
  return clips;
}

export class Sound {
  constructor() {
    this.loops = [];
    this.voices = [];
    this.shots = this.volleys = this.direct = this.distant = this.fibre = this.creaks = 0;
    this.pull = this.duck = this.air = this.quiet = this.busy = this.heavy = this.focus = 0;
    this.close = 0;
    this.rain = 1;                 // how hard it is raining, 0 to 1
    this.next = .16;
    this.muted = this.paused = false;
    this.hidden = !!globalThis.document?.hidden;
    this.visibility = () => {
      this.hidden = document.hidden;
      this.volume();
      if (this.hidden) this.ctx?.suspend().catch(()=>{});
      else if (this.ctx) this.unlock();
    };
    globalThis.document?.addEventListener('visibilitychange',this.visibility);
    this.prepare();
  }

  prepare() {
    if (this.loading || this.bank || this.clips || this.disposed) return;
    this.loading = loadAsset(()=>fetch('./assets/sound/line.bin',{priority:'low'})   // the field first
      .then(r => { if (!r.ok) throw Error('Sound bank unavailable'); return r.arrayBuffer(); }))
      .then(b => { if (!this.disposed) { this.bank = b; this.start(); } })
      .catch(() => { this.bank = null; }) // a later gesture can retry
      .finally(() => { this.loading = null; });
  }

  unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context || this.disposed || this.hidden || this.muted) return;
    try {
      if (!this.ctx) {
        const c = this.ctx = new Context({latencyHint:'interactive'});
        const master = this.master = c.createGain();
        master.gain.value = 0;
        // Leave quiet sounds untouched, tame stacked charge and shield transients.
        const soft = c.createWaveShaper(), curve = new Float32Array(2049);
        for (let i=0; i<curve.length; i++) {
          const x = (i-1024)/1024, a = Math.abs(x);
          curve[i] = Math.sign(x)*(a<.63 ? a : .63+.31*Math.tanh((a-.63)/.31));
        }
        soft.curve = curve;
        master.connect(soft); soft.connect(c.destination);
        const prime = c.createBufferSource();
        prime.buffer = c.createBuffer(1,1,c.sampleRate);
        prime.connect(master); prime.start();
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(()=>{});
      this.prepare();
      this.start();
    } catch { /* Unsupported devices can play silently. */ }
  }

  start() {
    if (!this.ctx || !this.bank || this.clips || this.disposed) return;
    this.clips = decodeBank(this.ctx, this.bank);
    this.bank = null;
    this.loops = LAYERS.map((name,i)=>this.source(name,0,1,i===4 ? -.15 : 0,true));
    this.volume();
  }

  get silent() { return this.muted || this.hidden || this.paused || this.disposed; }

  volume() {
    if (!this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.silent ? 0 : 1, t, .014);
    if (this.silent) {
      for (const node of this.voices) this.cut(node,t);
      this.voices.length = 0;
    }
  }

  mute(flag) {
    this.muted = !!flag;
    if (!flag) this.unlock();
    this.volume();
  }

  pause(flag) {
    this.paused = !!flag;
    if (flag) { this.pull = this.air = this.duck = 0; this.next = .16; }
    this.volume();
  }

  source(name, level, pitch, pan, loop=false) {
    const c = this.ctx, src = c.createBufferSource(), gain = c.createGain();
    src.buffer = this.clips[name];
    src.loop = loop;
    src.playbackRate.value = pitch;
    gain.gain.value = level;
    src.connect(gain);
    const stereo = c.createStereoPanner && (pan || name==='Flight') ? c.createStereoPanner() : null;
    if (stereo) { stereo.pan.value = pan; gain.connect(stereo); stereo.connect(this.master); }
    else gain.connect(this.master);
    const node = {src, gain, stereo, level, pitch, ended:false};
    src.onended = () => {
      node.ended = true;
      src.disconnect(); gain.disconnect(); stereo?.disconnect();
    };
    src.start();
    return node;
  }

  cut(node,t) {
    if (!node || node.ended) return;
    node.gain.gain.setTargetAtTime(0,t,.004);
    node.src.stop(t+.02);
  }

  play(slot, name, level, pitch=1, pan=0) {
    if (this.silent || !this.clips?.[name]) return;
    this.cut(this.voices[slot],this.ctx.currentTime);
    this.voices[slot] = this.source(name,level,pitch,pan);
  }

  layer(id, level, pitch, glide=.09) {
    const n = this.loops[id], t = this.ctx.currentTime;
    if (Math.abs(level-n.level)>.0005 || (level===0 && n.level!==0)) {
      n.gain.gain.setTargetAtTime(level,t,glide);
      n.level = level;
    }
    if (Math.abs(pitch-n.pitch)>.001) {
      n.src.playbackRate.setTargetAtTime(pitch,t,.03);
      n.pitch = pitch;
    }
  }

  tick(dt,proximity,activeRiders,draw) {
    if (this.silent || !this.clips) return;
    dt = Math.min(.12,Math.max(0,dt));
    const near = this.close = clamp(proximity), mass = clamp((activeRiders-1)*.2);
    const pull = clamp(draw), moving = clamp((pull-this.pull)/Math.max(.001,dt));
    this.duck *= Math.exp(-7.6*dt);
    this.air = Math.max(0,this.air-dt);
    this.quiet -= dt; this.busy -= dt; this.heavy -= dt; this.focus -= dt;
    if (pull<.04) this.next = .16;
    if (pull>this.pull && pull>=this.next && this.quiet<=0) {
      this.fibre = (this.fibre+1+(Math.random()<.5 ? 0 : 1))%3;
      this.play(0+this.creaks++%2,'Fibre'+this.fibre,.081+.064*pull,.71+.38*pull+vary(.04),-.12);
      this.next = pull+.245+vary(.035);
    }
    this.pull = pull;
    const space = (1-.38*pull)*(1-.69*this.duck);
    this.layer(0,.111*space*this.rain,1,.6);
    this.layer(1,(.037+.012*pull)*(1-.75*this.duck),1);
    this.layer(2,activeRiders>0 ? (.066+.154*near)*space : 0,.825+.175*near);
    this.layer(3,mass*(.067+.072*near)*space,.78+.185*near);
    this.layer(4,pull>.025 && this.quiet<=0 ? (.033+.07*moving)*(.6+.4*pull) : 0,.66+.43*pull,.022);
    const f = clamp(this.air/.43);
    if (this.air || this.loops[5].level) {
      this.loops[5].stereo?.pan.setTargetAtTime(.24-.47*f,this.ctx.currentTime,.02);
      this.layer(5,.112*Math.sin(f*Math.PI),.63+.47*f,.022);
    }
  }

  release(perfect,count=0) {
    if (this.silent) return;
    const amp = this.focus>0 ? .67 : 1;
    this.duck = 1; this.quiet = .115; this.air = .43;
    this.play(2+this.shots++%2,'Loose',(.32+.18*(perfect ? 1 : this.pull))*amp,.85+.18*(perfect ? 1 : this.pull)+vary(.031),-.06);
    if (perfect) this.play(4,'Heart',.167*amp,1.5,.05);
    if (count>0) {
      const alt = this.volleys++%2;
      this.play(5+alt,'Volley'+alt,(.085+.20*clamp(count/50))*amp,.98+vary(.065));
    }
    this.pull = 0; this.next = .16;
  }

  hit(x,kind,focused=false) {
    if (this.silent || !HITS[kind]) return;
    const heavy = kind===3 || kind===4;
    if (!focused && (heavy ? this.heavy>0 : this.busy>0)) return;
    const pan = Math.max(-.86,Math.min(.86,x/(4+12*(1-this.close))));
    const pitch = 1+vary(kind===2 ? .077 : .114);
    // Reserve two slots for the player so the line never steals a direct hit.
    if (focused) {
      const v = (kind===0 ? .25 : kind===2 ? .37 : .458)*(this.air>.31 || this.focus>0 ? .68 : 1);
      this.play(7+this.direct++%2,HITS[kind],v,pitch,pan*.65);
      this.duck = 1; this.focus = .12; this.air = 0;
    } else {
      if (heavy) this.heavy = .082;
      this.busy = kind===0 ? .044 : .032;
      const v = (heavy ? .235 : kind===0 ? .093 : .132)*(.59+.41*this.close)*(1-.57*this.duck);
      this.play(9+this.distant++%4,HITS[kind],v,pitch,pan);
    }
  }

  cue(kind) {
    if (kind===0) this.play(13,'Nock',.16,1.59);
    else if (kind===4) this.play(13,'Nock',.22,1.12+vary(.083),.15);
    else if (CALLS[kind]) this.play(14,CALLS[kind],kind===1 ? .29 : .343);
  }

  // A great gun: a low thump, the crack of the powder and a long roll after it. Made here, not recorded.
  boom(pan=0, level=1) {
    if (this.silent || !this.ctx || !this.master) return;
    const c = this.ctx, t = c.currentTime, out = c.createGain();
    out.gain.value = .55*level;
    const side = c.createStereoPanner ? c.createStereoPanner() : null;
    if (side) { side.pan.value = clamp((pan+1)/2)*2-1; out.connect(side); side.connect(this.master); } else out.connect(this.master);
    const thump = c.createOscillator(), tg = c.createGain();
    thump.frequency.setValueAtTime(92,t); thump.frequency.exponentialRampToValueAtTime(30,t+.5);
    tg.gain.setValueAtTime(.95,t); tg.gain.exponentialRampToValueAtTime(.001,t+.9);
    thump.connect(tg); tg.connect(out); thump.start(t); thump.stop(t+1);
    if (!this.noise) {
      this.noise = c.createBuffer(1,c.sampleRate*2.6|0,c.sampleRate);
      const d = this.noise.getChannelData(0); let low = 0;
      for (let i=0;i<d.length;i++) { low += .16*((Math.random()*2-1)-low); d[i] = low*2.2; }
    }
    const roll = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    roll.buffer = this.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(3200,t); f.frequency.exponentialRampToValueAtTime(130,t+1.6);
    g.gain.setValueAtTime(1.2,t); g.gain.exponentialRampToValueAtTime(.16,t+.28); g.gain.exponentialRampToValueAtTime(.001,t+2.5);
    roll.connect(f); f.connect(g); g.connect(out); roll.start(t);
    roll.onended = () => { out.disconnect(); side?.disconnect(); };
  }

  dispose() {
    this.disposed = true;
    globalThis.document?.removeEventListener('visibilitychange',this.visibility);
    if (this.ctx) this.ctx.close().catch(()=>{});
    this.clips = this.bank = null; this.loops = []; this.voices = [];
  }
}
