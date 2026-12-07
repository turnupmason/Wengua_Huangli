import re, sys
sp = sys.argv[1]; src = sys.argv[2]; out = sys.argv[3]
lines = open(src, encoding='utf-8-sig').read().split('\n')
def g(n): return lines[n-938]  # global line n
body = ''.join(open(f'{sp}/p{i}.md', encoding='utf-8').read() for i in range(1,5))
secs = []; cur = None; juan = None
for ln in body.split('\n'):
    m = re.match(r'^## (卷\S+)', ln)
    if m: juan = m.group(1); continue
    m = re.match(r'^### (.+?)（全文行 (\d+)–(\d+)）', ln)
    if m:
        cur = dict(juan=juan, name=m.group(1), a=int(m.group(2)), b=int(m.group(3)), rows=0, cy=0, intable=True)
        secs.append(cur); continue
    if cur is None: continue
    if ln.startswith('#### '): cur['intable'] = False
    if cur['intable'] and re.match(r'^\| \d+ \|', ln): cur['rows'] += 1
    cur['cy'] += ln.count('存疑：')
cov = ['| 卷 | 小节 | 全文行 | 条数 | 状态 |', '|---|---|---|---|---|']
rep = []
for s in secs:
    txt = ''.join(g(n) for n in range(s['a'], s['b']+1))
    yue = txt.count('曰'); spk = yue - len(re.findall('名曰|故曰|命曰|谓曰|谓之曰', txt))
    st = '已录' + (f'；存疑 {s["cy"]} 处' if s['cy'] else '')
    cov.append(f"| {s['juan']} | {s['name']} | {s['a']}–{s['b']} | {s['rows']} | {st} |")
    rep.append(f"{s['juan']}\t{s['name']}\t{s['a']}-{s['b']}\trows={s['rows']}\t曰={yue}\t发言曰={spk}\t存疑={s['cy']}")
head = """# B031《开元占经》卷二十一至卷二十五 · 逐条录

> 唐 瞿昙悉达撰；交付本 开元占经.docx（四库本简体无标点）。2026-12-06 Claude 逐条录入；行号为全文行号（主稿 docs/knowledge/tianwen/B031-开元占经.md 的覆盖表同此行号）。
> 录法：每个「某某曰」「又曰」「一曰」各占一行；一条内含几种条件而应验各异者拆行，标「（同条）」；无出处承上文者标「（续）」；小注史例单列，标「小注·史例」并注朝代年号。原文只在术语处加引号。人工审定：未做（AI 录入，未经人工核对）。
> 卷二十四总题「岁星犯东方七宿」（全文行 1036）、卷二十五总题「岁星犯北方七宿」（全文行 1070）为分组题，下无独立占辞。

## 覆盖清单

"""
open(out, 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(cov) + '\n\n' + body)
print('\n'.join(rep))
print('TOTAL rows', sum(s['rows'] for s in secs), '存疑', sum(s['cy'] for s in secs), 'sections', len(secs))
