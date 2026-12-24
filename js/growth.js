    // =========================================================================
    // 5. GOALS, 6. SKILLS, 7. HOBBIES, 8. HABITS
    // =========================================================================
    function renderGoals(c) {
      c.innerHTML = `<div class="space-y-5"><div class="flex justify-end"><button id="ag" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium">+ New Goal</button></div><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${state.goals.map(g => `<div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-3"><div class="flex justify-between"><div><span class="text-[11px] font-semibold text-sage-500 uppercase">${escapeHtml(g.category)}</span><h3 class="font-semibold">${escapeHtml(g.title)}</h3></div><button data-gd="${g.id}" class="text-xs text-rose-500">${t('delete')}</button></div><p class="text-xs text-slate-500">${escapeHtml(g.why)}</p><div class="flex justify-between text-xs"><span>Progress</span><span>${g.progress}%</span></div><input type="range" min="0" max="100" value="${g.progress}" data-gr="${g.id}" class="w-full accent-sage-500" /><div class="text-xs text-slate-500">Daily action: <strong>${escapeHtml(g.dailyAction || '—')}</strong></div></div>`).join('')}</div></div>`;
      document.getElementById('ag').onclick = () => { openModal('New Goal', `<form id="gf" class="space-y-3"><input name="title" required placeholder="Goal title" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><select name="category" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"><option>Health</option><option>Career</option><option>Education</option><option>Financial independence</option><option>Relationships</option><option>Confidence</option><option>Communication</option><option>Creativity</option><option>Happiness</option></select><textarea name="why" placeholder="Why it matters" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm"></textarea><input name="dailyAction" placeholder="Small daily action" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><button class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button></form>`); document.getElementById('gf').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); state.goals.unshift({ id: UID(), title: fd.get('title'), category: fd.get('category'), why: fd.get('why'), progress: 0, dailyAction: fd.get('dailyAction') }); saveState(); closeModal(); renderGoals(c); }; };
      c.querySelectorAll('[data-gr]').forEach(r => r.onchange = () => { const g = state.goals.find(x => x.id === r.dataset.gr); if (g) { g.progress = Number(r.value); saveState(); renderGoals(c); } });
      c.querySelectorAll('[data-gd]').forEach(b => b.onclick = () => { state.goals = state.goals.filter(x => x.id !== b.dataset.gd); saveState(); renderGoals(c); });
    }

    function skillLog(s) {
      // Old data had only a total: keep it as one undated entry
      s.log ||= Number(s.hours) > 0 ? [{ id: UID(), date: '', h: Number(s.hours), note: 'Earlier hours' }] : [];
      return s.log;
    }
    const skillHours = (s, from = '') => skillLog(s).filter(e => !from || (e.date >= from && e.date <= TODAY())).reduce((a, e) => a + e.h, 0);
    const skillSync = () => { state.skills.forEach(s => s.hours = skillHours(s)); saveState(); };
    let openSkill = '';

    function renderSkills(c) {
      skillSync();
      const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
      const week = DKEY(d), month = TODAY().slice(0, 8) + '01';
      const card = 'bg-white dark:bg-calm-darkcard rounded-2xl p-4 border border-sage-200/60 dark:border-sage-700/30';
      const btn = 'px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 text-xs';
      const fmt = h => `${+h.toFixed(2)}h`;
      const periods = [[L('Today','ಇಂದು'), TODAY()], [L('This week','ಈ ವಾರ'), week], [L('This month','ಈ ತಿಂಗಳು'), month], [L('All time','ಒಟ್ಟು'), '']];

      c.innerHTML = `<div class="space-y-4">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${periods.map(([name, from]) => {
          const done = state.skills.filter(s => skillHours(s, from) > 0);
          return `<div class="${card}"><div class="text-xs text-slate-500">${name}</div><strong>${fmt(done.reduce((a, s) => a + skillHours(s, from), 0))}</strong><div class="text-xs text-slate-500">${done.length} ${L('skills practised','ಕೌಶಲಗಳ ಅಭ್ಯಾಸ')}</div></div>`;
        }).join('')}</div>
        <button id="sk-add" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium">+ ${L('Add Skill','ಕೌಶಲ ಸೇರಿಸಿ')}</button>
        ${state.skills.map(s => {
          const w = skillHours(s, week), goal = Number(s.weekGoal) || 0;
          return `<div class="${card} space-y-3">
            <div class="text-xs text-slate-500">${escapeHtml(s.category)} • ${escapeHtml(s.level)}</div>
            <h3 class="font-semibold">${escapeHtml(s.name)}</h3>
            <div class="text-xs text-slate-500">${escapeHtml(s.project || '')}</div>
            <div class="text-sm">${periods.map(([n, f]) => `${n}: <strong>${fmt(skillHours(s, f))}</strong>`).join(' · ')}</div>
            ${goal ? `<div class="text-xs text-slate-500">${L('Weekly goal','ವಾರದ ಗುರಿ')}: ${fmt(w)} / ${fmt(goal)}</div><progress class="w-full" max="${goal}" value="${Math.min(w, goal)}"></progress>` : ''}
            <div class="flex flex-wrap gap-2">
              <button data-k="quick" data-s="${s.id}" class="${btn}">+0.5h</button>
              <button data-k="log" data-s="${s.id}" class="${btn}">${L('Add hours','ಗಂಟೆ ಸೇರಿಸಿ')}</button>
              <button data-k="history" data-s="${s.id}" class="${btn}">${L('History','ಇತಿಹಾಸ')} (${s.log.length})</button>
              <button data-k="edit" data-s="${s.id}" class="${btn}">${L('Edit','ತಿದ್ದು')}</button>
              <button data-k="del" data-s="${s.id}" class="${btn} text-rose-500">${L('Delete','ಅಳಿಸಿ')}</button>
            </div>
            ${openSkill === s.id ? ([...s.log].sort((a, b) => b.date.localeCompare(a.date)).map(e => `<div class="flex items-center gap-2 text-sm">
              <span class="flex-1 min-w-0">${e.date || L('No date','ದಿನಾಂಕವಿಲ್ಲ')} · <strong>${fmt(e.h)}</strong> ${escapeHtml(e.note || '')}</span>
              <button data-k="log" data-s="${s.id}" data-e="${e.id}" class="${btn}">${L('Edit','ತಿದ್ದು')}</button>
              <button data-k="delLog" data-s="${s.id}" data-e="${e.id}" class="${btn} text-rose-500">✕</button></div>`).join('') || `<p class="text-xs text-slate-500">${L('No hours yet','ಇನ್ನೂ ಗಂಟೆಗಳಿಲ್ಲ')}</p>`) : ''}
          </div>`;
        }).join('')}
      </div>`;

      const done = () => { skillSync(); closeModal(); renderSkills(c); };
      c.querySelector('#sk-add').onclick = () => skillForm(null, done);
      c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const s = state.skills.find(x => x.id === b.dataset.s), e = s.log.find(x => x.id === b.dataset.e), k = b.dataset.k;
        if (k === 'edit') return skillForm(s, done);
        if (k === 'log') return hourForm(s, e, done);
        if (k === 'history') openSkill = openSkill === s.id ? '' : s.id;
        if (k === 'quick') {
          if (skillHours(s, TODAY()) + 0.5 > 24) return toast(L('A day has only 24 hours','ದಿನಕ್ಕೆ 24 ಗಂಟೆ ಮಾತ್ರ'), 'error');
          s.log.push({ id: UID(), date: TODAY(), h: 0.5, note: '' });
        }
        if (k === 'del') { if (!confirm(L('Delete this skill and all its hours?','ಈ ಕೌಶಲ ಮತ್ತು ಎಲ್ಲಾ ಗಂಟೆಗಳನ್ನು ಅಳಿಸಬೇಕೆ?'))) return; state.skills = state.skills.filter(x => x !== s); }
        if (k === 'delLog') { if (!confirm(L('Delete this entry?','ಈ ನಮೂದು ಅಳಿಸಬೇಕೆ?'))) return; s.log = s.log.filter(x => x !== e); }
        done();
      });
    }

    const fieldCls = 'w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
    const saveBtn = () => `<button class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button>`;

    function skillForm(s, done) {
      const select = (name, list) => `<select name="${name}" class="${fieldCls}">${list.map(o => `<option ${s?.[name] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
      openModal(s ? L('Edit Skill','ಕೌಶಲ ತಿದ್ದು') : L('Add Skill','ಕೌಶಲ ಸೇರಿಸಿ'), `<form id="sf" class="space-y-3">
        <input name="name" required placeholder="${L('Skill name','ಕೌಶಲದ ಹೆಸರು')}" value="${escapeHtml(s?.name || '')}" class="${fieldCls}">
        ${select('category', ['Professional','Communication','Personal'])}${select('level', ['Beginner','Intermediate','Advanced'])}
        <input name="project" placeholder="${L('Practical project','ಪ್ರಾಯೋಗಿಕ ಯೋಜನೆ')}" value="${escapeHtml(s?.project || '')}" class="${fieldCls}">
        <input name="weekGoal" type="number" min="0" max="100" step="0.25" placeholder="${L('Weekly goal in hours (optional)','ವಾರದ ಗುರಿ, ಗಂಟೆಗಳಲ್ಲಿ (ಐಚ್ಛಿಕ)')}" value="${s?.weekGoal || ''}" class="${fieldCls}">${saveBtn()}</form>`);
      document.getElementById('sf').onsubmit = ev => {
        ev.preventDefault(); const v = Object.fromEntries(new FormData(ev.target));
        if (!v.name.trim()) return;
        v.name = v.name.trim(); v.weekGoal = Number(v.weekGoal) || 0;
        s ? Object.assign(s, v) : state.skills.push({ id: UID(), ...v, hours: 0, log: [] });
        done();
      };
    }

    function hourForm(s, e, done) {
      openModal(`${e ? L('Edit hours','ಗಂಟೆ ತಿದ್ದು') : L('Add hours','ಗಂಟೆ ಸೇರಿಸಿ')}: ${s.name}`, `<form id="hf2" class="space-y-3">
        <input name="date" type="date" max="${TODAY()}" ${e && !e.date ? '' : 'required'} value="${e ? e.date : TODAY()}" class="${fieldCls}">
        <input name="h" type="number" required min="0.01" ${e && !e.date ? '' : 'max="24"'} step="any" placeholder="${L('Hours, e.g. 1.5','ಗಂಟೆಗಳು, ಉದಾ. 1.5')}" value="${e?.h || ''}" class="${fieldCls}">
        <input name="note" placeholder="${L('What did you practise?','ಏನು ಅಭ್ಯಾಸ ಮಾಡಿದಿರಿ?')}" value="${escapeHtml(e?.note || '')}" class="${fieldCls}">${saveBtn()}</form>`);
      document.getElementById('hf2').onsubmit = ev => {
        ev.preventDefault(); const v = Object.fromEntries(new FormData(ev.target)); v.h = Number(v.h);
        const sameDay = s.log.filter(x => x !== e && v.date && x.date === v.date).reduce((a, x) => a + x.h, 0);
        // Undated older totals may exceed 24h
        if (!(v.h > 0) || (v.date && sameDay + v.h > 24)) return toast(L('Enter up to 24 hours per day','ದಿನಕ್ಕೆ 24 ಗಂಟೆಯೊಳಗೆ ನಮೂದಿಸಿ'), 'error');
        e ? Object.assign(e, v) : s.log.push({ id: UID(), ...v });
        openSkill = s.id; done();
      };
    }

    function renderHobbies(c) {
      c.innerHTML = `<div class="space-y-5"><div class="flex justify-between"><button id="rh" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-semibold">✨ Try Something New</button><button id="ah" class="px-4 py-2 rounded-xl border border-sage-300 dark:border-sage-700 text-sm">+ Add</button></div><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${state.hobbies.map(h => `<div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 space-y-2"><h3 class="font-semibold">${escapeHtml(h.name)}</h3><div class="text-xs text-slate-500 flex justify-between"><span>Enjoyment</span><span>${h.enjoyment}/5</span></div><input type="range" min="1" max="5" value="${h.enjoyment}" data-h="${h.id}:enjoyment" class="w-full accent-sage-500" /><div class="text-xs text-slate-500 flex justify-between"><span>Desire to continue</span><span>${h.desire}/5</span></div><input type="range" min="1" max="5" value="${h.desire}" data-h="${h.id}:desire" class="w-full accent-blue-500" /></div>`).join('')}</div></div>`;
      document.getElementById('rh').onclick = () => toast(`Try 15 minutes of: ${state.hobbies[Math.floor(Math.random() * state.hobbies.length)].name}!`, 'success');
      document.getElementById('ah').onclick = () => { openModal('Add Hobby', `<form id="hf" class="space-y-3"><input name="name" required placeholder="Hobby name" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><button class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button></form>`); document.getElementById('hf').onsubmit = e => { e.preventDefault(); state.hobbies.unshift({ id: UID(), name: new FormData(e.target).get('name'), enjoyment: 3, desire: 3 }); saveState(); closeModal(); renderHobbies(c); }; };
      c.querySelectorAll('[data-h]').forEach(r => r.onchange = () => { const [id, f] = r.dataset.h.split(':'); const h = state.hobbies.find(x => x.id === id); if (h) { h[f] = Number(r.value); saveState(); renderHobbies(c); } });
    }

    function renderHabits(c) {
      const days = Array.from({ length: 7 }).map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return DKEY(d); });
      c.innerHTML = `<div class="space-y-5"><div class="flex justify-between items-center gap-2"><p class="text-xs text-slate-500">${t('missed_habit_msg')}</p><button id="ahb" class="px-4 py-2 rounded-xl bg-sage-500 text-white text-sm font-medium shrink-0">+ New Habit</button></div><div class="bg-white dark:bg-calm-darkcard rounded-3xl p-5 border border-sage-200/60 dark:border-sage-700/30 overflow-x-auto"><table class="w-full text-sm min-w-[480px]"><thead><tr class="text-xs text-slate-400 border-b border-sage-100 dark:border-slate-800"><th class="text-left pb-3">Habit</th>${days.map(d => `<th class="pb-3 text-center">${d.slice(5)}</th>`).join('')}<th class="pb-3 text-right">${t('delete')}</th></tr></thead><tbody>${state.habits.map(h => `<tr class="border-b border-sage-100/50 dark:border-slate-800/60"><td class="py-3 font-medium">${escapeHtml(h.name)}</td>${days.map(d => `<td class="py-3 text-center"><button data-ht="${h.id}:${d}" class="w-7 h-7 rounded-lg transition ${h.completions && h.completions[d] ? 'bg-sage-500 text-white' : 'bg-sage-50 dark:bg-slate-800'}">${h.completions && h.completions[d] ? '✓' : ''}</button></td>`).join('')}<td class="py-3 text-right"><button data-hd="${h.id}" class="text-xs text-rose-500">✕</button></td></tr>`).join('')}</tbody></table></div></div>`;
      document.getElementById('ahb').onclick = () => { openModal('New Habit', `<form id="habf" class="space-y-3"><input name="name" required placeholder="Habit name" class="w-full px-3 py-2 rounded-xl border border-sage-200 dark:border-slate-700 bg-transparent text-sm" /><button class="w-full py-2.5 rounded-xl bg-sage-500 text-white text-sm font-semibold">${t('save')}</button></form>`); document.getElementById('habf').onsubmit = e => { e.preventDefault(); state.habits.push({ id: UID(), name: new FormData(e.target).get('name'), completions: {} }); saveState(); closeModal(); renderHabits(c); }; };
      c.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.ht.split(':'); const h = state.habits.find(x => x.id === id); if (h) { h.completions = h.completions || {}; h.completions[d] = !h.completions[d]; saveState(); renderHabits(c); } });
      c.querySelectorAll('[data-hd]').forEach(b => b.onclick = () => { state.habits = state.habits.filter(x => x.id !== b.dataset.hd); saveState(); renderHabits(c); });
    }
