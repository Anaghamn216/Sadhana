'use strict';
PAGES.coach = {
  title: 'Coach',
  render() {
    const msgs = S.coachMessages.slice(-60);
    return html`
      <p class="notice">${T('Offline guide: built-in rules using your saved data. It is not a chatbot or a therapist. Nothing is sent anywhere.')}</p>
      <section class="card chat">
        <div class="messages" id="messages" aria-live="polite">
          ${msgs.length ? msgs.map(m => html`<p class="msg ${m.role === 'user' ? 'me' : ''}">${m.text}</p>`) : empty('💬', T('Ask about your day, or type "help".'))}
        </div>
        <div class="chips">${[['summary', T('Daily summary')], ['weekly review', T('Weekly review')], ['what should I prioritise', T('Prioritise')], ['help me focus', T('Help me focus')]].map(([q, label]) => html`<button type="button" class="chip" data-act="ask" data-arg="${q}">${label}</button>`)}</div>
        <form class="quick" data-form="ask"><input name="msg" required maxlength="1000" autocomplete="off" placeholder="${T('Type a message')}" aria-label="${T('Type a message')}">${btn('🎙', 'voice', { kind: 'icon-btn', label: T('Speak') })}<button class="btn primary">${T('Send')}</button></form>
      </section>
      <p class="row wrap">${btn('🧠 ' + T('Brain Dump'), 'go', { arg: 'brain' })}${btn(T('Clear chat'), 'clear-chat')}</p>`;
  },
  after() { const m = document.getElementById('messages'); m.scrollTop = m.scrollHeight; },
  actions: {
    ask(el) { Coach.send(el.dataset.arg); },
    voice() { voiceInto(document.querySelector('[name="msg"]')); },
    'clear-chat'() { if (confirm(T('Clear the whole chat?'))) { S.coachMessages = []; save(); render(); } }
  },
  forms: { ask(v) { if (v.msg) Coach.send(v.msg); } }
};
