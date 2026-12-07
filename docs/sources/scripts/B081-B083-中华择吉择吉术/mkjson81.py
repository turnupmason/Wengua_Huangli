import json, re
N = 'notes/'
D = 'D:/Wengua_Huangli/.claude/worktrees/book-zejishu-36f15e/docs/sources/data/'
def lines(f): return open(N+f, encoding='utf-8').read().splitlines()
def table_after(f, key, start=0):
    L = lines(f); i = next(k for k in range(start, len(L)) if key in L[k] and not L[k].lstrip().startswith('- p'))
    while not L[i].startswith('|'): i += 1
    rows = []
    while i < len(L) and L[i].startswith('|'):
        cells = [c.strip() for c in L[i].strip('|').split('|')]
        if not re.match(r'^-+$', cells[0]): rows.append(cells)
        i += 1
    return rows
def gz(s): return re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', s)
MON = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
SRC = '李少林主编《中华民俗文化——中华择吉》（内蒙古人民出版社，2006）；AI 看图录入，创始人 2026-12-06 授权默认审定'
def dump(name, obj):
    json.dump(obj, open(D+name, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1); print(name)

# 嫁娶
jq = {r[0]: r[1] for r in table_after('B081-d.md', '各月实用嫁娶吉日')[1:]}
jq_list = {m: gz(jq[m]) for m in MON}
dalian = table_after('B081-d.md', '逐日大殓吉时')[1:]
anz = {r[0]: r[1] for r in table_after('B081-d.md', '各月实用安葬吉日')[1:]}
zang = {r[0]: gz(r[1]) for r in table_after('B081-d.md', '大葬日和鸣吠日')[1:]}
zang.update({r[0]: gz(r[1]) for r in table_after('B081-d.md', '小葬日和鸣吠对日')[1:]})
dl = {}
for days, hours in dalian:
    for d in gz(days): dl[d] = re.findall(r'[子丑寅卯辰巳午未申酉戌亥]', hours.split('（')[0])
assert len(dl) == 60, len(dl)
dump('B081-jiaqu-anzang.json', {
 'source': SRC, 'pages': 'PDF 153–159、170–173（书 142–148、159–162）',
 'note': '照印次序录入；月份按节气月（书未明言，通书惯例）。印刷疑误：嫁娶六月「己庚」不成干支（已略去，见 raw）；嫁娶十二月「戊寅」重出；安葬五月「壬寅」重出；安葬表多含本月建日（与书第 133 页「建破百事大凶」冲突）。',
 'jiaqu_jiri': jq_list, 'jiaqu_raw': jq,
 'nvming_xingjia_month': {'rule': '阳支女大利月建＝年支后一位，阴支女＝年支前一位，另一大利月为其冲（书 142「阳前阴后」）；妨月全表为整理者据口诀推出，与现行 MARRY_MONTHS 一致',
   '子午': {'大利': [6,12], '妨媒人首子': [1,7], '妨翁姑': [2,8], '妨女父母': [3,9], '妨夫主': [4,10], '妨女身': [5,11]}},
 'nan_jinhun_year': '年支+5（子年忌男属蛇）', 'nv_jinhun_year': '从卯上起子逆数到本年太岁（子年忌女属兔）',
 'dangliang_goujiao': '女命年支+3（平位）为当梁、+9（收位）为勾绞',
 'songnvke_sanxiang': {'申子辰': '巳酉丑', '巳酉丑': '寅午戌', '寅午戌': '亥卯未', '亥卯未': '辰子申', 'note': '太岁门前一五九；作者主张以女命本生年起，通书多以娶亲年太岁起'},
 'dazang': zang['大葬日'], 'mingfei': zang['鸣吠日'], 'xiaozang': zang['小葬日'], 'mingfei_dui': zang['鸣吠对日'],
 'zhongzang_note': '小葬日中壬辰、甲辰、乙巳、丙辰为重葬日：不葬新丧，拾骨二次葬不忌',
 'dalian_hours': dl,
 'anzang_jiri': {m: gz(anz[m]) for m in MON}})

# 祈福六十甲子
rows = table_after('B081-f.md', '六十甲子用神祈福吉凶日')[1:]
qf = {}
for r in rows:
    for d in gz(r[0]): qf[d] = {'where': r[1], 'gist': r[2], 'verdict': r[3], 'page': r[4]}
assert len(qf) == 60, len(qf)
shenzai = '甲子、乙丑、丁卯、戊辰、辛未、壬申、癸酉、甲戌、丁丑、己卯、庚辰、壬午、甲申、乙酉、丙戌、丁亥、己丑、辛卯、甲午、乙未、丙申、丁酉、乙巳、丙午、丁未、戊申、己酉、庚戌、乙卯、丙辰、丁巳、戊午、己未、辛酉、癸亥'
dump('B081-qifu60.json', {'source': SRC, 'pages': 'PDF 220–223（书 209–212）；神在日 PDF 239（书 228）',
 'note': '「判」照书；「诸神所在」与吉凶不一一对应，只能查表。与现行 server/yuxiaji.ts QIFU（许真君《玉匣记》）同源，差别：本书甲子与乙丑同列大吉，现行表无甲子。',
 'days': qf, 'shenzai_days': gz(shenzai), 'shenzai_note': '通书神在日 35 日（印「申戌」「内辰」已校作甲戌、丙辰）；其中丁丑、壬午、丙申、丁酉、丙午、戊申、丙辰、丁巳、戊午、己未、辛酉、癸亥在祈福表判大凶，两表不可互替'})

# 时神与日家凶日、用事宜忌
sh = table_after('B081-c.md', '青龙明堂十二时神')
zhi = sh[0][1:]
shishen = {r[0]: dict(zip(zhi, r[1:])) for r in sh[1:]}
xd = table_after('B081-c.md', '三邻亡日及同类动土凶日')
ys = table_after('B081-c.md', '因事择吉宜忌神煞')[1:] + table_after('B081-c.md', '续表（p.118')[1:]
dump('B081-rishen.json', {'source': SRC, 'pages': 'PDF 92–100、112–120（书 81–89、101–109）',
 'huangdao_shishen': {'rule': '子午日青龙在申时，每日前进两位；十二神依 青龙 明堂 天刑 朱雀 金匮 宝光 白虎 玉堂 天牢 元武 司命 勾陈 顺布十二时；吉：青龙 明堂 金匮 宝光 玉堂 司命', 'by_day_zhi': shishen},
 'dongtu_xiongri_by_month': {r[0]: r[1:] for r in xd[1:] if not r[0].startswith('四季')},
 'sijibafeng': '春丁巳、己丑；夏甲午、甲申；秋冬未印',
 'fantu': {'大犯土': gz('庚午辛未壬申癸酉甲戌乙亥丙子'), '小犯土': gz('戊寅己卯庚辰辛巳壬午癸未甲申')},
 'wangwang': '正寅 二巳 三申 四亥 五卯 六午 七酉 八子 九辰 十未 十一戌 十二丑（忌拜官、上任、远行、归家、出军、嫁娶、寻医）',
 'sibuxiang': [4, 7, 16, 19, 28],
 'hongsha': '孟月酉、仲月巳、季月丑（忌兴造、嫁娶、出行）',
 'jueyanhuo': {'正五九': '丁卯', '二六十': '甲子', '三七十一': '癸酉', '四八十二': '庚午', 'ji': '婚娶、造房、安葬、移徙'},
 'shangwu_xiawu': '小六壬六名逐日顺排：阳年 小吉 空亡 大安 留连 速喜 赤口，阴年 留连 速喜 赤口 小吉 空亡 大安；留连日为上兀、赤口日为下兀，忌赴任（书未说明起排日）',
 'yongshi_yiji': [{'event': r[0].replace('（续）',''), 'yi': (next(x[1] for x in ys if x[0]=='竖柱上梁') if '（续）' in r[0] else r[1]), 'ji': r[2], 'page': r[3]} for r in ys if not (r[0]=='竖柱上梁' and '续下页' in r[2])],
 'yongshi_note': '本表即《协纪辨方书》卷十一用事宜忌（经「大清会典万年书」转引），属官修口径；照印，书内自相矛盾处（筑堤防宜忌皆有闭日、纳财宜忌皆有收日）未改'})
