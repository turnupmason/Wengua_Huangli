# usage: python addt.py tables.json  -> appends/replaces tables (by id) into repo JSON
import json,sys,os
P=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-tongshu-c7caff\docs\sources\data\B078-j01-03.json"
if os.path.exists(P): d=json.load(open(P,encoding='utf8'))
else: d={"source":"B078《崇正辟谬永吉通书》序、卷一至卷三（书页 1–60；逐页看图照录；AI 录入，未经人工审定）","coverage":[],"tables":[]}
new=json.load(open(sys.argv[1],encoding='utf8'))
for t in new:
    n=len(t["columns"])
    for r in t["rows"]: assert len(r)==n,(t["id"],r)
    d["tables"]=[x for x in d["tables"] if x["id"]!=t["id"]]+[t]
json.dump(d,open(P,'w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(d["tables"]),"tables")
