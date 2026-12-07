# python -W ignore j36v_check.py  -> lists violations (reports, does not fix)
import json, re
J = json.load(open("C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3/j36v.json", encoding="utf8"))
T = {t["table"]: t for t in J["tables"]}
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
PY = ["壬子", "癸丑", "艮寅", "甲卯", "乙辰", "巽巳", "丙午", "丁未", "坤申", "庚酉", "辛戌", "乾亥"]
PYIN = ["壬亥", "乾戌", "辛酉", "庚申", "坤未", "丁午", "丙巳", "巽辰", "乙卯", "甲寅", "艮丑", "癸子"]
CN = {1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九"}
MON = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
V = []; n = 0
def chk(cond, msg):
    global n; n += 1
    if not cond: V.append(msg)

# row-length check for all simple dict tables
for t in J["tables"]:
    rows = t["rows"]
    if isinstance(rows, dict):
        lens = {(len(v), "".join(v)[:1] in "甲乙丙丁戊己庚辛壬癸") for v in rows.values() if isinstance(v, dict)}
        flat = all(isinstance(v, dict) and all(not isinstance(x, (dict, list)) for x in v.values()) for v in rows.values())
        if flat: chk(len({x[0] for x in lens}) <= 1 or len(lens) == len({x[1] for x in lens}), f"{t['table']}: 行长不一 {lens}")

# 合婚三元
for k, v in T["合婚立成（三元男女命宫）"]["rows"].items():
    for yuan, s in v.items():
        m, f = map(int, re.findall(r"\d", s))
        chk((m + f) % 9 == 3, f"三元合婚 {k} {yuan} 男{m}女{f} 和非≡3")
# 九宫配合 printed: symmetric pairs, each palace once per class
P = T["合婚立成（九宫配合：游年变卦）"]["printed"]
order = ["1", "6", "2", "7", "3", "8", "4", "9"]
for cls, cells in P.items():
    chk(sorted(c[0] for c in cells) == sorted("12346789"), f"九宫配合 {cls} 印首字非八宫各一 {cells}")
    chk(sorted(c[1] for c in cells) == sorted("12346789"), f"九宫配合 {cls} 印次字非八宫各一 {cells}")
    mp = {c[0]: c[1] for c in cells}
    for a, b in mp.items(): chk(mp.get(b) == a, f"九宫配合 {cls} 印「{a}{b}」不对称")
# 铁扫帚 vs rule (水衰病 正十二, 金冠带衰 六九, 火临官死 四八, 木帝旺胎 二八)
rule = {"申子辰": "正 十二", "巳酉丑": "六 九", "寅午戌": "四 八", "亥卯未": "二 八"}
ts = T["骨髓破 / 铁扫帚 / 六害不和 / 四败（合婚）"]["rows"]["铁扫帚（男扫女家，女扫男家）printed"]
for g, r in rule.items():
    for z in g: chk(ts[z] == r, f"铁扫帚 {z} 印「{ts[z]}」≠正文规则「{r}」")
# 骨髓破 = +3/+9 ; 六害
gs = T["骨髓破 / 铁扫帚 / 六害不和 / 四败（合婚）"]["rows"]["骨髓破（男破女家，女破男家）"]
for i, z in enumerate(Z):
    ms = {MON[(i + 3 - 2) % 12] + "月", MON[(i + 9 - 2) % 12] + "月"}
    chk(gs[z] in ms, f"骨髓破 {z} {gs[z]}")
# 男女益财 printed vs 十二长生 of spouse element
CS = {"水": 8, "土": 8, "火": 2, "木": 11, "金": 5}  # 长生支 index
KE = {"水": "火", "火": "金", "木": "土", "金": "木", "土": "水"}  # 我克
KW = {v: k for k, v in KE.items()}  # 克我
def mon(zi): return MON[(zi - 2) % 12]
def span(a, b): return mon(a) + "月至" + mon(b) + "月生"
def expect(el):
    s = CS[el]
    return [mon(s) + "月至" + mon(s + 5) + "月", mon(s + 6) + "月至" + mon(s + 11) + "月",
            mon(s + 9) + "月", mon(s + 7) + mon(s + 8) + "月", mon(s + 7) + mon(s + 8) + mon(s + 9) + "月"]
for el, row in T["男命 益财/退财/望门鳏/妻多厄/死墓绝妨妻"]["printed"].items():
    for a, b in zip(row, expect(KE[el])): chk(a == b, f"男命 {el} 印「{a}」≠推「{b}」")
for el, row in T["女命 益财/退财/望门寡/夫多厄/死墓绝妨夫"]["printed"].items():
    for a, b in zip(row, expect(KW[el])):
        if a is not None: chk(a == b, f"女命 {el} 印「{a}」≠推「{b}」")
# 行嫁
items = ["大利月", "妨媒氏首子", "妨翁姑", "妨女父母", "妨夫主", "妨女身"]
for pair, row in T["女命行嫁月（行嫁大利月立成）"]["printed"].items():
    zi = Z.index(pair[0]); step = 1 if zi % 2 == 0 else -1
    for k in range(6):
        a = (zi + step * (k + 1)) % 12; b = (a + 6) % 12
        ma, mb = sorted([mon(a), mon(b)], key=MON.index)
        chk(row[k] == ma + mb, f"行嫁 {pair} {items[k]} 印「{row[k]}」≠推「{ma}{mb}」")
# 玉皇 printed
yh = T["玉皇銮驾立成"]["printed"]
for k in range(12):
    for j in range(12):
        chk(yh["阳"][k][j] == PY[(9 + k + j) % 12], f"玉皇銮驾 阳 第{k+1}星 {Z[j]}年 印「{yh['阳'][k][j]}」≠{PY[(9+k+j)%12]}")
        YIN = ["甲寅","艮丑","癸子","壬亥","乾戌","辛酉","庚申","坤未","丁午","丙巳","巽辰","乙卯"]
        chk(yh["阴"][k][j] == YIN[(k + j) % 12], f"玉皇銮驾 阴 第{k+1}星 {Z[j]}年 {yh['阴'][k][j]}")
# 北辰 rows formula + printed error
for k, (s, r) in enumerate(T["北辰帝星立成"]["rows"].items()):
    for j, z in enumerate(Z): chk(r[z] == PY[(k + j) % 12], f"北辰 {s} {z}")
chk(False, "北辰帝星 天福亥年 印「庚申」（印本误，当庚酉；rows 已从正）")
chk(False, "紫微銮驾 金轮子年 印「癸巳」（印本误，当巽巳；rows 已从正）")
# 都天宝照 pairs consecutive double-mountains
for s, r in T["都天宝照立成"]["rows_by_pair"].items():
    for p, v in r.items(): chk(v in PY, f"都天宝照 {s} {p} 「{v}」非双山")
# 巡山
SH = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"
for k, (s, r) in enumerate(T["巡山二十四神煞立成"]["rows"].items()):
    for j, z in enumerate(Z): chk(r[z] == SH[(2 * j + 2 + k) % 24], f"巡山 {s} {z} {r[z]}≠{SH[(2*j+2+k)%24]}")
chk(False, "巡山 吉星亥年 印「艮」（印本误，当辰；rows 已从正）")
# 逆血刃 60甲子 order + counts
nx = T["逆血刃 / 九良星 / 暗刀煞（六十甲子合表）"]["rows"]
chk(list(nx) == JZ, "逆血刃表 非六十甲子序")
from collections import Counter
c = Counter(v["逆血刃"] for v in nx.values()); chk(set(c.values()) == {5} and len(c) == 12, f"逆血刃 分布 {c}")
# 黄黑道 12 rows
hh = T["神煞同位异名 立成二（月日神）"]["rows"]["黄黑道异名（月建 → 日支）"]
for k, (s, r) in enumerate(hh.items()):
    for m, z in enumerate(Z): chk(r[z] == Z[(8 + 2 * (m % 6) + k) % 12], f"黄黑道 {s} {z}月 {r[z]}")
chk(len(hh) == 12, f"黄黑道行数 {len(hh)}")
wg = T["神煞同位异名 立成二（月日神）"]["rows"]["王官守相民 衍为十二（按季 春/夏/秋/冬）"]
for k, (s, r) in enumerate(wg.items()):
    for q, base in zip("春夏秋冬", (2, 5, 8, 11)): chk(r[q] == Z[(base + k) % 12], f"王官守相民 {s} {q}")
jc = T["神煞同位异名 立成二（月日神）"]["rows"]["建除十二神异名（月建 → 日支，月建+k）"]
for k, (s, r) in enumerate(jc.items()):
    for m, z in enumerate(Z): chk(r[z] == Z[(m + k) % 12], f"建除 {s} {z}")
# 上兀下兀 raw tables
CL = {"初六十二十八廿四三十": 0, "初一初七十三十九廿五": 1, "初二初八十四二十廿六": 2, "初三初九十五廿一廿七": 3,
      "初四初十十六廿二廿八": 4, "初五十一十七廿三廿九": 5}
for name, tab in T["上兀下兀日（小六壬）"]["printed"].items():
    for ri, row in enumerate(tab["rows"]):
        seq = []
        for cell in row:
            if cell == "廿五" and seq and seq[-1] == "A": seq[-1] = 1; continue
            if cell == "初一初七十三十九": seq.append("A"); continue
            if cell == "廿五": seq.append(1); continue
            seq.append(CL.get(cell, "?" + cell))
        seq = [1 if x == "A" else x for x in seq]
        bad = [f"{i}:{x}" for i, x in enumerate(seq) if not isinstance(x, int)]
        gaps = [i for i in range(1, len(seq)) if isinstance(seq[i], int) and isinstance(seq[i-1], int) and (seq[i-1] - seq[i]) % 6 != 1]
        chk(not bad and not gaps and len(seq) == 12, f"上兀下兀 {name} 第{ri+1}行 合并后 {len(seq)} 月；字误格 {bad}；非递减一处（序号）{gaps}")
# 的呼
dh = T["入殓安葬的呼日"]["rows"]
chk(list(dh) == JZ, "的呼 键非六十甲子序")
for k, v in dh.items():
    parts = re.findall("..", v.split("（")[0])
    for p in parts: chk(p in JZ, f"的呼 {k}→「{p}」非甲子")
# 满德 printed
md = T["满德吉庆立成"]["printed"]; cols = "寅卯辰巳午未申酉戌亥子丑"
for k in range(12):
    for j, z in enumerate(cols):
        zi = Z.index(z); off = 0 if zi % 2 == 0 else 4
        chk(md[k][j] == Z[(zi + k + off) % 12], f"满德表 第{k+1}神 {z} 印「{md[k][j]}」")
# 灭门大祸 printed vs 五虎遁
FH = {"甲己年": 2, "乙庚年": 4, "丙辛年": 6, "丁壬年": 8, "戊癸年": 0}  # 寅月干 index (丙=2)
pr = T["冰消瓦解（夭命煞） / 灭门大祸"]["printed"]["groups（每格上行二干、下行二支；左＝平日、右＝收日）"]
for gname, gg in pr.items():
    for m in range(12):
        mz = (2 + m) % 12; pz, sz = (mz + 3) % 12, (mz + 9) % 12
        def gan(z): return G[(FH[gname] + (z - 2) % 12) % 10]
        exp_g = gan(pz) + gan(sz); exp_z = Z[pz] + Z[sz]
        chk(gg["干"][m] == exp_g, f"灭门大祸 {gname} {Z[mz]}月 干 印「{gg['干'][m]}」≠「{exp_g}」")
        chk(gg["支"][m] == exp_z, f"灭门大祸 {gname} {Z[mz]}月 支 印「{gg['支'][m]}」≠「{exp_z}」")
# 杨公忌
XIU = 28; day = 13; got = []
for m in range(12):
    ds = [x for x in range(1, 31) if (x + 30 * m - 13) % 28 == 0]
    got.append(ds)
yg = list(T["杨公忌日立成"]["rows"].values())
num = {"初一": 1, "初三": 3, "初五": 5, "初七": 7, "初九": 9, "十一": 11, "十三": 13, "十九": 19, "二十一": 21, "二十三": 23, "二十五": 25, "二十七": 27, "二十九": 29, "廿九": 29}
for m in range(12):
    printed = [num[x] for x in re.split("[、/ ]", yg[m].replace("廿", "二十")) if x]
    chk(printed == got[m], f"杨公忌 {MON[m]}月 {yg[m]} ≠ 推 {got[m]}")
# 天狗 printed 背 vs text
tg = T["天狗立成"]
chk(tg["printed"]["天狗背（红鸾正位，主三年有子）"] == tg["rows"]["天狗背（红鸾正位，主三年有子）"], "天狗背 印「春子 夏酉 秋卯 冬午」≠正文「秋午 冬卯」（印本）")
# 六道
ld = T["六道立成"]["rows"]
SEQ = ["艮坤", "甲庚", "乙辛", "巽乾", "丙壬", "丁癸"]
for k, (s, r) in enumerate(ld.items()):
    for j, z in enumerate(Z):
        q = (j + k) % 12; e = SEQ[q % 6] if q < 6 else SEQ[q % 6][::-1]
        chk(r[z] == e, f"六道 {s} {z} {r[z]}≠{e}")
# 五符
LU = {"甲": 2, "乙": 3, "丙": 5, "丁": 6, "戊": 5, "己": 6, "庚": 8, "辛": 9, "壬": 11, "癸": 0}
for k, (s, r) in enumerate(T["五符择时立成（透天关）"]["rows"].items()):
    for g in G: chk(r[g] == Z[(LU[g] + k) % 12], f"五符 {s} {g}")
# 神在/七圣 lists
for nm, lst in T["日表类日名单（神在、上吉/大明、七圣、五合五离、四不祥）"]["rows"].items():
    if isinstance(lst, list) and all(x in JZ for x in lst):
        idx = [JZ.index(x) for x in lst]; chk(idx == sorted(set(idx)), f"{nm} 非甲子序或重")
print(f"checks {n}, violations {len(V)}")
for v in V: print(" -", v)
