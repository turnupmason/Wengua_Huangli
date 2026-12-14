# B007 卷十 宜忌：孙本影像录文（B007-sun-j10-11.json）× 刘本影像录文（B007-p350-384.json）逐条对校。
# 两本都按图录入；本脚本把两本的宜／忌单按卷十一用事名切词后比较，列出用事名层面的不同（分词、点断、异体不算）。
# 运行：python -X utf8 -W ignore docs/sources/scripts/B007-协纪辨方书/j10_sun_liu_cmp.py
# 结论（逐条是非）写在 docs/sources/books/B007/S6-异文与存疑核定.md 第一节。AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).resolve().parents[2] / "data"
S = json.loads((D / "B007-sun-j10-11.json").read_text(encoding="utf-8"))
L = json.loads((D / "B007-p350-384.json").read_text(encoding="utf-8"))["entries"]
U = json.loads((D / "B007-p385-399.json").read_text(encoding="utf-8"))
SUN = S["卷十前半"]["entries"] + S["卷十后半与卷十一"]["entries"]

# 用事名：卷十一 73 事，拆开复合名（颁诏、覃恩……）以便两本不同点断都能对上
EV = [e["name"] for e in U["events"]]
PARTS = ["颁诏", "覃恩", "肆赦", "施恩封拜", "诏命公卿", "招贤", "举正直", "施恩惠", "恤孤惸", "行惠爱", "雪冤枉", "缓刑狱", "庆赐", "赏贺",
         "行幸", "遣使", "选将", "训兵", "开渠", "穿井", "补垣", "塞穴", "整容", "剃头", "袭爵受封", "上表章", "畋猎", "取鱼", "宣布政事"]
VOC = sorted(set(EV + PARTS), key=len, reverse=True)
NORM = [("茕", "惸"), ("卦拜", "封拜"), ("涂", "途"), ("碾", "硙"), ("采", "采"), ("安抚过境", "安抚边境"), ("修饰垣墙壁", "修饰垣墙"),
        ("同后仿此", ""), ("置产室", "修置产室"), ("修修置产室", "修置产室"), ("整手足", "整手足甲"), ("整手足甲甲", "整手足甲")]


def toks(lst):
    s = "".join(lst) if isinstance(lst, list) else str(lst)
    for a, b in NORM:
        s = s.replace(a, b)
    s = re.sub(r"[\s、，,。.．;；:：「」（）()\[\]?]", "", s)
    out, i, rest = set(), 0, ""
    while i < len(s):
        for v in VOC:
            if s.startswith(v, i):
                out.add(v); i += len(v); break
        else:
            rest += s[i]; i += 1
    # 复合名归一：颁诏+覃恩+肆赦 与 覃恩肆赦 同记
    for whole, ps in (("覃恩肆赦", ["覃恩", "肆赦"]), ("诏命公卿招贤", ["诏命公卿", "招贤"]), ("施恩惠恤孤惸", ["施恩惠", "恤孤惸"]),
                      ("行惠爱雪冤枉缓刑狱", ["行惠爱", "雪冤枉", "缓刑狱"]), ("庆赐赏贺", ["庆赐", "赏贺"]), ("行幸遣使", ["行幸", "遣使"]),
                      ("选将训兵", ["选将", "训兵"]), ("开渠穿井", ["开渠", "穿井"]), ("补垣塞穴", ["补垣", "塞穴"]), ("整容剃头", ["整容", "剃头"]),
                      ("畋猎取鱼", ["畋猎", "取鱼"])):
        if whole in out:
            out.discard(whole); out.update(ps)
    return out, rest


diffs = []
assert len(SUN) == 97, len(SUN)
for i, se in enumerate(SUN):
    le = L[i]
    assert set(se["shen"]) - {"普护"} <= set(le["shen"]) | {"玄武", "普护"}, (i, se["shen"], le["shen"])
    for f in ("yi", "ji"):
        a, ra = toks(se.get(f, []))
        b, rb = toks(le.get(f, []))
        if a != b:
            diffs.append(("/".join(le["shen"]), f, le["page"], se["page"], sorted(a - b), sorted(b - a), ra, rb))
print(f"卷十 孙本 {len(SUN)} 条 × 刘本前 {len(SUN)} 条（另刘本百忌日 15 条单列）：宜忌单用事名不同 {len(diffs)} 处")
for n, (shen, f, lp, sp, sa, lb, ra, rb) in enumerate(diffs, 1):
    print(f"{n:>2}. {shen}｜{'宜' if f == 'yi' else '忌'}｜刘 p{lp}／孙 p{sp}｜孙有刘无 {sa}｜刘有孙无 {lb}" + (f"｜未切开 孙「{ra}」刘「{rb}」" if ra or rb else ""))

# 百忌日两本
bl = {x["day"]: x["ji"] for x in L and json.loads((D / "B007-p350-384.json").read_text(encoding="utf-8"))["baiji_ri"]}
bs = S["卷十后半与卷十一"]["baiji_ri"]
print("百忌日 孙本：", json.dumps(bs, ensure_ascii=False)[:300])
print("百忌日 刘本：", bl)
