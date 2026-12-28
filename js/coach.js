'use strict';
/* Offline guide: built-in rules and your saved data. Nothing is sent anywhere. */
const Coach = (() => {
  const isKn = s => /[\u0C80-\u0CFF]/.test(s) || lang() === 'kn';
  const next = () => { const p = dayPlan().filter(x => !x.done); return p.find(x => x.time >= nowHM()) || p[0]; };
  const list = a => a.map(x => `• ${x.time || x.dueTime || ''} ${x.title}`.replace(/  +/g, ' ')).join('\n');
  const find = (arr, name, key) => { const n = name.toLowerCase(); return arr.find(x => x[key].toLowerCase() === n) || arr.find(x => x[key].toLowerCase().includes(n)); };

  function summary(days = 1) {
    const range = lastDays(days), rec = allRecords().filter(r => range.includes(r.date));
    const n = type => rec.filter(r => r.type === type).length;
    const mins = sum(S.focus.filter(f => range.includes(f.date)), f => f.mins);
    const head = days === 1 ? L('Today so far', 'ಇಂದು ಇಲ್ಲಿಯವರೆಗೆ') : L('Last 7 days', 'ಕಳೆದ 7 ದಿನಗಳು');
    return `${head}:\n• ${L('Tasks done', 'ಮುಗಿದ ಕೆಲಸಗಳು')}: ${n('Task')}\n• ${L('Habit check-ins', 'ಅಭ್ಯಾಸ ಗುರುತುಗಳು')}: ${n('Habit')}\n• ${L('Focus minutes', 'ಗಮನದ ನಿಮಿಷಗಳು')}: ${mins}\n• ${L('Journal entries', 'ದಿನಚರಿ ಬರಹಗಳು')}: ${n('Journal')}\n• ${L('Still open for today', 'ಇಂದಿನ ಬಾಕಿ')}: ${todayTasks().length}`;
  }

  function command(text) {
    let m;
    if ((m = text.match(/^add (goal|habit)\s*:?\s+(.+)$/i))) {
      if (m[1].toLowerCase() === 'goal') S.goals.unshift({ id: uid(), title: m[2], category: 'Personal growth', why: '', progress: 0, targetDate: '', dailyAction: '', steps: [] });
      else S.habits.push({ id: uid(), created: today(), name: m[2], kind: 'good', completions: {}, days: [0, 1, 2, 3, 4, 5, 6] });
      return L(`Added ${m[1].toLowerCase()}: ${m[2]}`, `ಸೇರಿಸಲಾಗಿದೆ: ${m[2]}`);
    }
    if ((m = text.match(/^(?:add task|add|remind me to|ಕೆಲಸ ಸೇರಿಸು|ಸೇರಿಸು)\s*:?\s+(.+)$/i))) {
      let title = m[1];
      const daily = /\b(daily|every ?day)\b|ಪ್ರತಿದಿನ/i.test(title);
      title = title.replace(/\b(daily|every ?day)\b|ಪ್ರತಿದಿನ/gi, '');
      const d = Brain.findDate(title); if (d.match) title = title.replace(d.match, '');
      const tm = Brain.findTime(title); if (tm.match) title = title.replace(tm.match, '');
      title = title.replace(/\s{2,}/g, ' ').trim();
      if (!title) return L('Tell me the task name too.', 'ಕೆಲಸದ ಹೆಸರನ್ನೂ ತಿಳಿಸಿ.');
      S.tasks.push(newTask({ title, dueDate: d.date || today(), dueTime: tm.time, repeat: daily ? 'daily' : 'none' }));
      return L(`Added: ${title} (${fmtDay(d.date || today())} ${tm.time}${daily ? ', daily' : ''})`, `ಸೇರಿಸಲಾಗಿದೆ: ${title} (${fmtDay(d.date || today())} ${tm.time}${daily ? ', ಪ್ರತಿದಿನ' : ''})`);
    }
    if ((m = text.match(/^(?:done|complete|finished|i did|ಮುಗಿಯಿತು)\s*:?\s+(.+)$/i))) {
      const item = find(dayPlan().filter(x => !x.done), m[1], 'title'), h = find(S.habits, m[1], 'name');
      if (item && item.fixed) (S.fixedDone[today()] ||= []).push(item.id);
      else if (item) setTaskDone(S.tasks.find(t => t.id === item.id), true);
      else if (h) h.completions[today()] = true;
      else return L(`I could not find "${m[1]}" among today's open items.`, `"${m[1]}" ಇಂದಿನ ಬಾಕಿ ಪಟ್ಟಿಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.`);
      return L('Marked as done. Well done.', 'ಪೂರ್ಣ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ಚೆನ್ನಾಗಿದೆ.');
    }
    if (/^(drank water|\+?water|ನೀರು ಕುಡಿದೆ)$/i.test(text)) { const w = getWellness().water + 1; setWellness({ water: Math.min(w, 30) }); return `${L('Water', 'ನೀರು')}: ${Math.min(w, 30)} / ${S.settings.waterGoal}`; }
    return '';
  }

  const INTENTS = [
    [/\b(week|weekly|review|report|progress)\b|ವಾರ|ಪ್ರಗತಿ/i, () => summary(7)],
    [/\bsummary|how am i|score\b|ಸಾರಾಂಶ/i, () => summary(1)],
    [/stress|anxi|worr|overthink|fear|sad|angry|lonely|overwhelm|chinte|bejaru|ಚಿಂತೆ|ಒತ್ತಡ|ಭಯ|ಬೇಸರ|ಕೋಪ|ಆತಂಕ/i, () => L('That sounds heavy. Breathe in for 4 and out for 6, five times. Then write what you know, what you are guessing, and one thing you can control. The Mind page can guide you through it. If it keeps weighing on you, talk to someone you trust or call Tele-MANAS 14416.', 'ಇದು ಭಾರವೆನಿಸುತ್ತಿದೆ. 4 ಎಣಿಕೆ ಉಸಿರು ಒಳಗೆ, 6 ಹೊರಗೆ, ಐದು ಬಾರಿ. ನಂತರ ಗೊತ್ತಿರುವುದು, ಊಹೆ, ನಿಮ್ಮ ಹಿಡಿತದಲ್ಲಿರುವ ಒಂದು ವಿಷಯ ಬರೆಯಿರಿ. ಮನಸ್ಸು ಪುಟ ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಮುಂದುವರಿದರೆ ನಂಬಿಕೆಯವರೊಂದಿಗೆ ಮಾತಾಡಿ ಅಥವಾ Tele-MANAS 14416 ಗೆ ಕರೆ ಮಾಡಿ.')],
    [/priorit|important|first|too much|busy|ಆದ್ಯತೆ|ಮೊದಲು/i, () => { const a = openTasks().sort(byUrgency).slice(0, 3); return a.length ? L('Pick only these and let the rest wait:\n', 'ಇವನ್ನು ಮಾತ್ರ ಆರಿಸಿ, ಉಳಿದವು ನಂತರ:\n') + list(a) : L('Your task list is clear.', 'ನಿಮ್ಮ ಪಟ್ಟಿ ಖಾಲಿಯಿದೆ.'); }],
    [/plan|today|schedule|next|pending|ivattu|ಇಂದು|ಯೋಜನೆ|ಮುಂದೆ|ಬಾಕಿ/i, () => { const a = dayPlan().filter(x => !x.done); return a.length ? L('Still open today:\n', 'ಇಂದಿನ ಬಾಕಿ:\n') + list(a.slice(0, 8)) : L('Nothing is open today. Try a Brain Dump to plan.', 'ಇಂದು ಬಾಕಿ ಇಲ್ಲ. ಯೋಜನೆಗೆ ಬ್ರೈನ್ ಡಂಪ್ ಬಳಸಿ.'); }],
    [/goal|target|dream|career|guri|ಗುರಿ|ಕನಸು/i, () => { const g = S.goals.find(x => x.progress < 100); return g ? L(`Goal: "${g.title}" (${g.progress}%). Write the result you want this week, split it into three 30-minute tasks, and schedule the first one.`, `ಗುರಿ: "${g.title}" (${g.progress}%). ಈ ವಾರದ ಫಲಿತಾಂಶ ಬರೆದು, 30 ನಿಮಿಷದ ಮೂರು ಕೆಲಸಗಳಾಗಿ ವಿಂಗಡಿಸಿ, ಮೊದಲನೆಯದಕ್ಕೆ ಸಮಯ ಇಡಿ.`) : L('No open goal yet. Type: add goal Learn spoken English', 'ಇನ್ನೂ ಗುರಿ ಇಲ್ಲ. ಹೀಗೆ ಬರೆಯಿರಿ: add goal ಇಂಗ್ಲಿಷ್ ಕಲಿಯುವುದು'); }],
    [/habit|routine|discipline|streak|ಅಭ್ಯಾಸ|ಶಿಸ್ತು/i, () => { const a = habitsOn().filter(h => !h.completions[today()]).map(h => h.name).join(', '); return `${L('Still open today', 'ಇಂದು ಬಾಕಿ')}: ${a || L('none', 'ಯಾವುದೂ ಇಲ್ಲ')}. ${L('Start tiny, attach it to something you already do, and restart gently after a missed day.', 'ಸಣ್ಣದಾಗಿ ಶುರುಮಾಡಿ, ಈಗಿರುವ ಕೆಲಸಕ್ಕೆ ಜೋಡಿಸಿ, ತಪ್ಪಿದರೆ ಶಾಂತವಾಗಿ ಮತ್ತೆ ಆರಂಭಿಸಿ.')}`; }],
    [/lazy|motivat|procrastinat|focus|distract|concentrat|ಸೋಮಾರಿ|ಗಮನ/i, () => { const n = next(); return L(`Put the phone in another room, start a 25 minute focus timer and do only: ${n ? n.title : 'one small task'}. Starting is enough for now.`, `ಫೋನ್ ಬೇರೆ ಕೋಣೆಯಲ್ಲಿಡಿ, 25 ನಿಮಿಷದ ಟೈಮರ್ ಶುರುಮಾಡಿ, ಇದನ್ನು ಮಾತ್ರ ಮಾಡಿ: ${n ? n.title : 'ಒಂದು ಸಣ್ಣ ಕೆಲಸ'}.`); }],
    [/study|learn|exam|memory|ಓದು|ಕಲಿ|ಪರೀಕ್ಷೆ/i, () => L('Study in 25 minute rounds. Close the book and recall what you read, then review after 1, 3 and 7 days. The Learning page has flashcards for this.', '25 ನಿಮಿಷಗಳ ಸುತ್ತಿನಲ್ಲಿ ಓದಿ. ಪುಸ್ತಕ ಮುಚ್ಚಿ ನೆನಪಿಸಿಕೊಳ್ಳಿ, 1, 3, 7 ದಿನಗಳ ನಂತರ ಪುನರಾವರ್ತಿಸಿ. ಕಲಿಕೆ ಪುಟದಲ್ಲಿ ಫ್ಲ್ಯಾಶ್‌ಕಾರ್ಡ್‌ಗಳಿವೆ.')],
    [/sleep|tired|nidre|ನಿದ್ರೆ|ದಣಿ/i, () => L('Wake at the same time daily, stop screens 30 minutes before bed, avoid late caffeine, and write tomorrow’s top 3 tonight.', 'ಪ್ರತಿದಿನ ಒಂದೇ ಸಮಯಕ್ಕೆ ಏಳಿ, ಮಲಗುವ 30 ನಿಮಿಷ ಮೊದಲು ಪರದೆ ನಿಲ್ಲಿಸಿ, ತಡವಾಗಿ ಕಾಫಿ ಬೇಡ, ನಾಳೆಯ 3 ಕೆಲಸ ಇಂದೇ ಬರೆಯಿರಿ.')],
    [/^(hi|hello|hey|namaste|namaskara)\b|ನಮಸ್ಕಾರ|ಹಲೋ/i, () => { const n = next(); return L(`Hello. ${n ? 'Next up: ' + n.title + '.' : ''} Ask me to plan, prioritise, review your week or help you focus.`, `ನಮಸ್ಕಾರ. ${n ? 'ಮುಂದಿನದು: ' + n.title + '.' : ''} ಯೋಜನೆ, ಆದ್ಯತೆ, ವಾರದ ಪ್ರಗತಿ ಅಥವಾ ಗಮನದ ಬಗ್ಗೆ ಕೇಳಿ.`); }],
    [/help|command|sahaya|ಸಹಾಯ/i, () => L('Try:\n• add Read tomorrow at 6pm\n• add Walk daily at 07:00\n• add goal Save money\n• add habit Meditate\n• done Read\n• drank water\n• summary / weekly review', 'ಹೀಗೆ ಬರೆಯಿರಿ:\n• ಸೇರಿಸು ಓದು ನಾಳೆ 6pm\n• add habit ಧ್ಯಾನ\n• done Read\n• ನೀರು ಕುಡಿದೆ\n• ಸಾರಾಂಶ / ವಾರದ ಪ್ರಗತಿ')]
  ];

  function local(text) {
    const done = command(text);
    if (done) return done;
    const hit = INTENTS.find(([re]) => re.test(text));
    if (hit) return hit[1]();
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const note = S.library.find(n => words.some(w => `${n.title} ${n.tags || ''} ${n.content}`.toLowerCase().includes(w)));
    if (note) return `${L('From your Library', 'ನಿಮ್ಮ ಲೈಬ್ರರಿಯಿಂದ')}: ${note.title}\n${note.content}`;
    return L('I don’t know that one. The offline guide helps with plans, goals, habits, study, focus and wellbeing. Type "help" for commands.', 'ಇದು ನನಗೆ ತಿಳಿದಿಲ್ಲ. ಯೋಜನೆ, ಗುರಿ, ಅಭ್ಯಾಸ, ಓದು, ಗಮನ ಮತ್ತು ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. "ಸಹಾಯ" ಎಂದು ಬರೆಯಿರಿ.');
  }

  function send(text) {
    S.coachMessages.push({ role: 'user', text, date: today() });
    const reply = CRISIS_RE.test(text)
      ? (isKn(text)
        ? 'ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ. ದಯವಿಟ್ಟು ಈಗಲೇ Tele-MANAS 14416 ಗೆ ಕರೆ ಮಾಡಿ. ತಕ್ಷಣದ ಅಪಾಯವಿದ್ದರೆ 112 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಜೊತೆಗಿರಲು ಕೇಳಿ.'
        : 'You do not have to handle this alone. Please call Tele-MANAS on 14416 now. If you are in immediate danger, call 112, and ask someone you trust to stay with you.')
      : local(text);
    S.coachMessages.push({ role: 'assistant', text: reply, date: today() });
    S.coachMessages = S.coachMessages.slice(-200);
    save(); render();
  }
  return { send, summary };
})();
