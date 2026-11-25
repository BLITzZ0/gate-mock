# GATE Practice Platform (offline, open source)

A browser-based mock-test platform in the GATE exam format. No server, no internet, no build step.

## Run
1. Unzip the folder.
2. Double-click `index.html` (Chrome / Edge / Firefox).
   If your browser blocks local storage for `file://` pages, run `python3 -m http.server` in this folder
   and open http://localhost:8000. You can always back up via **Settings -> Export data**.

## Features
- **Full mock**: 65 Q / 100 marks / 180 min (GA 10 Q = 15 marks, Technical 55 Q = 85 marks). A new random paper
  every time, chosen by subject-wise and 1-mark/2-mark weightage; questions you have not attempted yet are preferred.
- **GATE interface**: timer, section tabs, question palette (not visited / not answered / answered / marked / answered
  & marked), Save & Next, Mark for Review, Clear Response, NAT keypad, scientific calculator, auto-submit.
- **Marking**: MCQ -1/3 (1M) or -2/3 (2M); MSQ and NAT have no negative marking, MSQ no partial marks;
  NAT accepted within the official range.
- **Subject / topic tests**: any subject or topic, filter by marks, type, difficulty, unseen / past mistakes / bookmarked;
  exam mode or practice mode (check answer instantly).
- **Analysis**: score vs the official qualifying cut-off, section / subject / type / marks / difficulty tables,
  time-per-question chart, auto-generated insights, full answer review, score trend, weak topics, coverage, history.
- **Practise my mistakes**, bookmarks, "report wrong answer key" (question is excluded from later tests).

## Question bank
`data/questions.js` (metadata + answers) and `data/img/*.webp` (one image per question, so math and figures are exact).
Built from the three GATE Overflow PDFs with `tools/extract.py` and `tools/build_bank.py`:
- 3,823 questions found; **2,130 usable** (descriptive questions, odd answer keys such as X/TBA/True/False,
  questions that depend on other questions, and questions with no reliable mark value are excluded).
- Marks come from the PDF tags (2018-2026 papers), the old `Q1.x / Q2.x` numbering (<=2002) and the fixed
  65-question paper layout (CSE 2010-2017). CSE 2003-2009, IT and other-branch questions without tags are left out
  because their marks cannot be determined reliably.
- Answer keys are community-made; report any you believe is wrong.

## Rebuild or extend
```
pip install pymupdf pillow
python3 tools/extract.py your.pdf g1 data      # images + metadata (same GATE Overflow layout)
pdftotext -layout your.pdf /tmp/gate1.txt       # answer keys are read from this text
python3 tools/build_bank.py
```
For another exam or branch, edit `js/config.js` (sections, durations, blueprint, cut-offs, scoring) and replace the bank.

## Layout
`js/config.js` exam settings - `js/engine.js` selection and scoring - `js/exam.js` exam screen -
`js/views.js` other screens - `js/charts.js`, `js/calculator.js` - `css/style.css`.

MIT licensed (code). Contributions welcome.
