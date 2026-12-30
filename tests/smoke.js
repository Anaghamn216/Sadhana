/* Browser smoke test. Run: npm i --no-save playwright && node tests/smoke.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let failures = 0;
const ok = (cond, name) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) failures++; };

(async () => {
  const server = http.createServer((req, res) => {
    let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (file.endsWith(path.sep) || file === root) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => { res.writeHead(err ? 404 : 200, { 'Content-Type': types[path.extname(file)] || 'text/plain' }); res.end(data); });
  }).listen(0);
  const url = `http://localhost:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  const errors = [];
  async function open(options = {}, seed) {
    const context = await browser.newContext(options);
    if (seed) await context.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('mylifeos_v2_data', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(seed));
    const page = await context.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept(d.type() === 'prompt' ? 'DELETE' : undefined));
    await page.goto(url);
    return page;
  }
  const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('mylifeos_v2_data')));
  const goto = (page, r) => page.evaluate(r => { location.hash = '#/' + r; }, r).then(() => page.waitForTimeout(60));
  const click = (page, sel) => page.locator(sel).first().click();
  const submitModal = page => click(page, '#modal form button.primary');

  /* ---- first run ---- */
  let page = await open();
  ok(await page.isVisible('#modal'), 'first run shows optional setup');
  await click(page, '#modal [data-act="skip-onboard"]');
  const routes = await page.evaluate(() => Object.keys(PAGES));

  /* ---- add things ---- */
  await goto(page, 'tasks');
  await page.fill('[data-form="quick-task"] input', 'Pay electricity bill tomorrow 6pm');
  await click(page, '[data-form="quick-task"] button');
  let s = await state(page);
  ok(s.tasks[0]?.title === 'Pay electricity bill' && s.tasks[0].dueTime === '18:00', 'quick capture reads date and time: ' + JSON.stringify([s.tasks[0]?.title, s.tasks[0]?.dueDate, s.tasks[0]?.dueTime]));
  await click(page, '[data-act="new-task"]');
  await page.fill('#modal [name="title"]', 'Water plants <img src=x onerror=alert(1)>');
  await page.selectOption('#modal [name="repeat"]', 'daily');
  await page.fill('#modal [name="subtasks"]', 'Balcony\nKitchen');
  await submitModal(page);
  ok(await page.locator('#main img').count() === 0, 'user text is escaped');
  await click(page, '[data-act="tab"][data-arg="today"]');
  await click(page, '[data-change="task-done"]');
  s = await state(page);
  ok(s.tasks.filter(t => t.title.startsWith('Water')).length === 2, 'recurring task creates the next one');
  await click(page, '[data-act="tab"][data-arg="done"]');
  await click(page, '[data-change="task-done"]');
  s = await state(page);
  ok(s.tasks.filter(t => t.title.startsWith('Water')).length === 1, 'undo removes the spare recurrence');
  await page.locator('[data-input="task-search"]').pressSequentially('electric');
  ok(await page.locator('#results li').count() === 1 && await page.evaluate(() => document.activeElement.dataset.input === 'task-search'), 'search keeps focus while typing');

  await goto(page, 'brain');
  await page.fill('[name="text"]', 'I have an exam on Friday, need to finish my project by 5 Jan, I want to become fit and start exercise, call mom today and I feel stressed.');
  await click(page, '[data-form="analyse"] button.primary');
  const rows = await page.$$eval('[data-row]', r => r.map(x => [x.querySelector('[name=type]').value, x.querySelector('[name=title]').value, x.querySelector('[name=date]').value, x.querySelector('[name=time]').value]));
  console.log(rows);
  ok(rows.length >= 4 && rows.some(r => r[0] === 'goal') && rows.some(r => r[0] === 'habit'), 'brain dump finds tasks, a goal and habits');
  const before = (await state(page)).tasks.length;
  await click(page, '[data-form="approve"] button.primary');
  ok((await state(page)).tasks.length > before, 'nothing saved until approved, then saved');
  await goto(page, 'brain');
  await page.fill('[name="text"]', 'I want to die and I have an exam');
  await click(page, '[data-form="analyse"] button.primary');
  ok(await page.isVisible('.help') && await page.locator('[data-row]').count() === 0, 'crisis text shows help, not a plan');

  await goto(page, 'mind');
  await click(page, '[data-act="wheel"][data-arg="Fear"]');
  await click(page, '[data-form="checkin"] button');
  ok((await state(page)).moods.length >= 1, 'mood check-in saved');
  await click(page, '[data-act="overwhelmed"]');
  await click(page, '#modal [data-act="breathe"]');
  ok(await page.isVisible('#orb'), 'breathing exercise opens');
  await page.keyboard.press('Escape');

  await goto(page, 'habits');
  await click(page, '[data-act="new-habit"]');
  await page.fill('#modal [name="name"]', 'Read a page');
  await submitModal(page);
  await click(page, `.week button:last-child`);
  ok(Object.values((await state(page)).habits.at(-1).completions).includes(true) || (await state(page)).habits.some(h => Object.keys(h.completions).length), 'habit check-in saved');
  await click(page, '[data-act="habit-cal"]');
  ok(await page.isVisible('#modal .month'), 'habit calendar opens');
  await page.keyboard.press('Escape');

  await goto(page, 'goals');
  await click(page, '[data-act="new-goal"]');
  await page.fill('#modal [name="title"]', 'Speak English confidently');
  await page.fill('#modal [name="steps"]', 'Practise daily\nGive a talk');
  await submitModal(page);
  await click(page, '[data-change="step-done"]');
  ok((await state(page)).goals[0].progress === 50, 'milestones drive goal progress');

  await goto(page, 'journal');
  await click(page, '[data-act="write"][data-arg="Gratitude"]');
  await page.fill('#modal [name="content"]', 'SECRET-WORDS');
  await page.check('#modal [name="private"]');
  await submitModal(page);
  await page.fill('#modal [name="pass"]', 'my long passphrase');
  await submitModal(page);
  await page.waitForFunction(() => S.journal.length === 1);
  const stored = await page.evaluate(() => localStorage.getItem('mylifeos_v2_data'));
  ok(!stored.includes('SECRET-WORDS') && await page.locator('#main', { hasText: 'SECRET-WORDS' }).count() === 1, 'private entry encrypted in storage, readable when unlocked');
  await click(page, '[data-act="lock-vault"]');
  ok(await page.locator('#main', { hasText: 'SECRET-WORDS' }).count() === 0, 'locking hides private entry');
  await click(page, '[data-act="unlock"]');
  await page.fill('#modal [name="pass"]', 'wrong passphrase');
  await submitModal(page);
  await page.waitForTimeout(600);
  ok(await page.isVisible('#modal'), 'wrong passphrase rejected');
  await page.fill('#modal [name="pass"]', 'my long passphrase');
  await submitModal(page);
  await page.waitForFunction(() => vaultOpen.size === 1);
  ok(true, 'right passphrase unlocks');

  await goto(page, 'focus');
  await click(page, '[data-act="start"]');
  await page.reload(); await page.waitForTimeout(200);
  ok(await page.isVisible('#timer-badge') && await page.isVisible('[data-act="pause"]'), 'timer survives reload');
  await page.evaluate(() => { timer.end = Date.now() - 1; tickTimer(); });
  ok((await state(page)).focus.at(-1)?.mins === 25, 'finished session is logged');

  await goto(page, 'coach');
  for (const msg of ['add Read book tomorrow at 6pm', 'weekly review', 'done Read a page', 'help']) {
    await page.fill('[data-form="ask"] input', msg);
    await click(page, '[data-form="ask"] button.primary');
  }
  ok((await state(page)).tasks.some(t => t.title === 'Read book' && t.dueTime === '18:00'), 'coach command adds a task');

  await goto(page, 'decisions');
  await click(page, '[data-act="new-decision"]');
  await page.fill('#modal [name="title"]', 'Change job?');
  await page.fill('#modal [name="options"]', 'Stay, Move');
  await page.fill('#modal [name="criteria"]', 'Growth: 5');
  await submitModal(page);
  await page.fill('[data-change="score"]', '4'); await page.keyboard.press('Tab');
  ok((await page.textContent('#main')).includes('20'), 'decision matrix totals');

  await goto(page, 'money');
  await click(page, '[data-act="new-expense"]'); await page.fill('#modal [name="amount"]', '250'); await submitModal(page);
  await goto(page, 'learning'); await click(page, '[data-arg="cards"]'); await click(page, '[data-act="new-card"]');
  await page.fill('#modal [name="front"]', 'Q'); await page.fill('#modal [name="back"]', 'A'); await submitModal(page);
  await click(page, '[data-act="reveal"]'); await click(page, '[data-act="grade"][data-arg="1"]');
  ok((await state(page)).cards[0].box === 1, 'spaced repetition schedules the card');
  await goto(page, 'relations'); await click(page, '[data-act="exercise"]'); await page.fill('#modal [name="q0"]', 'facts'); await submitModal(page);
  ok((await state(page)).reflections.length === 1, 'relationship exercise saved');
  await goto(page, 'health'); await page.fill('[name="sleep"]', '7.5'); await click(page, '[data-form="health"] button');
  ok(Object.values((await state(page)).wellness).at(-1).sleep === 7.5, 'health log saved');

  /* ---- works offline ---- */
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.reload();
  ok(await page.locator('#side-nav a').count() === 12, 'app opens offline');
  await page.context().setOffline(false);

  /* ---- draft survives a closed passphrase prompt ---- */
  await page.evaluate(() => lockVault());
  await goto(page, 'journal');
  await click(page, '[data-act="write"][data-arg="Morning"]');
  await page.fill('#modal [name="content"]', 'DRAFT-TEXT');
  await page.check('#modal [name="private"]');
  await submitModal(page);
  await page.keyboard.press('Escape');
  await click(page, '[data-act="write"][data-arg="Morning"]');
  ok(await page.inputValue('#modal [name="content"]') === 'DRAFT-TEXT', 'draft kept when passphrase prompt is closed');
  ok(await page.evaluate(() => document.getElementById('app').inert), 'page behind a dialog is not focusable');
  await page.keyboard.press('Escape');

  /* ---- every page, both languages, two sizes, two themes ---- */
  for (const [width, height] of [[1280, 800], [360, 740]]) {
    await page.setViewportSize({ width, height });
    for (const lng of ['en', 'kn']) {
      await page.evaluate(l => { S.settings.lang = l; save(); render(); }, lng);
      const bad = [];
      for (const r of routes) {
        await goto(page, r);
        const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, broken: document.getElementById('main').textContent.includes('undefined') || /NaN|\[object/.test(document.getElementById('main').textContent) }));
        if (info.over > 1 || info.broken) bad.push(`${r}:${info.over}${info.broken ? ':bad text' : ''}`);
      }
      ok(!bad.length, `all ${routes.length} pages fit and render at ${width}px ${lng} ${bad.join(' ')}`);
    }
  }

  /* ---- PIN ---- */
  await page.evaluate(() => { S.settings.lang = 'en'; save(); render(); });
  const pin = async digits => { for (const d of digits) await click(page, `#lock [data-key="${d}"]`); };
  ok(!await page.isVisible('#lock-btn'), 'phone has no lock button in the top bar');
  await click(page, '#nav-lock');
  await pin('2468'); await click(page, '#lock-ok'); await pin('2468'); await click(page, '#lock-ok');
  await page.waitForSelector('#lock', { state: 'hidden' });
  await page.reload();
  ok(await page.isVisible('#lock') && await page.evaluate(() => document.getElementById('app').inert), 'reload asks for PIN and blocks the app behind it');
  await pin('1111'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => lock.fails) === 1, 'wrong PIN is counted');
  ok((await page.textContent('#lock-error')).includes('Incorrect'), 'wrong 4-digit PIN gets an error');
  await pin('2468'); await page.waitForSelector('#lock', { state: 'hidden', timeout: 3000 });
  ok(true, 'right PIN unlocks');
  await page.evaluate(() => showLock());
  for (let i = 0; i < 5; i++) { await pin('1111'); await page.waitForFunction(() => !lock.busy); }
  await page.reload();
  ok(await page.evaluate(() => lock.until > Date.now()), 'lockout survives a reload');
  await page.evaluate(() => { lock.until = 0; });
  await pin('2468'); await page.waitForSelector('#lock', { state: 'hidden' });
  await page.evaluate(() => journalForm('Morning'));
  await page.fill('#modal [name=content]', 'unsaved words');
  await page.evaluate(() => showLock());
  ok(await page.evaluate(() => document.getElementById('modal').inert), 'form under the lock cannot be used');
  await pin('2468'); await page.waitForSelector('#lock', { state: 'hidden' });
  ok(await page.inputValue('#modal [name=content]') === 'unsaved words', 'auto-lock keeps unsaved text');
  await click(page, '#modal-close');
  ok(await page.evaluate(() => { const g = { id: 'g1', title: 'x', progress: 35, steps: [] }; S.goals.push(g); setGoalProgress(g, 50); undoRecord({ type: 'Goal', ref: 'g1', date: today() }); const p = g.progress; S.goals.pop(); return p; }) === 35, 'undo restores earlier goal progress');
  ok(await page.evaluate(() => Brain.findTime('call at 6').time) === '18:00', '"at 6" means evening');
  await goto(page, 'settings');
  await click(page, '[data-act="pin-off"]');
  ok(await page.isVisible('#lock') && (await state(page)).settings.pinEnabled, 'turning PIN off needs the current PIN');
  await pin('2468'); await page.waitForSelector('#lock', { state: 'hidden' });
  ok(!(await state(page)).settings.pinEnabled, 'PIN turned off');

  /* ---- history ---- */
  await goto(page, 'tasks');
  await page.fill('[data-form="quick-task"] input', 'History target');
  await click(page, '[data-form="quick-task"] button');
  await click(page, '#results li:has-text("History target") [data-change="task-done"]');
  await click(page, '[data-act="tab"][data-arg="done"]');
  await click(page, '#results li:has-text("History target") [data-act="del-task"]');
  await goto(page, 'history');
  await page.locator('[data-input="history-search"]').pressSequentially('History tar');
  ok(await page.locator('#results li:not(.day-head)').count() === 1, 'history search finds a deleted completed task');
  await click(page, '#results [data-act="undo"]');
  ok((await state(page)).tasks.some(t => t.title === 'History target' && !t.completed), 'deleted task restored from history');
  await page.evaluate(() => { hQuery = ''; hType = 'Habit'; render(); });
  const habitRows = await page.locator('#results [data-act="undo"]').count();
  await click(page, '#results [data-act="undo"]');
  ok(await page.locator('#results [data-act="undo"]').count() === habitRows - 1, 'undo a habit check-in');
  await page.evaluate(() => { hType = ''; render(); });
  const [csv] = await Promise.all([page.waitForEvent('download'), click(page, '[data-act="history-csv"]')]);
  ok(fs.readFileSync(await csv.path(), 'utf8').includes('"Date"'), 'history exports CSV');

  /* ---- backup and restore ---- */
  await goto(page, 'data');
  const save_ = async act => { const [d] = await Promise.all([page.waitForEvent('download'), act()]); return d.path(); };
  const plain = await save_(() => click(page, '[data-act="backup"]'));
  const count = (await state(page)).tasks.length;
  await page.evaluate(() => { S.tasks = []; save(); render(); });
  await page.setInputFiles('[data-change="restore"]', plain);
  await page.waitForFunction(n => S.tasks.length === n, count);
  ok(true, 'plain backup restores');
  await page.setInputFiles('[data-change="restore"]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.waitForTimeout(300);
  ok((await state(page)).tasks.length === count, 'a wrong file does not wipe data');
  await click(page, '[data-act="backup-locked"]');
  await page.fill('#modal [name="a"]', 'backup-password'); await page.fill('#modal [name="b"]', 'backup-password');
  const locked = await save_(() => submitModal(page));
  const lockedText = fs.readFileSync(locked, 'utf8');
  ok(!lockedText.includes('History target') && JSON.parse(lockedText).encrypted === 1, 'protected backup is encrypted');
  await page.evaluate(() => { S.tasks = [newTask({ title: 'Only here' })]; save(); render(); });
  await page.setInputFiles('[data-change="merge"]', locked);
  await page.fill('#modal [name="pass"]', 'wrong-password'); await submitModal(page);
  await page.waitForTimeout(500);
  ok((await state(page)).tasks.length === 1, 'wrong backup password rejected');
  await page.fill('#modal [name="pass"]', 'backup-password'); await submitModal(page);
  await page.waitForFunction(n => S.tasks.length === n, count + 1);
  ok(true, 'merge keeps current data and adds the rest');
  await page.waitForSelector('[data-act="restore-snap"]');
  ok((await page.textContent('#main')).includes('Safety copy'), 'safety snapshot taken before restore');
  await click(page, '[data-act="restore-snap"]');
  await page.waitForTimeout(500);
  ok((await state(page)).tasks.length >= 1, 'snapshot restores');

  /* ---- opening the files directly, with no network ---- */
  const filePage = await (await browser.newContext({ offline: true })).newPage();
  const external = [];
  filePage.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
  filePage.on('pageerror', e => errors.push(e.message));
  await filePage.goto('file://' + path.join(root, 'index.html'));
  await filePage.click('#modal [data-act="skip-onboard"]');
  for (const r of routes) await goto(filePage, r);
  ok(!external.length && await filePage.locator('#side-nav a').count() === 12, 'runs from files with no network requests');

  /* ---- data from the old version ---- */
  const old = {
    settings: { theme: 'dark', lang: 'kn', pinEnabled: true, pinHash: require('crypto').createHash('sha256').update('1234::mylifeos_salt').digest('hex'), idleMinutes: 5, userName: 'Friend' },
    moodLog: { '2026-12-20': 'Calm' }, wellness: {},
    tasks: [{ id: 't1', title: 'Old task', category: 'MUST DO', priority: 'High', dueDate: '2026-12-01', completed: false }, { id: 't2', title: 'Old done', completed: true, dueDate: '2026-12-02' }],
    habits: [{ id: 'h1', name: 'Old habit', completions: { '2026-12-20': true } }],
    goals: [{ id: 'g1', title: 'Old goal', progress: 35, milestones: '30-day streak' }],
    skills: [{ id: 's1', name: 'Old skill', hours: 4.5 }],
    history: [{ type: 'habit', pid: 'gone', date: '2026-11-01', title: 'Removed habit', gone: true }],
    fixed: [{ id: 'f1', time: '06:00', title: 'Wake', days: [0, 1, 2, 3, 4, 5, 6] }]
  };
  page = await open({ viewport: { width: 390, height: 800 } }, old);
  ok(await page.isVisible('#lock'), 'old PIN still required');
  for (const d of '1234') await click(page, `#lock [data-key="${d}"]`);
  await click(page, '#lock-ok'); // older PINs have no saved length yet
  await page.waitForSelector('#lock', { state: 'hidden' });
  s = await state(page);
  const snapshot = await page.evaluate(() => S);
  ok(snapshot.tasks.length === 2 && snapshot.habits[0].completions['2026-12-20'] && snapshot.goals[0].steps[0].text === '30-day streak' && snapshot.skills[0].log[0].h === 4.5 && snapshot.history.length === 1 && snapshot.fixed.length === 1 && s.settings.pinSalt.length === 32, 'old data and PIN migrate without loss');
  for (const r of routes) await goto(page, r);

  ok(!errors.length, 'no console errors ' + errors.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log(failures ? `\n${failures} failed` : '\nAll passed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
