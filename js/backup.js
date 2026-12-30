'use strict';
/* Backups: files the user keeps (plain or password-encrypted) and automatic snapshots on this device. */
const Backup = (() => {
  const DB = 'sadhana-backups', STORE = 'snapshots', KEEP = 7, LAST = 'sadhana_last_backup';
  const stamp = () => `${today()}-${nowHM().replace(':', '')}`;

  /* The PIN is never put in a backup. */
  const payload = () => ({ ...S, settings: { ...S.settings, pinHash: '', pinSalt: '', pinLength: 0, pinEnabled: false } });
  const hasData = () => LIST_KEYS.some(k => S[k].length) || Object.keys(S.wellness).length > 0;

  /* ---------- snapshots (IndexedDB) ---------- */
  function db() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function run(mode, work) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, mode), req = work(tx.objectStore(STORE));
      tx.oncomplete = () => { d.close(); resolve(req?.result); };
      tx.onerror = tx.onabort = () => { d.close(); reject(tx.error); };
    });
  }
  const list = async () => { try { return (await run('readonly', s => s.getAll())).sort((a, b) => b.at - a.at); } catch { return []; } };
  async function snapshot(reason = 'auto') {
    if (!hasData()) return false;
    /* One automatic snapshot per day, refreshed through the day; safety copies are kept separately. */
    const id = reason === 'auto' ? today() : `${today()}-${reason}-${Date.now()}`;
    try {
      await run('readwrite', s => s.put({ id, reason, at: Date.now(), items: countItems(S), json: JSON.stringify(payload()) }));
      const old = (await list()).slice(KEEP);
      if (old.length) await run('readwrite', s => { old.forEach(o => s.delete(o.id)); });
      return true;
    } catch { return false; }
  }
  const remove = () => run('readwrite', s => s.clear()).catch(() => {});
  const countItems = data => LIST_KEYS.reduce((n, k) => n + (data[k]?.length || 0), 0);

  /* ---------- files ---------- */
  async function encrypt(text, password) {
    const salt = randomHex(16), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await pbkdf2(password, salt, 'key');
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
    return JSON.stringify({ app: 'sadhana', encrypted: 1, salt, iv: hex(iv), data: hex(data) });
  }
  async function decrypt(box, password) {
    const key = await pbkdf2(password, box.salt, 'key');
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(box.iv) }, key, unhex(box.data)));
  }
  async function file(password) {
    const json = JSON.stringify(payload(), null, password ? 0 : 2);
    return { name: `sadhana-backup-${stamp()}${password ? '-encrypted' : ''}.json`, text: password ? await encrypt(json, password) : json };
  }
  function markDone() { try { localStorage.setItem(LAST, today()); } catch { } }
  const lastDate = () => { try { return localStorage.getItem(LAST) || ''; } catch { return ''; } };
  const overdue = () => countItems(S) >= 5 && (!lastDate() || lastDate() < addDays(today(), -7));

  /* ---------- restore ---------- */
  const valid = d => isObj(d) && isObj(d.settings) && Array.isArray(d.tasks);
  /* merge: keep what is here, add only what is missing. */
  function merge(incoming) {
    const next = migrate(incoming);
    let added = 0;
    LIST_KEYS.forEach(k => {
      const sig = x => x.id || JSON.stringify(x);
      const have = new Set(S[k].map(sig));
      const extra = next[k].filter(x => !have.has(sig(x)));
      S[k].push(...extra); added += extra.length;
    });
    Object.entries(next.fixedDone).forEach(([d, ids]) => S.fixedDone[d] = [...new Set([...(S.fixedDone[d] || []), ...ids])]);
    ['moodLog', 'wellness', 'challenges', 'journeys'].forEach(k => S[k] = { ...next[k], ...S[k] });
    S.habits.forEach(h => { const other = next.habits.find(x => x.id === h.id); if (other) h.completions = { ...other.completions, ...h.completions }; });
    S.skills.forEach(s => { const other = next.skills.find(x => x.id === s.id); if (other) s.log.push(...other.log.filter(e => !s.log.some(x => x.id === e.id))); });
    S.settings.vault ||= next.settings.vault;
    return added;
  }
  /* A backup must not change this device's lock. */
  function replace(incoming) {
    const keep = { pinEnabled: S.settings.pinEnabled, pinHash: S.settings.pinHash, pinSalt: S.settings.pinSalt, pinLength: S.settings.pinLength };
    const vault = S.settings.vault, lockedHere = S.journal.filter(j => j.private);
    S = migrate(incoming);
    Object.assign(S.settings, keep);
    if (!S.settings.vault && !lockedHere.length) S.settings.vault = vault;
  }
  /* Private entries from a different passphrase cannot be mixed into this journal. */
  const vaultClash = d => !!(S.settings.vault && d.settings.vault && S.settings.vault.salt !== d.settings.vault.salt && d.journal?.some(j => j.private));

  const csv = rows => '\ufeff' + rows.map(r => r.map(v => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // stop spreadsheets running cells as formulas
    return `"${t.replace(/"/g, '""')}"`;
  }).join(',')).join('\r\n');

  return { payload, snapshot, list, remove, file, decrypt, markDone, lastDate, overdue, valid, merge, replace, vaultClash, csv, countItems };
})();
