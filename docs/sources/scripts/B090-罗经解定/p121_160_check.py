"""B090 p121–p160 机读表自检。用法：python -I p121_160_check.py <data 目录>
断言格数齐全（60 龙、28 宿、12 宫、120 分金之 60）、罗盘次序、纳音对照、起止衔接；已知原书印误列为白名单并打印。"""
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")

D = sys.argv[1] if len(sys.argv) > 1 else "."
L = lambda n: json.load(open(os.path.join(D, n), encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
COMPASS = [j for z in ZHI for j in JZ if j[1] == z]          # 甲子 丙子 戊子 庚子 壬子 乙丑 …
NAYIN = "金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水"
NY = {JZ[i]: NAYIN[i] for i in range(60)}
XIU28 = "角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫"
assert NY["甲子"] == "金" and NY["丙寅"] == "火" and NY["壬戌"] == "水" and NY["癸亥"] == "水"

def cnum(s):
    """汉字度数（可带少/半/太）→ 浮点。"""
    frac = {"少": .25, "半": .5, "太": .75}
    f = 0
    while s and s[-1] in frac:
        f += frac[s[-1]]; s = s[:-1]
    if not s:
        return f
    if s.isdigit():
        return int(s) + f
    d = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
    if "十" in s:
        a, _, b = s.partition("十")
        n = (d[a] if a else 1) * 10 + (d[b] if b else 0)
    else:
        n = d[s]
    return n + f

# 1. 六十龙串穿山
q = L("B090-p121-122-chuanshan-qizhi.json")["rows"]
assert [r["透地龙"] for r in q] == COMPASS, "60 龙须按罗盘次序且齐全"
KONG = {g + "空" for g in "壬癸艮甲乙巽丙丁坤庚辛乾"}
for r in q:
    for k in ("起", "止"):
        p = r[k]
        assert p["穿山"] in JZ or p["穿山"] in KONG, p
        assert 1 <= p["分"] <= 5 and p["初中末"] in "初中末", p
bad = [(q[i]["透地龙"], q[(i + 1) % 60]["透地龙"]) for i in range(60) if q[i]["止"] != q[(i + 1) % 60]["起"]]
assert bad == [("辛丑", "癸丑")], bad          # 原书辛丑止乙丑三分末、癸丑起乙丑四分末，不接
print("1 穿山立成：60 龙齐，起止衔接 59/60（不接：辛丑→癸丑，原书如此）")

# 2. 星度五行
x = L("B090-p127-134-xingdu-wuxing.json")
yh = x["瀛海经星度五行"]
assert "".join(r["宿"] for r in yh) == XIU28
tot = sum(cnum(r["总度"]) for r in yh)
seg = sum(len(r["段"]) for r in yh)
print(f"2a 瀛海经：28 宿齐；总度合计 {tot}（周天 365¼，差 {365.25 - tot}，见疑点）；逐段共 {seg} 段")
lg = x["天机素书六十龙配星度"]
assert [r["龙"] for r in lg] == COMPASS
ny_bad = [r["龙"] for r in lg if r["书印纳音"] != NY[r["龙"]]]
assert ny_bad == ["辛巳", "丁未", "丙申"], ny_bad
cnt_bad = []
for r in lg:
    n = sum(1 for g in r["宫管"] for t in g["度"] if t not in ("半", "太"))
    if n != int(cnum(r["合度"].split("度")[0])):
        cnt_bad.append((r["龙"], n, r["合度"]))
assert [c[0] for c in cnt_bad] == ["戊午"], cnt_bad
print(f"2b 天机素书：60 龙齐；书印纳音与推算不合 {ny_bad}；宫管度数与合度不合 {cnt_bad}")

# 3. 星度吉凶表 + 定例
j = L("B090-p136-152-xingdu-jixiong.json")
blocks = j["表"]
assert len(blocks) == 24 and {b["页"] for b in blocks} == {f"p{p}" for p in range(136, 148)}
deg = {}
cols = 0
for b in blocks:
    for c in b["栏"]:
        cols += 1
        s, rest = c["宿度"][0], c["宿度"][1:]
        assert s in XIU28, c
        if rest and rest[0] not in ".(" and not rest.startswith("31"):
            deg.setdefault(s, []).append(cnum(rest.split("(")[0]))
        elif rest.startswith("31"):
            deg.setdefault(s, []).append(31)
missing = [s for s in XIU28 if s not in deg and s != "觜"]
assert missing == [], missing
for s, v in deg.items():
    assert sorted(v) == list(range(1, int(max(v)) + 1)), (s, sorted(v))
print(f"3a 星度吉凶表：24 块 {cols} 栏；27 宿整度连续无缺无重（觜仅零分一栏）")
dl = j["定例"]
assert "".join(r["宿"] for r in dl) == XIU28
from collections import Counter
cc = Counter(d["定"] for r in dl for d in r["逐度"])
for r in dl:
    n, full = len(r["逐度"]), int(cnum(r["总度"].replace("度", "")))
    if n != full:
        print("   定例度数≠总度整数：", r["宿"], n, r["总度"])
tbl_max = {s: int(max(v)) for s, v in deg.items()}
diff = {r["宿"]: (tbl_max.get(r["宿"]), r["总度"]) for r in dl if r["宿"] in tbl_max and tbl_max[r["宿"]] != int(cnum(r["总度"].replace("度", "")))}
print(f"3b 定例：28 宿齐，逐度合计 {sum(cc.values())} 项，分类 {dict(cc)}")
print(f"   表与定例宿度不一致（表最大整度, 定例总度）：{diff}")

# 4. 宫次分野
g = L("B090-p152-156-gongci-fenye.json")
assert sorted(r["宫支"] for r in g["宫次"]) == sorted(ZHI) and sorted(r["宫支"] for r in g["分野"]) == sorted(ZHI)
assert sorted(s for r in g["宫次"] for s in r["宿"]) == sorted(XIU28)
nj = sum(len(r["郡国入宿度"]) for r in g["分野"])
print(f"4 宫次 12、分野 12 齐，二十八宿各归一宫；郡国 {nj} 条")

# 5. 分金坐度（六宫）
f = L("B090-p157-160-fenjin-zuodu.json")
rows = f["rows"]
assert len(rows) == 60
for z in "子午丑未寅申":
    rs = [r for r in rows if r["宫支"] == z]
    assert len(rs) == 10 and [r["半"] for r in rs] == ["前"] * 5 + ["后"] * 5
    exp = [g + z for g in GAN if g + z in JZ]          # 书中每宫按天干次序列
    assert [r["分金"] for r in rs] == exp * 2, (z, [r["分金"] for r in rs])
for r in rows:
    assert r["穴分五行"] == NY[r["分金"]], r
    assert r["属"] or r["小注"], r
print("5 分金坐度：子午丑未寅申 6 宫×10 分金齐，穴分五行 60/60 合纳音")
print("ALL OK")
