# check j35b.json: verse shape, OCR diff, 三元局数 cycles, 四图 against 奇门 rules. Reports violations, fixes nothing.
import json, re, difflib
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/"
d = json.load(open(S + "notes3/j35b.json", encoding="utf-8"))
T = {t["table"]: t for t in d["tables"]}
bad = []

# 1 verse: 109 lines, each 七言+七言（括注除外）
V = T["奇门三元歌（原文逐句）"]["rows"]
if len(V) != 109: bad.append(f"verse count {len(V)}")
for r in V:
    s = re.sub(r"（.）", "", r["句"])
    a = re.split("[，。]", s)
    if len(a) != 3 or len(a[0]) != 7 or len(a[1]) != 7: bad.append("verse shape: " + r["句"])
# verse vs OCR text (j35.txt blocks 5428–5458)
ocr = open(S + "juan/j35.txt", encoding="utf-8").read()
i, j = ocr.index("[5428]"), ocr.index("[5459]")
o = re.sub(r"\[\d+\]|<表[^>]*>|</表>|\||钦定.库全书.?子部|协纪辨方书|协纪辦方书|\[图\d\]|或哄客:敬髏矿\"|籌尊S|\.11|[ \n\r，。,o0O.Ｏ（）()']", "", ocr[i:j])
m = re.sub(r"[，。（）]", "", "".join(r["句"] for r in V))
for op, a1, a2, b1, b2 in difflib.SequenceMatcher(None, o, m, autojunk=False).get_opcodes():
    if op != "equal": print(f"OCR≠图 {op}: OCR「{o[a1:a2]}」 图「{m[b1:b2]}」 …{m[max(0,b1-6):b2+6]}…")

# 2 三元局数: 阳 上→中→下 +6 mod 9, 阴 −6
J = T["阳遁歌/阴遁歌（三元局数）"]["rows"]
yang = "冬至 小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种".split()
f9 = lambda x: (x - 1) % 9 + 1
for k, (a, b, c) in J.items():
    s = 6 if k in yang else -6
    if f9(a + s) != b or f9(b + s) != c: bad.append(f"局数 {k}")
# 一气统三: 节上元 = 卦宫, 后两气依次 ±1
for trio, st in [("冬至 小寒 大寒", 1), ("立春 雨水 惊蛰", 8), ("春分 清明 谷雨", 3), ("立夏 小满 芒种", 4)]:
    for n, k in enumerate(trio.split()):
        if J[k][0] != f9(st + n): bad.append(f"统三 {k}")
for trio, st in [("夏至 小暑 大暑", 9), ("立秋 处暑 白露", 2), ("秋分 寒露 霜降", 7), ("立冬 小雪 大雪", 6)]:
    for n, k in enumerate(trio.split()):
        if J[k][0] != f9(st - n): bad.append(f"统三 {k}")

# 3 四图: rebuild by rule
ring = ["坎一", "艮八", "震三", "巽四", "离九", "坤二", "兑七", "乾六"]  # 顺时针（后天八卦，南上）
num = {"坎一": 1, "坤二": 2, "震三": 3, "巽四": 4, "中五": 5, "乾六": 6, "兑七": 7, "艮八": 8, "离九": 9}
byn = {v: k for k, v in num.items()}
star = {1: "蓬", 2: "芮", 3: "冲", 4: "辅", 5: "禽", 6: "心", 7: "柱", 8: "任", 9: "英"}
door = {1: "休", 8: "生", 3: "伤", 4: "杜", 9: "景", 2: "死", 7: "惊", 6: "开"}
yi = "戊己庚辛壬癸丁丙乙"
gods = ["直符", "腾蛇", "太阴", "六合", "白虎", "元武", "九地", "九天"]
def plate(ju, yang):
    g = {}
    for n, ch in enumerate(yi):
        g[f9(ju + n if yang else ju - n)] = ch
    return g
def chart(ju, yang, xun_ju, k_steps, shigan):
    # xun_ju: palace no. of 时旬首; k_steps: 时距旬首（0 起）; shigan: 时干
    g = plate(ju, yang); zf = xun_ju if xun_ju != 5 else 2
    tgt = [p for p, c in g.items() if c == shigan][0]; tgt = 2 if tgt == 5 else tgt
    # 九星按洛书数飞布：各星同移 delta（印本所用「阳顺阴逆九星飞布九宫」；禽在中五同飞）
    tgt0 = [p for p, c in g.items() if c == shigan][0]; delta = tgt0 - xun_ju
    tian = {}
    for p in ring + ["中五"]:
        n = f9(num[p] - delta); tian[p] = star[n] + g[n]
    # 直使：旬首宫起，阳顺阴逆按数飞 k 步
    q = f9(xun_ju + k_steps if yang else xun_ju - k_steps); q = 2 if q == 5 else q
    d0 = door[zf]; order = ["休", "生", "伤", "杜", "景", "死", "惊", "开"]
    men = {ring[(ring.index(byn[q]) + n) % 8]: order[(order.index(d0) + n) % 8] for n in range(8)}
    shen = {ring[(ring.index(byn[tgt]) + (n if yang else -n)) % 8]: gods[n] for n in range(8)}
    return tian, men, shen
cases = {"阳遁一局 甲子时（p422 上图）": (1, True, 1, 0, "戊"), "阳遁一局 乙丑时（p422 下图）": (1, True, 1, 1, "乙"),
         "阴遁九局 甲子时（p424 上图）": (9, False, 9, 0, "戊"), "阴遁九局 丙寅时（p424 下图）": (9, False, 9, 2, "丙")}
F = T["奇门式例（按 [5899][5940]）"]["rows"]
for name, args in cases.items():
    tian, men, shen = chart(*args); fig = F[name]; g = plate(args[0], args[1])
    for p in ring + ["中五"]:
        c = fig[p]
        if p == "中五":
            if c["天盘"] != tian[p]: bad.append(f"{name} 中五 天盘 图{c['天盘']} 推{tian[p]}")
            continue
        if c["天盘"] != tian[p]: bad.append(f"{name} {p} 天盘 图{c['天盘']} 推{tian[p]}")
        if c["门"] != men[p]: bad.append(f"{name} {p} 门 图{c['门']} 推{men[p]}")
        if c["神"] != shen[p]: bad.append(f"{name} {p} 神 图{c['神']} 推{shen[p]}")
        if not c["地盘"].startswith(g[num[p]]): bad.append(f"{name} {p} 地盘 图{c['地盘']} 推{g[num[p]]}")
print("违例：" if bad else "无违例", *bad, sep="\n  ")
