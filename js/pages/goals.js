'use strict';
let goalTab = 'list';
const GOAL_CATS = ['Career', 'Education', 'Health', 'Financial', 'Personal growth', 'Relationships'];
const EMOJI = { Career: '💼', Education: '📚', Health: '💪', Financial: '💰', 'Personal growth': '🌱', Relationships: '🤝' };

function goalForm(g) {
  editForm(g ? T('Edit goal') : T('New goal'), [
    { name: 'title', label: T('Specific: what exactly do you want?'), value: g?.title, required: true, maxlength: 160 },
    { name: 'metric', label: T('Measurable: how will you know?'), value: g?.metric },
    { name: 'dailyAction', label: T('Achievable: one small daily action'), value: g?.dailyAction },
    { name: 'why', label: T('Relevant: why does it matter?'), type: 'textarea', rows: 2, value: g?.why },
    { name: 'targetDate', label: T('Time-bound: target date'), type: 'date', value: g?.targetDate },
    { name: 'category', label: T('Category'), type: 'select', options: [...new Set([...GOAL_CATS, ...(g?.category ? [g.category] : [])])], value: g?.category || 'Personal growth' },
    { name: 'term', label: T('Time frame'), type: 'select', options: ['Short-term', 'Long-term'], value: g?.term },
    { name: 'steps', label: T('Milestones (one per line)'), type: 'textarea', value: g?.steps.map(s => s.text).join('\n') },
    { name: 'vision', label: T('Vision: picture your success'), value: g?.vision }
  ], v => {
    v.steps = v.steps.split('\n').map(x => x.trim()).filter(Boolean).map(text => g?.steps.find(o => o.text === text) || { id: uid(), text, done: false });
    if (g) Object.assign(g, v); else S.goals.unshift({ id: uid(), progress: 0, ...v });
  });
}

PAGES.goals = {
  title: 'Goals',
  render() {
    const goals = S.goals;
    const view = !goals.length ? card('', empty('🎯', T('No goals yet. Choose one that matters to you.'), btn(T('New goal'), 'new-goal', { kind: 'primary' })))
      : goalTab === 'vision' ? html`<div class="tiles">${goals.map(g => html`<button type="button" class="tile vision" data-act="edit-goal" data-id="${g.id}"><span aria-hidden="true">${EMOJI[g.category] || '✨'}</span><b>${g.title}</b><small>${g.vision || g.why || T('Add your vision')}</small></button>`)}</div>`
        : html`<div class="cols">${goals.map(g => {
          const tasks = S.tasks.filter(t => t.goalId === g.id), late = g.targetDate && g.targetDate < today() && g.progress < 100;
          return card('', html`<div class="row between"><span class="tag">${EMOJI[g.category] || '✨'} ${T(g.category || 'Personal growth')}</span><span>${btn('✎', 'edit-goal', { id: g.id, kind: 'icon-btn', label: T('Edit') })}${xbtn('del-goal', g.id)}</span></div>
            <h2>${g.title}</h2>${g.why ? html`<p class="muted small">${g.why}</p>` : ''}
            <p class="small ${late ? 'late' : ''}">${g.targetDate ? `${T('Target')}: ${fmtDay(g.targetDate, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</p>
            <label class="small">${T('Progress')} ${g.progress}%<input type="range" min="0" max="100" step="5" value="${g.progress}" data-change="goal-progress" data-id="${g.id}"></label>
            ${g.steps.map(s => html`<label class="row"><input type="checkbox" class="check" data-change="step-done" data-id="${g.id}" data-sub="${s.id}" ${s.done ? 'checked' : ''}> <span>${s.text}</span></label>`)}
            ${g.dailyAction ? html`<p class="small">${T('Daily action')}: <b>${g.dailyAction}</b></p>` : ''}
            <p class="small muted">${tasks.filter(t => t.completed).length}/${tasks.length} ${T('linked tasks done')}</p>
            <p class="row wrap">${btn('+ ' + T('Task'), 'goal-task', { id: g.id })}${g.dailyAction ? btn('+ ' + T('Make it a habit'), 'goal-habit', { id: g.id }) : ''}</p>`);
        })}</div>`;
    return html`<div class="row between wrap">${tabs([['list', T('Goals')], ['vision', T('Vision board')]], goalTab)}${btn('+ ' + T('New goal'), 'new-goal', { kind: 'primary' })}</div>${view}`;
  },
  actions: {
    tab(el) { goalTab = el.dataset.arg; render(); },
    'new-goal'() { goalForm(); },
    'edit-goal'(el) { goalForm(S.goals.find(g => g.id === el.dataset.id)); },
    'del-goal'(el) { if (!confirm(T('Delete this goal?'))) return; archive(el.dataset.id); S.goals = S.goals.filter(g => g.id !== el.dataset.id); S.tasks.forEach(t => { if (t.goalId === el.dataset.id) t.goalId = ''; }); save(); render(); },
    'goal-task'(el) { taskForm(null, { goalId: el.dataset.id }); },
    'goal-habit'(el) {
      const g = S.goals.find(x => x.id === el.dataset.id);
      if (S.habits.some(h => h.name === g.dailyAction)) return toast(T('This habit already exists'));
      S.habits.push({ id: uid(), created: today(), name: g.dailyAction, kind: 'good', completions: {}, days: [0, 1, 2, 3, 4, 5, 6] }); save(); toast(T('Habit added'), 'ok');
    }
  },
  changes: {
    'goal-progress'(el) { setGoalProgress(S.goals.find(g => g.id === el.dataset.id), el.value); save(); render(); },
    'step-done'(el) {
      const g = S.goals.find(x => x.id === el.dataset.id);
      g.steps.find(s => s.id === el.dataset.sub).done = el.checked;
      setGoalProgress(g, Math.round(g.steps.filter(s => s.done).length / g.steps.length * 100)); save(); render();
    }
  }
};
