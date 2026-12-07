import re, json, sys
sys.stdout.reconfigure(encoding="utf-8")
src, out = sys.argv[1], sys.argv[2]
GZ = re.compile(r'^- ([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])：(.*)$')
rows, month, pdf = [], '正月', None
for line in open(src, encoding='utf-8'):
    line = line.rstrip('\n')
    if line.startswith('## 要点'): break
    m = re.match(r'^## p(\d+)', line)
    if m: pdf = int(m.group(1)); continue
    m = re.match(r'^### (.+月)$', line)
    if m: month = m.group(1); continue
    if line.startswith('- （续）'):
        rows[-1]['text'] = rows[-1]['text'].replace('，〔续下页〕', '，' + line[len('- （续）'):]); continue
    m = GZ.match(line)
    if m and pdf and pdf <= 253:
        rows.append({'src': '选择·卷五·历学会通·中法选择部', 'month': month, 'day': m.group(1), 'pdf': pdf, 'text': m.group(2)})
for r in rows:
    t = re.sub(r'（[^）]*）\s*$', '', r['text'])  # drop trailing editorial note
    t = re.sub(r'（[^）]*）', '', t)
    t = re.sub(r'〔[^〕]*〕', lambda m: m.group(0).replace('，','、').replace('。','；'), t)
    notes = {}
    def grab(mm):
        return ''
    yi, buyi, mode = [], [], None
    for seg in re.split(r'[，。]', t):
        seg = seg.strip()
        if not seg: continue
        note = re.findall(r'〔注：([^〕]*)〕', seg)
        seg = re.sub(r'〔[^〕]*〕', '', seg).strip()
        if seg.startswith('不宜'): mode, seg = 'buyi', seg[2:]
        elif seg.startswith('宜'): mode, seg = 'yi', seg[1:]
        if not seg: continue
        (buyi if mode == 'buyi' else yi).append(seg)
        if note: notes[seg] = '；'.join(note)
    r['yi'], r['buyi'], r['notes'] = yi, buyi, notes
from collections import Counter
c = Counter(r['month'] for r in rows)
print(len(rows), dict(c))
for mo in c:
    days = [r['day'] for r in rows if r['month'] == mo]
    if len(set(days)) != 60 or len(days) != 60: print('BAD', mo, len(days), len(set(days)))
with open(out, 'w', encoding='utf-8') as f:
    for r in rows: f.write(json.dumps(r, ensure_ascii=False) + '\n')
