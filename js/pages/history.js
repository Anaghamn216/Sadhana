'use strict';
/* Everything done, day by day: search, filter, undo and export. */
let hType = '', hRange = '30', hQuery = '', hFrom = '', hTo = '', hShown = 100;

function historyList() {
  const from = hRange === 'custom' ? hFrom : hRange === 'all' ? '' : addDays(today(), 1 - Number(hRange));
  const to = hRange === 'custom' ? hTo : '';
  const q = hQuery.toLowerCase();
  return timeline().filter(r => (!hType || r.type === hType)
    && (!from || (r.date && r.date >= from)) && (!to || (r.date && r.date <= to))
    && (!q || `${r.title} ${T(r.type)}`.toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date));
}
const canUndo = r => r.gone ? r.type === 'Task' && !!r.data : ['Task', 'Routine', 'Habit', 'Goal', 'Skill', 'Hobby', 'Focus'].includes(r.type);

function historyResults() {
  const list = historyList();
  if (!list.length) return card('', empty('🕘', T('Nothing found for this filter.')));
  const perDay = {};
  list.forEach(r => perDay[r.date] = (perDay[r.date] || 0) + 1);
  let day = null;
  return html`<p class="muted small">${list.length} ${T('records')} · ${Object.keys(perDay).filter(Boolean).length} ${T('days')}</p>
    ${card('', html`<ul class="list">${list.slice(0, hShown).map((r, i) => {
      const head = r.date !== day; day = r.date;
      return html`${head ? html`<li class="day-head"><b>${r.date ? fmtDay(r.date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : T('No date')} · ${perDay[r.date]}</b></li>` : ''}
        <li><div class="grow"><b>${r.title}</b><small>${T(r.type)}${r.gone ? ` · ${T('deleted item')}` : ''}</small></div>
        ${canUndo(r) ? btn(r.gone ? T('Restore') : T('Undo'), 'undo', { arg: i }) : ''}</li>`;
    })}</ul>`)}
    ${list.length > hShown ? btn(T('Show more'), 'more-history') : ''}`;
}
const redrawHistory = () => { document.getElementById('results').innerHTML = part(historyResults()); };

function undoRecord(r) {
  if (r.gone) {
    S.tasks.unshift({ ...r.data, completed: false, doneAt: undefined, nextId: undefined });
    S.history = S.history.filter(h => !(h.ref === r.ref && h.type === 'Task'));
    return;
  }
  const by = key => S[key].find(x => x.id === r.ref);
  if (r.type === 'Task') setTaskDone(by('tasks'), false);
  if (r.type === 'Routine') S.fixedDone[r.date] = S.fixedDone[r.date].filter(id => id !== r.ref);
  if (r.type === 'Habit') delete by('habits').completions[r.date];
  if (r.type === 'Hobby') { const h = by('hobbies'); h.days = h.days.filter(d => d !== r.date); }
  if (r.type === 'Skill') { const s = by('skills'); s.log = s.log.filter(e => e.id !== r.sub); s.hours = sum(s.log, e => e.h); }
  if (r.type === 'Focus') S.focus = S.focus.filter(f => f.id !== r.ref);
  if (r.type === 'Goal') {
    const g = by('goals');
    delete g.log[r.date];
    const earlier = Object.keys(g.log).filter(d => d < r.date).sort().pop();
    g.progress = earlier ? g.log[earlier] : g.prev?.[r.date] ?? 0;
  }
}

PAGES.history = {
  title: 'History',
  render() {
    const types = [...new Set(timeline().map(r => r.type))];
    return html`
      ${tabs([['1', T('Today')], ['7', T('7 days')], ['30', T('30 days')], ['all', T('All time')], ['custom', T('Choose dates')]], hRange, 'range')}
      ${hRange === 'custom' ? html`<div class="row wrap"><label class="small">${T('From')} <input type="date" value="${hFrom}" data-change="from"></label><label class="small">${T('To')} <input type="date" value="${hTo}" data-change="to"></label></div>` : ''}
      <div class="row wrap"><input type="search" class="grow" data-input="history-search" value="${hQuery}" placeholder="${T('Search history')}" aria-label="${T('Search history')}">
        <select data-change="history-type" aria-label="${T('Type')}"><option value="">${T('All')}</option>${types.map(t => html`<option value="${t}" ${t === hType ? 'selected' : ''}>${T(t)}</option>`)}</select>
        ${btn(T('Export (CSV)'), 'history-csv')}</div>
      <div id="results">${historyResults()}</div>`;
  },
  actions: {
    range(el) { hRange = el.dataset.arg; hShown = 100; render(); },
    'more-history'() { hShown += 100; redrawHistory(); },
    undo(el) {
      const r = historyList()[el.dataset.arg];
      if (!r.gone && ['Skill', 'Focus'].includes(r.type) && !confirm(T('Delete this entry?'))) return;
      undoRecord(r); save(); render(); toast(T('Restored'), 'ok');
    },
    'history-csv'() {
      const rows = historyList().map(r => [r.date, T(r.type), r.title]);
      if (!rows.length) return toast(T('Nothing to export yet'), 'error');
      download(`sadhana-history-${today()}.csv`, Backup.csv([[T('Date'), T('Type'), T('Title')], ...rows]), 'text/csv');
    }
  },
  inputs: { 'history-search'(el) { hQuery = el.value; hShown = 100; redrawHistory(); } },
  changes: {
    'history-type'(el) { hType = el.value; render(); },
    from(el) { hFrom = el.value; render(); },
    to(el) { hTo = el.value; render(); }
  }
};
