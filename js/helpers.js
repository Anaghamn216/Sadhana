    // =========================================================================
    // HELPERS
    // =========================================================================
    function getTodayWellness() {
      if (!state.wellness[TODAY()]) state.wellness[TODAY()] = { water: 0, exercise: 0, sleep: 7 };
      return state.wellness[TODAY()];
    }

    function getHabitCompletionPct() {
      if (!state.habits.length) return 0;
      return Math.round((state.habits.filter(h => h.completions && h.completions[TODAY()]).length / state.habits.length) * 100);
    }

    function getFocusRecommendation() {
      const pendingMust = state.tasks.filter(t => !t.completed && t.category === 'MUST DO');
      const pendingAny = state.tasks.filter(t => !t.completed);
      const incompleteHabits = state.habits.filter(h => !(h.completions && h.completions[TODAY()]));
      const hour = new Date().getHours();
      if (pendingMust.length) return { title: pendingMust[0].title, reason: `Top MUST DO (${pendingMust[0].duration || 15} mins). Completing it early eases mental load.`, actionLabel: t('nav_planner'), nav: 'planner' };
      if (hour >= 20 && !state.journal.some(j => j.date === TODAY() && j.type === 'Evening')) return { title: 'Evening Check-In', reason: 'Unloading your thoughts helps calm overthinking before sleep.', actionLabel: t('nav_journal'), nav: 'journal' };
      if (incompleteHabits.length) return { title: incompleteHabits[0].name, reason: 'A gentle habit step keeps your recovery momentum steady.', actionLabel: t('nav_habits'), nav: 'habits' };
      if (pendingAny.length) return { title: pendingAny[0].title, reason: `Next up: ${pendingAny[0].category}.`, actionLabel: t('nav_planner'), nav: 'planner' };
      return { title: 'Rest or explore a hobby', reason: t('recovery_msg'), actionLabel: t('nav_hobbies'), nav: 'hobbies' };
    }

    function renderRoute() {
      const main = document.getElementById('main-content');
      main.classList.remove('fade-in'); void main.offsetWidth; main.classList.add('fade-in');
      const map = { history: renderHistory, timetable: renderTimetable, home: renderHome, planner: renderPlanner, journal: renderJournal, thoughts: renderThoughts, goals: renderGoals, skills: renderSkills, hobbies: renderHobbies, habits: renderHabits, coach: renderCoach, progress: renderProgress, library: renderLibrary, settings: renderSettings };
      (map[currentRoute] || renderHome)(main);
    }
