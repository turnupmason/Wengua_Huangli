import json,collections
J=json.load(open(r'D:/Wengua_Huangli/.claude/worktrees/book-zeji-tongshu-fbd8ed/docs/sources/data/B084-jiri.json',encoding='utf-8'))
YP=json.load(open('yearpages.json'))
rows=sorted(J['months'],key=lambda r:r['first'] or '')
def year_of(d):
    for r in rows:
        if r['first'] and r['first']<=d<=r['last']: return r['year']
mk=collections.Counter(); zg=collections.Counter()
for m in J['marks']:
    y=year_of(m['d']); mk[y]+=1
    if '葬' in m['yi']: zg[y]+=1
dif=collections.Counter(d['year'] for d in J['diffs'] if d['kind']=='content')
dg=collections.Counter(d['year'] for d in J['diffs'] if d['kind']!='content')
nm=collections.Counter(r['year'] for r in J['months'])
print('| 农历年 | PDF 页 | 书页 | 月数 | 吉日 | 其中忌葬 | 异于推算：实误／字形 | 状态 |')
print('|---|---|---|---|---|---|---|---|')
for r in J['years']:
    y=r['year']; a,b=YP[str(y)]
    print(f"| {y} {r['ganzhi']} | {a}–{b} | {a-12}–{b-12} | {nm[y]} | {mk[y]} | {zg[y]} | {dif[y]}／{dg[y]} | 已录 |")
print()
print('| 年 | 龙治水 | 得辛 | 太岁 | 劫/灾/岁煞 | 坐煞/向煞 | 浮天空亡 | 大利/不利 | 岁破/厌/刑/害 | 纳音 | 书与推算不合 |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
for r in J['years']:
    c=r['calc']; b=r['book']
    mis='；'.join(f"{k}书作「{b[k]}」" for k in r['mismatch'])
    print(f"| {r['year']} | {c['龙治水']} | {c['得辛']} | {c['太岁']} | {c['劫煞']}{c['灾煞']}{c['岁煞(月煞)']} | {c['坐煞']}/{c['向煞']} | {c['浮天空亡']} | {c['大利']}/{c['不利']} | {c['岁破']}{c['岁厌']}{c['岁刑']}{c['岁害']} | {c['纳音']} | {mis} |")
print(sum(mk.values()), sum(zg.values()), sum(dif.values()), sum(dg.values()))
c=collections.Counter(d['col'] for d in J['diffs'] if d['kind']=='content'); print(c)
