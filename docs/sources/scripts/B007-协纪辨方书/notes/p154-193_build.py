# Builds notes/p154-193.json from transcriptions and runs self-checks.
# run: python -X utf8 -W ignore notes/p154-193_build.py   (from SCRATCH)
import json, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from congchen_raw import R as CC
Z = '子丑寅卯辰巳午未申酉戌亥'; G = '甲乙丙丁戊己庚辛壬癸'; JC = '建除满平定执破危成收开闭'
M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
jian = lambda m: (m + 1) % 12          # m=1..12 -> 寅=2
yan = lambda m: (10 - (m - 1)) % 12     # 月厌 正戌 逆行
out = {}

# 1. 建除十二神 圆图 p154 (= formula 建+n)
out['jianchu_by_month'] = {"table": "建除十二神（月建→各直日支）", "page": 154, "cols": list(JC),
    "rows": {M[m-1] + '月': [Z[(jian(m) + i) % 12] for i in range(12)] for m in range(1, 13)},
    "note": "图与公式完全一致（巳午未申四格字倒且糊，可辨部分一致）；每个同位小圆图（p157-169）亦与 建+n 一致；交节当日叠前一日之直"}

# 2. 不将 p178 diagram, transcribed cell by cell (row1,row2,row3, each right->left)
BJ_DIAG = {
 1: "辛亥 辛丑 辛卯 庚子 庚寅 己亥 己丑 己卯 丁亥 丁丑 丁卯 丙子 丙寅",
 2: "庚戌 庚子 庚寅 己亥 己丑 丁亥 丁丑 丙戌 丙子 丙寅 乙亥 乙丑",
 3: "己酉 己亥 己丑 丁酉 丁亥 丁丑 丙戌 丙子 乙酉 乙亥 乙丑 甲戌 甲子",
 4: "丁酉 丁亥 丙申 丙戌 丙子 乙酉 乙亥 甲申 甲戌 甲子 戊申 戊戌 戊子",
 5: "丙申 丙戌 乙未 乙酉 乙亥 甲申 甲戌 戊申 戊戌 癸未 癸酉 癸亥",
 6: "乙未 乙酉 甲午 甲申 甲戌 戊午 戊申 戊戌 癸未 癸酉 壬午 壬申 壬戌",
 7: "乙酉 乙未 乙巳 戊申 戊午 甲申 甲午 壬申 壬午 癸酉 癸未 癸巳",
 8: "甲申 甲午 甲辰 癸巳 戊申 戊午 戊辰 辛未 辛巳 壬申 壬午 壬辰 癸未",
 9: "戊辰 戊午 癸卯 癸巳 癸未 壬辰 壬午 辛卯 辛巳 辛未 庚辰 庚午",
 10: "癸卯 癸巳 壬寅 壬辰 壬午 辛卯 辛巳 庚寅 庚辰 庚午 己卯 己巳",
 11: "壬寅 壬辰 辛丑 辛卯 辛巳 庚寅 庚辰 己丑 己卯 己巳 丁丑 丁卯 丁巳",
 12: "辛丑 辛卯 庚子 庚寅 庚辰 己丑 己卯 丁丑 丁卯 丙子 丙寅 丙辰",
}
BJ_DIAG_DOUBT = {7: "第一行最右一格被裁边，读作乙巳", 11: "第一行第三字上半似「壬」，按位置与规则读作辛丑（字小／存疑）",
                 8: "第一行最右一字读作甲辰（字糊）", 9: "第一行最右读作戊辰（裁边）"}
# 《历例》 p179 (printed list has no 九月; 八月 prints 「壬甲」 for 壬申)
BJ_LILI = {
 1: "辛亥 辛丑 辛卯 庚子 庚寅 己亥 己丑 己卯 丁亥 丁丑 丁卯 丙子 丙寅",
 2: "庚戌 庚子 庚寅 己亥 己丑 丁亥 丁丑 丙戌 丙子 丙寅 乙亥 乙丑",
 3: "己酉 己亥 己丑 丁酉 丁亥 丁丑 丙戌 丙子 乙亥 乙丑 甲戌 甲子",
 4: "丁酉 丁亥 丙申 丙戌 丙子 乙酉 乙亥 甲申 甲戌 甲子 戊申 戊戌 戊子",
 5: "丙申 丙戌 乙未 乙酉 乙亥 甲申 甲戌 戊申 戊戌 癸未 癸酉 癸亥",
 6: "乙未 乙酉 甲午 甲申 甲戌 戊午 戊戌 癸未 癸酉 壬午 壬申 壬戌",
 7: "乙巳 乙未 乙酉 甲午 甲申 戊午 戊申 癸巳 癸未 癸酉 壬午 壬申",
 8: "甲辰 甲午 甲申 戊辰 戊午 戊申 癸巳 癸未 壬辰 壬午 壬申 辛巳 辛未 庚辰 庚午",
 10: "癸卯 癸巳 壬寅 壬辰 壬午 辛卯 辛巳 庚寅 庚辰 庚午 己卯 己巳",
 11: "壬寅 壬辰 辛丑 辛卯 辛巳 庚寅 庚辰 己丑 己卯 己巳 丁丑 丁卯 丁巳",
 12: "辛丑 辛卯 庚子 庚寅 庚辰 己丑 己卯 丁丑 丁卯 丙子 丙寅 丙辰",
}
# Rule 「厌前干配厌后支」: 干 whose 二十四山 position lies in the half circle before 月厌 (counting backwards),
# plus 己 in 春冬 / 戊 in 夏秋 (天宝历); 支 = the five 辰 after 月厌; 阳干配阳支、阴干配阴支.
POS = {'壬': 345, '癸': 15, '甲': 75, '乙': 105, '丙': 165, '丁': 195, '庚': 255, '辛': 285}
def bujiang(m):
    y = yan(m) * 30
    gans = [g for g, p in POS.items() if 0 < (y - p) % 360 < 180]
    gans.append('己' if m in (1, 2, 3, 10, 11, 12) else '戊')
    zhis = [(yan(m) + i) % 12 for i in range(1, 6)]
    return {g + Z[z] for g in gans for z in zhis if G.index(g) % 2 == z % 2}
bj = {"table": "阴阳不将（圆图 p178：内环月建、次环月厌、外环不将干支）", "page": 178,
      "rule": "厌前干（二十四山方位在月厌之前半周者，春冬另加己、夏秋另加戊）配厌后支（月厌顺数后五辰），阳干配阳支、阴干配阴支",
      "months": {}, "mismatches": []}
for m in range(1, 13):
    d = set(BJ_DIAG[m].split()); r = bujiang(m); l = set(BJ_LILI[m].split()) if m in BJ_LILI else None
    assert len(d) == len(BJ_DIAG[m].split()), m
    bj['months'][M[m-1] + '月'] = {"月建": Z[jian(m)], "月厌": Z[yan(m)], "diagram": BJ_DIAG[m].split(),
        "lili_text_p179": BJ_LILI[m].split() if l else None,
        "computed": sorted(r, key=lambda s: (G.index(s[0]), Z.index(s[1]))), "doubt": BJ_DIAG_DOUBT.get(m)}
    if d != r: bj['mismatches'].append(f"{M[m-1]}月 图≠规则: 图多{sorted(d-r)} 图少{sorted(r-d)}")
    if l is None: bj['mismatches'].append(f"{M[m-1]}月 《历例》引文缺此月（印本八月后直接十月）")
    elif l != r: bj['mismatches'].append(f"{M[m-1]}月 《历例》≠规则: 文多{sorted(l-r)} 文少{sorted(r-l)}")
out['bujiang'] = bj

# 3. 建除所合丛辰 diagrams p170-172
sys.argv = ['x']
import congchen_check as C
cc = {"table": "建除十二神所合丛辰（12 圆图：内环十二月，外环该直当日所值神煞）", "pages": [170, 171, 172],
      "note": "p172 上排标题「十二成…」「十二收…」与圆图中心字（左收、右成）互换；下排标题「十二开…」「十二闭…」与圆图（左闭、右开）互换；按中心字与内容核定。扫描分辨率有限，带 ? 者存疑。",
      "cells": {}, "flags": []}
for jc in JC:
    cc['cells'][jc] = {M[m-1] + '月': {"day": Z[C.day(jc, m)], "shensha": CC[jc][m].split()} for m in range(1, 13)}
for b in C.bad:
    cc['flags'].append(f"{b[0]} {M[b[1]-1]}月（{b[2]}日）读作「{b[3]}」与该神常规起例不合（误读或原图误）")
out['congchen'] = cc

# 4. 大会 / 小会 立成 p181, p183
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
DH = {'正月': ('甲戌', "癸亥 甲子 乙丑 丙寅 丁卯 戊辰 己巳 庚午 辛未 壬申 癸酉", "岁位 岁后 岁对 岁前"),
      '七月': ('庚辰', "甲戌 乙亥 丙子 丁丑 戊寅 己卯", "岁对 岁前 岁位 岁后"),
      '二月': ('乙酉', "庚辰 辛巳 壬午 癸未 甲申", "岁位 岁后 岁对 岁前"),
      '八月': ('辛卯', "乙酉 丙戌 丁亥 戊子 己丑 庚寅", "岁对 岁前 岁位 岁后"),
      '五月': ('丙午', "辛卯 壬辰 癸巳 甲午 乙未 丙申 丁酉 戊戌 己亥 庚子 辛丑 壬寅 癸卯 甲辰 乙巳", "岁前 岁位 岁后 岁对"),
      '十一月': ('壬子', "丙午 丁未 戊申 己酉 庚戌 辛亥", "岁后 岁对 岁前 岁位"),
      '六月': ('丁巳', "壬子 癸丑 甲寅 乙卯 丙辰", "岁前 岁位 岁后 岁对"),
      '十二月': ('癸亥', "丁巳 戊午 己未 庚申 辛酉 壬戌 癸亥", "岁后 岁对 岁前 岁位")}
XH = {'二月': ('己酉', "丙午 丁未 戊申", "岁位 岁后 岁对 岁前"), '三月': ('戊辰', "癸亥 甲子 乙丑 丙寅 丁卯", "岁位 岁后 岁对 岁前"),
      '四月': ('己巳', "戊辰", "岁前 岁位 岁后 岁对"), '五月': ('戊午', "丁巳", "岁前 岁位 岁后 岁对"),
      '八月': ('己卯', "甲戌 乙亥 丙子 丁丑 戊寅", "岁对 岁前 岁位 岁后"),
      '九月': ('戊戌', "辛卯 壬辰 癸巳 甲午 乙未 丙申 丁本", "岁对 岁前 岁位 岁后"),
      '十月': ('己亥', "戊戌", "岁后 岁对 岁前 岁位"), '十一月': ('戊子', "乙酉 丙戌 丁亥", "岁后 岁对 岁前 岁位")}
def lead(day, stops):   # 从本会日逆数，至上一会止（含上会日、不含本日）
    i = JZ.index(day); res = []
    while True:
        i = (i - 1) % 60; res.append(JZ[i])
        if JZ[i] in stops: return res[::-1]
flags = []
dset = {v[0] for v in DH.values()}; allset = dset | {v[0] for v in XH.values()}
for k, (d, ld, s) in DH.items():
    calc = lead(d, dset); got = ld.split()
    if got != calc: flags.append(f"大会{k}{d} 所领日 印本{got} ≠ 推算{calc}")
for k, (d, ld, s) in XH.items():
    calc = lead(d, allset); got = ld.split()
    if got != calc: flags.append(f"小会{k}{d} 所领日 印本{got} ≠ 推算{calc}")
out['dahui_lichen'] = {"table": "阴阳大会立成", "page": 181, "cols": ["大会", "所领日", "春", "夏", "秋", "冬"],
    "rows": {k: [v[0], v[1].split()] + v[2].split() for k, v in DH.items()},
    "verdict": "所领日、天子/皇后/卿士/庶民分用四条，编者删去；春夏秋冬岁位岁对岁前岁后之目存以备考（p189）"}
out['xiaohui_lichen'] = {"table": "阴阳小会立成", "page": 183, "cols": ["小会", "所领日", "春", "夏", "秋", "冬"],
    "rows": {k: [v[0], v[1].split()] + v[2].split() for k, v in XH.items()},
    "verdict": "按语（p190）：小会皆建日、冲皆破日；《明原》（与《堪舆经》同）以二月己酉、八月己卯为小会，以二月己卯、八月己酉为阴道冲阳，当是互误。即小会应为二月己卯、八月己酉。九月末项印作「丁本」，应为丁酉。"}
out['hui_lead_check'] = flags

# 5. 立成 p188 (月 -> 日)
LC = {"行狠": {3: "甲申", 4: "乙未", 9: "庚寅", 10: "辛丑"}, "了戾": {3: "丙申", 4: "丁未", 9: "壬寅", 10: "癸丑"},
      "孤辰": {3: "戊申 庚申 壬申", 4: "己未 辛未 癸未", 9: "甲寅 丙寅 戊寅", 10: "乙丑 丁丑 己丑"},
      "单阴": {3: "戊辰"}, "纯阴": {10: "己亥"}, "孤阳": {9: "戊戌"}, "纯阳": {4: "己巳"},
      "岁薄": {4: "丙午 戊午", 10: "壬子 戊子"}, "逐阵": {6: "丙午 戊午", 12: "壬子 戊子"},
      "阴阳交破": {4: "癸亥", 10: "丁巳"}, "阴阳击冲": {5: "壬子", 11: "丙午"}, "阳破阴冲": {6: "癸丑", 12: "丁未"},
      "阴位": {3: "庚辰", 9: "甲戌"}, "阴道冲阳": {2: "己卯", 8: "己酉"}, "三阴": {1: "辛酉", 7: "乙卯"},
      "阳错": {1: "甲寅", 2: "乙卯", 3: "甲辰", 4: "丁巳 己巳", 6: "丁未 己未", 7: "庚申", 8: "辛酉", 9: "庚戌", 10: "癸亥", 12: "癸丑"},
      "阴错": {1: "庚戌", 2: "辛酉", 3: "庚申", 4: "丁未 己未", 6: "丁巳 己巳", 7: "甲辰", 8: "乙卯", 9: "甲寅", 10: "癸丑", 12: "癸亥"},
      "阴阳俱错": {5: "丙午", 11: "壬子"}, "绝阴": {4: "戊辰"}, "绝阳": {10: "戊戌"}}
out['lichen_p188'] = {"table": "立成（行狠至绝阳，月→日干支）", "page": 188, "cols": [x + '月' for x in M],
    "rows": {k: [v.get(m, "") for m in range(1, 13)] for k, v in LC.items()}}
for k, row in out['lichen_p188']['rows'].items(): assert len(row) == 12, k
# check 阳错/阴错 by 《堪舆经》「以阳(阴)建之支配当方之干，阴阳自相配」
FANG = {'寅': '甲', '卯': '乙', '辰': '甲', '巳': '丁', '午': '丙', '未': '丁', '申': '庚', '酉': '辛', '戌': '庚', '亥': '癸', '子': '壬', '丑': '癸'}
cf = []
for m in range(1, 13):
    if m in (5, 11): continue
    for name, z in (("阳错", Z[jian(m)]), ("阴错", Z[yan(m)])):
        exp = FANG[z] + z; got = LC[name].get(m, "").split()
        if exp not in got: cf.append(f"{name}{M[m-1]}月 推算{exp} 立成{got}")
        extra = [x for x in got if x != exp]
        if extra: cf.append(f"{name}{M[m-1]}月 立成另列{extra}（四、六月加己干，正文未说明）")
# 行狠/了戾/孤辰 check against 堪舆经 text (p184)
out['lichen_check'] = cf
json.dump(out, open(os.path.join(HERE, 'p154-193.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for sec in (bj['mismatches'], flags, cf, cc['flags']):
    print('\n'.join(sec)); print('---')
