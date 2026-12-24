// Offline coach: safety, commands, typo-tolerant intent matching, answers from your data (English + Kannada)
const AI = (() => {
  try { localStorage.removeItem('mylifeos_ai_key'); } catch {}
  const isKn = s => /[\u0C80-\u0CFF]/.test(s) || /\b(nanna|nanage|hege|yenu|enu|beku|illa|ivattu|nale|maadu|madu|madbeku|guri|kelasa)\b/i.test(s);
  const crisis = /suicid|kill myself|end (my )?life|self.?harm|hurt myself|want to die|no reason to live|ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು|ಸಾಯುವ|saaya?beku/i;

  const dist = (a, b) => { let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(c[j-1] + 1, p[j] + 1, p[j-1] + (a[i-1] !== b[j-1])); p = c; }
    return p[b.length]; };
  // Latin keywords allow one typo in longer words; Kannada matches by stem
  const hit = (s, words, k) => /^[a-z]/.test(k) ? (k.includes(' ') ? s.includes(k) : words.some(w => w === k || (k.length > 3 && w.startsWith(k)) || (k.length > 4 && (dist(w, k) === 1 || (w[0] === k[0] && [...w].sort().join() === [...k].sort().join()))))) : s.includes(k);
  const find = (list, name, key) => { const n = name.toLowerCase().trim(); return n && (list.find(x => x[key].toLowerCase() === n) || list.find(x => x[key].toLowerCase().includes(n))); };

  const open = () => dayPlan().filter(x => !x.done);
  const lines = a => a.map(x => `• ${x.time || '--'} ${x.title}`).join('\n');
  const goal = () => state.goals.filter(g => g.progress < 100).sort((a, b) => String(a.targetDate || '9').localeCompare(String(b.targetDate || '9')))[0];
  const nextText = kn => { const n = nextBlock(); return n ? `${n.time} ${n.title}` : (kn ? 'ಯಾವುದೂ ಬಾಕಿ ಇಲ್ಲ' : 'nothing pending'); };
  const addTask = (title, date, time) => state.tasks.push({ id: UID(), title, description: '', category: 'SHOULD DO', priority: 'Medium', dueDate: date, dueTime: time, duration: 30, completed: false });

  function command(text, kn) {
    const say = (en, k) => kn ? k : en; let m;
    if ((m = text.match(/^(?:add task|add|remind me to|ಕೆಲಸ ಸೇರಿಸು|ಸೇರಿಸು)\s*:?\s+(?!goal|habit)(.+)$/i))) {
      let title = m[1], time = '', date = TODAY();
      const daily = /\b(daily|every ?day)\b|ಪ್ರತಿದಿನ/i.test(title);
      if (/\btomorrow\b|ನಾಳೆ/i.test(title)) { const d = new Date(); d.setDate(d.getDate() + 1); date = DKEY(d); }
      const tm = title.match(/(?:\bat\s+)?\b(\d{1,2})(?::(\d{2}))\s*(am|pm)?|(?:\bat\s+)(\d{1,2})\s*(am|pm)?|\b(\d{1,2})\s*(am|pm)\b/i);
      if (tm) {
        let h = +(tm[1] || tm[4] || tm[6]); const min = tm[2] || '00', ap = (tm[3] || tm[5] || tm[7] || '').toLowerCase();
        if (ap) h = h % 12 + (ap === 'pm' ? 12 : 0);
        if (h > 23 || +min > 59) return say('That time is not valid. Try 18:00 or 6pm.', 'ಸಮಯ ಸರಿಯಿಲ್ಲ. 18:00 ಅಥವಾ 6pm ಎಂದು ಬರೆಯಿರಿ.');
        time = `${String(h).padStart(2, '0')}:${min}`; title = title.replace(tm[0], '');
      }
      title = title.replace(/\b(tomorrow|today|daily|every ?day)\b|ನಾಳೆ|ಇಂದು|ಪ್ರತಿದಿನ/gi, '').trim();
      if (!title) return say('Tell me the task name too.', 'ಕೆಲಸದ ಹೆಸರನ್ನೂ ತಿಳಿಸಿ.');
      if (daily) state.fixed.push({ id: UID(), time: time || '09:00', title, days: [0,1,2,3,4,5,6] }); else addTask(title, date, time);
      return say(`Added: ${title} (${daily ? 'every day' : date}${time ? ' ' + time : daily ? ' 09:00' : ''}).`, `ಸೇರಿಸಲಾಗಿದೆ: ${title} (${daily ? 'ಪ್ರತಿದಿನ' : date} ${time || (daily ? '09:00' : '')}).`);
    }
    if ((m = text.match(/^add (goal|habit)\s*:?\s+(.+)$/i))) {
      if (m[1].toLowerCase() === 'goal') state.goals.unshift({ id: UID(), title: m[2], category: 'Personal', why: '', targetDate: '', progress: 0, milestones: [] });
      else state.habits.push({ id: UID(), name: m[2], freq: 'Daily', completions: {} });
      return say(`Added ${m[1].toLowerCase()}: ${m[2]}`, `ಸೇರಿಸಲಾಗಿದೆ: ${m[2]}`);
    }
    if ((m = text.match(/^(?:done|complete|finished|i did|ಮುಗಿಯಿತು)\s*:?\s+(.+)$/i))) {
      const h = find(state.habits, m[1], 'name'), x = find(open(), m[1], 'title');
      if (x) { const t = state.tasks.find(i => i.id === x.id); if (t) t.completed = true; else (state.fixedDone[TODAY()] ||= []).push(x.id); }
      else if (h) (h.completions ||= {})[TODAY()] = true;
      else return say(`I could not find "${m[1]}" in today's open items.`, `"${m[1]}" ಇಂದಿನ ಬಾಕಿ ಪಟ್ಟಿಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.`);
      return say(`Marked done. Next: ${nextText()}.`, `ಪೂರ್ಣ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ಮುಂದೆ: ${nextText(true)}.`);
    }
    if (/^(drank water|\+?water|ನೀರು ಕುಡಿದೆ)$/i.test(text)) { const w = getTodayWellness(); w.water++; return say(`Water: ${w.water} / 8`, `ನೀರು: ${w.water} / 8`); }
  }

  // [english and kanglish keywords, Kannada stems, English answer, Kannada answer]
  const INTENTS = [
    [['hello','hi','hey','namaste','namaskara'], ['ನಮಸ್ಕಾರ','ಹಲೋ'], () => `Hello. Next up: ${nextText()}. Ask me to plan your day, review a goal or help you focus.`, () => `ನಮಸ್ಕಾರ. ಮುಂದಿನದು: ${nextText(true)}. ದಿನದ ಯೋಜನೆ, ಗುರಿ ಅಥವಾ ಗಮನದ ಬಗ್ಗೆ ಕೇಳಿ.`],
    [['plan','today','schedule','next','pending','timetable','ivattu','kelasa'], ['ಇಂದು','ಯೋಜನೆ','ಮುಂದೆ','ವೇಳಾ','ಬಾಕಿ','ಕೆಲಸ'], () => `Next: ${nextText()}.\n${lines(open().slice(0, 8))}`, () => `ಮುಂದಿನದು: ${nextText(true)}.\n${lines(open().slice(0, 8))}`],
    [['priority','prioritize','important','first','overwhelm','too much','busy'], ['ಮುಖ್ಯ','ಆದ್ಯತೆ','ಮೊದಲು','ಹೆಚ್ಚು ಕೆಲಸ'], () => `Pick only these 3 and let the rest wait:\n${lines(open().slice(0, 3))}`, () => `ಈ 3 ಮಾತ್ರ ಆರಿಸಿ, ಉಳಿದವು ನಂತರ:\n${lines(open().slice(0, 3))}`],
    [['goal','achieve','target','dream','career','success','guri'], ['ಗುರಿ','ಸಾಧಿ','ಯಶಸ್ಸು','ಕನಸು'], () => { const g = goal(); return g ? `Goal: "${g.title}" (${g.progress}%${g.targetDate ? ', due ' + g.targetDate : ''}).\n1. Write the result you want this week.\n2. Split it into 3 tasks of 30 minutes.\n3. Schedule one: add ${g.title} work daily at 18:00\n4. Review on Sunday and update the percentage.` : 'No open goal yet. Type: add goal Learn spoken English'; }, () => { const g = goal(); return g ? `ಗುರಿ: "${g.title}" (${g.progress}%).\n1. ಈ ವಾರದ ಫಲಿತಾಂಶ ಬರೆಯಿರಿ.\n2. 30 ನಿಮಿಷದ 3 ಕೆಲಸಗಳಾಗಿ ವಿಂಗಡಿಸಿ.\n3. ವೇಳಾಪಟ್ಟಿಯಲ್ಲಿ ಪ್ರತಿದಿನ ಒಂದು ಸಮಯ ಇಡಿ.\n4. ಭಾನುವಾರ ಪರಿಶೀಲಿಸಿ.` : 'ಇನ್ನೂ ಗುರಿ ಇಲ್ಲ. ಹೀಗೆ ಬರೆಯಿರಿ: add goal ಇಂಗ್ಲಿಷ್ ಕಲಿಯುವುದು'; }],
    [['progress','score','review','week','report','how am i'], ['ಪ್ರಗತಿ','ವಿಮರ್ಶೆ','ವಾರ'], () => `Today ${dayScore()}%, habits ${getHabitCompletionPct()}%.\n${week()}`, () => `ಇಂದು ${dayScore()}%, ಅಭ್ಯಾಸ ${getHabitCompletionPct()}%.\n${week()}`],
    [['habit','routine','consistent','discipline','streak'], ['ಅಭ್ಯಾಸ','ಶಿಸ್ತು','ದಿನಚರಿ'], () => `Still open today: ${missing() || 'none'}. Start tiny (2 minutes), attach it to something you already do, and never miss twice.`, () => `ಇಂದು ಬಾಕಿ: ${missing() || 'ಯಾವುದೂ ಇಲ್ಲ'}. 2 ನಿಮಿಷದಿಂದ ಶುರುಮಾಡಿ, ಈಗಿರುವ ಕೆಲಸಕ್ಕೆ ಜೋಡಿಸಿ, ಎರಡು ದಿನ ಸತತ ತಪ್ಪಿಸಬೇಡಿ.`],
    [['stress','anxious','anxiety','worry','overthink','fear','afraid','sad','angry','lonely','chinte','bhaya','bejaru'], ['ಚಿಂತೆ','ಒತ್ತಡ','ಭಯ','ಬೇಸರ','ಕೋಪ','ಆತಂಕ','ಒಂಟಿ'], () => 'That sounds heavy. Breathe in for 4, out for 6, five times. Then write what you know, what you are guessing, and one thing you control. If it keeps weighing on you, talk to someone you trust or call Tele-MANAS 14416.', () => 'ಇದು ಭಾರವೆನಿಸುತ್ತಿದೆ. 4 ಎಣಿಕೆ ಉಸಿರು ಒಳಗೆ, 6 ಹೊರಗೆ, ಐದು ಬಾರಿ. ಗೊತ್ತಿರುವುದು, ಊಹೆ, ನಿಮ್ಮ ಹಿಡಿತದಲ್ಲಿರುವ ಒಂದು ವಿಷಯ ಬರೆಯಿರಿ. ಮುಂದುವರಿದರೆ ನಂಬಿಕೆಯವರೊಂದಿಗೆ ಮಾತಾಡಿ ಅಥವಾ Tele-MANAS 14416 ಗೆ ಕರೆ ಮಾಡಿ.'],
    [['lazy','motivation','procrastinate','focus','distract','concentrate','phone','bore','somari','gamana'], ['ಸೋಮಾರಿ','ಪ್ರೇರಣೆ','ಗಮನ','ಏಕಾಗ್ರತೆ'], () => `Put the phone in another room, set 25 minutes, and do only: ${nextText()}. Take a 5 minute break after. Starting is enough for now.`, () => `ಫೋನ್ ಬೇರೆ ಕೋಣೆಯಲ್ಲಿಡಿ, 25 ನಿಮಿಷ ಟೈಮರ್ ಇಟ್ಟು ಇದನ್ನು ಮಾತ್ರ ಮಾಡಿ: ${nextText(true)}. ನಂತರ 5 ನಿಮಿಷ ವಿರಾಮ.`],
    [['study','learn','exam','skill','english','coding','read','memory','odu','kali'], ['ಓದು','ಕಲಿ','ಪರೀಕ್ಷೆ','ಕೌಶಲ','ನೆನಪು'], () => 'Study in 25 minute rounds. Close the book and recall what you read, then revise after 1, 3 and 7 days. Spend most time practising, not rereading.', () => '25 ನಿಮಿಷಗಳ ಸುತ್ತಿನಲ್ಲಿ ಓದಿ. ಪುಸ್ತಕ ಮುಚ್ಚಿ ನೆನಪಿಸಿಕೊಳ್ಳಿ. 1, 3, 7 ದಿನಗಳ ನಂತರ ಪುನರಾವರ್ತಿಸಿ. ಮತ್ತೆ ಓದುವುದಕ್ಕಿಂತ ಅಭ್ಯಾಸ ಮಾಡಿ.'],
    [['sleep','tired','night','wake','nidre'], ['ನಿದ್ರೆ','ದಣಿ','ರಾತ್ರಿ'], () => 'Wake at the same time daily, stop screens 30 minutes before bed, avoid caffeine after afternoon, and write tomorrow’s top 3 tonight.', () => 'ಪ್ರತಿದಿನ ಒಂದೇ ಸಮಯಕ್ಕೆ ಏಳಿ, ಮಲಗುವ 30 ನಿಮಿಷ ಮೊದಲು ಪರದೆ ನಿಲ್ಲಿಸಿ, ಮಧ್ಯಾಹ್ನದ ನಂತರ ಕಾಫಿ ಬೇಡ, ನಾಳೆಯ 3 ಕೆಲಸ ಬರೆಯಿರಿ.'],
    [['exercise','health','fitness','walk','water','diet','arogya'], ['ವ್ಯಾಯಾಮ','ಆರೋಗ್ಯ','ನಡಿಗೆ','ನೀರು'], () => `Today: water ${getTodayWellness().water}/8, exercise ${getTodayWellness().exercise} min. A 10 minute walk is a good next step.`, () => `ಇಂದು: ನೀರು ${getTodayWellness().water}/8, ವ್ಯಾಯಾಮ ${getTodayWellness().exercise} ನಿಮಿಷ. 10 ನಿಮಿಷ ನಡೆಯಿರಿ.`],
    [['help','commands','what can','sahaya'], ['ಸಹಾಯ','ಏನು ಮಾಡ'], () => 'Try:\n• add Read tomorrow at 6pm\n• add Walk daily at 07:00\n• add goal Save money\n• add habit Meditate\n• done Read\n• drank water\n• my goal / weekly review / help me focus', () => 'ಹೀಗೆ ಬರೆಯಿರಿ:\n• ಸೇರಿಸು ಓದು ನಾಳೆ 6pm\n• add habit ಧ್ಯಾನ\n• done Read\n• ನೀರು ಕುಡಿದೆ\n• ನನ್ನ ಗುರಿ / ವಾರದ ಪ್ರಗತಿ']
  ];
  const week = () => [6,5,4,3,2,1,0].map(i => { const d = new Date(); d.setDate(d.getDate() - i); return `${DKEY(d).slice(5)}: ${dayScore(DKEY(d))}%`; }).join('\n');
  const missing = () => state.habits.filter(h => !h.completions?.[TODAY()]).map(h => h.name).join(', ');

  function answer(text, kn) {
    const s = text.toLowerCase(), words = s.match(/[a-z]+/g) || [];
    const ranked = INTENTS.map((it, i) => ({ it, i, n: [...it[0], ...it[1]].filter(k => hit(s, words, k)).length })).filter(x => x.n).sort((a, b) => b.n - a.n || (a.i === 0) - (b.i === 0));
    if (ranked.length) return ranked[0].it[kn ? 3 : 2]();
    const q = words.filter(w => w.length > 3);
    const note = state.library.find(n => q.some(w => `${n.title} ${n.tags} ${n.content}`.toLowerCase().includes(w)));
    if (note) return `${kn ? 'ನಿಮ್ಮ ಲೈಬ್ರರಿಯಿಂದ' : 'From your Library'}: ${note.title}\n${note.content}`;
    return kn ? 'ಇದು ನನಗೆ ತಿಳಿದಿಲ್ಲ. ನಾನು ಯೋಜನೆ, ಗುರಿ, ಅಭ್ಯಾಸ, ಓದು, ಗಮನ ಮತ್ತು ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. "ಸಹಾಯ" ಎಂದು ಬರೆಯಿರಿ.' : 'I don’t know that one. I work offline and help with plans, goals, habits, study, focus and wellbeing. Type "help" to see commands.';
  }

  function send(text, c) {
    if (!text) return;
    const kn = isKn(text) || (state.settings.lang === 'kn' && !/[a-z]{3}/i.test(text));
    state.coachMessages.push({ role: 'user', text });
    const reply = crisis.test(text)
      ? (kn ? 'ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ. ದಯವಿಟ್ಟು ಈಗಲೇ Tele-MANAS 14416 ಗೆ ಕರೆ ಮಾಡಿ (ಕನ್ನಡ ಲಭ್ಯ). ತಕ್ಷಣದ ಅಪಾಯವಿದ್ದರೆ 112 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಜೊತೆಗಿರಲು ಕೇಳಿ.' : 'You do not have to handle this alone. Please call Tele-MANAS on 14416 now. If you are in immediate danger, call 112, and ask someone you trust to stay with you.')
      : command(text.trim(), kn) || answer(text, kn);
    state.coachMessages.push({ role: 'assistant', text: reply }); saveState(); renderCoach(c);
    const box = c.querySelector('#cm'); if (box?.lastElementChild) box.lastElementChild.style.whiteSpace = 'pre-line';
  }
  const reflect = (content, mood) => isKn(content) || state.settings.lang === 'kn'
    ? 'ನಿಮ್ಮ ಮನಸ್ಸಿನ ಮಾತು ಬರೆದಿದ್ದೀರಿ. ಇಂದಿನ ಒಂದು ಸಣ್ಣ ಪ್ರಯತ್ನ ಮತ್ತು ನಾಳೆಯ ಒಂದು ಹೆಜ್ಜೆ ಗುರುತಿಸಿ.'
    : `You noted feeling ${mood.toLowerCase()}. Name one effort you made today and one small step for tomorrow.`;
  return { send, reflect };
})();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (isLocked && /^\d$/.test(e.key)) handlePinKey(e.key);
});
