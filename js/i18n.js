'use strict';
/* English text is the key. To add a language, add LANGS.xx = { 'English text': '...' }. */
const LANGS = { en: {} };
const LANG_NAMES = { en: 'English', kn: 'ಕನ್ನಡ' };
const lang = () => (typeof S !== 'undefined' && S && LANGS[S.settings.lang]) ? S.settings.lang : 'en';
const T = (text, vars) => {
  let out = LANGS[lang()][text] || text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(v);
  return out;
};
const L = (en, kn) => lang() === 'kn' ? kn : en;
const locale = () => lang() === 'kn' ? 'kn-IN' : 'en-IN';
const fmtDay = (k, opts = { day: 'numeric', month: 'short' }) => k ? parseDay(k).toLocaleDateString(locale(), opts) : T('No date');
