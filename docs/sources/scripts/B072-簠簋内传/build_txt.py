# B072《簠簋内传》上册：由机读版 B072-futsuki.json 生成人读版 B072-futsuki.txt（S4）
# 用法：python -X utf8 -P -E build_txt.py   （路径按本文件位置找仓库）
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"
src = DATA / "B072-futsuki.json"
d = json.loads(src.read_text(encoding="utf-8"))
M = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]


def cell(v):
    if isinstance(v, list):
        return "".join(str(x) for x in v) if all(isinstance(x, str) and len(x) <= 2 for x in v) else "、".join(str(x) for x in v)
    if isinstance(v, dict):
        return "；".join(f"{k}：{cell(x)}" for k, x in v.items())
    return str(v)


def block(v, ind="  "):
    out = []
    if isinstance(v, dict) and set(v) <= set(M) and len(v) >= 6:  # 月表：一行十二格
        out.append(ind + "　".join(f"{m.replace('月', '')}{cell(v[m])}" for m in M if m in v))
    elif isinstance(v, dict):
        for k, x in v.items():
            if isinstance(x, dict) and set(x) <= set(M) and len(x) >= 6:
                out.append(f"{ind}{k}：")
                out += block(x, ind + "  ")
            else:
                out.append(f"{ind}{k}：{cell(x)}")
    elif isinstance(v, list) and all(isinstance(x, str) and len(x) <= 2 for x in v):
        out.append(ind + " ".join(v))
    elif isinstance(v, list):
        for x in v:
            out.append(ind + "- " + cell(x))
    else:
        out.append(ind + str(v))
    return out


L = [f"# B072《簠簋内传》上册（卷之一、卷之二）逐表人读版",
     f"# 机读版 B072-futsuki.json；本文件由 docs/sources/scripts/B072-簠簋内传/build_txt.py 生成，勿手改",
     f"# {d['_meta']['status']}", ""]
for k, v in d["_meta"].items():
    L.append(f"{k}：{v}")
L.append("")
for name, it in d.items():
    if name.startswith("_"):
        continue
    L.append(f"## {name}（PDF 页 {it.get('page', '')}）" + (f"　{it['basis']}" if "basis" in it else ""))
    for key, v in it.items():
        if key in ("page", "basis"):
            continue
        if key == "data":
            L += block(v)
        else:
            L.append(f"  [{key}]")
            L += block(v, "    ")
    L.append("")
L.append("## 存疑逐条结论（_s6）")
for x in d["_s6"]:
    L.append(f"  {x['n']}. {x['item']}（p{x['page']}）读作「{x['read']}」→ {x['conclusion']}")
(DATA / "B072-futsuki.txt").write_text("\n".join(L) + "\n", encoding="utf-8")
print("wrote", DATA / "B072-futsuki.txt", len(L), "lines")
