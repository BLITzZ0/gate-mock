/* All non-exam screens. */
window.GPViews = (function () {
  const E = GP, C = GP_CONFIG, esc = GPC.esc, f = E.fmt;
  const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
  const dt = ts => new Date(ts).toLocaleString([], { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const cfg = { subject: 'All Technical subjects', topics: [], count: 20, marks: 0, types: ['MCQ', 'MSQ', 'NAT'], diff: 'any', source: 'any', practice: false, timed: true };
  const reviewState = { id: null, filter: 'all' };
  const SUBJECT_OPTIONS = () => [['__ALL__', 'Everything (GA + all technical)'], ...Object.keys(C.subjectGroups).map(g => [g, g]), ...E.allSubjects().map(s => [s, s])];
  function resolve(sel) {
    if (sel === '__ALL__') return E.allSubjects();
    const g = C.subjectGroups[sel]; if (g) return g === 'TECH' ? E.techSubjects() : g;
    return [sel];
  }
  const mocks = () => E.history().filter(h => h.kind === 'mock');
  const newSession = (kind, title, gen, limitSec, practice) => ({ id: E.uid(), kind, title, started: Date.now(), limitSec, practice: !!practice, list: gen.qs.map(x => ({ id: x.id, sec: x.sec })) });
  const nav = on => `<nav class="nav"><b>🎯 GATE Practice Platform</b>${[['home', 'Home'], ['mock', 'Full Mock'], ['subject', 'Subject Tests'], ['dash', 'Analytics'], ['history', 'History'], ['settings', 'Settings']].map(([h, l]) => `<a href="#${h}" class="${on === h ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
  const page = (on, body) => nav(on) + `<div class="wrap">${E.storageOK ? '' : '<div class="warnbox">Your browser blocks local storage for local files, so history will be lost when you close this tab. Use “Export data” in Settings, or open the app via a local web server (see README).</div>'}${body}</div>`;

  /* ---------------- HOME ---------------- */
  function home() {
    const st = E.settings(), H = E.history(), M = mocks(), ip = E.get('inprogress', null);
    const scores = M.map(h => E.analyze(h).T.sc), seenN = Object.keys(E.seen()).length;
    let days = '';
    if (st.examDate) { const d = Math.ceil((new Date(st.examDate) - new Date()) / 864e5); days = d >= 0 ? `<span class="chip">⏳ ${d} days to GATE</span>` : ''; }
    const bank = E.allSubjects().map(s => { const p = E.bank.filter(q => q.s === s); return `<tr><td>${esc(s)}</td><td class="n">${p.filter(q => q.m === 1).length}</td><td class="n">${p.filter(q => q.m === 2).length}</td><td class="n">${p.length}</td></tr>`; }).join('');
    return page('home', `
      ${ip ? `<div class="card" style="border-color:#e67e22"><b>You have an unfinished test:</b> ${esc(ip.title)} <button class="btn" data-act="resume" style="margin-left:10px">Resume</button> <button class="btn sec" data-act="discard-ip">Discard</button></div>` : ''}
      <h2>Hello, ${esc(st.name)} ${days}</h2>
      <div class="grid g4" style="margin-bottom:16px">
        <div class="kpi"><small>Tests taken</small><b>${H.length}</b></div><div class="kpi"><small>Full mocks</small><b>${M.length}</b></div>
        <div class="kpi"><small>Average mock score</small><b>${scores.length ? f(scores.reduce((a, b) => a + b, 0) / scores.length) : '—'}</b></div>
        <div class="kpi"><small>Best mock score</small><b>${scores.length ? f(Math.max(...scores)) : '—'}</b></div>
        <div class="kpi"><small>Unique questions practised</small><b>${seenN}</b> <small>of ${E.bank.length}</small></div></div>
      <div class="grid g2">
        <div class="card tile" data-go="mock"><h3>📝 Full Mock Test</h3><p>65 questions · 100 marks · 3 hours. A fresh random paper every time, drawn by subject-wise and mark-wise weightage.</p></div>
        <div class="card tile" data-go="subject"><h3>📚 Subject / Topic Test</h3><p>Practice any subject or topic, filter by marks, type and difficulty. Timed exam mode or instant-feedback practice mode.</p></div>
        <div class="card tile" data-act="mistakes"><h3>🔁 Practise my mistakes</h3><p>${Object.keys(E.wrongIds()).length} questions you previously got wrong. Retry them until they are right.</p></div>
        <div class="card tile" data-go="dash"><h3>📈 Analytics dashboard</h3><p>Score trend against the qualifying cut-off, subject-wise accuracy, weak topics, time management.</p></div></div>
      <div class="card"><h3>Question bank</h3><div class="tblwrap"><table><tr><th>Subject</th><th class="n">1-mark</th><th class="n">2-mark</th><th class="n">Total</th></tr>${bank}<tr><th>Total</th><th class="n">${E.bank.filter(q => q.m === 1).length}</th><th class="n">${E.bank.filter(q => q.m === 2).length}</th><th class="n">${E.bank.length}</th></tr></table></div></div>`);
  }

  /* ---------------- FULL MOCK ---------------- */
  function mockIntro() {
    const bp = E.blueprint(), tq = bp.reduce((a, r) => a + r.one + r.two, 0), tm = bp.reduce((a, r) => a + r.one + 2 * r.two, 0);
    const rows = bp.map(r => `<tr><td>${esc(r.s)}</td><td>${r.sec}</td><td class="n">${r.one}</td><td class="n">${r.two}</td><td class="n">${r.one + r.two}</td><td class="n">${r.one + 2 * r.two}</td></tr>`).join('');
    return page('mock', `<h2>Full Mock Test — ${esc(C.exam.name)}</h2>
      <div class="grid g2"><div class="card"><h3>General instructions</h3><ul>
        <li>Duration: <b>${C.exam.durationMin} minutes</b>. The paper auto-submits when the timer ends.</li>
        <li><b>${tq} questions, ${tm} marks</b>: General Aptitude (10 Q, 15 marks) and Technical (55 Q, 85 marks).</li>
        <li><b>MCQ</b>: one correct option. Wrong answer: −⅓ (1-mark) or −⅔ (2-mark). Unanswered: 0.</li>
        <li><b>MSQ</b>: one or more correct options. Full marks only if <i>all</i> correct options (and nothing else) are chosen. No negative, no partial marks.</li>
        <li><b>NAT</b>: type the number using the keypad. No negative marking; the answer is accepted within the official range.</li>
        <li>Press <b>Save &amp; Next</b> to save an answer${E.settings().strictSave ? ' (unsaved answers are not counted, as in the real exam)' : ''}. Questions marked for review that have an answer are still evaluated.</li>
        <li>A scientific calculator is available in the top bar. Keep rough work on paper.</li></ul></div>
        <div class="card"><h3>This paper's blueprint</h3><div class="tblwrap"><table><tr><th>Subject</th><th>Sec</th><th class="n">1M</th><th class="n">2M</th><th class="n">Qs</th><th class="n">Marks</th></tr>${rows}<tr><th colspan="2">Total</th><th class="n">${bp.reduce((a, r) => a + r.one, 0)}</th><th class="n">${bp.reduce((a, r) => a + r.two, 0)}</th><th class="n">${tq}</th><th class="n">${tm}</th></tr></table></div>
        <p class="mute">Questions are chosen at random from the whole bank, favouring ones you haven't attempted yet. Edit the blueprint in Settings.</p></div></div>
      <div class="card"><label class="opt"><input type="checkbox" id="ready"> I have read the instructions and I am ready to begin.</label><button class="btn big" data-act="start-mock" id="startbtn" disabled>Start Mock Test</button></div>`);
  }
  function startMock() {
    const gen = E.generateMock();
    if (gen.warn.length && !confirm('Not enough questions for some blueprint rows:\n\n' + gen.warn.join('\n') + '\n\nContinue with a shorter paper?')) return;
    const n = mocks().length + 1;
    GPExam.start(newSession('mock', `${C.exam.name} Mock Test ${n}`, gen, C.exam.durationMin * 60, false));
  }

  /* ---------------- SUBJECT TEST ---------------- */
  function subjectCfgView() {
    const subs = resolve(cfg.subject), pool = E.pool().filter(q => subs.includes(q.s));
    const topicCount = {}; pool.forEach(q => topicCount[q.t] = (topicCount[q.t] || 0) + 1);
    cfg.topics = cfg.topics.filter(t => topicCount[t]);
    const avail = E.generateSubject({ ...cfg, subjects: subs, count: 1e6 }).available;
    const tp = Object.entries(topicCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<label><input type="checkbox" data-topic="${esc(t)}" ${cfg.topics.includes(t) ? 'checked' : ''}>${esc(t)} (${n})</label>`).join('');
    return page('subject', `<h2>Subject / Topic Test</h2><div class="card">
      <div class="row" style="margin-bottom:10px"><label>Subject <select data-cfg="subject">${SUBJECT_OPTIONS().map(([v, l]) => `<option value="${esc(v)}" ${cfg.subject === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>
      <div><b>Topics</b> <span class="mute">(none selected = all topics)</span><div class="topics">${tp}</div></div>
      <div class="row" style="margin:12px 0"><label>Questions <input type="number" data-cfg="count" min="1" max="200" value="${cfg.count}" style="width:80px"></label>
        <label>Marks <select data-cfg="marks"><option value="0">Any</option><option value="1" ${cfg.marks === 1 ? 'selected' : ''}>1 mark</option><option value="2" ${cfg.marks === 2 ? 'selected' : ''}>2 marks</option></select></label>
        <label>Difficulty <select data-cfg="diff">${['any', 'easy', 'normal', 'hard'].map(d => `<option ${cfg.diff === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
        <label>Questions from <select data-cfg="source">${[['any', 'Whole bank'], ['unseen', 'Not yet attempted'], ['wrong', 'My past mistakes'], ['bookmarked', 'Bookmarked']].map(([v, l]) => `<option value="${v}" ${cfg.source === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="row">${['MCQ', 'MSQ', 'NAT'].map(t => `<label class="opt"><input type="checkbox" data-type="${t}" ${cfg.types.includes(t) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <div class="row" style="margin:10px 0"><label class="opt"><input type="checkbox" data-cfg="practice" ${cfg.practice ? 'checked' : ''}> Practice mode (show the correct answer on request)</label>
        <label class="opt"><input type="checkbox" data-cfg="timed" ${cfg.timed ? 'checked' : ''}> Timed (1.8 min per mark, like GATE)</label></div>
      <p><b>${avail}</b> questions match these filters. <button class="btn sec" data-act="all-avail">Use all ${Math.min(avail, 200)}</button></p>
      <button class="btn big" data-act="start-subject" ${avail ? '' : 'disabled'}>Start Test</button></div>`);
  }
  function startSubject(override) {
    const o = override || { ...cfg, subjects: resolve(cfg.subject) };
    const gen = E.generateSubject(o);
    if (!gen.qs.length) { alert('No questions match these filters.'); return; }
    const marks = gen.qs.reduce((a, x) => a + E.byId[x.id].m, 0);
    const label = override ? 'Mistakes practice' : (SUBJECT_OPTIONS().find(x => x[0] === cfg.subject) || [0, cfg.subject])[1];
    GPExam.start(newSession('subject', `${label} — ${gen.qs.length} questions`, gen, (override ? false : cfg.timed) ? Math.round(marks * C.exam.minutesPerMark * 60) : 0, override ? true : cfg.practice));
  }

  /* ---------------- RESULT ---------------- */
  function subjectTable(A, withTime) {
    const rows = Object.entries(A.bySubject).sort((a, b) => b[1].max - a[1].max).map(([s, x]) => `<tr><td>${esc(s)}</td><td class="n">${x.n}</td><td class="n">${x.att}</td><td class="n ok">${x.cor}</td><td class="n bad">${x.wrg}</td><td class="n"><b>${f(x.sc)}</b> / ${x.max}</td><td class="n">${x.att ? pct(x.cor, x.att) + '%' : '—'}</td>${withTime ? `<td class="n">${x.n ? Math.round(x.time / x.n) + 's' : '—'}</td>` : ''}<td>${GPC.stack(x.cor, x.wrg, x.uns)}</td></tr>`).join('');
    return `<div class="tblwrap"><table><tr><th>Subject</th><th class="n">Qs</th><th class="n">Attempted</th><th class="n">Correct</th><th class="n">Wrong</th><th class="n">Marks</th><th class="n">Accuracy</th>${withTime ? '<th class="n">Avg time/Q</th>' : ''}<th></th></tr>${rows}</table></div>`;
  }
  const smallTable = (title, obj, label) => `<div class="card"><h3>${title}</h3><div class="tblwrap"><table><tr><th></th><th class="n">Qs</th><th class="n">Correct</th><th class="n">Wrong</th><th class="n">Skipped</th><th class="n">Marks</th></tr>${Object.entries(obj).map(([k, x]) => `<tr><td>${esc(label ? label(k) : k)}</td><td class="n">${x.n}</td><td class="n ok">${x.cor}</td><td class="n bad">${x.wrg}</td><td class="n">${x.uns}</td><td class="n">${f(x.sc)} / ${x.max}</td></tr>`).join('')}</table></div></div>`;
  function insights(h, A) {
    const T = A.T, out = [], subs = Object.entries(A.bySubject).filter(([, x]) => x.max >= 3);
    out.push(`You attempted <b>${T.att}</b> of ${T.n} questions (${pct(T.att, T.n)}%) with <b>${pct(T.cor, T.att)}%</b> accuracy.`);
    const mcqW = (A.byType.MCQ || {}).wrg || 0;
    if (T.neg > 0) out.push(`Negative marking cost you <b>${f(T.neg)} marks</b> (${mcqW} wrong MCQs). ${T.neg >= 4 ? 'Skip an MCQ when you cannot eliminate at least two options.' : 'That is manageable.'}`);
    if (subs.length > 1) { const r = s => s[1].sc / s[1].max; const best = subs.reduce((a, b) => r(b) > r(a) ? b : a), worst = subs.reduce((a, b) => r(b) < r(a) ? b : a); out.push(`Strongest: <b>${esc(best[0])}</b> (${f(best[1].sc)}/${best[1].max}). Weakest: <b>${esc(worst[0])}</b> (${f(worst[1].sc)}/${worst[1].max}).`); }
    const slow = subs.filter(([, x]) => x.time / x.tmarks > C.exam.minutesPerMark * 60 * 1.4).map(x => x[0]);
    if (slow.length) out.push(`You spent more than 1.4× the ideal time per mark on: ${slow.map(esc).join(', ')}.`);
    if (h.limitSec) out.push(`Time used: <b>${E.clock(h.usedSec)}</b> of ${E.clock(h.limitSec)}.`);
    const sk = A.rows.filter(r => r.st === 'U' && r.it.visited).length; if (sk) out.push(`${sk} questions were opened but left unanswered — revisit these first when reviewing.`);
    return out;
  }
  function result(id) {
    const h = E.history().find(x => x.id === id); if (!h) return page('history', '<p>Result not found.</p>');
    const A = E.analyze(h), T = A.T, ct = E.cutoff(), isMock = h.kind === 'mock', p = pct(T.sc, T.max), band = E.band(isMock ? T.sc : p);
    const cutLine = isMock ? `<div>Qualifying cut-off (${ct.cat}, GATE ${ct.year}): <b>${ct.val}</b> — ${T.sc >= ct.val ? `<b class="ok">you are above by ${f(T.sc - ct.val)} marks</b>` : `<b class="bad">you are short by ${f(ct.val - T.sc)} marks</b>`}</div><div style="color:${band.color}"><b>${esc(band.label)}</b></div>` : '';
    const bars = GPC.bars(A.rows.map(r => ({ v: r.t, color: r.st === 'C' ? '#2ecc71' : r.st === 'W' ? '#e74c3c' : '#b8c0d0', title: `Q${r.i + 1} ${r.q.s}: ${r.t}s (${r.st === 'C' ? 'correct' : r.st === 'W' ? 'wrong' : 'skipped'})` })), { ref: C.exam.minutesPerMark * 60 * 1.5, refLabel: 'avg 1-mark pace ≈ 108s ×1.5' });
    const slowest = A.rows.slice().sort((a, b) => b.t - a.t).slice(0, 5).map(r => `<tr><td>Q${r.i + 1}</td><td>${esc(r.q.s)}</td><td>${esc(r.q.t)}</td><td class="n">${r.q.m}M</td><td class="n">${r.t}s</td><td><span class="chip ${r.st}">${r.st === 'C' ? 'Correct' : r.st === 'W' ? 'Wrong' : 'Skipped'}</span></td></tr>`).join('');
    return page('history', `<div class="row" style="justify-content:space-between"><h2>${esc(h.title)} <span class="mute" style="font-size:.9rem">${dt(h.finished)}</span></h2><div><button class="btn" data-go="review/${h.id}">Review answers</button> <button class="btn sec" data-go="${isMock ? 'mock' : 'subject'}">Take another</button></div></div>
      <div class="card hero"><div><div class="mute">Net score</div><div class="big">${f(T.sc)}<span class="mute" style="font-size:1.3rem"> / ${T.max}</span></div><div class="mute">${p}%</div></div><div>${cutLine}</div></div>
      <div class="grid g4" style="margin-bottom:16px"><div class="kpi"><small>Attempted</small><b>${T.att}</b>/${T.n}</div><div class="kpi"><small>Correct</small><b class="ok">${T.cor}</b></div><div class="kpi"><small>Wrong</small><b class="bad">${T.wrg}</b></div><div class="kpi"><small>Skipped</small><b>${T.uns}</b></div><div class="kpi"><small>Negative marks</small><b class="bad">−${f(T.neg)}</b></div><div class="kpi"><small>Accuracy</small><b>${pct(T.cor, T.att)}%</b></div><div class="kpi"><small>Time</small><b style="font-size:1.2rem">${E.clock(h.usedSec)}</b></div></div>
      <div class="card"><h3>Key insights</h3><ul>${insights(h, A).map(x => `<li>${x}</li>`).join('')}</ul></div>
      ${isMock ? smallTable('Section-wise', A.bySec, k => C.exam.sections.find(s => s.id === k).name) : ''}
      <div class="card"><h3>Subject-wise performance</h3>${subjectTable(A, true)}</div>
      <div class="grid g2">${smallTable('By question type', A.byType)}${smallTable('By marks', A.byMarks, k => k + '-mark')}${smallTable('By difficulty', A.byDiff)}</div>
      <div class="card"><h3>Time per question</h3><p class="mute">Green = correct, red = wrong, grey = skipped. Tall bars are your time sinks.</p>${bars}<h3 style="margin-top:12px">Five slowest questions</h3><div class="tblwrap"><table>${slowest}</table></div></div>`);
  }

  /* ---------------- REVIEW ---------------- */
  function review(id) {
    const h = E.history().find(x => x.id === id); if (!h) return page('history', '<p>Not found.</p>');
    if (reviewState.id !== id) { reviewState.id = id; reviewState.filter = 'all'; }
    const A = E.analyze(h), fl = E.flags(), bm = E.bookmarks(), F = reviewState.filter;
    const rows = A.rows.filter(r => F === 'all' || (F === 'C' && r.st === 'C') || (F === 'W' && r.st === 'W') || (F === 'U' && r.st === 'U') || (F === 'M' && r.it.marked));
    const ans = r => r.it.resp == null ? '<i class="mute">not answered</i>' : esc(Array.isArray(r.it.resp) ? r.it.resp.join(', ') : r.it.resp);
    return page('history', `<div class="row" style="justify-content:space-between"><h2>Review — ${esc(h.title)}</h2><button class="btn sec" data-go="result/${id}">← Back to result</button></div>
      <div class="row" style="margin-bottom:12px">${[['all', 'All'], ['W', 'Wrong'], ['U', 'Skipped'], ['C', 'Correct'], ['M', 'Marked for review']].map(([k, l]) => `<button class="btn ${F === k ? '' : 'sec'}" data-act="rfilter" data-v="${k}">${l}</button>`).join('')}<span class="mute">${rows.length} shown</span></div>
      ${rows.map(r => `<div class="qcard"><div class="qh"><div><b>Q${r.i + 1}</b> <span class="chip">${esc(r.q.s)}</span><span class="chip">${esc(r.q.t)}</span><span class="chip">${r.q.type}</span><span class="chip">${r.q.m}M</span><span class="chip C" style="${r.st === 'C' ? '' : 'display:none'}">Correct +${f(r.sc)}</span><span class="chip W" style="${r.st === 'W' ? '' : 'display:none'}">Wrong ${f(r.sc)}</span><span class="chip U" style="${r.st === 'U' ? '' : 'display:none'}">Skipped</span></div><div class="mute">GATE ${esc(r.q.e)} ${r.q.y}${r.q.set ? ' Set ' + r.q.set : ''} · Q${esc(r.q.q)} · ${r.t}s</div></div>
        <div class="qb"><img src="data/img/${r.q.img}" style="width:${Math.round(r.q.w / 2 * 1.25)}px" alt=""><div style="margin-top:8px">Your answer: <b>${ans(r)}</b> &nbsp;|&nbsp; Correct answer: <b class="ok">${esc(E.answerText(r.q))}</b></div>
        <div class="row" style="margin-top:8px"><button class="btn sec" data-act="bookmark" data-v="${r.q.id}">${bm[r.q.id] ? '★ Bookmarked' : '☆ Bookmark'}</button><button class="btn sec" data-act="flag" data-v="${r.q.id}">${fl[r.q.id] ? '⚑ Reported (excluded from tests) — undo' : '⚑ Report wrong answer key'}</button></div></div></div>`).join('')}`);
  }

  /* ---------------- ANALYTICS DASHBOARD ---------------- */
  const merge = (a, b) => { ['n', 'att', 'cor', 'wrg', 'uns', 'sc', 'max', 'neg', 'time', 'tmarks'].forEach(k => a[k] = (a[k] || 0) + b[k]); return a; };
  function dash() {
    const H = E.history(); if (!H.length) return page('dash', '<h2>Analytics</h2><div class="card">Take a test and your analytics will appear here.</div>');
    const M = mocks(), ct = E.cutoff(), subj = {}, topic = {}, tot = {};
    H.forEach(h => { const A = E.analyze(h); merge(tot, A.T); Object.entries(A.bySubject).forEach(([k, x]) => merge(subj[k] = subj[k] || {}, x)); Object.entries(A.byTopic).forEach(([k, x]) => merge(topic[k] = topic[k] || {}, x)); });
    const MA = M.map(h => E.analyze(h));
    const trend = GPC.line(MA.map((A, i) => ({ x: 'M' + (i + 1), y: +f(A.T.sc) })), { max: 100, ref: ct.val, refLabel: `cut-off ${ct.val} (${ct.cat} ${ct.year})` });
    const accTrend = GPC.line(MA.map((A, i) => ({ x: 'M' + (i + 1), y: pct(A.T.cor, A.T.att) })), { max: 100 });
    const srows = Object.entries(subj).sort((a, b) => (a[1].cor / (a[1].att || 1)) - (b[1].cor / (b[1].att || 1))).map(([s, x]) => `<tr><td>${esc(s)}</td><td class="n">${x.n}</td><td class="n">${x.att ? pct(x.cor, x.att) + '%' : '—'}</td><td class="n">${pct(x.sc, x.max)}%</td><td class="n bad">−${f(x.neg)}</td><td class="n">${x.tmarks ? Math.round(x.time / x.tmarks) + 's' : '—'}</td><td>${GPC.stack(x.cor, x.wrg, x.uns)}</td></tr>`).join('');
    const weak = Object.entries(topic).filter(([, x]) => x.att >= 3).sort((a, b) => (a[1].cor / a[1].att) - (b[1].cor / b[1].att)).slice(0, 12).map(([k, x]) => { const [s, t] = k.split('||'); return `<tr><td>${esc(t)}</td><td class="mute">${esc(s)}</td><td class="n">${x.att}</td><td class="n ${x.cor / x.att < .5 ? 'bad' : ''}">${pct(x.cor, x.att)}%</td></tr>`; }).join('');
    const seen = E.seen(), cover = E.allSubjects().map(s => { const all = E.bank.filter(q => q.s === s), n = all.filter(q => seen[q.id]).length; return `<tr><td>${esc(s)}</td><td class="n">${n} / ${all.length}</td><td style="width:40%"><div class="bar"><i class="c" style="width:${pct(n, all.length)}%"></i></div></td></tr>`; }).join('');
    const last = H.slice(-6).reverse().map(h => { const A = E.analyze(h); return `<tr><td>${dt(h.finished)}</td><td>${esc(h.title)}</td><td class="n">${f(A.T.sc)} / ${A.T.max}</td><td class="n">${pct(A.T.cor, A.T.att)}%</td><td><a href="#result/${h.id}">open</a></td></tr>`; }).join('');
    return page('dash', `<h2>Analytics</h2><div class="grid g4" style="margin-bottom:16px"><div class="kpi"><small>Questions attempted</small><b>${tot.att}</b></div><div class="kpi"><small>Overall accuracy</small><b>${pct(tot.cor, tot.att)}%</b></div><div class="kpi"><small>Marks lost to negatives</small><b class="bad">−${f(tot.neg)}</b></div><div class="kpi"><small>Time practised</small><b>${E.clock(tot.time)}</b></div></div>
      <div class="grid g2"><div class="card"><h3>Full-mock score trend</h3>${M.length ? trend : '<p class="mute">Take a full mock to see your trend against the cut-off.</p>'}</div><div class="card"><h3>Mock accuracy trend (%)</h3>${M.length ? accTrend : '<p class="mute">No mocks yet.</p>'}</div></div>
      <div class="card"><h3>Subject-wise (all tests, weakest first)</h3><div class="tblwrap"><table><tr><th>Subject</th><th class="n">Qs seen</th><th class="n">Accuracy</th><th class="n">Marks %</th><th class="n">Negatives</th><th class="n">Sec / mark</th><th></th></tr>${srows}</table></div><p class="mute">Ideal pace is about ${Math.round(C.exam.minutesPerMark * 60)} seconds per mark.</p></div>
      <div class="grid g2"><div class="card"><h3>Weak topics (≥3 attempts)</h3>${weak ? `<div class="tblwrap"><table><tr><th>Topic</th><th>Subject</th><th class="n">Attempted</th><th class="n">Accuracy</th></tr>${weak}</table></div>` : '<p class="mute">Not enough attempts per topic yet.</p>'}</div>
      <div class="card"><h3>Bank coverage</h3><div class="tblwrap"><table>${cover}</table></div></div></div>
      <div class="card"><h3>Recent tests</h3><div class="tblwrap"><table><tr><th>Date</th><th>Test</th><th class="n">Score</th><th class="n">Accuracy</th><th></th></tr>${last}</table></div></div>`);
  }
  function history() {
    const H = E.history().slice().reverse();
    return page('history', `<h2>History</h2><div class="card"><div class="tblwrap"><table><tr><th>Date</th><th>Test</th><th>Type</th><th class="n">Score</th><th class="n">Accuracy</th><th class="n">Time</th><th></th></tr>${H.map(h => { const A = E.analyze(h); return `<tr><td>${dt(h.finished)}</td><td>${esc(h.title)}</td><td>${h.kind}</td><td class="n">${f(A.T.sc)} / ${A.T.max}</td><td class="n">${pct(A.T.cor, A.T.att)}%</td><td class="n">${E.clock(h.usedSec)}</td><td><a href="#result/${h.id}">result</a> · <a href="#review/${h.id}">review</a> · <a href="#" data-act="del-attempt" data-v="${h.id}">delete</a></td></tr>`; }).join('') || '<tr><td colspan="7" class="mute">No tests yet.</td></tr>'}</table></div></div>`);
  }

  /* ---------------- SETTINGS ---------------- */
  function settings() {
    const st = E.settings(), bp = E.blueprint(), flags = Object.keys(E.flags());
    const sum = sec => bp.filter(r => r.sec === sec).reduce((a, r) => ({ q: a.q + r.one + r.two, m: a.m + r.one + 2 * r.two }), { q: 0, m: 0 });
    const ga = sum('GA'), cs = sum('CS'), okBp = ga.q === 10 && ga.m === 15 && cs.q === 55 && cs.m === 85;
    return page('settings', `<h2>Settings</h2><div class="grid g2"><div class="card"><h3>Profile &amp; cut-off</h3><div class="grid">
        <label>Name <input type="text" data-set="name" value="${esc(st.name)}"></label>
        <label>Category <select data-set="cat">${[['GEN', 'General'], ['OBC', 'OBC-NCL / EWS'], ['SC', 'SC / ST / PwD']].map(([v, l]) => `<option value="${v}" ${st.cat === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Cut-off year to compare with <select data-set="cutoffYear">${Object.keys(C.cutoffs).sort().reverse().map(y => `<option ${+y === st.cutoffYear ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
        <label>GATE exam date (for countdown) <input type="date" data-set="examDate" value="${esc(st.examDate)}"></label>
        <label class="opt"><input type="checkbox" data-set="strictSave" ${st.strictSave ? 'checked' : ''}> Strict mode: answers not saved with “Save &amp; Next” are discarded (as in the real exam)</label></div>
        <p class="mute">Cut-offs shown are the official GATE CSE qualifying marks: ${Object.entries(C.cutoffs).sort((a, b) => b[0] - a[0]).map(([y, c]) => `${y}: ${c.GEN}/${c.OBC}/${c.SC}`).join(' · ')} (General/OBC/SC-ST). Edit them in js/config.js.</p></div>
      <div class="card"><h3>Data</h3><div class="row"><button class="btn" data-act="export">Export data</button><label class="btn sec" style="cursor:pointer">Import data<input type="file" accept=".json" data-import style="display:none"></label><button class="btn bad" data-act="clear-all">Erase all history</button></div>
        <p class="mute">History, attempted-question memory, bookmarks and settings live in this browser. Export regularly as a backup.</p>
        <p><b>${flags.length}</b> question(s) reported as wrong-key (excluded from tests): ${flags.map(id => `<a href="#" data-act="unflag" data-v="${id}">${esc(id)}</a>`).join(', ') || '—'}</p></div></div>
      <div class="card"><h3>Full-mock blueprint</h3><div class="tblwrap"><table><tr><th>Subject</th><th>Section</th><th class="n">1-mark Qs</th><th class="n">2-mark Qs</th><th class="n">Marks</th></tr>
        ${bp.map((r, i) => `<tr><td>${esc(r.s)}</td><td>${r.sec}</td><td class="n"><input type="number" min="0" max="15" style="width:64px" data-bp="${i}:one" value="${r.one}"></td><td class="n"><input type="number" min="0" max="15" style="width:64px" data-bp="${i}:two" value="${r.two}"></td><td class="n">${r.one + 2 * r.two}</td></tr>`).join('')}</table></div>
        <p>GA: <b>${ga.q}</b> Q / <b>${ga.m}</b> marks · Technical: <b>${cs.q}</b> Q / <b>${cs.m}</b> marks ${okBp ? '<span class="ok">✔ matches the official 65 Q / 100 marks pattern</span>' : '<span class="warn">⚠ official pattern is GA 10 Q / 15 marks and Technical 55 Q / 85 marks</span>'}</p>
        <button class="btn sec" data-act="reset-bp">Reset to default blueprint</button></div>`);
  }

  /* ---------------- events ---------------- */
  const go = h => { location.hash = '#' + h; };
  function click(e) {
    const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
    if (a !== 'noop' && b.tagName === 'A') e.preventDefault();
    if (a === 'resume') GPExam.resume();
    else if (a === 'discard-ip') { if (confirm('Discard the unfinished test?')) { E.set('inprogress', null); go('home'); render(); } }
    else if (a === 'start-mock') startMock();
    else if (a === 'start-subject') startSubject();
    else if (a === 'mistakes') { const n = Object.keys(E.wrongIds()).length; if (!n) alert('No past mistakes yet — take a test first.'); else startSubject({ subjects: E.allSubjects(), count: Math.min(30, n), marks: 0, types: [], diff: 'any', source: 'wrong', topics: [] }); }
    else if (a === 'all-avail') { cfg.count = Math.min(200, E.generateSubject({ ...cfg, subjects: resolve(cfg.subject), count: 1e6 }).available); render(); }
    else if (a === 'rfilter') { reviewState.filter = v; render(); }
    else if (a === 'bookmark') { const bm = E.bookmarks(); bm[v] ? delete bm[v] : bm[v] = 1; E.set('bookmarks', bm); render(); }
    else if (a === 'flag' || a === 'unflag') { const fl = E.flags(); fl[v] ? delete fl[v] : fl[v] = true; E.set('flags', fl); render(); }
    else if (a === 'del-attempt') { if (confirm('Delete this attempt?')) { E.set('history', E.history().filter(h => h.id !== v)); render(); } }
    else if (a === 'reset-bp') { const s = E.settings(); s.blueprint = null; E.set('settings', s); render(); }
    else if (a === 'export') { const data = { history: E.history(), seen: E.seen(), flags: E.flags(), bookmarks: E.bookmarks(), settings: E.settings() }; const u = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); const l = document.createElement('a'); l.href = u; l.download = 'gate-practice-backup.json'; l.click(); }
    else if (a === 'clear-all') { if (confirm('Erase ALL history, bookmarks and settings?')) { ['history', 'seen', 'flags', 'bookmarks', 'settings', 'inprogress'].forEach(k => E.set(k, null)); render(); } }
  }
  function change(e) {
    const t = e.target;
    if (t.id === 'ready') { document.getElementById('startbtn').disabled = !t.checked; return; }
    if (t.dataset.cfg) { const k = t.dataset.cfg; cfg[k] = t.type === 'checkbox' ? t.checked : (['count', 'marks'].includes(k) ? Math.max(0, +t.value) : t.value); if (k === 'subject') cfg.topics = []; render(); }
    else if (t.dataset.topic !== undefined) { const v = t.dataset.topic; cfg.topics = t.checked ? [...cfg.topics, v] : cfg.topics.filter(x => x !== v); render(); }
    else if (t.dataset.type) { const v = t.dataset.type; cfg.types = t.checked ? [...cfg.types, v] : cfg.types.filter(x => x !== v); render(); }
    else if (t.dataset.set) { const s = E.settings(), k = t.dataset.set; s[k] = t.type === 'checkbox' ? t.checked : (k === 'cutoffYear' ? +t.value : t.value); E.set('settings', s); }
    else if (t.dataset.bp) { const [i, k] = t.dataset.bp.split(':'), s = E.settings(), bp = JSON.parse(JSON.stringify(E.blueprint())); bp[+i][k] = Math.max(0, Math.round(+t.value || 0)); s.blueprint = bp; E.set('settings', s); render(); }
    else if (t.dataset.import !== undefined && t.files[0]) { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); ['history', 'seen', 'flags', 'bookmarks', 'settings'].forEach(k => d[k] && E.set(k, d[k])); alert('Imported.'); render(); } catch (x) { alert('Invalid backup file.'); } }; r.readAsText(t.files[0]); }
  }
  let route = 'home';
  function render(r) {
    if (r) route = r;
    const [name, arg] = route.split('/');
    const views = { home, mock: mockIntro, subject: subjectCfgView, dash, history, settings, result: () => result(arg), review: () => review(arg) };
    document.getElementById('app').innerHTML = (views[name] || home)();
    if (r) window.scrollTo(0, 0);
  }
  return { render, click, change };
})();
