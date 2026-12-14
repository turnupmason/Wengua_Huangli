"""
B097《周公解梦》自检：逐条对原文（需要创始人交来的 docx，sha256 须与台账一致）。
  python -X utf8 -I docs/sources/scripts/B097-周公解梦/check.py <周公解梦.docx>
查：①原文每个七言段都在 JSON 里，按原顺序、一条不多一条不少（原句与 docx 逐字一致）；②条数＝段数＋全角空格数−门类名数；
③每条原句在它记的段号那一段里；④梦象＋（者）＋断语＝原句；⑤吉凶只取吉／凶／平；⑥JSON 与 build.py 重跑结果一致（拆分、吉凶可复现）；
⑦段号连续：门类名段＋条目段＝1…N 每段恰好一次，条目段的条数＝该段全角空格数＋1，段号不倒退；
  另数 document.xml 全部 <w:p>（含自闭合空段）：有字段＝N，空段只有文末 1 个（Word 文末段落标记），中间没有被跳过的段；
⑧人读版 .txt 与覆盖表 books/B097/fugai.md 与 txt.py 重算一致；
⑨白话表每个键都对得上某条断语（按 dream.ts 的 ZG_JIAO 校读、去开头「主」），义不明（ZG_UNCLEAR）独有的断语没有白话；
⑩疑误表：每条原句、段号、存疑字对得上 JSON，ZG_JIAO、ZG_UNCLEAR 每一句都有核定，结论只取五类；
⑪与 B086《解梦大全》同梦象互查（只比梦象，不比吉凶：两书立意不同，一说兆头、一说心理）；
⑫典籍频道全书逐条 docs/dianji/B097-表.md 的原句与吉凶＝JSON（988 条一条不少）。
dream.ts、B086 只读不改。
"""
import json, re, sys, zipfile
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build import OUT, build, paragraphs  # noqa: E402
import txt  # noqa: E402

paras = paragraphs(sys.argv[1])
d = json.loads(OUT.read_text(encoding='utf-8'))
es = d['entries']
segs = [s for p in paras for s in p.split('　') if not (len(p) == 6 and '　' not in p)]
heads = [p for p in paras if len(p) == 6 and '　' not in p]
spaces = sum(p.count('　') for p in paras)
bad = []
if [e['ju'] for e in es] != segs: bad.append('原句序列与原文不一致')
if len(es) != len(paras) + spaces - len(heads): bad.append(f'条数 {len(es)} ≠ {len(paras)}+{spaces}-{len(heads)}')
if d['check'] != {'paragraphs': len(paras), 'fullwidthSpaces': spaces, 'headings': len(heads)}: bad.append('check 字段与原文不符')
for e in es:
    if e['ju'] not in paras[e['line'] - 1].split('　'): bad.append(f"段号不对：{e['ju']}")
    if e['ju'] not in (e['xiang'] + e['duan'], e['xiang'] + '者' + e['duan']): bad.append(f"拆分不合：{e['ju']}")
    if e['jx'] not in ('吉', '凶', '平'): bad.append(f"吉凶取值：{e['ju']}")
_, again = build(paras)
if again != es: bad.append('JSON 不是 build.py 当前结果，请重跑 build.py')

# ⑦ 段号连续；另数全部 <w:p>，确认没有中间空段被 paragraphs() 跳过
xml = zipfile.ZipFile(sys.argv[1]).read('word/document.xml').decode('utf-8')
allp = [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', q)) for q in re.findall(r'<w:p\b[^>]*?(?:/>|>.*?</w:p>)', xml, re.S)]
empty = [i for i, t in enumerate(allp, 1) if not t.strip()]
if [t for t in allp if t.strip()] != paras or empty != [len(allp)]: bad.append(f'<w:p> 共 {len(allp)} 个、空段在 {empty}，与「有字段＋文末 1 空段」不合')
hl = [m['line'] for m in d['men'][1:]]
el = sorted({e['line'] for e in es})
if sorted(hl + el) != list(range(1, len(paras) + 1)): bad.append('门类名段＋条目段不是 1…N 各一次')
if [e['line'] for e in es] != sorted(e['line'] for e in es): bad.append('段号倒退')
for n in el:
    if sum(e['line'] == n for e in es) != paras[n - 1].count('　') + 1: bad.append(f'¶{n} 条数与全角空格不合')

# ⑧ 人读版与覆盖表
for pth, t in txt.outputs().items():
    if not pth.exists() or pth.read_text(encoding='utf-8') != t: bad.append(f'{pth.name} 不是 txt.py 当前结果，请重跑 txt.py')

# ⑨ 白话表（dream.ts 只读）
ts = (OUT.parents[3] / 'apps/huangli/src/domain/dream.ts').read_text(encoding='utf-8')
jiao = {k: (a, b) for k, a, b in re.findall(r"'([^']+)': \['([^']+)', '([^']+)'\]", ts[ts.index('export const ZG_JIAO'):ts.index('export const ZG_UNCLEAR ')])}
unclear = re.findall(r"'([^']+)'", re.search(r'ZG_UNCLEAR = new Set\(\[(.*?)\]\)', ts).group(1))


def key(e):
    a, b = jiao.get(e['ju'], ('', ''))
    return (e['duan'].replace(a, b) if a else e['duan']).removeprefix('主')


bh = json.loads((OUT.parent / 'B097-zhougong-baihua.json').read_text(encoding='utf-8'))['baihua']
keys = {key(e) for e in es}
orphan = [k for k in bh if k not in keys]
if orphan: bad.append(f'白话键对不上断语：{orphan[:5]}')
own = {key(e) for e in es if e['ju'] not in unclear}
leak = [e['ju'] for e in es if e['ju'] in unclear and key(e) in bh and key(e) not in own]
if leak: bad.append(f'义不明句独有的断语有白话：{leak}')
covered = sum(key(e) in bh for e in es if e['ju'] not in unclear)

# ⑩ 疑误表
yw = json.loads((OUT.parent / 'B097-zhougong-yiwu.json').read_text(encoding='utf-8'))['items']
ju_line = {(e['ju'], e['line']) for e in es}
for it in yw:
    if (it['ju'], it['line']) not in ju_line: bad.append(f"疑误表原句或段号不对：{it['ju']}")
    if any(z.split('（')[0] not in it['ju'] for z in it['zi'].split('、')): bad.append(f"疑误表存疑字不在原句：{it['ju']}")
    if it['jielun'] not in ('据他书改作', '据本书他处', '两说并存', '无从核定', '不误'): bad.append(f"结论类不对：{it['ju']}")
miss = [j for j in [*jiao, *unclear] if j not in {it['ju'] for it in yw}]
if miss: bad.append(f'ZG_JIAO／ZG_UNCLEAR 有句子没有核定：{miss}')

# ⑪ 与 B086 同梦象互查
b086 = (OUT.parents[2] / 'knowledge/minsu/B086-解梦大全.md').read_text(encoding='utf-8')
# 取法同 apps/huangli/server/knowledge.ts 的 dreamIndex（第九节逐条释义）
names = {re.sub('^(梦见|梦到|梦中)', '', m.group(1)).strip() for m in re.finditer(r'^- (?:\*\*)?([^*｜：]{1,24}?)(?:\*\*)?(?:｜[^：]*)?：', b086[b086.index('## 九、'):], re.M)} - {''}
shared = sorted(n for n in names if any(n in e['xiang'] for e in es))
hit = sum(any(n in e['xiang'] for n in shared) for e in es)
if not shared: bad.append('B086 互查一个同名梦象也没有，检查 B086 稿格式')

# ⑫ 典籍频道「全部表格」（render.py 生成）逐条都在
rows = re.findall(r'^\| (\S{7})(?:（[^|]*）)? \| ([吉凶平]) \|$', (OUT.parents[2] / 'dianji/B097-表.md').read_text(encoding='utf-8'), re.M)
if rows != [(e['ju'], e['jx']) for e in es]: bad.append('dianji/B097-表.md 与 JSON 不一致，请重跑 render.py')

if bad:
    print('\n'.join(bad))
else:
    jl = Counter(it['jielun'] for it in yw)
    print(f'自检通过：{len(es)} 条，{len(d["men"])} 个门类（{len(heads)} 个有门类名），全部对得上原文。')
    print(f'段号：{len(hl)} 门类名段＋{len(el)} 条目段＝{len(paras)} 段（<w:p> 共 {len(allp)} 个，文末空段 1），漏段 0。人读版 3 份＋覆盖表与重算一致。')
    print(f'白话：{len(bh)} 个键全对得上断语；覆盖非义不明条目 {covered}/{len(es) - len(unclear)}（ZG_JIAO {len(jiao)} 句、ZG_UNCLEAR {len(unclear)} 句）。')
    print(f"疑误：{len(yw)} 条全部核定（{'、'.join(f'{k} {v}' for k, v in jl.items())}）。")
    print(f"B086 互查：B086 象征 {len(names)} 个，与本书梦象同名 {len(shared)} 个（{'、'.join(shared)}），涉及本书 {hit} 条。")
sys.exit(1 if bad else 0)
