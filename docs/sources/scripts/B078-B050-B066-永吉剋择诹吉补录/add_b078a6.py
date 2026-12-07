# usage: python add_b078a6.py NEW.json  -> appends NEW["tables"] (replacing same id) and NEW["coverage"] entries to target
import json, sys
T = r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-tongshu-c7caff\docs\sources\data\B078-j11-12a.json"
d = json.load(open(T, encoding="utf-8")); n = json.load(open(sys.argv[1], encoding="utf-8"))
for t in n.get("tables", []):
    assert all(len(r) == len(t["columns"]) for r in t["rows"]), t["id"]
    d["tables"] = [x for x in d["tables"] if x["id"] != t["id"]] + [t]
d["coverage"] += n.get("coverage", [])
for k, v in n.get("patch", {}).items():  # patch: {"id": {field: value}}
    for x in d["tables"]:
        if x["id"] == k: x.update(v)
json.dump(d, open(T, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(d["tables"]), "tables")
