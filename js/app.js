'use strict';
const NAV = [['home', 'Home', 'home'], ['day', 'My Day', 'day'], ['mind', 'Mind', 'mind'], ['tasks', 'Tasks', 'tasks'], ['habits', 'Habits', 'habits'], ['goals', 'Goals', 'goals'], ['journal', 'Journal', 'journal'], ['focus', 'Focus', 'focus'], ['coach', 'Coach', 'coach'], ['history', 'History', 'history'], ['insights', 'Insights', 'insights'], ['more', 'More', 'more']];
const MOBILE = ['home', 'day', 'tasks', 'mind', 'more'];
const currentRoute = () => { const r = location.hash.slice(2); return PAGES[r] ? r : 'home'; };
const go = id => { if (currentRoute() === id) render(); else location.hash = '#/' + id; };

/* Language, theme and navigation. */
function applyChrome() {
  document.documentElement.lang = lang();
  document.documentElement.dataset.theme = S.settings.theme;
  document.querySelector('meta[name="theme-color"]').content = S.settings.theme === 'dark' ? '#0f1714' : '#f6f8f5';
  const route = currentRoute();
  const link = ([id, name, ic]) => html`<a href="#/${id}" class="${id === route ? 'on' : ''}" ${id === route ? raw('aria-current="page"') : ''}>${icon(ic)}<span>${T(name)}</span></a>`;
  document.getElementById('side-nav').innerHTML = part(NAV.map(link));
  const inBar = MOBILE.includes(route) ? route : 'more';
  document.getElementById('bottom-nav').innerHTML = part(NAV.filter(n => MOBILE.includes(n[0])).map(([id, name, ic]) => html`<a href="#/${id}" class="${id === inBar ? 'on' : ''}">${icon(ic)}<span>${T(name)}</span></a>`));
  document.getElementById('bottom-nav').insertAdjacentHTML('beforeend', part(html`<button type="button" id="nav-lock" aria-label="${T('Lock app')}">${raw(document.querySelector('#lock-btn svg').outerHTML)}<span>${T('Lock')}</span></button>`));
  document.getElementById('page-title').textContent = T(PAGES[route].title);
  document.title = `${T(PAGES[route].title)} · Sadhana ಸಾಧನಾ`;
  document.getElementById('lang-btn').textContent = lang() === 'kn' ? 'EN' : 'ಕನ್ನಡ';
  document.getElementById('add-label').textContent = T('Quick add');
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = T(el.dataset.t));
  document.querySelectorAll('[data-t-label]').forEach(el => el.setAttribute('aria-label', T(el.dataset.tLabel)));
}

function render() {
  const route = currentRoute(), page = PAGES[route], main = document.getElementById('main');
  const open = new Set([...main.querySelectorAll('details[open][data-key]')].map(d => d.dataset.key));
  applyChrome();
  try {
    main.innerHTML = part(page.render());
    main.querySelectorAll('details[data-key]').forEach(d => d.open = open.has(d.dataset.key));
    page.after?.();
  } catch (error) {
    console.error(error);
    main.innerHTML = part(card(T('Something went wrong'), html`<p>${T('Your data is safe. Go home or download a backup from Settings.')}</p>${btn(T('Home'), 'go', { arg: 'home', kind: 'primary' })}`));
  }
}

/* Actions that work from any page. */
const GLOBAL = {
  actions: {
    go(el) { closeModal(); go(el.dataset.arg); },
    'new-task'() { taskForm(); },
    'edit-task'(el) { taskForm(S.tasks.find(t => t.id === el.dataset.id)); },
    'del-task'(el) { if (!confirm(T('Delete this task?'))) return; archive(el.dataset.id); S.tasks = S.tasks.filter(t => t.id !== el.dataset.id); save(); render(); },
    'del-item'(el) { if (!confirm(T('Delete this entry?'))) return; const key = el.dataset.arg; archive(el.dataset.id); S[key] = S[key].filter(x => x.id !== el.dataset.id); save(); render(); },
    'start-focus'(el) { if (timer) toast(T('A timer is already running')); else focusTask = el.dataset.id || ''; go('focus'); },
    overwhelmed() { overwhelmed(); },
    breathe(el) { breathe(el.dataset.arg); },
    meditate(el) { meditate(Number(el.dataset.arg)); },
    ground() { openModal(T('Grounding'), html`<p>${T('Look around slowly and name:')}</p>${groundingSteps()}`); },
    relax() { openModal(T('Relax the body'), html`<p>${T('Tense each part for 5 seconds, then let go for 10: feet, legs, stomach, hands, shoulders, face. Skip anything that hurts.')}</p>`); },
    detox() { openModal(T('Digital detox'), html`<p>${T('Put your phone in another room for 30 minutes. Choose one offline thing: walk, stretch, read, or talk to someone.')}</p>`); },
    mindful() { openModal(T('Mindfulness'), html`<p>${T('Pick one ordinary thing, like drinking water. Notice its temperature, weight and taste, without doing anything else.')}</p>`); },
    'journal-voice'() { voiceInto(document.querySelector('#modal-body textarea')); },
    'skip-onboard'() { S.settings.onboarded = true; save(); closeModal(); },
    'quick-add'() {
      openModal(T('Quick add'), html`<div class="tiles small-tiles">${[['new-task', '✅', T('Task')], ['qa-dump', '🧠', T('Brain Dump')], ['qa-journal', '📔', T('Journal')], ['qa-mood', '💗', T('Mood')], ['new-habit', '🔁', T('Habit')], ['new-goal', '🎯', T('Goal')]].map(([a, e, n]) => html`<button type="button" class="tile" data-act="${a}"><span aria-hidden="true">${e}</span><b>${n}</b></button>`)}</div>`);
    },
    'qa-dump'() { closeModal(); go('brain'); },
    'qa-journal'() { journalForm(); },
    'qa-mood'() { closeModal(); mindTab = 'checkin'; go('mind'); },
    'new-habit'() { habitForm(); },
    'new-goal'() { goalForm(); }
  },
  changes: {
    'task-done'(el) { const t = S.tasks.find(x => x.id === el.dataset.id); if (t) { setTaskDone(t, el.checked); save(); render(); if (el.checked) toast(T('Well done'), 'ok'); } }
  }
};

const handler = (kind, name) => PAGES[currentRoute()][kind]?.[name] || GLOBAL[kind]?.[name];
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && !lock.open) handler('actions', el.dataset.act)?.(el);
});
document.addEventListener('change', e => { const n = e.target.dataset?.change; if (n) handler('changes', n)?.(e.target); });
document.addEventListener('input', e => { const n = e.target.dataset?.input; if (n) handler('inputs', n)?.(e.target); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const n = e.target.dataset.form;
  if (n) handler('forms', n)?.(formValues(e.target), e.target);
});
document.addEventListener('keydown', e => {
  if (lock.open) {
    if (/^\d$/.test(e.key)) lockKey(e.key);
    else if (e.key === 'Backspace') lockKey('back');
    else if (e.key === 'Enter' && !e.target.closest('button')) tryPin();
    return;
  }
  if (e.key === 'Escape') closeModal();
});
['click', 'keydown', 'touchstart', 'input'].forEach(ev => document.addEventListener(ev, resetIdle, { passive: true }));

async function notify(body) {
  if (window.Notification?.permission !== 'granted') return;
  const options = { body: lock.open ? T('You have a reminder') : body, icon: 'icons/icon-192.png' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification('Sadhana', options); else new Notification('Sadhana', options);
  } catch { toast(body); }
}
/* The app can stay open past midnight: move My Day to the new date. */
let seenToday = today();
function rollDay() {
  const now = today();
  if (now === seenToday) return;
  if (dayDate === seenToday) dayDate = now;
  seenToday = now;
  if (!lock.open && document.getElementById('modal').hidden && !document.activeElement?.matches('input, textarea, select')) render();
}
let lastMinute = '';
function remind() {
  const key = today() + nowHM();
  if (key === lastMinute) return;
  lastMinute = key;
  dayPlan().filter(x => !x.done && x.time === nowHM()).forEach(x => notify(x.title));
  habitsOn().filter(h => h.time === nowHM() && !h.completions[today()]).forEach(h => notify(h.name));
}

window.addEventListener('hashchange', () => { closeModal(); stopBreathing(); render(); window.scrollTo(0, 0); document.getElementById('main').focus({ preventScroll: true }); });
/* Another tab changed the data: reload so this tab does not overwrite it. */
window.addEventListener('storage', e => {
  if (e.key !== STORAGE_KEY) return;
  S = loadState();
  if (!lock.open) { closeModal(); render(); }
});

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('lock').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.key) lockKey(b.dataset.key);
    else if (b.id === 'lock-ok') tryPin();
    else if (b.id === 'lock-forgot') forgotPin();
    else if (b.id === 'lock-cancel') { if (!S.settings.pinEnabled) { S.settings.pinSetupSkipped = true; save(); } hideLock(); render(); }
  });
  document.getElementById('lang-btn').onclick = () => { S.settings.lang = lang() === 'kn' ? 'en' : 'kn'; save(); render(); };
  document.getElementById('theme-btn').onclick = () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; save(); render(); };
  const lockNow = () => { if (S.settings.pinEnabled) { lockVault(); showLock(); } else showLock('create'); };
  document.getElementById('lock-btn').onclick = lockNow;
  document.getElementById('bottom-nav').addEventListener('click', e => { if (e.target.closest('#nav-lock')) lockNow(); });
  document.getElementById('modal-close').onclick = closeModal;
  document.getElementById('modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
  document.getElementById('timer-badge').onclick = () => go('focus');

  render();
  if (S.settings.pinEnabled) showLock();
  else if (!S.settings.onboarded) onboarding();
  if (loadProblem) toast(T('Saved data could not be read. A copy was kept in browser storage.'), 'error');
  setInterval(() => { tickTimer(); remind(); rollDay(); }, 1000);
  /* Ask the browser not to clear our storage, and keep a daily snapshot. */
  navigator.storage?.persist?.().catch(() => {});
  Backup.snapshot();
  document.addEventListener('visibilitychange', () => { if (document.hidden) Backup.snapshot(); });
  tickTimer();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const updating = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) toast(T('App updated. Reopen it to use the new version.'), 'ok'); });
  }
});
