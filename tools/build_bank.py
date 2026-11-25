#!/usr/bin/env python3
"""Merge extracted metadata + answer keys into data/questions.js (the question bank).
Marks: tag (one-mark/two-marks) > pre-2003 numbering (Q1.x=1M, Q2.x=2M) > fixed paper layout of CSE 2010-2017.
Questions without a reliable mark value, descriptive questions and odd answer keys are excluded."""
import json, re, os, subprocess, collections, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = f'{ROOT}/data'
SUB = {1: {1:'Discrete Mathematics',2:'Discrete Mathematics',3:'Discrete Mathematics',4:'Discrete Mathematics',5:'Calculus',6:'Linear Algebra',7:'Probability',8:'General Aptitude',9:'General Aptitude',10:'General Aptitude',11:'General Aptitude'},
       2: {1:'Algorithms',2:'Compiler Design',3:'Programming & Data Structures',4:'Programming & Data Structures',5:'Programming & Data Structures',6:'Theory of Computation'},
       3: {1:'Computer Organization & Architecture',2:'Computer Networks',3:'Databases',4:'Digital Logic',5:'Operating System'}}

def parse_keys(txt):
    out = {}
    for ln in open(txt):
        if re.match(r'^\s*\d+\.\d+\.\d+\s', ln) and 'GATE' not in ln:
            parts = re.split(r'(?:(?<=\s)|^)(\d+\.\d+\.\d+)(?=\s|$)', ln.rstrip())
            for i in range(1, len(parts) - 1, 2): out[parts[i]] = parts[i+1].strip()
    return out

def num(s):
    m = re.match(r'(?:GA-)?0*(\d+)$', s); return int(m.group(1)) if m else None

def marks_of(x, ga):
    t = x['tags']
    if 'one-mark' in t: return 1, 'tag'
    if 'two-marks' in t: return 2, 'tag'
    m = re.fullmatch(r'([12])\.(\d+)', x['qno'])
    if m and x['year'] <= 2002: return int(m.group(1)), 'old-format'
    k = num(x['qno'])
    if x['exam'] == 'CSE' and 2010 <= x['year'] <= 2017 and k:
        if ga:
            k = k - 55 if k > 55 else k
            return (1 if k <= 5 else 2), 'paper-layout'
        return (1 if k <= 25 else 2), 'paper-layout'
    return None, None

def parse_answer(v, tags):
    if re.fullmatch(r'[A-D]', v):
        return ('MSQ' if 'multiple-selects' in tags else 'MCQ'), [v]
    if re.fullmatch(r'[A-D](;[A-D])+', v): return 'MSQ', v.split(';')
    rngs = []
    for part in v.split(';'):
        m = re.fullmatch(r'\s*(-?\d+(?:\.\d+)?)\s*(?::\s*(-?\d+(?:\.\d+)?))?\s*', part)
        if not m: return None, None
        lo = float(m.group(1)); hi = float(m.group(2)) if m.group(2) else lo
        rngs.append([min(lo, hi), max(lo, hi)])
    return 'NAT', rngs

DANGLING = re.compile(r'(above|previous|preceding|earlier|following)\s+(two\s+)?(question|part)s?\b|common data|linked answer|statement for linked|\bquestions?\s*(no\.?)?\s*\d+\s*(and|&|to|-)\s*\d+|data for (the )?questions', re.I)
def dangling_ids(txt):
    cur, buf, bad = None, collections.defaultdict(list), set()
    for ln in open(txt):
        m = re.match(r'^\s*(\d+\.\d+\.\d+)\s+.*GATE', ln)
        if m: cur = m.group(1)
        elif re.match(r'^\s*Answer Keys', ln): cur = None
        if cur: buf[cur].append(ln)
    for k, v in buf.items():
        if DANGLING.search(' '.join(v)): bad.add(k)
    return bad
bad = {n: dangling_ids(f'/tmp/gate{n}.txt') for n in (1, 2, 3)}
keys = {n: parse_keys(f'/tmp/gate{n}.txt') for n in (1, 2, 3)}
bank, stats = [], collections.Counter()
for n in (1, 2, 3):
    for x in json.load(open(f'{D}/g{n}_meta.json')):
        ch = int(x['id'].split('.')[0]); subj = SUB[n][ch]; ga = subj == 'General Aptitude'
        stats['total'] += 1
        if x['id'] in bad[n]: stats['skip_linked'] += 1; continue
        if 'descriptive' in x['tags']: stats['skip_descriptive'] += 1; continue
        typ, ans = parse_answer(keys[n].get(x['id'], ''), x['tags'])
        if not typ: stats['skip_key'] += 1; continue
        marks, src = marks_of(x, ga)
        if not marks: stats['skip_marks'] += 1; continue
        diff = 'easy' if 'easy' in x['tags'] else 'hard' if 'hard' in x['tags'] else 'normal'
        bank.append(dict(id=f"g{n}-{x['id']}", s=subj, t=x['topic'], y=x['year'], e=x['exam'], set=x['set'], q=x['qno'],
                         type=typ, m=marks, ms=src, a=ans, d=diff, img=x['img'], w=x['w'], h=x['h']))
used = {b['img'] for b in bank}
removed = 0
for f in os.listdir(f'{D}/img'):
    if f not in used: os.remove(f'{D}/img/{f}'); removed += 1
with open(f'{D}/questions.js', 'w') as f:
    f.write('window.GATE_BANK = ' + json.dumps(bank, separators=(',', ':')) + ';\n')
print(dict(stats), 'usable', len(bank), 'images removed', removed)
c = collections.Counter((b['s'], b['m']) for b in bank)
for s in sorted({k[0] for k in c}): print(s.ljust(38), '1M', c[(s,1)], '2M', c[(s,2)])
print('types', collections.Counter(b['type'] for b in bank), 'marks-src', collections.Counter(b['ms'] for b in bank))
