'use strict';
/* The timer is stored as an end time, so it survives page changes, reloads and a sleeping phone. */
const TIMER_KEY = 'sadhana_timer';
const PRESETS = { pomodoro: [25, 5], deep: [50, 10], short: [10, 2] };
let timer = (() => { try { return JSON.parse(localStorage.getItem(TIMER_KEY)); } catch { return null; } })();
let focusPreset = 'pomodoro', focusTask = '';
const saveTimer = () => timer ? localStorage.setItem(TIMER_KEY, JSON.stringify(timer)) : localStorage.removeItem(TIMER_KEY);
const timeLeft = () => !timer ? PRESETS[focusPreset][0] * 60 : Math.max(0, Math.ceil((timer.end ? timer.end - Date.now() : timer.left) / 1000));
const clockText = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

function startTimer(mins, type) {
  const task = S.tasks.find(t => t.id === focusTask);
  timer = { type, mins, end: Date.now() + mins * 60000, left: mins * 60000, taskId: task?.id || '', label: task?.title || '', distractions: 0 };
  saveTimer();
}
function logFocus(mins) {
  if (mins >= 1) S.focus.push({ id: uid(), date: today(), mins, taskId: timer.taskId, label: timer.label, distractions: timer.distractions });
  save();
}
function tickTimer() {
  const badge = document.getElementById('timer-badge');
  if (!timer) { badge.hidden = true; return; }
  const left = timeLeft();
  badge.hidden = false;
  badge.textContent = `${timer.type === 'break' ? '☕' : '⏱'} ${clockText(left)}`;
  const big = document.getElementById('clock');
  if (big) big.textContent = clockText(left);
  if (left > 0 || !timer.end) return;
  const wasBreak = timer.type === 'break';
  if (!wasBreak) logFocus(timer.mins);
  timer = null; saveTimer();
  const msg = wasBreak ? T('Break is over') : T('Focus session complete. Take a short break.');
  toast(msg, 'ok'); notify(msg);
  if (currentRoute() === 'focus' && !lock.open) render();
}

PAGES.focus = {
  title: 'Focus',
  render() {
    const week = lastDays(7), mins = focusMins(), goal = Number(S.settings.focusGoal) || 60;
    const running = timer && timer.end;
    return html`
      ${card('', html`<div class="timer">
        ${timer ? html`<p class="eyebrow">${timer.type === 'break' ? T('Break') : timer.label || T('Focus session')}</p>`
          : tabs([['pomodoro', T('Pomodoro 25/5')], ['deep', T('Deep work 50/10')], ['short', T('Short 10/2')]], focusPreset)}
        <p class="clock" id="clock" role="timer">${clockText(timeLeft())}</p>
        ${timer ? '' : html`<select data-change="focus-task" aria-label="${T('Link a task')}"><option value="">${T('No task linked')}</option>${openTasks().sort(byUrgency).slice(0, 50).map(t => html`<option value="${t.id}" ${t.id === focusTask ? 'selected' : ''}>${t.title}</option>`)}</select>`}
        <p class="row wrap center">
          ${!timer ? html`${btn('▶ ' + T('Start'), 'start', { kind: 'primary' })}${btn('☕ ' + T('Break'), 'rest')}`
            : html`${btn(running ? '⏸ ' + T('Pause') : '▶ ' + T('Resume'), 'pause', { kind: 'primary' })}${btn('✓ ' + T('Finish'), 'finish')}${btn(T('Cancel'), 'cancel')}`}
        </p>
        ${timer && timer.type !== 'break' ? btn(`📱 ${T('I got distracted')} (${timer.distractions})`, 'distract', { kind: 'soft' }) : ''}
      </div>`)}
      <div class="stats">${stat(T('Today'), mins, T('minutes'))}${stat(T('Sessions'), S.focus.filter(f => f.date === today()).length)}${stat(T('Distractions'), sum(S.focus.filter(f => f.date === today()), f => f.distractions))}${stat(T('All time'), (sum(S.focus, f => f.mins) / 60).toFixed(1), T('hours'))}</div>
      ${card(`${T('Daily focus goal')}: ${mins} / ${goal} ${T('minutes')}`, html`${bar(mins / goal * 100)}<p class="row">${btn(T('Change goal'), 'goal')}</p>`)}
      ${card(T('Focus minutes, last 7 days'), chart(week.map(d => ({ label: fmtDay(d, { weekday: 'narrow' }), value: focusMins(d) }))))}`;
  },
  actions: {
    tab(el) { focusPreset = el.dataset.arg; render(); },
    start() { startTimer(PRESETS[focusPreset][0], 'focus'); render(); tickTimer(); },
    rest() { startTimer(PRESETS[focusPreset][1], 'break'); render(); tickTimer(); },
    pause() { if (timer.end) { timer.left = Math.max(0, timer.end - Date.now()); timer.end = 0; } else timer.end = Date.now() + timer.left; saveTimer(); render(); },
    finish() {
      const spent = Math.round((timer.mins * 60 - timeLeft()) / 60);
      if (timer.type !== 'break') { logFocus(spent); toast(spent ? T('Session saved') : T('Under a minute, not saved')); }
      timer = null; saveTimer(); render(); tickTimer();
    },
    cancel() { if (confirm(T('Discard this session?'))) { timer = null; saveTimer(); render(); tickTimer(); } },
    distract() { timer.distractions++; saveTimer(); render(); },
    goal() { editForm(T('Daily focus goal'), [{ name: 'g', label: T('Minutes'), type: 'number', min: 5, max: 900, value: S.settings.focusGoal, required: true }], v => { S.settings.focusGoal = clamp(v.g, 5, 900); }); }
  },
  changes: { 'focus-task'(el) { focusTask = el.value; } }
};
