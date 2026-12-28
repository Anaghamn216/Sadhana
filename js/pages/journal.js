'use strict';
let journalFilter = '', journalQuery = '';
const JTYPES = ['Morning', 'Evening', 'Gratitude', 'Emotion', 'Thought', 'Achievement', 'Lesson', 'Free-Write'];
const PROMPTS = {
  Morning: ['What are your top 3 priorities today?', 'ಇಂದಿನ ನಿಮ್ಮ 3 ಪ್ರಮುಖ ಆದ್ಯತೆಗಳೇನು?'],
  Evening: ['What went well today, and what will you change tomorrow?', 'ಇಂದು ಯಾವುದು ಚೆನ್ನಾಗಿತ್ತು? ನಾಳೆ ಏನು ಬದಲಿಸುವಿರಿ?'],
  Gratitude: ['Name three things you are grateful for.', 'ನೀವು ಕೃತಜ್ಞರಾಗಿರುವ ಮೂರು ವಿಷಯಗಳನ್ನು ಬರೆಯಿರಿ.'],
  Emotion: ['What did you feel, and what do you need now?', 'ನಿಮಗೆ ಏನನಿಸಿತು? ಈಗ ಏನು ಬೇಕು?'],
  Thought: ['Which thought kept returning? Is it a fact?', 'ಯಾವ ಆಲೋಚನೆ ಮತ್ತೆ ಮತ್ತೆ ಬಂತು? ಅದು ಸತ್ಯವೇ?'],
  Achievement: ['What did you manage to do, however small?', 'ಸಣ್ಣದಾದರೂ, ನೀವು ಏನು ಸಾಧಿಸಿದಿರಿ?'],
  Lesson: ['What did you learn?', 'ನೀವು ಏನು ಕಲಿತಿರಿ?'],
  'Free-Write': ['Write freely.', 'ಮನಸ್ಸಿಗೆ ಬಂದದ್ದನ್ನು ಬರೆಯಿರಿ.']
};

let journalDraft = null; // kept in memory if the passphrase prompt is closed
function journalForm(type = 'Free-Write', entry = null) {
  const draft = !entry && journalDraft?.kind === type ? journalDraft : null;
  const kind = entry?.type || type;
  const prompt_ = L(...(PROMPTS[kind] || PROMPTS['Free-Write']));
  editForm(`${T(kind)} · ${T('Journal')}`, [
    { name: 'content', label: prompt_, type: 'textarea', rows: 7, required: true, value: entry ? (entry.private ? vaultOpen.get(entry.id) : entry.content) : draft?.content || '' },
    { name: 'mood', label: T('Mood'), type: 'select', options: [...new Set(['Calm', 'Hopeful', 'Focused', 'Grateful', 'Tired', 'Overwhelmed', 'Sad', 'Anxious', 'Angry', ...(entry?.mood ? [entry.mood] : [])])], value: entry?.mood || draft?.mood || 'Calm' },
    { name: 'tags', label: T('Tags (comma separated)'), value: entry?.tags || draft?.tags },
    { name: 'private', label: '🔒 ' + T('Private: encrypt with my journal passphrase'), type: 'checkbox', value: entry?.private || draft?.private }
  ], async v => {
    const j = entry || { id: uid(), date: today(), type: kind };
    const text = v.content;
    const store = async () => {
      Object.assign(j, { mood: v.mood, tags: v.tags, private: v.private, content: v.private ? '' : text, reflection: '' });
      if (v.private) { j.box = await encryptText(text); vaultOpen.set(j.id, text); } else delete j.box;
      if (!entry) { S.journal.unshift(j); journalDraft = null; }
      save(); render(); toast(T('Journal saved'), 'ok');
      if (CRISIS_RE.test(text)) openModal(T('Support'), helpCard());
    };
    if (v.private && !vaultKey) {
      if (!entry) journalDraft = { kind, ...v };
      unlockVault(store);
      return false;
    }
    closeModal();
    await store();
    return false;
  });
  document.querySelector('#modal-body textarea').insertAdjacentHTML('afterend', part(btn('🎙 ' + T('Speak'), 'journal-voice')));
}

function journalResults() {
  const q = journalQuery.toLowerCase();
  const list = S.journal.filter(j => (!journalFilter || j.type === journalFilter) && (!q || `${j.private ? vaultOpen.get(j.id) || '' : j.content} ${j.mood} ${j.tags || ''} ${j.type}`.toLowerCase().includes(q))).slice(0, 100);
  if (!list.length) return card('', empty('📔', T('No entries yet. A few lines are enough.')));
  return list.map(j => {
    const text = j.private ? vaultOpen.get(j.id) : j.content;
    return card('', html`<div class="row between"><small><b>${T(j.type)}</b> · ${T(j.mood)} · ${fmtDay(j.date)} ${j.private ? '🔒' : ''}</small>
      <span>${text !== undefined ? btn('✎', 'edit-entry', { id: j.id, kind: 'icon-btn', label: T('Edit') }) : ''}${xbtn('del-entry', j.id)}</span></div>
      ${text === undefined ? btn(T('Unlock to read'), 'unlock', { kind: 'soft' }) : html`<p class="pre">${text}</p>`}
      ${j.tags ? html`<p>${j.tags.split(',').map(x => x.trim()).filter(Boolean).map(x => html`<span class="tag">#${x}</span> `)}</p>` : ''}`);
  });
}
function reviewText(days) {
  const range = lastDays(days), moods = S.moods.filter(m => range.includes(m.date));
  const freq = {}; moods.forEach(m => freq[m.emotion] = (freq[m.emotion] || 0) + 1);
  const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0];
  const rec = allRecords().filter(r => range.includes(r.date));
  return `${T('Tasks done')}: ${rec.filter(r => r.type === 'Task').length} · ${T('Habit check-ins')}: ${rec.filter(r => r.type === 'Habit').length} · ${T('Focus minutes')}: ${sum(S.focus.filter(f => range.includes(f.date)), f => f.mins)}${top ? ` · ${T('Most frequent mood')}: ${T(top)}` : ''}`;
}

PAGES.journal = {
  title: 'Journal',
  render() {
    return html`
      ${card(T('Write'), html`<div class="chips">${JTYPES.map(t => html`<button type="button" class="chip" data-act="write" data-arg="${t}">${T(t)}</button>`)}</div>`)}
      <div class="row wrap"><input type="search" class="grow" data-input="journal-search" value="${journalQuery}" placeholder="${T('Search words or tags')}" aria-label="${T('Search words or tags')}">
        <select data-change="journal-filter" aria-label="${T('Type')}"><option value="">${T('All')}</option>${JTYPES.map(t => html`<option value="${t}" ${t === journalFilter ? 'selected' : ''}>${T(t)}</option>`)}</select>
        ${vaultKey ? btn('🔒 ' + T('Lock private'), 'lock-vault') : ''}${btn(T('Export'), 'export-journal')}</div>
      <div id="results">${journalResults()}</div>
      ${card(T('Reviews'), html`<p class="small"><b>${T('This week')}:</b> ${reviewText(7)}</p><p class="small"><b>${T('This month')}:</b> ${reviewText(30)}</p>
        <p class="row wrap">${btn(T('Write weekly review'), 'review', { arg: 7 })}${btn(T('Write monthly review'), 'review', { arg: 30 })}</p>
        ${S.reviews.slice(0, 6).map(r => html`<details data-key="${r.id}"><summary>${fmtDay(r.date)} · ${T(r.days > 7 ? 'Monthly review' : 'Weekly review')}</summary><p class="small muted">${r.summary}</p><p class="pre">${r.text}</p></details>`)}`)}`;
  },
  actions: {
    write(el) { journalForm(el.dataset.arg); },
    unlock() { unlockVault(render); },
    'lock-vault'() { lockVault(); render(); },
    'edit-entry'(el) { journalForm(null, S.journal.find(j => j.id === el.dataset.id)); },
    'del-entry'(el) { if (confirm(T('Delete this entry?'))) { S.journal = S.journal.filter(j => j.id !== el.dataset.id); vaultOpen.delete(el.dataset.id); save(); render(); } },
    'export-journal'() {
      if (!S.journal.length) return toast(T('Nothing to export yet'), 'error');
      download(`sadhana-journal-${today()}.txt`, S.journal.map(j => `${j.date} | ${j.type} | ${j.mood}\n${j.private ? (vaultOpen.get(j.id) ?? '[private, locked]') : j.content}`).join('\n\n---\n\n'), 'text/plain');
    },
    review(el) {
      const days = Number(el.dataset.arg);
      editForm(T(days > 7 ? 'Monthly review' : 'Weekly review'), [{ name: 'text', label: T('What worked, what did not, and what is next?'), type: 'textarea', rows: 6, required: true }],
        v => { S.reviews.unshift({ id: uid(), date: today(), days, summary: reviewText(days), text: v.text }); });
    }
  },
  inputs: { 'journal-search'(el) { journalQuery = el.value; document.getElementById('results').innerHTML = part(journalResults()); } },
  changes: { 'journal-filter'(el) { journalFilter = el.value; render(); } }
};
