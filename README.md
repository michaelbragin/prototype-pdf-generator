# Übungsbau — Deutsch Leicht PDF generator

A standalone tool for Misha. Paste a vocabulary list → get a fully branded, print-ready PDF with an Exercise 2-style fill-in worksheet authored in Misha's voice by Claude.

**Open:** http://localhost:8422/

---

## What it does

1. Misha pastes a vocab list (one item per line: `german — russian`)
2. Optionally pastes a Quizlet link and a lesson title
3. Clicks **Übung generieren**
4. Claude (Sonnet 4.6) drafts one definition sentence per vocab item, in Misha's contextual "Wenn …, dann ___" voice
5. The right pane shows a live A4 preview — 3 pages: vocab → exercise → answer key
6. Click **PDF herunterladen** to print to PDF via the browser

Branded with the Editorial Ink design system (shared with the interactive prototype at `/prototype`).

---

## Run locally

```bash
cd "/Users/raoulito/digital-movement-uk/Misha/prototype-pdf"
python3 -m http.server 8422
# open http://localhost:8422/
```

(Already running on :8422 if you started it from the QA pass.)

---

## Modes

### Demo-Modus (default — no API key)
- On first load, pre-filled with **"8 Folge. Good bye, Lenin!"** vocab + the actual exercise Misha wrote
- Clicking *Generieren* with the sample re-uses the pre-baked exercise
- Clicking *Generieren* with a custom vocab list produces a placeholder template (`(russian) → ___`) — clear nudge to add the API key

### Live mode (with Anthropic API key)
- Open the **Anthropic API-Key** panel in the editor
- Paste your `sk-ant-…` key (stored in `localStorage`, never sent anywhere except api.anthropic.com)
- Generate runs Claude Sonnet 4.6 with a system prompt encoding Misha's voice (see `app.js` → `MISHA_SYSTEM_PROMPT`)
- ~3–6 seconds per generation

The API call uses `anthropic-dangerous-direct-browser-access: true` (browser-direct, no proxy). Fine for prototype; for production we'd put this behind a tiny server or n8n.

---

## Print → PDF

Browser's native print dialog produces the final PDF.
- Page size: **A4 portrait**
- Margins: **0** at `@page` level — managed by `.page { padding: 18mm }` inside
- `print-color-adjust: exact` so the editorial cream + terracotta survive
- Page breaks managed via `break-after: page` on `.page` and `break-inside: avoid` on `.exercise-item`

Chrome's "Save as PDF" works out of the box. Use **A4** paper size and **default margins** (we override with @page).

---

## File map

| File | Purpose |
|---|---|
| `index.html` | Split-pane shell — editor (left) + A4 preview doc (right) |
| `styles.css` | Editorial Ink design system + `@media print` for A4 PDF |
| `app.js` | Parser, AI call, demo-mode logic, renderer |
| `sample-data.js` | Good Bye Lenin lesson hardcoded for instant working demo |
| `assets/logo.svg` | Ü-mark — shared with the interactive prototype |

---

## How Misha's voice is captured

System prompt anchors the model to four observed patterns (from the source PDF):

| Pattern | Example from Misha |
|---|---|
| Situation-based | "Wenn alle Leute Stress haben, schnell laufen und keine Zeit haben, nennt man das ___." → die Hektik |
| Register/synonym | "Ein informelles Wort für „dumm", „wahnsinnig" oder „verrückt" ist: ___." → bescheuert |
| Synonym swap | "Ein anderes Wort für „fordern": Die Lehrerin ___ viel Disziplin." → verlangt |
| Story callback | "Paula hat eine männliche Stimme gehört … Sie hat ihn an der Stimme ___." → erkannt |

The prompt instructs Claude to default to **alltagssituation** style, keep sentences B1-readable, place `___` exactly where the conjugated/declined target form goes (not the infinitive), and handle separable verbs with two-blank patterns. Output is strictly JSON.

---

## Known limitations (intentional for v1)

- **Vocabulary exercise only.** Listening cloze (Misha's "Упражнение 1") needs the full film transcript per lesson — separate authoring problem, future v2.
- **No multi-page exercise pagination guarantees.** If you paste 60 vocab items, the exercise content will spill onto a 4th page; print engine handles it but section header isn't repeated. Future polish.
- **Browser-direct API call.** Fine for a one-person tool; for any team use we'd add a server proxy so the key isn't typed in the browser.

---

## Next steps (when Misha sees this)

1. Run a live generation with his Anthropic key on a fresh vocab list — verify the voice match
2. Decide: ship as a standalone tool he uses himself, or wire into his platform's lesson backend so PDFs auto-generate per lesson
3. Add Exercise 1 (listening cloze) once we know the transcript format he has

_Last updated: 2026-05-16_
