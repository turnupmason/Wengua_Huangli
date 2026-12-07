import json,re
d=json.load(open(r'D:\Wengua_Huangli\.claude\worktrees\book-bulu-tongshu-c7caff\docs\sources\data\B078-j11-12a.json',encoding='utf-8'))
G="甲乙丙丁戊己庚辛壬癸";Z="子丑寅卯辰巳午未申酉戌亥"
bad=[]
for t in d['tables']:
    for r in t['rows']:
        assert len(r)==len(t['columns'])
        for c in r[1:]:
            for tok in re.split(r"[ ；、，]",c):
                if len(tok)==2 and tok[0] in G and tok[1] in Z:
                    if G.index(tok[0])%2!=Z.index(tok[1])%2: bad.append((t['id'],tok))
print(bad)
