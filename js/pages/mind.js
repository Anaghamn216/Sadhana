'use strict';
let mindTab = 'checkin', wheel = '', breathTimer = null, medTimer = null, medEnd = 0;
const WHEEL = {
  Joy: ['Happy', 'Grateful', 'Proud', 'Calm', 'Hopeful'],
  Sadness: ['Sad', 'Lonely', 'Disappointed', 'Hurt', 'Tired'],
  Fear: ['Anxious', 'Worried', 'Insecure', 'Overwhelmed', 'Stressed'],
  Anger: ['Angry', 'Frustrated', 'Irritated', 'Resentful', 'Jealous'],
  Surprise: ['Confused', 'Amazed', 'Shocked'],
  Disgust: ['Bored', 'Ashamed', 'Guilty']
};
const BREATH = { box: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]], calm: [['Breathe in', 4], ['Breathe out', 6]], sleep: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]] };

function stopBreathing() { clearTimeout(breathTimer); clearInterval(medTimer); breathTimer = medTimer = null; }
function breathe(kind) {
  stopBreathing();
  const phases = BREATH[kind];
  openModal(T('Breathing'), html`<div class="breath"><div class="orb" id="orb"></div><p id="phase" aria-live="polite"></p><p class="muted small">${T('Stop whenever you like. If holding your breath feels uncomfortable, just breathe normally.')}</p></div>`);
  let i = 0;
  const step = () => {
    const orb = document.getElementById('orb');
    if (!orb) return stopBreathing();
    const [name, secs] = phases[i++ % phases.length];
    document.getElementById('phase').textContent = `${T(name)} · ${secs}`;
    orb.style.transitionDuration = secs + 's';
    if (name !== 'Hold') orb.classList.toggle('big', name === 'Breathe in');
    breathTimer = setTimeout(step, secs * 1000);
  };
  step();
}
function meditate(mins) {
  stopBreathing();
  medEnd = Date.now() + mins * 60000;
  openModal(T('Meditation'), html`<div class="breath"><p class="clock" id="med">${mins}:00</p><p>${T('Sit comfortably. Notice the breath. When the mind wanders, gently come back.')}</p></div>`);
  medTimer = setInterval(() => {
    const el = document.getElementById('med');
    if (!el) return stopBreathing();
    resetIdle(); // sitting still is not being away
    const left = Math.max(0, Math.round((medEnd - Date.now()) / 1000));
    el.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`;
    if (!left) { stopBreathing(); toast(T('Meditation complete'), 'ok'); }
  }, 500);
}
const groundingSteps = () => html`<ol class="steps"><li>${T('5 things you can see')}</li><li>${T('4 things you can feel')}</li><li>${T('3 things you can hear')}</li><li>${T('2 things you can smell')}</li><li>${T('1 thing you can taste')}</li></ol>`;
function overwhelmed() {
  openModal(T('Pause. You are here.'), html`<p>${T('Nothing needs to be solved in this minute. Put your feet on the floor and drop your shoulders.')}</p>
    <p class="row wrap">${btn(T('Breathe with me'), 'breathe', { arg: 'calm', kind: 'primary' })}${btn(T('Ground myself'), 'ground')}</p>
    <p class="muted small">${T('If you might hurt yourself or feel unsafe, call Tele-MANAS 14416 or 112 now.')}</p>
    <p class="row wrap"><a class="btn" href="tel:14416">📞 14416</a><a class="btn" href="tel:112">📞 112</a></p>`);
}

function checkinView() {
  const recent = [...S.moods].reverse().slice(0, 8), days = lastDays(14);
  return html`
    ${card(T('Emotion wheel'), html`
      <div class="chips">${Object.keys(WHEEL).map(k => html`<button type="button" class="chip ${wheel === k ? 'on' : ''}" aria-pressed="${wheel === k}" data-act="wheel" data-arg="${k}">${T(k)}</button>`)}</div>
      ${wheel ? formHtml([
        { name: 'emotion', label: T('Which is closest?'), type: 'select', options: WHEEL[wheel] },
        { name: 'intensity', label: T('Intensity (1 to 10)'), type: 'number', min: 1, max: 10, value: 5 },
        { name: 'trigger', label: T('What set it off?') },
        { name: 'note', label: T('Reflection (optional)'), type: 'textarea' }
      ], T('Save check-in'), 'checkin') : html`<p class="muted">${T('Choose a family of feelings to begin.')}</p>`}`)}
    ${card(T('Average intensity, last 14 days'), S.moods.length ? chart(days.map(d => { const m = S.moods.filter(x => x.date === d); return { label: fmtDay(d, { day: 'numeric' }), value: m.length ? Math.round(sum(m, x => x.intensity) / m.length) : 0 }; }), 10) : empty('📈', T('Your mood trend appears after your first check-in.')))}
    ${recent.length ? card(T('Recent check-ins'), html`<ul class="list">${recent.map(m => html`<li><div class="grow"><b>${T(m.emotion)} · ${m.intensity}/10</b><small>${fmtDay(m.date)} ${m.time}${m.trigger ? ` · ${m.trigger}` : ''}</small>${m.note ? html`<small>${m.note}</small>` : ''}</div>${xbtn('del-mood', m.id)}</li>`)}</ul>`) : ''}`;
}
function calmView() {
  return html`<div class="tiles">
    ${[['🟦', T('Box breathing'), '4-4-4-4', 'breathe', 'box'], ['🌬️', T('Slow breathing'), T('In 4, out 6'), 'breathe', 'calm'], ['🌙', T('Sleep preparation'), '4-7-8', 'breathe', 'sleep'], ['🖐️', T('Grounding'), '5-4-3-2-1', 'ground', ''], ['🧘', T('Meditation'), `5 ${T('minutes')}`, 'meditate', 5], ['🪷', T('Meditation'), `10 ${T('minutes')}`, 'meditate', 10], ['💆', T('Relax the body'), T('Tense and release'), 'relax', ''], ['📵', T('Digital detox'), T('Step away'), 'detox', ''], ['🍃', T('Mindfulness'), T('One ordinary thing'), 'mindful', '']]
      .map(([e, name, sub, act, arg]) => html`<button type="button" class="tile" data-act="${act}" data-arg="${arg}"><span aria-hidden="true">${e}</span><b>${name}</b><small>${sub}</small></button>`)}
  </div>`;
}
function thoughtsView() {
  return html`
    ${card(T('Is it a real problem or am I overthinking?'), html`<p class="muted small">${T('A thinking aid, not a diagnosis.')}</p>${formHtml([
      { name: 'thought', label: T('What happened?'), type: 'textarea', required: true },
      { name: 'category', label: T('It feels like'), type: 'select', options: ['Actual problem', 'Assumption', 'Unnecessary worry', 'Fear of failure', 'Fear of judgement', 'Past regret', 'Future uncertainty', 'Outside my control', 'Decision needed'] },
      { name: 'facts', label: T('Facts: what do I know for sure?'), type: 'textarea', rows: 2 },
      { name: 'assumptions', label: T('Assumptions: what am I guessing?'), type: 'textarea', rows: 2 },
      { name: 'control', label: T('What is within my control?') },
      { name: 'reasonable', label: T('Most reasonable outcome') },
      { name: 'action', label: T('Smallest next step') }
    ], T('Save thought'), 'thought')}`)}
    ${S.thoughts.slice(0, 30).map(x => card('', html`<div class="row between"><span class="tag">${T(x.category)}</span>${xbtn('del-thought', x.id)}</div><p><b>${x.thought}</b></p>
      ${[['Facts', x.facts], ['Assumptions', x.assumptions], ['In my control', x.control || x.evidence], ['Reasonable outcome', x.reasonable], ['Next step', x.action]].filter(a => a[1]).map(([k, v]) => html`<p class="small"><b>${T(k)}:</b> ${v}</p>`)}
      ${x.repeatWarning ? html`<p class="notice">${T('This looks similar to an earlier thought. Is there new information, or is it circling?')}</p>` : ''}`))}`;
}

PAGES.mind = {
  title: 'Mind',
  render() {
    return html`<section class="card next"><div><h2>${T('Feeling overwhelmed?')}</h2><p class="muted">${T('Get calm guidance right now.')}</p></div>${btn(T('Help me calm down'), 'overwhelmed', { kind: 'primary' })}</section>
      ${tabs([['checkin', T('Check-in')], ['calm', T('Calm tools')], ['thoughts', T('Thought check')]], mindTab)}
      ${{ checkin: checkinView, calm: calmView, thoughts: thoughtsView }[mindTab]()}`;
  },
  actions: {
    tab(el) { mindTab = el.dataset.arg; render(); },
    wheel(el) { wheel = el.dataset.arg; render(); },
    'del-mood'(el) {
      if (!confirm(T('Delete this entry?'))) return;
      const m = S.moods.find(x => x.id === el.dataset.id);
      S.moods = S.moods.filter(x => x !== m);
      const left = S.moods.filter(x => x.date === m.date).pop();
      if (left) S.moodLog[m.date] = left.emotion; else delete S.moodLog[m.date];
      save(); render();
    },
    'del-thought'(el) { if (confirm(T('Delete this entry?'))) { S.thoughts = S.thoughts.filter(x => x.id !== el.dataset.id); save(); render(); } }
  },
  forms: {
    checkin(v) {
      if (CRISIS_RE.test(`${v.trigger} ${v.note}`)) openModal(T('Support'), helpCard());
      logMood(v.emotion, { intensity: clamp(v.intensity || 5, 1, 10), trigger: v.trigger, note: v.note });
      wheel = ''; save(); render(); toast(T('Mood saved'), 'ok');
    },
    thought(v) {
      const words = s => new Set(String(s).toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(w => w.length > 3 && !/^(that|this|with|have|what|they|will|about|from|been|would|could|should)$/.test(w)));
      const mine = words(v.thought);
      const repeatWarning = S.thoughts.some(p => [...words(p.thought)].filter(w => mine.has(w)).length >= 2);
      S.thoughts.unshift({ id: uid(), date: today(), repeatWarning, ...v });
      save(); render(); toast(T('Saved'), 'ok');
      if (CRISIS_RE.test(Object.values(v).join(' '))) openModal(T('Support'), helpCard());
    }
  }
};
