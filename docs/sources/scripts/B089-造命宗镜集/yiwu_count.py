"""数 docs/sources/books/B089/yiwu.md 的核定条数：序号连续不缺、按「类」栏分四类、「见 Y…」重复登记另计。

用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B089-造命宗镜集/yiwu_count.py
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import re, pathlib, collections

P = pathlib.Path(__file__).resolve().parents[4] / 'docs/sources/books/B089/yiwu.md'
KINDS = ('他书', '本书', '并存', '无从')
rows = []
for ln in P.read_text(encoding='utf-8').splitlines():
    m = re.match(r'\|\s*(Y\d{3})\s*\|', ln)
    if m:
        cells = [c.strip() for c in ln.strip('|').split('|')]
        kind = next((c for c in cells if c in KINDS or c == '他书／无从'), None)  # 「类」栏；只写「见 Y…」的行没有类
        rows.append((m.group(1), kind, cells[-1]))
ids = [int(r[0][1:]) for r in rows]
assert ids == list(range(1, len(ids) + 1)), '序号不连续或重复'
dup = [r for r in rows if re.match(r'见 Y\d{3}', r[2])]
core = [r for r in rows if r not in dup]
cnt = collections.Counter('他书' if r[1] == '他书／无从' else r[1] for r in core)
assert set(cnt) <= set(KINDS), cnt
print(f'共 {len(rows)} 条；重复登记（只写「见 Y…」）{len(dup)} 条：{", ".join(r[0] for r in dup)}')
print(f'独立 {len(core)} 条：' + '，'.join(f'{k} {cnt[k]}' for k in KINDS))
assert not any('照录' in r[1] for r in rows if r[1])
bad = [r[0] for r in core if r[1] == '无从' and not re.search(r'已看|看过|^同 ?Y\d{3}|^同上', r[2])]
assert not bad, f'「无从」未写看过哪些书：{bad}'
print('yiwu_count ok')
