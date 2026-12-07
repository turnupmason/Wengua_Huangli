import re, json, sys
notes = open(sys.argv[1], encoding='utf-8').read()
out = sys.argv[2]
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
man_part, woman_part = notes.split('**女命配婚年表**')
woman_part = woman_part.split('#### 配婚年表互查')[0]
man_part = man_part.split('#### 6. 配婚年表')[1]
row = re.compile(r'^\| (\S\S) \| (\d{4})、(\d{4}) \| 配 \| ([^|]+) \|', re.M)
def parse(t):
    d = {}
    for m in row.finditer(t):
        d[m.group(1)] = [x.strip() for x in m.group(4).split('、')]
    return d
men, women = parse(man_part), parse(woman_part)
assert list(men) == JZ and list(women) == JZ, (len(men), len(women))
for k, v in list(men.items()) + list(women.items()):
    assert all(x in JZ for x in v), (k, v)
# 互查
mism = []
for m, ws in men.items():
    for w in ws:
        if m not in women[w]: mism.append(f'男{m}配女{w}，女表{w}行无{m}')
for w, ms in women.items():
    for m in ms:
        if w not in men[m]: mism.append(f'女{w}配男{m}，男表{m}行无{w}')
def yr(g): i = JZ.index(g); return [1924 + i, 1984 + i]
data = {
  "source": "B080《八字合婚》（善缘老人著，中国时代经济出版社 2008）第九章「结婚禁忌」「配婚年表」，PDF p223–p228（书页 208–213）。AI 逐页看图录入、放大逐格核对；创始人 2026-12-06 授权默认审定。",
  "note": "书只列「配」一级，无上中下等；编表原理书中未说明。年份为书中所列两个甲子周期的公历年（以立春为年界须另算）。",
  "hun_xiong_nian": {
    "desc": "结婚禁忌表一：按出生年支查，结婚之年逢所列地支为凶（书无文字说明）。男 = 年支+5；女 = (3−年支) mod 12（与红鸾同位）。",
    "male": dict(zip(Z, '巳午未申酉戌亥子丑寅卯辰')),
    "female": dict(zip(Z, '卯寅丑子亥戌酉申未午巳辰'))
  },
  "jiaqu_yue": {
    "desc": "结婚禁忌表二「婚姻定吉凶月份（以女方为准）」：女命生年支六组 × 六类月（农历月，书只列月名，无「妨」字及用法说明）。与《玉匣记》女命行嫁月、B050 六十女「大利／吉利／妨翁姑／妨父母」同口径。",
    "groups": {
      "子午": {"大利": [6,12], "媒人": [1,7], "翁姑": [2,8], "父母": [3,9], "夫主": [4,10], "女身": [5,11]},
      "丑未": {"大利": [5,11], "媒人": [4,10], "翁姑": [3,9], "父母": [2,8], "夫主": [1,7], "女身": [6,12]},
      "寅申": {"大利": [2,8], "媒人": [3,9], "翁姑": [4,10], "父母": [5,11], "夫主": [6,12], "女身": [1,7]},
      "卯酉": {"大利": [1,7], "媒人": [6,12], "翁姑": [5,11], "父母": [4,10], "夫主": [3,9], "女身": [2,8]},
      "辰戌": {"大利": [4,10], "媒人": [5,11], "翁姑": [6,12], "父母": [1,7], "夫主": [2,8], "女身": [3,9]},
      "巳亥": {"大利": [3,9], "媒人": [2,8], "翁姑": [1,7], "父母": [6,12], "夫主": [5,11], "女身": [4,10]}
    }
  },
  "pei_hun_nian": {
    "desc": "男命配婚年表、女命配婚年表：本命年柱 → 宜配对方年柱。两表各 60 行。",
    "male": {k: {"years": yr(k), "pei": v} for k, v in men.items()},
    "female": {k: {"years": yr(k), "pei": v} for k, v in women.items()},
    "mismatch": mism,
    "mismatch_note": "男女两表不互相对应之处，书中原样（已放大确认）。男表癸亥行「戊寅」疑为「丙寅」之误（女表丙寅行列癸亥）。产品若用，须定取并集或交集。"
  }
}
json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(mism)); print('\n'.join(mism))
