'use strict';
/* PIN screen lock, and real encryption for journal entries marked private. */
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array(s.match(/../g).map(x => parseInt(x, 16)));
const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const hasCrypto = () => !!(window.crypto && crypto.subtle);

async function pbkdf2(secret, salt, usage) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const params = { name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 150000 };
  return usage === 'key'
    ? crypto.subtle.deriveKey(params, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    : hex(await crypto.subtle.deriveBits(params, base, 256));
}
/* Format used by version 1, so old PINs still unlock. */
async function legacyHash(pin) {
  if (hasCrypto()) return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin + '::mylifeos_salt')));
  let h = 2166136261;
  for (const ch of pin) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
async function setPin(pin) {
  if (hasCrypto()) { S.settings.pinSalt = randomHex(16); S.settings.pinHash = await pbkdf2(pin, S.settings.pinSalt); }
  else { S.settings.pinSalt = ''; S.settings.pinHash = await legacyHash(pin); }
  S.settings.pinEnabled = true;
  S.settings.pinLength = pin.length;
  save();
}
async function verifyPin(pin) {
  if (S.settings.pinSalt) return hasCrypto() && await pbkdf2(pin, S.settings.pinSalt) === S.settings.pinHash;
  const ok = await legacyHash(pin) === S.settings.pinHash;
  if (ok && hasCrypto()) await setPin(pin);
  return ok;
}

/* ---------- lock screen ---------- */
const lock = { open: false, pin: '', mode: 'unlock', first: '', fails: 0, until: 0, busy: false, then: null };
/* Wrong-try count and lockout survive a reload. */
const LOCK_KEY = 'sadhana_lock';
try { const saved = JSON.parse(localStorage.getItem(LOCK_KEY)); if (saved) Object.assign(lock, { fails: saved.fails || 0, until: saved.until || 0 }); } catch { }
const saveTries = () => localStorage.setItem(LOCK_KEY, JSON.stringify({ fails: lock.fails, until: lock.until }));
const lockEl = () => document.getElementById('lock');

/* mode: unlock | create | verify (confirm current PIN before a change) */
function showLock(mode = 'unlock', then = null) {
  /* Auto-lock keeps an open form underneath, so unsaved writing is not lost. */
  if (mode !== 'unlock') closeModal();
  document.getElementById('modal').inert = true;
  Object.assign(lock, { open: true, pin: '', mode, first: '', then });
  document.getElementById('app').inert = true;
  lockEl().hidden = false;
  document.body.classList.add('locked');
  drawLock();
  lockEl().querySelector('button[data-key="1"]').focus();
}
function hideLock() {
  lock.open = false; lock.pin = '';
  lockEl().hidden = true;
  const modal = document.getElementById('modal');
  modal.inert = false;
  document.getElementById('app').inert = !modal.hidden;
  document.body.classList.remove('locked');
  resetIdle();
}
function drawLock(error = '') {
  const prompt = { unlock: T('Enter your PIN'), verify: T('Enter your current PIN'), create: lock.first ? T('Enter the new PIN again') : T('Choose a 4–6 digit PIN') }[lock.mode];
  document.getElementById('lock-prompt').textContent = prompt;
  document.getElementById('lock-error').textContent = error;
  document.getElementById('lock-dots').innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${i < lock.pin.length ? 'on' : ''}"></i>`).join('');
  document.getElementById('lock-ok').textContent = lock.mode === 'create' ? (lock.first ? T('Save PIN') : T('Next')) : T('Unlock');
  const cancel = document.getElementById('lock-cancel');
  cancel.hidden = lock.mode === 'unlock';
  cancel.textContent = S.settings.pinEnabled ? T('Cancel') : T('Skip for now');
  document.getElementById('lock-forgot').hidden = lock.mode === 'create';
  document.getElementById('lock-forgot').textContent = T('Forgot PIN?');
}
function lockKey(k) {
  if (lock.busy) return;
  if (k === 'back') lock.pin = lock.pin.slice(0, -1);
  else if (k === 'clear') lock.pin = '';
  else if (lock.pin.length < 6) lock.pin += k;
  drawLock();
  /* Check by itself only at the PIN's own length, so every wrong PIN is counted.
     Older PINs have no saved length: they check at 6 digits or with the Unlock button. */
  if (lock.mode !== 'create' && lock.pin.length === (S.settings.pinLength || 6)) tryPin();
}
async function tryPin() {
  if (lock.busy) return;
  const pin = lock.pin;
  const wait = Math.ceil((lock.until - Date.now()) / 1000);
  if (wait > 0) { lock.pin = ''; return drawLock(T('Too many tries. Wait {n} seconds.', { n: wait })); }
  if (lock.mode === 'create') {
    if (pin.length < 4) return drawLock(T('Enter at least 4 digits'));
    if (!lock.first) { lock.first = pin; lock.pin = ''; return drawLock(); }
    if (pin !== lock.first) { lock.first = ''; lock.pin = ''; return drawLock(T('PINs did not match. Start again.')); }
    lock.busy = true; await setPin(pin); lock.busy = false;
    hideLock(); toast(T('PIN lock is on'), 'ok'); return render();
  }
  if (pin.length < 4) return drawLock(T('Enter at least 4 digits'));
  lock.busy = true;
  const ok = await verifyPin(pin);
  lock.busy = false;
  if (!lock.open) return;
  if (ok) {
    lock.fails = 0; lock.until = 0; saveTries();
    if (!S.settings.pinLength) { S.settings.pinLength = pin.length; save(); }
    const then = lock.then; hideLock();
    return then ? then() : render();
  }
  lock.fails++;
  if (lock.fails % 5 === 0) lock.until = Date.now() + 30000;
  saveTries();
  lock.pin = ''; drawLock(T('Incorrect PIN'));
}
function forgotPin() {
  if (!confirm(T('The only way to reset a forgotten PIN is to erase all app data on this device. Erase everything?'))) return;
  if (prompt(T('Type DELETE to confirm')) !== 'DELETE') return;
  eraseAll();
}
async function eraseAll() {
  await Backup.remove();
  [STORAGE_KEY, STORAGE_KEY + '_before_v3', STORAGE_KEY + '_damaged', 'sadhana_timer', 'sadhana_last_backup', 'mylifeos_ai_key', LOCK_KEY].forEach(k => localStorage.removeItem(k));
  location.reload();
}

let idleTimer = null, hiddenAt = 0;
function resetIdle() {
  clearTimeout(idleTimer);
  const mins = Number(S.settings.idleMinutes);
  if (S.settings.pinEnabled && !lock.open && mins > 0) idleTimer = setTimeout(() => { lockVault(); showLock(); }, mins * 60000);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  const mins = Number(S.settings.idleMinutes);
  if (hiddenAt && S.settings.pinEnabled && !lock.open && mins > 0 && Date.now() - hiddenAt > mins * 60000) { lockVault(); showLock(); }
});

/* ---------- private journal vault ---------- */
let vaultKey = null;
const vaultOpen = new Map(); // entry id -> decrypted text, memory only
function lockVault() { vaultKey = null; vaultOpen.clear(); }
async function encryptText(text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vaultKey, new TextEncoder().encode(text));
  return { iv: hex(iv), data: hex(data) };
}
const decryptText = async box => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(box.iv) }, vaultKey, unhex(box.data)));

function unlockVault(then) {
  if (!hasCrypto()) return toast(T('Encryption needs HTTPS or localhost'), 'error');
  if (vaultKey) return then();
  const isNew = !S.settings.vault;
  editForm(isNew ? T('Create a journal passphrase') : T('Unlock private entries'), [
    { name: 'pass', label: isNew ? T('Passphrase (at least 8 characters). It cannot be recovered.') : T('Passphrase'), type: 'password', required: true }
  ], async v => {
    if (isNew && v.pass.length < 8) { toast(T('Use at least 8 characters'), 'error'); return false; }
    const salt = isNew ? randomHex(16) : S.settings.vault.salt;
    vaultKey = await pbkdf2(v.pass, salt, 'key');
    if (isNew) S.settings.vault = { salt, check: await encryptText('sadhana') };
    else try { await decryptText(S.settings.vault.check); }
    catch { vaultKey = null; toast(T('Wrong passphrase'), 'error'); return false; }
    for (const j of S.journal) if (j.private && j.box) try { vaultOpen.set(j.id, await decryptText(j.box)); } catch { }
    save(); closeModal(); then();
    return false;
  }, T('Continue'));
}
