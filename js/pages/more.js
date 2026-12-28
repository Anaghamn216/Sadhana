'use strict';
/* A simple list module: add, list, delete. Used by several areas. */
const delBtn = (key, id) => btn('✕', 'del-item', { id, arg: key, kind: 'icon-btn danger', label: T('Delete') });
const addItem = (key, title, fields, extra = {}) => editForm(title, fields, v => { S[key].unshift({ id: uid(), date: today(), ...extra, ...v }); });
const listCard = (title, key, items, row, add, emptyText, emoji) => card(title, html`${items.length ? html`<ul class="list">${items.map(x => html`<li><div class="grow">${row(x)}</div>${delBtn(key, x.id)}</li>`)}</ul>` : empty(emoji, emptyText)}<p>${btn('+ ' + T('Add'), add, { kind: 'primary' })}</p>`);
const linkTiles = list => html`<div class="tiles">${list.map(([id, e, name, sub]) => html`<button type="button" class="tile" data-act="go" data-arg="${id}"><span aria-hidden="true">${e}</span><b>${name}</b><small>${sub}</small></button>`)}</div>`;

PAGES.more = {
  title: 'More',
  render() {
    const hidden = [['habits', '🔁', T('Habits'), T('Routines and streaks')], ['goals', '🎯', T('Goals'), T('Vision and milestones')], ['journal', '📔', T('Journal'), T('Reflect and review')], ['history', '🕘', T('History'), T('Everything you have done')], ['focus', '⏱', T('Focus'), T('Timers and sessions')], ['coach', '💬', T('Coach'), T('Guidance and summaries')], ['insights', '📊', T('Insights'), T('Trends and badges')]];
    return html`<div class="mobile-only">${linkTiles(hidden)}</div>${linkTiles([
      ['brain', '🧠', T('Brain Dump'), T('Thoughts to action plan')], ['decisions', '⚖️', T('Decisions'), T('Think it through')], ['growth', '🌱', T('Growth Centre'), T('Lessons and challenges')],
      ['learning', '📚', T('Learning'), T('Skills, books, flashcards')], ['health', '💧', T('Health and energy'), T('Sleep, water, movement')], ['relations', '🤝', T('Relationships'), T('Communicate with care')],
      ['money', '💰', T('Money'), T('Budget and savings')], ['hobbies', '🎨', T('Hobbies'), T('Play and explore')], ['library', '🔖', T('Library'), T('Notes and quotes')],
      ['data', '💾', T('Backup and restore'), T('Keep your data safe')], ['settings', '⚙️', T('Settings'), T('Privacy and backup')]])}`;
  }
};

/* ---------- decisions ---------- */
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
function decisionForm(d) {
  editForm(d ? T('Edit decision') : T('New decision'), [
    { name: 'title', label: T('What are you deciding?'), value: d?.title, required: true },
    { name: 'reversible', label: T('Can it be undone?'), type: 'select', options: [['yes', T('Yes, reversible')], ['hard', T('Hard to reverse')], ['no', T('No, irreversible')]], value: d?.reversible },
    { name: 'pros', label: T('Pros (one per line)'), type: 'textarea', value: d?.pros },
    { name: 'cons', label: T('Cons (one per line)'), type: 'textarea', value: d?.cons },
    { name: 'risks', label: T('Risks and how to reduce them'), type: 'textarea', rows: 2, value: d?.risks },
    { name: 'short', label: T('Consequences in one month'), type: 'textarea', rows: 2, value: d?.short },
    { name: 'long', label: T('Consequences in five years'), type: 'textarea', rows: 2, value: d?.long },
    { name: 'best', label: T('Best case'), value: d?.best },
    { name: 'worst', label: T('Worst case, and could I cope?'), value: d?.worst },
    { name: 'values', label: T('Which of my values does this serve or harm?'), value: d?.values },
    { name: 'opportunity', label: T('What opportunity do I gain or give up?'), value: d?.opportunity },
    { name: 'missing', label: T('What information is missing?'), value: d?.missing },
    { name: 'options', label: T('Matrix: options, comma separated'), value: d?.options, placeholder: 'A, B' },
    { name: 'criteria', label: T('Matrix: criteria with weight, one per line'), type: 'textarea', value: d?.criteria, placeholder: 'Cost: 3\nGrowth: 5' },
    { name: 'review', label: T('Review the outcome on'), type: 'date', value: d?.review || addDays(today(), 30) }
  ], v => { if (d) Object.assign(d, v); else S.decisions.unshift({ id: uid(), date: today(), scores: {}, ...v }); });
}
const matrix = d => ({ options: String(d.options || '').split(',').map(x => x.trim()).filter(Boolean), criteria: lines(d.criteria).map(l => { const [name, w] = l.split(':'); return { name: name.trim(), weight: clamp(w || 1, 1, 10) }; }) });
function matrixTable(d) {
  const { options, criteria } = matrix(d);
  if (!options.length || !criteria.length) return '';
  return html`<p class="small"><b>${T('Decision matrix')}</b> · ${T('score each 0 to 5')}</p><div class="scroll"><table><thead><tr><th>${T('Criteria')}</th>${options.map(o => html`<th>${o}</th>`)}</tr></thead><tbody>
    ${criteria.map(c => html`<tr><th>${c.name} ×${c.weight}</th>${options.map(o => html`<td><input type="number" min="0" max="5" value="${d.scores?.[`${c.name}|${o}`] ?? ''}" data-change="score" data-id="${d.id}" data-sub="${c.name}|${o}" aria-label="${c.name} ${o}"></td>`)}</tr>`)}
    <tr><th>${T('Weighted total')}</th>${options.map(o => html`<td><b>${sum(criteria, c => c.weight * (d.scores?.[`${c.name}|${o}`] || 0))}</b></td>`)}</tr></tbody></table></div>`;
}
PAGES.decisions = {
  title: 'Decisions',
  render() {
    return html`<div class="row between wrap"><p class="muted">${T('A tool to think clearly. The decision is always yours.')}</p>${btn('+ ' + T('New decision'), 'new-decision', { kind: 'primary' })}</div>
      ${S.decisions.length ? S.decisions.map(d => card('', html`<div class="row between"><h2>${d.title}</h2><span>${btn('✎', 'edit-decision', { id: d.id, kind: 'icon-btn', label: T('Edit') })}${delBtn('decisions', d.id)}</span></div>
        <p class="small muted">${fmtDay(d.date)} · ${d.reversible === 'no' ? T('No, irreversible') : d.reversible === 'hard' ? T('Hard to reverse') : T('Yes, reversible')}</p>
        <div class="cols">${[['Pros', d.pros], ['Cons', d.cons]].map(([k, v]) => html`<div><b class="small">${T(k)} (${lines(v).length})</b><ul class="bullets">${lines(v).map(x => html`<li>${x}</li>`)}</ul></div>`)}</div>
        ${[['Risks', d.risks], ['One month', d.short], ['Five years', d.long], ['Best case', d.best], ['Worst case', d.worst], ['Values', d.values], ['Opportunity', d.opportunity], ['Missing information', d.missing]].filter(x => x[1]).map(([k, v]) => html`<p class="small"><b>${T(k)}:</b> ${v}</p>`)}
        ${matrixTable(d)}
        ${d.outcome ? html`<p class="notice"><b>${T('Outcome')}:</b> ${d.outcome}</p>` : html`<p class="small ${d.review && d.review <= today() ? 'late' : 'muted'}">${T('Review on')} ${fmtDay(d.review)}</p>`}
        <p>${btn(T('Record outcome'), 'outcome', { id: d.id })}</p>`)) : card('', empty('⚖️', T('Facing a choice? Write it down and look at it from all sides.')))}`;
  },
  actions: {
    'new-decision'() { decisionForm(); },
    'edit-decision'(el) { decisionForm(S.decisions.find(d => d.id === el.dataset.id)); },
    outcome(el) { const d = S.decisions.find(x => x.id === el.dataset.id); editForm(T('Record outcome'), [{ name: 'outcome', label: T('What happened, and what did you learn?'), type: 'textarea', value: d.outcome }], v => { d.outcome = v.outcome; }); }
  },
  changes: { score(el) { const d = S.decisions.find(x => x.id === el.dataset.id); (d.scores ||= {})[el.dataset.sub] = clamp(el.value, 0, 5); save(); render(); } }
};

/* ---------- growth and relationships ---------- */
const LESSONS = [
  ['Confidence', 'ಆತ್ಮವಿಶ್ವಾಸ', 'Confidence follows action. Do one slightly uncomfortable thing and note that you survived it.', 'ಆತ್ಮವಿಶ್ವಾಸ ಕ್ರಿಯೆಯಿಂದ ಬರುತ್ತದೆ. ಸ್ವಲ್ಪ ಕಷ್ಟವೆನಿಸುವ ಒಂದು ಕೆಲಸ ಮಾಡಿ.'],
  ['Communication', 'ಸಂವಹನ', 'Say the main point first, give one reason, then ask what the other person thinks.', 'ಮೊದಲು ಮುಖ್ಯ ವಿಷಯ ಹೇಳಿ, ಒಂದು ಕಾರಣ ನೀಡಿ, ನಂತರ ಅವರ ಅಭಿಪ್ರಾಯ ಕೇಳಿ.'],
  ['Emotional intelligence', 'ಭಾವನಾತ್ಮಕ ಬುದ್ಧಿ', 'Name the feeling precisely. "Disappointed" is easier to work with than "bad".', 'ಭಾವನೆಯನ್ನು ನಿಖರವಾಗಿ ಹೆಸರಿಸಿ. "ಕೆಟ್ಟದಾಗಿದೆ" ಬದಲು "ನಿರಾಸೆ" ಎನ್ನಿ.'],
  ['Self-control', 'ಸ್ವನಿಯಂತ್ರಣ', 'Before reacting, take three slow breaths. Make the unwanted habit one step harder to start.', 'ಪ್ರತಿಕ್ರಿಯಿಸುವ ಮೊದಲು ಮೂರು ನಿಧಾನ ಉಸಿರು. ಬೇಡದ ಅಭ್ಯಾಸವನ್ನು ಶುರುಮಾಡಲು ಕಷ್ಟವಾಗಿಸಿ.'],
  ['Procrastination', 'ಮುಂದೂಡುವಿಕೆ', 'Shrink the task until it takes two minutes. Start only that part.', 'ಕೆಲಸವನ್ನು ಎರಡು ನಿಮಿಷಕ್ಕೆ ಇಳಿಸಿ. ಅಷ್ಟನ್ನು ಮಾತ್ರ ಶುರುಮಾಡಿ.'],
  ['Positive routines', 'ಒಳ್ಳೆಯ ದಿನಚರಿ', 'Attach a new habit to one you already do: after tea, read one page.', 'ಹೊಸ ಅಭ್ಯಾಸವನ್ನು ಹಳೆಯದಕ್ಕೆ ಜೋಡಿಸಿ: ಚಹಾದ ನಂತರ ಒಂದು ಪುಟ ಓದಿ.'],
  ['Self-awareness', 'ಸ್ವಅರಿವು', 'Tonight ask: when did I feel most like myself, and why?', 'ಇಂದು ರಾತ್ರಿ ಕೇಳಿಕೊಳ್ಳಿ: ನಾನು ಯಾವಾಗ ನಿಜವಾಗಿ ನಾನಾಗಿದ್ದೆ? ಏಕೆ?']
];
const CHALLENGES = [['Thank one person sincerely', 'ಒಬ್ಬರಿಗೆ ಮನಸಾರೆ ಧನ್ಯವಾದ ಹೇಳಿ'], ['Keep your phone away during one meal', 'ಒಂದು ಊಟದ ವೇಳೆ ಫೋನ್ ದೂರವಿಡಿ'], ['Walk for ten minutes', 'ಹತ್ತು ನಿಮಿಷ ನಡೆಯಿರಿ'], ['Finish one task you have been avoiding', 'ಮುಂದೂಡುತ್ತಿದ್ದ ಒಂದು ಕೆಲಸ ಮುಗಿಸಿ'], ['Listen without interrupting', 'ಅಡ್ಡಿಪಡಿಸದೆ ಕೇಳಿ'], ['Tidy one small space', 'ಒಂದು ಸಣ್ಣ ಜಾಗ ಅಚ್ಚುಕಟ್ಟು ಮಾಡಿ'], ['Write three things you did well', 'ನೀವು ಚೆನ್ನಾಗಿ ಮಾಡಿದ ಮೂರು ವಿಷಯ ಬರೆಯಿರಿ']];
const JOURNEYS = {
  calm: ['7 days to a calmer mind', ['Do two minutes of slow breathing', 'Log your mood twice', 'Try the 5-4-3-2-1 grounding', 'Write one worry as facts and assumptions', 'Take a 10 minute walk without your phone', 'Write three gratitudes', 'Note what helped you most this week']],
  discipline: ['7 days of self-discipline', ['Make your bed after waking', 'Do the hardest task first', 'Finish one 25 minute focus session', 'No phone for the first 30 minutes', 'Plan tomorrow before sleeping', 'Say no to one distraction', 'Review the week and choose one habit to keep']]
};
PAGES.growth = {
  title: 'Growth Centre',
  render() {
    const n = Math.floor(parseDay(today()).getTime() / 86400000), ch = CHALLENGES[n % CHALLENGES.length], lesson = LESSONS[n % LESSONS.length], done = !!S.challenges[today()];
    return html`
      ${card(T("Today's challenge"), html`<label class="row"><input type="checkbox" class="check" data-change="challenge" ${done ? 'checked' : ''}> <span>${L(...ch)}</span></label>`)}
      ${card(T("Today's lesson"), html`<p><b>${L(lesson[0], lesson[1])}</b></p><p>${L(lesson[2], lesson[3])}</p>`)}
      ${Object.entries(JOURNEYS).map(([key, [name, steps]]) => { const got = S.journeys[key] || []; return card(T(name), html`${bar(got.length / steps.length * 100)}${steps.map((s, i) => html`<label class="row"><input type="checkbox" class="check" data-change="journey" data-id="${key}" data-sub="${i}" ${got.includes(i) ? 'checked' : ''}> <span>${i + 1}. ${T(s)}</span></label>`)}`); })}
      ${card(T('All lessons'), LESSONS.map((l, i) => html`<details data-key="l${i}"><summary>${L(l[0], l[1])}</summary><p>${L(l[2], l[3])}</p></details>`))}`;
  },
  changes: {
    challenge(el) { if (el.checked) S.challenges[today()] = true; else delete S.challenges[today()]; save(); render(); },
    journey(el) { const set = new Set(S.journeys[el.dataset.id]); el.checked ? set.add(+el.dataset.sub) : set.delete(+el.dataset.sub); S.journeys[el.dataset.id] = [...set]; save(); render(); }
  }
};

const EXERCISES = {
  talk: ['🗣️', 'Difficult conversation', ['What happened, in facts only?', 'How do I feel?', 'What might they be feeling?', 'What do I want to ask for?', 'My calm opening sentence']],
  boundary: ['🚧', 'Set a boundary', ['What is not okay for me?', 'What I need instead', 'How I will say it, kindly and clearly', 'What I will do if it continues']],
  listen: ['👂', 'Active listening', ['Who will I listen to?', 'What did they actually say?', 'What did I reflect back to them?']],
  empathy: ['💗', 'Empathy practice', ['Whose view am I trying to see?', 'What pressures might they have?', 'One kind thing I can do']],
  conflict: ['🔍', 'Conflict reflection', ['What triggered it?', 'My part in it', 'Their part in it', 'What would repair it?']]
};
PAGES.relations = {
  title: 'Relationships',
  render() {
    return html`<div class="tiles">${Object.entries(EXERCISES).map(([k, [e, name]]) => html`<button type="button" class="tile" data-act="exercise" data-arg="${k}"><span aria-hidden="true">${e}</span><b>${T(name)}</b><small>${T('Guided reflection')}</small></button>`)}</div>
      ${listCard(T('Relationship journal'), 'reflections', S.reflections, x => html`<b>${T(x.title)}</b><small>${fmtDay(x.date)}</small><p class="pre small">${x.text}</p>`, 'rel-note', T('Your reflections appear here.'), '🤝')}
      <p class="muted small">${T('If someone is hurting or threatening you, these exercises are not enough. Reach out to someone you trust, or call 112.')}</p>`;
  },
  actions: {
    exercise(el) {
      const [, name, qs] = EXERCISES[el.dataset.arg];
      editForm(T(name), qs.map((q, i) => ({ name: 'q' + i, label: T(q), type: 'textarea', rows: 2 })), v => {
        const text = qs.map((q, i) => v['q' + i] ? `${T(q)}\n${v['q' + i]}` : '').filter(Boolean).join('\n\n');
        if (!text) { toast(T('Write at least one answer'), 'error'); return false; }
        S.reflections.unshift({ id: uid(), date: today(), title: name, text });
      });
    },
    'rel-note'() { addItem('reflections', T('Relationship journal'), [{ name: 'title', label: T('Title'), required: true }, { name: 'text', label: T('Notes'), type: 'textarea', required: true }]); }
  }
};

/* ---------- learning ---------- */
let learnTab = 'skills', showAnswer = false;
const dueCards = () => S.cards.filter(c => (c.due || '') <= today());
const skillHours = (s, from = '') => sum(s.log.filter(e => !from || (e.date >= from && e.date <= today())), e => e.h);
const LEARN_VIEWS = {
  skills: () => card(T('Skills'), html`${S.skills.length ? html`<ul class="list">${S.skills.map(s => html`<li><div class="grow"><b>${s.name}</b><small>${T(s.level || 'Beginner')} · ${skillHours(s, weekStart()).toFixed(1)}h ${T('this week')}${s.weekGoal ? ` / ${s.weekGoal}h` : ''} · ${skillHours(s).toFixed(1)}h ${T('total')}</small>${s.project ? html`<small>${s.project}</small>` : ''}
      ${s.weekGoal ? bar(skillHours(s, weekStart()) / s.weekGoal * 100) : ''}
      ${s.log.length ? html`<details data-key="${s.id}"><summary>${T('History')} (${s.log.length})</summary>${[...s.log].reverse().slice(0, 30).map(e => html`<p class="row between small"><span>${fmtDay(e.date)} · ${e.h}h ${e.note || ''}</span>${btn('✕', 'del-hours', { id: s.id, arg: e.id, kind: 'icon-btn danger', label: T('Delete') })}</p>`)}</details>` : ''}</div>
      ${btn('+ h', 'hours', { id: s.id, label: T('Add hours') })}${delBtn('skills', s.id)}</li>`)}</ul>` : empty('🎓', T('Add a skill you want to grow.'))}<p>${btn('+ ' + T('Add skill'), 'new-skill', { kind: 'primary' })}</p>`),
  books: () => listCard(T('Reading tracker'), 'books', S.books, b => html`<b>${b.title}</b><small>${b.author || ''} · ${b.page || 0}/${b.pages || '?'} ${T('pages')}</small>${b.pages ? bar((b.page || 0) / b.pages * 100) : ''}${b.notes ? html`<small class="pre">${b.notes}</small>` : ''}<p>${btn(T('Update'), 'edit-book', { id: b.id })}</p>`, 'new-book', T('Track the book you are reading.'), '📖'),
  cards: () => {
    const due = dueCards(), c = due[0];
    return html`${card(`${T('Review')} · ${due.length} ${T('due')}`, c ? html`<div class="flash"><p><b>${c.front}</b></p>${showAnswer ? html`<p class="pre">${c.back}</p><p class="row wrap center">${btn(T('Forgot'), 'grade', { id: c.id, arg: 0 })}${btn(T('Remembered'), 'grade', { id: c.id, arg: 1, kind: 'primary' })}</p>` : html`<p>${btn(T('Show answer'), 'reveal', { kind: 'primary' })}</p>`}</div>` : empty('🎉', T('Nothing to review today.')))}
      ${listCard(T('All flashcards'), 'cards', S.cards, x => html`<b>${x.front}</b><small>${T('Next review')}: ${fmtDay(x.due)}</small>`, 'new-card', T('Make a card for something you want to remember.'), '🗂️')}`;
  }
};
const bookFields = b => [{ name: 'title', label: T('Title'), value: b?.title, required: true }, { name: 'author', label: T('Author'), value: b?.author }, { name: 'page', label: T('Current page'), type: 'number', min: 0, value: b?.page, half: true }, { name: 'pages', label: T('Total pages'), type: 'number', min: 0, value: b?.pages, half: true }, { name: 'notes', label: T('Book notes'), type: 'textarea', value: b?.notes }];
PAGES.learning = {
  title: 'Learning',
  render: () => html`${tabs([['skills', T('Skills')], ['books', T('Books')], ['cards', T('Flashcards')]], learnTab)}${LEARN_VIEWS[learnTab]()}<p>${btn('🔖 ' + T('Library'), 'go', { arg: 'library' })}</p>`,
  actions: {
    tab(el) { learnTab = el.dataset.arg; showAnswer = false; render(); },
    'new-skill'() { addItem('skills', T('Add skill'), [{ name: 'name', label: T('Skill name'), required: true }, { name: 'level', label: T('Level'), type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'] }, { name: 'project', label: T('Practical project') }, { name: 'weekGoal', label: T('Weekly goal in hours'), type: 'number', min: 0, max: 100, step: 'any' }], { log: [], category: 'Personal' }); },
    hours(el) {
      const s = S.skills.find(x => x.id === el.dataset.id);
      editForm(`${T('Add hours')}: ${s.name}`, [{ name: 'date', label: T('Date'), type: 'date', value: today(), max: today(), required: true }, { name: 'h', label: T('Hours'), type: 'number', min: 0.1, max: 24, step: 'any', required: true }, { name: 'note', label: T('What did you practise?') }], v => {
        const h = Number(v.h), same = sum(s.log.filter(e => e.date === v.date), e => e.h);
        if (!(h > 0) || h + same > 24) { toast(T('A day has only 24 hours'), 'error'); return false; }
        s.log.push({ id: uid(), date: v.date, h, note: v.note }); s.hours = skillHours(s);
      });
    },
    'del-hours'(el) { if (!confirm(T('Delete this entry?'))) return; const s = S.skills.find(x => x.id === el.dataset.id); s.log = s.log.filter(e => e.id !== el.dataset.arg); s.hours = skillHours(s); save(); render(); },
    'new-book'() { addItem('books', T('Add book'), bookFields()); },
    'edit-book'(el) { const b = S.books.find(x => x.id === el.dataset.id); editForm(T('Update'), bookFields(b), v => { Object.assign(b, v); }); },
    'new-card'() { addItem('cards', T('New flashcard'), [{ name: 'front', label: T('Question'), type: 'textarea', rows: 2, required: true }, { name: 'back', label: T('Answer'), type: 'textarea', rows: 2, required: true }], { box: 0, due: today() }); },
    reveal() { showAnswer = true; render(); },
    grade(el) {
      const c = S.cards.find(x => x.id === el.dataset.id);
      c.box = +el.dataset.arg ? Math.min((c.box || 0) + 1, 5) : 0;
      c.due = addDays(today(), [1, 2, 4, 7, 15, 30][c.box]); showAnswer = false; save(); render();
    }
  }
};

/* ---------- health ---------- */
PAGES.health = {
  title: 'Health and energy',
  render() {
    const w = getWellness(), week = lastDays(7);
    return html`${card(T('Today'), formHtml([
      { name: 'sleep', label: T('Sleep hours'), type: 'number', min: 0, max: 16, step: 'any', value: w.sleep || '', half: true },
      { name: 'water', label: T('Glasses of water'), type: 'number', min: 0, max: 30, value: w.water, half: true },
      { name: 'exercise', label: T('Exercise minutes'), type: 'number', min: 0, max: 600, value: w.exercise, half: true },
      { name: 'steps', label: T('Steps walked'), type: 'number', min: 0, max: 100000, value: w.steps || '', half: true },
      { name: 'energy', label: T('Energy (1 to 5)'), type: 'number', min: 0, max: 5, value: w.energy || '' },
      { name: 'food', label: T('Food notes'), type: 'textarea', rows: 2, value: w.food }
    ], T('Save'), 'health'))}
      <div class="cols">${[['sleep', 'Sleep hours'], ['water', 'Glasses of water'], ['exercise', 'Exercise minutes'], ['steps', 'Steps walked']].map(([k, n]) => card(T(n), chart(week.map(d => ({ label: fmtDay(d, { weekday: 'narrow' }), value: getWellness(d)[k] || 0 })))))}</div>
      <p class="muted small">${T('Add health habits and activity goals on the Habits and Goals pages.')}</p>`;
  },
  forms: {
    health(v) {
      setWellness({ sleep: clamp(v.sleep, 0, 16), water: clamp(v.water, 0, 30), exercise: clamp(v.exercise, 0, 600), steps: clamp(v.steps, 0, 100000), energy: Math.round(clamp(v.energy, 0, 5)), food: v.food });
      save(); render(); toast(T('Saved'), 'ok');
    }
  }
};

/* ---------- money ---------- */
const money = n => S.settings.currency + Number(n || 0).toLocaleString('en-IN');
PAGES.money = {
  title: 'Money',
  render() {
    const month = today().slice(0, 7), items = S.expenses.filter(e => e.date.startsWith(month)), spent = sum(items, e => e.amount), budget = Number(S.settings.budget) || 0;
    const cats = {}; items.forEach(e => cats[e.category] = (cats[e.category] || 0) + Number(e.amount));
    return html`<div class="stats">${stat(T('Spent this month'), money(spent))}${stat(T('Budget'), budget ? money(budget) : '—')}${stat(T('Left'), budget ? money(budget - spent) : '—')}</div>
      ${budget ? bar(spent / budget * 100, T('Budget')) : ''}${budget && spent > budget ? html`<p class="notice">${T('You have passed this month’s budget.')}</p>` : ''}
      <p>${btn(T('Set budget'), 'budget')}</p>
      ${Object.keys(cats).length ? card(T('Where it went'), chart(Object.entries(cats).map(([k, v]) => ({ label: T(k), value: v })))) : ''}
      ${listCard(T('Expenses'), 'expenses', S.expenses.slice(0, 50), e => html`<b>${money(e.amount)} · ${T(e.category)}</b><small>${fmtDay(e.date)} ${e.note || ''}</small>`, 'new-expense', T('Record spending to see patterns.'), '🧾')}
      ${listCard(T('Savings goals'), 'savings', S.savings, g => html`<b>${g.title}</b><small>${money(g.saved)} / ${money(g.target)}</small>${bar(g.saved / g.target * 100)}<p>${btn(T('Add savings'), 'save-more', { id: g.id })}</p>`, 'new-saving', T('Name something worth saving for.'), '🏦')}
      ${listCard(T('Pause before buying'), 'wishes', S.wishes, x => html`<b>${x.title}</b><small>${x.price ? money(x.price) + ' · ' : ''}${addDays(x.date, 2) <= today() ? T('48 hours have passed. Do you still want it?') : T('Wait until {date}', { date: fmtDay(addDays(x.date, 2)) })}</small>${x.why ? html`<small>${x.why}</small>` : ''}`, 'new-wish', T('Park a purchase here for 48 hours.'), '🛒')}
      <p class="muted small">${T('This is a record keeper, not financial advice.')}</p>`;
  },
  actions: {
    budget() { editForm(T('Set budget'), [{ name: 'b', label: T('Monthly budget'), type: 'number', min: 0, value: S.settings.budget || '' }], v => { S.settings.budget = Math.max(0, Number(v.b) || 0); }); },
    'new-expense'() { addItem('expenses', T('New expense'), [{ name: 'amount', label: T('Amount'), type: 'number', min: 0.01, step: 'any', required: true }, { name: 'category', label: T('Category'), type: 'select', options: ['Food', 'Travel', 'Bills', 'Study', 'Health', 'Shopping', 'Other'] }, { name: 'date', label: T('Date'), type: 'date', value: today(), required: true }, { name: 'note', label: T('Notes') }]); },
    'new-saving'() { addItem('savings', T('Savings goals'), [{ name: 'title', label: T('Title'), required: true }, { name: 'target', label: T('Target amount'), type: 'number', min: 1, required: true }, { name: 'saved', label: T('Saved so far'), type: 'number', min: 0, value: 0 }]); },
    'save-more'(el) { const g = S.savings.find(x => x.id === el.dataset.id); editForm(T('Add savings'), [{ name: 'a', label: T('Amount'), type: 'number', step: 'any', required: true }], v => { g.saved = Math.max(0, Number(g.saved || 0) + Number(v.a)); }); },
    'new-wish'() { addItem('wishes', T('Pause before buying'), [{ name: 'title', label: T('What do you want to buy?'), required: true }, { name: 'price', label: T('Price'), type: 'number', min: 0 }, { name: 'why', label: T('Why do I want it? Do I need it?'), type: 'textarea', rows: 2 }]); }
  }
};

/* ---------- hobbies and library ---------- */
PAGES.hobbies = {
  title: 'Hobbies',
  render() {
    return html`<p class="row wrap">${btn('✨ ' + T('Try something'), 'try', { kind: 'primary' })}${btn('+ ' + T('Add'), 'new-hobby')}</p>
      ${S.hobbies.length ? html`<div class="cols">${S.hobbies.map(h => card('', html`<div class="row between"><h2>${h.name}</h2>${delBtn('hobbies', h.id)}</div>
        ${[['enjoyment', 'Enjoyment'], ['desire', 'Desire to continue']].map(([k, n]) => html`<label class="small">${T(n)} ${h[k] || 3}/5<input type="range" min="1" max="5" value="${h[k] || 3}" data-change="rate" data-id="${h.id}" data-sub="${k}"></label>`)}
        <label class="row"><input type="checkbox" class="check" data-change="did" data-id="${h.id}" ${h.days.includes(today()) ? 'checked' : ''}> <span>${T('Did it today')}</span></label>`))}</div>` : card('', empty('🎨', T('Add something you enjoy.')))}`;
  },
  actions: {
    try() { if (!S.hobbies.length) return toast(T('Add a hobby first'), 'error'); const h = S.hobbies[Math.floor(Math.random() * S.hobbies.length)]; toast(T('Try 15 minutes of {name}', { name: h.name }), 'ok'); },
    'new-hobby'() { addItem('hobbies', T('Add'), [{ name: 'name', label: T('Hobby name'), required: true }], { enjoyment: 3, desire: 3, days: [] }); }
  },
  changes: {
    rate(el) { S.hobbies.find(h => h.id === el.dataset.id)[el.dataset.sub] = Number(el.value); save(); render(); },
    did(el) { const h = S.hobbies.find(x => x.id === el.dataset.id); h.days = h.days.filter(d => d !== today()); if (el.checked) h.days.push(today()); save(); render(); }
  }
};
PAGES.library = {
  title: 'Library',
  render: () => listCard(T('Saved notes'), 'library', S.library, i => html`<small>${T(i.type)}${i.tags ? ' · ' + i.tags : ''}</small><b>${i.title}</b><p class="pre small">${i.content}</p>`, 'new-note', T('Keep lessons, quotes and ideas here.'), '🔖'),
  actions: {
    'new-note'() { addItem('library', T('Save note'), [{ name: 'title', label: T('Title'), required: true }, { name: 'type', label: T('Type'), type: 'select', options: ['Lesson', 'Quote', 'Book Note', 'Idea'] }, { name: 'tags', label: T('Tags (comma separated)') }, { name: 'content', label: T('Content'), type: 'textarea', required: true }]); }
  }
};
