# Build public/school-data/g2-math/lessons.json from the book's interactive-lessons file (2-الدروس-التفاعلية.md).
# Shown text comes from that file (digits); voices are the ids of 3-الصوت.md (packed by tools/curriculum-pack.mjs).
# One record per lesson د02–د22 (د01 keeps its own hand-built screen), plus the two exam banks.
# Usage (ingest venv): python tools/g2-math-lessons.py
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'المناهج', 'الصف الثاني', 'رياضيات', '2-الدروس-التفاعلية.md')
OUT = os.path.join(ROOT, 'public', 'school-data', 'g2-math', 'lessons.json')
AUDIO = os.path.join(ROOT, 'public', 'school-data', 'g2-math', 'audio')

text = open(SRC, encoding='utf-8').read()
voiced = {f[:-4] for f in os.listdir(AUDIO) if f.endswith('.mp3')} if os.path.isdir(AUDIO) else set()
AD = '٠١٢٣٤٥٦٧٨٩'
def num(s):  # Arabic-Indic or Latin digits -> int
    return int(''.join(str(AD.index(c)) if c in AD else c for c in s))
def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]
def L(id_, t):
    return {'id': id_ if id_ in voiced else None, 'text': t.strip()}
def cards_of(s):
    """«١٠٠٠ ✓ · ١٠٠ · ٩٠٠» -> [{text, right}] in the listed order (the voice order ب1, ب2, ب3)"""
    out = []
    for part in re.split(r'\s+·\s+', s.strip()):
        right = '✓' in part
        out.append({'text': part.replace('✓', '').strip(), 'right': right})
    return out
warn = []

def lesson(block, lid):
    lines = block.split('\n')
    name = lines[0].split('·', 1)[1].strip()
    role = re.search(r'\*\*الدور:\*\*\s*(.*?)\s*·', block)
    scene = re.search(r'\*\*المشهد:\*\*\s*(.*)', block)
    rec = {'id': lid, 'name': name, 'role': role.group(1) if role else '', 'scene': scene.group(1).strip() if scene else ''}
    # ---- predict
    pv = {}
    for ln in lines:
        m = re.match(r'\|\s*(' + lid + r'-توقع-(سؤال|ج1|ج2|حل))\s*\|(.*)', ln)
        if m: c = cells(ln); pv[m.group(2)] = (c[0], c[1], '✓' in (c[2] if len(c) > 2 else ''))
    rec['predict'] = {
        'q': L(*pv['سؤال'][:2]),
        'cards': [dict(L(pv[k][0], pv[k][1]), right=pv[k][2]) for k in ('ج1', 'ج2')],
        'solution': L(*pv['حل'][:2]),
    }
    # ---- discover (two rows)
    sec = lambda a, b: block.split(a, 1)[1].split(b, 1)[0] if a in block else ''
    disc = []
    for ln in sec('#### ٢. اكتشف', '#### ٣.').split('\n'):
        c = cells(ln) if ln.startswith('|') else []
        if len(c) >= 5 and c[0] in ('1', '2'):
            instr = re.search(r'`(ث-[^`]+)`', c[1])
            card = re.match(r'(.*)\(`([^`]+)`\)\s*$', c[4])
            disc.append({'instr': instr.group(1) if instr else None, 'act': c[2], 'result': c[3],
                         'card': L(card.group(2), card.group(1)) if card else L(None, c[4])})
    rec['discover'] = disc
    # ---- try
    t = sec('#### ٣. جرّب', '#### ٤.')
    m = re.search(r'\*\*(.+?):\*\*\s*`(ث-[^`]+)`\s*·\s*(.*)', t)
    r = re.search(r'سطر النتيجة \(`([^`]+)`\):\*\*\s*(.*)', t)
    rec['try'] = {'title': m.group(1) if m else '', 'instr': m.group(2) if m else None, 'desc': m.group(3).strip() if m else '',
                  'result': L(r.group(1), r.group(2)) if r else None}
    # ---- wrong-card replies (section 6) by question number, in order -> غلط1, غلط2
    replies = {}
    w = sec('**ردود البطاقات الغلط:**', '**التحدّي الاختياري')
    for ln in w.split('\n'):
        c = cells(ln) if ln.startswith('|') else []
        if len(c) == 3 and c[0] and c[0][0] in AD:
            replies.setdefault(num(c[0]), []).append((c[1], c[2]))
    # ---- challenge
    ch = []
    for ln in sec('#### ٤. تحدَّ', '#### ٥.').split('\n'):
        c = cells(ln) if ln.startswith('|') else []
        if len(c) >= 7 and c[0].isdigit():
            n = int(c[0]); qid = f'{lid}-تحد-س{n}'
            cs = cards_of(c[3])
            for i, cd in enumerate(cs): cd.update(L(f'{qid}-ب{i + 1}', cd['text']))
            wr = replies.get(n, [])
            k = 0
            for cd in cs:
                if cd['right']: continue
                hit = next((x for x in wr if x[0] == cd['text']), None)
                if hit:
                    k = [x[0] for x in wr].index(hit[0]) + 1
                    cd['reply'] = L(f'{qid}-غلط{k}', hit[1])
                else: warn.append(f'{qid}: no reply for card {cd["text"]}')
            ch.append({'qid': qid, 'form': c[1], 'q': L(qid + '-سؤال', c[2]), 'cards': cs,
                       'hint': L(qid + '-تلميح', c[5]), 'explain': L(qid + '-شرح', c[6]), 'note': L(qid + '-رد', c[4])})
    rec['challenge'] = ch
    # ---- recall
    rc = sec('#### ٥. تذكّر', '#### ٦.')
    sm = re.search(r'`ث-تذكر-جملة`:\s*(.*)', rc)
    chips = re.findall(r'«([^»]+)»', sm.group(1)) if sm else []
    mm = re.search(r'`ث-تذكر-ناقصة`:\s*(.*)\((.*)\)\s*$', rc, re.M)
    rec['recall'] = {
        'sentence': {'chips': chips, 'line': L(f'{lid}-تذكر-جملة', ' '.join(chips))},
        'missing': {'qid': f'{lid}-تذكر-ك1', 'q': L(f'{lid}-تذكر-ك1', mm.group(1).strip()) if mm else None,
                    'cards': [dict(cd, **L(f'{lid}-تذكر-ك1-ب{i + 1}', cd['text'])) for i, cd in enumerate(cards_of(mm.group(2)))] if mm else []},
    }
    # ---- optional challenge, review bank, family
    x = re.search(r'\*\*التحدّي الاختياري:\*\*\s*(.*)\((.*)\)\s*$', block, re.M)
    xe = re.search(r'\*\*التحدّي الاختياري:.*\n-\s*\*\*الشرح:\*\*\s*(.*)', block)
    rec['extra'] = None if not x else {
        'qid': f'{lid}-تحدي', 'q': L(f'{lid}-تحدي-سؤال', x.group(1).strip()),
        'cards': [dict(cd, **L(f'{lid}-تحدي-ب{i + 1}', cd['text'])) for i, cd in enumerate(cards_of(x.group(2)))],
        'explain': L(f'{lid}-تحدي-شرح', xe.group(1)) if xe else None}
    bank = []
    for ln in sec('**بنك المراجعة:**', '\n\n**').split('\n'):
        c = cells(ln) if ln.startswith('|') else []
        if len(c) == 3 and c[0].startswith(lid + '-م'):
            cs = cards_of(c[2])
            for i, cd in enumerate(cs): cd.update(L(f'{c[0]}-ب{i + 1}', cd['text']))
            bank.append({'qid': c[0], 'q': L(c[0] + '-سؤال', c[1]), 'cards': cs})
    rec['bank'] = bank
    f = re.search(r'\*\*مهمة الأسرة \(`([^`]+)`\):\*\*\s*(.*)', block)
    rec['family'] = L(f.group(1), f.group(2)) if f else None
    for k, v in (('predict', len(rec['predict']['cards']) == 2), ('discover', len(disc) == 2), ('challenge', len(ch) == 4), ('sentence', len(chips) >= 2)):
        if not v: warn.append(f'{lid}: {k} incomplete')
    return rec

parts = re.split(r'\n### (د\d\d) ', text)
lessons = []
for i in range(1, len(parts), 2):
    lid = parts[i]
    if lid == 'د01': continue
    block = (lid + ' ' + parts[i + 1]).split('\n## ')[0]
    lessons.append(lesson(block, lid))

exam = []
for ln in text.split('## بنوك الامتحان', 1)[1].split('\n'):
    c = cells(ln) if ln.startswith('|') else []
    if len(c) == 5 and c[0].startswith('امتحان-س'):
        cs = cards_of(c[4])
        for i, cd in enumerate(cs): cd.update(L(f'{c[0]}-ب{i + 1}', cd['text']))
        exam.append({'qid': c[0], 'lesson': c[1], 'form': c[2], 'q': L(c[0] + '-سؤال', c[3]), 'cards': cs})

data = {'book': 'g2-math', 'lessons': lessons, 'exam': exam}
with open(OUT, 'w', encoding='utf-8', newline=chr(10)) as fh:
    json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))
    fh.write(chr(10))
print(len(lessons), 'lessons,', len(exam), 'exam questions ->', OUT, os.path.getsize(OUT), 'bytes')
for w_ in warn: print('warn', w_)
