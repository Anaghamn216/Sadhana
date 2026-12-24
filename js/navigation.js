    // =========================================================================
    // NAVIGATION
    // =========================================================================
    function renderNavigation() {
      document.getElementById('desktop-nav').innerHTML = NAV_ITEMS.map(item => {
        const active = currentRoute === item.id;
        return `<button data-nav="${item.id}" class="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${active ? 'bg-sage-100 text-sage-700 dark:bg-sage-700/40 dark:text-sage-100' : 'text-slate-600 dark:text-slate-400 hover:bg-sage-50 dark:hover:bg-slate-800/70'}">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="${item.icon}"/></svg>
          <span class="truncate">${t('nav_' + item.key)}</span>
        </button>`;
      }).join('');

      document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
        const active = btn.dataset.nav === currentRoute;
        btn.classList.toggle('text-sage-600', active);
        btn.classList.toggle('dark:text-sage-300', active);
        btn.classList.toggle('text-slate-500', !active);
      });

      document.getElementById('more-drawer-grid').innerHTML = NAV_ITEMS.slice(4).map(item => `
        <button data-nav="${item.id}" class="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-sage-200/70 dark:border-sage-700/30 ${currentRoute === item.id ? 'bg-sage-100 dark:bg-sage-700/40 text-sage-700 dark:text-sage-100' : 'bg-sage-50/50 dark:bg-slate-800/60'}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="${item.icon}"/></svg>
          <span class="text-xs font-medium">${t('nav_' + item.key)}</span>
        </button>`).join('');

      document.getElementById('page-title').textContent = t('title_' + currentRoute);
      document.querySelectorAll('[data-nav]').forEach(btn => {
        btn.onclick = () => {
          currentRoute = btn.dataset.nav;
          document.getElementById('more-drawer').classList.add('hidden');
          renderNavigation(); renderRoute();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });
    }
