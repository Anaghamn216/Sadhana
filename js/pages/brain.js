'use strict';
let dump = '', found = null;

PAGES.brain = {
  title: 'Brain Dump',
  render() {
    return html`
      ${card(T('What is on your mind?'), html`
        <p class="muted">${T('Write everything: worries, tasks, deadlines, goals. Sadhana sorts it on this device. You review it before anything is saved.')}</p>
        <form class="form" data-form="analyse">
          <textarea name="text" data-input="dump" rows="6" required aria-label="${T('What is on your mind?')}" placeholder="${L('I have an exam on Friday, need to finish my project by 5 Jan, want to start exercising and I feel stressed.', 'ನಾಳೆ ಪರೀಕ್ಷೆ ಇದೆ, ಓದಬೇಕು. ಒತ್ತಡ ಆಗುತ್ತಿದೆ.')}">${dump}</textarea>
          <div class="row wrap"><button class="btn primary">${T('Make my plan')}</button>${btn('🎙 ' + T('Speak'), 'voice')}</div>
        </form>`)}
      ${found ? review() : ''}`;
  },
  actions: {
    voice() { voiceInto(document.querySelector('[name="text"]')); },
    discard() { found = null; render(); }
  },
  inputs: { dump(el) { dump = el.value; } },
  forms: {
    analyse(v) {
      dump = v.text; found = Brain.analyse(v.text);
      render();
      document.getElementById('review')?.scrollIntoView({ behavior: 'smooth' });
    },
    approve(_, form) {
      const rows = [...form.querySelectorAll('[data-row]')].filter(r => r.querySelector('[name="use"]').checked);
      let n = 0;
      for (const r of rows) {
        const get = name => r.querySelector(`[name="${name}"]`)?.value.trim() || '';
        const item = found.items[r.dataset.row], title = get('title'), type = get('type');
        if (!title) continue;
        if (type === 'task') S.tasks.push(newTask({ title, dueDate: get('date'), dueTime: get('time'), priority: get('priority') || 'Medium', duration: item.mins || 30, subtasks: (item.subtasks || []).map(text => ({ id: uid(), text, done: false })) }));
        else if (type === 'goal') S.goals.unshift({ id: uid(), title, category: 'Personal growth', why: '', progress: 0, targetDate: get('date'), dailyAction: '', steps: [] });
        else S.habits.push({ id: uid(), created: today(), name: title, kind: 'good', completions: {}, days: [0, 1, 2, 3, 4, 5, 6] });
        n++;
      }
      if (!n) return toast(T('Select at least one item'), 'error');
      if (form.elements.mood?.checked) logMood(found.emotions[0], { note: found.worries.join('. ').slice(0, 300) });
      found = null; dump = ''; save(); render(); toast(T('{n} items added to your plan', { n }), 'ok');
    }
  }
};

function review() {
  if (found.crisis) return html`<div id="review">${helpCard()}</div>`;
  if (!found.items.length && !found.emotions.length) return html`<div id="review">${card('', empty('🤔', T('I could not find tasks or goals. Try one idea per sentence.')))}</div>`;
  return html`<div id="review">
    ${card(T('Review your plan'), html`
      ${found.emotions.length ? html`<p>${T('Feelings noticed')}: ${found.emotions.map(e => html`<span class="tag">${T(e)}</span> `)}</p>` : ''}
      ${found.worries.length ? html`<p class="muted small">${T('Worries')}: ${found.worries.join(' · ')}</p>` : ''}
      <form data-form="approve">
        ${found.items.map((it, i) => html`<fieldset class="review-row" data-row="${i}"><legend class="sr">${it.title}</legend>
          <input type="checkbox" class="check" name="use" checked aria-label="${T('Include')}">
          <select name="type" aria-label="${T('Type')}">${['task', 'goal', 'habit'].map(x => html`<option value="${x}" ${x === it.type ? 'selected' : ''}>${T(x[0].toUpperCase() + x.slice(1))}</option>`)}</select>
          <input name="title" class="grow" value="${it.title}" aria-label="${T('Title')}">
          <input type="date" name="date" value="${it.date || ''}" aria-label="${T('Date')}">
          <input type="time" name="time" value="${it.time || ''}" aria-label="${T('Time')}">
          <select name="priority" aria-label="${T('Priority')}">${['High', 'Medium', 'Low'].map(p => html`<option value="${p}" ${p === (it.priority || 'Medium') ? 'selected' : ''}>${T(p)}</option>`)}</select>
          ${it.subtasks?.length ? html`<small class="full">${T('Small steps')}: ${it.subtasks.join(' → ')}</small>` : ''}
        </fieldset>`)}
        ${found.emotions.length ? html`<label class="row"><input type="checkbox" class="check" name="mood"> <span>${T('Also record this feeling in my mood log')}</span></label>` : ''}
        <p class="row wrap">${found.items.length ? html`<button class="btn primary">${T('Approve and add')}</button>` : ''}${btn(T('Discard'), 'discard')}</p>
      </form>`)}
  </div>`;
}
