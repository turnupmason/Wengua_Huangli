"""B018 另本（汇刊本刻本）↔ 整理本（docx）↔ 现行代码 对勘脚本。

用法：python -X utf8 -P -E huikan-duikan.py <仓库根> <玉匣记.docx>
读：docs/sources/data/B018-huikan-wen.json（刻本逐页录文，huikan-import.py 生成）
    sources/text/yuxiaji.wikisource-r2637999.wiki（维基繁体，与 docx 同本，只用来造繁→简对照）
    apps/huangli/server/yuxiaji.ts（现行代码）
写：docs/sources/data/B018-huikan-yiwen.json/.txt  刻本 ↔ 整理本 全文异文（按刻本页、docx 段）
    docs/sources/data/B018-huikan-ganzhi.json/.txt 代码每个 ganzhiList ↔ 刻本 干支表
    docs/sources/data/B018-huikan-yinwen.json/.txt 代码引文逐分句 ↔ 刻本
方法：
 1. 维基本与 docx 逐字等长（39 046 字），逐位配对得繁→简字表；刻本录文按此表转简，再并异体（眞→真等）。
 2. 刻本（上卷正文 PDF 18–147）与 docx 段 154–1298 用 difflib 逐字对齐，非 equal 段即异文。
 3. 干支：刻本与代码都按 ganzhiList 的通用校正（阴干后已→巳、已→己、末→未、戍→戌）取有效六十甲子；
    代码另有裁决校正（壬成、乙己、王午、乙辰），单列。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, zipfile, difflib, collections
root, docx = sys.argv[1], sys.argv[2]
P = lambda *a: os.path.join(root, *a)
H = lambda s: ''.join(c for c in s if '一' <= c <= '鿿' or c == '□')
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]

# ---------- docx 段
x = zipfile.ZipFile(docx).read('word/document.xml').decode()
paras = [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S)]
assert len(paras) == 2040, len(paras)

# ---------- 繁→简（维基 ↔ docx 逐位）
w = open(P('sources/text/yuxiaji.wikisource-r2637999.wiki'), encoding='utf-8').read()
wh, dh = H(w[w.index('== 前言 =='):]), H(''.join(paras[139:]))
assert len(wh) == len(dh), (len(wh), len(dh))
cnt = collections.defaultdict(collections.Counter)
for a, b in zip(wh, dh):
    if a != b: cnt[a][b] += 1
T2S = {a: c.most_common(1)[0][0] for a, c in cnt.items()}
# 刻本异体、维基里没有的繁体（手工补，只为对齐，不算异文）
T2S.update({k: v for k, v in zip('眞竈牀粧煞寃鍼葢敎爲僞冦啟㕘陞囘迴兎猪貍墻凣糓穀愽臯綵塲吿衆嵗歳甞箇覩隂陽厯曆',
                                   '真灶床妆煞冤针盖教为伪寇启参升回回兔猪狸墙凡谷谷博皋彩场告众岁岁尝个睹阴阳历历')})
for k in '並傷動參員問啞喪場塲執報墳壞壽奪婦孫學寧實寶將專對屬師帳帶庫廁廚廢張強歸後從應戶擇擊敗數斷於時曆書會東條棟業楊樂機橫歲殺氣決沒滅滿災無煙爭獄獨產畢當盜禍祿禮種稱穀窮節築類紀納終結絕絡經總織繩續義習職聾興舊蓋藥處虛號蟲蠶補見規記訟設許詞論諸證議讀豎豬財貢販貴買賊賢車軍載輪農進運遠還邊鄉醫醬針錢長門閉開閏間陰陽隨雜雞離難靈順須頭題顯風飛養餘馬驚魘黃點齊齋龍':
    T2S.setdefault(k, k)  # 维基里若没有就留原字（下面 fold 会再兜底）
FOLD = {'鬭': '斗', '鬥': '斗', '粱': '梁', '箇': '个', '叚': '假', '旹': '时'}
def t2s(s): return ''.join(FOLD.get(T2S.get(c, c), T2S.get(c, c)) for c in s)

# ---------- 刻本正文（清洗录文里的说明）
wen = json.load(open(P('docs/sources/data/B018-huikan-wen.json'), encoding='utf-8'))
NOTE = re.compile(r'「|照刻|照形|疑|刻作|字形|每格|先右|似|按序|按理|残|殘|模糊|不清|看不|墨')
def clean(line):
    if line.startswith(('【表】', '【图】', '（版式', '(版式')): return ''
    line = re.sub(r'〔([^〕]*)〕', lambda m: '' if NOTE.search(m[1]) else re.sub(r'^(小字[^：]*|双行小注|雙行小注)：', '', m[1]), line)
    line = re.sub(r'（[^）]*）', '', line).replace('[?]', '')
    return line
kan_chars, kan_page = [], []
for p in wen['pages']:
    if not (18 <= p['pdf'] <= 147): continue
    for l in p['lines']:
        for c in H(t2s(clean(l))):
            kan_chars.append(c); kan_page.append(p['pdf'])
kan = ''.join(kan_chars)

# ---------- 刻本 ↔ docx 段 154–1298 对齐
d_chars, d_para = [], []
for i in range(153, 1298):
    for c in H(paras[i]): d_chars.append(c); d_para.append(i + 1)
dz = ''.join(d_chars)
sm = difflib.SequenceMatcher(None, kan, dz, autojunk=False)
ops = sm.get_opcodes()
diffs = []
GZDIG = set(GAN + ZHI + '已末戍成王一二三四五六七八九十廿卅初正')
for op, a1, a2, b1, b2 in ops:
    if op == 'equal': continue
    kp = sorted(set(kan_page[a1:a2] or [kan_page[min(a1, len(kan_page) - 1)]]))
    dp = sorted(set(d_para[b1:b2] or [d_para[min(b1, len(d_para) - 1)]]))
    k, d = kan[a1:a2], dz[b1:b2]
    diffs.append({'op': op, 'kan_pdf': kp, 'docx_duan': dp, 'kan': k, 'docx': d,
                  'ctx_kan': kan[max(0, a1 - 6):a1] + '【' + k + '】' + kan[a2:a2 + 6],
                  'ctx_docx': dz[max(0, b1 - 6):b1] + '【' + d + '】' + dz[b2:b2 + 6],
                  'gz': bool(set(k + d) & GZDIG)})
eq = sum(a2 - a1 for op, a1, a2, b1, b2 in ops if op == 'equal')
json.dump({'note': '刻本（上卷 PDF 18–147，转简、并异体）↔ docx 段 154–1298 逐字对齐的全部非一致段；gz=涉及干支或数字',
           'kan_len': len(kan), 'docx_len': len(dz), 'equal': eq, 'diffs': diffs},
          open(P('docs/sources/data/B018-huikan-yiwen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
with open(P('docs/sources/data/B018-huikan-yiwen.txt'), 'w', encoding='utf-8') as f:
    f.write(f'刻本 {len(kan)} 字 ↔ docx {len(dz)} 字；逐字相同 {eq}；异文 {len(diffs)} 处（* 涉及干支或数字）\n')
    for x_ in diffs:
        f.write(f"{'*' if x_['gz'] else ' '} {x_['op']:7} 刻本PDF{','.join(map(str, x_['kan_pdf']))} 段{x_['docx_duan'][0]}{'-' + str(x_['docx_duan'][-1]) if len(x_['docx_duan']) > 1 else ''}"
                f"｜刻本 {x_['ctx_kan']}｜docx {x_['ctx_docx']}\n")

# ---------- 干支
def norm_gz(s, verdict=False):
    s = re.sub(r'([乙丁己辛癸])已', r'\1巳', s)
    s = re.sub(r'已(?=[子丑寅卯辰巳午未申酉戌亥])', '己', s)
    s = s.replace('末', '未').replace('戍', '戌')
    if verdict:  # 代码的裁决校正
        s = s.replace('壬成', '壬戌').replace('乙己', '乙巳').replace('王午', '壬午').replace('乙辰', '乙丑')
    return s
TOK = re.compile(r'[甲乙丙丁戊己庚辛壬癸已王羊□天工用][子丑寅卯辰巳午未申酉戌亥已末戍成五天亍巾□]')
def toks(s): return [m[0] for m in TOK.finditer(s)]
def valid(t): return [x for x in t if x in JIAZI]

# 刻本干支流（保留页码；用未转简的录文，只去说明）
kt, kt_page = [], []
for p in wen['pages']:
    if not (18 <= p['pdf'] <= 147): continue
    for l in p['lines']:
        for t in toks(clean(l)):
            kt.append(t); kt_page.append(p['pdf'])
ktn = [norm_gz(t) for t in kt]

src = open(P('apps/huangli/server/yuxiaji.ts'), encoding='utf-8').read()
lines = src.splitlines()
def locate(ctn, rng=None):
    """在刻本干支流（可限定 PDF 页范围）里找代码干支串的位置，返回 (k1, k2, 命中数)。"""
    idx = [i for i in range(len(ktn)) if rng is None or rng[0] <= kt_page[i] <= rng[1]]
    sub = [ktn[i] for i in idx]
    best = difflib.SequenceMatcher(None, ctn, sub, autojunk=False).find_longest_match(0, len(ctn), 0, len(sub))
    if best.size < 2: return None
    lo = max(0, best.b - best.a - 3); hi = min(len(sub), best.b + (len(ctn) - best.a) + 3)
    mb = [b for b in difflib.SequenceMatcher(None, ctn, sub[lo:hi], autojunk=False).get_matching_blocks() if b.size]
    # 代码串首尾没对上的几项（如「壬成」），刻本窗口也向外各让同样项数
    b1 = max(0, lo + mb[0].b - mb[0].a); b2 = min(len(sub), lo + mb[-1].b + mb[-1].size + len(ctn) - mb[-1].a - mb[-1].size)
    return idx[b1], idx[b2 - 1] + 1, sum(b.size for b in mb)

raw_items = []
for m in re.finditer(r"ganzhiList\('([^']*)'\)", src):
    ln = src.count('\n', 0, m.start()) + 1
    raw = m[1]
    ctx = '\n'.join(lines[max(0, ln - 4):ln])
    name = re.findall(r"(?:const (\w+)|id: '(\w+)'|section: '([^']*)'|(\d+): ganzhiList|(\S{1,2}): ganzhiList)", ctx)
    label = ' '.join(next(v for v in g if v) for g in name[-3:]) if name else ''
    ct = toks(raw)
    if len(valid([norm_gz(t, True) for t in ct])) < 2: continue
    raw_items.append((ln, label, raw, ct, [norm_gz(t) for t in ct], locate([norm_gz(t) for t in ct])))
items = []
for j, (ln, label, raw, ct, ctn, loc) in enumerate(raw_items):
    # 短串易错位：与前后两条所在页相差过远时，限在邻条页范围内重找（逐月表、四季表）
    nb = [kt_page[r[5][0]] for r in raw_items if r[5] and r is not raw_items[j] and abs(r[0] - ln) <= 3]
    if loc and nb and len(ctn) <= 8 and not (min(nb) - 1 <= kt_page[loc[0]] <= max(nb) + 1) and max(nb) - min(nb) <= 3:
        loc = locate(ctn, (min(nb) - 1, max(nb) + 1)) or loc
    if not loc or loc[2] < len(ctn) / 2:
        items.append({'line': ln, 'label': label, 'code_raw': raw, 'status': '刻本未见（上卷无此表，当在下卷）'}); continue
    k1, k2, _ = loc
    s3 = difflib.SequenceMatcher(None, ctn, ktn[k1:k2], autojunk=False)
    seqdiff = [(op, ct[a1:a2], kt[k1 + b1:k1 + b2]) for op, a1, a2, b1, b2 in s3.get_opcodes() if op != 'equal']
    code_eff = set(valid([norm_gz(t, True) for t in ct]))
    kan_eff = set(valid(ktn[k1:k2]))
    items.append({'line': ln, 'label': label, 'code_raw': raw, 'kan_pdf': sorted(set(kt_page[k1:k2])),
                  'kan_raw': ' '.join(kt[k1:k2]), 'seq_diff': seqdiff,
                  'only_code': sorted(code_eff - kan_eff, key=JIAZI.index), 'only_kan': sorted(kan_eff - code_eff, key=JIAZI.index),
                  'status': '一致' if code_eff == kan_eff else '有效集不同'})
json.dump(items, open(P('docs/sources/data/B018-huikan-ganzhi.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(P('docs/sources/data/B018-huikan-ganzhi.txt'), 'w', encoding='utf-8') as f:
    c = collections.Counter(i['status'] for i in items)
    f.write(f'代码 ganzhiList {len(items)} 处：' + '，'.join(f'{k} {v}' for k, v in c.items()) + '\n')
    for i in items:
        f.write(f"\nL{i['line']} {i['label']}｜{i['status']}｜刻本 PDF {i.get('kan_pdf')}\n  代码：{i['code_raw']}\n  刻本：{i.get('kan_raw')}\n")
        for op, a, b in i.get('seq_diff', []): f.write(f"  · {op} 代码{''.join(a) or '—'} ↔ 刻本{''.join(b) or '—'}\n")
        if i.get('only_code') or i.get('only_kan'): f.write(f"  有效集：只在代码 {i['only_code']}；只在刻本 {i['only_kan']}\n")

# ---------- 代码引文逐分句
dmap = {}  # docx 位置 → 刻本位置（equal 段内逐位）
for op, a1, a2, b1, b2 in ops:
    if op == 'equal':
        for i in range(b2 - b1): dmap[b1 + i] = a1 + i
quotes = []
for m in re.finditer(r"'([^'\n]*[一-鿿][^'\n]*)'", src):
    s = m[1]
    if len(H(s)) < 6 or 'ganzhiList' in src[max(0, m.start() - 12):m.start()]: continue
    ln = src.count('\n', 0, m.start()) + 1
    for cl in re.split(r'[，。；：、！？「」『』（）()…,.;:]', s):
        h = H(cl)
        if len(h) < 4: continue
        if h in kan:
            st = '刻本有'; pg = kan_page[kan.index(h)]; kk = ''
        else:
            pos = dz.find(h)
            if pos >= 0:
                a = [dmap.get(pos + i) for i in range(len(h))]
                a = [v for v in a if v is not None]
                kk = kan[a[0]:a[-1] + 1] if a else ''
                pg = kan_page[a[0]] if a else None
                st = '整理本有、刻本异文' if a else '整理本有、刻本缺'
            else:
                st = '两本都无（代码自撰、校改或下卷）'; pg = None; kk = ''
        quotes.append({'line': ln, 'clause': cl, 'status': st, 'kan_pdf': pg, 'kan': kk})
json.dump(quotes, open(P('docs/sources/data/B018-huikan-yinwen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
with open(P('docs/sources/data/B018-huikan-yinwen.txt'), 'w', encoding='utf-8') as f:
    c = collections.Counter(q['status'] for q in quotes)
    f.write(f'代码引文分句 {len(quotes)} 个：' + '，'.join(f'{k} {v}' for k, v in c.items()) + '\n')
    for q in quotes:
        if q['status'] != '刻本有':
            f.write(f"L{q['line']}｜{q['status']}｜{q['clause']}｜刻本 PDF {q['kan_pdf']}：{q['kan']}\n")
print('刻本', len(kan), 'docx', len(dz), 'equal', eq, '异文', len(diffs), '其中干支数字', sum(d['gz'] for d in diffs))
print('ganzhiList', collections.Counter(i['status'] for i in items))
print('引文分句', collections.Counter(q['status'] for q in quotes))
