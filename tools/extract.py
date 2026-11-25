#!/usr/bin/env python3
"""Extract GATE Overflow question images + metadata from a PDF.
usage: extract.py <pdf> <prefix> <out_dir> [first_page last_page]
Each question is cropped from the PDF (so math/figures stay intact), stitched across
page breaks, and saved as WebP. Metadata goes to <out_dir>/<prefix>_meta.json
"""
import sys, re, json, os, warnings
warnings.filterwarnings("ignore")
import fitz
from PIL import Image

pdf, prefix, out = sys.argv[1], sys.argv[2], sys.argv[3]
p0 = int(sys.argv[4]) if len(sys.argv) > 4 else 1
p1 = int(sys.argv[5]) if len(sys.argv) > 5 else None
ZOOM = 2.0
ID_RE = re.compile(r'^\d+\.\d+\.\d+$')
TAGLINE_RE = re.compile(r'^[a-z0-9&\-\._+]+(?:\s+[a-z0-9&\-\._+]+)*$')
os.makedirs(f'{out}/img', exist_ok=True)

doc = fitz.open(pdf)
p1 = p1 or len(doc)
questions, cur = [], None

def finish(q):
    segs = q['segs']
    if not segs: return
    ims = []
    for (img, y0, y1) in segs:
        if y1 - y0 < 3: continue
        ims.append(img.crop((0, int(y0*ZOOM), img.width, int(y1*ZOOM))))
    if not ims: return
    W = max(i.width for i in ims); H = sum(i.height for i in ims)
    canvas = Image.new('RGB', (W, H), 'white'); y = 0
    for i in ims: canvas.paste(i, (0, y)); y += i.height
    # trim bottom/right whitespace
    g = canvas.convert('L').point(lambda v: 255 if v > 245 else 0, '1').convert('L')
    bbox = Image.eval(g, lambda v: 255 - v).getbbox()
    if bbox:
        canvas = canvas.crop((0, 0, min(W, bbox[2] + 12), min(H, bbox[3] + 6)))
    fn = f"{prefix}-{q['id']}.webp"
    canvas.save(f'{out}/img/{fn}', 'WEBP', quality=82, method=4)
    q['img'] = fn; q['h'] = canvas.height; q['w'] = canvas.width
    del q['segs']; questions.append(q)

for pn in range(p0 - 1, p1):
    page = doc[pn]
    pix = page.get_pixmap(matrix=fitz.Matrix(ZOOM, ZOOM), alpha=False)
    img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    PH = page.rect.height
    # erase the QR code images (exactly 93x93 px, ~35pt squares) so they never cover text
    for ii in page.get_image_info():
        b = ii['bbox']
        if ii['width'] == 93 and ii['height'] == 93 and abs((b[2]-b[0]) - 34.9) < 1.5:
            img.paste((255,255,255), (int(b[0]*ZOOM), int(b[1]*ZOOM)-1, int(b[2]*ZOOM)+2, int(b[3]*ZOOM)+1))
    lines = []
    for b in page.get_text('dict')['blocks']:
        if b['type'] != 0: continue
        for ln in b['lines']:
            t = ''.join(s['text'] for s in ln['spans']).strip()
            if t: lines.append((ln['bbox'], t))
    lines.sort(key=lambda l: (l[0][1], l[0][0]))
    ids = [(bb, t) for bb, t in lines if ID_RE.match(t) and bb[0] < 75]
    events = []
    for ib, it in ids:
        for bb, t in lines:
            if bb[0] >= ib[2] - 1 and abs(bb[1] - ib[1]) < 6 and 'GATE' in t and t != it:
                topic, _, rest = t.partition(': GATE')
                ym = re.search(r'(19|20)\d{2}', rest)
                qm = re.search(r'Question:\s*(.+)$|(GA-\d+)|Q\.\s*(\S+)', t)
                em = re.match(r'\s*([A-Za-z&]+)', rest) or re.match(r'\s*\d{4}\s+([A-Za-z&]+)', rest)
                exam = em.group(1) if em else '?'
                if rest[:4].isdigit() or rest[:1].isdigit():
                    m2 = re.search(r'\d{4}\s+([A-Za-z&]+)', rest); exam = m2.group(1) if m2 else exam
                sm = re.search(r'Set\s*(\d+)', t)
                hdr = dict(id=it, topic=topic.strip(), exam=exam, year=int(ym.group(0)) if ym else 0,
                           set=int(sm.group(1)) if sm else None,
                           qno=next((g for g in (qm.groups() if qm else ()) if g), ''), ga=('GA' in t))
                events.append(('H', bb, hdr, it)); break
    # tag lines that start with a gate-style token (independent of the Answer key button position)
    for bb, t in lines:
        if bb[0] < 70 and TAGLINE_RE.match(t) and re.match(r'^(gate[a-z0-9]*[-\d]|general-aptitude)', t):
            events.append(('T', bb, t, None))
    # tag lines: the (possibly wrapped) lowercase tag line(s) just above each "Answer key" button
    for k, (bb, t) in enumerate(lines):
        if t.startswith('Answer key'):
            chain = []; j = k - 1; top = bb[1]
            while j >= 0 and len(chain) < 3:
                pb, pt = lines[j]
                if bb[1] - pb[3] < 45 and pb[0] < 70 and TAGLINE_RE.match(pt) and top - pb[3] < 16:
                    chain.append((pb, pt)); top = pb[1]; j -= 1
                else: break
            if chain:
                events.append(('T', (0, chain[-1][0][1], 0, chain[0][0][3]), ' '.join(t2 for _, t2 in reversed(chain)), None))
            else:
                events.append(('T', bb, '', None))
    events.sort(key=lambda e: e[1][1])
    pos = 40.0  # where content of an already-open question continues on this page
    for kind, bb, x, qid in events:
        if kind == 'H':
            if cur:  # previous question ended without a tag line
                cur['segs'].append((img, pos, bb[1] - 8)); finish(cur)
            cur = dict(x, page=pn + 1, tags=[], segs=[])
            pos = bb[3] + 8
        else:
            if cur:
                cur['segs'].append((img, pos, bb[1] - 1))
                cur['tags'] = x.split()[1:]
                finish(cur); cur = None
            pos = bb[3]
    if cur:
        cur['segs'].append((img, pos, min(PH, 800)))
        pos = 40.0
    if (pn + 1) % 25 == 0: print(prefix, 'page', pn + 1, 'questions', len(questions), flush=True)
if cur: finish(cur)
json.dump(questions, open(f'{out}/{prefix}_meta.json', 'w'))
print(prefix, 'DONE', len(questions), 'questions')
