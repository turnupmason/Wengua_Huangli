# B033 机读 JSON → 人读 .txt 伴生文件（S4）：data/B033-<名>.json → data/B033-<名>.txt，逐表逐片段，栏以「｜」分；
# 误读改正（read_fix）与疑误核定（yiwu）附在片段末。可重复执行；先跑 yiwu_build.py、fix_data.py 再跑本脚本。
# 用法：python3 -X utf8 -P -E totxt.py
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b033lib import DATA

NAMES = ['zhongxing', 'jiajian-ri-yue', 'jiajian-wuxing', 'weidu', 'fujian-liu', 'stars', 'jiaoshi', 'juan1-lists']
V = {'kan': '印本刊误，应作', 'liang': '两说并存，另说', 'wu': '无从核定', 'read': '误读已改', 'tui': '残泐推定'}
for n in NAMES:
    d = json.load(open(os.path.join(DATA, 'B033-%s.json' % n), encoding='utf8'))
    L = ['# B033-%s　%s' % (n, d.get('content', '')), '# ' + d.get('book', ''),
         '# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 B033-%s.json；生成脚本 docs/sources/scripts/B033-七政推步/totxt.py' % n,
         '# 格值写法：' + d.get('cell_format', '同 JSON'), '# 疑误编号见 docs/sources/books/B033/yiwu.md', '']
    nrow = 0
    for t in d['tables']:
        L.append('## ' + t['title'])
        for f in t['fragments']:
            L.append('### 册%s 页%s' % (f['pdf'], f['page']))
            L.append('  ' + '｜'.join(f['columns']))
            for r in f['rows']:
                L.append('  ' + '｜'.join('' if c is None else str(c) for c in r)); nrow += 1
            for x in f.get('read_fix', []):
                L.append('  〔%s〕%s %s：原录 %s → %s（%s）' % (V[x.get('how', 'read')], x['row'], x['col'], x['read_as'], x['now'], x['yiwu']))
            for x in f.get('yiwu', []):
                L.append('  〔%s〕%s %s：印本 %s%s（%s）' % (V[x['verdict']], x['row'], x['col'], x['printed'],
                                                       ' → ' + x['ying_zuo'] if x['ying_zuo'] else '', x['yiwu']))
            if f.get('notes'):
                L.append('  注：' + f['notes'])
        L.append('')
    open(os.path.join(DATA, 'B033-%s.txt' % n), 'w', encoding='utf8').write('\n'.join(L))
    print(n, '行', nrow)
