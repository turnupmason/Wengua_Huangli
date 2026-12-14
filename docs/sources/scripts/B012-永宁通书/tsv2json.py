"""B012 天集旧 tsv（docs/sources/data/B012-*.tsv，石印本 PDF 录，由 B085-B012 目录 mkdata.py 生成）转成合 STANDARD 的
B012-tj-*.json；把 2026-12-14 docx 对勘（books/B012/tianji-docx-B.md 第四、八节）定下的改格写进 printed／an。
旧 tsv 原样保留（mkdata.py、assemble.py 仍写它；App 不读）。
用法：python3 -X utf8 -P -E tsv2json.py   （路径按本脚本所在位置推出仓库根）"""
import json, os
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
D = os.path.join(ROOT, 'docs', 'sources', 'data')
SRC = '〔清〕王维德《精校永宁通书》上海广益书局石印本天集（PDF；台账 B012），并以团结出版社李非白话注评本（docx）书页 {} 对勘'
REV = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
DUIKAN = 'docs/sources/books/B012/tianji-docx-B.md'

def read(name):
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(D, name), encoding='utf8') if l.strip()]
    return rows[0], rows[1:]

def build(tsv, out, title, dx_pages, axis, note, meta_cols=('PDF页', '来源'), namefn=None, fix=None):
    head, body = read(tsv)
    keep = [i for i, h in enumerate(head) if h not in meta_cols]
    meta = [i for i, h in enumerate(head) if h in meta_cols]
    name_i, cols = keep[0], keep[1:]
    rows = []
    for r in body:
        row = {'name': namefn(r) if namefn else r[name_i], 'cells': [r[i] for i in cols]}
        for i in meta:
            row['pdf_page' if head[i] == 'PDF页' else 'src'] = r[i]
        rows.append(row)
    t = {'title': title, 'tsv': tsv, 'docx_pages': dx_pages, 'axis': axis, 'columns': [head[i] for i in cols], 'rows': rows}
    if fix:
        fix(t)
    for row in rows:
        assert len(row['cells']) == len(t['columns']), (out, row['name'])
    obj = {'_source': SRC.format(dx_pages), '_review': REV, '_note': note + f'；对勘与改格依据见 {DUIKAN}', 'tables': [t]}
    json.dump(obj, open(os.path.join(D, out), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(out, len(rows), 'rows')

def setcell(t, rowname, col, new, an):
    ci = t['columns'].index(col)
    hits = [r for r in t['rows'] if r['name'] == rowname]
    assert len(hits) == 1, (rowname, len(hits))
    r = hits[0]
    old = r['cells'][ci]
    if old != new:
        r.setdefault('printed', {})[col] = old
        r['cells'][ci] = new
    r.setdefault('an', {})[col] = an

# 1 六十年大利山方向（逐格录；docx 对过 180 格，3 格 docx 误，PDF/tsv 是）
build('B012-dali-shanxiang.tsv', 'B012-tj-dali-shanxiang.json', '选定六十年大利山大利方向定局', '29–31',
      '行＝作事之年；列＝山头（作山看山）、方位（修方看方）、朝向（作向看向）', '逐格照 PDF p16–p18 录；「[?]」「[印似…]」为原录者按语')

# 2 三奇帝星到山（逐格录；推法复算两格改，Y17、Y18）
def fix_sanqi(t):
    setcell(t, '甲申年｜立夏', '丙奇', '乾', '按：PDF 原印「兑」。据 docx 书页 93 作「乾」及表内推法（立夏基巽，前四节加 k）改；对勘疑误 Y17')
    setcell(t, '辛未、壬午、癸巳、乙巳、丙辰年｜秋分', '丙奇', '震', '按：两本皆印「乾」。据书页 92–94 表内推法（秋分基兑，后四节减 k）改；对勘疑误 Y18')
build('B012-sanqi-daoshan.tsv', 'B012-tj-sanqi-daoshan.json', '三奇帝星到山定局', '92–94',
      '行＝同局年份｜八节；列＝乙、丙、丁三奇所到宫', '逐格照 PDF p41–p42 录；docx 与 PDF 432 格逐格对过',
      namefn=lambda r: r[0] + '｜' + r[1], fix=fix_sanqi)

# 3–7 紫白、山家（前人按起例推算，2026-12-14 已逐格对 PDF 与 docx 原印，全合）
for tsv, out, title, pg, axis in [
    ('B012-nianbai-jiugong.tsv', 'B012-tj-nianbai-jiugong.json', '新增三元甲子年家九宫白星定局', '98–99', '行＝入中星；列＝三元年份与九星所到宫'),
    ('B012-yuebai.tsv', 'B012-tj-yuebai.json', '三元白星月家定局', '100', '行＝第几行；列＝三类年之月、入中星、九星所到宫'),
    ('B012-ribai.tsv', 'B012-tj-ribai.json', '三元白星日家定局', '101', '行＝节气段；列＝甲子日入中星、顺逆、九栏星序'),
    ('B012-shibai.tsv', 'B012-tj-shibai.json', '三元白星时家定局', '102', '行＝第几行；列＝三类日之时、冬至后／夏至后入中星、九星所到宫'),
    ('B012-shanjia-baixing.tsv', 'B012-tj-shanjia-baixing.json', '山家白星总局', '103', '行＝山（年月日时支）；列＝入中数、九星所到宫'),
]:
    build(tsv, out, title, pg, axis, '前人按书中起例推算成表；2026-12-14 已逐格对 PDF 与 docx 原印，全合（表头「七赤火」「四绿水」为刻误，见对勘疑误 Y14、Y15）')

# 8 八门定局（日序四处按三日一换推法改，Y19–Y22）
def fix_bamen(t):
    fixes = {
        0: ('甲子、乙丑、丙寅、戊子、己丑、庚寅、癸丑、壬子、甲寅', '补「己丑」：原印在第五组，据三日一换推法（己丑与戊子、庚寅同段）移入本组；对勘疑误 Y19'),
        2: ('庚午、辛未、壬申、甲午、乙未、庚申、己未、丙申、戊午', '原印「乙未（重出）」据 docx 书页 107 改「己未」（Y22）；「癸卯」移入第六组（Y20）'),
        3: ('癸酉、甲戌、乙亥、丁酉、戊戌、己亥、辛酉、壬戌、癸亥', '原印「戊午」据三日一换推法改「戊戌」；对勘疑误 Y21'),
        4: ('丙子、丁丑、戊寅、庚子、辛丑、壬寅', '「己丑」移入第一组；对勘疑误 Y19'),
        5: ('己卯、庚辰、辛巳、癸卯、甲辰、乙巳', '补「癸卯」：原印在第三组，据推法（癸卯与壬寅、甲辰同段）移入本组；对勘疑误 Y20'),
    }
    for i, (new, an) in fixes.items():
        r = t['rows'][i]
        r['printed_name'] = r['name']
        r['name'] = new
        r['an_name'] = an
build('B012-bamen.tsv', 'B012-tj-bamen.json', '八门定局', '107–108',
      '行名＝值此局之日（原印日序有四处错乱，name 为改后，printed_name 为原印）；列＝八门所到宫', '门位 64 格逐格对 PDF p46–p47 与 docx，全合', fix=fix_bamen)

# 9 命活禄马贵人（600 行按规则推算；2026-12-14 已全 60 年逐格对 PDF，docx 对甲子至庚申 57 年＋书页 130 辛酉至癸亥）
PRINTED = [  # (年, 命干, 列, PDF 原印, docx 原印, 疑误号)
    ('丙寅', '辛', '贵人1', '坎', '坤', 'Y25'), ('丙寅', '癸', '贵人2', '坎', '坎', 'Y25'),
    ('己卯', '丙', '贵人1', '坤', '坤', 'Y24'), ('己卯', '己', '贵人1', '艮', '中', 'Y24'),
    ('戊戌', '甲', '贵人1', '坤', '坤', 'Y24'), ('戊戌', '乙', '贵人2', '坎', '坎', 'Y25'),
    ('甲辰', '癸', '马(左栏)', '离', '离', 'Y25'), ('壬子', '己', '贵人2', '巽', '巽', 'Y23'),
    ('癸丑', '己', '贵人2', '震', '震', 'Y23'), ('甲寅', '己', '贵人2', '坤', '坤', 'Y23'),
    ('乙卯', '己', '贵人2', '坎', '坎', 'Y23'), ('丙辰', '己', '贵人2', '离', '中', 'Y23'),
    ('丙辰', '庚', '贵人1', '中', '中', 'Y25'), ('丁巳', '己', '贵人2', '艮', '艮', 'Y23'),
    ('戊午', '己', '贵人2', '兑', '兑', 'Y23'), ('己未', '己', '贵人2', '乾', '乾', 'Y23'),
    ('庚申', '己', '贵人2', '中', '中', 'Y23'), ('辛酉', '己', '贵人2', '巽', '巽', 'Y23'),
    ('壬戌', '己', '贵人2', '震', '震', 'Y23'), ('癸亥', '己', '贵人2', '坎', '坎', 'Y23'),
]
DOCX_ONLY = [  # docx 独误，PDF＝推法
    ('丁卯', '甲', '贵人2', '熟'), ('己巳', '丁', '禄', '（空格）'), ('庚午', '丙', '马(右栏)', '竞'), ('乙亥', '丙', '禄', '员'),
    ('甲申', '庚', '马(左栏)', '坤'), ('庚寅', '辛', '禄', '离'), ('壬辰', '己', '禄', '竞'), ('壬寅', '庚', '禄', '中'),
    ('丙午', '戊', '禄', '竞'), ('丁未', '戊', '马(右栏)', '离'), ('庚申', '戊', '马(左栏)', '坤'),
    ('癸亥', '庚', '贵人2', '巽'),  # 书页 130，见 B012-dj1a-minghuo-p130.json
]
def fix_minghuo(t):
    for r in t['rows']:
        r['src'] = '按书页 112–113 起例推算；全格已对 PDF p49–p55 原印（docx 书页 115–130 另对），不合处见 printed/an'
    for y, g, col, pdf, dx, y_ in PRINTED:
        ci = t['columns'].index(col)
        r = next(r for r in t['rows'] if r['name'] == y + g)
        assert r['cells'][ci] not in (pdf,), (y, g, col)  # 原印与推法确不同
        r.setdefault('printed', {})[col] = pdf
        r.setdefault('an', {})[col] = f'按：PDF 原印「{pdf}」' + (f'、docx 原印「{dx}」' if dx else '') + f'，与本书书页 112–113 推法不合，作「{r["cells"][ci]}」；对勘疑误 {y_}'
    for y, g, col, dx in DOCX_ONLY:
        r = next(r for r in t['rows'] if r['name'] == y + g)
        r.setdefault('an', {})[col] = f'docx 印「{dx}」（误），PDF 与推法同'
build('B012-minghuo-lumaguiren.tsv', 'B012-tj-minghuo-lumaguiren.json', '定定子新补命活禄马贵人定局', '115–130',
      '行＝作事之年＋本命天干；列＝贵人两位、马两栏、禄所到九宫', 'cells 为按起例推算之值（即改正后）；原印不同者记 printed',
      meta_cols=('来源',), namefn=lambda r: r[0] + r[1], fix=fix_minghuo)
