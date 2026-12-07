import json,sys,re
G="甲乙丙丁戊己庚辛壬癸"; Z="子丑寅卯辰巳午未申酉戌亥"
tabs=[json.loads(l) for l in open("A4.jsonl",encoding="utf8")]
ids=set(); bad=[]
for t in tabs:
    assert t["id"] not in ids, t["id"]; ids.add(t["id"])
    n=len(t["columns"])
    for r in t["rows"]:
        if len(r)!=n: bad.append((t["id"],"len",r))
        for cell in r[1:]:
            for tok in re.split(r"[ ；;，、]",cell):
                tok=tok.strip("（）()")
                if len(tok)>=2 and tok[0] in G and tok[1] in Z:
                    if G.index(tok[0])%2!=Z.index(tok[1])%2: bad.append((t["id"],"gz",tok))
                elif len(tok)==2 and tok[1] in Z and tok[0] not in "五外" and tok[0] in "巳戊甲":
                    bad.append((t["id"],"odd",tok))
    # month tables complete?
    if t["columns"][0]=="月" and t["rows"] and t["rows"][0][0]=="正月":
        if len(t["rows"])!=12: bad.append((t["id"],"months",len(t["rows"])))
print(len(tabs),"tables")
for b in bad: print(b)
