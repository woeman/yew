// Base64 placeholders are filled by the page builder. All seven assets are
// canonical RIFF/PCM, mono, 16-bit, 22050 Hz. The caller owns the master bus.
function makeFoley(ctx, bus) {
  // asset, minimum gap (s), nominal gain, fractional pitch spread
  const cues = {
    stake:  ['FOLEY_STAKE_WAV',   .078, .75, .065],
    deploy: ['FOLEY_DEPLOY_WAV',  .100, .75, .047],
    bow:    ['FOLEY_BOW_WAV',     .168, .54, .100],
    impact: ['FOLEY_IMPACT_WAV',  .127, .46, .128],
    volley: ['FOLEY_VOLLEY_WAV',  .800, .73, .041],
    hooves: ['FOLEY_HOOVES_WAV',  .536, .59, .059],
    horn:   ['FOLEY_HORN_WAV',   1.750, .94, .006]
  };
  const mix = ctx.createGain();
  // Control overlapping volleys and hoofbeats without compressing the rain.
  if (ctx.createDynamicsCompressor) {
    const guard = ctx.createDynamicsCompressor();
    guard.threshold.value = -10;
    guard.knee.value = 6;
    guard.ratio.value = 8;
    guard.attack.value = .002;
    guard.release.value = .082;
    mix.connect(guard);
    guard.connect(bus);
  } else mix.connect(bus);
  mix.gain.value = .94;
  for (const cue of Object.values(cues)) {
    const raw = atob(cue[0]);
    const pcm = ctx.createBuffer(1, (raw.length - 44) / 2, 22050);
    const out = pcm.getChannelData(0);
    for (let i = 0, p = 44; i < out.length; i++, p += 2) {
      const v = raw.charCodeAt(p) | (raw.charCodeAt(p + 1) << 8);
      out[i] = (v < 32768 ? v : v - 65536) / 32768;
    }
    cue[0] = pcm;
    cue[4] = -Infinity;
    cue[5] = 0;
  }
  const voices = new Set();
  // Deterministic variation, with no interaction with the battle's random seed.
  const pitch = [0, -.54, .72, -.92, .23, .94, -.36, .56, -.78];
  function play(type, level = 1, pan = 0) {
    if (!Object.hasOwn(cues, type) || !(level > 0) || !Number.isFinite(level)) return;
    const cue = cues[type], now = ctx.currentTime;
    if (now < cue[4] || document.hidden || ctx.state === 'closed') return;
    const detail = type === 'bow' || type === 'impact';
    if (voices.size >= (detail ? 8 : 12)) return;
    cue[4] = now + cue[1];
    if (type === 'volley') {
      // The massed release already contains multiple strings and impacts.
      cues.bow[4] = now + .62;
      cues.impact[4] = now + .875;
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = cue[0];
    src.playbackRate.value = 1 + cue[3] * pitch[cue[5]++ % pitch.length];
    gain.gain.value = cue[2] * Math.min(1, level);
    src.connect(gain);
    let pos;
    if (pan && Number.isFinite(pan) && ctx.createStereoPanner) {
      pos = ctx.createStereoPanner();
      pos.pan.value = .72 * Math.max(-1, Math.min(1, pan));
      gain.connect(pos);
      pos.connect(mix);
    } else gain.connect(mix);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      gain.disconnect();
      if (pos) pos.disconnect();
    };
    src.start(now);
  }
  // Optional on return to title, pause or background. Keep the shared bus.
  play.stop = () => {
    for (const src of voices) src.stop();
    voices.clear();
    for (const cue of Object.values(cues)) cue[4] = -Infinity;
  };
  return play;
}
