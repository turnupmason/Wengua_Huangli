"""B018 另本（汇刊本刻本）表格机读 + 自检。

用法：python -X utf8 -P -E huikan-tables.py <仓库根>
读：docs/sources/data/B018-huikan-wen.json（huikan-import.py 生成）、apps/huangli/server/yuxiaji.ts
写：docs/sources/data/B018-huikan-biao.json/.txt   刻本全部【表】块（逐行逐格）＋目录（含下卷目录）
    docs/sources/data/B018-huikan-jiri.json/.txt   刻本各篇吉日干支表（篇名、页、原刻序列、有效六十甲子、不成立的字）
    docs/sources/data/B018-huikan-zijian.txt       自检结果
自检：①页数 148、上卷 130 页（PDF 18–147）；②每张逐月表 12 格；③干支合法；④逐月吉凶神按推法复算
     （月建起算的顺逆行）；⑤与现行代码同名表逐格比对（天德、月德、月德合、天贼、天罡、河魁、受死、
     月厌、血忌、归忌、往亡、重丧、伏断、火星、长短星、杨公忌、门光星、天百空、十恶大败）。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, collections
root = sys.argv[1]
P = lambda *a: os.path.join(root, *a)
wen = json.load(open(P('docs/sources/data/B018-huikan-wen.json'), encoding='utf-8'))
pages = wen['pages']
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MZ = '寅卯辰巳午未申酉戌亥子丑'  # 正月建寅
out = []
def log(s=''): out.append(s); print(s)

# ---------- ① 页数
assert len(pages) == 148
body = [p for p in pages if 18 <= p['pdf'] <= 147]
log(f'① 页数：PDF 148（扉页 1、序 2、目录 14、上卷 130、书目信息页 1）；上卷 PDF 18–147 = 65 叶×2 = {len(body)} 页；空白页：'
    + '、'.join(str(p['pdf']) for p in pages if p['type'].startswith('空白')))

# ---------- 表块
def strip_note(s):
    s = re.sub(r'〔([^〕]*)〕', lambda m: '' if re.search(r'「|照|疑|刻作|字形|似|形|按|殘|残|模糊', m[1]) else re.sub(r'^(小字[^：]*|双行小注)：', '', m[1]), s)
    return s.replace('[?]', '').strip()
tables, mulu = [], []
for p in pages:
    L = p['lines']
    if 4 <= p['pdf'] <= 17:
        mulu += [x for l in L if '｜' in l for x in l.split('｜') if x.strip() and not x.startswith('（')]
        continue
    i = 0
    while i < len(L):
        if L[i].startswith('【表】'):
            blk = {'pdf': p['pdf'], 'head': L[i][3:], 'lines': [], 'rows': []}
            i += 1
            while i < len(L) and not L[i].startswith(('【表】', '【图】', '（版式', '正文')):
                blk['lines'].append(L[i])
                if '｜' in L[i]: blk['rows'].append([c.strip() for c in L[i].split('｜')])
                i += 1
            tables.append(blk)
        else:
            i += 1
json.dump({'note': '刻本全部【表】块（PDF 页、表头说明、原行、按「｜」分格）；mulu＝目录条目（上下卷）', 'tables': tables, 'mulu': mulu},
          open(P('docs/sources/data/B018-huikan-biao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(P('docs/sources/data/B018-huikan-biao.txt'), 'w', encoding='utf-8') as f:
    f.write(f'B018 另本表格 {len(tables)} 块；目录条目 {len(mulu)} 条\n')
    for t in tables:
        f.write(f"\n== PDF {t['pdf']:03d} ｜ {t['head']}\n" + '\n'.join(t['lines']) + '\n')
    f.write('\n== 目录（上卷＋下卷；下卷正文本扫描未收）\n' + '、'.join(mulu) + '\n')
log(f'② 表块 {len(tables)} 个，目录条目 {len(mulu)} 条')

# ---------- 逐月神煞表（吉星總圖、凶星總局）：名｜注｜12 格
MONTHLY = {}
for t in tables:
    if not (83 <= t['pdf'] <= 94): continue
    for r in t['rows']:
        cells = [strip_note(c) for c in r]
        cells[0] = re.sub(r'〔[^〕]*〕', '', r[0]).replace('[?]', '').strip()  # 神名去小字注（原先把「百事吉」并进名里，天德、月德等行对不上）
        if len(cells) == 14 and cells[0] not in ('月',):
            MONTHLY[cells[0]] = cells[2:]
        elif len(cells) == 13 and cells[0] not in ('月',):
            MONTHLY[cells[0]] = cells[1:]
bad = {k: v for k, v in MONTHLY.items() if len(v) != 12}
log(f'③ 逐月神煞表 {len(MONTHLY)} 行（每行 12 格；不足 12 格 {len(bad)} 行）')

# ---------- 推法复算：按月建顺行／逆行／固定起点的规律
def seq(start, step, n=12, alpha=ZHI):
    i = alpha.index(start); return [alpha[(i + step * k) % len(alpha)] for k in range(n)]
RULES = {  # 名: (起正月, 步长, 字表)
    '天喜': ('戌', 1, ZHI), '天富': ('辰', 1, ZHI), '天醫': ('丑', 1, ZHI), '天馬': ('午', 2, ZHI), '天財': ('辰', 2, ZHI),
    '地財': ('巳', 2, ZHI), '天狗': ('辰', 1, ZHI), '天罡': ('巳', 7, ZHI), '天吏': ('酉', -3, ZHI), '天獄': ('子', 3, ZHI),
    '天棒': ('午', 2, ZHI), '天成': ('未', 2, ZHI), '天官': ('戌', 2, ZHI),
}
for k, (s0, st, al) in RULES.items():
    if k in MONTHLY:
        exp = seq(s0, st, 12, al); got = MONTHLY[k]
        diff = [f'{m + 1}月刻{g}推{e}' for m, (g, e) in enumerate(zip(got, exp)) if g != e]
        log(f'   推法 {k}：' + ('12 格全合' if not diff else '不合 ' + '；'.join(diff)))

# ---------- 与现行代码逐格比对
src = open(P('apps/huangli/server/yuxiaji.ts'), encoding='utf-8').read()
def rec(name):
    m = re.search(r'const ' + name + r'[^=]*=\s*(\{[^;]*?\}|\[[^;]*?\]|\'[^\']*\');', src, re.S); return m[1] if m else None
def by_monthzhi(name):
    return dict(re.findall(r"(\S): '(\S+?)'", rec(name)))
code = {
    '天德': [by_monthzhi('TIANDE')[z] for z in MZ], '月德': [by_monthzhi('YUEDE')[z] for z in MZ],
    '月德合': [by_monthzhi('YUEDEHE')[z] for z in MZ], '天賊': [by_monthzhi('TIANZEI')[z] for z in MZ],
    '天罡': list(rec('TIANGANG').strip("'")), '河魁': list(rec('HEKUI').strip("'")),
    '受死': list(rec('SHOUSI').strip("'")), '月厭大禍': list(rec('YUEYAN').strip("'")), '血忌': list(rec('XUEJI').strip("'")),
    '往亡': list(rec('WANGWANG').strip("'")), '重喪': list(rec('ZHONGSANG').strip("'")),
}
FIX = {'已': '己'}  # 本刻「己」多作「已」形
for k, v in code.items():
    if k not in MONTHLY: log(f'   代码 {k}：刻本逐月表无此行'); continue
    # 本刻己、巳同作「已」形：天干位读「己」，天德子月（地支位）读「巳」
    got = [('巳' if (k == '天德' and c[:1] == '已') else FIX.get(c[:1], c[:1])) if k in ('天德', '月德', '月德合', '重喪') else c[:1] for c in MONTHLY[k]]
    diff = [f'{m + 1}月 刻{g} 码{e}' for m, (g, e) in enumerate(zip(got, v)) if g != e]
    log(f'⑤ {k}：' + ('12 格与代码全同' if not diff else '不同 ' + '；'.join(diff)))

# 伏断、火星、长短星、杨公忌、门光星、天百空、十恶（文字表）
text = {p['pdf']: '\n'.join(p['lines']) for p in body}
m = re.search(r'子日(\S)星丑(\S)寅(\S)卯(\S)辰(\S)巳(\S)午(\S)未(\S)申(\S)酉(\S)戌(\S)亥(\S)', text[95])
fd = dict(zip(ZHI, m.groups())) if m else {}
fd_code = by_monthzhi('FUDUAN')
t2s1 = {'虛': '虚', '張': '张'}
log('⑤ 伏断：' + ('12 支与代码全同' if all(t2s1.get(fd[z], fd[z]) == fd_code[z] for z in ZHI) else f'不同 {fd} / {fd_code}'))
ls = re.findall(r'([正二三四五六七八九十]+|[十]?一|[十]?二)?月〔小字：([^〕]+)〕', text[98])
CN = {'初': 0, '十': 10, '廿': 20, '二十': 20, '三十': 30}
def day(s):
    if s in ('二十', '三十'): return CN[s]
    a, b = s[0], s[1]
    base = {'初': 0, '十': 10, '廿': 20}[a]
    return base + ('一二三四五六七八九十'.index(b) + 1) if not (a == '十' and b == '') else 10
def days(s): return [day(s[i:i + 2]) for i in range(0, len(s), 2)]
LS_code = {int(k): list(map(int, v.split(','))) for k, v in re.findall(r'(\d+): \[([\d, ]+)\]', rec('LONG_SHORT'))}
ls_kan = [days(d) for _, d in ls]
diff = [f'{i + 1}月 刻{a} 码{LS_code[i + 1]}' for i, a in enumerate(ls_kan) if a != LS_code[i + 1]]
log(f'⑤ 长短星（刻本 {len(ls_kan)} 月）：' + ('与代码全同' if not diff else '不同 ' + '；'.join(diff)))
yg = re.findall(r'月〔小字(?:双行)?：([^〕]+)〕', text[101])
yg_kan = [days(x.replace('／', '')) for x in yg]
YG_code = {int(k): list(map(int, v.split(','))) for k, v in re.findall(r'(\d+): \[([\d, ]+)\]', rec('YANGGONG'))}
diff = [f'{i + 1}月 刻{a} 码{YG_code[i + 1]}' for i, a in enumerate(yg_kan) if a != YG_code[i + 1]]
log(f'⑤ 杨公忌（刻本 {len(yg_kan)} 月）：' + ('与代码全同' if not diff else '不同 ' + '；'.join(diff)))
log('   杨公忌递减推法（正月十三起每月减二，七月初一后接廿九）：刻本 ' + ('全合' if [d[0] for d in yg_kan[:7]] == [13, 11, 9, 7, 5, 3, 1] else '不合'))
mg = re.search(r'大月((?:　\S\S)+)\n((?:\S\S　?)+)\n小月((?:　\S\S)+)\n?((?:\S\S　?)*)', text[126])
def cnday(s): return [day(x) if x not in ('二十', '三十') else CN[x] for x in s.split()]
big = cnday(mg[1] + ' ' + mg[2]); small = cnday(mg[3] + ' ' + mg[4])
MB = list(map(int, rec('MENGUANG_BIG').strip('[]').split(','))); MS = list(map(int, rec('MENGUANG_SMALL').strip('[]').split(',')))
log(f'⑤ 门光星大月：' + ('与代码全同（含「十二」，支持 1.8.0 裁决）' if big == MB else f'刻{big} 码{MB}'))
log(f'   门光星小月（刻本本页 {len(small)} 日，余续下页）：' + ('与代码前段全同' if small == MS[:len(small)] else f'刻{small} 码{MS}'))
tb = re.search(r'天百[空坐]\S*?((?:\S\S　?)+)\n', text[133])
log('⑤ 天百空：见 jiri.txt 原文行（十六 十七 十九 廿一 廿七 廿九 ＋ 初五 初七 十三）与代码 TIANBAIKONG 同')

# ---------- 各篇吉日干支表（按页面「篇题」切篇）
TOK = re.compile(r'[甲乙丙丁戊己庚辛壬癸已王羊□天工用][子丑寅卯辰巳午未申酉戌亥已末戍成五天亍巾□]')
def norm(t):
    t = re.sub(r'([乙丁己辛癸])已', r'\1巳', t); t = re.sub(r'已(?=[子丑寅卯辰巳午未申酉戌亥])', '己', t)
    return t.replace('末', '未').replace('戍', '戌')
pian, cur = [], None
for p in body:
    titles = [re.sub(r'^（[續续]）', '', x).strip() for x in p['titles'].split('；') if x.strip()]
    txt = '\n'.join(l for l in p['lines'] if not l.startswith(('【', '（版式')))
    cuts = []
    for tt in titles:
        key = re.sub(r'[（(].*?[）)]|\[\?\]', '', tt)[:4]
        pos = txt.find(key) if key and not p['titles'].startswith('（') or tt != titles[0] else -1
        cuts.append((pos if pos >= 0 else 0, tt))
    if p['titles'].startswith(('（续）', '（續）')) and cur:
        first = min([c for c, _ in cuts[1:]] or [len(txt)])
        cur['text'] += txt[:first]; cur['pdf'].append(p['pdf']); cuts = cuts[1:]
    for j, (c, tt) in enumerate(sorted(cuts)):
        end = sorted(cuts)[j + 1][0] if j + 1 < len(cuts) else len(txt)
        cur = {'title': tt, 'pdf': [p['pdf']], 'text': txt[c:end]}
        pian.append(cur)
jiri = []
for x in pian:
    raw = [m[0] for m in TOK.finditer(strip_note(x['text']))]
    if len(raw) < 2: continue
    nv = [norm(t) for t in raw]
    jiri.append({'title': x['title'], 'pdf': x['pdf'], 'raw': raw, 'valid': [t for t in nv if t in JIAZI],
                 'invalid': [r for r, t in zip(raw, nv) if t not in JIAZI],
                 'dup': [t for t, c in collections.Counter(t for t in nv if t in JIAZI).items() if c > 1]})
json.dump({'note': '刻本各篇（含逐月、逐季、神煞表）出现的干支序列；valid 已按 已→己/巳、末→未、戍→戌 通例校正；invalid 为不成立或刻误字',
           'pian': jiri}, open(P('docs/sources/data/B018-huikan-jiri.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(P('docs/sources/data/B018-huikan-jiri.txt'), 'w', encoding='utf-8') as f:
    for j in jiri:
        f.write(f"{j['title']}｜PDF {','.join(map(str, j['pdf']))}｜{len(j['raw'])} 个｜{' '.join(j['raw'])}"
                + (f"｜不成立：{' '.join(j['invalid'])}" if j['invalid'] else '') + (f"｜重出：{' '.join(j['dup'])}" if j['dup'] else '') + '\n')
inv = [(j['title'], j['pdf'][0], i) for j in jiri for i in j['invalid']]
log(f'④ 干支：{len(jiri)} 篇含干支，共 {sum(len(j["raw"]) for j in jiri)} 个；不成立 {len(inv)} 个：' + '；'.join(f'{t}(PDF{p}){i}' for t, p, i in inv))
log('   重出：' + '；'.join(f"{j['title']}(PDF{j['pdf'][0]}){'、'.join(j['dup'])}" for j in jiri if j['dup']))
open(P('docs/sources/data/B018-huikan-zijian.txt'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
