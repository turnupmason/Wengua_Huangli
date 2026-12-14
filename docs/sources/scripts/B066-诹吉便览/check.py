# B066 补充自检（2026-12-14）：python -X utf8 check.py
# 原有 docs/sources/data/B066-check.mjs 只查逐日页、二遁图各栏与干支推算；本脚本补：
#  一、宝镜图（B066-baojing.json）可推之表逐格推算：三元命宫、九宫飞布、鹤神、月厌厌对、当梁勾绞、喜神、截路、黄道起时、贵人、金锁玉环数
#  二、不将日三方互核：宝镜图不将表 × 本书逐日页（B066-zhuji 吉神「不将」）× 协纪月表（B007-yuebiao）
#  三、二遁图 120 图八门九星按宝镜图起例（135L–138L）逐宫推算
#  四、逐日页 720 格与协纪月表 720 格互核：建除、吉神、凶神、宜事逐格比，出统计
# 只读数据，不改任何文件。ERR＝与推算或他书不合（已逐条在 B066-cunyi.json 定结论），OK＝全合。
import json, os, collections

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data")
L = lambda f: json.load(open(os.path.join(D, f), encoding="utf-8"))
B, ZJ, ED, YB = L("B066-baojing.json"), L("B066-zhuji.json"), L("B066-erdun.json"), L("B007-yuebiao.json")
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
CN = "零一二三四五六七八九"
gzi = lambda gz: (6 * G.index(gz[0]) - 5 * Z.index(gz[1])) % 60
gz = lambda i: G[i % 10] + Z[i % 12]
SEC = {s["id"]: s for s in B["sections"]}
stat = collections.Counter()


def ok(name, errs):
    stat["ERR"] += len(errs)
    print(f"{'OK ' if not errs else 'ERR'} {name}" + ("" if not errs else "：" + "；".join(errs)))


# 一、宝镜图
e = []
for r in SEC["minggong"]["rows"]:
    i = gzi(r["年"])
    for k, (m0, w0) in zip(("上元", "中元", "下元"), ((1, 5), (4, 2), (7, 8))):
        want = f"男{CN[(m0 - 1 - i) % 9 + 1]}女{CN[(w0 - 1 + i) % 9 + 1]}宫"
        if r[k] != want: e.append(f"{r['年']}{k} 刻{r[k]} 推{want}")
ok("三元命宫 180 格（男逆女顺）", e)

NAME = ["", "一白", "二黑", "三碧", "四绿", "五黄", "六白", "七赤", "八白", "九紫"]
POS = [["巽", "离", "坤"], ["震", "中", "兑"], ["艮", "坎", "乾"]]
FLY = ["中", "乾", "兑", "艮", "离", "坎", "坤", "震", "巽"]
e = []
for name, rows in SEC["jiugong_feitu"]["boards"].items():
    c = NAME.index(rows[1][1])
    for y in range(3):
        for x in range(3):
            want = NAME[(c - 1 + FLY.index(POS[y][x])) % 9 + 1]
            if rows[y][x] != want: e.append(f"{name}{POS[y][x]} 刻{rows[y][x]} 推{want}")
ok("九宫紫白顺飞九图 81 格", e)

e = []
order = ["东北", "正东", "东南", "正南", "西南", "正西", "西北", "正北"]
i0, k = gzi("己酉"), 0
for d in order:
    n = 6 if d in ("东北", "东南", "西南", "西北") else 5
    want = [gz(i0 + k + j) for j in range(n)]; k += n
    got = SEC["heshen"]["rows"][d]
    e += [f"{d}第{j + 1}日 刻{a} 推{b}" for j, (a, b) in enumerate(zip(got, want)) if a != b]
if gz(i0 + k) != "癸巳": e.append("上天起日不合")
ok("鹤神 44 日（己酉起东北，四隅六日四正五日，癸巳至戊申上天）", e)

e = [f"{m} {v}" for m, v in SEC["bujiang"]["yan"].items() if Z.index(v["月厌"]) != (11 - int(m[:-1])) % 12 or Z.index(v["厌对"]) != (Z.index(v["月厌"]) + 6) % 12]
ok("月厌厌对十二月（正戌逆行，厌对相冲）", e)
e = [f"{a}相" for a, b in SEC["dangliang"]["rows"].items() if set(b) != {Z[(Z.index(a) + 3) % 12], Z[(Z.index(a) + 9) % 12]}]
ok("当梁勾绞十二相（建起本命，平、收二位）", e)
XI = {"甲己": "艮", "乙庚": "乾", "丙辛": "坤", "丁壬": "离", "戊癸": "巽"}
DIR = {"艮": "东北", "乾": "西北", "坤": "西南", "离": "正南", "巽": "东南"}
e = [f"{r['干']} {r['喜神']}" for r in SEC["xicaigui"]["rows"] if r["喜神"] != DIR[[XI[k] for k in XI if r["干"] in k][0]]]
ok("喜神环十格 × 起喜神歌", e)
# 喜神方位 × 逐日页 60 日
e = [d["day"] for d in ZJ["days"] if d["xishen"][:2] != DIR[[XI[k] for k in XI if d["day"][0] in k][0]]]
ok("起喜神歌 × 逐日页 60 日喜神", e)
# 截路：甲己…戊癸，按「遁至壬癸时」推
WUSHU = {g: (G.index(g) % 5) * 2 for g in G}  # 甲己日甲子时起：子时干序
e = []
for k, v in SEC["jielu"]["rows"].items():
    s = WUSHU[k[0]]
    rengui = [Z[h] for h in range(12) if G[(s + h) % 10] in "壬癸"]
    if not set(v) <= set(rengui): e.append(f"{k} 刻{v} 遁壬癸为{''.join(rengui)}")
ok("截路空亡歌 × 五鼠遁壬癸时（戊癸日兼得戌亥）", e)
# 黄道起时：寅申子起青龙…
e = []
for k, v in SEC["shishang_qinglong"]["rows"].items():
    z = Z.index(k[0]); want = Z[((z - 2) % 6) * 2]
    if v != want: e.append(f"{k} 刻{v} 推{want}")
ok("起时上青龙歌六组（寅申子、卯酉寅、辰戌辰……）", e)
# 天乙贵人歌 × 逐日页「阳贵人在X」「阴贵人在Y」
e = []
for d in ZJ["days"]:
    g = d["day"][0]; ys = [l for l in d["lines"] if "贵人在" in l]
    got = "".join(sorted(l[-1] for l in ys)); want = "".join(sorted(SEC["tianyi"]["rows"][g]))
    if got and got != want: e.append(f"{d['day']} 逐日页{got} 歌{want}")
ok("天乙贵人歌 × 逐日页 60 日阴阳贵人（庚日歌作午寅、逐日页作丑未，两说；余为逐日页误刻，见 cunyi）", sorted(set(e)))
# 金锁玉环：13–27 共 15 课，例题 24 吉、27 凶
n = SEC["jinsuo"]["num"]; vals = sorted({n["干"][gz(i)[0]] + n["支"][gz(i)[1]] + n["支"][h] for i in range(60) for h in Z})
ke = {r["数"]: r["课"] for r in SEC["jinsuo"]["rows"]}
e = ([] if (vals[0], vals[-1]) == (13, 27) else [f"数域{vals[0]}–{vals[-1]}"]) + ([] if set(ke) == set(range(13, 28)) else ["课数不全"])
e += [] if (ke[24], ke[27]) == ("吉", "凶") else ["例题不合"]
ok("金锁玉环：日干支＋时支得 13–27，十五课俱全，例题甲子日卯时 24 吉、午时 27 凶", e)

# 二、不将日三方互核
print("\n不将日三方互核（宝镜图表／逐日页／协纪月表）：")
for m in range(1, 13):
    tab = {g + z for c in SEC["bujiang"]["rows"][f"{m}月"] for g in [c["干"]] for z in c["支（照刻）"]}
    zj = {d["day"] for d in ZJ["days"] if "不将" in d["months"][m - 1]["ji"]}
    yb = {k for k, v in YB["months"][str(m)]["日"].items() if "不将" in v.get("吉神", [])}
    if tab == zj == yb: print(f"  {m:>2}月 三方全同 {len(tab)} 日"); continue
    stat["不将异"] += 1
    print(f"  {m:>2}月 表{len(tab)}/逐日页{len(zj)}/协纪{len(yb)}；表有他无 {sorted(tab - zj - yb)}；逐日页独有 {sorted(zj - tab - yb)}；协纪独有 {sorted(yb - tab - zj)}；表协纪同而逐日页缺 {sorted((tab & yb) - zj)}；逐日页协纪同而表缺 {sorted((zj & yb) - tab)}")

# 三、二遁图
PN = {1: "坎", 2: "坤", 3: "震", 4: "巽", 5: "中", 6: "乾", 7: "兑", 8: "艮", 9: "离"}
R = ["坎", "艮", "震", "巽", "离", "坤", "兑", "乾"]
MEN, XING = "休生伤杜景死惊开", ["太乙", "摄提", "轩辕", "招摇", "天符", "青龙", "咸池", "太阴", "天乙"]


def erdun_rule(dun, day):
    i, yang = gzi(day), dun == "阳"
    seq = [1, 2, 3, 4, 6, 7, 8, 9] if yang else [9, 8, 7, 6, 4, 3, 2, 1]
    r0, d = R.index(PN[seq[(i // 3) % 8]]), 1 if G.index(day[0]) % 2 == 0 else -1
    men = {R[(r0 + d * j) % 8]: MEN[j] for j in range(8)}
    t0 = (7 + i) % 9 + 1 if yang else (1 - i) % 9 + 1
    xing = {PN[(t0 - 1 + (k if yang else -k)) % 9 + 1]: XING[k] for k in range(9)}
    return men, xing


bad = []
for c in ED["charts"]:
    men, xing = erdun_rule(c["dun"], c["day"])
    dm = [f"{p}门刻{c['palaces'].get(p, {}).get('men')}推{men[p]}" for p in men if c["palaces"].get(p, {}).get("men") != men[p]]
    dx = [f"{p}星刻{c['palaces'].get(p, {}).get('xing') or '空'}推{xing[p]}" for p in xing if c["palaces"].get(p, {}).get("xing") != xing[p]]
    if dm or dx: bad.append(f"{c['dun']}{c['day']}({c['pdf']}) " + " ".join(dm + dx))
print()
ok(f"二遁 120 图八门九星 × 宝镜图起例（合 {120 - len(bad)} 图）", bad)

# 四、逐日页 × 协纪月表
SPLIT = {"修造动土": ["修造", "动土"], "立券交易": ["立券", "交易"], "开仓库出货财": ["开仓库", "出货财"], "元武": ["玄武"]}
ex = lambda xs: {y for x in xs for y in SPLIT.get(x, [x])}
cmp = collections.Counter(); diff = collections.Counter()
for d in ZJ["days"]:
    for mm in d["months"]:
        y = YB["months"][str(mm["m"])]["日"].get(d["day"])
        if not y: cmp["协纪缺"] += 1; continue
        cmp["jc同" if mm["jc"] == y["建除"] else "jc异"] += 1
        for f, yf in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜")):
            a, b = ex(x for x in mm[f] if x != "诸事不宜"), ex([] if (f == "yi" and y.get("诸事不宜")) else y.get(yf, []))
            cmp[f + ("同" if a == b else "异")] += 1
            for n in a - b: diff[(f, "本书有协纪无", n)] += 1
            for n in b - a: diff[(f, "协纪有本书无", n)] += 1
print("\n逐日页 × 协纪月表 720 格：", dict(cmp))
for (f, side, n), c in diff.most_common(25): print(f"  {f} {side} {n} ×{c}")
print(f"\n合计 ERR {stat['ERR']}，不将日有出入之月 {stat['不将异']}")
