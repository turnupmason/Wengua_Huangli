# Check j33-34.json. Run: python -I -W ignore j33-34_check.py   (prints violations; exit 0)
import json, sys
sys.stdout.reconfigure(encoding="utf-8")
HERE = __file__.replace("\\", "/").rsplit("/", 1)[0]
T = {t["table"]: t for t in json.load(open(HERE + "/j33-34.json", encoding="utf-8"))}
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
NAYIN = "金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水"
EL = {JZ[i]: NAYIN[i // 2] for i in range(60)}
KE = {"金": "木", "木": "土", "土": "水", "水": "火", "火": "金"}
SHAN = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"
viol = []
def chk(cond, msg):
    if not cond: viol.append(msg)
# 1 葬日忌表
t = T["葬日纳音克化命纳音而地支相冲（化命忌日）"]
chk(list(t["rows"]) == JZ, "化命 not in 60甲子 order")
for ming, r in t["rows"].items():
    pm, pd = r["printed"][:2], r["printed"][3:5]
    chk(pm == ming, f"[4405] printed 命 {pm} != {ming}")
    chk(pd in EL and Z.index(pd[1]) == (Z.index(ming[1]) + 6) % 12, f"[4405] {r['printed']}: 忌日 branch not 冲")
    chk(pd in EL and KE[EL[pd]] == EL[ming], f"[4405] {r['printed']}: 忌日纳音 does not 克 命纳音")
    chk(KE[EL[r['忌日']]] == EL[ming] and Z.index(r['忌日'][1]) == (Z.index(ming[1]) + 6) % 12, f"[4405] corrected {ming}->{r['忌日']} still fails")
# 2 太阳到方时刻表
t = T["太阳到方时刻表（京师北极出地三十九度五十五分）"]
DIRS = "子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬"
chk(list(t["rows"]) == list(DIRS), "direction rows")
def mins(s):
    i = Z.index(s[0]); base = (i*120 - 60) % 1440 if s[1] == "初" else i*120
    return (base + "初一二三".index(s[2])*15 + int(s[3:5])) % 1440
cols = t["cols"][1:-1]
for c in cols:
    vals = [mins(t["rows"][d][c]["value"]) for d in DIRS]
    for k in [0] + list(range(2, 13)):
        a, b = vals[k], vals[(25 - k) % 24]
        e = (a + b) % 1440; e = min(e, 1440 - e)
        chk(e <= 1, f"太阳表 {c} {DIRS[k]}+{DIRS[(25-k)%24]} not symmetric about noon ({e} min)")
    seq = [(v - vals[0]) % 1440 for v in vals]
    chk(seq == sorted(seq), f"太阳表 {c}: times not increasing in azimuth order")
    for d in DIRS:
        cell = t["rows"][d][c]
        chk(abs(cell["diff_min"]) <= 12, f"太阳表 {c} {d}: {cell['diff_min']} min from recomputation")
        if cell["status"] != "ok": viol.append(f"太阳表 {c} {d}: {cell['status']} OCR「{cell['ocr']}」-> {cell['value']} (recomp {cell['recomputed']})")
        elif abs(cell["diff_min"]) > 6: viol.append(f"太阳表 {c} {d}: book {cell['value']} differs {cell['diff_min']} min from recomputation {cell['recomputed']}")
# 3 inline lists
chk(all(T["年天喜方"]["rows"][z] == Z[(9 - i) % 12] for i, z in enumerate(Z)), "年天喜 not (9-年支) mod 12")
SI = {"火": "酉", "木": "午", "水": "卯", "金": "子"}  # 三合五行 死地 (阳长生)
for k, v in T["天吏日（三合死地）"]["rows"].items():
    el = {"寅午戌": "火", "亥卯未": "木", "申子辰": "水", "巳酉丑": "金"}[k]
    chk(SI[el] == v, f"天吏 {k}")
for y, (pos, same) in T["巡山罗喉位"]["rows"].items():
    chk(SHAN[(SHAN.index(y) + 1) % 24] == pos, f"巡山罗喉 {y}")
    chk(same == (pos in "癸艮乙巽丁坤辛乾"), f"巡山罗喉 同宫 {y}")
# 大月建: 子年正月起艮(8) 逆飞, 三年一周; 还位 = 落宫即月建本方
PAL = {8: "寅", 2: "申", 7: "酉", 6: "戌", 1: "子", 9: "午", 3: "卯", 4: "辰巳", 5: ""}
start = 8; huan = {}
for yr in range(3):
    for m in range(12):
        p = (start - (yr*12 + m) - 1) % 9 + 1
        mz = Z[(m + 2) % 12]
        if mz in PAL[p] and p != 4: huan.setdefault(yr, []).append(m + 1)
chk(huan == {0: [1, 7], 1: [8, 9], 2: [11]}, f"大月建还位 {huan}")
# 4 飞宫 worked examples: 太岁 enters 中宫(5), 60甲子 顺飞 one palace per step
def fly(center, target):
    return (5 + (JZ.index(target) - JZ.index(center)) % 60 - 1) % 9 + 1
chk((fly("乙丑", "丙寅"), fly("乙丑", "辛未"), fly("乙丑", "丁丑")) == (6, 2, 8), "[4397] 乙丑年 丙寅乾6 辛未坤2 丁丑艮8")
chk(fly("癸亥", "戊子") == 3, "[4585] 癸亥年 戊子到震3")
chk(fly("甲辰", "壬寅") == 9 and fly("甲辰", "丙寅") == 9, "[4553] 甲辰年 壬寅、丙寅到离9")
chk(EL["庚午"] == EL["辛未"] == "土" and EL["戊辰"] == EL["壬子"] == "木", "[4553] 纳音")
print("violations/flags:", len(viol))
for v in viol: print(" -", v)
