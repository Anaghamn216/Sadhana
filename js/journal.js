    // =========================================================================
    // 3. JOURNAL
    // =========================================================================
    let journalTab = 'Morning';
    function renderJournal(container) {
      const q = (container.dataset.search || '').toLowerCase();
      const filtered = state.journal.filter(j => !q || (j.content + ' ' + j.mood).toLowerCase().includes(q));
      container.innerHTML = `
        <div class="space-y-6">
          <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div class="flex gap-2">
                ${['Morning', 'Evening', 'Free-Write'].map(tab => `<button data-jtab="${tab}" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold ${journalTab === tab ? 'bg-sage-500 text-white' : 'bg-sage-50 dark:bg-slate-800'}">${tab}</button>`).join('')}
              </div>
              <button id="voice-btn" class="px-3 py-1.5 rounded-xl border border-sage-300 dark:border-sage-600 text-sage-600 dark:text-sage-300 text-xs font-medium">🎙 ${t('voice_btn')}</button>
            </div>
            <form id="journal-form" class="space-y-3">
              <select name="mood" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"><option>Calm</option><option>Hopeful</option><option>Focused</option><option>Grateful</option><option>Tired</option><option>Overwhelmed</option></select>
              <textarea id="journal-textarea" name="content" rows="5" required placeholder="Write freely..." class="w-full p-3.5 rounded-2xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm leading-relaxed"></textarea>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button>
            </form>
          </div>
          <div class="space-y-3">
            <div class="flex items-center justify-between"><h3 class="font-semibold">${filtered.length} Entries</h3><input id="journal-search" value="${escapeHtml(container.dataset.search || '')}" placeholder="${t('search_ph')}" class="px-3 py-1.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-calm-darkcard text-xs w-44" /></div>
            ${filtered.map(j => `
              <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30 space-y-2">
                <div class="flex justify-between text-xs text-slate-500"><span><strong>${escapeHtml(j.type)}</strong> • ${escapeHtml(j.mood)} • ${j.date}</span><button data-jdel="${j.id}" class="text-rose-500">${t('delete')}</button></div>
                <p class="text-sm whitespace-pre-wrap">${escapeHtml(j.content)}</p>
                <div class="p-3 rounded-xl bg-sage-50 dark:bg-sage-700/20 text-xs text-sage-800 dark:text-sage-200"><strong>Reflection:</strong> ${escapeHtml(j.reflection)}</div>
              </div>`).join('')}
          </div>
        </div>
      `;
      container.querySelectorAll('[data-jtab]').forEach(b => b.onclick = () => { journalTab = b.dataset.jtab; const draft = document.getElementById('journal-textarea').value; renderJournal(container); document.getElementById('journal-textarea').value = draft; });
      document.getElementById('journal-search').oninput = e => { container.dataset.search = e.target.value; renderJournal(container); const i = document.getElementById('journal-search'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
      document.getElementById('voice-btn').onclick = () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return toast('Voice input not supported in this browser.', 'error');
        const rec = new SR(); rec.lang = state.settings.lang === 'kn' ? 'kn-IN' : 'en-US';
        rec.onresult = ev => { const ta = document.getElementById('journal-textarea'); ta.value += (ta.value ? ' ' : '') + ev.results[0][0].transcript; };
        rec.start(); toast('Listening...');
      };
      document.getElementById('journal-form').onsubmit = e => {
        e.preventDefault(); const fd = new FormData(e.target); const content = fd.get('content').trim(); const mood = fd.get('mood');
        state.journal.unshift({ id: UID(), date: TODAY(), type: journalTab, mood, content, reflection: AI.reflect(content, mood) });
        saveState(); renderJournal(container); toast('Journal saved', 'success');
      };
      container.querySelectorAll('[data-jdel]').forEach(b => b.onclick = () => { state.journal = state.journal.filter(j => j.id !== b.dataset.jdel); saveState(); renderJournal(container); });
    }
