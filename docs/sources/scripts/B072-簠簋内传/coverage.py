# B072《簠簋内传》上册 逐页覆盖表自检（S2）：读 docs/sources/books/B072.md 第三节覆盖表，核 PDF 1–24 页每页一行、左右叶都有内容与状态，
# 漏页 0；再核 B072-futsuki.json 每项所引页（如 20L、21L–22R）都落在覆盖表标「已录」的半叶上。
# 用法：python3 -X utf8 -P -E coverage.py      AI 录入整理；创始人 2026-12-06 授权默认审定
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
md = (ROOT / "docs/sources/books/B072.md").read_text(encoding="utf-8")
body = md.split("<!-- 覆盖表起 -->")[1].split("<!-- 覆盖表止 -->")[0]
rows = [r for r in body.splitlines() if re.match(r"\| *\d+ *\|", r)]
pages, half = [], {}
for r in rows:
    c = [x.strip() for x in r.strip("|").split("|")]
    n = int(c[0]); pages.append(n)
    for tag, text, st in (("R", c[2], c[4]), ("L", c[3], c[5])):
        assert text and st, f"p{n}{tag} 缺内容或状态"
        assert st in ("已录", "空白", "非书叶", "已录（字小已放大）"), f"p{n}{tag} 状态「{st}」不在允许值内"
        half[f"{n}{tag}"] = st
bad = []
assert pages == list(range(1, 25)), f"页序不对：{pages}"
d = json.loads((ROOT / "docs/sources/data/B072-futsuki.json").read_text(encoding="utf-8"))
refs = 0
for k, v in d.items():
    if k.startswith("_"):
        continue
    for a, b in re.findall(r"(\d+[RL])(?:–(\d+[RL]))?", v["page"]):
        seq = [a] if not b else [f"{p}{t}" for p in range(int(a[:-1]), int(b[:-1]) + 1) for t in "RL"]
        if b:  # 区间按阅读顺序 R→L 截取
            seq = seq[seq.index(a): seq.index(b) + 1]
        for h in seq:
            refs += 1
            if not half.get(h, "").startswith("已录"):
                bad.append(f"{k} 引 {h}（覆盖表为「{half.get(h)}」）")
print(f"覆盖表 {len(pages)} 页、{len(half)} 半叶；已录 {sum(s.startswith('已录') for s in half.values())}、空白 {sum(s == '空白' for s in half.values())}、非书叶 {sum(s == '非书叶' for s in half.values())}；漏页 {24 - len(set(pages))}")
print(f"JSON {sum(1 for k in d if not k.startswith('_'))} 项引半叶 {refs} 次，落在非「已录」半叶 {len(bad)} 处" + (("：" + "；".join(bad)) if bad else ""))
assert not bad
print("通过")
