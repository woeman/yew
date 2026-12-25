// Yew • the screens for Agincourt from the French side: a hand of troops, three tracks, and the trumpets.
// The rules are in sim/french.js. play.js hands over the parts of the page this shares (`ui`).
import { TROOPS, RULES, DIVISIONS } from './data/french.js';
import { FRENCH } from './data/agincourt.js';
import * as S from './sim/battle.js';
import * as H from './sim/choices.js';
import * as F from './sim/french.js';

const ICONS = {
  horse: 'M4 20c1-6 3-8 6-9l-1-5 4 2c4 0 7 3 8 8l-4 1-2-3c-1 3-1 4 0 6',
  helm: 'M6 20V11a6 6 0 0 1 12 0v9h-4v-6h-4v6zM12 5v6M7 12h10',
  bow: 'M4 9c5-5 11-5 16 0M12 5v15M4 9l8 5 8-5',
  shield: 'M6 4h12v11c0 3-3 5-6 6-3-1-6-3-6-6zM12 4v17',
  knife: 'M5 20l4-4M8 13l3 3M10 14 19 4c1 4-2 9-7 12',
  torch: 'M10 12h4l-1 9h-2zM12 3c4 4 3 6 1 8h-2C8 9 10 7 12 3',
};
const nameOf = kind => (Object.values(TROOPS).find(t => t.groups[0].type === kind)?.name || FRENCH[kind]?.name || 'men').toLowerCase();
const SIDE = { right: 'Left', centre: 'Centre', left: 'Right' };       // the sim's names are the English ones

export function frenchSide(b, ui) {
  const $ = id => document.getElementById(id), { set } = ui;
  let raid = false, shout = 0, closed = 0;
  const called = { at: -9 };
  let picked = null, drawn = '', warned = -1, clock = -1;
  F.command(b);

  const panel = document.createElement('nav');
  panel.id = 'host'; panel.hidden = true; panel.setAttribute('aria-label', 'Your division');
  panel.innerHTML = `<div class="host-top"><span id="host-hint"></span><button id="press" hidden>Call them back</button><button id="rally">Trumpets</button></div><div id="hand"></div><div id="lanes">${F.LANES.map(l =>
    `<button data-lane="${l}"><b>${SIDE[l]}</b><small></small><i title="English still standing here"><u></u></i></button>`).join('')}</div>`;
  $('td').append(panel);
  const lanes = [...panel.querySelectorAll('[data-lane]')];
  const chosen = () => TROOPS[picked];

  function pick(type) {
    picked = picked === type ? null : type;
    drawn = ''; ui.sound.cue(4); refresh();
  }
  function hint() {
    if (chosen()) return chosen().round ? 'Tap any track. They ride round the woods on their own.' : `${chosen().does}. Now choose a track.`;
    if (F.canCall(b)) return 'Few are still fighting. Call them back, and those who get away can come on again with the next division.';
    if (!b.f.hand.length) return b.wave < DIVISIONS.length - 1 ? 'Every man is on his way.' : 'Every man is on the field. This is the last of them.';
    if (F.timeLeft(b) <= 0) return 'Time is up. Send the men you still have, or they go in with the next division.';
    return `Choose a troop · ${Math.ceil(F.timeLeft(b))} s until ${b.wave < DIVISIONS.length - 1 ? 'the next division pushes forward' : 'the men still waiting ride away'}`;
  }
  function refresh() {
    const key = b.f.hand.join() + '|' + picked;
    if (key !== drawn) {
      drawn = key;
      const count = {};
      for (const t of b.f.hand) count[t] = (count[t] || 0) + 1;
      $('hand').textContent = '';
      for (const t in count) {
        const T = TROOPS[t], btn = document.createElement('button'), n = t === 'rallied' ? b.f.back : F.menIn(b, T.groups[0]);
        btn.dataset.troop = t; btn.className = `i-${T.icon}${t === picked ? ' on' : ''}`; btn.setAttribute('aria-pressed', t === picked);
        btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICONS[T.icon]}"/></svg><b>${T.name}</b><small>${n} men${count[t] > 1 ? ` · ×${count[t]}` : ''}</small>`;
        btn.onclick = () => pick(t);
        $('hand').append(btn);
      }
      $('hand').classList.toggle('many', Object.keys(count).length > 4);
      panel.classList.toggle('aiming', !!picked);
    }
    set('host-hint', hint());
    const line = F.lineOf(b);
    lanes.forEach((btn, i) => {
      const lane = btn.dataset.lane, wait = F.waitFor(b, lane), T = chosen();
      btn.disabled = !T || (!T.round && wait > 0);
      const text = wait > 0 ? `${F.lastOn(b) === lane ? 'Track full' : 'Forming up'} · ${Math.ceil(wait)} s` : line[i] <= F.GIVES ? 'English broken' : F.goingOf(F.mudOn(b, lane)), s = btn.querySelector('small');
      if (s.textContent !== text) s.textContent = text;
      const bar = btn.querySelector('i'), left = Math.max(0, (line[i] - F.GIVES) / (1 - F.GIVES));
      bar.firstElementChild.style.transform = `scaleX(${left.toFixed(3)})`;
      btn.classList.toggle('gone', line[i] <= F.GIVES);
    });
    $('rally').disabled = !b.f.rally || b.phase !== 'battle' || !b.agents.some(a => S.isActive(a));
    $('rally').hidden = !b.f.rally;
    $('press').hidden = !F.canCall(b);
  }
  lanes.forEach(btn => { btn.onclick = () => {
    const type = picked, lane = btn.dataset.lane;
    if (!type || !F.send(b, type, lane)) return;
    picked = null; ui.sound.cue(TROOPS[type].icon === 'horse' ? 1 : 0); ui.buzz(20);
    ui.toast(TROOPS[type].round ? 'The raiders ride for the English baggage.' : `${TROOPS[type].name}: ${SIDE[lane].toLowerCase()} track.`, 2, null);
    refresh();
  }; });
  $('rally').onclick = () => {
    const lane = F.heard(b), n = F.rally(b);
    if (!n) return ui.toast('There is no one on the field to hear them.', 2, null);
    ui.sound.cue(1); ui.buzz([30, 60, 30]); ui.toast(`The trumpets sound on the ${SIDE[lane].toLowerCase()} track. ${n} men find fresh heart and catch their breath.`, 3, null); refresh();
  };

  $('press').onclick = () => {
    if (!F.callBack(b)) return;
    called.at = b.t; ui.sound.cue(3); ui.toast('The survivors are called back.', 3, null); refresh();
  };

  // ------------------------------------------------ between divisions
  const para = t => `<p>${t}</p>`;
  function orderOfBattle() {
    const d = H.decisionFor(b);
    ui.card('Agincourt · the French side', d.title, para(d.text) + d.options.map(o => `<p><b>${o.label}.</b> ${o.effect}.</p>`).join(''),
      ...d.options.map((o, i) => [o.label, () => { F.choose(b, d, i); muster(d.after); }]));
  }
  function muster(before = '') {
    const d = DIVISIONS[b.wave + 1];
    ui.view({ x: 0, z: -118, dist: ui.portrait() ? 105 : 90, pitch: .62 });
    ui.card(`Division ${b.wave + 2} of ${DIVISIONS.length}`, d.name, (before ? `<p><i>${before}</i></p>` : '') + para(d.word) + `<p class="fact-note">${d.history}</p>`, [b.wave < 0 ? 'Advance' : 'Send them forward', begin]);
  }
  function begin() {
    F.advance(b); picked = null; drawn = ''; warned = -1;
    ui.battle(); panel.hidden = false;
    ui.banner(`Division ${['I', 'II', 'III'][b.wave]}`, DIVISIONS[b.wave].name, '', 2.6); ui.sound.cue(1);
    if (!b.wave) ui.toast(b.data.hint, 5);
    else if (b.f.mended > 0 || b.f.torn.length) ui.toast(`While you formed up, ${b.f.mended} ${b.f.mended === 1 ? 'man' : 'men'} filled gaps in Henry’s line.${b.f.torn.length ? ` The ${b.f.torn.map(i => SIDE[F.LANES[i]].toLowerCase()).join(' and the ')} is torn open, and he can hardly mend it.` : ''}`, 6, null);
    refresh();
  }
  // How close it came, so that a defeat says what to try.
  function near() {
    const line = F.lineOf(b), open = F.LANES.map((l, i) => [line[i], SIDE[l].toLowerCase()]).filter(([m]) => m > F.GIVES).sort((p, q) => p[0] - q[0]);
    const broken = 3 - open.length, [left, side] = open[0], mended = b.f.broke.size > broken;
    const did = broken ? 'You broke one part of the line and needed two at once.' : mended ? 'A part of the line gave way, but Henry closed the gap between your divisions.' : 'No part of the line gave way.';
    const next = mended ? `He can hardly mend a part with fewer than ${F.TORN * 100} men in every 100, so keep at one part until it is well below that.`
      : broken ? 'Put more weight there once the first part is gone.'
        : b.f.used.size > 2 ? 'Send your men against one or two parts of the line, not all three.'
          : 'Keep to one part until it breaks, with great shields or crossbows in front, and sound the trumpets when your men reach the stakes.';
    return ` ${did} The ${side} came nearest: ${Math.round(left * 100)} in every 100 men were still standing there, and it breaks at ${F.GIVES * 100}. ${next}`;
  }
  return {
    F, panel, pick, begin, muster,
    start() {
      ui.view({ x: 0, z: -128, dist: ui.portrait() ? 120 : 100, pitch: .56 });
      ui.card('25 October 1415', 'Break the English line',
        `<p>You command the French. Choose a troop from your division, then one of the three tracks.</p>
         <p><b>To win</b>, break two of the three parts of the English line, or bring down the royal standard. Each bar shows how much of a part still stands, and a part breaks when its bar is empty.</p>
         <p><b>Keep at one part.</b> Leave it in peace and Henry moves men there. Between divisions he fills scattered gaps with ease, but a part that is torn open stays open.</p>
         <p><b>The mud</b> decides the day. Every man and horse who uses a track churns it deeper, and men in plate who wade through it arrive with no strength left. Use fresh ground, or send lighter men.</p>
         <p><b>The arrows</b> run out in the end. Great shields and crossbowmen draw them first, and raiders can burn the carts.</p>
         <p>No division can wait for ever. Send your men before their time is up.</p>`, ['Go on', () => ui.film(orderOfBattle)]);
    },
    hud() {
      const s = S.summary(b), coming = b.pending.reduce((n, p) => n + p.count, 0);
      set('arrows', s.arrowsLeft.toLocaleString()); set('men', `${s.men}/${s.start}`); set('french', String(s.french + coming));
      const t = Math.ceil(F.timeLeft(b));
      if (t !== clock || t === 0 || !b.f.hand.length) { clock = t; refresh(); }
      if (t === 20 && b.f.hand.length && warned !== b.wave) { warned = b.wave; ui.toast(`${b.f.hand.length} ${b.f.hand.length > 1 ? 'troops have' : 'troop has'} still to go in.`, 3, null); }
      set('wave-count', b.f.hand.length ? `${b.f.hand.length} in hand` : 'All on the field');
    },
    tick(dt) {
      F.defend(b, dt);
      const to = b.f.moved.findIndex(n => n > 5);
      if (to >= 0 && b.t > closed) { closed = b.t + 45; b.f.moved.fill(0); ui.toast(`Henry is moving men to your ${SIDE[F.LANES[to]].toLowerCase()} while no one fights there. Strike again before he fills it.`, 4, null); }
      // Say what the raiders are doing while they do it.
      if (!raid && b.baggage.raided > 0) { raid = true; ui.toast('Your raiders are in the English baggage, burning arrows.', 4, null); ui.buzz(40); }
      if (b.standard.alive && b.t > shout) {
        const n = S.danger(b).standard;
        if (n > 3) { shout = b.t + 25; ui.toast(`${n} of your men are at the royal standard. Bring it down and the day is won.`, 4, null); }
      }
    },
    // The camera stands behind the men it follows, looking at the English line over their heads.
    follow(dt, act) {
      const v = ui.field.view, k = Math.min(1, dt * .8), tall = ui.portrait();
      let z = -108, x = 0;
      if (act.length) {
        const lead = act.reduce((m, a) => (a.z > m.z ? a : m), act[0]), close = lead.z > -60;
        z = Math.max(-112, Math.min(-26, lead.z - 6)); x = lead.x * (tall ? (close ? .9 : .7) : .45);
        // It keeps to one fight while that lasts, and does not swing from wing to wing.
        const here = act.filter(a => a.z > -45 && Math.abs(a.x - v.x) < 10).length;
        if (close && here > 3) x = v.x;
      }
      v.z += (z - v.z) * k; v.x += (x - v.x) * k; v.dist += ((tall ? 92 : 84) - v.dist) * k;
    },
    event(e) {
      if (e.type === 'rodeAway') ui.toast('The men still waiting have seen enough. They ride away.', 4, null);
      else if (e.type === 'companyBroken' || e.type === 'companyLost') { ui.toast('An English company has broken!', 3, null); ui.buzz(40); }
      else if (e.type === 'groupBroken' && b.t < called.at + 3) return;      // they were told to
      else if (e.type === 'groupBroken' && e.rear) ui.toast(raid ? 'The raiders make off with their plunder.' : 'The raiders are beaten before they reach the carts.', 4, null);
      else if (e.type === 'groupBroken') ui.toast(`Your ${nameOf(e.kind)} on the ${(SIDE[b.groups.find(g => g.id === e.id)?.aim] || 'Centre').toLowerCase()} track have broken${b.f.rally ? '. Sound the trumpets to turn some of them round' : ''}.`, 3.5, null);
      else if (e.type === 'standardFell') ui.toast('The royal standard is down!', 4, null);
      else if (e.type === 'impale') ui.toast('Your horses are on the stakes. Send riders where the stakes are down, or men on foot.', 4, 'impale');
      else if (e.type === 'captured') ui.toast('Men too tired to stand are giving themselves up.', 4, 'yield');
    },
    waveOver() {
      panel.hidden = true;
      const s = S.summary(b);
      ui.banner(DIVISIONS[b.wave].name, 'The attack is over', `${s.men} of ${s.start} English still stand`, 2.4); ui.sound.cue(3);
    },
    finish() {
      panel.hidden = true;
      const won = b.result === 'defeat', s = S.summary(b), n = b.wave + 1;
      const how = !b.standard.alive ? 'The royal standard has fallen, and the English with it.' : `The ${F.LANES.filter((l, i) => F.lineOf(b)[i] <= F.GIVES).map(l => SIDE[l].toLowerCase()).join(' and the ')} of the English line gave way, because you kept at them until Henry had no men left to send there.`;
      ui.card(won ? 'Victory for France' : 'Defeat', won ? 'The English line is broken' : 'The line still stands',
        `<p>${won ? `${how} It took ${n === 1 ? 'one division' : n === 2 ? 'two divisions' : 'all three divisions'}.` : `All three divisions have gone in${b.f.fled ? ', and the last men rode away without fighting' : ''}. ${s.men} of ${s.start} English still stand.`}
         ${won ? '' : near()} You sent ${s.frenchStart} men forward and lost ${s.frenchLost}, ${s.captured} of them prisoners. The English lost ${s.englishLost}.</p>
         <p>${Math.round(s.arrowsUsed).toLocaleString()} arrows came down on your men.</p><p><i>${won ? 'This is not what happened. ' : ''}${b.data.won}</i></p>${ui.beside(H.decisions(b))}`,
        ['Fight again', ui.restart], ['Title', ui.quit]);
    },
  };
}
