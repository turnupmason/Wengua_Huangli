"""阐微扫描本（Vision 切字识别）与电子本（B087 PDF 文字层）逐页逐字对齐，列出全部差异候选，并用旧 OCR（Windows，align.json 的 cols）作第二票。
用法：python3 -X utf8 -P -E vdiff.py <草稿目录S> <输出 json>
S 里要有：txt/B087-pdf.txt、align.json（旧 OCR）、vo/vocr.jsonl 与 vo/seg/（vseg.py + vocr.swift 输出）。
输出：pages（每页 Vision 文字、版心、对上的电子本区间）、diffs（sub 替换／ocr_only 扫描本多／e_only 电子本多；带字框，供 vmosaic.py 裁图核对）。"""
import json, re, sys, os, difflib, collections
from Foundation import NSString

S, OUT = sys.argv[1], sys.argv[2]
_t = {}
def t2s(c):
    if c not in _t:
        _t[c] = str(NSString.stringWithString_(c).stringByApplyingTransform_reverse_('Hant-Hans', False))
        if len(_t[c]) != 1:
            _t[c] = c
    return _t[c]
HAN = lambda c: '一' <= c <= '鿿'
GZ = set('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥')
SS = set('才印杀比食伤官劫枭财枭刃卩')  # 命例旁小字十神

# 电子本
raw = open(f'{S}/txt/B087-pdf.txt', encoding='utf8').read()
E = []; EP = []; cur = ''
for line in raw.splitlines():
    m = re.match(r'=== (p\d{3}) ===', line)
    if m:
        cur = m[1]; continue
    for ch in line:
        c = t2s(ch)
        if HAN(c):
            E.append(c); EP.append(cur)
E = ''.join(E)

# Vision 行图结果 → 每页字串＋字框
H, PAD = 72, 14
def tile_x(boxes):
    xs = []; x = PAD
    for (a, b, c, d) in boxes:
        hh, ww = d - b, c - a
        s = min(H / max(hh, 1), H / max(ww, 1))
        if max(hh, ww) < 30:
            s = 1.0
        w = max(1, int(ww * s)); xs.append((x, x + w)); x += w + PAD
    return xs, x
V = {}
for l in open(f'{S}/vo/vocr.jsonl', encoding='utf8'):
    d = json.loads(l)
    m = re.search(r'p(\d{3})_c(\d{2})_(\d+)\.png', d['img'])
    V[(int(m[1]), int(m[2]), int(m[3]))] = d['obs']
pages = {}
for n in range(1, 517):
    f = f'{S}/vo/seg/p{n:03d}.json'
    if not os.path.exists(f):
        continue
    O = []; B = []; banxin = ''
    cols = json.load(open(f))
    def coltext(col):
        return ''.join(o[4] for j in range(0, len(col['boxes']), 10) for o in V.get((n, col['col'], j // 10), []))
    bx_col = None
    for cand in (cols[:1] + cols[-1:]):
        if re.search(r'任注|滴天|天髓|髓|闡微|阐微|卷[一二三四]', coltext(cand)):
            bx_col = cand['col']; break
    for col in cols:
        k = col['col']
        for j in range(0, len(col['boxes']), 10):
            bx = col['boxes'][j:j + 10]
            xs, W = tile_x(bx)
            obs = sorted(V.get((n, k, j // 10), []), key=lambda o: o[0])
            for o in obs:
                txt = o[4].replace(' ', '')
                for q, ch in enumerate(txt):
                    c = t2s(ch)
                    if k == bx_col:
                        banxin += c; continue
                    if not HAN(c):
                        continue
                    px = (o[0] + o[2] * (q + 0.5) / max(len(txt), 1)) * W
                    ti = min(range(len(xs)), key=lambda i: abs((xs[i][0] + xs[i][1]) / 2 - px))
                    O.append(c); B.append(bx[ti])
    pages[n] = {'O': ''.join(O), 'B': B, 'banxin': banxin}

# 旧 OCR（Windows）每页
A = {r['page']: r for r in json.load(open(f'{S}/align.json', encoding='utf8'))['pages']}

# 逐页对齐：沿电子本顺序推进
res = []; diffs = []; ptr = 0; covered = [0] * len(E)
win_ok = {}; win_sub = {}
for n in range(51, 517):
    p = pages.get(n)
    if not p or len(p['O']) < 15:
        res.append({'page': n, 'len': len(p['O']) if p else 0}); continue
    O = p['O']
    def try_at(base):
        lo = max(0, base - 400); seg = E[lo:base + int(len(O) * 1.8) + 900]
        sm = difflib.SequenceMatcher(None, O, seg, autojunk=False)
        return lo, [x for x in sm.get_matching_blocks() if x.size >= 4]
    lo, bl = try_at(ptr)
    if (not bl or sum(x.size for x in bl) / len(O) < 0.3) and A.get(n, {}).get('e_start') is not None:
        lo, bl = try_at(A[n]['e_start'])
    if not bl or sum(x.size for x in bl) / len(O) < 0.3:
        res.append({'page': n, 'len': len(O), 'unaligned': True}); continue
    a0 = lo + bl[0].b; z0 = lo + bl[-1].b + bl[-1].size
    oa = bl[0].a; oz = bl[-1].a + bl[-1].size
    sub = difflib.SequenceMatcher(None, O[oa:oz], E[a0:z0], autojunk=False)
    m = 0
    for tag, i1, i2, j1, j2 in sub.get_opcodes():
        i1 += oa; i2 += oa; j1 += a0; j2 += a0
        if tag == 'equal':
            m += i2 - i1
            for t in range(j2 - j1):
                covered[j1 + t] = n
            continue
        os_, es = O[i1:i2], E[j1:j2]
        def gzr(s):
            return sum(c in GZ or c in SS for c in s) / max(len(s), 1)
        rec = {'scan': n, 'e_pos': j1, 'e_page': EP[min(j1, len(EP) - 1)], 'ocr': os_, 'e': es,
               'ctx': E[max(0, j1 - 8):j1] + '【' + es + '】' + E[j2:j2 + 8],
               'boxes': p['B'][i1:i2] if i2 > i1 else p['B'][max(i1 - 1, 0):i1 + 1]}
        if tag == 'replace' and len(os_) == len(es) and len(es) <= 3:
            rec['kind'] = 'sub'
        elif len(os_) >= 3 and len(os_) >= 2 * len(es) and gzr(os_) < 0.5:
            rec['kind'] = 'ocr_only'
        elif len(es) >= 3 and len(es) >= 2 * len(os_) and gzr(es) < 0.5:
            rec['kind'] = 'e_only'
        else:
            rec['kind'] = 'other'
        diffs.append(rec)
    res.append({'page': n, 'len': len(O), 'matched': m, 'ratio': round(m / len(O), 2), 'e_start': a0, 'e_end': z0,
                'e_pages': sorted(set(EP[a0:z0])), 'banxin': p['banxin']})
    ptr = z0
    # 旧 OCR 第二票
    w = A.get(n)
    if w and w.get('cols'):
        Ow = ''.join(w['cols'])
        sw = difflib.SequenceMatcher(None, Ow, E[a0 - 60:z0 + 60], autojunk=False)
        for tag, i1, i2, j1, j2 in sw.get_opcodes():
            if tag == 'equal':
                for t in range(j2 - j1):
                    win_ok[a0 - 60 + j1 + t] = 1
            elif tag == 'replace' and i2 - i1 == j2 - j1:
                for t in range(j2 - j1):
                    win_sub[a0 - 60 + j1 + t] = Ow[i1 + t]
for d in diffs:
    if d['kind'] == 'sub':
        v = []
        for t in range(len(d['e'])):
            q = d['e_pos'] + t
            v.append('W=E' if q in win_ok else ('W=' + win_sub[q]) if q in win_sub else 'W?')
        d['win'] = v
        # 两家 OCR 都读作同一个非电子本字 → 强讹；旧 OCR 读成电子本字 → 多半是 Vision 错
        d['vote'] = 'E错' if all(x == 'W=' + o for x, o in zip(v, d['ocr'])) else ('E对' if all(x == 'W=E' for x in v) else '待看')
# 未被任何扫描页覆盖的电子本连续段（≥8 字，非干支）
gaps = []; k = 0
body = EP.index('p002')
while k < len(E):
    if not covered[k] and k >= body:
        j = k
        while j < len(E) and not covered[j]:
            j += 1
        s = E[k:j]
        if j - k >= 8 and sum(c in GZ for c in s) / len(s) < 0.5:
            gaps.append({'e_pos': k, 'e_page': EP[k], 'len': j - k, 'text': s[:200]})
        k = j
    else:
        k += 1
json.dump({'pages': res, 'diffs': diffs, 'e_gaps': gaps}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False)
c = collections.Counter(d['kind'] for d in diffs)
print('pages', len(res), 'diffs', dict(c), 'sub votes', dict(collections.Counter(d.get('vote') for d in diffs if d['kind'] == 'sub')), 'e_gaps', len(gaps))
print('mean ratio', round(sum(r.get('ratio', 0) for r in res) / len(res), 3), 'unaligned', [r['page'] for r in res if r.get('unaligned')])
