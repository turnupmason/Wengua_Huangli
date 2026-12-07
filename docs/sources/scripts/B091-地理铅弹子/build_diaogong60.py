# B091《地理正义铅弹子砂水要诀》卷六「六十甲子坐山方位吊宫喜忌图」六十局合成并自检
# 用法：python -X utf8 -I build_diaogong60.py <仓库根目录>
#   读 docs/sources/data/B091-p157-p195-diaogong.json（第 1–57 局 丙寅…壬戌，书页 333–389）
#   与 docs/sources/data/B091-p196-p232-zaoming.json 的 diaogong_tail（第 58–60 局 癸亥、甲子、乙丑，书页 390–392）
#   → 写 docs/sources/data/B091-diaogong-60.json。两份来源 JSON 不改不删；先运行 build_p157_p195.py、build_p196_p232.py。
# 自检：六十甲子齐全不重；局序 1–60 连续（丙寅起、乙丑止，干支逐局 +1）；书页 333–392 连续；
#       九宫飞布按 中→乾→兑→艮→离→坎→坤→震→巽 顺飞重算全合；题头年组、月份与五虎遁反推一致。
# AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
import json, os, sys

sys.stdout.reconfigure(encoding='utf-8')  # -I 忽略 PYTHONIOENCODING
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
DATA = os.path.join(ROOT, 'docs/sources/data')
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
ORDER = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽']
GONG_SHAN = {'离': '丙午丁', '坤': '未坤申', '兑': '庚酉辛', '乾': '戌乾亥',
             '坎': '壬子癸', '艮': '丑艮寅', '震': '甲卯乙', '巽': '辰巽巳'}
GROUP = {'丙': '甲己', '戊': '乙庚', '庚': '丙辛', '壬': '丁壬', '甲': '戊癸'}  # 正月月干 → 年组（五虎遁）
MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']


def fly(center):
    i = JIAZI.index(center)
    return {g: JIAZI[(i + k) % 60] for k, g in enumerate(ORDER)}


def year_month(gz):
    m = (ZHI.index(gz[1]) - 2) % 12 + 1                      # 寅为正月
    return GROUP[GAN[(GAN.index(gz[0]) - (m - 1)) % 10]], m


def load(name):
    with open(os.path.join(DATA, name), encoding='utf-8') as f:
        return json.load(f)


head, tail = load('B091-p157-p195-diaogong.json'), load('B091-p196-p232-zaoming.json')['diaogong_tail']
assert len(head['diagrams']) == 57 and len(tail['diagrams']) == 3

out_diagrams = []
for src, diags in (('B091-p157-p195-diaogong.json', head['diagrams']),
                   ('B091-p196-p232-zaoming.json#diaogong_tail', tail['diagrams'])):
    for d in diags:
        yg, m = year_month(d['center'])
        out_diagrams.append({
            'seq': len(out_diagrams) + 1, 'center': d['center'],
            'pdf': d['pdf'], 'half': d['half'], 'book_page': d['book_page'],
            'title': d['title'], 'year_group': yg, 'month': m,
            'flight': d['flight'], 'center_notes': d['center_notes'],
            'text_summary': d['text_summary'], 'notes': d['notes'], 'from': src})

# —— 自检 ——
centers = [d['center'] for d in out_diagrams]
assert len(out_diagrams) == 60 and sorted(centers) == sorted(JIAZI), '六十甲子须齐全不重'
start = JIAZI.index('丙寅')
for k, d in enumerate(out_diagrams):
    assert d['center'] == JIAZI[(start + k) % 60], f"局序断在第 {k + 1} 局 {d['center']}"
    assert d['book_page'] == 333 + k, f"书页不连续：第 {k + 1} 局 书页 {d['book_page']}"
    assert d['flight'] == fly(d['center']), f"飞布与推算不合：{d['center']}"
    assert d['title'].startswith(f"{d['year_group']}年{MONTH_CN[d['month'] - 1]}月、"), f"题头年月不合：{d['title']}"
    assert f"{d['center']}年{d['center']}日{d['center']}时同" in d['title'], d['title']
assert centers[0] == '丙寅' and centers[-1] == '乙丑'
# 五个年组各十二月齐全（丙寅起正好是甲己年正月）
for g in GROUP.values():
    assert sorted(d['month'] for d in out_diagrams if d['year_group'] == g) == list(range(1, 13)), g

data = {
    'source': {'title': '地理正义铅弹子砂水要诀', 'ledger': 'B091',
               'edition': '扫描本 232 张横向双页（原文件 地理铅弹子砂水要诀.pdf）；台湾正海出版社 1994 年版'},
    'pages': 'PDF p167L–p197R（书页 333–392，卷六「六十甲子坐山方位吊宫喜忌图」第 1–60 局）',
    'note': ('由 build_diaogong60.py 合成：第 1–57 局取自 B091-p157-p195-diaogong.json，第 58–60 局取自 '
             'B091-p196-p232-zaoming.json 的 diaogong_tail，字段统一（year_group、month 按五虎遁反推，已与题头核对）。'
             'flight 为程序推算；notes 为图上注字照录，括号内宫位归属为整理者判断；text_summary 为整理者概括。'
             '书中与推算不合处见 mismatch（6 处，只报告不改书）。AI 录入整理；创始人 2026-12-06 授权默认审定。'),
    'method': {**head['method'], 'gong_shan': GONG_SHAN},
    'diagrams': out_diagrams,
    'mismatch': head['mismatch'] + tail['mismatch'],
}
p = os.path.join(DATA, 'B091-diaogong-60.json')
with open(p, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print('ok', p, '60 局', centers[0], '…', centers[-1], '书页', out_diagrams[0]['book_page'], '–',
      out_diagrams[-1]['book_page'], '注字', sum(len(d['notes']) for d in out_diagrams), '条；不合', len(data['mismatch']))
