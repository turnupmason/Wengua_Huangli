"""B094 附录「2004—2020 年历法表」（PDF p169–p218）已录格子 → docs/sources/data/B094-lifa-chouzha.json（.txt 由 make_txt.py 生成）。

用法：python -X utf8 -I build_lifa_json.py
来源：check_lifa.cjs 里看图逐字抄录的四段（R 日行抽录、E 节气节日栏全录、M 月干支栏全录、H 页眉全录）；本脚本只搬成机读表，不改一字。
逐格与 lunar-javascript 1.7.7 的比对仍由 check_lifa.cjs 做（3601 格，书误 3）。
已录范围：节气节日栏、月干支栏、页眉——50 页全录；日行——每页 8 行（每月 1 日与农历月首各 1 行），全表约 6100 行中录 400 行。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[3]
OUT = ROOT / 'docs/sources/data/B094-lifa-chouzha.json'
src = (HERE / 'check_lifa.cjs').read_text(encoding='utf-8')
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = {GAN[i % 10] + ZHI[i % 12] for i in range(60)}


def block(name):
    m = re.search(r'const %s = `\n(.*?)`;' % name, src, re.S)
    assert m, name
    return [ln.strip() for ln in m.group(1).strip().split('\n') if ln.strip()]


rows = []
for ln in block('R'):
    for item in ln.split('|'):
        pg, ds, wk, lunar, gz, rest = item.split()
        assert gz in JIAZI and len(rest) == 3, item
        rows.append({'pdf': int(pg), 'date': ds, '星期': wk, '农历': lunar, '日干支': gz, '宿': rest[0], '建除': rest[1], '纳音五行': rest[2]})
events = []
for ln in block('E'):
    pg, y, *ev = ln.split()
    for e in ev:
        name, md = e.split(':')
        m, d = md.split('-')
        events.append({'pdf': int(pg), 'year': int(y), 'name': name, 'date': f'{y}-{int(m):02d}-{int(d):02d}'})
months = []
for ln in block('M'):
    pg, *ms = ln.split()
    for t in ms:
        ly, mm, gz = t.split(':')
        assert gz in JIAZI, t
        months.append({'pdf': int(pg), '农历年': int(ly), '月': ('闰' if int(mm) < 0 else '') + str(abs(int(mm))), '月干支': gz})
heads = []
for ln in block('H'):
    pg, *hs = ln.split()
    for h in hs:
        ds, gz, sx, star, *leap = h.split(':')
        assert gz in JIAZI, h
        heads.append({'pdf': int(pg), '日期落在': ds, '年干支': gz, '生肖': sx, '九星': star, '闰月': leap[0] if leap else None})

pages = sorted({r['pdf'] for r in rows} | {e['pdf'] for e in events} | {m['pdf'] for m in months} | {h['pdf'] for h in heads})
assert pages == list(range(169, 219)), '50 页齐'
assert len(rows) == 400
data = {
    'source': {'书名': '宝宝起名实用宝典', '著者': '毛上文、温芳 编著', '台账': 'B094', '章节': '附录 2004—2020 年历法表（书页 163–213，缺 165）'},
    'review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
    'script': 'docs/sources/scripts/B094-宝宝起名实用宝典/build_lifa_json.py（数据出自同目录 check_lifa.cjs）',
    'scope': '节气节日栏、月干支栏、页眉 50 页全录；日行每页抽 8 行（全表约 6100 日行，已录 400 行）。书页 165（2004 年 9–12 月）扫描缺。',
    'printed_errors': ['p170 2004 出梅印 7-16，按小暑后第一未日应 7-15', 'p192 2012 九九印 3-4，应 3-3', 'p201 页眉九星印「四录」，应「四绿」'],
    'counts': {'日行': len(rows), '节气节日': len(events), '月干支': len(months), '页眉': len(heads), '页': len(pages)},
    'day_rows': rows, 'events': events, 'month_ganzhi': months, 'headers': heads,
}
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
print('写', OUT.name, data['counts'])
