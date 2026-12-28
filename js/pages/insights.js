'use strict';
function insightList() {
  const out = [], week = lastDays(7);
  const rec = allRecords().filter(r => week.includes(r.date));
  const tasks = rec.filter(r => r.type === 'Task').length;
  if (tasks) out.push(T('You completed {n} tasks in the last 7 days.', { n: tasks }));
  const best = [...S.habits].sort((a, b) => streak(b) - streak(a))[0];
  if (best && streak(best) > 1) out.push(T('Strongest streak: {name}, {n} days.', { name: best.name, n: streak(best) }));
  const late = openTasks().filter(t => t.dueDate && t.dueDate < today()).length;
  if (late) out.push(T('{n} tasks are overdue. Reschedule or drop the ones that no longer matter.', { n: late }));
  const slept = week.map(d => getWellness(d).sleep).filter(Boolean);
  if (slept.length >= 3 && sum(slept) / slept.length < 6.5) out.push(T('Your logged sleep is under 6.5 hours on average. Protect your bedtime.'));
  const days = Array(7).fill(0); allRecords().filter(r => r.date && r.type !== 'Journal').forEach(r => days[parseDay(r.date).getDay()]++);
  if (sum(days) >= 10) out.push(T('You usually get the most done on {day}.', { day: parseDay(addDays('2023-01-01', days.indexOf(Math.max(...days)))).toLocaleDateString(locale(), { weekday: 'long' }) }));
  return out.length ? out : [T('Use the app for a few days and patterns will appear here.')];
}
function badges() {
  const rec = allRecords(), n = type => rec.filter(r => r.type === type).length;
  const longest = Math.max(0, ...S.habits.map(streak));
  return [
    ['🌱', 'First step', rec.length >= 1], ['✅', '10 tasks done', n('Task') >= 10], ['🏆', '100 tasks done', n('Task') >= 100],
    ['🔥', '7 day streak', longest >= 7], ['💎', '30 day streak', longest >= 30], ['📔', '10 journal entries', S.journal.length >= 10],
    ['⏱', '10 hours focused', sum(S.focus, f => f.mins) >= 600], ['🧘', '10 mood check-ins', S.moods.length >= 10], ['🎯', 'Goal achieved', S.goals.some(g => g.progress >= 100)]
  ];
}

PAGES.insights = {
  title: 'Insights',
  render() {
    const week = lastDays(7), lv = level(), label = d => fmtDay(d, { weekday: 'narrow' });
    const series = (title, f, max, unit) => card(title, chart(week.map(d => ({ label: label(d), value: f(d) })), max, unit));
    const count = (d, type) => allRecords().filter(r => r.date === d && r.type === type).length;
    return html`
      ${card(`${T('Level')} ${lv.level} · ${lv.xp} XP`, html`${bar(lv.into)}<p class="muted small">${100 - lv.into} XP ${T('to the next level')}</p>`)}
      ${card(T('Insights'), html`<ul class="bullets">${insightList().map(x => html`<li>${x}</li>`)}</ul>`)}
      <div class="cols">
        ${series(T('Tasks completed'), d => count(d, 'Task'))}
        ${series(T('Habit completion %'), habitPct, 100, '%')}
        ${series(T('Mood intensity'), d => { const m = S.moods.filter(x => x.date === d); return m.length ? Math.round(sum(m, x => x.intensity) / m.length) : 0; }, 10)}
        ${series(T('Focus minutes'), focusMins)}
        ${series(T('Sleep hours'), d => getWellness(d).sleep, 12)}
        ${series(T('Energy (1 to 5)'), d => getWellness(d).energy, 5)}
      </div>
      ${card(T('Goal progress'), S.goals.length ? S.goals.map(g => html`<p class="small">${g.title} · ${g.progress}%</p>${bar(g.progress)}`) : empty('🎯', T('No goals yet. Choose one that matters to you.')))}
      ${card(T('Badges'), html`<div class="tiles small-tiles">${badges().map(([e, name, got]) => html`<div class="tile ${got ? '' : 'locked'}"><span aria-hidden="true">${e}</span><b>${T(name)}</b><small>${got ? T('Earned') : T('Not yet')}</small></div>`)}</div>`)}
      <p class="row wrap">${btn('🕘 ' + T('History'), 'go', { arg: 'history' })}${btn(T('Download weekly report'), 'report')}</p>`;
  },
  actions: {
    report() { download(`sadhana-week-${today()}.txt`, `${Coach.summary(7)}\n\n${insightList().join('\n')}`, 'text/plain'); }
  }
};
