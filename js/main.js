    // =========================================================================
    // BOOTSTRAP
    // =========================================================================
    window.addEventListener('DOMContentLoaded', () => {
      applyStaticI18n();
      renderNavigation();
      renderRoute();

      document.querySelectorAll('.pin-key').forEach(b => b.onclick = () => handlePinKey(b.dataset.key));
      document.getElementById('pin-clear').onclick = () => { enteredPin = ''; renderPinDots(); };
      document.getElementById('pin-back').onclick = () => { enteredPin = enteredPin.slice(0, -1); renderPinDots(); };
      document.getElementById('pin-submit-setup').onclick = async () => {
        if (enteredPin.length < 4) { document.getElementById('lock-error').textContent = 'Enter at least 4 digits.'; return; }
        state.settings.pinEnabled = true;
        state.settings.pinHash = await hashPin(enteredPin);
        saveState(); hideLockScreen(); renderRoute(); toast('PIN App Lock enabled', 'success');
      };
      document.getElementById('pin-skip-setup').onclick = () => { state.settings.pinSetupSkipped = true; saveState(); hideLockScreen(); };

      document.getElementById('lang-toggle-btn').onclick = toggleLanguage;
      document.getElementById('open-quick-add').onclick = openQuickAdd;
      document.getElementById('top-theme-btn').onclick = toggleTheme;
      document.getElementById('sidebar-theme-btn').onclick = toggleTheme;
      document.getElementById('top-lock-btn').onclick = () => showLockScreen(!state.settings.pinEnabled);
      document.getElementById('sidebar-lock-btn').onclick = () => showLockScreen(!state.settings.pinEnabled);
      document.getElementById('modal-close').onclick = closeModal;
      document.getElementById('modal-backdrop').onclick = closeModal;
      document.getElementById('mobile-more-btn').onclick = () => document.getElementById('more-drawer').classList.remove('hidden');
      document.getElementById('more-drawer-backdrop').onclick = () => document.getElementById('more-drawer').classList.add('hidden');
      ['click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, resetIdleTimer));

      if (state.settings.pinEnabled) showLockScreen(false);
      else if (!state.settings.pinSetupSkipped) showLockScreen(true);
    });
  