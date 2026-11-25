/* GATE-style exam interface: timer, section tabs, question palette, save/mark/clear, NAT keypad, calculator. */
window.GPExam = (function () {
  const E = GP, C = GP_CONFIG, esc = GPC.esc, app = () => document.getElementById('app');
  let S = null, tick = null, modal = null;
  const has = d => !(d == null || d === '' || (Array.isArray(d) && !d.length));
  const clone = v => Array.isArray(v) ? v.slice() : v;
  const qAt = i => E.byId[S.list[i].id];
  const idxOfSec = sec => S.list.map((x, i) => x.sec === sec ? i : -1).filter(i => i >= 0);
  const persist = () => E.set('inprogress', S);
  const remaining = () => S.limitSec ? S.limitSec - (Date.now() - S.started) / 1000 : (Date.now() - S.started) / 1000;
  const commit = it => { it.resp = has(it.draft) ? clone(it.draft) : null; };
  function leaveQ() { const it = S.list[S.cur]; it.t = (it.t || 0) + (Date.now() - S.enterTs) / 1000; S.enterTs = Date.now(); if (!S.strict) commit(it); }
  function enterQ() { const it = S.list[S.cur]; it.visited = true; it.draft = clone(it.resp); S.enterTs = Date.now(); S.sec = it.sec; }
  function goQ(i) { if (i < 0 || i >= S.list.length) return; leaveQ(); S.cur = i; enterQ(); persist(); render(); }
  const status = it => has(it.resp) ? (it.marked ? 'amr' : 'an') : it.marked ? 'mr' : it.visited ? 'na' : 'nv';

  function start(sess) {
    S = sess; S.strict = E.settings().strictSave && !S.practice; S.cur = 0; S.sec = S.list[0].sec;
    S.list.forEach(x => Object.assign(x, { resp: null, draft: null, t: 0, visited: false, marked: false, revealed: false }));
    enterQ(); persist(); run(); location.hash = '#exam';
  }
  function resume() { S = E.get('inprogress', null); if (!S) return false; S.enterTs = Date.now(); run(); location.hash = '#exam'; return true; }
  function run() {
    clearInterval(tick); tick = setInterval(() => {
      const r = remaining(), el = document.getElementById('timer'); if (!S) return;
      if (S.limitSec && r <= 0) { finish(true); return; }
      if (el) { el.textContent = E.clock(r); el.classList.toggle('low', !!S.limitSec && r < 600); }
      if (Math.floor(Date.now() / 1000) % 15 === 0) persist();
    }, 1000);
    window.onbeforeunload = ev => { if (S) { ev.preventDefault(); ev.returnValue = ''; } };
    render();
  }
  function finish(auto) {
    leaveQ(); clearInterval(tick); window.onbeforeunload = null; GPCalc.close(); closeModal();
    const now = Date.now(), used = (now - S.started) / 1000;
    const h = { id: S.id, kind: S.kind, title: S.title, started: S.started, finished: now, limitSec: S.limitSec, usedSec: Math.round(S.limitSec ? Math.min(used, S.limitSec) : used), practice: S.practice, cat: E.settings().cat,
      list: S.list.map(x => ({ id: x.id, sec: x.sec, resp: x.resp, t: Math.round(x.t), marked: x.marked, visited: x.visited })) };
    E.saveAttempt(h); E.set('inprogress', null); S = null; location.hash = '#result/' + h.id;
  }
  const closeModal = () => { document.getElementById('modal-root').innerHTML = ''; modal = null; };

  function counts(sec) {
    const c = { total: 0, an: 0, na: 0, nv: 0, mr: 0, amr: 0 };
    S.list.forEach(x => { if (x.sec !== sec) return; c.total++; c[status(x)]++; });
    return c;
  }
  function legendFor(c) {
    return `<div class="legend"><span><i class="lg">${c.nv}</i> Not Visited</span><span><i class="lg na"></i> Not Answered (${c.na})</span><span><i class="lg an"></i> Answered (${c.an})</span><span><i class="lg mr"></i> Marked (${c.mr})</span><span style="grid-column:span 2"><i class="lg mr" style="position:relative"></i> Answered &amp; Marked for Review (${c.amr}) — counted for evaluation</span></div>`;
  }
  function render() {
    const it = S.list[S.cur], q = qAt(S.cur), st = E.settings(), idxs = idxOfSec(S.sec), pos = idxs.indexOf(S.cur) + 1;
    const secName = id => C.exam.sections.find(s => s.id === id).short;
    const neg = q.type === 'MCQ' ? (q.m === 1 ? '1/3' : '2/3') : 'None';
    const w = Math.round(q.w / 2 * st.zoom);
    let ans = '';
    if (q.type === 'MCQ') ans = `<div class="opts">${'ABCD'.split('').map(l => `<button class="optbtn ${it.draft === l ? 'on' : ''}" data-act="opt" data-v="${l}">${l}</button>`).join('')}</div>`;
    else if (q.type === 'MSQ') ans = `<div class="opts">${'ABCD'.split('').map(l => `<button class="optbtn ${(it.draft || []).includes(l) ? 'on' : ''}" data-act="msq" data-v="${l}">${l}</button>`).join('')}</div><div class="mute" style="margin-top:6px">Select one or more options. No negative marking; no partial marks.</div>`;
    else ans = `<div class="natbox"><input id="nat" type="text" inputmode="decimal" autocomplete="off" value="${esc(it.draft || '')}" placeholder="Enter answer"><div class="keypad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '-'].map(k => `<button data-act="key" data-v="${k}">${k}</button>`).join('')}<button data-act="key" data-v="BS" style="grid-column:span 2">⌫ Backspace</button><button data-act="key" data-v="CL">Clear</button></div></div>`;
    const unsaved = S.strict && JSON.stringify(it.draft ?? null) !== JSON.stringify(it.resp ?? null);
    let fb = '';
    if (S.practice && it.revealed) { const r = E.judge(q, it.draft); fb = `<div class="feedback"><b class="${r.st === 'C' ? 'ok' : r.st === 'W' ? 'bad' : 'mute'}">${r.st === 'C' ? 'Correct' : r.st === 'W' ? 'Incorrect' : 'Not answered'}</b> — correct answer: <b>${esc(E.answerText(q))}</b><div class="mute">${esc(q.t)} · GATE ${esc(q.e)} ${q.y}${q.set ? ' Set ' + q.set : ''} · Q${esc(q.q)}</div></div>`; }
    const c = counts(S.sec);
    app().innerHTML = `<div class="exam">
      <header class="ex-top"><div><b>${esc(S.title)}</b></div><div>${esc(st.name)}</div><div class="ex-timer">${S.limitSec ? 'Time Left' : 'Elapsed'}: <b id="timer">${E.clock(remaining())}</b></div></header>
      <div class="ex-secbar">${C.exam.sections.filter(s => idxOfSec(s.id).length).map(s => `<button class="sec ${s.id === S.sec ? 'on' : ''}" data-act="sec" data-v="${s.id}">${esc(s.name)}</button>`).join('')}<span class="sp"></span>
        <span class="mute">Text size</span><button class="sec" data-act="zoom" data-v="-0.15">A−</button><button class="sec" data-act="zoom" data-v="0.15">A+</button><button class="sec" data-act="calc">🧮 Calculator</button></div>
      <div class="ex-body"><main class="ex-main">
        <div class="qhead"><h3>Question ${pos} <span class="mute" style="font-weight:400">of ${idxs.length} (${secName(S.sec)})</span></h3>
          <div><span class="chip">${q.type === 'MCQ' ? 'MCQ' : q.type === 'MSQ' ? 'MSQ' : 'NAT'}</span><span class="chip">Marks: ${q.m}</span><span class="chip">Negative: ${neg}</span></div></div>
        <div class="qimg"><img src="data/img/${q.img}" style="width:${w}px" alt="Question ${pos}"></div>
        <div class="qans">${ans}${unsaved && has(it.draft) ? '<div class="warn" style="margin-top:6px">Answer not saved yet — press “Save &amp; Next”.</div>' : ''}</div>${fb}
        <div class="ex-actions">
          <button class="btn sec" data-act="mark">Mark for Review &amp; Next</button><button class="btn sec" data-act="clear">Clear Response</button>
          ${S.practice ? '<button class="btn sec" data-act="check">Check Answer</button>' : ''}
          <span style="flex:1"></span><button class="btn sec" data-act="prev" ${S.cur === 0 ? 'disabled' : ''}>← Previous</button><button class="btn" data-act="save">Save &amp; Next</button></div>
      </main>
      <aside class="ex-side"><b>${esc(C.exam.sections.find(s => s.id === S.sec).name)}</b>${legendFor(c)}
        <div class="pal">${idxs.map((gi, n) => `<button class="pq ${status(S.list[gi])} ${gi === S.cur ? 'cur' : ''}" data-act="jump" data-v="${gi}">${n + 1}</button>`).join('')}</div>
        <button class="btn bad" style="width:100%" data-act="submit">Submit Test</button></aside></div></div>`;
  }

  function submitModal() {
    const rows = C.exam.sections.filter(s => idxOfSec(s.id).length).map(s => { const c = counts(s.id); return `<tr><td>${esc(s.short)}</td><td class="n">${c.total}</td><td class="n">${c.an + c.amr}</td><td class="n">${c.na + c.mr}</td><td class="n">${c.mr + c.amr}</td><td class="n">${c.nv}</td></tr>`; }).join('');
    const it = S.list[S.cur], unsaved = S.strict && has(it.draft) && JSON.stringify(it.draft) !== JSON.stringify(it.resp);
    document.getElementById('modal-root').innerHTML = `<div class="modal-bg"><div class="modal"><h2>Submit test?</h2>
      <div class="tblwrap"><table><tr><th>Section</th><th class="n">Questions</th><th class="n">Answered</th><th class="n">Not Answered</th><th class="n">Marked</th><th class="n">Not Visited</th></tr>${rows}</table></div>
      ${unsaved ? '<p class="warn">You have an unsaved answer on this question; it will not be counted.</p>' : ''}
      <p>Time ${S.limitSec ? 'left' : 'taken'}: <b>${E.clock(remaining())}</b>. After submitting you cannot change your answers.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn sec" data-act="cancel-submit">Go back</button><button class="btn bad" data-act="confirm-submit">Yes, submit</button></div></div></div>`;
  }

  function advance() { if (S.cur < S.list.length - 1) goQ(S.cur + 1); else { persist(); render(); } }
  function click(e) {
    const b = e.target.closest('[data-act]'); if (!b || !S) return; const a = b.dataset.act, v = b.dataset.v, it = S.list[S.cur], q = qAt(S.cur);
    if (a === 'opt') { it.draft = v; persist(); render(); }
    else if (a === 'msq') { const d = it.draft || []; it.draft = d.includes(v) ? d.filter(x => x !== v) : [...d, v].sort(); persist(); render(); }
    else if (a === 'key') { let d = String(it.draft || ''); if (v === 'BS') d = d.slice(0, -1); else if (v === 'CL') d = ''; else if (v === '-') d = d.startsWith('-') ? d.slice(1) : '-' + d; else if (v === '.' && d.includes('.')) { } else d += v; it.draft = d; render(); }
    else if (a === 'save') { commit(it); it.marked = false; persist(); advance(); }
    else if (a === 'mark') { commit(it); it.marked = true; persist(); advance(); }
    else if (a === 'clear') { it.draft = null; it.resp = null; persist(); render(); }
    else if (a === 'prev') goQ(S.cur - 1);
    else if (a === 'jump') goQ(+v);
    else if (a === 'sec') goQ(idxOfSec(v)[0]);
    else if (a === 'zoom') { const s = E.settings(); s.zoom = Math.max(0.7, Math.min(2.2, s.zoom + +v)); E.set('settings', s); render(); }
    else if (a === 'calc') GPCalc.toggle();
    else if (a === 'check') { it.revealed = true; render(); }
    else if (a === 'submit') submitModal();
    else if (a === 'cancel-submit') closeModal();
    else if (a === 'confirm-submit') finish(false);
  }
  function input(e) { if (!S || e.target.id !== 'nat') return; const v = e.target.value.replace(/[^0-9.\-]/g, ''); S.list[S.cur].draft = v; if (v !== e.target.value) e.target.value = v; }
  return { start, resume, click, input, active: () => !!S };
})();
