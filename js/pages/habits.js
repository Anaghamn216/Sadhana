'use strict';
let habitTab = 'all';

function habitForm(h) {
  editForm(h ? T('Edit habit') : T('New habit'), [
    { name: 'name', label: T('Habit name'), value: h?.name, required: true, maxlength: 120 },
    { name: 'kind', label: T('Type'), type: 'select', options: [['good', T('Build a good habit')], ['reduce', T('Reduce a bad habit')]], value: h?.kind || 'good' },
    { name: 'routine', label: T('Routine'), type: 'select', options: [['', T('Any time')], ['morning', T('Morning')], ['night', T('Night')]], value: h?.routine || '' },
    { name: 'days', label: T('How often'), type: 'select', options: [['0123456', T('Every day')], ['12345', T('Weekdays')], ['06', T('Weekends')], ['1', T('Weekly (Monday)')], ['135', T('Mon, Wed, Fri')]], value: h ? h.days.slice().sort().join('') : '0123456' },
    { name: 'time', label: T('Reminder time (optional)'), type: 'time', value: h?.time },
    { name: 'challenge', label: T('Challenge length in days (optional)'), type: 'number', min: 0, max: 365, value: h?.challenge || '' }
  ], v => {
    v.days = v.days.split('').map(Number);
    v.challenge = Number(v.challenge) || 0;
    if (h) Object.assign(h, v); else S.habits.push({ id: uid(), created: today(), completions: {}, ...v });
  });
}
function habitHistory(h) {
  const days = lastDays(35, addDays(weekStart(), 6));
  return html`<div class="month">${days.slice(0, 7).map(d => html`<span>${fmtDay(d, { weekday: 'narrow' })}</span>`)}${days.map(d => html`<button type="button" class="${h.completions[d] ? 'on' : ''} ${d === today() ? 'now' : ''}" ${d > today() ? 'disabled' : ''} data-act="habit-day" data-id="${h.id}" data-arg="${d}" aria-pressed="${!!h.completions[d]}" aria-label="${fmtDay(d)}">${parseDay(d).getDate()}</button>`)}</div>
    <p class="muted small">${Object.values(h.completions).filter(Boolean).length} ${T('total check-ins')}</p>`;
}
const rate = h => { const start = [h.created, ...Object.keys(h.completions)].filter(Boolean).sort()[0] || today(); const due = lastDays(30).filter(d => d >= start && habitDue(h, d)); return due.length ? Math.round(due.filter(d => h.completions[d]).length / due.length * 100) : 0; };

PAGES.habits = {
  title: 'Habits',
  render() {
    const week = lastDays(7);
    const list = S.habits.filter(h => habitTab === 'all' || (habitTab === 'reduce' ? h.kind === 'reduce' : h.routine === habitTab));
    return html`
      <div class="row between wrap">${tabs([['all', T('All')], ['morning', T('Morning')], ['night', T('Night')], ['reduce', T('Reducing')]], habitTab)}${btn('+ ' + T('New habit'), 'new-habit', { kind: 'primary' })}</div>
      <p class="muted">${T('Missed a day? Restart gently. Consistency matters more than perfection.')}</p>
      ${list.length ? list.map(h => {
        const n = streak(h), done = Object.values(h.completions).filter(Boolean).length;
        return card('', html`<div class="row between"><div class="grow"><b>${h.name}</b><small>${h.kind === 'reduce' ? T('Tick each day you stayed in control') : h.time || T(h.routine === 'morning' ? 'Morning' : h.routine === 'night' ? 'Night' : 'Any time')} · 🔥 ${n} ${T('day streak')} · ${rate(h)}% ${T('in 30 days')}</small></div>
          ${btn('📅', 'habit-cal', { id: h.id, kind: 'icon-btn', label: T('Calendar') })}${btn('✎', 'edit-habit', { id: h.id, kind: 'icon-btn', label: T('Edit') })}${xbtn('del-habit', h.id)}</div>
          <div class="week">${week.map(d => html`<button type="button" class="${h.completions[d] ? 'on' : ''} ${habitDue(h, d) ? '' : 'off'}" data-act="habit-day" data-id="${h.id}" data-arg="${d}" aria-pressed="${!!h.completions[d]}" aria-label="${h.name} ${fmtDay(d)}"><small>${fmtDay(d, { weekday: 'narrow' })}</small><b>${h.completions[d] ? '✓' : parseDay(d).getDate()}</b></button>`)}</div>
          ${h.challenge ? html`<p class="small">${T('Challenge')}: ${Math.min(done, h.challenge)} / ${h.challenge}</p>${bar(done / h.challenge * 100)}` : ''}`);
      }) : card('', empty('🌿', T('No habits here yet. Start with one tiny habit.'), btn(T('New habit'), 'new-habit', { kind: 'primary' })))}`;
  },
  actions: {
    tab(el) { habitTab = el.dataset.arg; render(); },
    'new-habit'() { habitForm(); },
    'edit-habit'(el) { habitForm(S.habits.find(h => h.id === el.dataset.id)); },
    'habit-cal'(el) { const h = S.habits.find(x => x.id === el.dataset.id); openModal(h.name, habitHistory(h)); },
    'habit-day'(el) {
      const h = S.habits.find(x => x.id === el.dataset.id), d = el.dataset.arg;
      if (h.completions[d]) delete h.completions[d]; else h.completions[d] = true;
      save();
      if (el.closest('#modal')) openModal(h.name, habitHistory(h));
      render();
    },
    'del-habit'(el) { if (!confirm(T('Delete this habit? Past check-ins stay in History.'))) return; archive(el.dataset.id); S.habits = S.habits.filter(h => h.id !== el.dataset.id); save(); render(); }
  }
};
