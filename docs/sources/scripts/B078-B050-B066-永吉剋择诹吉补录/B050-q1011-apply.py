# B050 q1011：把 B050-q1011-jiaozheng.json 的改正与补录写进 B050-24shan.json 两份副本（docs/sources/data 与 apps/huangli/server/data），
# 并同步改 B050-24shan.txt 的对应字。只改录入，不改照录的吉凶。可重复运行（已改的跳过）。
# 用法：python -I B050-q1011-apply.py
import json, os, re, sys, shutil
sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
P = os.path.join(ROOT, "docs/sources/data/B050-24shan.json")
P2 = os.path.join(ROOT, "apps/huangli/server/data/B050-24shan.json")
T = os.path.join(ROOT, "docs/sources/data/B050-24shan.txt")
J = json.load(open(os.path.join(ROOT, "docs/sources/data/B050-q1011-jiaozheng.json"), encoding="utf-8"))
d = json.load(open(P, encoding="utf-8")); txt = open(T, encoding="utf-8").read()
SH = {s["shan"]: s for s in d["shan"]}; n = 0

def tsub(old, new, scope=None):  # 改 .txt：在 scope 行（以 scope 开头的那段）里替换一次
    global txt
    if scope:
        i = txt.index(scope); j = txt.find("\n## ", i + 1); j = len(txt) if j < 0 else j
        seg = txt[i:j]
        if old in seg: txt = txt[:i] + seg.replace(old, new, 1) + txt[j:]
    elif old in txt: txt = txt.replace(old, new, 1)

for c in J["corrections"]:
    k = c["kind"]
    if k == "years":
        cell = d["years"][c["year"]][c["shan"]]
        if cell[c["line"]] == c["recorded"]:
            cell[c["line"]] = c["fix"]; n += 1
            tsub(f"{c['shan']}:" + (f"{c['recorded']} {cell[1]}" if c["line"] == 0 else f"{cell[0]} {c['recorded']}"),
                 f"{c['shan']}:{cell[0]} {cell[1]}")
    elif k == "sha":
        s = SH[c["shan"]]["sha"]; v = s[c["key"]]
        if v.startswith(c["recorded_prefix"]):
            s[c["key"]] = c["fix_prefix"] + v[len(c["recorded_prefix"]):]; n += 1
            tsub(f"{c['key']} {c['recorded_prefix']}", f"{c['key']} {c['fix_prefix']}", f"## {c['shan']}山")
        if "add" in c and c["add"]["key"] not in s:
            items = list(s.items()); i = [a for a, _ in items].index(c["key"]) + 1
            items.insert(i, (c["add"]["key"], c["add"]["value"])); s.clear(); s.update(items); n += 1
            tsub(f"{c['key']} {c['fix_prefix']}", f"{c['key']} {c['fix_prefix']}|{c['add']['key']} {c['add']['value'].split('（')[0]}", f"## {c['shan']}山")
    elif k == "set":  # 整格改值（或改键名）
        s = SH[c["shan"]]["sha"]
        if c.get("rename") and c["rename"][0] in s:
            items = [(c["rename"][1] if a == c["rename"][0] else a, b) for a, b in s.items()]; s.clear(); s.update(items); n += 1
            tsub(f"|{c['rename'][0]} ", f"|{c['rename'][1]} ", f"## {c['shan']}山")
        if "value" in c and s.get(c["key"]) != c["value"]:
            s[c["key"]] = c["value"]; n += 1
        for gone in c.get("drop", []):
            if gone in s: del s[gone]; n += 1
    elif k == "shanyun":
        for sh in c["shan"]:
            rows = SH[sh]["shanyun"]
            for old, new in c["rows"]:
                if old in rows: rows[rows.index(old)] = new; n += 1; tsub(old, new, f"## {sh}山")
    elif k == "note":
        for sh in c["shan"]:
            ns = SH[sh]["notes"]
            for i, x in enumerate(ns):
                if c["match"] in x and c["append"] not in x: ns[i] = x + c["append"]; n += 1
    elif k == "move_note":
        for sh in c["shan"]:
            for key, v in list(SH[sh]["sha"].items()):
                m = re.search(r"(\\n|\n)#", v)
                if m:
                    SH[sh]["sha"][key] = v[:m.start()].rstrip(); n += 1
                    for line in re.split(r"(?:\\n|\n)#\s*", v[m.start():]):
                        if line.strip(): SH[sh]["notes"].append(line.strip())
for c in J["supplements"]:
    for sh, key, old, new in c.get("apply", []):
        v = SH[sh]["sha"][key]
        if v.startswith(old) and not v.startswith(new):
            SH[sh]["sha"][key] = new + v[len(old):]; n += 1; tsub(f"{key} {old}", f"{key} {new}", f"## {sh}山")

out = json.dumps(d, ensure_ascii=False, indent=1)
open(P, "w", encoding="utf-8", newline="").write(out)
shutil.copyfile(P, P2)
open(T, "w", encoding="utf-8", newline="\r\n").write(txt)  # .txt 原为 CRLF
print(f"改动 {n} 处；已写 {P} 并复制到 {P2}；.txt 同步")
