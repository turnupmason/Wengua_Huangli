"""
B097《周公解梦》自检：逐条对原文（需要创始人交来的 docx，sha256 须与台账一致）。
  python -X utf8 -I docs/sources/scripts/B097-周公解梦/check.py <周公解梦.docx>
查：①原文每个七言段都在 JSON 里，按原顺序、一条不多一条不少；②条数＝段数＋全角空格数−门类名数；
③每条原句在它记的段号那一段里；④梦象＋（者）＋断语＝原句；⑤吉凶只取吉／凶／平；⑥JSON 与 build.py 重跑结果一致。
"""
import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build import OUT, build, paragraphs  # noqa: E402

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
print('\n'.join(bad) if bad else f'自检通过：{len(es)} 条，{len(d["men"])} 个门类（{len(heads)} 个有门类名），全部对得上原文。')
sys.exit(1 if bad else 0)
