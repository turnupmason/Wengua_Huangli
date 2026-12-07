# check j10b-11.json: table shape, 干支 validity & month order, 百忌日 cycle, 卷十一 vs 卷十 cross-consistency. Reports, never fixes.
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
J = json.load(open(f"{S}/notes3/j10b-11.json", encoding="utf-8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
bad = []
# 1 等第表：每行恰 6 栏，每组首项为月份
for r, row in J["dengdi_table"]["rows"].items():
    if set(row) != set(J["dengdi_table"]["cols"]): bad.append(f"等第表 {r} 栏数/栏名 {list(row)}")
    for c, gs in row.items():
        for g in gs:
            if not g[0].endswith("月"): bad.append(f"等第表 {r}/{c} 组首非月份: {g}")
# 2 干支合法（阴阳同性）与月序递增
MN = {n: i + 1 for i, n in enumerate("正二三四五六七八九十")} | {"十一": 11, "十二": 12}
def ganzhi_ok(gz): return gz[0] in G and gz[1] in Z and G.index(gz[0]) % 2 == Z.index(gz[1]) % 2
for e in J["entries"]:
    for seg in e["cond"].split("；"):
        ms = re.findall(r"(十二|十一|[正二三四五六七八九十])月((?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])+)", seg)
        for m, gzs in ms:
            for i in range(0, len(gzs), 2):
                if not ganzhi_ok(gzs[i:i + 2]): bad.append(f"{e['shen'][0]} 干支非法 {m}月{gzs[i:i+2]}")
        nums = [MN[m] for m, _ in ms]
        part = seg.split("=>")[0]
        ns = [MN[m] for m in re.findall(r"(十二|十一|[正二三四五六七八九十])月(?=[甲乙丙丁戊己庚辛壬癸])", part)]
        if ns != sorted(ns): bad.append(f"{e['shen'][0]} 月序不递增 {ns}: {part[:30]}")
# 2b 无禄日：岁月/太阳填实之日应为干禄落旬空——检查干支合法
# 3 百忌日：天干/地支各不重复，按甲→癸、子→亥次序
bj = [b["day"] for b in J["baiji_ri"]]
gs_, zs_ = [d for d in bj if d in G], [d for d in bj if d in Z]
if gs_ != sorted(gs_, key=G.index) or zs_ != sorted(zs_, key=Z.index) or len(set(bj)) != len(bj): bad.append(f"百忌日次序 {bj}")
# 4 铺注条例末条：德合与赦愿所会之辰——天愿/天赦表推
TY = dict(zip(range(1, 13), ["乙亥", "甲戌", "乙酉", "丙申", "丁未", "戊午", "己巳", "庚辰", "辛卯", "壬寅", "癸丑", "甲子"]))
TS = {m: ("戊寅" if m in (1, 2, 3) else "甲午" if m in (4, 5, 6) else "戊申" if m in (7, 8, 9) else "甲子") for m in range(1, 13)}
last = J["puzhu_tiaoli"][-1]
for m, gz in re.findall(r"(十二|十一|[正二三四五六七八九十])月([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])", last):
    n = MN[m]
    if gz not in (TY[n], TS[n]): bad.append(f"铺注末条 {m}月{gz} 既非天愿({TY[n]})亦非天赦({TS[n]})")
# 5 卷十一 用事宜忌 ⇄ 卷十 神煞条（刘本卷十前半 + 本 JSON 后半）交叉核对
Y = json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))
A = {"整容剃头": ["整容", "剃头"], "行幸遣使": ["行幸", "遣使"], "招贤举正直": ["招贤", "举正直"], "诏贤举正直": ["招贤", "举正直"], "伐木栽种": ["伐木", "栽种"],
     "覃恩肆赦": ["覃恩", "肆赦"], "庆赐赏贺": ["庆赐", "赏贺"], "开仓库出货财": ["开仓库出货财"], "求医疗目": ["求医疗病"], "祭礼": ["祭祀"], "求福": ["求嗣"],
     "颁诏覃恩": ["颁诏", "覃恩"], "肆赦施恩": ["肆赦"], "贺宴会": ["赏贺", "宴会"], "庆赐赏": ["庆赐"], "经络酝酿": ["经络", "酝酿"], "开布": ["开市"], "立券": ["立券交易"], "交易": ["立券交易"],
     "畋猎取鱼": ["畋猎", "取鱼"], "选将训兵": ["选将训兵"], "施恩": ["施恩封拜"], "封拜": ["施恩封拜"], "祭祀祈福": ["祭祀", "祈福"], "颁诏宣政事": ["颁诏", "宣政事"], "上表章": ["上表章"]}
def at(xs):
    o = set()
    for x in xs: o.update(A.get(re.sub(r"（.*?）", "", x), [re.sub(r"（.*?）", "", x)]))
    return o
SH = {}
for e in Y["entries"]:
    if e["page"] < 369 or e["shen"][0] in ("百忌日",): 
        for s in e["shen"]: SH.setdefault(s, {"yi": set(), "ji": set()}); SH[s]["yi"] |= at(e["yi"]); SH[s]["ji"] |= at(e["ji"])
        for c in e["cond"]:
            for s in e["shen"][1:]:
                if s in c.get("when", ""): SH[s]["yi"] |= at(c.get("yi", [])); SH[s]["ji"] |= at(c.get("ji", []))
for e in J["entries"]:
    for s in e["shen"]:
        SH.setdefault(s, {"yi": set(), "ji": set()}); SH[s]["ji"] |= at(e["ji"]); SH[s]["yi"] |= at(e["yi"])
    for seg in e["cond"].split("；"):
        w, _, t = seg.partition(" => ")
        for s in e["shen"]:
            if (s in w and t[:1] in "忌又" and s != e["shen"][0]) or w.startswith(s + "又忌") or w == s:
                if w.startswith(s + "又忌"): t = "忌 " + t
                side = "yi" if "宜" in t[:3] else "ji"
                SH[s][side] |= at(re.sub(r"^(又宜|又忌|忌|专忌) ?", "", t).split("（")[0].split("，")[0].split("、"))
for s in ("灾煞", "月煞"): SH[s]["ji"] |= SH["劫煞"]["ji"]
SPL = {"行幸遣使": ["行幸", "遣使"], "诏命公卿招贤": ["诏命公卿", "招贤"], "施恩惠恤孤惸": ["施恩惠", "恤孤惸"], "行惠爱雪冤枉缓刑狱": ["行惠爱", "雪冤枉", "缓刑狱"],
       "上表章": ["上册进表章"], "宣政事": ["宣政事", "宣布政事"], "布政事": ["宣布政事", "布政事"], "选将训兵": ["选将训兵", "选将"], "出师": ["出师", "训兵出师"],
       "整容剃头": ["整容", "剃头"], "疗目": ["求医疗病"], "覃恩肆赦": ["覃恩", "肆赦"], "庆赐赏贺": ["庆赐", "赏贺"]}
EV = lambda n: at(SPL.get(n, [n])) | {n}
SKIP = re.compile(r"^(.日|每月.*|十五日|朔弦望日|伏社日|亥子日|土王用事后|.*前.*|天狗寅日)$")
xs = []
for ev in J["events"]:
    names = EV(ev["name"]) | {ev["name"]}
    for side in ("yi", "ji"):
        for s in ev[side]:
            if SKIP.match(s) and s not in ("危日", "收日", "执日", "开日", "满日", "成日", "闭日", "平日", "建日", "除日", "破日", "定日", "民日", "王日", "官日", "守日", "相日", "临日", "复日", "重日", "王日"): continue
            if s not in SH or not (SH[s]["yi"] | SH[s]["ji"]): continue
            if not (names & SH[s][side]): xs.append(f"{ev['name']} {'宜' if side=='yi' else '忌'}{s}：卷十{s}条{'宜' if side=='yi' else '忌'}单无此事")
# 5b 反向：本 JSON 卷十条（月害起）所忌之事，若为卷十一用事名，则该用事忌单应列此神
EVN = {}
for ev in J["events"]:
    for a in EV(ev["name"]): EVN.setdefault(a, []).append(ev)
for e in J["entries"]:
    if not e["ji"] or e["shen"][0] in ("百忌日", "反支", "长星", "上朔"): continue  # 每年不同之日见铺注条例，卷十一不逐列
    s0 = e["shen"][0]
    for a in at(e["ji"]):
        for ev in [v for v in EVN.get(a, []) if v["name"] != "疗目"]:
            if s0 not in ev["ji"] and not any(s0 in x for x in ev["ji"]): xs.append(f"[反向] 卷十{s0}条忌{a}，卷十一「{ev['name']}」忌单无{s0}")
xs.append("（已知检查局限：危日/收日/执日的节气限定条件、月破⇄破日别名未解析，相关报告可忽略）")
print("== 结构/干支/周期 ==", len(bad)); [print(" ", b) for b in bad]
print("== 卷十一⇄卷十 交叉（仅报告，含卷十前半取自刘本）==", len(xs)); [print(" ", x) for x in xs]
