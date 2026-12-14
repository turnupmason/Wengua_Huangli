# -*- coding: utf-8 -*-
"""s7_impact.ts 输出（JSON）→ docs/rules/candidates/B011-buqi.md 的逐入口表。

AI 录入整理；创始人 2026-12-06 授权默认审定。
用法：python3 -X utf8 -P -E s7_buqi_md.py <仓库根> <s7.json>   → 打印 Markdown 表（人工并入 B011-buqi.md）
"""
import json
import sys
from pathlib import Path

root, s7 = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
jiri = {t['段']: t for t in json.loads((root / 'docs/sources/data/B011-jiri.json').read_text(encoding='utf-8'))['表']}
assert len(s7) >= 60, len(s7)
rows = sorted(s7, key=lambda r: -r['hitDays'])
print('| 编号 | 事（入口） | 本书说法与卷页 | 现行怎么判（文件:函数） | 不同在哪 | 建议 | 影响天数 |')
print('|---|---|---|---|---|---|---|')
n = 0
for r in rows:
    t = jiri[r['段']]
    hits = {k: v for k, v in r['byName'].items() if v}
    nodata = [k for k, v in r['byName'].items() if v is None]
    if not hits and not nodata:
        continue
    n += 1
    say = f'{t["册"]}册 段 {t["段"]} 卷{t["卷"]}「{t["篇名"][:16]}」：吉日表 {r["b011"]} 天；篇注不犯 ' + '、'.join(list(r['byName'])[:12])
    cur = f'server/zonghe.ts:zongheOf 综合等级（现行吉 {r["curGood"]} 天）'
    diff = '；'.join(f'{k} {v}' for k, v in sorted(hits.items(), key=lambda x: -x[1])[:8])
    diff = (f'现行吉日里犯本书「不犯」项：{diff}' if hits else '') + (f'；逐日数不出：{"、".join(nodata[:6])}' if nodata else '')
    adv = '作该事俗忌，犯者降一等' if r['hitDays'] else '先补逐日推法再议'
    print(f'| B11-{n:02d} | {r["入口"]} | {say} | {cur} | {diff} | {adv} | {r["hitDays"]} |')
print(f'\n<!-- 共 {n} 条；另有 {len(s7) - n} 个入口一致或无篇注 -->')
