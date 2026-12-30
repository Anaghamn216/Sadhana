'use strict';
/* Offline, rule-based reading of a brain dump. Nothing is saved until the user approves. */
const Brain = (() => {
  const EMOTIONS = [
    ['Stressed', /stress|pressure|overwhelm|too much|burn(ed|t)? ?out|tension|ಒತ್ತಡ/i],
    ['Anxious', /anxious|anxiety|worr|nervous|scared|afraid|fear|panic|ಚಿಂತೆ|ಭಯ|ಆತಂಕ/i],
    ['Sad', /\bsad\b|unhappy|lonely|cry|depress|hopeless|ಬೇಸರ|ದುಃಖ|ಒಂಟಿ/i],
    ['Angry', /angry|anger|annoy|frustrat|irritat|ಕೋಪ/i],
    ['Tired', /tired|exhaust|sleepy|drained|ದಣಿ|ಸುಸ್ತು/i],
    ['Hopeful', /excited|hopeful|happy|motivated|looking forward|ಖುಷಿ|ಉತ್ಸಾಹ/i]
  ];
  const GOAL = /\bgoals?\b|\bwant to (become|be|learn|improve|get|build|save|lose|start)\b|\bdream\b|\baim\b|\bi wish\b|ಗುರಿ|ಕನಸು/i;
  const TASK = /\b(need(s)? to|have to|has to|must|should|finish|complete|submit|call|pay|buy|send|prepare|study|revise|write|clean|fix|book|meet|attend|apply|email|renew|return|read|practi[sc]e|exams?|tests?|assignments?|projects?|reports?|presentation|interview|deadline|tasks?|homework|bills?|chores?|responsibilit\w+|appointment|meeting)\b|ಮಾಡಬೇಕು|ಪರೀಕ್ಷೆ|ಕೆಲಸ|ಓದಬೇಕು|ಸಲ್ಲಿಸ/i;
  const URGENT = /urgent|asap|immediately|important|exam|deadline|interview|bill|ತುರ್ತು|ಮುಖ್ಯ/i;
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

  function makeDate(day, month, year) {
    const y = year || new Date().getFullYear();
    const d = new Date(y, month, day);
    if (d.getMonth() !== month) return '';
    if (!year && dkey(d) < today()) d.setFullYear(y + 1);
    return dkey(d);
  }
  /* Returns { date, match } for the first date phrase found. */
  function findDate(text) {
    let m;
    const hit = (date, match) => ({ date, match });
    if ((m = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))) return hit(makeDate(+m[3], +m[2] - 1, +m[1]), m[0]);
    if ((m = text.match(/\bday after tomorrow\b|ನಾಡಿದ್ದು/i))) return hit(addDays(today(), 2), m[0]);
    if ((m = text.match(/\btomorrow\b|ನಾಳೆ/i))) return hit(addDays(today(), 1), m[0]);
    if ((m = text.match(/\b(today|tonight)\b|ಇಂದು|ಇವತ್ತು/i))) return hit(today(), m[0]);
    if ((m = text.match(/\b(?:in|within) (\d{1,3}) (day|week|month)s?\b/i))) return hit(addDays(today(), +m[1] * ({ day: 1, week: 7, month: 30 }[m[2].toLowerCase()])), m[0]);
    if ((m = text.match(/\bnext week\b|ಮುಂದಿನ ವಾರ/i))) return hit(addDays(weekStart(), 7), m[0]);
    if ((m = text.match(/\b(this )?weekend\b/i))) return hit(addDays(weekStart(), 5) < today() ? today() : addDays(weekStart(), 5), m[0]);
    if ((m = text.match(new RegExp(`\\b(?:(?:on|by) )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH_RE}\\b`, 'i')))) return hit(makeDate(+m[1], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase())), m[0]);
    if ((m = text.match(new RegExp(`\\b(?:(?:on|by) )?${MONTH_RE} (\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i')))) return hit(makeDate(+m[2], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase())), m[0]);
    if ((m = text.match(/\b(?:(?:on|by|next|this) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i))) {
      const diff = (WEEKDAYS.indexOf(m[1].toLowerCase()) - new Date().getDay() + 7) % 7 || 7;
      return hit(addDays(today(), diff), m[0]);
    }
    return { date: '', match: '' };
  }
  function findTime(text) {
    const m = text.match(/\b(?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm)\b|\b(?:at )?([01]?\d|2[0-3]):([0-5]\d)\b|\bat (\d{1,2})\b/i);
    if (!m) return { time: '', match: '' };
    let h = +(m[1] || m[4] || m[6]); const min = +(m[2] || m[5] || 0), ap = (m[3] || '').toLowerCase();
    if (ap) { if (h > 12) return { time: '', match: '' }; h = h % 12 + (ap === 'pm' ? 12 : 0); }
    if (m[6] && h >= 1 && h <= 6) h += 12; // "at 6" with no am/pm means evening
    return h > 23 || min > 59 ? { time: '', match: '' } : { time: `${pad(h)}:${pad(min)}`, match: m[0] };
  }
  const tidy = s => {
    const t = s.replace(/^\s*(and|also|then|but|so|plus)\b/i, '').replace(/^\s*(i('m| am)? )?(have|need|want|got|must|should)( to| a| an)?\b/i, '')
      .replace(/\b(by|on|before|due)\s*$/i, '').replace(/\s{2,}/g, ' ').replace(/^[\s,.:-]+|[\s,.:-]+$/g, '');
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  };
  function steps(title) {
    if (/exam|test|ಪರೀಕ್ಷೆ/i.test(title)) return [L('List the topics', 'ವಿಷಯಗಳ ಪಟ್ಟಿ ಮಾಡಿ'), L('Study the weakest topic for 25 minutes', 'ಕಷ್ಟದ ವಿಷಯವನ್ನು 25 ನಿಮಿಷ ಓದಿ'), L('Solve practice questions', 'ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳನ್ನು ಬಿಡಿಸಿ'), L('Revise from memory', 'ನೆನಪಿನಿಂದ ಪುನರಾವರ್ತಿಸಿ')];
    if (/project|report|assignment|presentation|thesis/i.test(title)) return [L('Write down what "done" looks like', '"ಪೂರ್ಣ" ಎಂದರೇನು ಎಂದು ಬರೆಯಿರಿ'), L('Make a short outline', 'ಸಣ್ಣ ರೂಪರೇಖೆ ಮಾಡಿ'), L('Finish a rough first version', 'ಮೊದಲ ಕರಡು ಮುಗಿಸಿ'), L('Review and submit', 'ಪರಿಶೀಲಿಸಿ ಸಲ್ಲಿಸಿ')];
    return [];
  }

  function analyse(text) {
    const result = { crisis: CRISIS_RE.test(text), emotions: [], items: [], worries: [] };
    if (result.crisis) return result;
    result.emotions = EMOTIONS.filter(([, re]) => re.test(text)).map(([name]) => name);
    const chunks = text.replace(/(\d)\.(\d)/g, '$1·$2').split(/[\n.;!?।•]+|,|\band\b|\bbut\b|\balso\b|ಮತ್ತು/i)
      .map(s => s.replace(/·/g, '.').trim()).filter(s => s.length > 2);
    const habitSeen = new Set();
    const habit = (key, en, kn) => {
      if (habitSeen.has(key)) return;
      habitSeen.add(key);
      const name = L(en, kn);
      if (!S.habits.some(h => h.name.toLowerCase() === name.toLowerCase())) result.items.push({ type: 'habit', title: name });
    };
    for (const chunk of chunks) {
      const d = findDate(chunk), tm = findTime(chunk);
      let rest = chunk;
      [d.match, tm.match].forEach(m => { if (m) rest = rest.replace(m, ' '); });
      const title = tidy(rest);
      const feeling = EMOTIONS.some(([, re]) => re.test(chunk));
      if (feeling) result.worries.push(chunk);
      if (/exercise|workout|gym|walk|fitness|ವ್ಯಾಯಾಮ/i.test(chunk)) habit('move', '20 minute walk or exercise', '20 ನಿಮಿಷ ನಡಿಗೆ ಅಥವಾ ವ್ಯಾಯಾಮ');
      if (/sleep|late night|ನಿದ್ರೆ|ನಿದ್ದೆ/i.test(chunk)) habit('sleep', 'No screens 30 minutes before bed', 'ಮಲಗುವ 30 ನಿಮಿಷ ಮೊದಲು ಪರದೆ ಬೇಡ');
      if (/phone|social media|instagram|youtube|scroll/i.test(chunk)) habit('phone', 'One phone-free hour', 'ಫೋನ್ ಇಲ್ಲದ ಒಂದು ಗಂಟೆ');
      if (!title) continue;
      if (GOAL.test(chunk)) result.items.push({ type: 'goal', title, date: d.date });
      else if (TASK.test(chunk) || d.date || tm.time) {
        const soon = d.date && d.date <= addDays(today(), 2);
        result.items.push({ type: 'task', title, date: d.date, time: tm.time, priority: soon || URGENT.test(chunk) ? 'High' : 'Medium', mins: /exam|project|report|study|assignment/i.test(chunk) ? 45 : 30, subtasks: steps(chunk) });
      }
    }
    if (result.emotions.some(e => ['Stressed', 'Anxious', 'Angry'].includes(e))) habit('breathe', '5 minute calm breathing', '5 ನಿಮಿಷ ಶಾಂತ ಉಸಿರಾಟ');
    schedule(result.items);
    return result;
  }

  /* Gives today's and undated tasks a realistic slot; limits how much fits in one day. */
  function schedule(items) {
    const limit = { recovery: 3, balanced: 5, focus: 7 }[S.settings.mode] || 5;
    const tasks = items.filter(i => i.type === 'task').sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || PRIORITY[a.priority] - PRIORITY[b.priority]);
    const taken = [];
    let used = 0, day = today(), over = 0;
    for (const t of tasks) {
      if (t.date && t.date > today()) continue;
      let slot = used < limit ? (t.time ? toMin(t.time) : freeSlot(day, t.mins, taken)) : null;
      if (slot === null) { t.date = t.date || addDays(today(), 1 + Math.floor(over++ / limit)); continue; }
      t.date = today(); t.time = toHM(slot); taken.push([slot, slot + t.mins + 10]); used++;
    }
  }

  return { analyse, findDate, findTime };
})();
