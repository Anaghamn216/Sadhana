    // =========================================================================
    // PIN APP LOCK
    // =========================================================================
    let enteredPin = '';
    let isSetupMode = false;

    function showLockScreen(setup = false) {
      isLocked = true; isSetupMode = setup; enteredPin = '';
      document.getElementById('lock-error').textContent = '';
      document.getElementById('lock-subtitle').textContent = setup
        ? 'Create a 4–6 digit PIN to protect your space'
        : 'Enter your PIN to unlock your private space';
      document.getElementById('pin-submit-setup').classList.toggle('hidden', !setup);
      document.getElementById('pin-skip-setup').classList.toggle('hidden', !setup);
      document.getElementById('lock-screen').classList.remove('hidden');
      renderPinDots();
    }

    function hideLockScreen() {
      isLocked = false; enteredPin = '';
      document.getElementById('lock-screen').classList.add('hidden');
      resetIdleTimer();
    }

    function renderPinDots() {
      document.getElementById('pin-dots').innerHTML = Array.from({ length: 6 }).map((_, i) =>
        `<span class="w-3.5 h-3.5 rounded-full transition-all ${i < enteredPin.length ? 'bg-sage-500 scale-110' : 'bg-sage-100 dark:bg-slate-700'}"></span>`
      ).join('');
    }

    async function handlePinKey(key) {
      if (enteredPin.length >= 6) return;
      enteredPin += key;
      document.getElementById('lock-error').textContent = '';
      renderPinDots();
      if (!isSetupMode && enteredPin.length >= 4) {
        const h = await hashPin(enteredPin);
        if (h === state.settings.pinHash) {
          hideLockScreen(); toast('Welcome back', 'success');
        } else if (enteredPin.length === 6) {
          document.getElementById('lock-error').textContent = 'Incorrect PIN. Please try again.';
          enteredPin = ''; renderPinDots();
        }
      }
    }

    function resetIdleTimer() {
      clearTimeout(idleTimer);
      if (!state.settings.pinEnabled || isLocked) return;
      const mins = Number(state.settings.idleMinutes || 5);
      if (mins > 0) idleTimer = setTimeout(() => showLockScreen(false), mins * 60 * 1000);
    }
