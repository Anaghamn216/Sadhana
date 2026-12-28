'use strict';
let taskView = 'today', taskQuery = '', taskPriority = '';
const CATEGORIES = ['MUST DO', 'SHOULD DO', 'WANT TO DO', 'SELF-IMPROVEMENT', 'OPTIONAL'];

function taskForm(task, preset = {}) {
  const t = task || newTask(preset);
  editForm(task ? T('Edit task') : T('New task'), [
    { name: 'title', label: T('Title'), value: t.title, required: true, maxlength: 200 },
    { name: 'dueDate', label: T('Due date'), type: 'date', value: t.dueDate, half: true },
    { name: 'dueTime', label: T('Time'), type: 'time', value: t.dueTime, half: true },
    { name: 'priority', label: T('Priority'), type: 'select', options: ['High', 'Medium', 'Low'], value: t.priority, half: true },
    { name: 'duration', label: T('Minutes needed'), type: 'number', min: 5, max: 600, value: t.duration, half: true },
    { name: 'category', label: T('Category'), type: 'select', options: CATEGORIES, value: t.category, half: true },
    { name: 'repeat', label: T('Repeats'), type: 'select', options: [['none', T('Never')], ['daily', T('Every day')], ['weekdays', T('Weekdays')], ['weekly', T('Weekly')], ['monthly', T('Monthly')]], value: t.repeat, half: true },
    { name: 'project', label: T('Project'), value: t.project, half: true },
    { name: 'goalId', label: T('Linked goal'), type: 'select', options: [['', T('None')], ...S.goals.map(g => [g.id, g.title])], value: t.goalId, half: true },
    { name: 'subtasks', label: T('Subtasks (one per line)'), type: 'textarea', value: t.subtasks.map(x => x.text).join('\n') },
    { name: 'description', label: T('Notes'), type: 'textarea', value: t.description }
  ], v => {
    const old = t.subtasks;
    v.subtasks = v.subtasks.split('\n').map(x => x.trim()).filter(Boolean).map(text => old.find(o => o.text === text) || { id: uid(), text, done: false });
    v.duration = clamp(v.duration || 30, 5, 600);
    if (v.repeat !== 'none' && !v.dueDate) v.dueDate = today();
    if (v.dueDate !== t.dueDate) delete t.monthDay;
    Object.assign(t, v);
    if (!task) S.tasks.push(t);
    toast(T('Task saved'), 'ok');
  });
}

function taskRow(t) {
  const late = !t.completed && t.dueDate && t.dueDate < today();
  const goal = S.goals.find(g => g.id === t.goalId);
  const subDone = t.subtasks.filter(x => x.done).length;
  return html`<li class="${t.completed ? 'done' : ''}">
    ${check('task-done', t.id, t.completed, t.title)}
    <div class="grow"><b>${t.title}</b>
      <small><span class="tag ${t.priority}">${T(t.priority || 'Medium')}</span> <span class="${late ? 'late' : ''}">${t.dueDate ? fmtDay(t.dueDate) : T('No date')} ${t.dueTime}</span>
      ${t.repeat !== 'none' ? ' · 🔁' : ''}${t.project ? ` · 📁 ${t.project}` : ''}${goal ? ` · 🎯 ${goal.title}` : ''}</small>
      ${t.description ? html`<small>${t.description}</small>` : ''}
      ${t.subtasks.length ? html`<details data-key="${t.id}"><summary>${T('Subtasks')} ${subDone}/${t.subtasks.length}</summary>${t.subtasks.map(s => html`<label class="row"><input type="checkbox" class="check" data-change="sub-done" data-id="${t.id}" data-sub="${s.id}" ${s.done ? 'checked' : ''}> <span>${s.text}</span></label>`)}</details>` : ''}
    </div>
    ${t.completed ? '' : btn('⏱', 'start-focus', { id: t.id, kind: 'icon-btn', label: T('Start focus') })}
    ${btn('✎', 'edit-task', { id: t.id, kind: 'icon-btn', label: T('Edit') })}${xbtn('del-task', t.id)}
  </li>`;
}

function taskResults() {
  const now = today(), q = taskQuery.toLowerCase();
  const views = {
    today: t => !t.completed && t.dueDate === now,
    overdue: t => !t.completed && t.dueDate && t.dueDate < now,
    upcoming: t => !t.completed && t.dueDate > now,
    anytime: t => !t.completed && !t.dueDate,
    done: t => t.completed
  };
  const list = S.tasks.filter(t => (q ? true : views[taskView](t)) && (!taskPriority || t.priority === taskPriority) && (!q || `${t.title} ${t.description} ${t.project} ${t.category}`.toLowerCase().includes(q)))
    .sort(taskView === 'done' ? (a, b) => String(b.doneAt).localeCompare(String(a.doneAt)) : byUrgency).slice(0, 200);
  return list.length ? html`<ul class="list">${list.map(taskRow)}</ul>` : empty('✅', q ? T('No matching tasks.') : T('No tasks here.'));
}

PAGES.tasks = {
  title: 'Tasks',
  render() {
    const count = f => S.tasks.filter(f).length;
    const done = count(t => t.completed), total = S.tasks.length;
    return html`
      <form class="quick" data-form="quick-task"><input name="title" placeholder="${T('Quick capture, e.g. "Pay bill tomorrow 6pm"')}" aria-label="${T('New task')}" required maxlength="200"><button class="btn primary">${T('Add')}</button></form>
      <div class="row between wrap">${tabs([['today', T('Today')], ['overdue', `${T('Overdue')} (${count(t => !t.completed && t.dueDate && t.dueDate < today())})`], ['upcoming', T('Upcoming')], ['anytime', T('Anytime')], ['done', T('Done')]], taskView)}
      ${btn('+ ' + T('Detailed task'), 'new-task', { kind: 'primary' })}</div>
      <div class="row wrap"><input type="search" class="grow" data-input="task-search" value="${taskQuery}" placeholder="${T('Search all tasks')}" aria-label="${T('Search all tasks')}">
        <select data-change="task-priority" aria-label="${T('Priority')}">${[['', T('All priorities')], ['High', T('High')], ['Medium', T('Medium')], ['Low', T('Low')]].map(([v, l]) => html`<option value="${v}" ${v === taskPriority ? 'selected' : ''}>${l}</option>`)}</select></div>
      ${card('', html`<div id="results">${taskResults()}</div>`)}
      ${card(T('Completion'), html`<p class="muted">${done} / ${total} ${T('tasks completed')}</p>${bar(total ? done / total * 100 : 0)}`)}`;
  },
  actions: {
    tab(el) { taskView = el.dataset.arg; taskQuery = ''; render(); }
  },
  forms: {
    'quick-task'(v) {
      let title = v.title;
      const d = Brain.findDate(title); if (d.match) title = title.replace(d.match, '');
      const tm = Brain.findTime(title); if (tm.match) title = title.replace(tm.match, '');
      title = title.replace(/\s{2,}/g, ' ').trim() || v.title;
      S.tasks.push(newTask({ title, dueDate: d.date || today(), dueTime: tm.time }));
      taskView = d.date > today() ? 'upcoming' : 'today';
      save(); render(); toast(T('Task saved'), 'ok');
    }
  },
  inputs: { 'task-search'(el) { taskQuery = el.value; document.getElementById('results').innerHTML = part(taskResults()); } },
  changes: {
    'task-priority'(el) { taskPriority = el.value; render(); },
    'sub-done'(el) { const t = S.tasks.find(x => x.id === el.dataset.id), s = t?.subtasks.find(x => x.id === el.dataset.sub); if (s) { s.done = el.checked; save(); render(); } }
  }
};
