'use strict';
let installPrompt = null, offlineReady = false;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (currentRoute() === 'settings') render(); });
function checkOffline() {
  if (location.protocol === 'file:') { offlineReady = true; return; }
  navigator.serviceWorker?.ready.then(() => { if (!offlineReady) { offlineReady = true; if (currentRoute() === 'settings') render(); } });
}

PAGES.settings = {
  title: 'Settings',
  render() {
    const s = S.settings;
    return html`
      ${card(T('You'), formHtml([
        { name: 'userName', label: T('Your name'), value: s.userName, maxlength: 40 },
        { name: 'lang', label: T('Language'), type: 'select', options: Object.entries(LANG_NAMES), value: s.lang },
        { name: 'theme', label: T('Theme'), type: 'select', options: [['light', T('Light')], ['dark', T('Dark')]], value: s.theme },
        { name: 'wake', label: T('Wake time'), type: 'time', value: s.wake, half: true },
        { name: 'bed', label: T('Bed time'), type: 'time', value: s.bed, half: true },
        { name: 'waterGoal', label: T('Daily water glasses'), type: 'number', min: 1, max: 30, value: s.waterGoal, half: true },
        { name: 'currency', label: T('Currency symbol'), value: s.currency, maxlength: 3, half: true }
      ], T('Save'), 'profile'))}
      ${card(T('PIN lock'), html`<p class="muted small">${T('The PIN hides the app from someone using your device. It does not encrypt your data. Only private journal entries are encrypted.')}</p>
        <p class="row wrap">${btn(s.pinEnabled ? T('Change PIN') : T('Turn on PIN'), 'pin', { kind: 'primary' })}${s.pinEnabled ? btn(T('Turn off PIN'), 'pin-off') : ''}</p>
        ${s.pinEnabled ? html`<label class="small">${T('Auto-lock after')} <select data-change="idle">${[1, 5, 15, 30, 0].map(n => html`<option value="${n}" ${n === Number(s.idleMinutes) ? 'selected' : ''}>${n ? `${n} ${T('minutes')}` : T('Never')}</option>`)}</select></label>` : ''}`)}
      ${card(T('Offline'), html`<p class="small">${offlineReady ? '✅ ' + T('Ready to use without internet.') : '⏳ ' + T('Open the app once with internet, served over https, to save it for offline use.')}</p>
        <p class="muted small">${T('Sadhana sends none of your data anywhere. Voice typing is the exception: some browsers send audio to their own service, and it may need internet.')}</p>
        ${installPrompt ? html`<p>${btn('📲 ' + T('Install app'), 'install', { kind: 'primary' })}</p>` : ''}`)}
      ${card(T('Your data'), html`<p class="row wrap">${btn(T('Backup and restore'), 'go', { arg: 'data', kind: 'primary' })}${btn(T('History'), 'go', { arg: 'history' })}${btn(T('Run setup again'), 'onboard')}${btn(T('Erase all data'), 'erase', { kind: 'danger' })}</p>`)}`;
  },
  after() { checkOffline(); },
  actions: {
    pin() { S.settings.pinEnabled ? showLock('verify', () => showLock('create')) : showLock('create'); },
    'pin-off'() { showLock('verify', () => { Object.assign(S.settings, { pinEnabled: false, pinHash: '', pinSalt: '', pinLength: 0 }); save(); render(); toast(T('PIN lock is off')); }); },
    async install() { const p = installPrompt; installPrompt = null; await p.prompt(); render(); },
    onboard() { onboarding(); },
    erase() { if (confirm(T('Erase all Sadhana data on this device? This cannot be undone.')) && prompt(T('Type DELETE to confirm')) === 'DELETE') eraseAll(); }
  },
  changes: {
    idle(el) { S.settings.idleMinutes = Number(el.value); save(); resetIdle(); }
  },
  forms: {
    profile(v) {
      Object.assign(S.settings, { ...v, waterGoal: clamp(v.waterGoal || 8, 1, 30), wake: v.wake || '06:30', bed: v.bed || '22:30' });
      save(); applyChrome(); render(); toast(T('Saved'), 'ok');
    }
  }
};

/* ---------- first-run setup; every question is optional ---------- */
function onboarding() {
  const s = S.settings;
  editForm(T('Welcome to Sadhana'), [
    { name: 'lang', label: 'Language / ಭಾಷೆ', type: 'select', options: Object.entries(LANG_NAMES), value: s.lang },
    { name: 'userName', label: T('What should we call you?'), value: s.userName },
    { name: 'goal', label: T('One goal you care about'), placeholder: T('Optional') },
    { name: 'challenge', label: T('Your biggest challenge'), type: 'select', options: [['', T('Skip')], ...['Stress', 'Procrastination', 'Poor sleep', 'Too many tasks', 'Low confidence'].map(x => [x, T(x)])] },
    { name: 'wake', label: T('Wake time'), type: 'time', value: s.wake, half: true },
    { name: 'bed', label: T('Bed time'), type: 'time', value: s.bed, half: true },
    { name: 'interest', label: T('Something you enjoy'), placeholder: T('Optional') },
    { name: 'remind', label: T('Add a gentle evening reflection routine'), type: 'checkbox' }
  ], v => {
    Object.assign(s, { lang: v.lang, userName: v.userName, wake: v.wake || s.wake, bed: v.bed || s.bed, onboarded: true });
    if (v.challenge) s.challenges = [v.challenge];
    if (v.goal) S.goals.push({ id: uid(), title: v.goal, category: 'Personal growth', progress: 0, steps: [], why: '', dailyAction: '', targetDate: '' });
    if (v.interest) S.hobbies.push({ id: uid(), name: v.interest, enjoyment: 3, desire: 3, days: [] });
    if (v.remind && !S.fixed.some(f => f.title === T('Evening reflection'))) S.fixed.push({ id: uid(), title: T('Evening reflection'), time: '21:00', days: [0, 1, 2, 3, 4, 5, 6] });
    setTimeout(applyChrome);
  }, T('Start'));
  document.querySelector('#modal-body form').insertAdjacentHTML('beforeend', part(btn(T('Skip'), 'skip-onboard')));
}
