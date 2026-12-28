'use strict';
/* Small helpers shared by every file. */
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dkey();
const parseDay = k => new Date(k + 'T00:00:00');
const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dkey(d); };
const lastDays = (n, end = today()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
const weekStart = (k = today()) => addDays(k, -((parseDay(k).getDay() + 6) % 7));
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMin = hm => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + m; };
const toHM = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const uid = () => 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
const sum = (a, f = x => x) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number(n) || 0));

/* html`` escapes every value unless it is already safe markup. */
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Safe(String(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const part = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(part).join('') : (v === false || v === null || v === undefined) ? '' : esc(v);
const html = (strings, ...values) => new Safe(strings.reduce((out, s, i) => out + s + (i < values.length ? part(values[i]) : ''), ''));

const download = (name, text, type) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const CRISIS_RE = /suicid|kill(ing)? myself|end (my )?life|end it all|self.?harm|hurt(ing)? myself|want to die|wanna die|don'?t want to (live|be alive)|no reason to live|better off without me|ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು|ಸಾಯುವ|ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ|saaya?beku/i;
