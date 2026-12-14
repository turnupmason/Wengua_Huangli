# B007 机读数据 → 同名 .txt 人读版（STANDARD S4）。逐个 docs/sources/data/B007-*.json 生成 B007-*.txt，内容与 JSON 逐项相同，只换排法。
# 运行：python -X utf8 -W ignore docs/sources/scripts/B007-协纪辨方书/json2txt.py        （加 --check 只核对 .txt 是否最新，不写文件）
# 排法：有 cols/rows 的表按行列出；值全是短项的对象压成一行（如月表一日、日表一时）；其余按层级缩进。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).resolve().parents[2] / "data"
SELF = "docs/sources/scripts/B007-协纪辨方书/json2txt.py"


def cell(v):
    if isinstance(v, list):
        return "／".join(cell(x) for x in v) if v else "□"
    if isinstance(v, dict):
        return "｛" + "；".join(f"{k}:{cell(x)}" for k, x in v.items()) + "｝"
    return "□" if v in (None, "") else str(v)


def flat(d):  # 值都是标量或标量列表 → 可压成一行
    return isinstance(d, dict) and all(not isinstance(v, (dict, list)) or (isinstance(v, list) and all(not isinstance(x, (dict, list)) for x in v)) for v in d.values())


def out(x, key, ind, L):
    pad = "  " * ind
    if isinstance(x, dict) and isinstance(x.get("cols"), list) and isinstance(x.get("rows"), (dict, list)):
        L.append(f"{pad}【{x.get('table', key)}】" + "".join(f" {k}:{cell(v)}" for k, v in x.items() if k not in ("table", "cols", "rows") and not isinstance(v, (dict, list))))
        L.append(f"{pad}  列：" + " | ".join(cell(c) for c in x["cols"]))
        rows = x["rows"].items() if isinstance(x["rows"], dict) else enumerate(x["rows"], 1)
        for k, r in rows:
            L.append(f"{pad}  {k}：" + (" | ".join(cell(c) for c in r) if isinstance(r, list) else cell(r)))
        for k, v in x.items():
            if k not in ("table", "cols", "rows") and isinstance(v, (dict, list)):
                out(v, k, ind + 1, L)
    elif isinstance(x, dict):
        if flat(x) and len(x) <= 40:
            L.append(f"{pad}{key}｜" + "｜".join(f"{k}：{cell(v)}" for k, v in x.items()))
            return
        L.append(f"{pad}{key}" if key else "")
        for k, v in x.items():
            if isinstance(v, (dict, list)):
                out(v, k, ind + 1, L)
            else:
                L.append(f"{pad}  {k}：{cell(v)}")
    elif isinstance(x, list):
        if all(not isinstance(v, (dict, list)) for v in x):
            L.append(f"{pad}{key}：{cell(x)}")
        elif all(not isinstance(v, (dict, list)) or (isinstance(v, list) and all(not isinstance(y, (dict, list)) for y in v)) for v in x):
            L.append(f"{pad}{key}：" + " | ".join(cell(v) for v in x))
        else:
            L.append(f"{pad}{key}（{len(x)} 项）")
            for i, v in enumerate(x, 1):
                nm = v.get("table") or v.get("year") or "／".join(v.get("shen", [])) or v.get("name") or str(i) if isinstance(v, dict) else str(i)
                out(v, f"{i}. {nm}" if isinstance(v, dict) else str(i), ind + 1, L)
    else:
        L.append(f"{pad}{key}：{cell(x)}")


def render(p):
    d = json.loads(p.read_text(encoding="utf-8"))
    src = d.get("source") or d.get("_source") or (d.get("_meta") or {}).get("source") or ""
    L = [f"# B007《钦定协纪辨方书》{p.stem}（人读版）", f"# 来源：{src}" if src else "# 来源：见 JSON",
         f"# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {p.name}；由 {SELF} 生成，勿手改", "# □ = 空格／无", ""]
    out(d, "", 0, L)
    return "\n".join(l for l in L) + "\n"


check = "--check" in sys.argv
bad = 0
files = sorted(D.glob("B007-*.json"))
for p in files:
    t = render(p)
    q = p.with_suffix(".txt")
    if check:
        if not q.exists() or q.read_text(encoding="utf-8") != t:
            bad += 1; print("过期或缺：", q.name)
    else:
        q.write_text(t, encoding="utf-8", newline="\n")
print(f"{len(files)} 个 JSON，" + (f".txt 过期／缺 {bad} 个" if check else f"已写 {len(files)} 个 .txt"))
sys.exit(1 if bad else 0)
