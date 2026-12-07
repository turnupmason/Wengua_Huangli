import re, json, os
P = r"C:\Users\wtmas\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_7ec3f18c-fe18-42b1-922c-90de8b7b7005\bulu-zashu\B013\part3.md"
R = r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data"
lines = open(P, encoding='utf-8').read().split('\n')
page = None
lastbold = None
tables = []
cur = None
for ln in lines:
    m = re.match(r'^### 书页 (\d+)', ln)
    if m:
        page = int(m.group(1))
    b = re.findall(r'\*\*(?:○)?([^*]+)\*\*', ln)
    if b and not ln.strip().startswith('|'):
        lastbold = b[-1]
    if ln.strip().startswith('|'):
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if all(re.fullmatch(r'-+', c) for c in cells):
            continue
        if cur is None:
            cur = {'页': page, '表名': lastbold, '表头': cells, '行': []}
            tables.append(cur)
        else:
            cur['行'].append(cells)
    else:
        cur = None
for t in tables:
    if t['页'] in (224, 225):
        t['表名'] = '修造诸家壬运排岁定局（续）'
    if t['页'] == 223:
        t['栏目说明'] = '三将依次为猪头身壬、透天大运、透天小运（表头另列走马中运，格内无值，存疑）'
for t in tables:
    if t['页'] == 225:
        t['行'] += [['78', '巽宫 从魁 神后 太乙', '吉', '巽宫 大吉 河魁 太乙', '凶'],
                    ['79', '离宫 传送 登明 天罡', '凶', '离宫 功曹 登明 胜光', '吉'],
                    ['80', '坤宫 小吉 小吉 太冲', '凶', '坤宫 胜光 太冲 小吉', '吉']]
        t['注'] = '78–80 岁三行在书页 226'
NOTE = ("AI 录入整理；创始人 2026-12-06 授权默认审定。本文件收卷四修造年命、运白、壬运、方位等多栏表（由逐页笔记中的表格转出），"
        "格内文字为简体整理；疑字见 B013 part3 笔记不确定清单。")
RULES = {
    '阴阳的杀定局（书页 227–230）': '以年干（太岁或本命）五虎遁得亥月干支入中宫，六十甲子依 中→乾→兑→艮→离→坎→坤→震→巽 顺排；阳的杀＝太岁遁、寻本命所落之宫不可修；阴的杀＝本命遁、寻太岁所落之宫不可修。整理时甲己组照版面读录，乙庚、丙辛、丁壬、戊癸四组按此法推算补全，抽核 34 格（乙庚中乾、丙辛中、丁壬坤、戊癸中五行）与版面一致，余格未逐一对照。',
    '冰消瓦解定局（书页 245–246）': '第 k 栏对应子年 k 月，每后一年退一月（年支序 y、月 m → 栏 k＝m＋y，满十二减十二）；冰消（午位）、瓦解（子位）各栏所值日见本文件「冰消瓦解日」。',
    '天地空亡定局（书页 246–247、256、295）': '八格循环；各年组八格所值之月与各格天空亡、地空亡日见本文件表格。',
    '门光星（书页 253）': '大月从「江」起初一、小月从「湖」起初一，顺读诗「江湖深万丈，东海浪悠悠，水涨波涛急，撑船泊浅洲，得鱼便沽酒，一醉卧江流」，遇点水旁之字为吉（「水」字不算）。',
    '周堂（书页 201–202、257、293–294）': '移床周堂八位 平富疾凶地倒安病（大月平起顺、小月地起逆）；入宅周堂十六位（大月月清起顺、小月玉堂起逆）；安香火周堂八位 天害杀富师灾安利（大月安起顺、小月天起逆）。',
}
out = {'source': 'B013《鳌头通书大全》熊宗立著、钟义明校，武陵出版社 2001（扫描本 PDF）', 'pages': '书页 195–307',
       'note': NOTE, '推法': RULES, '冰消瓦解日': {'冰消位午日凶（第1→12栏）': ['初一 十三 廿五','十二 廿四','十一 廿三','初十 廿二','初九 廿一','初八 二十','初七 十九','初六 十八 三十','初五 十七 廿九','初四 十六 廿八','初三 十五 廿七','初二 十四 廿六'], '瓦解位子日凶（第1→12栏）': ['初七 十九','初六 十八 三十','初五 十七 廿九','初四 十六 廿八','初三 十五 廿七','初二 十四 廿六','初一 十三 廿五','十二 廿四','十一 廿三','初十 廿二','初九 廿一','初八 二十'], '起栏': '子年正月第1栏、丑年正月第2栏……亥年正月第12栏'}, '表格': tables}
json.dump(out, open(os.path.join(R, 'B013-v4-biaoge.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(tables))
for t in tables:
    print(t['页'], t['表名'], len(t['行']))
