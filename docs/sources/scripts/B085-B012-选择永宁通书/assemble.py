import re, sys, collections
S = sys.argv[1]; R = sys.argv[2]
def load(k): return open(f'{S}/frag/{k}.md', encoding='utf-8').read()
def sections(t):
    # split on ### headings at line start
    parts = re.split(r'(?m)^(?=### )', t)
    return [p for p in parts if p.strip()]
def cov_rows(sec):
    rows = []
    for l in sec.split('\n'):
        m = re.match(r'\|\s*p?(\d{1,3})\s*\|(.*)\|\s*$', l)
        if m: rows.append((int(m.group(1)), [c.strip() for c in m.group(2).split('|')]))
    return rows
HEAD = '> AI 录入整理；创始人 2026-12-06 授权默认审定。'
# ---------- B085
order = [('A','三、卷一至卷二上（PDF p001–p035）'),('B','四、卷二下至卷三直日吉凶神（PDF p036–p072）'),
         ('C','五、卷三 天运星煞直日之图（PDF p073–p161）'),('E','六、卷三 天运星煞直时傍图、卷四 择日断例与择时断例（PDF p161–p211）'),
         ('F','七、卷五 历学会通·中法选择部，卷六 总论与艺文（PDF p212–p257）'),('G','八、卷七 纪事杂录，附录一至附录四上（PDF p258–p295）'),
         ('H','九、附录四下与附录五（PDF p296–p331）')]
cov = collections.OrderedDict(); bodies = []; shuzhi = []
for k, title in order:
    secs = sections(load(k)); keep = []
    for s in secs:
        h = s.split('\n',1)[0]
        if h.startswith('### 覆盖'):
            for p, cells in cov_rows(s):
                if p in cov:
                    a = cov[p]; cov[p] = [a[0], a[1] + '；' + cells[1], a[2] + '；' + cells[2]]
                else: cov[p] = cells
        elif h.startswith('### 书志'): shuzhi.append(s.replace('### 书志', '### 书志（' + k + ' 段所见）', 1))
        else: keep.append(s)
    bodies.append(f'## {title}\n\n' + ''.join(keep))
assert sorted(cov) == list(range(1, 332)), [p for p in range(1,332) if p not in cov]
bad = [p for p, c in cov.items() if '已录' not in c[2]]
assert not bad, bad
covtab = '| PDF页 | 书页 | 内容 | 状态 |\n|---|---|---|---|\n' + ''.join(f'| p{p:03d} | {c[0]} | {c[1]} | {c[2]} |\n' for p, c in cov.items())
nq = sum('存疑' in c[2] for c in cov.values())
top = open(f'{S}/b085-top.md', encoding='utf-8').read().replace('{NQ}', str(nq))
doc = top + '\n## 一、书志\n\n' + ''.join(shuzhi) + '\n## 二、逐页覆盖（331 页，每页已录）\n\n' + f'共 331 页全部「已录」，其中 {nq} 页另注「字小／存疑」。\n\n' + covtab + '\n' + ''.join(bodies) + open(f'{S}/b085-tail.md', encoding='utf-8').read()
open(f'{R}/docs/knowledge/zeri/B085-选择.md', 'w', encoding='utf-8').write(doc)
print('B085 bytes', len(doc.encode()), 'cov', len(cov), 'cunyi', nq)
# ---------- B012
secs = sections(load('Y')); covs = [s for s in secs if s.startswith('### 覆盖')]; rest = [s for s in secs if not s.startswith('### 覆盖')]
rows = cov_rows(covs[0]); assert [p for p,_ in rows] == list(range(1,57)), [p for p,_ in rows]
assert all('已录' in c[2] for _, c in rows)
top = open(f'{S}/b012-top.md', encoding='utf-8').read()
doc = top + '\n## 一、逐页覆盖（56 页，每页已录）\n\n' + covs[0].split('\n',1)[1] + '\n## 二、整理正文\n\n' + ''.join(rest)
open(f'{R}/docs/knowledge/zeri/B012-永宁通书-天集.md', 'w', encoding='utf-8').write(doc)
print('B012 bytes', len(doc.encode()))
