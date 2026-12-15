# B086《解梦大全》S7 择日内容排查：在机读表（下篇 932、上篇 170 条的标题与要点）与整理稿全文里
# 找择日用语（干支、宜忌、吉日、黄道、神煞、建除、方位、节气、时辰、月日、生肖、五行等），逐处列出，供判断有无择日条。
# 运行（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B086-解梦大全/zeri_scan.py
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
KW = r'择日|选日|吉日|凶日|黄道|黑道|干支|天干|地支|甲子|[宜忌]|神煞|建除|值日|节气|时辰|吉时|良辰|月份|初[一二三四五六七八九十]|生肖|属相|五行|方位|朝向|风水|历书|通书|黄历|日子'
hits = []
for f in ('xiangzheng', 'tiaomu'):
    for e in json.loads((ROOT / f'docs/sources/data/B086-{f}.json').read_text(encoding='utf-8'))['entries']:
        s = e.get('biaoti', e.get('ming', '')) + '｜' + e.get('yao', '')
        if re.search(KW, s): hits.append((f, e['pdf'], s))
md = (ROOT / 'docs/knowledge/minsu/B086-解梦大全.md').read_text(encoding='utf-8').split('\n')
for i, l in enumerate(md, 1):
    if re.search(KW, l): hits.append(('整理稿', i, l.strip()[:90]))
for h in hits: print(*h, sep='\t')
print(f'命中 {len(hits)} 处（机读表 {sum(h[0] != "整理稿" for h in hits)}，整理稿 {sum(h[0] == "整理稿" for h in hits)}）')
