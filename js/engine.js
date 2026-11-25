/* GATE Practice Platform - engine: storage, random selection, scoring, analysis. No DOM here. */
(function (root) {
  const C = root.GP_CONFIG, E = {};
  E.bank = root.GATE_BANK || [];
  E.byId = Object.fromEntries(E.bank.map(q => [q.id, q]));
  E.techSubjects = () => C.blueprint.filter(r => r.sec === 'CS').map(r => r.s);
  E.allSubjects = () => C.blueprint.map(r => r.s);
  E.secOf = s => (C.blueprint.find(r => r.s === s) || {}).sec || 'CS';

  /* ---------- storage (localStorage with in-memory fallback) ---------- */
  const mem = {}; E.storageOK = true;
  try { localStorage.setItem('gp_t', '1'); localStorage.removeItem('gp_t'); } catch (e) { E.storageOK = false; }
  E.get = (k, d) => { try { if (!E.storageOK) return k in mem ? mem[k] : d; const v = localStorage.getItem('gp_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  E.set = (k, v) => { try { if (!E.storageOK) { mem[k] = v; return; } localStorage.setItem('gp_' + k, JSON.stringify(v)); } catch (e) { mem[k] = v; } };
  E.settings = () => Object.assign({ name: 'Candidate', cat: 'GEN', examDate: '', strictSave: true, zoom: 1.25, cutoffYear: 2026, blueprint: null }, E.get('settings', {}));
  E.blueprint = () => E.settings().blueprint || C.blueprint;
  E.history = () => E.get('history', []);
  E.seen = () => E.get('seen', {});           // id -> times used in a test
  E.flags = () => E.get('flags', {});         // id -> true  (reported wrong key; excluded from tests)
  E.bookmarks = () => E.get('bookmarks', {});

  /* ---------- helpers ---------- */
  E.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  E.fmt = n => String(+(+n).toFixed(2));
  E.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  E.clock = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return [h, m, s].map(x => String(x).padStart(2, '0')).join(':'); };
  // Pick n questions, preferring ones used least often so far (random among equals).
  E.pick = (pool, n, seen) => pool.map(q => [(seen[q.id] || 0) + Math.random() * 0.99, q]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);

  /* ---------- test generation ---------- */
  E.pool = () => { const f = E.flags(); return E.bank.filter(q => !f[q.id]); };
  E.generateMock = () => {
    const bp = E.blueprint(), seen = E.seen(), pool = E.pool(), warn = [];
    const chosen = { GA: { 1: [], 2: [] }, CS: { 1: [], 2: [] } };
    bp.forEach(r => [[1, r.one], [2, r.two]].forEach(([m, n]) => {
      if (!n) return;
      const p = pool.filter(q => q.s === r.s && q.m === m), got = E.pick(p, n, seen);
      if (got.length < n) warn.push(`${r.s}: only ${got.length} of ${n} ${m}-mark questions available`);
      chosen[r.sec][m].push(...got);
    }));
    const qs = [];
    ['GA', 'CS'].forEach(sec => [1, 2].forEach(m => E.shuffle(chosen[sec][m]).forEach(q => qs.push({ id: q.id, sec }))));
    return { qs, warn };
  };
  // opts: {subjects:[..], topics:[..], count, marks:0|1|2, types:[..], source:'any'|'unseen'|'wrong'|'bookmarked', diff:'any'|..}
  E.generateSubject = (o) => {
    const seen = E.seen(), bm = E.bookmarks(), wrong = E.wrongIds();
    let p = E.pool().filter(q => o.subjects.includes(q.s));
    if (o.topics && o.topics.length) p = p.filter(q => o.topics.includes(q.t));
    if (o.marks) p = p.filter(q => q.m === o.marks);
    if (o.types && o.types.length) p = p.filter(q => o.types.includes(q.type));
    if (o.diff && o.diff !== 'any') p = p.filter(q => q.d === o.diff);
    if (o.source === 'unseen') p = p.filter(q => !seen[q.id]);
    if (o.source === 'wrong') p = p.filter(q => wrong[q.id]);
    if (o.source === 'bookmarked') p = p.filter(q => bm[q.id]);
    const got = E.shuffle(E.pick(p, o.count, seen));
    return { qs: got.map(q => ({ id: q.id, sec: E.secOf(q.s) })), available: p.length };
  };
  // questions whose latest result in any attempt was wrong / skipped
  E.wrongIds = () => {
    const w = {};
    E.history().forEach(h => h.list.forEach(it => { const q = E.byId[it.id]; if (!q) return; const r = E.judge(q, it.resp); if (r.st === 'W') w[it.id] = 1; else if (r.st === 'C') delete w[it.id]; }));
    return w;
  };

  /* ---------- scoring ---------- */
  E.judge = (q, resp) => {
    if (resp == null || resp === '' || (Array.isArray(resp) && !resp.length)) return { st: 'U', sc: 0 };
    if (q.type === 'MCQ') return resp === q.a[0] ? { st: 'C', sc: q.m } : { st: 'W', sc: -q.m * C.exam.negativeFraction };
    if (q.type === 'MSQ') return [...resp].sort().join() === [...q.a].sort().join() ? { st: 'C', sc: q.m } : { st: 'W', sc: 0 };
    const v = parseFloat(resp); if (isNaN(v)) return { st: 'U', sc: 0 };
    return q.a.some(([lo, hi]) => v >= lo - 1e-9 && v <= hi + 1e-9) ? { st: 'C', sc: q.m } : { st: 'W', sc: 0 };
  };
  E.answerText = q => q.type === 'NAT' ? q.a.map(([lo, hi]) => lo === hi ? E.fmt(lo) : `${E.fmt(lo)} to ${E.fmt(hi)}`).join('  or  ') : q.a.join(', ');

  /* ---------- analysis of one attempt ---------- */
  const blank = () => ({ n: 0, att: 0, cor: 0, wrg: 0, uns: 0, sc: 0, max: 0, neg: 0, time: 0, tmarks: 0 });
  const add = (o, q, r, t) => { o.n++; o.max += q.m; o.time += t; o.tmarks += q.m; if (r.st === 'U') o.uns++; else { o.att++; r.st === 'C' ? o.cor++ : o.wrg++; } o.sc += r.sc; if (r.sc < 0) o.neg += -r.sc; };
  E.analyze = (h) => {
    const T = blank(), bySubject = {}, byType = {}, byMarks = {}, bySec = {}, byTopic = {}, byDiff = {}, rows = [];
    h.list.forEach((it, i) => {
      const q = E.byId[it.id]; if (!q) return;
      const r = E.judge(q, it.resp), t = it.t || 0;
      add(T, q, r, t);
      add(bySubject[q.s] = bySubject[q.s] || blank(), q, r, t);
      add(byType[q.type] = byType[q.type] || blank(), q, r, t);
      add(byMarks[q.m] = byMarks[q.m] || blank(), q, r, t);
      add(bySec[it.sec] = bySec[it.sec] || blank(), q, r, t);
      add(byDiff[q.d] = byDiff[q.d] || blank(), q, r, t);
      add(byTopic[q.s + '||' + q.t] = byTopic[q.s + '||' + q.t] || blank(), q, r, t);
      rows.push({ i, q, it, st: r.st, sc: r.sc, t });
    });
    return { T, bySubject, byType, byMarks, bySec, byTopic, byDiff, rows };
  };
  E.cutoff = () => { const s = E.settings(), c = C.cutoffs[s.cutoffYear] || C.cutoffs[2026]; return { val: c[s.cat], year: s.cutoffYear, cat: s.cat }; };
  E.band = pct => { let b = C.bands[0]; C.bands.forEach(x => { if (pct >= x.min) b = x; }); return b; };

  /* ---------- finishing a test ---------- */
  E.saveAttempt = (h) => {
    const hist = E.history(); hist.push(h); E.set('history', hist);
    const seen = E.seen(); h.list.forEach(it => { seen[it.id] = (seen[it.id] || 0) + 1; }); E.set('seen', seen);
  };
  root.GP = E;
})(typeof window !== 'undefined' ? window : globalThis);
