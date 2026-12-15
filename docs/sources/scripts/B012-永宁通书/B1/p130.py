import os
import csv
d={'辛酉':"""离 坤 中 艮 震 艮 震 兑 坤 中
乾 坎 兑 坎 离 巽 离 坤 巽 兑
坎 兑 兑 巽 巽 巽 巽 坎 坎 兑
兑 巽 巽 坎 坎 坎 坎 兑 兑 兑
坎 中 坎 中 兑 中 坎 中 坎 坤""",
'壬戌':"""艮 坎 巽 兑 坤 兑 坤 乾 坎 巽
中 离 乾 离 艮 震 艮 坎 震 乾
离 乾 乾 震 震 震 震 离 离 乾
乾 震 震 离 离 离 离 乾 乾 乾
离 巽 离 巽 乾 巽 离 巽 离 坎""",
'癸亥':"""兑 离 震 乾 坎 乾 坎 中 离 震
巽 艮 中 艮 兑 坎 巽 离 坤 中
艮 中 中 坤 坤 坤 坤 艮 艮 中
中 坤 坤 艮 艮 艮 艮 中 中 中
艮 震 艮 震 中 震 艮 震 艮 离"""}
t={}
for r in csv.reader(open(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '..')) + '/docs/sources/data/B012-minghuo-lumaguiren.tsv',encoding='utf8'),delimiter='\t'):
    t[(r[0],r[1])]=r[2:7]
G='甲乙丙丁戊己庚辛壬癸'
for y,s in d.items():
    rows=[l.split() for l in s.splitlines()]
    for i,g in enumerate(G):
        for j in range(5):
            if rows[j][i]!=t[(y,g)][j]: print(y,g,j,'docx',rows[j][i],'tsv',t[(y,g)][j])
