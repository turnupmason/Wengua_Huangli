"""B093《姓名判断术批判》PDF p130–p135（书页 125–130）干支、阴阳、五行、四时表 → JSON，并自检。

用法：python -X utf8 -I build_p130_p135_ganzhi.py [仓库根]
表照书录入（含印误，印误另记 errata，不改原表）。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
OUT = ROOT / 'docs/sources/data/B093-p130-p135-ganzhi-wuxing.json'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
WX = set('金木水火土')

# p130（书页 125）六十甲子表：书按 6 行 × 10 列排，行首依次 甲子、甲戌、甲申、甲午、甲辰、甲寅
jiazi = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
rows = [jiazi[r * 10:(r + 1) * 10] for r in range(6)]

# p131（书页 126）干支阴阳
yinyang = {'阳': {'天干': '甲丙戊庚壬', '地支': '子寅辰午申戌'},
           '阴': {'天干': '乙丁己辛癸', '地支': '丑卯巳未酉亥'}}

# p132（书页 127）五行与干支配合（地支按季节分，辰戌丑未在土与他行重出，照书）
wuxing_ganzhi = {'木': ['甲乙', '寅卯辰'], '火': ['丙丁', '巳午未'], '土': ['戊己', '辰戌丑未'],
                 '金': ['庚辛', '申酉戌'], '水': ['壬癸', '亥子丑']}

# p135（书页 130）干支所旺季节
wang_season = {'木': '春', '火': '夏', '金': '秋', '水': '冬', '土': '四季'}

# p135 王相休囚死表：列 = 当令(王)、我生的(相)、生我的(休)、克我的(囚)、我克的(死)，照书录
wangxiang_book = {'春': '木火水金土', '夏': '火土木水金', '秋': '金水土火木',
                  '冬': '水木金土火', '四季': '土金火木木'}
errata = [{'page': 'p135', 'where': '王相休囚死表「四季」行「我克的」',
           'book': '木 死', 'expected': '水 死', 'reason': '土克水；木已在「克我的」列出现'}]

# 自检
assert len(set(jiazi)) == 60 and jiazi[0] == '甲子' and jiazi[-1] == '癸亥'
assert [r[0] for r in rows] == ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅']
assert rows[1][9] == '癸未' and rows[5][9] == '癸亥'  # 照书表核两格
assert ''.join(sorted(yinyang['阳']['天干'] + yinyang['阴']['天干'])) == ''.join(sorted(GAN))
assert ''.join(sorted(yinyang['阳']['地支'] + yinyang['阴']['地支'])) == ''.join(sorted(ZHI))
assert set(wuxing_ganzhi) == WX and ''.join(g for g, _ in wuxing_ganzhi.values()) == '甲乙丙丁戊己庚辛壬癸'
assert set(''.join(z for _, z in wuxing_ganzhi.values())) == set(ZHI)
SHENG = dict(zip('木火土金水', '火土金水木'))
KE = dict(zip('木土水火金', '土水火金木'))
for s, row in wangxiang_book.items():
    w = row[0]
    assert wang_season[w] == s
    expect = w + SHENG[w] + next(k for k, v in SHENG.items() if v == w) + next(k for k, v in KE.items() if v == w) + KE[w]
    diff = [i for i in range(5) if row[i] != expect[i]]
    assert diff == ([] if s != '四季' else [4]), (s, row, expect)  # 只有已记印误一处不同

data = {
    'source': {'书名': '姓名判断术批判', '著者': '碧耕耘编著', '台账': 'B093',
               '版权': '现代著作，有版权；此处只录干支五行等事实性对照表，不录说明文字'},
    'pages': 'PDF p130–p135（书页 125–130）',
    'stroke_basis': '不涉及笔画（本表为干支、五行对照）',
    'note': '照书录入；地支五行按季节分，辰戌丑未重出于土，照书保留。印误见 errata，表内不改。',
    'jiazi_rows': rows,
    'yinyang': yinyang,
    'wuxing_ganzhi': {k: {'天干': g, '地支': z} for k, (g, z) in wuxing_ganzhi.items()},
    'wang_season': wang_season,
    'wangxiang_columns': ['王(当令)', '相(我生的)', '休(生我的)', '囚(克我的)', '死(我克的)'],
    'wangxiang_book': {k: list(v) for k, v in wangxiang_book.items()},
    'errata': errata,
}
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('ok', OUT)
