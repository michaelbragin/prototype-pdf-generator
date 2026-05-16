/* ============================================================
   ÜBUNGSBAU — Deutsch Leicht PDF generator
   ============================================================ */

(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);

  /* ---------- State ---------- */
  const state = {
    title: '',
    quizletUrl: '',
    vocab: [],          // [{ de, ru }]
    exercise: [],       // [{ prompt, answer }]
    apiKey: localStorage.getItem('apikey_anthropic') || ''
  };

  /* ============================================================
     INPUT PARSING
     ============================================================ */

  /** Parses pasted vocab text into [{de, ru}].
   *  Accepts separators: " — ", " – ", " - " (em / en / hyphen).
   *  Skips blank lines and lines starting with "//" or "#".
   *  If line 1 has no separator and no following lines do either,
   *  treats line 1 as the lesson title.
   *  If a line is a URL, treats it as the Quizlet link.
   */
  function parseInput(raw) {
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('//') && !l.startsWith('#'));
    const out = { title: '', quizletUrl: '', vocab: [] };

    for (const line of lines) {
      // URL?
      if (/^https?:\/\//i.test(line)) {
        if (line.includes('quizlet')) out.quizletUrl = line;
        continue;
      }

      // Vocab line? Require WHITESPACE around the separator so titles like
      // "Test-Lektion" or "Folge 8 — Good bye" don't accidentally match.
      const m = line.match(/^(.+?)\s+[—–-]\s+(.+)$/);
      if (m) {
        out.vocab.push({ de: m[1].trim(), ru: m[2].trim() });
        continue;
      }

      // Title (no separator)? Only set once.
      if (!out.title) {
        out.title = line;
      }
    }
    return out;
  }

  /* ============================================================
     AI GENERATION  (Anthropic API direct from browser)
     ============================================================ */

  /** Misha's voice — captured from his "8 Folge. Good bye, Lenin!" sheet.
   *  Patterns repeat across his exercises:
   *    A) "Wenn [Alltagssituation], dann sagt man: ___ ."
   *    B) "Ein anderes Wort für „X" ist: ___ ."
   *    C) "Ein informelles Wort für [Bedeutungen] ist: ___ ."
   *    D) "Wenn [konkrete Szene aus dem Film], dann ___ ."
   *  Tone: B1/B2 plain German, warm teacher, no jargon, no humour.
   *  Anchors meaning to everyday situations the learner has lived.
   */
  const MISHA_SYSTEM_PROMPT = `Du bist Mikhail Bragin („Misha der Grosse"), Deutschlehrer für russischsprachige Schüler auf Niveau B1–B2. Du schreibst Lückensätze für Wortschatzübungen.

Stil und Stimme (sehr wichtig — diese Stimme muss exakt getroffen werden):
- Definiere Wörter über ALLTAGSSITUATIONEN, nicht über Synonyme oder Grammatik-Definitionen.
- Bevorzuge das Muster: „Wenn [konkrete Situation], dann sagt man: ___ ." oder „Wenn [Situation], ___ ."
- Alternative Muster: „Ein anderes Wort für ‚X' ist: ___ .", „Ein informelles Wort für [Bedeutungen] ist: ___ .", „Ein Wort für [Definition] ist: ___ ."
- Verwende einfaches, klares Deutsch auf B1-Niveau. Keine seltenen Wörter, kein Akademisch-Deutsch.
- Schreibe warm und konkret. Die Situation muss aus dem Alltag der Lerner stammen (Schule, Familie, Reise, Beruf, Wetter, Essen, Bahnhof, Freundschaft).
- Halte jede Definition KURZ: ein Satz, idealerweise 12–22 Wörter.
- Setze den Lückenstrich als drei Unterstriche „___" GENAU dort, wo das Zielwort steht. Konjugiere/dekliniere das Zielwort kontextgerecht (z.B. „erfüllt" statt „erfüllen", wenn es Perfekt-Partizip braucht).
- Bei trennbaren Verben mit Lücke im Satz: nutze ZWEI Lücken („___ ... ___") wo nötig (Beispiel: „hineinstopfen" → „Man ___ sich einen Burger ___.").
- Antworte AUSSCHLIESSLICH mit gültigem JSON. Kein Vor-/Nachtext, kein Markdown-Codeblock.

JSON-Schema:
{ "items": [ { "prompt": "<deutscher Satz mit ___>", "answer": "<die konkrete Form, die in die Lücke gehört>" } ] }

Erzeuge GENAU EINEN Eintrag pro übergebenem Vokabel. Reihenfolge identisch zur Eingabe.`;

  async function generateWithAI(vocab) {
    if (!state.apiKey) throw new Error('Kein API-Key gesetzt.');

    const userMsg = `Vokabel (numeriert, „deutsch — russisch"):\n\n` +
      vocab.map((v, i) => `${i + 1}. ${v.de} — ${v.ru}`).join('\n') +
      `\n\nErzeuge das JSON.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': state.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 4000,
        system: MISHA_SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMsg }]
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`API ${res.status}: ${err.slice(0, 200)}`);
    }
    const json = await res.json();
    const text = json.content?.[0]?.text || '';
    const parsed = extractJSON(text);
    if (!parsed?.items?.length) throw new Error('Modell hat kein gültiges JSON geliefert.');
    return parsed.items;
  }

  function extractJSON(s) {
    // strip code fences if present, then parse
    const cleaned = s.replace(/```json|```/g, '').trim();
    try { return JSON.parse(cleaned); } catch (e) {
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) try { return JSON.parse(m[0]); } catch (e2) { return null; }
      return null;
    }
  }

  /* ============================================================
     RENDERING
     ============================================================ */

  function renderAll() {
    $('#doc-title').textContent = state.title || 'Deine Lektion';
    $('#doc-head-lesson').textContent = state.title || '';
    $('#doc-head-lesson-2').textContent = state.title || '';
    $('#vocab-count').textContent = `${state.vocab.length} Wörter`;

    // vocab
    const vList = $('#vocab-list');
    vList.innerHTML = state.vocab.map(v => `
      <li class="vocab-item">
        <span class="vocab-num"></span>
        <span><span class="vocab-de">${escapeHtml(v.de)}</span><span class="vocab-ru">${escapeHtml(v.ru)}</span></span>
      </li>
    `).join('');

    // quizlet
    const cb = $('#quizlet-callout');
    if (state.quizletUrl) {
      cb.classList.remove('is-empty');
      $('#quizlet-link').textContent = state.quizletUrl;
    } else {
      cb.classList.add('is-empty');
    }

    // exercise
    const eList = $('#exercise-list');
    eList.innerHTML = state.exercise.map(item => `
      <li class="exercise-item">
        <span class="exercise-num"></span>
        <div class="exercise-prompt">${renderPromptWithBlanks(item.prompt)}</div>
      </li>
    `).join('');

    // answers
    const aGrid = $('#answers-grid');
    aGrid.innerHTML = state.exercise.map(item => `
      <span class="answer-item"><span class="answer-item-de">${escapeHtml(item.answer)}</span></span>
    `).join('');

    // page count
    const pages = document.querySelectorAll('.page').length;
    $('#page-count').textContent = pages === 1 ? '1 страница' : `${pages} страниц${pages < 5 ? 'ы' : ''}`;
  }

  function renderPromptWithBlanks(prompt) {
    // Replace _, ___, ____ etc. with our blank span
    return escapeHtml(prompt).replace(/_{2,}/g, '<span class="exercise-blank"></span>');
  }

  function escapeHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ============================================================
     STATUS / UI HELPERS
     ============================================================ */

  function setStatus(msg, kind) {
    const el = $('#editor-status');
    if (!msg) { el.hidden = true; el.className = 'editor-status'; el.textContent = ''; return; }
    el.hidden = false;
    el.className = 'editor-status' + (kind ? ` is-${kind}` : '');
    el.textContent = msg;
  }

  function updateApiStatus() {
    $('#api-status').textContent = state.apiKey ? 'Live · Claude' : 'Demo-Modus';
  }

  /* ============================================================
     GENERATION STEPS
     ============================================================ */

  const STEP_ICON = {
    pending: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/></svg>`,
    active:  `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6" stroke-dasharray="22 16" stroke-linecap="round"/></svg>`,
    done:    `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="M5 8l2 2.5 4-4" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    error:   `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  };

  function setStep(id, s) {
    const el = document.getElementById(id);
    if (!el) return;
    el.dataset.state = s;
    el.querySelector('.gen-step-icon').innerHTML = STEP_ICON[s];
  }

  function showSteps() {
    ['step-parse', 'step-ai', 'step-render'].forEach(id => setStep(id, 'pending'));
    $('#gen-steps').hidden = false;
  }

  function tick() { return new Promise(r => setTimeout(r, 80)); }

  /* ============================================================
     SUCCESS MODAL
     ============================================================ */

  function showModal(exerciseCount, vocabCount) {
    const source = state.apiKey ? 'Claude · Live' : 'Demo-Modus';
    $('#modal-desc').textContent = `${exerciseCount} заданий · ${vocabCount} слов · ${source}`;
    $('#modal-overlay').hidden = false;
    document.body.classList.add('modal-open');
  }

  function hideModal() {
    $('#modal-overlay').hidden = true;
    document.body.classList.remove('modal-open');
  }

  function switchToPreviewOnMobile() {
    if (window.innerWidth > 768) return;
    document.body.dataset.tab = 'preview';
    document.querySelectorAll('.mobile-tab').forEach(t => {
      t.classList.toggle('is-active', t.dataset.tab === 'preview');
    });
  }

  /* ============================================================
     MAIN — generate flow
     ============================================================ */

  async function generate() {
    const raw = $('#input-vocab').value;
    const parsed = parseInput(raw);

    if (!parsed.vocab.length) {
      setStatus('Не нашёл ни одной строки в формате «немецкое — русское». Проверь разделитель.', 'error');
      return;
    }

    state.title = $('#input-title').value.trim() || parsed.title || 'Deine Lektion';
    state.quizletUrl = $('#input-quizlet').value.trim() || parsed.quizletUrl || '';
    state.vocab = parsed.vocab;

    const btn = $('#btn-generate');
    const lbl = $('#btn-generate-label');
    btn.disabled = true;
    lbl.textContent = 'Generieren...';
    setStatus('');
    showSteps();

    try {
      // Step 1 — parse
      setStep('step-parse', 'active');
      await tick();
      setStep('step-parse', 'done');

      // Step 2 — generate exercises
      setStep('step-ai', 'active');
      if (state.apiKey) {
        const items = await generateWithAI(state.vocab);
        state.exercise = items.map(it => ({
          prompt: String(it.prompt || ''),
          answer: String(it.answer || '')
        }));
      } else {
        await tick();
        if (isSampleInput(state.vocab)) {
          state.title = SAMPLE_LESSON.title;
          state.quizletUrl = SAMPLE_LESSON.quizletUrl;
          state.vocab = SAMPLE_LESSON.vocab;
          state.exercise = SAMPLE_LESSON.exercise;
        } else {
          state.exercise = state.vocab.map(v => ({
            prompt: `(${escapeForDe(v.ru)}) → ___`,
            answer: stripArticle(v.de)
          }));
        }
      }
      setStep('step-ai', 'done');

      // Step 3 — render PDF preview
      setStep('step-render', 'active');
      await tick();
      renderAll();
      setStep('step-render', 'done');

      showModal(state.exercise.length, state.vocab.length);

    } catch (err) {
      console.error(err);
      setStep('step-ai', 'error');
      setStatus(`Ошибка генерации: ${err.message}`, 'error');
    } finally {
      btn.disabled = false;
      lbl.textContent = 'Übung neu generieren';
    }
  }

  function stripArticle(de) {
    return de.replace(/^(der|die|das)\s+/i, '');
  }
  function escapeForDe(s) { return String(s).replace(/„|"/g, '"'); }

  /** Heuristic: does the pasted vocab match the Good Bye Lenin sample? */
  function isSampleInput(vocab) {
    if (!vocab.length) return false;
    const first = vocab[0].de.toLowerCase();
    const last = vocab[vocab.length - 1].de.toLowerCase();
    return (first === 'erfüllen' && last.includes('beschaulichkeit'));
  }

  /* ============================================================
     BOOT
     ============================================================ */

  function boot() {
    // Pre-fill with sample input on first load
    $('#input-vocab').value = SAMPLE_INPUT_TEXT;
    $('#input-title').value = SAMPLE_LESSON.title;
    $('#input-quizlet').value = SAMPLE_LESSON.quizletUrl;
    $('#input-apikey').value = state.apiKey;
    updateApiStatus();

    // Initial render with the full sample (gives instant working preview)
    state.title = SAMPLE_LESSON.title;
    state.quizletUrl = SAMPLE_LESSON.quizletUrl;
    state.vocab = SAMPLE_LESSON.vocab;
    state.exercise = SAMPLE_LESSON.exercise;
    renderAll();

    // Wire events
    $('#btn-generate').addEventListener('click', generate);
    $('#btn-download').addEventListener('click', () => window.print());

    // Modal
    $('#modal-download').addEventListener('click', () => { hideModal(); window.print(); });
    $('#modal-close').addEventListener('click', () => { hideModal(); switchToPreviewOnMobile(); });
    $('#modal-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) { hideModal(); switchToPreviewOnMobile(); }
    });

    $('#input-apikey').addEventListener('change', (e) => {
      state.apiKey = e.target.value.trim();
      if (state.apiKey) localStorage.setItem('apikey_anthropic', state.apiKey);
      else localStorage.removeItem('apikey_anthropic');
      updateApiStatus();
    });

    // Live header sync as user edits title
    $('#input-title').addEventListener('input', (e) => {
      state.title = e.target.value.trim() || 'Deine Lektion';
      $('#doc-title').textContent = state.title;
      $('#doc-head-lesson').textContent = state.title;
      $('#doc-head-lesson-2').textContent = state.title;
    });
    $('#input-quizlet').addEventListener('input', (e) => {
      state.quizletUrl = e.target.value.trim();
      const cb = $('#quizlet-callout');
      if (state.quizletUrl) {
        cb.classList.remove('is-empty');
        $('#quizlet-link').textContent = state.quizletUrl;
      } else {
        cb.classList.add('is-empty');
      }
    });

    // Mobile tab switching
    document.querySelectorAll('.mobile-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        document.body.dataset.tab = target;
        document.querySelectorAll('.mobile-tab').forEach(t => {
          t.classList.toggle('is-active', t.dataset.tab === target);
        });
      });
    });

    // Keyboard: Cmd/Ctrl+P to print (browsers do this anyway, but we make sure focus is right)
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'enter') {
        e.preventDefault();
        generate();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
