'use strict';
const MOODS = [['Calm', '😌'], ['Hopeful', '🙂'], ['Focused', '🎯'], ['Tired', '😴'], ['Anxious', '😟'], ['Sad', '😔'], ['Angry', '😠']];
const logMood = (emotion, extra = {}) => {
  S.moods.push({ id: uid(), date: today(), time: nowHM(), emotion, intensity: 5, trigger: '', note: '', ...extra });
  S.moodLog[today()] = emotion;
};

function nextAction() {
  const t = todayTasks()[0];
  if (t) return { title: t.title, why: t.dueDate < today() ? T('This task is overdue.') : T('Your most urgent task for today.'), go: 'focus', id: t.id, label: T('Start focus') };
  const h = habitsOn().find(x => !x.completions[today()]);
  if (h) return { title: h.name, why: T('One small habit step keeps your rhythm.'), go: 'habits', label: T('Open habits') };
  if (new Date().getHours() >= 19 && !S.journal.some(j => j.date === today() && j.type === 'Evening')) return { title: T('Evening check-in'), why: T('Writing it down can quieten a busy mind.'), go: 'journal', label: T('Open journal') };
  return { title: T('Tell Sadhana what is on your mind'), why: T('Turn loose thoughts into a simple plan.'), go: 'brain', label: T('Start Brain Dump') };
}

PAGES.home = {
  title: 'Home',
  render() {
    const h = new Date().getHours();
    const greet = h < 12 ? T('Good morning') : h < 17 ? T('Good afternoon') : T('Good evening');
    const rec = nextAction(), top = todayTasks().slice(0, 3), w = getWellness(), lv = level();
    const mood = [...S.moods].reverse().find(m => m.date === today());
    const due = habitsOn(), doneH = due.filter(x => x.completions[today()]).length;
    return html`
      <header class="hero">
        <p class="eyebrow">${new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>${greet}${S.settings.userName ? `, ${S.settings.userName}` : ''}</h1>
        <p>${T('One calm step is enough to begin.')}</p>
      </header>
      <section class="card next">
        <div><p class="eyebrow">${T('What to do next')}</p><h2>${rec.title}</h2><p class="muted">${rec.why}</p></div>
        ${btn(rec.label, rec.go === 'focus' ? 'start-focus' : 'go', { kind: 'primary', id: rec.id, arg: rec.go })}
      </section>
      ${card(T('How are you feeling?'), html`<div class="chips">${MOODS.map(([m, e]) => html`<button type="button" class="chip ${mood?.emotion === m ? 'on' : ''}" aria-pressed="${mood?.emotion === m}" data-act="mood" data-arg="${m}">${e} ${T(m)}</button>`)}</div>
        <p class="row">${btn(T('I feel overwhelmed'), 'overwhelmed', { kind: 'soft' })}${btn('🧠 ' + T('Brain Dump'), 'go', { arg: 'brain' })}</p>`)}
      ${Backup.overdue() ? html`<p class="notice row wrap between"><span>${T('Your data is not backed up recently.')}</span>${btn(T('Back up now'), 'go', { arg: 'data' })}</p>` : ''}
      <div class="stats">
        ${stat(T('Tasks for today'), todayTasks().length, T('open'))}
        ${stat(T('Habits'), `${doneH}/${due.length}`, T('done today'))}
        ${stat(T('Focus'), focusMins(), T('minutes'))}
        ${stat(T('Level'), lv.level, `${lv.xp} XP`)}
      </div>
      <div class="cols">
        ${card(T('Top 3 priorities'), top.length ? html`<ul class="list">${top.map(t => html`<li>${check('task-done', t.id, false, t.title)}<div class="grow"><b>${t.title}</b><small>${T(t.priority)} · ${fmtDay(t.dueDate)} ${t.dueTime}</small></div></li>`)}</ul>`
          : empty('🌱', T('Nothing urgent today.'), btn(T('Add a task'), 'new-task', { kind: 'primary' })))}
        ${card(T('Quick wellness'), html`<ul class="list">
          ${[['water', T('Water'), `${w.water} / ${S.settings.waterGoal}`, 1, T('glasses')], ['exercise', T('Exercise'), `${w.exercise}`, 10, T('minutes')], ['sleep', T('Sleep'), w.sleep ? `${w.sleep}` : T('Not logged'), 0.5, T('hours')]].map(([k, label, val, step, unit]) => html`
            <li><div class="grow"><b>${label}</b><small>${val} ${w[k] || k === 'water' ? unit : ''}</small></div>
            ${btn('−', 'well', { arg: `${k}:${-step}`, kind: 'icon-btn', label: `${label} -` })}${btn('+', 'well', { arg: `${k}:${step}`, kind: 'icon-btn', label: `${label} +` })}</li>`)}</ul>`)}
      </div>`;
  },
  actions: {
    mood(el) { logMood(el.dataset.arg); save(); render(); toast(T('Mood saved'), 'ok'); },
    well(el) {
      const [k, step] = el.dataset.arg.split(':'), w = getWellness();
      const base = k === 'sleep' && !w.sleep && +step > 0 ? 6.5 : w[k];
      setWellness({ [k]: clamp(base + Number(step), 0, { water: 30, exercise: 600, sleep: 16 }[k]) }); save(); render();
    }
  }
};
