    // =========================================================================
    // 4. OVERTHINKING DETECTOR
    // =========================================================================
    function renderThoughts(container) {
      const chips = ['Actual problem', 'Assumption', 'Unnecessary worry', 'Fear of failure', 'Fear of judgement', 'Past regret', 'Future uncertainty', 'Outside my control', 'Decision needed'];
      container.innerHTML = `
        <div class="space-y-6">
          <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30">
            <h3 class="font-semibold mb-1">${t('overthink_header')}</h3>
            <p class="text-xs text-slate-500 mb-4">Tentative reframing to reduce cognitive load. Never diagnoses medical conditions.</p>
            <form id="thought-form" class="space-y-3">
              <textarea name="thought" rows="3" required placeholder="What exactly happened?" class="w-full p-3 rounded-2xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm"></textarea>
              <select name="category" class="w-full px-3 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">${chips.map(c => `<option>${c}</option>`).join('')}</select>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input name="evidence" placeholder="Evidence I have?" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-xs" />
                <input name="control" placeholder="Within my control?" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-xs" />
                <input name="reasonable" placeholder="Most reasonable outcome?" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-xs" />
                <input name="action" placeholder="Smallest next step?" class="px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-xs" />
              </div>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">Analyze Thought</button>
            </form>
          </div>
          <div class="space-y-3">
            ${state.thoughts.map(x => `
              <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30 space-y-2">
                <div class="flex justify-between text-xs"><span class="px-2.5 py-0.5 rounded-full bg-sage-100 dark:bg-sage-700/40 text-sage-700 dark:text-sage-200 font-medium">${escapeHtml(x.category)}</span><button data-thdel="${x.id}" class="text-rose-500">${t('delete')}</button></div>
                <p class="text-sm font-medium">${escapeHtml(x.thought)}</p>
                ${x.repeatWarning ? `<div class="text-xs p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200"><strong>Loop check:</strong> Similar words appeared earlier. Is there new information, or is this thought circling?</div>` : ''}
                ${x.action ? `<p class="text-xs text-sage-600 dark:text-sage-300"><strong>Next step:</strong> ${escapeHtml(x.action)}</p>` : ''}
              </div>`).join('')}
          </div>
        </div>
      `;
      document.getElementById('thought-form').onsubmit = e => {
        e.preventDefault(); const fd = new FormData(e.target); const thought = fd.get('thought').trim();
        const words = thought.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(w => w.length > 4);
        const repeatWarning = state.thoughts.some(past => words.some(w => past.thought.toLowerCase().includes(w)));
        state.thoughts.unshift({ id: UID(), date: TODAY(), thought, category: fd.get('category'), action: fd.get('action'), repeatWarning });
        saveState(); renderThoughts(container); toast('Thought reframed', 'success');
      };
      container.querySelectorAll('[data-thdel]').forEach(b => b.onclick = () => { state.thoughts = state.thoughts.filter(x => x.id !== b.dataset.thdel); saveState(); renderThoughts(container); });
    }
