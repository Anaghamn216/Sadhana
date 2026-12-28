'use strict';
let dayDate = today(), monthOffset = 0;

function monthGrid() {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + monthOffset);
  const y = base.getFullYear(), m = base.getMonth(), count = new Date(y, m + 1, 0).getDate(), lead = (base.getDay() + 6) % 7;
  const names = lastDays(7, addDays(weekStart(), 6)).map(d => fmtDay(d, { weekday: 'narrow' }));
  return html`<div class="row between">${btn('‹', 'month', { arg: -1, kind: 'icon-btn', label: T('Previous month') })}<b>${base.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</b>${btn('›', 'month', { arg: 1, kind: 'icon-btn', label: T('Next month') })}</div>
    <div class="month">${names.map(n => html`<span>${n}</span>`)}${Array.from({ length: lead }, () => html`<span></span>`)}${Array.from({ length: count }, (_, i) => {
      const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`, n = S.tasks.filter(t => t.dueDate === k && !t.completed).length;
      return html`<button type="button" class="${k === dayDate ? 'on' : ''} ${k === today() ? 'now' : ''}" data-act="pick-day" data-arg="${k}" aria-label="${fmtDay(k)}${n ? `, ${n}` : ''}">${i + 1}${n ? html`<i></i>` : ''}</button>`;
    })}</div>`;
}

PAGES.day = {
  title: 'My Day',
  render() {
    const plan = dayPlan(dayDate), week = lastDays(7);
    const total = sum(plan.filter(x => !x.done && !x.fixed), x => x.mins), w = getWellness(dayDate);
    const limit = { recovery: 180, balanced: 360, focus: 480 }[S.settings.mode];
    return html`
      <div class="row between wrap">
        <input type="date" data-change="day-date" value="${dayDate}" aria-label="${T('Date')}">
        ${tabs([['recovery', T('Recovery')], ['balanced', T('Balanced')], ['focus', T('Focus mode')]], S.settings.mode, 'mode')}
      </div>
      ${total > limit ? html`<p class="notice">${T('This is a full day. Consider moving a task to another day.')}</p>` : ''}
      <div class="cols wide-left">
        <div>
          ${card(`${fmtDay(dayDate, { weekday: 'long', day: 'numeric', month: 'short' })} · ${dayScore(dayDate)}% ${T('done')}`, html`${bar(dayScore(dayDate))}
            ${plan.length ? html`<ul class="list timeline">${plan.map(x => html`<li class="${x.done ? 'done' : ''}">
              ${check(x.fixed ? 'block-done' : 'task-done', x.id, x.done, x.title)}<time>${x.time || '—'}</time>
              <div class="grow"><b>${x.title}</b><small>${x.fixed ? T('Routine') : `${x.mins} ${T('minutes')}`}</small></div>
              ${x.fixed ? xbtn('del-block', x.id) : btn('✎', 'edit-task', { id: x.id, kind: 'icon-btn', label: T('Edit') })}</li>`)}</ul>`
              : empty('🗓️', T('Nothing planned for this day.'))}
            <p class="row wrap">${btn('+ ' + T('Task'), 'day-task', { kind: 'primary' })}${btn('+ ' + T('Routine block'), 'new-block')}${btn(T('Auto-schedule'), 'auto')}${btn('☕ ' + T('Add a break'), 'break')}</p>`)}
          ${card(T('Reflect'), html`<p class="row wrap">${btn('🌅 ' + T('Morning planning'), 'write', { arg: 'Morning' })}${btn('🌙 ' + T('Evening review'), 'write', { arg: 'Evening' })}</p>`)}
        </div>
        <div>
          ${card(T('Calendar'), monthGrid())}
          ${card(T('Energy'), html`<div class="chips">${[1, 2, 3, 4, 5].map(n => html`<button type="button" class="chip ${w.energy === n ? 'on' : ''}" aria-pressed="${w.energy === n}" data-act="energy" data-arg="${n}">${['🪫', '😕', '😐', '🙂', '⚡'][n - 1]} ${n}</button>`)}</div>`)}
          ${card(T('Last 7 days'), chart(week.map(d => ({ label: fmtDay(d, { weekday: 'narrow' }), value: dayScore(d) })), 100, '%'))}
          ${card(T('Reminders'), html`<p class="muted small">${T('Notifications work only while the app is open. For alarms when it is closed, add the calendar file to your phone calendar.')}</p>
            <p class="row wrap">${btn('🔔 ' + T('Enable notifications'), 'notify')}${btn('📅 ' + T('Calendar file'), 'ics')}</p>`)}
        </div>
      </div>`;
  },
  actions: {
    mode(el) { S.settings.mode = el.dataset.arg; save(); render(); },
    month(el) { monthOffset += Number(el.dataset.arg); render(); },
    'pick-day'(el) { dayDate = el.dataset.arg; render(); },
    energy(el) { setWellness({ energy: Number(el.dataset.arg) }, dayDate); save(); render(); },
    'day-task'() { taskForm(null, { dueDate: dayDate }); },
    'new-block'() {
      editForm(T('Routine block'), [
        { name: 'title', label: T('Title'), required: true },
        { name: 'time', label: T('Time'), type: 'time', value: '07:00', required: true },
        { name: 'repeat', label: T('Repeats'), type: 'select', options: [['all', T('Every day')], ['week', T('Monday to Saturday')], ['wd', T('Weekdays')]] }
      ], v => { S.fixed.push({ id: uid(), title: v.title, time: v.time, days: { all: [0, 1, 2, 3, 4, 5, 6], week: [1, 2, 3, 4, 5, 6], wd: [1, 2, 3, 4, 5] }[v.repeat] }); });
    },
    'del-block'(el) { if (!confirm(T('Delete this routine from every day?'))) return; archive(el.dataset.id); S.fixed = S.fixed.filter(f => f.id !== el.dataset.id); save(); render(); },
    auto() {
      if (dayDate < today()) return toast(T('Pick today or a future date'), 'error');
      const list = openTasks().filter(t => t.dueDate === dayDate && !t.dueTime).sort(byUrgency);
      if (!list.length) return toast(T('No untimed tasks to schedule'));
      let n = 0;
      for (const t of list) { const slot = freeSlot(dayDate, Number(t.duration) || 30); if (slot !== null) { t.dueTime = toHM(slot); n++; } }
      save(); render(); toast(T('{n} tasks scheduled', { n }), 'ok');
    },
    break() {
      const slot = freeSlot(dayDate, 15);
      if (slot === null) return toast(T('No free time left on this day'), 'error');
      S.tasks.push(newTask({ title: T('Break'), dueDate: dayDate, dueTime: toHM(slot), duration: 15, category: 'OPTIONAL', priority: 'Low' })); save(); render();
    },
    write(el) { journalForm(el.dataset.arg); },
    async notify() {
      if (!('Notification' in window)) return toast(T('Notifications are not supported here'), 'error');
      const ok = await Notification.requestPermission() === 'granted';
      toast(ok ? T('Notifications are on while the app is open') : T('Permission was not given'), ok ? 'ok' : 'error');
    },
    ics() { exportCalendar(); }
  },
  changes: {
    'day-date'(el) { dayDate = el.value || today(); render(); },
    'block-done'(el) {
      const set = new Set(S.fixedDone[dayDate]);
      el.checked ? set.add(el.dataset.id) : set.delete(el.dataset.id);
      S.fixedDone[dayDate] = [...set]; save(); render();
    }
  }
};

function exportCalendar() {
  const names = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const at = (day, time) => day.replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
  const text = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const event = (id, start, title, rule) => ['BEGIN:VEVENT', `UID:${id}@sadhana`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT30M', ...(rule ? [rule] : []), `SUMMARY:${text(title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  const events = [];
  S.fixed.filter(f => f.time && f.days.length).forEach(f => {
    let d = today(); while (!f.days.includes(parseDay(d).getDay())) d = addDays(d, 1);
    events.push(...event(f.id, at(d, f.time), f.title, 'RRULE:FREQ=WEEKLY;BYDAY=' + f.days.map(n => names[n]).join(',')));
  });
  openTasks().filter(t => t.dueTime && t.dueDate >= today()).forEach(t => events.push(...event(t.id, at(t.dueDate, t.dueTime), t.title)));
  if (!events.length) return toast(T('Add a task with a time first'), 'error');
  download('sadhana-reminders.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sadhana//EN', ...events, 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
  toast(T('Open the downloaded file to add it to your calendar'), 'ok');
}
