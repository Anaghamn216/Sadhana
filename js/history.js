// History: every dated activity in the app. Completions are kept even if the item is deleted later.
Object.assign(I18N.en, { nav_history: 'History', title_history: 'Activity History' });
Object.assign(I18N.kn, { nav_history: 'ಇತಿಹಾಸ', title_history: 'ಚಟುವಟಿಕೆ ಇತಿಹಾಸ' });
NAV_ITEMS.splice(NAV_ITEMS.length - 1, 0, { id: 'history', key: 'history', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' });

const HTABS = [['all','All','ಎಲ್ಲಾ'],['task','Tasks','ಕೆಲಸಗಳು'],['routine','Routines','ದಿನಚರಿ'],['habit','Habits','ಅಭ್ಯಾಸ'],['goal','Goals','ಗುರಿ'],['skill','Skills','ಕೌಶಲ'],['hobby','Hobbies','ಹವ್ಯಾಸ'],['journal','Journal','ದಿನಚರಿ ಬರಹ'],['thought','Thoughts','ಆಲೋಚನೆ'],['coach','Coach','ಕೋಚ್'],['library','Library','ಲೈಬ್ರರಿ'],['wellness','Wellness','ಆರೋಗ್ಯ']];
// Only these survive deletion of their source; private writing is removed when you delete it
const KEPT = ['task','routine','habit','skill','goal','hobby'];

// Items saved before this update have no date
state.coachMessages.forEach(m => m.date ??= '');
state.library.forEach(n => n.date ??= '');
state.tasks.forEach(x => { if (x.completed) x.doneAt ??= x.dueDate || ''; });
state.goals.forEach(g => g.seen ??= g.progress);

function collect() {
  const out = [];
  const add = (type, pid, date, title, ref = '') => out.push({ key: [type, pid, date, ref].join('|'), type, pid, date, title, ref });
  state.tasks.forEach(x => { if (x.completed) { add('task', x.id, x.doneAt, x.title); out.at(-1).data = { ...x }; } });
  Object.entries(state.fixedDone || {}).forEach(([d, ids]) => ids.forEach(id => { const f = state.fixed.find(x => x.id === id); if (f) add('routine', id, d, `${f.time} ${f.title}`); }));
  state.habits.forEach(h => Object.entries(h.completions || {}).forEach(([d, v]) => v && add('habit', h.id, d, h.name)));
  state.goals.forEach(g => Object.entries(g.log || {}).forEach(([d, p]) => add('goal', g.id, d, `${g.title}: ${p}%`)));
  state.skills.forEach(s => (s.log || []).forEach(e => add('skill', s.id, e.date, `${s.name}: ${+e.h.toFixed(2)}h ${e.note || ''}`, e.id)));
  state.hobbies.forEach(h => (h.days || []).forEach(d => add('hobby', h.id, d, h.name)));
  state.journal.forEach(j => add('journal', j.id, j.date, `${j.type} (${j.mood}): ${j.content}`));
  state.thoughts.forEach(x => add('thought', x.id, x.date, x.thought));
  state.coachMessages.forEach((m, i) => m.role === 'user' && add('coach', 'chat', m.date, m.text, i));
  state.library.forEach(n => add('library', n.id, n.date, n.title));
  Object.entries(state.moodLog || {}).forEach(([d, m]) => add('wellness', 'mood', d, `Mood: ${m}`, 'mood'));
  Object.entries(state.wellness || {}).forEach(([d, w]) => (w.water || w.exercise) && add('wellness', 'body', d, `Water ${w.water}/8, exercise ${w.exercise} min, sleep ${w.sleep}h`));
  return out;
}

function syncHistory() {
  state.tasks.forEach(x => { if (!x.completed) delete x.doneAt; else x.doneAt ??= TODAY(); });
  state.goals.forEach(g => {
    if (g.seen !== undefined && g.seen !== g.progress) { g.prev ??= {}; g.prev[TODAY()] ??= g.seen; (g.log ||= {})[TODAY()] = g.progress; }
    g.seen = g.progress;
  });
  state.coachMessages.forEach(m => m.date ??= TODAY());
  state.library.forEach(n => n.date ??= TODAY());
  const live = collect(), keys = new Set(live.map(e => e.key));
  const exists = new Set([...state.tasks, ...(state.fixed || []), ...state.habits, ...state.goals, ...state.skills, ...state.hobbies].map(x => x.id));
  // Missing but source still exists = undone. Source gone = keep the record.
  const old = (state.history || []).filter(e => !keys.has(e.key) && KEPT.includes(e.type) && !exists.has(e.pid));
  state.history = [...live, ...old.map(e => ({ ...e, gone: true }))];
}
const baseSave = saveState;
saveState = () => { syncHistory(); baseSave(); };

function undoEntry(e) {
  const task = state.tasks.find(x => x.id === e.pid);
  if (e.type === 'task') {
    if (task) task.completed = false;
    else { state.tasks.unshift({ ...e.data, completed: false, doneAt: undefined }); state.history = state.history.filter(x => x !== e); }
  }
  if (e.type === 'routine') state.fixedDone[e.date] = state.fixedDone[e.date].filter(id => id !== e.pid);
  if (e.type === 'habit') delete state.habits.find(h => h.id === e.pid).completions[e.date];
  if (e.type === 'hobby') { const h = state.hobbies.find(x => x.id === e.pid); h.days = h.days.filter(d => d !== e.date); }
  if (e.type === 'skill') { const s = state.skills.find(x => x.id === e.pid); s.log = s.log.filter(x => x.id !== e.ref); s.hours = s.log.reduce((a, x) => a + x.h, 0); }
  if (e.type === 'goal') { const g = state.goals.find(x => x.id === e.pid); g.progress = g.seen = g.prev[e.date]; delete g.log[e.date]; delete g.prev[e.date]; }
}

let hTab = 'all', hShown = 100;
function renderHistory(c) {
  syncHistory();
  const kn = state.settings.lang === 'kn';
  const list = state.history.filter(e => hTab === 'all' || e.type === hTab).sort((a, b) => b.date.localeCompare(a.date));
  const canUndo = e => e.type === 'task' || (!e.gone && ['routine','habit','goal','skill','hobby'].includes(e.type));
  let day = null;
  c.innerHTML = `<div class="space-y-3">
    <div class="flex flex-wrap gap-2">${HTABS.map(([id, en, k]) => `<button data-ht2="${id}" class="px-3 py-2 rounded-xl text-xs border border-sage-200 dark:border-slate-700 ${hTab === id ? 'bg-sage-500 text-white' : ''}">${kn ? k : en}</button>`).join('')}</div>
    <p class="text-xs text-slate-500">${list.length} ${L('records','ದಾಖಲೆಗಳು')}</p>
    ${list.slice(0, hShown).map((e, i) => {
      const head = e.date === day ? '' : `<h3 class="font-semibold text-sm">${(day = e.date) || L('No date','ದಿನಾಂಕವಿಲ್ಲ')}</h3>`;
      return `${head}<div class="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-calm-darkcard border border-sage-200/60 dark:border-sage-700/30">
        <div class="flex-1 min-w-0"><div class="text-sm">${escapeHtml(e.title)}</div><div class="text-xs text-slate-500">${HTABS.find(x => x[0] === e.type)[kn ? 2 : 1]}${e.gone ? ' · ' + L('deleted item','ಅಳಿಸಿದ್ದು') : ''}</div></div>
        ${canUndo(e) ? `<button data-undo="${i}" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 text-xs">${e.type === 'skill' ? L('Remove','ತೆಗೆ') : L('Undo','ರದ್ದು')}</button>` : ''}</div>`;
    }).join('')}
    ${list.length > hShown ? `<button id="h-more" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm">${L('Show more','ಇನ್ನಷ್ಟು')}</button>` : ''}
  </div>`;
  c.querySelectorAll('[data-ht2]').forEach(b => b.onclick = () => { hTab = b.dataset.ht2; hShown = 100; renderHistory(c); });
  c.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => {
    const e = list[b.dataset.undo];
    if (e.type === 'skill' && !confirm(L('Remove these hours?','ಈ ಗಂಟೆಗಳನ್ನು ತೆಗೆಯಬೇಕೆ?'))) return;
    undoEntry(e); saveState(); renderHistory(c); toast(L('Restored','ಮರಳಿ ತರಲಾಗಿದೆ'), 'success');
  });
  const more = c.querySelector('#h-more'); if (more) more.onclick = () => { hShown += 100; renderHistory(c); };
}

// Hobbies need a way to record that you did one
const baseHobbies = renderHobbies;
renderHobbies = c => {
  baseHobbies(c);
  c.insertAdjacentHTML('beforeend', `<div class="flex flex-wrap gap-2 mt-4">${state.hobbies.map(h => `<button data-did="${h.id}" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 text-xs">${h.days?.includes(TODAY()) ? '✓' : '+'} ${L('Did today','ಇಂದು ಮಾಡಿದೆ')}: ${escapeHtml(h.name)}</button>`).join('')}</div>`);
  c.querySelectorAll('[data-did]').forEach(b => b.onclick = () => { const h = state.hobbies.find(x => x.id === b.dataset.did); h.days ||= []; if (!h.days.includes(TODAY())) h.days.push(TODAY()); saveState(); renderHobbies(c); });
};
saveState();
