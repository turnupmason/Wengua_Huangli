"""B055《道门定制》机读表构建：从知识库整理稿（已逐页读图录入、2026-12-14 二轮逐格对图）与本脚本内对图录入的名单，生成 docs/sources/data/B055-*.json 及同名 .txt。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B055-道门定制/build_data.py
产出：B055-yema（页码对应）、B055-rishi（日时禁忌 T01–T68）、B055-zhangmo（章末宫曹玉女、天门开时）、
      B055-liujia（六十甲子神官、司命日）、B055-shenwei（安宅七十二位、安坟七十二分、地府七十二司）、
      B055-juanbiao（知识库各卷其余全部表格：书章法、九皇、诸章、牒、科仪程序、九时诵经、斋品醮品、八威、八牓十牓四门、削过玉文、职牓等）、
      B055-yiwu（疑误与存疑逐条结论）。
"""
import json, re, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
KB = os.path.join(ROOT, 'docs/knowledge/daojiao/B055-道门定制.md')
OUT = os.path.join(ROOT, 'docs/sources/data')
SRC = '《道门定制》十卷，宋吕元素集成校定（正统道藏影印本，台账 B055，道门定制.pdf 162 页）'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
L = open(KB, encoding='utf8').read().split('\n')
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]


def md_tables():
    """知识库全部 markdown 表：(行号, 所在小节标题, 表头, 行)。"""
    out, head, i = [], '', 0
    while i < len(L):
        if L[i].startswith('#') or L[i].startswith('**'):
            head = L[i].strip('#* ').split('**')[0]
        if L[i].startswith('|') and i + 1 < len(L) and re.match(r'^\|[-| ]+\|$', L[i + 1]):
            hdr = [c.strip() for c in L[i].strip('|').split('|')]
            rows, j = [], i + 2
            while j < len(L) and L[j].startswith('|'):
                rows.append([c.strip() for c in L[j].strip('|').split('|')])
                j += 1
            out.append((i + 1, head, hdr, rows))
            i = j
            continue
        i += 1
    return out


T = md_tables()
def table(header0):
    hits = [t for t in T if '|'.join(t[2]).startswith(header0)]
    assert len(hits) == 1, (header0, len(hits))
    return hits[0]


def dump(name, obj, txt_lines):
    obj = {'_source': SRC, '_review': REVIEW, **obj}
    with open(os.path.join(OUT, f'B055-{name}.json'), 'w', encoding='utf8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, f'B055-{name}.txt'), 'w', encoding='utf8') as f:
        f.write(f'# B055 {name}（{SRC}）\n# {REVIEW}\n\n' + '\n'.join(txt_lines) + '\n')
    print('wrote', name)


# ---------- 1. 页码对应（S1：版心逐页看图核过，见 banxin_compact.py 产出 c01–c06） ----------
JUAN_YE = {'序': 1, '一': 44, '二': 22, '三': 57, '四': 33, '五': 20, '六': 15, '七': 37, '八': 46, '九': 27, '十': 13}
def leaf(p):
    """返回 (上栏, 下栏)，各为 (卷, 叶) 或 None。"""
    seg = [(2, 23, '一', lambda p: 2 * p - 3), (24, 34, '二', lambda p: 2 * (p - 24) + 1), (35, 62, '三', lambda p: 2 * (p - 35) + 1),
           (66, 81, '四', lambda p: 2 * (p - 66) + 2), (82, 91, '五', lambda p: 2 * (p - 82) + 1), (92, 98, '六', lambda p: 2 * (p - 92) + 1),
           (100, 117, '七', lambda p: 2 * (p - 100) + 2), (120, 141, '八', lambda p: 2 * (p - 120) + 2), (143, 155, '九', lambda p: 2 * (p - 143) + 2),
           (156, 161, '十', lambda p: 2 * (p - 156) + 1)]
    special = {1: (None, ('序', 1)), 63: (('三', 57), None), 64: (None, None), 65: (None, ('四', 1)), 99: (('六', 15), ('七', 1)),
               118: (None, None), 119: (None, ('八', 1)), 142: (('八', 46), ('九', 1)), 162: (('十', 13), None)}
    if p in special:
        return special[p]
    for a, b, j, f in seg:
        if a <= p <= b:
            return (j, f(p)), (j, f(p) + 1)
    raise ValueError(p)
NOTE = {1: '上栏为卷一至三书签（丙一—丙三）', 63: '下栏空白', 64: '全页空白（影印隔页）', 65: '上栏为卷四至七书签', 118: '全页空白（仅透印）',
        119: '上栏为卷八至十书签', 162: '下栏空白；卷十终', 125: '上栏版心墨淡，按前后页推定卷八第十二', 99: '卷六终、卷七起', 142: '卷八终、卷九起'}
yema = []
for p in range(1, 163):
    t, b = leaf(p)
    yema.append({'pdf': p, 'yingyin': p + 392, 'top': t and f'卷{t[0]}·叶{t[1]}' if t and t[0] != '序' else ('序·叶1' if t else None),
                 'bottom': (f'卷{b[0]}·叶{b[1]}' if b[0] != '序' else '序·叶1') if b else None, 'note': NOTE.get(p, '')})
dump('yema', {'_method': '每页上下两栏各为原书一叶，版心「道門定制 卷X 第N」逐页看图核过（banxin_compact.py 产出 6 张总图）；右下影印页码＝PDF 页＋392（0393–0554）。',
              'juan_ye': JUAN_YE, 'pages': yema},
     [f"p{r['pdf']:03d}｜影印{r['yingyin']:04d}｜上 {r['top'] or '—'}｜下 {r['bottom'] or '—'}{'｜' + r['note'] if r['note'] else ''}" for r in yema])

# ---------- 2. 日时禁忌 T01–T68 ----------
ln, _, hdr, rows = table('编号|卷/篇|PDF页')
rishi = [dict(zip(['id', 'pian', 'pages', 'tiaojian', 'guiding', 'liyou', 'yuanwen', 'lei'], r)) for r in rows]
for r in rishi:
    r['pages'] = [int(x) for x in re.findall(r'\d+', r['pages'])]
    r['guiding'] = r['guiding'].replace('**', '')
    r['tiaojian'] = r['tiaojian'].replace('**', '')
dump('rishi', {'_note': '凡涉及日、时、月、旬、节气、三元三会八节、本命、干支、建除神煞的规定全列；类：规则／例外／格式／名目／方位／议／存疑。原文只引短语。',
               'items': rishi},
     [f"{r['id']}｜{r['pian']}｜p{','.join(map(str, r['pages']))}｜{r['tiaojian']}｜{r['guiding']}｜理由：{r['liyou']}｜{r['yuanwen']}｜{r['lei']}" for r in rishi])

# ---------- 3. 章末宫、曹、玉女；天门开时 ----------
_, _, _, g = table('月|宫')
gongfen = [{'yue': r[0], 'gong': r[1]} for r in g]
_, _, _, c = table('日|曹·宫|日|曹·宫')
caoju = sorted([{'ri': int(r[k]), 'cao_gong': r[k + 1]} for r in c for k in (0, 2, 4)], key=lambda x: x['ri'])
_, _, h, y = table('旬|甲子')
yunu = [{'xun': h[k], 'yunu': y[0][k], 'zuoyou': '左灵飞' if k <= 3 else '右灵飞'} for k in range(1, 7)]
YANG = '子寅辰午申戌'
tianmen = [{'rizhi': z, 'yinyang': '阳日' if z in YANG else '阴日', 'kai': [h for h in ZHI if (h in YANG) != (z in YANG)]} for z in ZHI]
dump('zhangmo', {
    '_pages': '卷一 p6（天门开时）、p8（宫分、曹局、玉女，依朱洞微《旨要》契勘）、p10（年号式）',
    'gongfen_by_month': gongfen, 'caoju_by_day': caoju, 'yunu_by_xun': yunu,
    'yunu_note': '出玉清大洞箓；上三部（甲子、甲戌、甲申）左灵飞玉女，下三部右灵飞玉女（p8 小注；卷三第 97 狀同）',
    'tianmen_kai': {'rule': '阳日（子寅辰午申戌）当阴时天门开，阴日当阳时天门开；原注举例阳日酉、亥时，阴日子、戌时（p6）', 'by_rizhi': tianmen},
    'nianhao': '太岁甲子年某月朔某日甲子某时于醮坛中拜上（p10）'},
    ['宫分（按月）'] + [f"  {r['yue']}：{r['gong']}" for r in gongfen] + ['曹局（按日）'] + [f"  {r['ri']:>2} 日：{r['cao_gong']}" for r in caoju]
    + ['玉女（按旬）'] + [f"  {r['xun']}旬：{r['yunu']}玉女（{r['zuoyou']}）" for r in yunu]
    + ['天门开时（按日支）'] + [f"  {r['rizhi']}日（{r['yinyang']}）：{''.join(r['kai'])}时" for r in tianmen])

# ---------- 4. 六十甲子神官、司命日 ----------
_, _, h, rows = table('甲子旬|甲戌旬')
shen = []
for r in rows:
    for k, cell in enumerate(r):
        gz, name, n = cell.split()
        shen.append({'ganzhi': gz, 'xun': h[k], 'name': name, 'congguan': int(n)})
shen.sort(key=lambda x: JIAZI.index(x['ganzhi']))
SIMING = {'水': ['己丑', '乙未'], '木': ['庚申', '辛酉'], '火': ['壬子', '癸丑'], '土': ['甲寅', '乙卯'], '金': ['丙午', '丁巳']}
dump('liujia', {
    '_pages': '卷七 六甲救病章 p104 下–p106 上（神官）、p106 上小注（司命日），2026-12-14 逐格对图',
    'shenguan': shen, 'shenguan_note': '每旬十神官各领官将百二十人、兵士十万人；数字为从官人数',
    'siming_by_nayin': SIMING,
    'siming_note': '此章救危疾、制群邪、救身神、和正炁；若遇病者司命日拜章尤善；若未可遇、急欲上章救病，卜吉日为之（p106 小注）',
    'zhangxin': ['白素四十尺', '禄米一石二斗', '命钱一千二百文', '代形衣两件', '奏纳司命六甲六丁等钱马七十分']},
    [f"{s['ganzhi']}（{s['xun']}）{s['name']} 从官{s['congguan']}" for s in shen]
    + ['司命日（病者纳音）'] + [f'  {k}命：{"、".join(v)}' for k, v in SIMING.items()])

# ---------- 5. 三份七十二位名单 ----------
def kb_list(prefix):
    line = [l for l in L if l.startswith(prefix)][0]
    return re.split(r'\*\*：', line, 1)[1]
body = re.sub(r'（[^）]*）', '', kb_list('**安宅七十二位神')).rstrip('。')
anzhai = [x.replace('*', '') for x in re.split('[、；]', body) if x.strip()]
JIULEI = ['色润', '刚色', '石脂色', '润泽', '金粟泽', '金刚铁泽', '水制泽', '大风泽', '洞渊无色纲维']
anfen = {'zhengwei': ['土府太皇君', '阴阳元君', '蒿里老人'] + [f'第{"一二三四五六七八九"[i]}垒{n}地土皇君' for i, n in enumerate(JIULEI)]
         + ['土中司命神', '五土眷属神', '皇德地元庭上皇', '元德地元卿', '帝德地虎口土龙君', '王德地元心土大将军', '原德地元福土令', '水德地土下令长',
            '里德地始甲土父母', '福德地始玄土宗正', '昌德地土下二千石君', '东方甲乙寅卯木神', '南方丙丁巳午火神', '西方庚辛申酉金神', '北方壬癸亥子水神',
            '中央戊己辰戌丑未土神', '九宫贵神', '八卦大神', '太阴太阳神', '日游月建神', '今年太岁神', '当处土地神'],
         'neicong17': [x + '山神' for x in '天柱 功曹 官国 寇带 大墓 小墓 句陈 沐浴 天劫 刑劫 地劫 地尸 传送 伏尸 谷将 始生 天仓'.split()],
         'waicong21': [x + '山神' for x in '青龙 白虎 朱雀 玄武 天牢 司命 行痕 了戾 印山 笏山 绶山 大德 钩锁 玉堂 金锧 天门 华盖 生炁 死炁 阳炁 阴炁'.split()]}
body = re.sub(r'（[^）]*）', '', kb_list('**更籍醮地府七十二司圣位')).rstrip('。')
difu = [f'地府管{x.strip()}案判官' for x in body.split('；') if x.strip()]
dump('shenwei', {
    '_pages': '卷九 p145 上–p148 上（安宅、安坟、地府七十二司），2026-12-14 逐位对图；卷二 p24（九皇）；卷九 p155（冢讼灯牌）',
    'anzhai72': anzhai, 'anzhai_note': '或作五狀、四狀、两狀（p145 小注）', 'anfen72': anfen, 'difu72si': difu},
    ['安宅七十二位神：' + '、'.join(anzhai), '安坟神位七十二分·正位：' + '、'.join(anfen['zhengwei']),
     '  内从十七将：' + '、'.join(anfen['neicong17']), '  外从二十一将：' + '、'.join(anfen['waicong21']), '更籍醮地府七十二司：' + '、'.join(difu)])

# ---------- 6. 其余全部表格（逐卷） ----------
USED = {'编号|卷/篇|PDF页', '月|宫', '日|曹·宫|日|曹·宫', '旬|甲子', '甲子旬|甲戌旬', 'PDF页|卷·叶', '卷|PDF 页|原书叶', '页|位置|问题'}
rest = [t for t in T if not any('|'.join(t[2]).startswith(u) for u in USED)]
juanbiao = [{'kb_line': ln, 'section': sec, 'header': hdr, 'rows': rows} for ln, sec, hdr, rows in rest]
txt = []
for t in juanbiao:
    txt += [f"## {t['section']}（知识库第 {t['kb_line']} 行）", '｜'.join(t['header'])] + ['｜'.join(r).replace('**', '') for r in t['rows']] + ['']
dump('juanbiao', {'_note': '知识库各卷其余表格原样转机读（表头、行）；书章法、封函、九皇圣号、诸章、诸牒、三府龙简神位、真文告词、黄箓都疏程序、九时诵经、斋品、醮品、卷七诸章、八威、八牓、十牓、四门牓、削过玉文、职牓等',
                  'tables': juanbiao}, txt)

# ---------- 7. 疑误 ----------
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from yiwu_data import YIWU  # noqa: E402
dump('yiwu', {'_note': '原书疑误、存疑与首轮误录，逐条结论（2026-12-14 逐条看图，放大 2–3.5 倍）', 'items': YIWU},
     [f"{y['id']}｜p{y['page']}｜{y['where']}｜问题：{y['issue']}｜结论：{y['verdict']}｜据：{y['basis']}" for y in YIWU])
