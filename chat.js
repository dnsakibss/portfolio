/* Chatbot panel. Asks /api/chat first; if that is not set up, answers with chat-answers.js. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const panel = $('#chat'), log = $('.chat-log'), suggest = $('.chat-suggest'), form = $('#chat-form'), input = $('#chat-input');
  const ENDPOINT = 'api/chat';
  const SAVED = 'chat'; // the conversation lasts until the tab is closed
  let history = []; // {role, content}
  try { history = JSON.parse(sessionStorage.getItem(SAVED)) || []; } catch (e) {}
  const save = () => { try { sessionStorage.setItem(SAVED, JSON.stringify(history.slice(-20))); } catch (e) {} };
  let aiAvailable = true, busy = false, opener = null;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const toEnd = () => { log.scrollTop = log.scrollHeight; };

  /* ---------- Open and close ---------- */
  function open() {
    if (!panel.hidden) return;
    opener = document.activeElement;
    panel.hidden = false;
    document.body.classList.add('chat-open');
    if (!log.childElementCount) start();
    toEnd();
    input.focus({ preventScroll: true });
  }
  function start() {
    log.append(el('p', 'bot', 'Hi there, welcome! What would you like to know about Sakib?'));
    history.forEach((m, i) => {
      log.append(el('p', m.role === 'user' ? 'user' : 'bot', m.content));
      const cards = m.role === 'assistant' && cardsFor(m.content, history[i - 1]?.content || '');
      if (cards) log.append(cards);
    });
    if (!history.length) showSuggestions(['What did Sakib build with ECG?', 'Any published papers?', 'Which projects use C#?', 'Is Sakib looking for a job?']);
  }
  function close() {
    panel.hidden = true;
    document.body.classList.remove('chat-open');
    opener?.focus?.({ preventScroll: true });
  }
  $('.chat-close').addEventListener('click', close);
  $('.chat-clear').addEventListener('click', () => {
    if (busy) return;
    history = [];
    save();
    log.replaceChildren();
    start();
    input.focus();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden && !$('.lightbox')) close(); });

  function showSuggestions(items) {
    suggest.replaceChildren(...items.map(t => {
      const b = el('button', '', t);
      b.type = 'button';
      b.addEventListener('click', () => ask(t));
      return b;
    }));
  }

  /* ---------- Buttons under an answer, for whatever it mentions ---------- */
  function cardsFor(text, question) {
    const box = el('div', 'cards');
    const add = (href, title, note, img, external) => {
      const a = el('a');
      a.href = href;
      if (external) { a.target = '_blank'; a.rel = 'noopener'; }
      if (img) { const i = el('img'); i.src = img; i.alt = ''; a.append(i); }
      const t = el('span');
      t.append(el('b', '', title), el('small', '', note));
      a.append(t);
      box.append(a);
    };
    let rest = text;
    [...PROJECTS].sort((a, b) => b.title.length - a.title.length)
      .filter(p => { const hit = rest.includes(p.title); if (hit) rest = rest.replaceAll(p.title, ''); return hit; })
      .slice(0, 3)
      .forEach(p => add('project.html?id=' + encodeURIComponent(p.id), p.title, p.tags.slice(0, 2).join(', '), p.cover && 'assets/projects/' + p.id + '/' + p.cover));
    PROFILE.papers.filter(p => text.includes(p.title) || text.includes(p.short) || text.includes(p.venue))
      .forEach(p => add(p.url, p.short, p.venue, '', true));
    if (/\b(e-?mail|contact|internship|hir(e|ing)|linkedin|cv|resume)\b/i.test(text + ' ' + question)) {
      const mail = $('.copy-email')?.dataset.email;
      if (mail) add('mailto:' + mail, 'Email Sakib', 'Opens your mail app');
      else add('index.html#contact', 'Contact Sakib', 'Email and LinkedIn');
      add('assets/Nazmus_Sakib_Sami_CV.pdf', 'Read the CV', 'PDF', '', true);
    }
    return box.childElementCount ? box : null;
  }

  /* ---------- Answers ---------- */
  async function askAI(onText) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-7) }),
        signal: stop.signal
      });
      if (!res.ok) {
        if ([404, 405, 501, 503].includes(res.status)) aiAvailable = false; // not set up here
        throw new Error('chat ' + res.status);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        onText(text);
      }
      if (!text.trim()) throw new Error('empty answer');
      return text.trim();
    } finally { clearTimeout(timer); }
  }

  async function ask(question) {
    question = question.trim().slice(0, 500);
    if (!question || busy) return;
    open();
    busy = true;
    suggest.replaceChildren();
    log.append(el('p', 'user', question));
    const bubble = el('p', 'bot typing', '…');
    log.append(bubble);
    toEnd();
    history.push({ role: 'user', content: question });

    let answer;
    try {
      if (!aiAvailable) throw new Error('offline');
      answer = await askAI(t => { bubble.classList.remove('typing'); bubble.textContent = t; toEnd(); });
    } catch (e) {
      answer = answerLocally(question);
    }
    bubble.classList.remove('typing');
    bubble.textContent = answer;
    history.push({ role: 'assistant', content: answer.slice(0, 1500) });
    save();
    const cards = cardsFor(answer, question);
    if (cards) log.append(cards);
    toEnd();
    busy = false;
  }

  form.addEventListener('submit', e => { e.preventDefault(); if (busy) return; const q = input.value; input.value = ''; ask(q); });
  $('#hero-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const field = $('#hero-input');
    ask(field.value || field.placeholder);
    field.value = '';
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open-chat]')) open();
    const b = e.target.closest('[data-ask]');
    if (b) ask(b.dataset.ask);
  });
})();
