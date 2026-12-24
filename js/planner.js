    // =========================================================================
    // 2. SMART DAILY PLANNER
    // =========================================================================
    function renderPlanner(container) {
      const cats = ['MUST DO', 'SHOULD DO', 'WANT TO DO', 'SELF-IMPROVEMENT', 'OPTIONAL'];
      const totalMins = state.tasks.filter(x => !x.completed).reduce((a, x) => a + Number(x.duration || 0), 0);
      const q = (container.dataset.q || '').toLowerCase();
      container.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <input id="planner-search" value="${escapeHtml(container.dataset.q || '')}" placeholder="${t('search_ph')}" class="px-3.5 py-2 rounded-xl border border-sage-200 dark:border-sage-700/40 bg-white dark:bg-calm-darkcard text-sm w-full sm:w-64" />
            <div class="flex items-center gap-3">
              <span class="text-xs text-slate-500">${(totalMins / 60).toFixed(1)}h pending</span>
              <button id="add-task-btn" class="px-4 py-2 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-sm font-medium">${t('new_task')}</button>
            </div>
          </div>
          ${totalMins > 360 ? `<div class="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200">${t('overload_warn')}</div>` : ''}
          <div class="space-y-4">
            ${cats.map(cat => {
              const items = state.tasks.filter(x => !x.completed && x.category === cat && (!q || (x.title + ' ' + x.description).toLowerCase().includes(q)));
              return `<div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30">
                <div class="flex items-center justify-between mb-3"><h3 class="text-sm font-bold tracking-wide">${cat}</h3><span class="text-xs px-2.5 py-0.5 rounded-full bg-sage-50 dark:bg-slate-800 text-slate-500">${items.length}</span></div>
                ${items.length ? `<div class="space-y-2.5">${items.map(x => `
                  <div class="flex items-start gap-3 p-3 rounded-2xl bg-sage-50/60 dark:bg-slate-800/60">
                    <input type="checkbox" data-tchk="${x.id}" ${x.completed ? 'checked' : ''} class="mt-1 w-4 h-4 accent-sage-500 rounded" />
                    <div class="flex-1 min-w-0">
                      <div class="text-sm font-medium ${x.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(x.title)}</div>
                      ${x.description ? `<p class="text-xs text-slate-500 mt-0.5">${escapeHtml(x.description)}</p>` : ''}
                      <div class="text-[11px] text-slate-400 mt-1">${escapeHtml(x.priority)} • ${x.dueTime || 'Anytime'} • ${x.duration || 15}m</div>
                    </div>
                    <button data-tdel="${x.id}" class="text-xs text-rose-500 hover:underline px-2 py-1">${t('delete')}</button>
                  </div>`).join('')}</div>` : `<p class="text-xs text-slate-400 py-2">No tasks</p>`}
              </div>`;
            }).join('')}
          </div>
        </div>
      `;
      document.getElementById('planner-search').oninput = e => { container.dataset.q = e.target.value; renderPlanner(container); const i = document.getElementById('planner-search'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
      document.getElementById('add-task-btn').onclick = openTaskModal;
      container.querySelectorAll('[data-tchk]').forEach(c => c.onchange = () => { const x = state.tasks.find(i => i.id === c.dataset.tchk); if (x) { x.completed = c.checked; saveState(); renderPlanner(container); } });
      container.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => { state.tasks = state.tasks.filter(i => i.id !== b.dataset.tdel); saveState(); renderPlanner(container); });
    }

    function openTaskModal() {
      openModal(t('new_task'), `
        <form id="task-form" class="space-y-3">
          <input name="title" required placeholder="Task title" class="w-full px-3.5 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" />
          <textarea name="description" rows="2" placeholder="Description" class="w-full px-3.5 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm"></textarea>
          <div class="grid grid-cols-2 gap-3">
            <select name="category" class="px-3 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"><option>MUST DO</option><option>SHOULD DO</option><option>WANT TO DO</option><option>SELF-IMPROVEMENT</option><option>OPTIONAL</option></select>
            <select name="priority" class="px-3 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"><option>High</option><option selected>Medium</option><option>Low</option></select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <input type="time" name="dueTime" value="10:00" class="px-3 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" />
            <input type="number" name="duration" value="30" min="5" class="px-3 py-2.5 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button>
        </form>
      `);
      document.getElementById('task-form').onsubmit = e => {
        e.preventDefault(); const fd = new FormData(e.target);
        state.tasks.unshift({ id: UID(), title: fd.get('title').trim(), description: fd.get('description').trim(), category: fd.get('category'), priority: fd.get('priority'), dueDate: TODAY(), dueTime: fd.get('dueTime'), duration: Number(fd.get('duration') || 15), completed: false });
        saveState(); closeModal(); renderRoute(); toast('Task added', 'success');
      };
    }
