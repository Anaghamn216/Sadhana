    // =========================================================================
    // 1. HOME DASHBOARD
    // =========================================================================
    function renderHome(container) {
      const hour = new Date().getHours();
      const greet = hour < 12 ? t('greet_morning') : hour < 17 ? t('greet_afternoon') : t('greet_evening');
      const dateStr = new Date().toLocaleDateString(state.settings.lang === 'kn' ? 'kn-IN' : undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const pending = state.tasks.filter(x => !x.completed);
      const completed = state.tasks.filter(x => x.completed);
      const w = getTodayWellness();
      const mood = state.moodLog[TODAY()] || '';
      const rec = getFocusRecommendation();
      const top3 = pending.filter(x => x.category === 'MUST DO').slice(0, 3);
      const fallbackTop = top3.length ? top3 : pending.slice(0, 3);
      const learnHrs = state.skills.reduce((a, s) => a + Number(s.hours || 0), 0);

      container.innerHTML = `
        <div class="space-y-6">
          <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-6 border border-sage-200/60 dark:border-sage-700/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p class="text-xs font-semibold text-sage-500 dark:text-sage-300 uppercase tracking-wider">${escapeHtml(dateStr)}</p>
              <h1 class="text-2xl font-bold mt-1">${greet}, ${escapeHtml(state.settings.userName)}</h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">${t('recovery_msg')}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">${t('mood_prompt')}</p>
              <div class="flex flex-wrap gap-1.5">
                ${['Calm', 'Energized', 'Focused', 'Tired', 'Anxious'].map(m => `
                  <button data-mood="${m}" class="mood-btn px-3 py-1.5 rounded-full text-xs font-medium border transition ${mood === m ? 'bg-sage-500 text-white border-sage-500' : 'border-sage-200 dark:border-sage-700/50 hover:bg-sage-50 dark:hover:bg-slate-800'}">${m}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="bg-gradient-to-br from-sage-50 to-blue-50/70 dark:from-sage-700/30 dark:to-slate-800/60 rounded-3xl p-6 border border-sage-200/70 dark:border-sage-700/40 flex flex-wrap items-start justify-between gap-4">
            <div>
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-600 dark:text-sage-200 mb-1.5">
                <span class="w-2 h-2 rounded-full bg-sage-500"></span> ${t('focus_title')}
              </span>
              <h3 class="text-lg font-bold">${escapeHtml(rec.title)}</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">${escapeHtml(rec.reason)}</p>
            </div>
            <button data-go="${rec.nav}" class="px-4 py-2.5 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-xs font-semibold transition">${rec.actionLabel} →</button>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">${t('pending_tasks')}</div><div class="text-2xl font-bold mt-1">${pending.length}</div></div>
            <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">${t('completed_tasks')}</div><div class="text-2xl font-bold mt-1 text-sage-500 dark:text-sage-300">${completed.length}</div></div>
            <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">${t('habit_pct')}</div><div class="text-2xl font-bold mt-1 text-blue-600 dark:text-blue-400">${getHabitCompletionPct()}%</div></div>
            <div class="bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30"><div class="text-xs text-slate-500">${t('skill_hours')}</div><div class="text-2xl font-bold mt-1">${learnHrs.toFixed(1)}h</div></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30">
              <div class="flex items-center justify-between mb-3">
                <h3 class="font-semibold">${t('top_priorities')}</h3>
                <button data-go="planner" class="text-xs font-medium text-sage-600 dark:text-sage-300 hover:underline">${t('nav_planner')}</button>
              </div>
              ${fallbackTop.length ? `<div class="space-y-2.5">${fallbackTop.map(x => `
                <label class="flex items-start gap-3 p-3 rounded-2xl bg-sage-50/70 dark:bg-slate-800/60 cursor-pointer">
                  <input type="checkbox" data-toggle-task="${x.id}" ${x.completed ? 'checked' : ''} class="mt-0.5 rounded accent-sage-500 w-4 h-4" />
                  <div class="min-w-0 flex-1">
                    <div class="text-sm font-medium truncate">${escapeHtml(x.title)}</div>
                    <div class="text-xs text-slate-500">${escapeHtml(x.category)} • ${x.duration || 15}m</div>
                  </div>
                </label>`).join('')}</div>` : `<p class="text-sm text-slate-400 py-4 text-center">All caught up!</p>`}
            </div>

            <div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30">
              <h3 class="font-semibold mb-3">${t('quick_wellness')}</h3>
              <div class="space-y-3">
                <div class="flex items-center justify-between p-3 rounded-2xl bg-sage-50/70 dark:bg-slate-800/60">
                  <div><div class="text-sm font-medium">${t('water')}</div><div class="text-xs text-slate-500">${w.water} / 8</div></div>
                  <div class="flex gap-2"><button id="w-minus" class="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-sage-200 dark:border-slate-600 font-bold">-</button><button id="w-plus" class="w-8 h-8 rounded-xl bg-sage-500 text-white font-bold">+</button></div>
                </div>
                <div class="flex items-center justify-between p-3 rounded-2xl bg-sage-50/70 dark:bg-slate-800/60">
                  <div><div class="text-sm font-medium">${t('exercise')}</div><div class="text-xs text-slate-500">${w.exercise} mins</div></div>
                  <button id="e-plus" class="px-3 h-8 rounded-xl bg-sage-500 text-white text-xs font-semibold">+10m</button>
                </div>
                <div class="flex items-center justify-between p-3 rounded-2xl bg-sage-50/70 dark:bg-slate-800/60">
                  <div><div class="text-sm font-medium">${t('sleep')}</div><div class="text-xs text-slate-500">${w.sleep} hrs</div></div>
                  <div class="flex gap-2"><button id="s-minus" class="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-sage-200 dark:border-slate-600 font-bold">-</button><button id="s-plus" class="w-8 h-8 rounded-xl bg-blue-500 text-white font-bold">+</button></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('.mood-btn').forEach(b => b.onclick = () => { state.moodLog[TODAY()] = b.dataset.mood; saveState(); renderHome(container); toast(`Mood: ${b.dataset.mood}`); });
      container.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { currentRoute = b.dataset.go; renderNavigation(); renderRoute(); });
      container.querySelectorAll('[data-toggle-task]').forEach(c => c.onchange = () => { const x = state.tasks.find(i => i.id === c.dataset.toggleTask); if (x) { x.completed = c.checked; saveState(); renderHome(container); } });
      document.getElementById('w-minus').onclick = () => { w.water = Math.max(0, w.water - 1); saveState(); renderHome(container); };
      document.getElementById('w-plus').onclick = () => { w.water = Math.min(20, w.water + 1); saveState(); renderHome(container); };
      document.getElementById('e-plus').onclick = () => { w.exercise += 10; saveState(); renderHome(container); };
      document.getElementById('s-minus').onclick = () => { w.sleep = Math.max(0, w.sleep - 0.5); saveState(); renderHome(container); };
      document.getElementById('s-plus').onclick = () => { w.sleep = Math.min(16, w.sleep + 0.5); saveState(); renderHome(container); };
    }
