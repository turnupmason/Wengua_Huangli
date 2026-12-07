# 校验 m02.json：干支次序与字段、日头与推算（纳音/日体/建除）、神煞与 B007-yueshen.py 推算、与 OCR 稿之差
import json, importlib.util as U, sys
sys.stdout.reconfigure(encoding="utf-8")
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
M = json.load(open("m02.json", encoding="utf8"))
DR = json.load(open(REPO + "B007-yuebiao.json", encoding="utf8"))["months"]["2"]["日"]
s = U.spec_from_file_location("ys", REPO + "B007-yueshen.py"); ys = U.module_from_spec(s); s.loader.exec_module(ys)
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
# 印本误字 → 正字（仅用于比对；JSON 保留印本字形）
FIX = {"月官": "月害", "开吏": "天吏", "扫摇": "招摇", "金田": "金匮", "身忌": "血忌", "身支": "血支", "朋建": "月建",
       "天时": "大时", "大财": "大败", "成池": "咸池", "往日": "往亡", "玄武": "元武",
       "竖拄上梁": "竖柱上梁", "收养": "牧养", "破屋坏墙": "破屋坏垣", "龙爵受封": "袭爵受封", "喜铸": "鼓铸",
       "临政新民": "临政亲民", "临政亲世": "临政亲民", "上官放任": "上官赴任", "沐洛": "沐浴", "平治道涂": "平治道途"}
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
bad = []
# 1 次序与字段
if list(M["days"]) != JZ: bad.append("干支次序不合六十甲子")
for g, d in M["days"].items():
    for f in ("page", "header", "ji", "xiong"):
        if f not in d: bad.append(f"{g} 缺 {f}")
    if not d["zhushi_buyi"] and not ("yi" in d and "ji_shi" in d): bad.append(f"{g} 缺宜忌")
    if d["zhushi_buyi"] and (d["yi"] or d["ji_shi"]): bad.append(f"{g} 诸事不宜却有宜忌")
    if not d["header"].endswith("日"): bad.append(f"{g} 日头不以日结尾")
    p = DR[g]; exp = g + p["纳音"] + p["日体"] + p["建除"] + "日"
    if d["header"] != exp: bad.append(f"{g} 日头印本「{d['header']}」≠推算「{exp}」")
    for f in ("ji", "xiong", "yi", "ji_shi"):
        if len(d[f]) != len(set(d[f])): bad.append(f"{g} {f} 有重名")
pp = [d["page"] for d in M["days"].values()]
if pp != sorted(pp) or pp[0] < M["pages"][0] or pp[-1] > M["pages"][1]: bad.append("页码不递增或越界")
# 建除循环：二月建卯，日支卯为建
for g, d in M["days"].items():
    jc = "建除满平定执破危成收开闭"[(Z.index(g[1]) - Z.index("卯")) % 12]
    if d["header"][-2] != jc: bad.append(f"{g} 建除印本 {d['header'][-2]} ≠ {jc}")
print("== 1 结构/日头/建除 ==", "无问题" if not bad else "", *bad, sep="\n")
# 2 神煞推算比对
print("== 2 与 B007-yueshen.shensha(2, gz) 比对 ==")
n_raw = n_left = 0
for g, d in M["days"].items():
    rule = {x for x in ys.shensha(2, g) if not x.endswith("日") or x in KEEP}
    book = set(d["ji"]) | set(d["xiong"])
    fixed = {FIX.get(x, x) for x in book}
    if book != rule:
        n_raw += 1
        extra, miss = sorted(fixed - rule), sorted(rule - fixed)
        tag = "（印本误字校后相合）" if not extra and not miss else ""
        if extra or miss: n_left += 1
        print(f"{g} p{d['page']}: 书有算无 {sorted(book - rule)} 算有书无 {sorted(rule - book)} {tag}"
              + (f" | 校误字后仍差：书多 {extra} 书少 {miss}" if extra or miss else ""))
print(f"直接不合 {n_raw} 日；校印本误字后仍不合 {n_left} 日")
# 3 与 OCR 稿之差
print("== 3 与 OCR 稿（B007-yuebiao.json months['2']）之差 ==")
SRC = {"ji": "吉神", "xiong": "凶神", "yi": "宜", "ji_shi": "忌"}
tot = {"增": 0, "删": 0, "改": 0}; changed = 0
for g, d in M["days"].items():
    p = DR[g]; parts = []
    for f, k in SRC.items():
        a, b = p[k] or [], d[f]
        if a == b: continue
        add, rem = [x for x in b if x not in a], [x for x in a if x not in b]
        ch = [(r, x) for r in rem for x in add if FIX.get(x, x) == FIX.get(r, r)]
        for r, x in ch: add.remove(x); rem.remove(r)
        order = not add and not rem and not ch
        tot["增"] += len(add); tot["删"] += len(rem); tot["改"] += len(ch)
        parts.append(f"{k}: " + " ".join(filter(None, [f"+{add}" if add else "", f"-{rem}" if rem else "",
                     f"改{['%s→%s' % c for c in ch]}" if ch else "", "（次序）" if order else ""])))
    if p["宜"] is None or p["忌"] is None: parts.append(f"OCR 稿缺此日（来源 {p['来源']}）")
    if parts: changed += 1; print(g, "；".join(parts))
print(f"改动 {changed} 日；名目 增 {tot['增']} 删 {tot['删']} 改字 {tot['改']}")
