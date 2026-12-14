"""B096《起名指南》PDF p001–p055：重名、生僻字、名字格式统计表 —— 生成 JSON 并自检。

用法：python -X utf8 -I build_check_p001_p055.py [仓库根]
输出：docs/sources/data/B096-p001-p055-chongming.json
数字、字表均为书中所载统计事实（据图逐字录入）；不录论述原文。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
OUT = ROOT / 'docs/sources/data/B096-p001-p055-chongming.json'

D = {
    'source': {
        'title': '起名指南', 'authors': '张书岩、王保福 著', 'publisher': '群众出版社，1991 年，北京',
        'ledger': 'B096',
        'copyright': '现代著作，有版权。本表只录书中引用的统计数字与字表（事实），不录论述原文。',
    },
    'pages': 'PDF p026、p028–p030、p038–p041、p044–p045、p050、p052（书页 19、21–23、31–34、37–38、43、45；正文书页＝PDF−7）',
    'stroke_basis': '不适用：本段各表不涉笔画',
    'note': '书中统计均引自国家语言文字工作委员会（汉字处）对第三次全国人口普查资料的抽样；作者据此建议多用双名、回避高频字与常用名。',
    # p045 书页38：国家语委据 175000 人第三次人口普查资料，用计算机统计的使用频率最高的人名用字（书中按此次序列出）
    'top30_male_chars': list('明国文华德建志永林成军平福荣生海金忠伟玉兴祥强清春庆宝新东光'),
    'top30_female_chars': list('英秀玉华珍兰芳丽淑桂凤素梅美玲红春云琴惠霞金萍荣清燕小艳文娟'),
    # p045：书中举出的常用名（「等等」，非全表）
    'common_double_names': ['秀英', '桂英', '桂兰', '秀兰', '玉兰', '秀珍', '玉英', '玉珍', '凤英', '兰英',
                            '建华', '建军', '玉梅', '建国', '淑珍', '桂珍', '桂香', '月英', '秀芳', '桂芳'],
    'common_single_names': list('军伟勇敏英华平明芳斌红强萍静杰燕丽辉林波'),
    # p044 书页37
    'top6_chars_cover_10pct': list('英华玉秀明珍'),
    'top15_surnames_near_half': list('王李张刘陈杨周黄赵吴孙徐林胡朱'),
    # p028 书页21：国家语委汉字处 1984、1989 两次抽样
    'chongming_table': [
        {'year': 1984, 'total': 174900, 'single': 21400, 'single_dup': 11592, 'single_dup_pct': 54.2,
         'double': 153500, 'double_dup': 35153, 'double_dup_pct': 22.9},
        {'year': 1989, 'total': 570822, 'single': 49405, 'single_dup': 33457, 'single_dup_pct': 67.7,
         'double': 521417, 'double_dup': 169030, 'double_dup_pct': 32.4},
    ],
    # p026 书页19 及脚注：抽样 175000 人，按出生时间四期的单名比例
    'single_name_ratio_by_period': [
        {'period': '1949-09-30 以前', 'pct': 6.5},
        {'period': '1949-10-01—1966-05-31', 'pct': 9.0},
        {'period': '1966-06-01—1976-10-31', 'pct': 27.8},
        {'period': '1976-11-01—1982-06-30', 'pct': 32.5},
    ],
    'yonghegong_single_pct': {'解放前出生': 11, '文革期间': 50, '文革以后': 66},
    # p027–p028：10 姓 × 20 字的组合演算
    'combinatorics': {'surnames': 10, 'chars': 20, 'single_names': 200, 'double_given': 380, 'double_full': 3800,
                      'single_repeat_if_3800_people': 19},
    # p029–p030 书页22–23：1989 年 57 万人样本；生僻＝不在 1988 年《常用字表》（3500 字）
    'shengpi_stats': {
        'standard': '国家语委 1988 年公布的《常用字表》，3500 字；表外字视为生僻字（书中定义）',
        'most_used_def': '按降频排列，覆盖前 95% 的字',
        'double': {'people': '52 万多', 'chars': 3986, 'most_used': 628, 'rare_in_most_used': 39, 'pct': 6.2},
        'single': {'people': '4 万 9 千多', 'chars': 2069, 'most_used': 843, 'rare_in_most_used': 151, 'pct': 17.9},
    },
    # p038 书页31
    'surname_stats': {
        '中国姓氏集_台湾1971': {'total': 5544, 'single': 3410, 'double': 1990, 'triple': 144},
        '1984—1989_三次抽样': {'people': '近 130 万', 'compound_surnames': 17, 'person_times': 916},
    },
    # p040–p041 书页33–34：重名个案数字
    'dup_cases': [
        {'name': '张颖', 'place': '天津', 'counts': {'1955': 54, '1972': 191, '1989': 2130}},
        {'name': '张力', 'place': '天津', 'counts': {'目前': '2300 多'}},
        {'name': '张颖', 'place': '北京', 'counts': {'目前': '4000 多'}},
        {'name': '张力', 'place': '北京', 'counts': {'目前': '4500 多'}},
        {'name': '刘伟', 'place': '北京', 'counts': {'1969 年出生': 129}},
        {'name': '王伟、李杰', 'place': '沈阳', 'counts': {'各': '三千以上'}},
    ],
    # p052 书页45：1984 年 175000 人分析中的名次变化
    'rank_shift': {
        '红': {'建国前': 164, '解放后': 45, '文革中': 1, '文革后': 6},
        '军': {'解放前': 253, '解放后': 41, '文革中': 3, '文革后': 7},
    },
    # p050 书页43
    'derogatory_chars_in_sample': list('虫鸡猪驴庸愚刁矮耻皮肚'),
    'traditional_vulgar_chars_declining': list('富财贵金满巧香伢丫'),
    # p039 书页32：汉族姓名格式
    'name_formats': ['单姓＋单名', '复姓＋单名', '单姓＋双名', '复姓＋双名', '单姓＋三字名（复姓＋三字名未见）',
                     '夫姓＋妇女本人姓＋「氏」（或名）', '父姓＋母姓＋名'],
}

# ---- 自检 ----
assert len(D['top30_male_chars']) == 30 and len(set(D['top30_male_chars'])) == 30
assert len(D['top30_female_chars']) == 30 and len(set(D['top30_female_chars'])) == 30
assert len(D['common_double_names']) == 20 and len(set(D['common_double_names'])) == 20
assert all(len(x) == 2 for x in D['common_double_names'])
assert len(D['common_single_names']) == 20 and len(set(D['common_single_names'])) == 20
assert len(D['top15_surnames_near_half']) == 15 and len(D['top6_chars_cover_10pct']) == 6
for r in D['chongming_table']:
    assert r['single'] + r['double'] == r['total'], r
    assert round(100 * r['single_dup'] / r['single'], 1) == r['single_dup_pct'], r
    assert round(100 * r['double_dup'] / r['double'], 1) == r['double_dup_pct'], r
    assert r['single_dup_pct'] > r['double_dup_pct']  # 书中结论：单名重名率高于双名
for k in ('double', 'single'):
    s = D['shengpi_stats'][k]
    assert round(100 * s['rare_in_most_used'] / s['most_used'], 1) == s['pct'], s
c = D['combinatorics']
assert c['surnames'] * c['chars'] == c['single_names']
assert c['chars'] * (c['chars'] - 1) == c['double_given'] and c['surnames'] * c['double_given'] == c['double_full']
assert c['double_full'] // c['single_names'] == c['single_repeat_if_3800_people']
g = D['surname_stats']['中国姓氏集_台湾1971']
assert g['single'] + g['double'] + g['triple'] == g['total']
assert len(D['name_formats']) == 7

OUT.write_text(json.dumps(D, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
print('OK', OUT)
