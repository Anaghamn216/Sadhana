'use strict';
/* Backup and restore screen. */
let snapshots = [];
const loadSnapshots = () => Backup.list().then(list => {
  const changed = list.map(s => s.id + s.at).join() !== snapshots.map(s => s.id + s.at).join();
  snapshots = list;
  if (changed && currentRoute() === 'data') render();
});

async function finishRestore(data, mode) {
  if (!Backup.valid(data)) return toast(T('This is not a Sadhana backup'), 'error');
  if (mode === 'merge' && Backup.vaultClash(data)) return toast(T('This backup uses a different journal passphrase. Use Replace instead.'), 'error');
  if (!confirm(mode === 'merge' ? T('Add missing items from this backup to your data?') : T('Replace all current data with this backup?'))) return;
  await Backup.snapshot('before-restore');
  let message = T('Backup restored');
  if (mode === 'merge') message = T('{n} items added from backup', { n: Backup.merge(data) });
  else Backup.replace(data);
  lockVault(); save(); applyChrome(); closeModal(); render(); loadSnapshots(); toast(message, 'ok');
}

function readBackup(file, mode) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch { return toast(T('This file is not valid JSON'), 'error'); }
    if (data?.encrypted && data.app === 'sadhana') {
      return editForm(T('Encrypted backup'), [{ name: 'pass', label: T('Backup password'), type: 'password', required: true }], async v => {
        let plain;
        try { plain = JSON.parse(await Backup.decrypt(data, v.pass)); } catch { toast(T('Wrong password or damaged file'), 'error'); return false; }
        closeModal();
        await finishRestore(plain, mode);
        return false;
      }, T('Continue'));
    }
    finishRestore(data, mode);
  };
  reader.readAsText(file);
}

async function shareBackup() {
  const f = await Backup.file();
  const share = new File([f.text], f.name, { type: 'application/json' });
  try { await navigator.share({ files: [share], title: 'Sadhana backup' }); Backup.markDone(); render(); }
  catch (e) { if (e.name !== 'AbortError') toast(T('Sharing is not available. Use Download instead.'), 'error'); }
}

PAGES.data = {
  title: 'Backup and restore',
  render() {
    const last = Backup.lastDate();
    const canShare = !!navigator.canShare?.({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] });
    return html`
      <p class="notice">${T('Your data lives only in this browser. Clearing browser data or losing the device deletes it, including snapshots. Keep a backup file somewhere else.')}</p>
      ${card(T('Back up'), html`<p class="muted small">${last ? `${T('Last backup file')}: ${fmtDay(last, { day: 'numeric', month: 'long', year: 'numeric' })}` : T('You have not saved a backup file yet.')} · ${Backup.countItems(S)} ${T('items')}</p>
        <p class="row wrap">${btn('⬇ ' + T('Download backup'), 'backup', { kind: 'primary' })}${hasCrypto() ? btn('🔒 ' + T('Password-protected backup'), 'backup-locked') : ''}${canShare ? btn('📤 ' + T('Share backup'), 'share') : ''}</p>`)}
      ${card(T('Restore from a file'), html`<p class="muted small">${T('Replace swaps everything for the backup. Merge keeps your data and adds what is missing. A safety snapshot is taken first.')}</p>
        <p class="row wrap"><label class="btn">${T('Replace with backup')}<input type="file" accept=".json,application/json" class="sr" data-change="restore"></label>
        <label class="btn">${T('Merge backup')}<input type="file" accept=".json,application/json" class="sr" data-change="merge"></label></p>`)}
      ${card(T('Automatic snapshots on this device'), html`<p class="muted small">${T('Saved daily as you use the app; the last 7 are kept. They may still hold items you deleted.')}</p>
        ${snapshots.length ? html`<ul class="list">${snapshots.map(s => html`<li><div class="grow"><b>${new Date(s.at).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })}</b><small>${s.reason === 'auto' ? T('Daily') : T('Safety copy')} · ${s.items} ${T('items')}</small></div>${btn(T('Restore'), 'restore-snap', { id: s.id })}</li>`)}</ul>` : empty('🗂️', T('No snapshots yet.'))}
        <p class="row wrap">${btn(T('Snapshot now'), 'snap')}${snapshots.length ? btn(T('Delete snapshots'), 'clear-snaps', { kind: 'danger' }) : ''}</p>`)}
      ${card(T('Export for spreadsheets'), html`<p class="row wrap">${btn(T('Tasks (CSV)'), 'csv-tasks')}${btn(T('Expenses (CSV)'), 'csv-expenses')}${btn(T('History'), 'go', { arg: 'history' })}</p>`)}`;
  },
  after() { loadSnapshots(); },
  actions: {
    async backup() { const f = await Backup.file(); download(f.name, f.text, 'application/json'); Backup.markDone(); render(); },
    'backup-locked'() {
      editForm(T('Password-protected backup'), [
        { name: 'a', label: T('Backup password (at least 8 characters). It cannot be recovered.'), type: 'password', required: true },
        { name: 'b', label: T('Type the password again'), type: 'password', required: true }
      ], async v => {
        if (v.a.length < 8) { toast(T('Use at least 8 characters'), 'error'); return false; }
        if (v.a !== v.b) { toast(T('Passwords do not match'), 'error'); return false; }
        const f = await Backup.file(v.a); download(f.name, f.text, 'application/json'); Backup.markDone();
      }, T('Download backup'));
    },
    share() { shareBackup(); },
    async snap() { const done = await Backup.snapshot('manual'); toast(done ? T('Snapshot saved') : T('Nothing to snapshot, or storage is unavailable'), done ? 'ok' : 'error'); loadSnapshots(); },
    'restore-snap'(el) { const s = snapshots.find(x => x.id === el.dataset.id); if (s) finishRestore(JSON.parse(s.json), 'replace'); },
    async 'clear-snaps'() { if (!confirm(T('Delete all snapshots on this device?'))) return; await Backup.remove(); loadSnapshots(); },
    'csv-tasks'() { download(`sadhana-tasks-${today()}.csv`, Backup.csv([['Title', 'Due date', 'Time', 'Priority', 'Category', 'Project', 'Done on', 'Notes'], ...S.tasks.map(t => [t.title, t.dueDate, t.dueTime, t.priority, t.category, t.project, t.doneAt, t.description])]), 'text/csv'); },
    'csv-expenses'() { download(`sadhana-expenses-${today()}.csv`, Backup.csv([['Date', 'Amount', 'Category', 'Notes'], ...S.expenses.map(e => [e.date, e.amount, e.category, e.note])]), 'text/csv'); }
  },
  changes: {
    restore(el) { if (el.files[0]) readBackup(el.files[0], 'replace'); el.value = ''; },
    merge(el) { if (el.files[0]) readBackup(el.files[0], 'merge'); el.value = ''; }
  }
};
