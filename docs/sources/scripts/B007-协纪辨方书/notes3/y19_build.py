# build y19.json (卷十九 年表六 甲寅—癸亥) from y19_data.py in the structure of B007-p399-415.json
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y19_data import Y
REF = 'D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json'
ref = json.load(open(REF, encoding='utf-8'))
ROWS = [r for sec in ref['month_table_sections'].values() for r in sec if r != '三奇(按八节)']
STD = ref['years'][0]['month_tables']  # 甲子: rows identical every year
CONST = ['天道', '天德', '天德合', '月德', '月德合', '月空', '月建', '月破', '劫煞', '灾煞', '月煞', '月刑', '月害', '月厌']
JI = ['岁德', '岁德合', '岁支德', '阳贵人', '阴贵人', '岁禄', '岁马', '奏书', '博士']
X4 = '天官符 地官符 大煞 大将军 力士 蚕室 蚕官 蚕命 岁刑 黄幡 豹尾 飞廉 丧门 吊客 白虎 金神 独火 五鬼 破败五鬼'.split()

def row(s):
    c = ['' if x == '_' else x for x in s.split()]
    assert len(c) == 12, (s, len(c))
    return c

years = []
for g, d in Y.items():
    zb = {yuan: dict(zip(['一白', '六白', '八白', '九紫'], part.split()))
          for yuan, part in zip(['上元', '中元', '下元'], d['zb'].split('/'))}
    ji = dict(zip(JI, d['ji'].split()))
    ji['三元紫白'] = zb
    ji['盖山黄道'] = dict(zip(['贪狼', '巨门', '武曲', '文曲'], d['gs'].split()))
    ji['通天窍'] = dict(zip(['三合前方', '三合后方', '十二吉山宜'], d['ttq']))
    zm = dict(zip(['神后', '功曹', '天罡', '胜光', '传送', '河魁'], d['zm'].split()))
    zm['十二吉山宜'] = d['zm_yi']
    ji['走马六壬'] = zm
    ji['四利三元'] = dict(zip(['太阳', '太阴', '龙德', '福德'], d['sl'].split()))
    xiong = {'开山立向修方凶': dict(zip(['太岁', '岁破', '三煞', '坐煞向煞', '浮天空亡'], d['x1'].split('|'))),
             '开山凶': dict(zip(['年克山家', '阴府太岁', '六害', '死符', '灸退'], d['x2'].split('|'))),
             '立向凶': dict(zip(['巡山罗睺', '病符'], d['x3'].split('|'))),
             '修方凶': dict(zip(X4, d['x4'].split()))}
    assert len(d['x4'].split()) == 19, g
    mt = {}
    for r in ROWS:
        if r in d['m']:
            mt[r] = row(d['m'][r])
        else:
            assert r in CONST, (g, r)
            mt[r] = list(STD[r])
    sq = dict(zip('乙丙丁', [s.split() for s in d['sanqi']]))
    years.append({'year': g, 'pages': d['pages'], 'head': d['head'], 'ji_text': ji, 'xiong_text': xiong,
                  'month_tables': mt, 'sanqi': sq, 'print_notes': d['notes']})

out = {'source': '孙正治注译《协纪辨方书》中册（中医古籍出版社 2012）扫描影像 卷十九 年表六 甲寅至癸亥（PDF p353-384；书页 761-792）',
       'range': 'p353-384',
       'cell_conventions': dict(ref['cell_conventions'], **{
           'printed': '一律照印面录（含错字、错位格、空格）；误印与复原值见各年 print_notes 与 y19.md',
           'stacked_shifted': '错排页（p377、p380、p383 等）照每月一列自上而下连写，故会出现「庚中辛」「辰中巳」「中巽」一类非标准格',
           '丙丁独火': '本书两字横排于一格（如「中乾」），录作「左/右」＝「中/乾」；单字「中」照录',
           '月克山家': '本书两月合一框，框内上行两字、下行两字；左字归前月、右字归后月，上下相连（如正二月框「乾 亥／兑 丁」→ 正「乾兑」、二「亥丁」）',
           '巡山罗睺': '本书各年皆印「巡山罗喉」，键名沿用「巡山罗睺」'}),
       'month_table_sections': ref['month_table_sections'], 'month_cols': ref['month_cols'], 'sanqi_cols': ref['sanqi_cols'],
       'years': years}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'y19.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote', p, len(years), 'years')
