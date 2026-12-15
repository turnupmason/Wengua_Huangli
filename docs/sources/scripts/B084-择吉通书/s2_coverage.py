# B084 S2：逐页覆盖表自检。读 books/B084.md 附录「逐页明细」，核：① PDF 1–484 每页恰一行、都标 ✓；② 书页号＝PDF 页−12（p13–p481）；
# ③ 历表页的「某月(左)、某月(右)」与 data/B084-jiri.json 的 742 个月（pdf_page、side、title）逐半页相合；年首页与 years[].pdf_page 相合；
# ④ 非历表插页 27 页与 jiri.json 未占用的页相合。用法：python3 -X utf8 -P -E s2_coverage.py
import json, os, re, sys
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
md = open(os.path.join(REPO, 'docs/sources/books/B084.md'), encoding='utf-8').read()
J = json.load(open(os.path.join(REPO, 'docs/sources/data/B084-jiri.json'), encoding='utf-8'))
app = md.split('## 附录')[1]
rows = re.findall(r'^- p(\d+)(?:\(书(\d+)\))? (.+?) ✓$', app, re.M)
pages = [int(r[0]) for r in rows]
bad = []
if sorted(pages) != list(range(1, 485)): bad.append(f'页号不全或重复：共 {len(pages)} 行，缺 {sorted(set(range(1, 485)) - set(pages))}，重 {sorted({p for p in pages if pages.count(p) > 1})}')
if app.count('\n- p') != len(rows): bad.append(f'附录有 {app.count(chr(10) + "- p")} 行，合格式（带 ✓）的只 {len(rows)} 行')
for p, b, _ in rows:
    p = int(p)
    if 13 <= p <= 481 and (not b or int(b) != p - 12): bad.append(f'p{p} 书页记 {b}，应 {p - 12}')
side = {}
for m in J['months']:
    side[(m['pdf_page'], m['side'])] = re.match(r'(闰?[正二三四五六七八九十一]+月)', m['title'].replace(' ', '')).group(1)
heads = {y['pdf_page']: y['year'] for y in J['years']}
cal = set(p for p, _ in side) | set(heads)
for p, b, txt in rows:
    p = int(p)
    if p in heads:
        if f'{heads[p]}年首' not in txt: bad.append(f'p{p} 应为 {heads[p]} 年首，记「{txt}」')
    elif p in cal:
        want = f"{side[(p, 'L')]}(左)" + (f"、{side[(p, 'R')]}(右)" if (p, 'R') in side else '；另半页空表框')
        if txt != want: bad.append(f'p{p} 记「{txt}」，jiri.json 为「{want}」')
    elif 13 <= p <= 481 and not txt.startswith('非历表'): bad.append(f'p{p} 不在历表，应标非历表')
nonCal = [p for p in range(13, 482) if p not in cal]
print('附录行', len(rows), '；历表页', len(cal), '（年首', len(heads), '、月页', len(set(p for p, _ in side)), '）；非历表插页', len(nonCal), nonCal)
print('半页月表', len(side), '＝ months', len(J['months']))
print('不合：', '无' if not bad else '\n  ' + '\n  '.join(bad))
sys.exit(1 if bad else 0)
