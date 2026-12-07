# Checks j12-13.json. Run: python -W ignore j12-13_check.py
import json, os, re, math, statistics as st
J = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "j12-13.json"), encoding="utf-8"))
V = []
def bad(*a): V.append(" ".join(map(str, a)))
ZHI = "子丑寅卯辰巳午未申酉戌亥"; GAN = "甲乙丙丁戊己庚辛壬癸"
D = dict(zip("一二三四五六七八九", range(1, 10)))
def cn(s):
    if s in ("", None): return 0
    s = s.replace("?", "")
    if "十" in s:
        a, b = s.split("十"); return (D[a] if a else 1) * 10 + (D[b] if b else 0)
    return D[s]
def tmin(s):  # time string -> minutes after midnight, night times continuous past 24h
    m = re.fullmatch(r"([子丑寅卯辰巳午未申酉戌亥])([初正])([初一二三])刻(?:(.+)分)?", s)
    if not m: bad("unparsed time", s); return None
    i = ZHI.index(m.group(1)); h = 2 * i - (1 if m.group(2) == "初" else 0)
    k = 0 if m.group(3) == "初" else cn(m.group(3))
    return h * 60 + k * 15 + cn(m.group(4) or "")
def ke(s):  # "四十八刻十四分" -> minutes
    m = re.fullmatch(r"(.+)刻(?:(.+)分)?", s); return cn(m.group(1)) * 15 + cn(m.group(2) or "")
def night(t): return t + 1440 if t < 720 else t
EPS, PHI = math.radians(23 + 29.5 / 60), math.radians(39 + 55 / 60)
def decl(lam): return math.asin(math.sin(EPS) * math.sin(math.radians(lam)))
def H(alt_deg, dec): return math.degrees(math.acos((math.sin(math.radians(alt_deg)) - math.sin(PHI) * math.sin(dec)) / (math.cos(PHI) * math.cos(dec))))

# ---- 日出入 ----
rc = J["richuru"]["rows"]; assert len(rc) == 56
bylam = {}
for r in rc:
    up, dn, day, nt = tmin(r["日出"]), tmin(r["日入"]), ke(r["昼"]), ke(r["夜"])
    if up + dn != 1440: bad("日出入不对称", r["label"], up, dn)
    if dn - up != day: bad("昼≠日入-日出", r["label"], dn - up, day)
    if day + nt != 1440: bad("昼+夜≠96刻", r["label"])
    calc = 2 * H(0, decl(r["黄经"])) * 4
    if abs(calc - day) > 1.5: bad("昼与 cosH=-tanφtanδ 不合", r["label"], day, round(calc, 1))
    bylam[r["黄经"]] = up
for lam, up in bylam.items():
    m = (180 - lam) % 360
    if m in bylam and bylam[m] != up: bad("λ/180-λ 不等", lam)
    s = (lam + 180) % 360
    if s in bylam and bylam[s] - 360 != 360 - up: bad("λ/λ+180 不对称", lam)

# ---- 方位 ----
for name, o, i, side, amp in J["richuru_fangwei"]["rows"]:
    jq = name.split("、")[0]
    lam = {"冬至": 270, "小寒": 285, "大寒": 300, "立春": 315, "雨水": 330, "惊蛰": 345, "春分": 0, "清明": 15, "谷雨": 30, "立夏": 45, "小满": 60, "芒种": 75, "夏至": 90}[jq]
    a = math.degrees(math.asin(math.sin(decl(lam)) / math.cos(PHI)))
    if amp == "0": v = 0
    else:
        m = re.fullmatch(r"(.+)度(?:(.+)分)?", amp); v = cn(m.group(1)) + cn(m.group(2) or "") / 60
    if abs(abs(a) - v) > 3 / 60: bad("出入方位度数与公式不合", name, v, round(abs(a), 3))
    # 24 方位：每向 15°，卯居正东 ±7.5°
    sec = "卯" if v < 7.5 else ("乙甲" if v < 22.5 else "辰寅")
    if o not in sec and o != "卯": bad("方位名与度数不合", name, o, v)

# ---- 朦影 ----
MY = {}
for name, v in J["mengying"]["rows"]:
    for jq in name.split("、"): MY[jq] = ke(v)
for jq, lam in {"冬至": 270, "小寒": 285, "大雪": 255, "大寒": 300, "小雪": 240, "立春": 315, "立冬": 225, "雨水": 330, "霜降": 210, "惊蛰": 345, "寒露": 195,
                "春分": 0, "秋分": 180, "清明": 15, "白露": 165, "谷雨": 30, "处暑": 150, "立夏": 45, "立秋": 135, "小满": 60, "大暑": 120, "芒种": 75, "小暑": 105, "夏至": 90}.items():
    d = decl(lam); calc = (H(-18, d) - H(0, d)) * 4
    if abs(calc - MY[jq]) > 1.5: bad("朦影与公式不合", jq, MY[jq], round(calc, 1))

# ---- 更漏 ----
G = J["genglou"]["rows"]; assert len(G) == 56
GENG = J["genglou"]["cols"]
rcd = {r["label"]: r for r in rc}
def sun_ra(lam):
    l = math.radians(lam); return math.degrees(math.atan2(math.cos(EPS) * math.sin(l), math.cos(l))) % 360
obs = {}
for r in G:
    lab = r["label"]; base = rcd[lab]; up, dn = tmin(base["日出"]) + 1440, tmin(base["日入"])
    t = [night(tmin(r[g][0])) for g in GENG]
    if t[1] != dn + 120: bad("一更≠日入+8刻", lab, t[1] - dn)
    if t[6] != up - 135: bad("攒点≠日出-9刻", lab, r["攒点"][0], up - 135 - t[6])
    step = (up - 135 - (dn + 120)) / 5
    for k in range(2, 6):
        exp = dn + 120 + step * (k - 1)
        if abs(t[k] - exp) > 0.6: bad("更点不等分", lab, GENG[k], t[k], round(exp, 1))
    tw1, tw2 = t[0] - dn, up - t[7]
    if tw1 != tw2: bad("昏刻与旦刻朦影不等", lab, tw1, tw2)
    jq = re.match(r"^(..)(?=.宫)", lab)
    jq = lab[:2] if not lab[0] in "戌酉申未午巳辰卯寅丑子亥" else None
    if jq and MY.get(jq) != tw1: bad("昏刻-日入≠朦影表", lab, tw1, MY.get(jq))
    d = decl(r["黄经"]); calc = (H(-18, d) - H(0, d)) * 4
    if abs(calc - tw1) > 1.5: bad("昏刻朦影与公式不合", lab, tw1, round(calc, 1))
    for g, tt in zip(GENG, t):
        star = r[g][1]
        m = re.fullmatch(r"(.+?)偏([东西])(?:(.+?)度)?(?:(.+?)分)?", star)
        if not m: bad("unparsed star", lab, g, star); continue
        off = cn(m.group(3) or "") + cn(m.group(4) or "") / 60
        name = m.group(1).replace("天囷一", "天囷")
        lst = sun_ra(r["黄经"]) + (tt - 720) / 4
        ra = (lst + (off if m.group(2) == "东" else -off)) % 360
        obs.setdefault(name, []).append((ra, lab, g, star))
print("中星赤经一致性（每星：条数、中位赤经、最大偏离°；>0.4° 的列出）")
for name, L in sorted(obs.items(), key=lambda x: -len(x[1])):
    ras = [x[0] for x in L]; ref = ras[0]
    ras = [(a - ref + 180) % 360 - 180 + ref for a in ras]; med = st.median(ras)
    dev = [a - med for a in ras]
    print(f"  {name}: n={len(L)} RA≈{med % 360:.2f} max|dev|={max(map(abs, dev)):.2f}")
    for dv, x in zip(dev, L):
        if abs(dv) > 0.05: bad("中星赤经离群", name, x[1], x[2], x[3], f"dev={dv:+.2f}°")

# ---- 春牛 / 干支 ----
NY = "金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水"
for e in "金木水火土":
    if NY.count(e) != 6: bad("纳音计数", e)
yr = J["chunniu_year"]["rows"]; dy = J["chunniu_day"]["rows"]
if len(yr) != 60 or len(dy) != 60: bad("春牛 60 行")
keys = list(yr)
for i, k in enumerate(keys):
    if k != GAN[i % 10] + ZHI[i % 12]: bad("甲子次序", i, k)
    if len(yr[k]) != len(J["chunniu_year"]["cols"]) or len(dy[k]) != len(J["chunniu_day"]["cols"]): bad("春牛行长", k)
# spot checks against the text
if yr["甲子"][:3] != ["青", "黑", "白"]: bad("甲子年牛色")       # 甲青、子黑、海中金白
if dy["丙午"][5:7] != ["黑衣", "黄腰带"]: bad("巳午日 黑衣黄腰带")
if dy["甲子"][4] != "白": bad("甲日拘绳白")
for z, n in J["longzhishui"]["rows"].items():
    if not 1 <= n <= 12: bad("龙数", z)
if J["longzhishui"]["rows"]["辰"] != 1 or J["longzhishui"]["rows"]["子"] != 5: bad("龙治水")
if sorted(J["dexin"]["rows"].values()) != list(range(1, 11)): bad("得辛")
if sum(len(v) for v in J["qihou"]["rows"].values()) != 72 or len(J["qihou"]["rows"]) != 24: bad("七十二候计数")
for r in J["asterisms"]["rows"]:
    if len(r) != 4: bad("星官行长", r)
rg = J["richan_guogong"]["rows"]
for i, r in enumerate(rg):
    if r[1][0] != "亥戌酉申未午巳辰卯寅丑子"[i]: bad("过宫次序", r)
print("\nVIOLATIONS:", len(V)); print("\n".join(V))
