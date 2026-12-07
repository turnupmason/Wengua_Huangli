"""B095《易经与起名》合并表：把分在多份 JSON 的同类表各合成一份完整表并自检（原分段 JSON 保留不动）。

用法：python -X utf8 -I merge_all.py [仓库根]
须在各分段生成脚本（build_*.py、zidian_p314.py）之后运行（读它们写出的 JSON）。
输出（docs/sources/data/）：
  B095-zidian.json         附录字库 1280 条（p275 凡例＋p276–p331，2–27 画），字段统一
  B095-guazi.json          第七章六十四卦起名用字：64 卦、393 条，字段统一
  B095-shengxiao-full.json 第五章十二生肖宜忌字根：12 个
  B095-81shu-full.json     1–81 数：书页 44 三类表与书页 72 起详解并列，不一致处逐条列出（不替作者统一）
书页换算（逐页页脚）：p013–p116 −12；缺书页 105；p117–p189 −11；缺书页 179；p190–p331 −10。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
"""
import collections, json, pathlib, sys

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
load = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
WX = '金木水火土'
SRC = {'书名': '易经与起名', '著者': '齐斌编著', '出版社': '中国商业出版社', '出版': '2010.05（据 p332 数字图书馆信息页；扫描本无版权页）',
       '台账': 'B095', '版权': '现代著作，有版权。字、笔画、五行、男女标注、等级、字根等事实属性照书；「要点」是整理者自拟关键词，不录判语原文。'}


def shuye(p):
    return p - (12 if p <= 116 else 11 if p <= 189 else 10)


def dump(name, obj):
    (D / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


SEX = {'': None, None: None, '男': '男', '女': '女', '女不宜': '女不宜', '忌女': '女不宜', '用于男名': '男', '用于女名': '女'}
# 警示词：两段字库脚本所用词表的并集，再补 p275 段要点里的缩写（忌车水、牢狱、克夫、常人难承…）
WARN = ['刑偶', '克偶', '伤子', '欠子', '刑克', '克父', '伤母', '刑夫', '克夫', '伤妻', '短寿', '短命', '体弱', '身弱', '多病', '多疾',
        '病厄', '精神病', '破相', '犯破', '刀伤', '多灾', '灾厄', '多厄', '孤独', '缘薄', '兄弟无', '难幸福', '不幸', '爱情厄', '爱情烦恼',
        '爱情失败', '为爱情伤身', '重情失败', '再嫁', '守寡', '薄幸', '常人难承', '福重难承', '忌车', '忌水', '牢狱', '潦倒', '劳而无功',
        '怀才不遇', '有才无运', '困苦', '穷苦', '恶死', '双妻', '命硬', '不祥', '难成功', '孑然一身', '无运', '离乱', '浮沉不定', '损丁']

# ======================================================== 1. 字库
z1, z2, z3 = load('B095-zidian-p275.json'), load('B095-zidian-p295.json'), load('B095-zidian-p314.json')
# 09 段疑点 3 所列组号与康熙不合的字（p314 段 JSON 未逐条记，这里补）
DOUBT314 = {'耶': '常见康熙 9 画，书列 14', '款': '常见康熙 12 画，书列 15', '睿': '常见康熙 14 画，书列 16', '筱': '常见康熙 13 画，书列 16',
            '锡': '錫 16 画，书列 17', '链': '鏈 19 画，书列 17', '瑾': '王还原玉 5 计 16，书列 15（未还原）',
            '历': '歷／曆 16 画，书列 15', '爵': '康熙 18 画，书列 17', '衬': '襯 22 画（衣 6），书列 21', '龄': '齡 20 画，书列 19',
            '续': '續 21 画，书列 20', '麟': '康熙 23 画，书列 22', '体': '體 23 画，书列 22', '显': '顯 23 画，书列 22',
            '篷': '康熙 17 画（竹部，辶不还原），书列 20（似把辶算 7）'}
zi = []
for e in z1['entries']:
    r = {'字': e['字'], '笔画': e['笔画'], '五行': e['五行'], '性别': SEX[e['性别']], '要点': e['要点'], '页': e['页码'], '书页': e['书页']}
    if (c := e.get('笔画核对')):
        r['笔画口径' if c.startswith('数字按数值') else '康熙疑异'] = c
    zi.append(r)
for e in z2['entries']:
    r = {k: e[k] for k in ('字', '笔画', '五行', '要点', '页', '书页')}
    r['性别'] = SEX[e['性别']]
    for k in ('康熙疑异', '备注'):
        if e.get(k):
            r[k] = e[k]
    zi.append(r)
for e in z3['items']:
    r = {'字': e['字'], '笔画': e['康熙笔画'], '五行': e['五行'], '性别': SEX[e['用名']], '要点': e['要点'], '页': e['页'], '书页': e['书页']}
    if e['字'] in DOUBT314:
        r['康熙疑异'] = DOUBT314[e['字']]
    zi.append(r)
for r in zi:
    r['警示'] = [w for w in WARN if w in r['要点']] + (['女性不宜'] if r['性别'] == '女不宜' else [])
cnt = collections.Counter(r['字'] for r in zi)
for r in zi:
    if cnt[r['字']] > 1:
        r['备注'] = (r.get('备注', '') + '；' if r.get('备注') else '') + '书中重出（p291 列 9 画木，p294 又列 9 画土），两条照录'

# 自检
assert (len(z1['entries']), len(z2['entries']), len(z3['items'])) == (456, 457, 367)
assert len(zi) == 1280
assert {c for c, n in cnt.items() if n > 1} == {'禹'} and cnt['禹'] == 2, '重字只应有「禹」'
assert all(len(r['字']) == 1 and isinstance(r['笔画'], int) and r['笔画'] > 0 for r in zi)
assert all(r['五行'] in WX and r['性别'] in (None, '男', '女', '女不宜') and r['要点'] for r in zi)
assert all(276 <= r['页'] <= 331 and r['书页'] == r['页'] - 10 for r in zi)
assert all(a['页'] <= b['页'] and a['笔画'] <= b['笔画'] for a, b in zip(zi, zi[1:])), '按页序笔画应单调不减'
groups = collections.OrderedDict()
for r in zi:
    groups.setdefault(r['笔画'], []).append(r)
assert list(groups) == list(range(2, 28)), f'笔画组应为 2–27 连续：{list(groups)}'
bad_order = {}
for n, rs in groups.items():
    idx = [WX.index(r['五行']) for r in rs]
    if idx != sorted(idx):
        bad_order[n] = ''.join(r['五行'] for r in rs if r['五行'])
# 组内 金木水火土 次序：只允许已登记的三处例外（4 画「巴」水排在土后；26、27 画组内乱序）
assert set(bad_order) == {4, 26, 27}, f'组内五行次序例外：{sorted(bad_order)}'
assert sum(1 for r in zi if r.get('康熙疑异')) == 11 + 16 + 16  # p275 段 11、p295 段 16、p314 段 16
for c, s in (('耶', 14), ('篷', 20), ('乃', 13), ('后', 9)):
    assert any(r['字'] == c and r['笔画'] == s for r in zi), c

stat = {f'{n}画': dict(collections.Counter(r['五行'] for r in rs)) for n, rs in groups.items()}
dump('B095-zidian.json', {
    'source': SRC,
    'pages': 'PDF p275–p331 ＝ 书页 265–321（PDF 页 − 10）。p275 附录标题与凡例；p276–p331 字库 2–27 画；p332 数字图书馆信息页无字条。',
    'chapter': '附录：起名常用字的命理、笔画数及其五行属性（以康熙字典之繁体字为准）',
    'stroke_basis': '书中自定：附录标题称「以康熙字典之繁体字为准」，字头印简体，笔画＝所在「N 画」组号。多数合康熙繁体并部首还原'
                    '（氵4 扌4 忄4 王(玉)5 礻5 艹6 月(肉)6 辶7 右阝7 左阝8）；数字字按数值计（二2…十10）；'
                    '43 字与康熙不合（见各条「康熙疑异」与 kangxi_doubts），照书不改。第四章 p056–p057 另有明文笔画原则（见 B095-81shu-sanlei.json stroke_basis）。',
    'wuxing_basis': '书只在凡例给「字形五行歌」（fanli），字库各字不说依据；整理者核对：与字形歌对不上，大体合声母（字音）五行，'
                    '夹杂字义、部首与说不出理由的例外，不能用一条规则复现。程序只能查表，不能推。',
    'fields': {'字': '字头（书印简体）', '笔画': '书中组号', '五行': '书注', '性别': '男／女＝书注用于男名／女名；女不宜＝书注女人不宜用；null＝未注',
               '要点': '整理者自拟关键词（非原文）', '警示': '从要点机械抽出的不利提示词', '页': 'PDF 页', '书页': '页脚页码',
               '康熙疑异': '整理者按常见康熙笔画核对与书不合处（待人工核）', '笔画口径': '数字字按数值计的说明', '备注': '印刷情况、重出'},
    'fanli': z1['fanli'],
    'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。由 B095-zidian-p275.json（456）、-p295.json（457）、-p314.json（367）合并，'
            '原三份保留。字段名已统一（原 p314 段「康熙笔画」「用名」→「笔画」「性别」；原 p275 段「页码」「笔画核对」→「页」「康熙疑异／笔画口径」；'
            '「警示」按统一词表重抽）。「禹」书中重出两条（木、土）照录。组内五行次序例外：4 画「巴」、26 画、27 画。',
    'count': len(zi),
    'stat_笔画_五行': stat,
    'kangxi_doubts': [{'字': r['字'], '书': r['笔画'], '核对': r['康熙疑异'], '页': r['页']} for r in zi if r.get('康熙疑异')],
    'entries': zi,
})
ZD = {}
for r in zi:
    ZD.setdefault(r['字'], r)

# 书中例名回验（第一、四章例名用字凡在字库里的，按字库笔画与本书五格公式重算）
def wuge(s, g):
    return {'天': s[0] + 1 if len(s) == 1 else sum(s), '人': s[-1] + g[0], '地': g[0] + 1 if len(g) == 1 else sum(g),
            '外': s[0] + g[-1], '总': sum(s) + sum(g)}


def wx(n):
    return '木木火火土土金金水水'[(n - 1) % 10]


st = lambda s: [ZD[c]['笔画'] for c in s]
assert wuge(st('高'), st('美娟')) == {'天': 11, '人': 19, '地': 19, '外': 20, '总': 29}  # p026，外格＝姓首＋名末＝20
w = wuge(st('徐'), st('彩婷'))                                                          # p060：书地 23、总 33 合；书称人格 23，算得 21
assert (w['地'], w['总'], w['人']) == (23, 33, 21)
w = wuge(st('洪'), st('秀全'))                                                          # p061：书天格木、人格阳金、地格阳火
assert (wx(w['天']), wx(w['人']), wx(w['地'])) == ('木', '金', '火') and w['人'] % 2 and w['地'] % 2
assert wuge(st('李'), st('二平'))['总'] == 14                                           # p055

# ======================================================== 2. 六十四卦用字
STD = ('乾乾乾 坤坤坤 屯震坎 蒙坎艮 需乾坎 讼坎乾 师坎坤 比坤坎 小畜乾巽 履兑乾 泰乾坤 否坤乾 同人离乾 大有乾离 谦艮坤 豫坤震 '
       '随震兑 蛊巽艮 临兑坤 观坤巽 噬嗑震离 贲离艮 剥坤艮 复震坤 无妄震乾 大畜乾艮 颐震艮 大过巽兑 坎坎坎 离离离 咸艮兑 恒巽震 '
       '遁艮乾 大壮乾震 晋坤离 明夷离坤 家人离巽 睽兑离 蹇艮坎 解坎震 损兑艮 益震巽 夬乾兑 姤巽乾 萃坤兑 升巽坤 困坎兑 井巽坎 '
       '革离兑 鼎巽离 震震震 艮艮艮 渐艮巽 归妹兑震 丰离震 旅艮离 巽巽巽 兑兑兑 涣坎巽 节兑坎 中孚兑巽 小过艮震 既济离坎 未济坎离').split()
STD = {i + 1: (s[:-2], s[-2], s[-1]) for i, s in enumerate(STD)}  # 卦序 → (卦名, 下卦, 上卦)
assert len(STD) == 64
g1, g2, g3, g4 = load('B095-guazi-p157-p168.json'), load('B095-guazi-p169.json'), load('B095-六十四卦起名用字-p211.json'), load('B095-六十四卦起名用字-p253.json')
gua, items = [], []
for x in g1['gua']:
    n, lo, up = x['卦序'], STD[x['卦序']][1], STD[x['卦序']][2]
    if x['卦象'].startswith('上'):
        assert x['卦象'] == f'上{up}下{lo}', x
    gua.append({'卦序': n, '节号': n + 1, '卦': x['卦'], '节题': x['卦题'], '下卦': lo, '上卦': up, '起PDF页': x['pdf_page'],
                '起书页': shuye(x['pdf_page']), '象曰_照印': x['象曰_照印'], '卦辞_照印': x['卦辞'], '缺页': None, '印误': x['印误'] or None})
for e in g1['items']:
    items.append({'卦序': e['卦序'], '卦': e['卦'], '字': e['字'], '笔画': e['笔画_书'], '五行': e['五行_书'], '性别': SEX[e['性别_书']],
                  '要点': e['断语关键词'], '页': e['pdf_page'], '书页': e['book_page']})
for x in g2['gua']:
    start = x['标题PDF页'] or (168 if x['卦'] == '讼' else None)
    gua.append({'卦序': x['卦序'], '节号': x['目录号'], '卦': x['卦'], '节题': x['小标题'], '下卦': x['下卦'], '上卦': x['上卦'],
                '起PDF页': start, '起书页': x['书页'], '象曰_照印': x['象曰'], '卦辞_照印': x['卦辞'],
                '缺页': '书页 179 扫描缺页：标题、卦象、象曰、卦辞、爻辞、释义前半缺；p190 存释义末段、哲理与用字' if x['卦'] == '蛊' else None,
                '印误': None})
for e in g2['entries']:
    n = next(x['卦序'] for x in g2['gua'] if x['卦'] == e['卦'])
    r = {'卦序': n, '卦': e['卦'], '字': e['字'], '笔画': e['笔画'], '五行': e['五行'], '性别': SEX[e['性别']], '要点': e['要点'],
         '页': e['页码'], '书页': shuye(e['页码'])}
    for k in ('笔画核对', '备注'):
        if e.get(k):
            r[k] = e[k]
    items.append(r)
for g in (g3, g4):
    for x in g['gua']:
        gua.append({'卦序': x['king_wen'], '节号': x['section'], '卦': x['name'], '节题': x['title'], '下卦': x['lower'], '上卦': x['upper'],
                    '起PDF页': x['pdf_page'], '起书页': x['book_page'], '象曰_照印': None, '卦辞_照印': None, '缺页': None, '印误': None})
    for e in g['chars']:
        r = {'卦序': e['section'] - 1, '卦': e['gua'], '字': e['char'], '笔画': e['strokes'], '五行': e['wuxing'], '性别': SEX[e['gender']],
             '要点': e['keywords'], '出处': e['from'], '标记': e['flags'], '页': e['pdf_page'], '书页': e['book_page']}
        if e.get('stroke_check'):
            r['笔画核对'] = e['stroke_check']
        items.append(r)
gua.sort(key=lambda x: x['卦序'])
by = collections.defaultdict(list)
for r in items:
    by[r['卦序']].append(r['字'])
for x in gua:
    x['用字'] = by[x['卦序']]

# 自检
assert [x['卦序'] for x in gua] == list(range(1, 65)), '64 卦不齐'
for i, x in enumerate(gua):
    name, lo, up = STD[x['卦序']]
    assert (x['卦'], x['下卦'], x['上卦']) == (name, lo, up), (x['卦'], x['下卦'], x['上卦'], STD[x['卦序']])
    assert x['节号'] == x['卦序'] + 1 and len(x['用字']) >= 2, x['卦']
    if x['起PDF页']:
        assert x['起书页'] == shuye(x['起PDF页']), x['卦']
        nxt = next((y['起PDF页'] for y in gua[i + 1:] if y['起PDF页']), 275)  # 蛊卦起页缺，取下一卦
        assert all(x['起PDF页'] <= r['页'] <= nxt for r in items if r['卦序'] == x['卦序']), x['卦']
assert [x['卦'] for x in gua if x['缺页']] == ['蛊']
assert len(items) == 55 + 165 + 120 + 53 == 393
assert all(r['书页'] == shuye(r['页']) and 158 <= r['页'] <= 274 for r in items)
assert all(len(r['字']) == 1 and r['要点'] for r in items)
assert all(r['五行'] in WX for r in items if r['五行']) and sum(not r['五行'] for r in items) == 2          # 宗、振 书未注
assert all(isinstance(r['笔画'], int) and r['笔画'] > 0 for r in items if r['笔画'] is not None)
assert sum(r['笔画'] is None for r in items) == 5                                                       # 历宜俭政育 书未注
assert all(r['性别'] in (None, '男', '女', '女不宜') for r in items)
# 与字库同字比对（只报告，不断言：书内前后不一照录）
diff = [(r['卦'], r['字'], r['笔画'], r['五行'], ZD[r['字']]['笔画'], ZD[r['字']]['五行']) for r in items
        if r['字'] in ZD and r['字'] != '禹' and (r['笔画'], r['五行']) != (ZD[r['字']]['笔画'], ZD[r['字']]['五行'])]
same = sum(1 for r in items if r['字'] in ZD)
dump('B095-guazi.json', {
    'source': SRC,
    'pages': 'PDF p156–p274 ＝ 书页 145–264（第七章；p157–p189 PDF−11，书页 179 缺，p190–p274 PDF−10）',
    'chapter': '第七章 认识易经六十四卦 择取其中佳名',
    'stroke_basis': '书中自定、口径不一：多数合康熙繁体并部首还原，但有一批同简体（贞6 过6 时7 遁12 遇12 萃11 治8 历4 铉10 之3 等）、'
                    '有的与两种口径都不合（亨8 介3 鸣13 颐17 实15 离18 嘉11 斗10 等）；同字与附录字库也有不一。App 不宜直接用本表笔画计五格。',
    'wuxing_basis': '书不说明；同字多与附录字库一致（卦中用字判语取自字库同一套字条），少数不一致见 vs_zidian。',
    'fields': {'卦序': '通行（文王）卦序', '节号': '书中节号＝卦序＋1', '字': '用字', '笔画': '书注（null＝书未注）', '五行': '书注（null＝书未注）',
               '性别': '男／女／女不宜（书注）；null＝未注', '要点': '整理者自拟关键词', '出处': '整理者核对取自本卦哪句（仅 p211、p253 两段有）',
               '标记': '判语中的特殊格（仅 p211、p253 两段有）', '页': 'PDF 页', '书页': '页脚页码'},
    'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。由 B095-guazi-p157-p168.json（5 卦 55 条）、-p169.json（24 卦 165 条）、'
            'B095-六十四卦起名用字-p211.json（23 卦 120 条）、-p253.json（12 卦 53 条）合并，原四份保留。上下卦按通行卦象逐卦断言。'
            '蛊卦书页 179 扫描缺页（用字在 p190 完整）。p157 段「象曰／卦辞」照印录入，p211、p253 段未录经文（见分段稿 06、07 正文）。',
    'count': len(items),
    'vs_zidian': {'同字条数': same, '笔画或五行不一': [dict(zip(('卦', '字', '卦中笔画', '卦中五行', '字库笔画', '字库五行'), t)) for t in diff]},
    'gua': gua,
    'items': items,
})

# ======================================================== 3. 生肖
s1, s2 = load('B095-shengxiao.json'), load('B095-shengxiao-2.json')
sx = []
for it in s1['items'] + s2['items']:
    r = {k: v for k, v in it.items() if k != 'dizhi'}
    r.setdefault('book_pages', [shuye(p) for p in it['pdf_pages']])
    r.setdefault('性格要点', None)
    r['缺页'] = '书页 105 扫描缺页：宜用（3）例字以下、忌用（1）–（6）前半缺' if it['地支'] == '卯' else None
    sx.append(r)
ZHI, XIAO = '子丑寅卯辰巳午未申酉戌亥', '鼠牛虎兔龙蛇马羊猴鸡狗猪'
assert [r['地支'] for r in sx] == list(ZHI) and [r['生肖'] for r in sx] == list(XIAO), '12 生肖不齐'
for r in sx:
    assert r['宜用字根'] and r['忌用字根'] and r['分组'], r['生肖']
    assert all(y['干支年'][1] == r['地支'] for y in r['出生年份段_书']), r['生肖']
    assert all(len(c) == 1 for c in r['宜用例字'] + r['忌用例字']), r['生肖']
dump('B095-shengxiao-full.json', {
    'source': SRC, 'pages': 'PDF p107–p135 ＝ 书页 95–124（p116 及以前 PDF−12；缺书页 105；p117 起 PDF−11）',
    'chapter': '第五章 十二生肖与起名',
    'stroke_basis': '本表不涉笔画；字根按字形部件（另有字义、谐音），例字为简体照印。',
    'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。由 B095-shengxiao.json（子—未 8 个）与 -2.json（申—亥 4 个）合并，原两份保留；'
            '申—亥四个原文件无 book_pages、性格要点字段，book_pages 按 PDF−11 补算，性格要点见分段稿 04（此处 null）。'
            '书中年份段以农历正月初一换年，5 行与历算差一天（check_years_p085_p126.cjs）；程序应以历法库求生肖，不用书中年份表。',
    'items': sx,
})

# ======================================================== 4. 81 数
a, b = load('B095-81shu-sanlei.json'), load('B095-81shu-xiangjie.json')
same_tier = lambda s, x: s == x or (s == '半吉半凶' and x == '半吉')
nums, diffs = [], []
for s, x in zip(a['numbers'], b['numbers']):
    assert s['数'] == x['数'] and s['五行'] == x['五行（个位）']
    ok = same_tier(s['类'], x['吉凶_书'])
    nums.append({'数': s['数'], '五行': s['五行'], '阴阳': s['阴阳'], '三类表_书页44': s['类'], '详解_书页73起': x['吉凶_书'], '两表一致': ok,
                 **{k: x[k] for k in ('要点', '题旨', '含义要点', '基业', '家庭', '健康', '男女差别', '先天五行条件')},
                 '页': x['pdf_pages'], '书页': x['book_pages']})
    if not ok:
        diffs.append({'数': s['数'], '三类表': s['类'], '详解': x['吉凶_书']})
assert [n['数'] for n in nums] == list(range(1, 82))
assert [d['数'] for d in diffs] == [3, 4, 6, 7, 25, 27, 29, 38, 39, 40, 55, 58, 61, 67, 71, 73, 77, 78], diffs
assert all(b2 == shuye(p) for n in nums for p, b2 in zip(n['页'], n['书页']))
dump('B095-81shu-full.json', {
    'source': SRC, 'pages': 'PDF p056（书页 44）三类表；PDF p059–p060（书页 47–48）女性用数；PDF p085–p104（书页 73–92）逐数详解',
    'stroke_basis': a['stroke_basis'], 'wrap_rule': a['wrap_rule'], 'wuxing_rule': a['wuxing_rule'],
    'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。由 B095-81shu-sanlei.json 与 -xiangjie.json 并列合成，原两份保留。'
            '两套等级同书不一，照录两存，不替作者统一；「半吉半凶」与「半吉」视为同级。三类表 3 同列吉凶、4／38／67 未列。'
            '女性用数三处不一（女性），照录。',
    '两表不一致': diffs,
    '女性': a['女性'],
    'numbers': nums,
})

print(f'字库 {len(zi)} 条（{len(cnt)} 字，禹 重出）；笔画组 2–27；组内五行次序例外 {sorted(bad_order)}；康熙疑异 {sum(1 for r in zi if r.get("康熙疑异"))}')
print(f'六十四卦 64 卦 {len(items)} 条；与字库同字 {same} 条，笔画或五行不一 {len(diff)} 条：' + '、'.join(f'{t[1]}({t[0]} {t[2]}{t[3]}/库 {t[4]}{t[5]})' for t in diff))
print(f'生肖 12；81 数两表不一致 {len(diffs)} 处：' + '、'.join(f"{d['数']}({d['三类表']}/{d['详解']})" for d in diffs))
print('例名回验（字库笔画＋本书五格公式）：p026 女歌手例五格全合（外格 20）；徐彩婷 人格算得 21、书作 23；洪秀全 三才 木金火 合；李二平 总格 14 合')
print('合并自检通过')
