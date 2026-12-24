    // =========================================================================
    // THEME & LANGUAGE
    // =========================================================================
    function applyTheme() {
      const dark = state.settings.theme === 'dark';
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('.theme-label').forEach(el => el.textContent = dark ? t('lightMode') : t('darkMode'));
    }

    function toggleTheme() {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      saveState(); applyTheme();
    }

    function toggleLanguage() {
      state.settings.lang = state.settings.lang === 'en' ? 'kn' : 'en';
      saveState();
      applyStaticI18n();
      renderNavigation();
      renderRoute();
      toast(state.settings.lang === 'kn' ? 'ಭಾಷೆ ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ' : 'Language switched to English', 'success');
    }

    function applyStaticI18n() {
      document.getElementById('lang-toggle-btn').textContent = state.settings.lang === 'en' ? 'ಕನ್ನಡ' : 'English';
      document.getElementById('sidebar-tagline').textContent = t('tagline');
      document.getElementById('quick-add-label').textContent = t('quickAdd');
      document.querySelectorAll('.lock-btn-label').forEach(el => el.textContent = t('lockNow'));
      document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
      applyTheme();
    }
