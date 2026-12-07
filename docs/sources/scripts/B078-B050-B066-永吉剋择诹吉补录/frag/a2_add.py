# usage: python a2_add.py <tables.py>  — exec the file, which defines T (list of table dicts); check & append to jsonl
import json, sys, os
G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
ns = {}
exec(open(sys.argv[1], encoding="utf-8").read(), ns)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "B078-A2.tables.jsonl")
have = set()
if os.path.exists(out):
    for l in open(out, encoding="utf-8"):
        if l.strip(): have.add(json.loads(l)["id"])
with open(out, "a", encoding="utf-8") as f:
    for t in ns["T"]:
        n = len(t["columns"])
        for r in t["rows"]:
            assert len(r) == n, (t["id"], r[0], len(r), n)
        assert t["id"] not in have, ("dup id", t["id"])
        f.write(json.dumps(t, ensure_ascii=False) + "\n"); have.add(t["id"])
        print("added", t["id"], len(t["rows"]), "rows")
