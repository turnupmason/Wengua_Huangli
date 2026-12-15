"""B082《玉管照神局》机读表构建与自检（2026-12-14，S4／S5）。

用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B082-玉管照神局/B082-build.py
- 读知识稿 docs/knowledge/xiangshu/B082-玉管照神局.md（逐页看图整理、2026-12-14 逐表对图复核过）里的各张表，
  写 docs/sources/data/B082-biao.json ＋ B082-biao.txt（除七局形色、掌纹七十二格外的全部表）。
- 七局形色、掌纹七十二格仍由共用脚本 scripts/B080-B082-八字合婚玉管/scripts/b082.py 生成 B082-xiangfa.json，
  本脚本只给它补人读版 B082-xiangfa.txt 并一起自检。
- 自检：各表格数、七局属性顺序、五色气旺动绝与 B080 长生表互核、四季忌色与五色得地／四季纹互核、
  掌纹编号与叶号、十二神煞与决病死生条数、四神宫地支、九州扇区与色名、禽兽三十一形、
  逐页覆盖表（books/B082.md 第二节）45 行与影印页码、叶号连续；疑误表 yiwu.md 编号连续、结论五类、统计相符。任何一项不过即退出码 1。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
KN = ROOT / 'docs/knowledge/xiangshu/B082-玉管照神局.md'
DATA = ROOT / 'docs/sources/data'
BOOK = ROOT / 'docs/sources/books/B082.md'
lines = KN.read_text(encoding='utf-8').splitlines()
SRC = ('B082《玉管照神局》三卷（文渊阁四库全书本，旧题南唐宋齐丘撰）。2026-12-06 逐页看图录入，2026-12-14 逐表对图复核；'
       '疑误结论见 docs/sources/books/B082/yiwu.md。AI 录入整理；创始人 2026-12-06 授权默认审定。公版。')


def cells(l):
    return [c.strip() for c in l.strip().strip('|').split('|')]


def table_after(anchor, nth=0):
    """anchor 之后第一张 markdown 表（允许缩进），返回 [dict]。"""
    hits = [i for i, l in enumerate(lines) if l.strip().startswith(anchor)]
    assert hits, f'找不到锚点：{anchor}'
    i = hits[nth] + 1
    while not lines[i].strip().startswith('|'):
        i += 1
    head = cells(lines[i])
    rows = []
    i += 2
    while i < len(lines) and lines[i].strip().startswith('|'):
        c = cells(lines[i])
        assert len(c) == len(head), (anchor, lines[i])
        rows.append(dict(zip(head, c)))
        i += 1
    return rows


# (编号, 表名, 卷叶, PDF 页, 锚点, 应有行数)
SPEC = [
    ('T01', '面部八卦（只列六卦）', '卷上叶1', 'p002', '- **面部八卦**', 6),
    ('T02', '五行形不嫌与得本形', '卷上叶4', 'p004', '- **五行形表**', 5),
    ('T03', '五行兼形（带形）', '卷上叶5', 'p004', '- **兼形（带形）表**', 4),
    ('T05', '四滞年数', '卷上叶8', 'p006', '- **四滞（可编程）**', 4),
    ('T06', '颧骨上一位之骨入位', '卷上叶9', 'p006', '- **颧骨上一位之骨', 5),
    ('T07', '神部论满面气色', '卷上叶13', 'p008', '- **气色（叶13）【气色】**', 4),
    ('T07b', '凡相人之法（四问四看）', '卷上叶14', 'p009', '- **「凡相人之法」**', 4),
    ('T07c', '富贵贱穷四相', '卷上叶14', 'p009', '- **四相（可编程）**', 4),
    ('T09', '通仙录禽兽形相', '卷上叶17', 'p010', '- **禽兽形相**', 9),
    ('T10', '身体部位「欲」表', '卷上叶21', 'p012', '- **身体部位「欲」表', 37),
    ('T11', '折除相（虽好却坏）', '卷上叶22', 'p013', '- **「折除」相', 12),
    ('T12', '人中（杂论）', '卷上叶24', 'p014', '- **人中**【婚：子嗣】', 5),
    ('T13', '五行骨', '卷上叶24', 'p014', '- **五行骨表', 5),
    ('T14a', '五应', '卷上叶25', 'p014', '- **五应**', 5),
    ('T14b', '五合', '卷上叶25', 'p014', '- **五合**', 5),
    ('T15', '形分十相（十幅像）', '卷中叶1–5', 'p015–p017', '#### 〈形分十相〉', 10),
    ('T16', '古今贤圣七类', '卷中叶6', 'p018', '- **古今贤圣七类', 7),
    ('T17', '风土不相', '卷中叶7', 'p018', '- **风土有异', 9),
    ('T18', '眼相', '卷中叶8', 'p019', '论眼续（叶8）', 14),
    ('T19', '耳相', '卷中叶9', 'p019', '叶9（耳）', 22),
    ('T20', '人中诗', '卷中叶10', 'p020', '- **人中诗（可编程）**', 4),
    ('T21', '口为水星', '卷中叶10', 'p020', '- **口为水星**', 10),
    ('T22', '心窝相', '卷中叶11', 'p020', '- **〈論心〉**', 6),
    ('T23', '郭林宗观人九德', '卷中叶12', 'p021', '- **郭林宗观人九德', 9),
    ('T24a', '腹相', '卷中叶13', 'p021', '- **腹**：', 8),
    ('T24c', '三停', '卷中叶13', 'p021', '- **三停（可编程）**', 5),
    ('T25', '掌图宫位', '卷中叶14', 'p022', '- **掌图标注', 14),
    ('T26', '掌分四时忌色', '卷中叶14', 'p022', '- **诀曰：掌分四时**', 4),
    ('T28', '足纹', '卷中叶35', 'p032', '叶35 **足纹（可编程）**', 8),
    ('T29', '像五行', '卷下叶2', 'p034', '- （人禀阴阳气，形多）像五行', 5),
    ('T31', '狮子八种', '卷下叶2–3', 'p034', '- **狮子八种', 8),
    ('T33a', '象三种', '卷下叶4', 'p035', '- **象有三种**', 3),
    ('T33b', '七猿', '卷下叶5', 'p035', '- **七猿（可编程）**', 7),
    ('T33c', '鹤五类', '卷下叶11', 'p038', '- **鹤的分类（可编程）**', 5),
    ('T33d', '鹤诗三首', '卷下叶12', 'p039', '- 鹤诗续', 3),
    ('T34', '形材神工声器气马四喻', '卷下叶13', 'p039', '- **四喻（可编程）**', 4),
    ('T35', '五色气旺动绝', '卷下叶15–16', 'p040–p041', '- **五色气旺动绝表', 5),
    ('T36', '九州气色图', '卷下叶16', 'p041', '#### 〈九州氣色圖〉', 9),
    ('T37', '十二神煞面位', '卷下叶17', 'p041', '- **十二神煞面图', 12),
    ('T38', '决病死生', '卷下叶18', 'p042', '#### 〈決病死生〉', 12),
    ('T39', '四神之宫', '卷下叶18', 'p042', '- 面图标注（可编程）', 6),
    ('T41', '言谈类型', '卷下叶20', 'p043', '- **言谈类型（可编程）**', 14),
    ('T42a', '相之相三等', '卷下叶21', 'p043', '#### 〈相之相〉三等', 3),
    ('T42c', '六露', '卷下叶21', 'p043', '- 「露」主凶：', 6),
    ('T43', '宝眼禅师十贵诗', '卷下叶22–23', 'p044', '#### 〈寶眼禪師十貴詩〉', 10),
]

tables = {}
for tid, name, ye, pdf, anchor, n in SPEC:
    tables[tid] = {'name': name, 'ye': ye, 'pdf': pdf, 'rows': table_after(anchor)}

# 诸般带杀：叶23、叶24 两张表合一（贪饕杀跨叶，合成一行）
a = table_after('#### 〈諸般帶殺〉')
b = table_after('〈諸般帶殺〉续（叶24）')
assert a[-1]['杀'] == '贪饕杀' and b[0]['杀'].startswith('贪饕杀')
a[-1]['应'] += b[0]['应']
tables['T44'] = {'name': '诸般带杀', 'ye': '卷下叶23–24', 'pdf': 'p044–p045', 'rows': a + b[1:]}

# 面纹（叶19 两幅图的说明，正文是列表不是表）
tables['T40'] = {'name': '面纹', 'ye': '卷下叶19', 'pdf': 'p042', 'rows': [
    {'纹': '小车上理纹', '主': '二千石，资财巨万'},
    {'纹': '口两边纵理纹', '主': '贫薄之相'},
    {'纹': '额上偃月纹', '主': '六百石'},
    {'纹': '眉间额上土字纹', '主': '将军之相'},
    {'纹': '大交纹上及发际、下达两眉', '主': '二千石，年八十，大富贵，益后代子孙荣昌'},
    {'纹': '龙虎角理', '主': '二千石，封侯之相'},
    {'纹': '眉中额上立理', '主': '一纹一妻'},
    {'纹': '耳门三立理（学道）', '主': '学道立成'},
    {'纹': '眉间水字纹', '主': '三百石，主狱死'},
    {'纹': '天中火字纹', '主': '客死、刑死、兵死，无田宅，贫'},
]}
# 露不露（叶21 中图，树状图）、三尖（叶23）
tables['T42b'] = {'name': '露不露', 'ye': '卷下叶21', 'pdf': 'p043', 'rows': [
    {'组': '露不露（上承）', '部位': '眉、眼、行、立', '主': '眉眼露者用则张、收则藏，亦贵相，享寿'},
    {'组': '不露', '部位': '骨、光、臂、肩', '主': '—'},
    {'组': '不可出', '部位': '堂、脸、背、肩', '主': '露臂者下俗之人；露肩者无子、俗人'},
]}
tables['T44b'] = {'name': '三尖', 'ye': '卷下叶23', 'pdf': 'p044', 'rows': [
    {'尖': '头尖', '全则': '主贵', '不全则': '不得父母力'},
    {'尖': '地阁尖', '全则': '主贵', '不全则': '不得产业力'},
    {'尖': '口尖', '全则': '主贵', '不全则': '不得寿终力'},
]}

# 禽兽三十一形（卷下叶2–13）：篇题与「女人入此相」
i0 = next(i for i, l in enumerate(lines) if l.startswith('#### 〈七局形色〉'))
i1 = next(i for i, l in enumerate(lines) if l.startswith('#### （无题）论形质神气'))
forms, cur = [], None
for i in range(i0, i1):
    m = re.match(r'^#### 〈(.+?形)〉（?([^）]*)', lines[i])
    if m:
        cur = {'形': m.group(1), '叶': re.sub(r'[^0-9–]', '', m.group(2)) or '', '女人入相': ''}
        forms.append(cur)
    elif cur and '女人' in lines[i] and not cur['女人入相']:
        f = re.search(r'\*\*(女人[^*]*?)\*\*', lines[i])
        cur['女人入相'] = f.group(1) if f else ''
tables['T32'] = {'name': '禽兽三十一形', 'ye': '卷下叶2–13', 'pdf': 'p034–p039', 'rows': forms}

# ---------------- 写 biao.json / biao.txt ----------------
out = {'source': SRC, 'tables': dict(sorted(tables.items()))}
(DATA / 'B082-biao.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
txt = [SRC, '']
for tid, t in out['tables'].items():
    txt.append(f'【{tid}】{t["name"]}（{t["ye"]}，{t["pdf"]}）{len(t["rows"])} 行')
    for r in t['rows']:
        txt.append('  ' + '｜'.join(f'{k}：{v}' for k, v in r.items()))
    txt.append('')
(DATA / 'B082-biao.txt').write_text('\n'.join(txt), encoding='utf-8', newline='\n')

xf = json.loads((DATA / 'B082-xiangfa.json').read_text(encoding='utf-8'))
# 共用脚本 b082.py 写的 source 还说「存疑字见知识库」；疑误已核定，改指 yiwu.md（只改这一句，表内容不动）
xf['source'] = xf['source'].replace('存疑字见知识库', '疑误逐条结论见 docs/sources/books/B082/yiwu.md')
(DATA / 'B082-xiangfa.json').write_text(json.dumps(xf, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
t2 = [xf['source'], '', '【七局形色】' + xf['qiju_xingse']['desc']]
for k, v in xf['qiju_xingse']['table'].items():
    t2.append(f'  {k}形：' + '｜'.join(f'{a}＝{b}' for a, b in v.items()))
t2 += ['', '【掌纹七十二格】（编号｜纹名｜叶｜断语｜诗意｜图形）']
for z in xf['zhangwen_72']:
    t2.append(f'  {z["no"]:>2}｜{z["name"]}｜叶{z["ye"]}｜{z["duan"]}｜{z["shi"]}｜{z["tu"]}')
(DATA / 'B082-xiangfa.txt').write_text('\n'.join(t2) + '\n', encoding='utf-8', newline='\n')

# ---------------- 自检 ----------------
fail = []
def ok(cond, msg):
    print(('  ✓ ' if cond else '  ✗ ') + msg)
    if not cond:
        fail.append(msg)

print('一、格数')
for tid, name, ye, pdf, anchor, n in SPEC:
    ok(len(tables[tid]['rows']) == n, f'{tid} {name}：{len(tables[tid]["rows"])}／应 {n}')
ok(len(tables['T44']['rows']) == 12, f'T44 诸般带杀：{len(tables["T44"]["rows"])}／应 12（孤独、天罗、暗金、刀剑、内奸、天刑、天狱、贪饕、横亡、短命、孛逆、破败）')
ok(len(forms) == 31 and len({f['形'] for f in forms}) == 31, f'T32 禽兽形：{len(forms)}／应 31，且不重名')
nv = sum(1 for f in forms if f['女人入相'])
print(f'     （其中写明「女人入此相」的 {nv} 形）')

print('二、七局形色（贵富寿贱贫夭刑 × 金木水火土）')
qj = xf['qiju_xingse']['table']
ok(list(qj) == list('金木水火土') and all(list(v) == list('贵富寿贱贫夭刑') for v in qj.values()), '5×7＝35 格，行列名合')
ATTR = dict(zip('贵富寿贱贫夭', '声色气神骨肉'))
bad = [f'{w}{k}' for w, v in qj.items() for k, a in ATTR.items() if v[k].split('、')[1][0] != a]
ok(not bad, '前六栏第二项依次为 声／色／气／神／骨／肉（书中每格右行部位、左行声色气神骨肉）' + (f'，不合：{bad}' if bad else ''))

print('三、掌纹七十二格')
zw = xf['zhangwen_72']
ok([z['no'] for z in zw] == list(range(1, 73)), '编号 1–72 连续')
ok(len({z['name'] for z in zw}) == 72, '纹名不重')
from collections import Counter
cnt = Counter(int(z['ye']) for z in zw)
ok(sorted(cnt) == list(range(16, 34)) and set(cnt.values()) == {4}, '卷中叶16–33 共 18 叶，每叶 4 幅掌图（每半叶 2 幅）')

print('四、五色气旺动绝（与 B080 长生表互核）')
SANHE = {'申': '申子辰', '子': '申子辰', '辰': '申子辰', '亥': '亥卯未', '卯': '亥卯未', '未': '亥卯未',
         '寅': '寅午戌', '午': '寅午戌', '戌': '寅午戌', '巳': '巳酉丑', '酉': '巳酉丑', '丑': '巳酉丑'}
BENJU = {'木': '亥卯未', '火': '寅午戌', '金': '巳酉丑', '水': '申子辰', '土': '辰戌丑未'}
cs = json.loads((DATA / 'B080-jichu.json').read_text(encoding='utf-8'))['changsheng']['table']
JUE = {'木': cs['甲']['绝'], '火': cs['丙']['绝'], '金': cs['庚']['绝'], '水': cs['壬']['绝']}
WANG = {'木': '春', '火': '夏', '金': '秋', '水': '冬', '土': '四季月'}
for r in tables['T35']['rows']:
    w = r['五行']
    ok(r['旺'] == WANG[w], f'{r["色气"]} 旺在{r["旺"]}＝{w}旺季')
    ok(r['动'] == BENJU[w], f'{r["色气"]} 动在{r["动"]}＝本行三合（土为四库）')
    if w in JUE:
        ok(r['绝'] == SANHE[JUE[w]], f'{r["色气"]} 绝在{r["绝"]}＝B080 长生表{w}绝于{JUE[w]}所在三合')
    else:
        j = r['绝'][:3]
        print(f'  ！ {r["色气"]} 原文绝在「{j}」不成三合：土随水绝{cs["壬"]["绝"]}、随火（B080 戊同丙）绝{cs["戊"]["绝"]}；'
              f'含巳不含亥，疑「巳酉丑」讹倒（两说并存，yiwu Y45）')

print('五、四季忌色（书内三处互核）')
KE = {'春': '白', '夏': '黑', '秋': '赤', '冬': '黄'}  # 克我之色：金克木、水克火、火克金、土克水
ji = {r['季']: r['忌见色（相反主凶）'][0] for r in tables['T26']['rows']}
ok(ji == KE, f'掌分四时忌色 {ji} ＝ 克本季之行的颜色')
z1 = zw[0]['shi']
ok(all(f'{s}{c}' in z1.replace('见', '').replace('间逢', '') for s, c in [('秋', '赤'), ('冬', '黄'), ('春', '白'), ('夏', '黑')]),
   '与掌纹第 1 格「四季纹」诗「秋赤冬黄春见白，夏间逢黑总为凶」一致')
ok(all(k in xf['zhangwen_72'][0]['shi'] for k in ('春青', '夏赤', '秋宜白', '黑喜冬')), '四季纹诗宜色（春青夏赤秋白冬黑）与〈五色得地〉「春要青、夏要红、秋白、冬黑」同')

print('六、十二神煞、决病死生、四神之宫、九州')
ok(len(tables['T37']['rows']) == 12, '面图标签正合「十二位神煞」')
ok(len(tables['T38']['rows']) == 12, '决病死生生／死 12 对')
zhi = [r['标'] for r in tables['T39']['rows'] if len(r['标']) == 1]
ok(sorted(zhi) == sorted('辰戌丑未'), f'四神之宫地支 {zhi} ＝ 辰戌丑未（四库）')
jz = [r['州'] for r in tables['T36']['rows'] if r['州'] != '—']
ok(sorted(jz) == sorted(['扬州', '徐州', '荆州', '青州', '梁州', '兖州', '雍州', '冀州']), '九州图列八州（无豫州，中央空白）')
COL = set('青赤黄白黑紫碧')
for r in tables['T36']['rows']:
    if r['州'] == '—':
        continue
    seg = re.findall(r'([青赤黄白黑紫碧])(?:色|润)\s*→', r['各色断语（核定后）'])  # 只数「X色 →」起头的断语，不数括注里的「属黄色」
    ok(seg and set(seg) <= COL and len(seg) == len(set(seg)), f'{r["州"]} 色名 {"".join(seg)} 合法、不重')

print('七、逐页覆盖表（books/B082.md 第二节）')
bl = BOOK.read_text(encoding='utf-8').splitlines()
rows = [cells(l) for l in bl if re.match(r'^\| p0\d\d \|', l)]
ok(len(rows) == 45 and [r[0] for r in rows] == [f'p{n:03d}' for n in range(1, 46)], f'覆盖表 {len(rows)} 行，p001–p045 无漏无重')
ok(all(r[1] == f'810-{712 + n}' for n, r in enumerate(rows, 1)), '影印页码逐页＝810-(712＋PDF 页)，p001＝810-713，p045＝810-757')
ok(all(r[5] in ('已录', '已录（书衣）', '已录（下框空白）') for r in rows), '每页状态均为已录')
leaves = {'提要': [], '卷上': [], '卷中': [], '卷下': []}
for r in rows:
    for fr in (r[2], r[3]):
        m = re.match(r'(提要|卷上|卷中|卷下)叶(\d+)', fr)
        if m:
            leaves[m.group(1)].append(int(m.group(2)))
for k, n in (('提要', 2), ('卷上', 25), ('卷中', 35), ('卷下', 24)):
    ok(leaves[k] == list(range(1, n + 1)), f'{k} 叶1–{n} 连续（版心逐框看过）')
ok(sum(len(v) for v in leaves.values()) == 86, '正文叶数 2＋25＋35＋24＝86；另书衣 3 框、末框空白 1，合 90 框＝45 页×2')

print('八、疑误核定（books/B082/yiwu.md）')
yl = (ROOT / 'docs/sources/books/B082/yiwu.md').read_text(encoding='utf-8').splitlines()
yrows = [cells(l) for l in yl if re.match(r'^\| Y\d\d \|', l)]
ok([r[0] for r in yrows] == [f'Y{n:02d}' for n in range(1, len(yrows) + 1)], f'编号 Y01–Y{len(yrows):02d} 连续，共 {len(yrows)} 条')
KINDS = ('据原图认定', '据本书他处定', '文意已通非误', '两说并存', '无从核定')
ok(all(r[4] in KINDS for r in yrows), '每条结论都是五类之一（无「照录」「待核」）')
stat = {cells(l)[0]: int(cells(l)[1]) for l in yl if re.match(r'^\| (据|文意|两说|无从)', l)}
cnt2 = Counter(r[4] for r in yrows)
ok(all(stat.get(k) == cnt2[k] for k in KINDS) and sum(stat.values()) == len(yrows), f'统计表与逐条点数一致：{dict(cnt2)}')
refs = set(re.findall(r'yiwu (Y\d\d)', '\n'.join(lines)))
ok(refs <= {r[0] for r in yrows}, f'知识库引用的 {len(refs)} 个 yiwu 编号都存在')
ok(not re.search(r'存疑 p\d{3}|字小／存疑|照录待|待人工', '\n'.join(lines)), '知识库正文不再有「存疑 pNNN」「照录待…」空白')

print(('全部通过' if not fail else f'不通过 {len(fail)} 项'), f'；表 {len(out["tables"])} 张、行 {sum(len(t["rows"]) for t in out["tables"].values())}')
sys.exit(1 if fail else 0)
