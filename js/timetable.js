// Time table: fixed daily blocks + date-wise variable tasks
Object.assign(I18N.en, { nav_timetable: 'Time Table', title_timetable: 'Daily Time Table' });
Object.assign(I18N.kn, { nav_timetable: 'ವೇಳಾಪಟ್ಟಿ', title_timetable: 'ದೈನಂದಿನ ವೇಳಾಪಟ್ಟಿ' });
const L = (en, kn) => state.settings.lang === 'kn' ? kn : en;
state.fixed ||= [['06:00','Wake up, water, stretch'],['07:00','Exercise / walk'],['09:30','Deep work on main goal'],['18:00','Skill practice'],['21:30','Journal and plan tomorrow']]
  .map(([time, title]) => ({ id: UID(), time, title, days: [0,1,2,3,4,5,6] }));
state.fixedDone ||= {};
let ttDate = TODAY();

function dayPlan(date = TODAY()) {
  const wd = new Date(date + 'T00:00').getDay(), done = state.fixedDone[date] || [];
  const fixed = state.fixed.filter(f => f.days.includes(wd)).map(f => ({ ...f, fixed: true, done: done.includes(f.id) }));
  const vari = state.tasks.filter(x => x.dueDate === date || (date === TODAY() && !x.completed && (!x.dueDate || x.dueDate < date)))
    .map(x => ({ id: x.id, time: x.dueTime || '', title: x.title, done: x.completed }));
  return [...fixed, ...vari].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
const dayScore = d => { const p = dayPlan(d); return p.length ? Math.round(p.filter(x => x.done).length / p.length * 100) : 0; };
const nowHM = () => new Date().toTimeString().slice(0, 5);
const nextBlock = () => { const p = dayPlan().filter(x => !x.done); return p.find(x => x.time >= nowHM()) || p[0]; };

function renderTimetable(c) {
  const card = 'bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30';
  const inp = 'px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
  const week = [6,5,4,3,2,1,0].map(i => { const d = new Date(); d.setDate(d.getDate() - i); return DKEY(d); });
  const plan = dayPlan(ttDate);
  c.innerHTML = `<div class="space-y-4">
    <div class="${card} flex flex-wrap items-center justify-between gap-3">
      <input type="date" id="tt-date" value="${ttDate}" class="${inp}">
      <strong>${dayScore(ttDate)}% ${L('done','ಪೂರ್ಣ')}</strong>
      <div class="flex items-end gap-1 h-10" aria-label="7 day scores">${week.map(d => `<span title="${d}: ${dayScore(d)}%" class="w-3 rounded bg-sage-400" style="height:${Math.max(6, dayScore(d))}%"></span>`).join('')}</div>
      <button id="tt-cal" class="${inp}">📅 ${L('Alarms when app is closed','ಆ್ಯಪ್ ಮುಚ್ಚಿದಾಗಲೂ ಜ್ಞಾಪನೆ')}</button>
      <button id="tt-remind" class="${inp}">🔔 ${L('Reminders','ಜ್ಞಾಪನೆ')}</button>
    </div>
    <form id="tt-add" class="${card} flex flex-wrap gap-2">
      <input type="time" name="time" required class="${inp}">
      <input name="title" required placeholder="${L('Task or routine','ಕೆಲಸ ಅಥವಾ ದಿನಚರಿ')}" class="${inp} flex-1 min-w-0">
      <select name="kind" class="${inp}"><option value="var">${L('This date only','ಈ ದಿನ ಮಾತ್ರ')}</option><option value="all">${L('Fixed: every day','ಸ್ಥಿರ: ಪ್ರತಿದಿನ')}</option><option value="week">${L('Fixed: Mon–Sat','ಸ್ಥಿರ: ಸೋಮ–ಶನಿ')}</option></select>
      <button class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-semibold">${L('Add','ಸೇರಿಸಿ')}</button>
    </form>
    ${plan.filter(x => !x.done).map(x => `<div class="${card} flex items-center gap-3">
      <input type="checkbox" data-c="${x.id}" ${x.done ? 'checked' : ''} class="w-5 h-5 accent-sage-500">
      <span class="w-12 text-sm font-semibold">${x.time || '--'}</span>
      <span class="flex-1 min-w-0 text-sm ${x.done ? 'line-through opacity-50' : ''}">${escapeHtml(x.title)}</span>
      <span class="text-xs text-slate-500">${x.fixed ? L('Fixed','ಸ್ಥಿರ') : L('Variable','ಬದಲಾಗುವ')}</span>
      <button data-x="${x.id}" aria-label="Delete" class="text-rose-500 px-2">✕</button></div>`).join('') || (plan.length ? `<p class="text-sm text-slate-500">${L('All done. See History.','ಎಲ್ಲಾ ಮುಗಿದಿದೆ. ಇತಿಹಾಸ ನೋಡಿ.')}</p>` : `<p class="text-sm text-slate-500">${L('Nothing planned. Add your first block above.','ಯೋಜನೆ ಇಲ್ಲ. ಮೇಲೆ ಸೇರಿಸಿ.')}</p>`)}
  </div>`;
  const redraw = () => { saveState(); renderTimetable(c); };
  c.querySelector('#tt-date').onchange = e => { ttDate = e.target.value || TODAY(); renderTimetable(c); };
  c.querySelector('#tt-cal').onclick = exportCalendar;
  c.querySelector('#tt-remind').onclick = async () => {
    if (!('Notification' in window)) return toast('Not supported in this browser', 'error');
    const ok = await Notification.requestPermission() === 'granted';
    toast(ok ? L('Reminders on while the app is open','ಆ್ಯಪ್ ತೆರೆದಿರುವಾಗ ಜ್ಞಾಪನೆ ಬರುತ್ತದೆ') : 'Permission denied', ok ? 'success' : 'error');
  };
  c.querySelector('#tt-add').onsubmit = e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const title = f.title.trim(); if (!title) return;
    if (f.kind === 'var') state.tasks.push({ id: UID(), title, description: '', category: 'SHOULD DO', priority: 'Medium', dueDate: ttDate, dueTime: f.time, duration: 30, completed: false });
    else state.fixed.push({ id: UID(), time: f.time, title, days: f.kind === 'all' ? [0,1,2,3,4,5,6] : [1,2,3,4,5,6] });
    redraw();
  };
  c.querySelectorAll('[data-c]').forEach(b => b.onchange = () => {
    const task = state.tasks.find(x => x.id === b.dataset.c);
    if (task) task.completed = b.checked;
    else { const set = new Set(state.fixedDone[ttDate]); b.checked ? set.add(b.dataset.c) : set.delete(b.dataset.c); state.fixedDone[ttDate] = [...set]; }
    redraw();
  });
  c.querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
    if (!confirm(L('Delete this item?','ಇದನ್ನು ಅಳಿಸಬೇಕೆ?'))) return;
    state.tasks = state.tasks.filter(x => x.id !== b.dataset.x); state.fixed = state.fixed.filter(x => x.id !== b.dataset.x); redraw();
  });
}
let lastReminder = '';
setInterval(() => {
  if (window.Notification?.permission !== 'granted') return;
  const key = TODAY() + nowHM(); if (key === lastReminder) return; lastReminder = key;
  dayPlan().filter(x => !x.done && x.time === nowHM()).forEach(x => notify(x.title));
}, 20000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
async function notify(body) {
  const opts = { body, icon: 'icons/icon-192.png' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    reg ? await reg.showNotification('Sadhana', opts) : new Notification('Sadhana', opts);
  } catch { toast(body); }
}
// Calendar file: the phone's calendar rings even when this app is closed
function exportCalendar() {
  const D = ['SU','MO','TU','WE','TH','FR','SA'];
  const stamp = (d, time) => DKEY(d).replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
  const esc = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
  const event = (id, start, title, rule) => ['BEGIN:VEVENT', `UID:${id}@mylifeos`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${start}`, 'DURATION:PT30M', ...(rule ? [rule] : []), `SUMMARY:${esc(title)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  const events = [];
  state.fixed.filter(f => f.time && f.days.length).forEach(f => {
    const d = new Date(); while (!f.days.includes(d.getDay())) d.setDate(d.getDate() + 1);
    events.push(...event(f.id, stamp(d, f.time), f.title, 'RRULE:FREQ=WEEKLY;BYDAY=' + f.days.map(n => D[n]).join(',')));
  });
  state.tasks.filter(x => !x.completed && x.dueTime && x.dueDate >= TODAY()).forEach(x => events.push(...event(x.id, stamp(new Date(x.dueDate + 'T00:00'), x.dueTime), x.title)));
  if (!events.length) return toast(L('Add a timed task first', 'ಮೊದಲು ಸಮಯವಿರುವ ಕೆಲಸ ಸೇರಿಸಿ'), 'error');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MyLifeOS//EN', ...events, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }));
  a.download = 'my-life-os-reminders.ics'; a.click();
  toast(L('Open the downloaded file to add it to your calendar', 'ಡೌನ್‌ಲೋಡ್ ಆದ ಫೈಲ್ ತೆರೆದು ಕ್ಯಾಲೆಂಡರ್‌ಗೆ ಸೇರಿಸಿ'), 'success');
}
