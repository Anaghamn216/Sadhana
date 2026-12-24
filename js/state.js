const STORAGE_KEY = 'mylifeos_v2_data';
    const DKEY = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const TODAY = () => DKEY();
    const UID = () => 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

    const NAV_ITEMS = [
      { id: 'home', key: 'home', icon: 'M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75' },
      { id: 'planner', key: 'planner', icon: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
      { id: 'journal', key: 'journal', icon: 'M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25' },
      { id: 'thoughts', key: 'thoughts', icon: 'M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18' },
      { id: 'timetable', key: 'timetable', icon: 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z' },
      { id: 'goals', key: 'goals', icon: 'M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5' },
      { id: 'skills', key: 'skills', icon: 'M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342' },
      { id: 'hobbies', key: 'hobbies', icon: 'M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763' },
      { id: 'habits', key: 'habits', icon: 'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182' },
      { id: 'coach', key: 'coach', icon: 'M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z' },
      { id: 'progress', key: 'progress', icon: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z' },
      { id: 'library', key: 'library', icon: 'M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z' },
      { id: 'settings', key: 'settings', icon: 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z' },
    ];

    const DEFAULT_STATE = () => ({
      settings: {
        theme: 'light',
        lang: 'en',
        pinEnabled: false,
        pinHash: '',
        pinSetupSkipped: false,
        idleMinutes: 5,
        userName: 'Friend',
        aiConsent: { goals: true, tasks: true, habits: true, journal: true },
        notifications: { morning: '08:00', afternoon: '14:00', evening: '21:00', enabled: false }
      },
      moodLog: {},
      wellness: {},
      tasks: [
        { id: UID(), title: 'Plan top 3 priorities for today', description: 'Focus on what brings calm clarity.', category: 'MUST DO', priority: 'High', dueDate: TODAY(), dueTime: '09:00', duration: 15, completed: false, notes: '' },
        { id: UID(), title: '20 mins focused reading or skill practice', description: 'Small steady steps.', category: 'SELF-IMPROVEMENT', priority: 'Medium', dueDate: TODAY(), dueTime: '18:30', duration: 20, completed: false, notes: '' }
      ],
      journal: [],
      thoughts: [],
      goals: [
        { id: UID(), title: 'Build calm, consistent daily habits', category: 'Health', why: 'Small daily actions rebuild confidence and peace of mind.', targetDate: '2027-06-30', progress: 35, milestones: '30-day gentle streak', dailyAction: 'Drink water & walk 20 mins' }
      ],
      skills: [
        { id: UID(), name: 'Spoken English & Communication', category: 'Communication', level: 'Intermediate', hours: 4.5, project: '2-minute daily summary', roadmap: [{ text: 'Practice clear phrasing', done: true }, { text: 'Learn 5 new idioms', done: false }] },
        { id: UID(), name: 'AI Tools & Productivity', category: 'Professional', level: 'Beginner', hours: 2.0, project: 'Automate weekly review notes', roadmap: [{ text: 'Structure effective prompts', done: true }, { text: 'Build personal knowledge workflow', done: false }] }
      ],
      hobbies: [
        { id: UID(), name: 'Photography', enjoyment: 4, interest: 4, difficulty: 2, timeRequired: 2, desire: 4 },
        { id: UID(), name: 'Sketching & Drawing', enjoyment: 3, interest: 4, difficulty: 3, timeRequired: 1, desire: 3 },
        { id: UID(), name: 'Cooking New Recipes', enjoyment: 4, interest: 3, difficulty: 2, timeRequired: 2, desire: 4 },
        { id: UID(), name: 'Gardening', enjoyment: 4, interest: 3, difficulty: 2, timeRequired: 2, desire: 4 }
      ],
      habits: [
        { id: UID(), name: 'Drink 8 glasses of water', freq: 'Daily', completions: {} },
        { id: UID(), name: '20 min movement / walk', freq: 'Daily', completions: {} },
        { id: UID(), name: 'Evening journal check-in', freq: 'Daily', completions: {} }
      ],
      library: [
        { id: UID(), title: 'Clarity comes from action, not thought', type: 'Quote', tags: 'mindset, recovery', content: 'When overthinking loops, take the smallest reversible step and gather real feedback.' }
      ],
      weeklyReviews: [],
      coachMessages: [
        { role: 'assistant', text: 'Welcome to Sadhana. I am your calm, bilingual growth companion. How can I help you think clearly today?' }
      ]
    });

    let state = loadState();
    let currentRoute = 'home';
    let isLocked = false;
    let idleTimer = null;

    const t = (key) => (I18N[state.settings.lang] && I18N[state.settings.lang][key]) || I18N.en[key] || key;

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_STATE();
        const d = DEFAULT_STATE(), p = JSON.parse(raw);
        return { ...d, ...p, settings: { ...d.settings, ...p.settings } };
      } catch { return DEFAULT_STATE(); }
    }

    function saveState() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
      catch { toast('Storage limit reached. Export JSON backup.', 'error'); }
    }

    function escapeHtml(str) {
      return String(str ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
    }

    // SHA-256 PIN Hashing (with synchronous fallback if subtle crypto unavailable)
    async function hashPin(pin) {
      try {
        if (window.crypto && window.crypto.subtle) {
          const data = new TextEncoder().encode(pin + '::mylifeos_salt');
          const buf = await window.crypto.subtle.digest('SHA-256', data);
          return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
      } catch {}
      let h = 2166136261;
      for (let i = 0; i < pin.length; i++) { h ^= pin.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(16);
    }

    function toast(msg, type = 'info') {
      const box = document.getElementById('toast-container');
      const el = document.createElement('div');
      const colors = type === 'error' ? 'bg-rose-600 text-white' : type === 'success' ? 'bg-sage-500 text-white' : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900';
      el.className = `pointer-events-auto px-4 py-2.5 rounded-2xl text-xs font-medium shadow-lg fade-in ${colors}`;
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 200); }, 2800);
    }

    function openModal(title, htmlContent) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = htmlContent;
      document.getElementById('app-modal').classList.remove('hidden');
    }

    function closeModal() { document.getElementById('app-modal').classList.add('hidden'); }
