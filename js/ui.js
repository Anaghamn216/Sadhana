'use strict';
const PAGES = {};
const ICONS = {
  home: '<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  day: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  mind: '<path d="M12 21s-8-4.700-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 10c0 6.300-8 11-8 11z"/>',
  tasks: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  habits: '<path d="M20 11a8 8 0 0 0-14.500-4L3 9m0-5v5h5M4 13a8 8 0 0 0 14.500 4L21 15m0 5v-5h-5"/>',
  goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  journal: '<path d="M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zm0 0v14"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/>',
  coach: '<path d="M21 12a8 8 0 0 1-11.500 7L4 21l1.500-4.500A8 8 0 1 1 21 12z"/>',
  insights: '<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>',
  more: '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.700L3 8m0-5v5h5M12 7v5l3 2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  theme: '<path d="M20 15A8.500 8.500 0 0 1 9 4a8.500 8.500 0 1 0 11 11z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>'
};
const icon = name => raw(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`);

/* ---------- building blocks ---------- */
const card = (title, body, extra = '') => html`<section class="card ${extra}">${title ? html`<h2>${title}</h2>` : ''}${body}</section>`;
const empty = (emoji, text, action = '') => html`<div class="empty"><span aria-hidden="true">${emoji}</span><p>${text}</p>${action}</div>`;
const btn = (label, act, opts = {}) => html`<button type="button" class="btn ${opts.kind || ''}" data-act="${act}" ${opts.id ? raw(`data-id="${esc(opts.id)}"`) : ''} ${opts.arg !== undefined ? raw(`data-arg="${esc(opts.arg)}"`) : ''} ${opts.label ? raw(`aria-label="${esc(opts.label)}"`) : ''}>${label}</button>`;
const xbtn = (act, id, label = T('Delete')) => btn('✕', act, { id, kind: 'icon-btn danger', label });
const bar = (pct, label = '') => html`<div class="bar" role="progressbar" aria-label="${label || T('Progress')}" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${clamp(pct, 0, 100)}%"></i></div>`;
const stat = (label, value, sub = '') => html`<div class="card stat"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`;
const tabs = (list, current, act = 'tab') => html`<div class="tabs" role="group">${list.map(([id, label]) => html`<button type="button" class="${id === current ? 'on' : ''}" aria-pressed="${id === current}" data-act="${act}" data-arg="${id}">${label}</button>`)}</div>`;
const check = (act, id, done, label) => html`<input type="checkbox" class="check" data-change="${act}" data-id="${id}" ${done ? 'checked' : ''} aria-label="${label}">`;
const chart = (items, max, unit = '') => {
  const top = max || Math.max(1, ...items.map(i => i.value));
  return html`<div class="chart" role="img" aria-label="${items.map(i => `${i.label}: ${i.value}${unit}`).join(', ')}">${items.map(i => html`<div title="${i.label}: ${i.value}${unit}"><b>${i.value || ''}</b><i style="height:${clamp(i.value / top * 100, 0, 100)}%"></i><small>${i.label}</small></div>`)}</div>`;
};

/* ---------- forms ---------- */
function field(f, i) {
  const id = `f_${f.name}_${i}`, v = f.value ?? '';
  const attrs = raw([f.required ? 'required' : '', f.min !== undefined ? `min="${f.min}"` : '', f.max !== undefined ? `max="${f.max}"` : '', f.step ? `step="${f.step}"` : '', f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '', f.maxlength ? `maxlength="${f.maxlength}"` : ''].join(' '));
  let control;
  if (f.type === 'select') control = html`<select id="${id}" name="${f.name}">${f.options.map(o => { const [val, label] = Array.isArray(o) ? o : [o, T(o)]; return html`<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${label}</option>`; })}</select>`;
  else if (f.type === 'textarea') control = html`<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" ${attrs}>${v}</textarea>`;
  else if (f.type === 'checkbox') return html`<label class="row"><input type="checkbox" class="check" name="${f.name}" ${v ? 'checked' : ''}> <span>${f.label}</span></label>`;
  else control = html`<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${v}" ${attrs}>`;
  return html`<div class="field ${f.half ? 'half' : ''}"><label for="${id}">${f.label}</label>${control}</div>`;
}
const formHtml = (fields, submit, name) => html`<form class="form" ${name ? raw(`data-form="${name}"`) : ''}>${fields.map(field)}<button class="btn primary">${submit || T('Save')}</button></form>`;
function formValues(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
  }
  return o;
}

let lastFocus = null;
function openModal(title, body) {
  const m = document.getElementById('modal');
  if (m.hidden) lastFocus = document.activeElement;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = part(body);
  m.hidden = false;
  document.getElementById('app').inert = true;
  m.querySelector('#modal-body input, #modal-body textarea, #modal-body select, #modal-body button')?.focus();
}
function closeModal() {
  const m = document.getElementById('modal');
  if (m.hidden) return;
  m.hidden = true;
  document.getElementById('modal-body').innerHTML = '';
  stopBreathing?.();
  document.getElementById('app').inert = lock.open;
  lastFocus?.focus?.();
}
/* Modal form. onSubmit returns false to keep it open. */
function editForm(title, fields, onSubmit, submit) {
  openModal(title, formHtml(fields, submit));
  const form = document.querySelector('#modal-body form');
  form.addEventListener('submit', async e => {
    e.preventDefault(); e.stopPropagation();
    const values = formValues(form);
    if (fields.some(f => f.required && !values[f.name])) return toast(T('Please fill in the required fields'), 'error');
    if (await onSubmit(values) === false) return;
    save(); closeModal(); render();
  });
}

function toast(message, type = '') {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function voiceInto(el) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast(T('Voice input is not supported in this browser'), 'error');
  if (!navigator.onLine) return toast(T('Offline: use the microphone on your keyboard instead'), 'error');
  const rec = new SR();
  rec.lang = lang() === 'kn' ? 'kn-IN' : 'en-IN';
  rec.onresult = e => { el.value += (el.value ? ' ' : '') + e.results[0][0].transcript; el.dispatchEvent(new Event('input', { bubbles: true })); };
  rec.onerror = () => toast(T('Could not hear you. Check the microphone permission.'), 'error');
  try { rec.start(); toast(T('Listening…')); } catch { toast(T('Could not start voice input'), 'error'); }
}

const helpCard = () => html`<section class="card help" role="alert">
  <h2>${L('You do not have to handle this alone', 'ನೀವು ಇದನ್ನು ಒಬ್ಬರೇ ನಿಭಾಯಿಸಬೇಕಾಗಿಲ್ಲ')}</h2>
  <p>${L('Please talk to someone now. Tele-MANAS is free and available 24×7, with Kannada support. If you are in immediate danger, call 112 and ask someone you trust to stay with you.', 'ದಯವಿಟ್ಟು ಈಗಲೇ ಯಾರೊಂದಿಗಾದರೂ ಮಾತನಾಡಿ. Tele-MANAS ಉಚಿತ, 24×7 ಲಭ್ಯ, ಕನ್ನಡದಲ್ಲೂ ಇದೆ. ತಕ್ಷಣದ ಅಪಾಯವಿದ್ದರೆ 112 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಜೊತೆಗಿರಲು ಕೇಳಿ.')}</p>
  <p class="row"><a class="btn primary" href="tel:14416">📞 14416 Tele-MANAS</a><a class="btn" href="tel:112">📞 112</a></p>
</section>`;
