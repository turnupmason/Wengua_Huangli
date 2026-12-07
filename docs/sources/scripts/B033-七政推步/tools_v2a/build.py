import json, re, sys
src, out = sys.argv[1], sys.argv[2]
frags = []; cur = None; state = {"juan": None, "title": None, "cols": None}
for line in open(src, encoding="utf-8"):
    line = line.rstrip("\n")
    if not line.strip(): continue
    if line.startswith("@page"):
        kv = dict(re.findall(r"(\w+)=(\S+)", line))
        page = int(line.split()[1])
        if "juan" in kv: state["juan"] = int(kv["juan"])
        if "title" in kv: state["title"] = kv["title"]
        cur = {"pdf": 2, "page": page, "juan": state["juan"], "title": state["title"],
               "part": kv.get("part", "continued"), "columns": None, "rows": [], "notes": ""}
        frags.append(cur); continue
    if line.startswith("@cols"):
        state["cols"] = line[6:].split("|"); continue
    if line.startswith("@notes"):
        cur["notes"] = line[7:]; continue
    cells = line.split("|")
    assert len(cells) == len(state["cols"]), (cur["page"], line)
    cur["columns"] = state["cols"]; cur["rows"].append(cells)
with open(out, "w", encoding="utf-8") as f:
    for fr in frags: f.write(json.dumps(fr, ensure_ascii=False) + "\n")
print(len(frags), sum(len(f["rows"]) for f in frags))
