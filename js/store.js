'use strict';
/* All data lives in localStorage under the same key as version 1, so existing users keep everything. */
const STORAGE_KEY = 'mylifeos_v2_data';
const LIST_KEYS = ['tasks', 'fixed', 'journal', 'thoughts', 'goals', 'skills', 'hobbies', 'habits', 'library', 'coachMessages',
  'history', 'moods', 'decisions', 'focus', 'expenses', 'savings', 'wishes', 'books', 'cards', 'reflections', 'reviews'];
const MAP_KEYS = ['moodLog', 'wellness', 'fixedDone', 'challenges', 'journeys'];

const defaultSettings = () => ({
  theme: 'light', lang: 'en', pinEnabled: false, pinHash: '', pinSalt: '', pinLength: 0, pinSetupSkipped: false, idleMinutes: 5,
  userName: '', onboarded: false, mode: 'balanced', waterGoal: 8, focusGoal: 60, budget: 0, currency: '₹',
  wake: '06:30', bed: '22:30', interests: [], challenges: []
});
const emptyState = () => {
  const s = { v: 3, settings: defaultSettings() };
  LIST_KEYS.forEach(k => s[k] = []);
  MAP_KEYS.forEach(k => s[k] = {});
  return s;
};
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/* Turns any older or imported data into the current shape without dropping fields. */
function migrate(input) {
  const base = emptyState();
  if (!isObj(input)) return base;
  const s = { ...base, ...input, settings: { ...base.settings, ...(isObj(input.settings) ? input.settings : {}) } };
  delete s.settings.aiEndpoint; delete s.settings.aiConsent;
  LIST_KEYS.forEach(k => { s[k] = Array.isArray(s[k]) ? s[k].filter(isObj) : []; if (k !== 'history' && k !== 'coachMessages') s[k].forEach(x => x.id ||= uid()); });
  MAP_KEYS.forEach(k => { if (!isObj(s[k])) s[k] = {}; });
  if (!input.v) {
    s.settings.onboarded = true;
    if (s.settings.userName === 'Friend') s.settings.userName = '';
    Object.entries(s.moodLog).forEach(([date, emotion]) => s.moods.push({ id: uid(), date, time: '', emotion, intensity: 5, trigger: '', note: '' }));
  }
  s.tasks.forEach(t => { t.title = String(t.title || ''); t.subtasks ||= []; t.repeat ||= 'none'; if (t.completed) t.doneAt ??= t.dueDate || ''; });
  s.habits.forEach(h => { h.name = String(h.name || ''); h.completions ||= {}; h.kind ||= 'good'; h.days = Array.isArray(h.days) && h.days.length ? h.days : [0, 1, 2, 3, 4, 5, 6]; });
  s.goals.forEach(g => {
    if (!Array.isArray(g.steps)) g.steps = [];
    if (typeof g.milestones === 'string' && g.milestones && !g.steps.length) g.steps = [{ id: uid(), text: g.milestones, done: false }];
    g.milestones = '';
    g.progress = clamp(g.progress, 0, 100);
  });
  s.skills.forEach(k => { if (!Array.isArray(k.log)) k.log = Number(k.hours) > 0 ? [{ id: uid(), date: '', h: Number(k.hours), note: 'Earlier hours' }] : []; });
  s.hobbies.forEach(h => h.days ||= []);
  /* Old history mirrored live items; only records of deleted items need to be stored. */
  s.history = s.history.filter(h => h.gone);
  s.v = 3;
  return s;
}

let loadProblem = false;
function loadState() {
  let text = null;
  try { text = localStorage.getItem(STORAGE_KEY); } catch { return emptyState(); }
  if (!text) return emptyState();
  try {
    const parsed = JSON.parse(text);
    if (!parsed.v) localStorage.setItem(STORAGE_KEY + '_before_v3', text);
    return migrate(parsed);
  } catch {
    loadProblem = true;
    try { localStorage.setItem(STORAGE_KEY + '_damaged', text); } catch { }
    return emptyState();
  }
}

let S = loadState();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); return true; }
  catch { toast(T('Could not save. Storage may be full. Download a backup.'), 'error'); return false; }
}

/* ---------- queries ---------- */
const openTasks = () => S.tasks.filter(t => !t.completed);
const PRIORITY = { High: 0, Medium: 1, Low: 2 };
const byUrgency = (a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || (PRIORITY[a.priority] ?? 1) - (PRIORITY[b.priority] ?? 1) || (a.dueTime || '99').localeCompare(b.dueTime || '99');
const todayTasks = () => openTasks().filter(t => t.dueDate && t.dueDate <= today()).sort(byUrgency);
const getWellness = (date = today()) => S.wellness[date] || { water: 0, exercise: 0, sleep: 0, steps: 0, energy: 0, food: '' };
const setWellness = (patch, date = today()) => { S.wellness[date] = { ...getWellness(date), ...patch }; };
const habitDue = (h, date) => h.days.includes(parseDay(date).getDay());
const habitsOn = (date = today()) => S.habits.filter(h => habitDue(h, date));
const habitPct = (date = today()) => { const a = habitsOn(date); return a.length ? Math.round(a.filter(h => h.completions[date]).length / a.length * 100) : 0; };
function streak(h) {
  let n = 0, d = today();
  if (!h.completions[d]) d = addDays(d, -1);
  for (let i = 0; i < 3660; i++, d = addDays(d, -1)) {
    if (h.completions[d]) n++;
    else if (habitDue(h, d)) break;
  }
  return n;
}
const focusMins = (date = today()) => sum(S.focus.filter(f => f.date === date), f => f.mins);

/* ---------- activity history ---------- */
function records() {
  const out = [];
  const add = (type, date, title, ref, sub) => out.push({ type, date: date || '', title, ref, ...(sub ? { sub } : {}) });
  S.tasks.filter(t => t.completed).forEach(t => add('Task', t.doneAt, t.title, t.id));
  Object.entries(S.fixedDone).forEach(([d, ids]) => ids.forEach(id => { const f = S.fixed.find(x => x.id === id); if (f) add('Routine', d, `${f.time} ${f.title}`, id); }));
  S.habits.forEach(h => Object.entries(h.completions).forEach(([d, v]) => v && add('Habit', d, h.name, h.id)));
  S.goals.forEach(g => Object.entries(g.log || {}).forEach(([d, p]) => add('Goal', d, `${g.title}: ${p}%`, g.id)));
  S.skills.forEach(s => s.log.forEach(e => add('Skill', e.date, `${s.name}: ${+Number(e.h).toFixed(2)}h ${e.note || ''}`, s.id, e.id)));
  S.hobbies.forEach(h => h.days.forEach(d => add('Hobby', d, h.name, h.id)));
  S.focus.forEach(f => add('Focus', f.date, `${f.mins} min${f.label ? ' · ' + f.label : ''}`, f.id));
  S.journal.forEach(j => add('Journal', j.date, j.private ? '🔒' : `${j.type}: ${String(j.content).slice(0, 80)}`, j.id));
  return out;
}
/* Before deleting an item, keep its achievements (never private writing). */
function archive(ref) {
  const task = S.tasks.find(t => t.id === ref);
  S.history.push(...records().filter(r => r.ref === ref && r.type !== 'Journal').map(r => ({ ...r, gone: true, ...(r.type === 'Task' ? { data: { ...task } } : {}) })));
}
/* Old records used lower-case type names. */
const allRecords = () => [...records(), ...S.history.map(h => ({ ...h, type: h.type ? h.type[0].toUpperCase() + h.type.slice(1) : 'Task' }))];
/* The History screen also lists check-ins and logs that do not earn XP. */
function timeline() {
  const out = allRecords();
  const add = (type, date, title, ref) => out.push({ type, date: date || '', title, ref });
  S.moods.forEach(m => add('Mood', m.date, `${T(m.emotion)} · ${m.intensity}/10`, m.id));
  Object.entries(S.wellness).forEach(([d, w]) => (w.water || w.exercise || w.sleep || w.steps) && add('Wellness', d, `${T('Water')} ${w.water || 0} · ${T('Exercise')} ${w.exercise || 0} · ${T('Sleep')} ${w.sleep || 0}`, d));
  S.thoughts.forEach(x => add('Thought', x.date, x.thought, x.id));
  S.decisions.forEach(x => add('Decision', x.date, x.title, x.id));
  S.expenses.forEach(x => add('Expense', x.date, `${S.settings.currency}${x.amount} · ${T(x.category)}`, x.id));
  return out;
}

/* XP is calculated from real records, so undoing something also removes its XP. */
const XP_VALUE = { Task: 10, Routine: 3, Habit: 5, Goal: 5, Skill: 8, Hobby: 4, Focus: 10, Journal: 8 };
const xp = () => sum(allRecords(), r => XP_VALUE[r.type] || 2) + S.moods.length * 2;
const level = () => { const x = xp(); return { xp: x, level: Math.floor(x / 100) + 1, into: x % 100 }; };

/* ---------- actions used in several places ---------- */
function setTaskDone(task, done) {
  task.completed = done;
  if (!done) {
    delete task.doneAt;
    const next = S.tasks.find(x => x.id === task.nextId);
    if (next && !next.completed) { S.tasks = S.tasks.filter(x => x !== next); delete task.nextId; }
    return;
  }
  task.doneAt = today();
  if (task.repeat && task.repeat !== 'none' && !S.tasks.some(x => x.id === task.nextId)) {
    let d = task.dueDate || today();
    do {
      if (task.repeat === 'daily') d = addDays(d, 1);
      else if (task.repeat === 'weekly') d = addDays(d, 7);
      else if (task.repeat === 'weekdays') { do d = addDays(d, 1); while ([0, 6].includes(parseDay(d).getDay())); }
      else { const p = parseDay(d), day = task.monthDay || p.getDate(); task.monthDay = day; const m = new Date(p.getFullYear(), p.getMonth() + 1, 1); m.setDate(Math.min(day, new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate())); d = dkey(m); }
    } while (d <= today());
    const next = { ...task, id: uid(), completed: false, dueDate: d, subtasks: task.subtasks.map(x => ({ ...x, done: false })) };
    delete next.doneAt; delete next.nextId;
    task.nextId = next.id;
    S.tasks.push(next);
  }
}
const newTask = o => ({ id: uid(), title: '', description: '', category: 'SHOULD DO', priority: 'Medium', dueDate: today(), dueTime: '', duration: 30, completed: false, repeat: 'none', subtasks: [], project: '', goalId: '', ...o });
function setGoalProgress(g, value) { (g.prev ||= {})[today()] ??= g.progress || 0; g.progress = clamp(value, 0, 100); (g.log ||= {})[today()] = g.progress; }

/* Fixed routine blocks plus tasks for one day, in time order. */
function dayPlan(date = today()) {
  const wd = parseDay(date).getDay(), done = S.fixedDone[date] || [];
  const fixed = S.fixed.filter(f => f.days.includes(wd)).map(f => ({ id: f.id, time: f.time, title: f.title, fixed: true, done: done.includes(f.id), mins: 30 }));
  const tasks = S.tasks.filter(x => x.completed ? (x.dueDate === date || x.doneAt === date) : (x.dueDate === date || (date === today() && x.dueDate && x.dueDate < date)))
    .map(x => ({ id: x.id, time: x.dueTime || '', title: x.title, fixed: false, done: x.completed, mins: Number(x.duration) || 30 }));
  return [...fixed, ...tasks].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
const dayScore = d => { const p = dayPlan(d); return p.length ? Math.round(p.filter(x => x.done).length / p.length * 100) : 0; };

/* First free start time (minutes) on a date for a block of the given length. */
function freeSlot(date, mins, taken = []) {
  const busy = [...dayPlan(date).filter(x => x.time).map(x => [toMin(x.time), toMin(x.time) + x.mins]), ...taken];
  let t = toMin(S.settings.wake) + 30;
  if (date === today()) t = Math.max(t, Math.ceil((toMin(nowHM()) + 5) / 15) * 15);
  const end = Math.max(toMin(S.settings.bed) - 30, toMin(S.settings.wake) + 600);
  for (; t + mins <= Math.min(end, 1439); t += 15)
    if (!busy.some(([a, b]) => t < b && t + mins > a)) return t;
  return null;
}
