# B051《素问》总自检（S1、S2、S4、S5、S6 的机器核对，一次跑完）。不改任何入库文件（复跑生成脚本前先备份、跑完还原）。
# 用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B051-黄帝内经素问/selfcheck.py <黄帝内经·素问.docx> [对勘本 PDF]
import glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile
S = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(S, '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs/sources/data'); KB = os.path.join(ROOT, 'docs/knowledge/yunqi/B051')
BK = os.path.join(ROOT, 'docs/sources/books/B051')
PY = [sys.executable, '-X', 'utf8', '-P', '-E']
tmp = tempfile.mkdtemp(); paras = os.path.join(tmp, 'paras.tsv')
res = []; bad = 0
def rep(name, ok, info=''):
    global bad
    res.append(f"{'通过' if ok else '不合'}｜{name}｜{info}"); bad += (not ok)
def run(args):
    p = subprocess.run(PY + args, cwd=ROOT, capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr).strip().split('\n')[-1]
# S1 交付本
rc, out = run([os.path.join(S, 'extract_paras.py'), sys.argv[1], paras])
rep('S1 交付本 sha256／字节／段数', out == 'bytes 158626 sha256 c4ff98db203ecc7d46425c4a9a801f56fdfb2ae50562e59a7528daecf23dfed1 paras 553', out)
P = {}
for l in open(paras, encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
if len(sys.argv) > 2:
    h = hashlib.sha256(open(sys.argv[2], 'rb').read()).hexdigest()
    import pymupdf
    rep('S1 对勘本 sha256／页数', h == '3cc90a8169e3747723c064a00a1d35a510b5aea0c95b94e29d317abe9bcd3fca' and pymupdf.open(sys.argv[2]).page_count == 286,
        f'{h[:12]}… {os.path.getsize(sys.argv[2])} 字节')
# 篇目
pm = json.load(open(os.path.join(DATA, 'B051-pianmu.json'), encoding='utf8'))
rep('篇目 81 篇、24 卷、音释 75 段', [r['篇序'] for r in pm['rows']] == list(range(1, 82)) and {r['卷'] for r in pm['rows']} == set(range(1, 25)) and len(pm['yinshi']) == 75)
# S2 逐段覆盖：每段恰有一个「### 段 N」
heads = {}
for f in sorted(glob.glob(os.path.join(KB, '*.md'))):
    for m in re.finditer(r'^### 段 (\d+)', open(f, encoding='utf8').read(), re.M):
        heads.setdefault(int(m.group(1)), []).append(os.path.basename(f))
miss = [n for n in P if n not in heads]; dup = [n for n, v in heads.items() if len(v) > 1]; extra = [n for n in heads if n not in P]
rep('S2 逐段标题 553 段各一次', not miss and not dup and not extra, f'有 {len(heads)} 段；缺 {miss[:5]} 重 {dup[:5]} 多 {extra[:5]}')
kbmd = sorted(glob.glob(os.path.join(KB, '*.md')))
rc, out = run([os.path.join(S, 'k1_coverage.py'), paras, '1', '553'] + kbmd); rep('S2 逐句覆盖（每分句见于本段引句）', rc == 0, out)
# 对勘本逐页覆盖
if os.path.isdir(BK):
    pages = {}
    for f in sorted(glob.glob(os.path.join(BK, 'duikan-p*.md'))):
        t = open(f, encoding='utf8').read(); sec = t.split('## 二、')[0]
        for m in re.finditer(r'^\| *p?(\d+) *\| *([^|]*)\|', sec, re.M):
            pages.setdefault(int(m.group(1)), []).append((os.path.basename(f), m.group(2).strip()))
    pm_ = [n for n in range(1, 287) if n not in pages]; pd_ = [n for n, v in pages.items() if len(v) > 1]
    rep('S1/S6 对勘本逐页表 p1–p286 各一行', not pm_ and not pd_ and max(pages) == 286, f'{len(pages)} 页；缺 {pm_[:8]} 重 {pd_[:8]}')
    cn = dict(zip('〇一二三四五六七八九', '0123456789'))
    offs = []
    for n, v in pages.items():
        digs = re.sub(r'[（(].*', '', v[0][1])
        num = int(''.join(cn.get(c, c) for c in digs)) if re.fullmatch(r'[〇一二三四五六七八九0-9]+', ''.join(c for c in digs if c.strip())) else None
        if n >= 17 and num is not None and num != n + 228: offs.append((n, num))
    rep('S1 书页＝PDF 页＋228（p17–p286 读到页码的各页）', not offs, f'不合 {offs[:5]}')
# S6 未定字样
pat = re.compile(r'待核|待人工|照录待|商务本对勘另见|（照录）')
hits = [(os.path.basename(f), i) for f in kbmd + sorted(glob.glob(os.path.join(BK, '*.md'))) for i, l in enumerate(open(f, encoding='utf8'), 1) if pat.search(l)]
rep('S6 疑误无未定字样（待核／待人工／照录待／商务本对勘另见）', not hits, str(hits[:5]))
# S6 疑误表逐条有结论：知识库各「疑误」表末列须属下列结论类之一
KINDS = [('据商务本', r'据商务本'), ('据本书他处', r'据本书他处|据本书.{0,6}段|据本篇|据同段|据本段|据音释'), ('据他书', r'据他书|据《'), ('两说并存', r'两说并存|两说|两通'),
         ('照 docx', r'照 docx|同 docx|不改|不是讹|非讹|无误'), ('无从核定', r'无从核定')]
yw = {}; nores = []
for f in kbmd:
    intab = False
    for i, l in enumerate(open(f, encoding='utf8'), 1):
        if re.match(r'\*\*.*疑误', l): intab = True; continue
        if intab and l.startswith('|') and not re.match(r'\|\s*-', l) and not re.match(r'\|\s*段\s*\|', l):
            cell = [c for c in l.rstrip().rstrip('|').split('|')][-1]
            k = next((k for k, p in KINDS if re.search(p, cell)), None)
            if k: yw[k] = yw.get(k, 0) + 1
            else: nores.append(f'{os.path.basename(f)}:{i}')
        elif intab and l.strip() and not l.startswith('|'): intab = False
rep('S6 知识库疑误表逐条有结论（按结论类计数）', not nores, f"共 {sum(yw.values())} 条：" + '、'.join(f'{k} {v}' for k, v in yw.items()) + (f'；无结论类 {nores[:8]}' if nores else ''))
# S4 引用的机读表都存在、每份 json 有同名 txt 且是最新
refs = set(re.findall(r'B051-[a-z0-9-]+\.json', ''.join(open(f, encoding='utf8').read() for f in kbmd)))
nofile = sorted(r for r in refs if not os.path.exists(os.path.join(DATA, r))); rep('S4 知识库引用的机读表都存在', not nofile, str(nofile))
js = sorted(glob.glob(os.path.join(DATA, 'B051-*.json'))); t2 = os.path.join(tmp, 'txt'); os.makedirs(t2)
for j in js: shutil.copy(j, t2)
std = [os.path.join(t2, os.path.basename(j)) for j in js if not j.endswith('yunqi-60.json')]
subprocess.run(PY + [os.path.join(S, 'table_txt.py')] + std, capture_output=True)
subprocess.run(PY + [os.path.join(S, 'yunqi60_txt.py'), os.path.join(t2, 'B051-yunqi-60.json')], capture_output=True)
stale = [os.path.basename(j) for j in js if not os.path.exists(j[:-5] + '.txt') or open(j[:-5] + '.txt', 'rb').read() != open(os.path.join(t2, os.path.basename(j)[:-5] + '.txt'), 'rb').read()]
rep(f'S4 {len(js)} 份 json 各有同名 .txt 且与 json 一致', not stale, str(stale))
# S5 引句逐字
rc, out = run([os.path.join(S, 'check_quotes.py'), paras, KB, os.path.join(ROOT, 'docs/knowledge/yunqi/B051-素问运气.md')] + js); rep('S5 引句与表「原文」逐字见于 docx', rc == 0, out)
# S5 逐格：表格单元（原文列以外）是否见于本行原文——只统计，供人工看
tot = inrow = 0
for j in js:
    d = json.load(open(j, encoding='utf8'))
    for r in d.get('rows', []):
        o = r.get('原文'); o = ''.join(o) if isinstance(o, list) else (o or '')
        for c in d.get('columns', []):
            v = r.get(c)
            if isinstance(v, str) and re.search(r'[一-鿿]{2,}', v) and o:
                tot += 1; inrow += re.sub(r'[\s，。；：、「」（）]', '', v) in re.sub(r'[\s，。；：、「」（）]', '', o)
rep('S5 逐格统计（文字格见于本行原文的比例，非原文格为标签、推法、整理者列）', True, f'{inrow}/{tot} 格逐字见于本行原文')
# S5 运气推法与六十年表互核
rc, out = run([os.path.join(S, 'check_liuyuan_huashu.py')]); rep('S5 六元正纪年表、化数表推法与 yunqi-60 互核', rc == 0, out)
# S5 生成脚本复跑（各脚本内 assert：原文逐字、推法、与 yunqi-60 互核）；复跑结果须与入库 json 逐字节一致
bak = os.path.join(tmp, 'bak'); os.makedirs(bak)
allf = sorted(glob.glob(os.path.join(DATA, 'B051-*')))  # json 与 txt 一并备份
for j in allf: shutil.copy(j, bak)
try:
    for sc, extra in [('d1_juan9_13.py', []), ('d2_tables_juan14_18.py', [DATA]), ('d3_tables.py', []), ('d4_zhizhenyao_houjuan.py', []),
                      ('k2_wuchangzheng.py', []), ('k3_liuyuan.py', []), ('k4_yipian.py', [])]:
        before = {os.path.basename(j): open(j, 'rb').read() for j in js}
        rc, out = run([os.path.join(S, sc), paras] + extra)
        after = {os.path.basename(j): open(j, 'rb').read() for j in glob.glob(os.path.join(DATA, 'B051-*.json'))}
        diff = sorted(k for k in after if before.get(k) != after[k])
        rep(f'S5 复跑 {sc}（断言全过、输出与入库一致）', rc == 0 and not diff, (out if rc else '') + (f' 变动 {diff}' if diff else ''))
        for j in allf: shutil.copy(os.path.join(bak, os.path.basename(j)), j)
finally:
    for j in allf: shutil.copy(os.path.join(bak, os.path.basename(j)), j)
    for x in glob.glob(os.path.join(DATA, 'B051-*')):
        if not os.path.exists(os.path.join(bak, os.path.basename(x))): os.remove(x)
print('\n'.join(res)); print(f'共 {len(res)} 项，不合 {bad}')
shutil.rmtree(tmp); sys.exit(1 if bad else 0)
