    // =========================================================================
    // 9. AI COACH, 10. PROGRESS, 11. LIBRARY, 12. SETTINGS
    // =========================================================================
    function renderCoach(c) {
      c.innerHTML = `<div class="bg-white dark:bg-calm-darkcard rounded-3xl border border-sage-200/60 dark:border-sage-700/30 flex flex-col h-[70vh]"><div class="p-4 border-b border-sage-100 dark:border-slate-800 flex justify-between items-center"><h3 class="font-semibold text-sm">${t('title_coach')}</h3><button id="cc" class="text-xs text-slate-400">Clear</button></div><div id="cm" class="flex-1 overflow-y-auto p-4 space-y-3">${state.coachMessages.map(m => `<div class="flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}"><div class="max-w-[82%] px-4 py-2.5 rounded-2xl text-sm ${m.role === 'user' ? 'bg-sage-500 text-white' : 'bg-sage-50 dark:bg-slate-800'}">${escapeHtml(m.text)}</div></div>`).join('')}</div><form id="cf" class="p-3 border-t border-sage-100 dark:border-slate-800 flex gap-2"><input name="msg" required placeholder="Ask for clarity or tomorrow's plan..." class="flex-1 px-3.5 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><button class="px-4 py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">Send</button></form></div>`;
      const cm = document.getElementById('cm'); cm.scrollTop = cm.scrollHeight;
      document.getElementById('cc').onclick = () => { state.coachMessages = [state.coachMessages[0]]; saveState(); renderCoach(c); };
      document.getElementById('cf').onsubmit = e => { e.preventDefault(); AI.send(new FormData(e.target).get('msg').trim(), c); };
    }

    function renderProgress(c) {
      const done = state.tasks.filter(x => x.completed).length;
      const pct = state.tasks.length ? Math.round((done / state.tasks.length) * 100) : 0;
      const hab = getHabitCompletionPct();
      const hrs = state.skills.reduce((a, s) => a + Number(s.hours || 0), 0);
      c.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-3 gap-4"><div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">Task Completion</div><div class="text-3xl font-bold mt-1 text-sage-500">${pct}%</div><div class="w-full h-2.5 bg-sage-50 dark:bg-slate-800 rounded-full mt-3 overflow-hidden"><div class="h-full bg-sage-500 rounded-full" style="width:${pct}%"></div></div></div><div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">Habit Consistency</div><div class="text-3xl font-bold mt-1 text-blue-600">${hab}%</div><div class="w-full h-2.5 bg-sage-50 dark:bg-slate-800 rounded-full mt-3 overflow-hidden"><div class="h-full bg-blue-500 rounded-full" style="width:${hab}%"></div></div></div><div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">Learning Hours</div><div class="text-3xl font-bold mt-1">${hrs.toFixed(1)}h</div><p class="text-xs text-slate-400 mt-2">${state.journal.length} journal • ${state.thoughts.length} thought checks</p></div></div>`;
    }

    function renderLibrary(c) {
      c.innerHTML = `<div class="space-y-5"><div class="flex justify-end"><button id="al" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium">+ Save Note</button></div><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${state.library.map(i => `<div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-2"><div class="flex justify-between text-xs text-slate-400"><span>${escapeHtml(i.type)}</span><button data-ld="${i.id}" class="text-rose-500">${t('delete')}</button></div><h3 class="font-semibold">${escapeHtml(i.title)}</h3><p class="text-sm text-slate-600 dark:text-slate-300">${escapeHtml(i.content)}</p></div>`).join('')}</div></div>`;
      document.getElementById('al').onclick = () => { openModal('Save Note', `<form id="lf" class="space-y-3"><input name="title" required placeholder="Title" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><select name="type" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"><option>Lesson</option><option>Quote</option><option>Book Note</option><option>Idea</option></select><textarea name="content" required rows="3" placeholder="Content" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm"></textarea><button class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button></form>`); document.getElementById('lf').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); state.library.unshift({ id: UID(), title: fd.get('title'), type: fd.get('type'), content: fd.get('content') }); saveState(); closeModal(); renderLibrary(c); }; };
      c.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => { state.library = state.library.filter(x => x.id !== b.dataset.ld); saveState(); renderLibrary(c); });
    }

    function renderSettings(c) {
      const s = state.settings;
      c.innerHTML = `<div class="space-y-5 max-w-2xl">
        <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-3">
          <h3 class="font-semibold">Language & Theme</h3>
          <div class="flex flex-wrap gap-2">
            <button id="s-lang" class="px-4 py-2 rounded-xl bg-sage-100 dark:bg-sage-700/40 text-sage-700 dark:text-sage-200 text-sm font-medium">Switch to ${s.lang === 'en' ? 'ಕನ್ನಡ' : 'English'}</button>
            <button id="s-theme" class="px-4 py-2 rounded-xl border border-sage-200 dark:border-slate-700 text-sm">${s.theme === 'dark' ? t('lightMode') : t('darkMode')}</button>
          </div>
        </div>
        <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-3">
          <h3 class="font-semibold">SHA-256 PIN App Lock</h3>
          <div class="flex flex-wrap gap-2">
            <button id="s-pin" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium">${s.pinEnabled ? 'Change PIN' : 'Enable PIN Lock'}</button>
            ${s.pinEnabled ? `<button id="s-pindis" class="px-4 py-2 rounded-xl border border-rose-300 text-rose-600 text-sm">Disable PIN</button>` : ''}
          </div>
        </div>
        <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-3">
          <h3 class="font-semibold">JSON Backup & Restore</h3>
          <div class="flex flex-wrap gap-2">
            <button id="s-exp" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium">Download Backup (.json)</button>
            <label class="px-4 py-2 rounded-xl border border-sage-300 dark:border-slate-700 text-sm cursor-pointer">Restore Backup (.json)<input id="s-imp" type="file" accept=".json" class="hidden" /></label>
          </div>
        </div>
      </div>`;
      document.getElementById('s-lang').onclick = toggleLanguage;
      document.getElementById('s-theme').onclick = () => { toggleTheme(); renderSettings(c); };
      document.getElementById('s-pin').onclick = () => showLockScreen(true);
      const pd = document.getElementById('s-pindis');
      if (pd) pd.onclick = () => { s.pinEnabled = false; s.pinHash = ''; saveState(); renderSettings(c); toast('PIN disabled'); };
      document.getElementById('s-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = `my-life-os-backup-${TODAY()}.json`; a.click(); };
      document.getElementById('s-imp').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { state = { ...DEFAULT_STATE(), ...JSON.parse(ev.target.result) }; saveState(); applyStaticI18n(); renderSettings(c); toast('Backup restored!', 'success'); } catch { toast('Invalid JSON file', 'error'); } }; r.readAsText(f); };
    }

    function openQuickAdd() {
      openModal(t('quickAdd'), `<div class="grid grid-cols-2 gap-3"><button data-qa="task" class="p-4 rounded-2xl bg-sage-50 dark:bg-sage-700/25 text-left font-medium text-sm">✓ Task</button><button data-qa="journal" class="p-4 rounded-2xl bg-sage-50 dark:bg-sage-700/25 text-left font-medium text-sm">✎ Journal</button><button data-qa="thoughts" class="p-4 rounded-2xl bg-sage-50 dark:bg-sage-700/25 text-left font-medium text-sm">💡 Thought</button><button data-qa="goals" class="p-4 rounded-2xl bg-sage-50 dark:bg-sage-700/25 text-left font-medium text-sm">⚑ Goal</button></div>`);
      document.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => { closeModal(); if (b.dataset.qa === 'task') openTaskModal(); else { currentRoute = b.dataset.qa; renderNavigation(); renderRoute(); } });
    }
