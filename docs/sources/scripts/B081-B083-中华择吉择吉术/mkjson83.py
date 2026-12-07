import json, re
N = 'notes/'; D = 'D:/Wengua_Huangli/.claude/worktrees/book-zejishu-36f15e/docs/sources/data/'
SRC = '古木撰《择吉术（白话解）》（海洋出版社，1993.12）；AI 看图录入，创始人 2026-12-06 授权默认审定'
def L(f): return open(N+f, encoding='utf-8').read().splitlines()
def sections(f, pat):
    """{title: {'tables': [[cells]...], 'text': [lines]}} for headings matching pat, up to next heading of same or higher level."""
    lines, out, cur, lvl = L(f), {}, None, 0
    for ln in lines:
        m = re.match(r'^(#+) (.*)', ln)
        if m:
            if cur and len(m.group(1)) <= lvl: cur = None
            if re.search(pat, m.group(2)) and not cur:
                cur = out.setdefault(m.group(2).strip(), {'tables': [], 'text': []}); lvl = len(m.group(1)); tbl = None
                continue
        if not cur: continue
        if ln.startswith('|'):
            cells = [c.strip() for c in ln.strip('|').split('|')]
            if all(re.fullmatch(r':?-+:?', c) for c in cells): continue
            if tbl is None: tbl = []; cur['tables'].append(tbl)
            tbl.append(cells)
        else:
            tbl = None
            if ln.strip(): cur['text'].append(ln.strip())
    return out
def dump(name, obj):
    json.dump(obj, open(D+name, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1); print(name)

# 用事宜忌
G = L('B083-G.md'); ys = []
for ln in G:
    m = re.match(r'^(\d+)\. \*\*(.+?)\*\*（(.+?)）｜(.*)$', ln)
    if not m: continue
    parts = m.group(4).split('｜'); rec = {'no': int(m.group(1)), 'event': m.group(2), 'page': m.group(3)}
    for p in parts:
        k, _, v = p.partition('：')
        rec[{'宜': 'yi', '忌': 'ji'}.get(k.strip(), 'note' if k.strip() in ('附', '') else k.strip())] = v.strip() if v else p.strip()
    ys.append(rec)
assert len(ys) == 72, len(ys)
lists = {}
for key, tag in (('御用', 'yuyong67'), ('民用', 'minyong37'), ('通书选择', 'tongshu60')):
    i = next(k for k, x in enumerate(G) if x.startswith('### ') and key in x); lists[tag] = G[i+1].strip()
dump('B083-xieji-yongshi.json', {'source': SRC, 'pages': 'PDF 297–310（书 274–287）', 'note': '《钦定协纪辨方书》卷十用事（本书选译）。宜忌照印，脱衍字在 note 内注明；与 B081 第五章四十四事同源。官修口径，供第二规则集。', 'lists': lists, 'events': ys})

# 附录吉日吉时 + 不将
fulu = sections('B083-G.md', r'^3\.(1[1-9]|2[0-5]|[5-9]) ')
bujiang = sections('B083-D.md', r'^阴阳不将$')
dump('B083-xieji-fulu.json', {'source': SRC, 'pages': 'PDF 311–320（书 288–297）；阴阳不将 PDF 207（书 184）',
 'note': '各节照印本逐格录入（tables 为原表行，首行为表头），text 为同节说明与整理者注；「外：」为原书另列一组，未解释。门光星印本 29 格，大月 30 日无格。入棺吉时以天干标时，换算为整理者推测。',
 'sections': fulu, 'yinyang_bujiang': bujiang})

# 禽星
qx = sections('B083-H.md', r'^(2\.[27]|3\.[12]|4\.|5\.[12]|6\.[1-46]|8\.|9\.|10\.[1-3]|11\.[12]|12\.\d+|13\.) ')
rows = qx[next(k for k in qx if k.startswith('3.1'))]['tables'][0][1:]
xiu = []
for r in rows:
    for i in range(0, 12, 3): xiu.append({'xiu': r[i], 'yao': r[i+1], 'qin': r[i+2]})
order = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
xiu.sort(key=lambda x: order.index(x['xiu']))
assert ''.join(x['xiu'] for x in xiu) == order
assert all(x['yao'] == '木金土日月火水'[i % 7] for i, x in enumerate(xiu))
dump('B083-qinxing.json', {'source': SRC, 'pages': 'PDF 324–355（书 301–332）《禽星易见》',
 'algorithm': {'xiu_index': '角=0 … 轸=27；七曜 = 木金土日月火水[idx%7]', 'jiangtou': '(10 + 4*(元-1)) % 28 → 一元虚 二元奎 三元毕 四元鬼 五元翼 六元氐 七元箕',
   'riqin': '(将头 + n) % 28，n＝本元内日序（甲子=0）', 'qijiang': '(将头 + 15*floor(n/15)) % 28', 'shiqin': '(将头 + 12n + h) % 28，h＝时支序（子=0）',
   'cycle': '7 元 × 60 日 = 420 日', 'caveat': '书未给一元甲子的绝对起日（书 301）；七张时禽表 23 格印误（见整理稿 H 段疑点），以公式为准'},
 'ershiba_xiu': xiu, 'sections': qx})
