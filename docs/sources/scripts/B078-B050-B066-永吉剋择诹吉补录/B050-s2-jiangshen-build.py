# B050 上册 PDF 235–260（书页 211–236）建 JSON/TXT + 自检。用法：python B050-s2-jiangshen-build.py <repo>
import json, sys, re
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
R = Path(sys.argv[1]); D = R / "docs/sources/data"
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
MN = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
V = dict(Y="阴将", A="阳将", J="俱将", B="不将", E="月厌", D="厌对")
# 逐页看图录入（列自右向左、列内自上而下，每列 8 日），值照原印；九月辛未原印「不陰」录作不将（见 printed）
T = {
"正": "YYBBDAAA JJEYBBYB DAJJJJEB YBBBDJJJ AAEBBBYY DJAAJAEB YYYYDAJA AAEY",
"二": "YBBDJAAJ JEYBBBYD AJJJJEBB YBBDJYJA AEYBBYYD JAAAJEBY YYYDAAJA AEYY",
"三": "BBDAJAJJ EYBBBBDA JJJJEBBB YBDJJJAA EBYBYYDJ AAAAEBYY YYDAAAJA EYYY",
"四": "BDAAAJJE YYBBBDAJ JJJEBBBB BDJJJJAE BBBYJDJJ AAAEBYYY YDAAAAAE YYYY",
"五": "DAAJAJEY YBBBDJAJ JJEBBBBY DJJJJAEB BYBYDJJA AAEYBYYY DAAAAJEY YYYB",
"六": "AAJJAEYY BBBDJJAJ JEBBBBYD AJJJAEBB YYBDJJAA AEYYBYYD AAAAJEBY YYBD",
"七": "AAJJEYYY BBDAJJAJ EYBBBBDJ AJJJEBBB YYDJJJAA EBYYBYDJ AAAAEYBY YYDA",
"八": "AJJEBYYB BDAJJJAE YBBBBDJJ AJJEBBYY YDAJJAAE BYYYBDJA AAAEYYYY YDAA",
"九": "JJEYBYBB DAJJJJEY BBBBDJJJ AJEBBBYY DJAJAAEB YYYYDJAA AAEYYYBY DADA",
"十": "JEYYYBBD AAJJJEYB BBBDJJJJ JEBBBBYD JJJAAEBB YYYDJAAA AEYYYYYD AAAA",
"十一": "EYYBYBDA AJJJEBYB BBDJJJJA EBBBBYDJ JAJAEBBY YYDAJAAA EYYYYBDA AAAJ",
"十二": "YYBBYDAA JJJEBBYB YDJJJJAE YBBBADJJ AAJEBBYY YDAAJAAE YYYYBDJA AAJE",
}
jiangshen = {}
for i, m in enumerate(MN):
    s = T[m].replace(" ", ""); assert len(s) == 60, (m, len(s))
    jiangshen[m] = {"page": 211 + i, "pdf": 235 + i, "page_title": f"{m}月將神名目", "days": {JZ[k]: V[c] for k, c in enumerate(s)}}
printed_js = [
 {"page": 213, "pdf": 237, "where": "三月 丁卯（右起第一列第四格）", "printed": "丁丑陽將", "an": "干支印误：位在丙寅、戊辰之间，本页第二列另有「丁丑不將」，作丁卯；值阳将合协纪推法（厌前干丁配厌前支卯）", "use": "阳将"},
 {"page": 212, "pdf": 236, "where": "二月 癸巳", "printed": "陰將", "an": "巳为二月厌前之支、癸为厌后之干，协纪定义「厌后之干配厌前之枝」为俱将；他书无二月逐日阴阳将全表，据本书他格规律与协纪推法（B083 书页 184、B008 段 388–392 定义）改作俱将；不涉不将", "use": "俱将"},
 {"page": 214, "pdf": 238, "where": "四月 庚子", "printed": "俱將", "an": "子为四月厌后之支、庚为厌后之干，「厌后枝干自相配」为阴将；据本书规律与协纪推法（B083 书页 184）改作阴将；不涉不将", "use": "阴将"},
 {"page": 218, "pdf": 242, "where": "八月 甲午", "printed": "陰將", "an": "协纪卷九立成（B007-p335-349.json 不将表，PDF 345）、卷四圆图（B007-p154-193.json，PDF 178）、B083 书页 184、B008 段 388–392 八月不将日均有甲午；本书推法亦得不将（甲为八月厌前之干、午为厌后之支）。据他书改作不将", "use": "不将"},
 {"page": 218, "pdf": 242, "where": "八月 戊午", "printed": "陰將", "an": "同上四处八月不将日均有戊午（秋夏戊不将）。据他书改作不将", "use": "不将"},
 {"page": 219, "pdf": 243, "where": "九月 辛未", "printed": "不陰", "an": "「陰」当为「將」之误；协纪立成、圆图、B083、B008 九月不将日均有辛未。作不将", "use": "不将"},
 {"page": 219, "pdf": 243, "where": "九月 壬戌", "printed": "厭對", "an": "九月月厌寅、厌对申（本页庚申、壬申等五申日已标厌对），戌非厌对；戌为厌前之支、壬为厌前之干，按协纪定义为阳将。据本书他格与协纪推法改作阳将", "use": "阳将"},
 {"page": 222, "pdf": 246, "where": "十二月 庚辰", "printed": "陰將", "an": "协纪卷九立成（PDF 345）、圆图（PDF 178）、B083 书页 184、B008 十二月不将日均有庚辰；本书推法亦得不将（庚为十二月厌前之干、辰为厌后之支）。据他书改作不将", "use": "不将"},
 {"page": 222, "pdf": 246, "where": "十二月 壬辰", "printed": "陽將", "an": "辰为十二月厌后之支、壬为厌后之干，按协纪定义为阴将；他书无十二月逐日阴阳将全表，据本书规律与协纪推法改作阴将；不涉不将", "use": "阴将"},
]
blur = [
 {"page": 211, "pdf": 235, "where": "正月 癸酉", "note": "「俱將」二字印淡，放大可辨，合规律"},
 {"page": 213, "pdf": 237, "where": "三月 丁亥", "note": "「亥」字有墨污，可辨，值不将清楚"},
 {"page": 217, "pdf": 241, "where": "七月 丙寅", "note": "「丙」字有墨污，可辨"},
 {"page": 215, "pdf": 239, "where": "页底", "note": "扫描者所加广告水印一行，非原书内容，不录"},
]
jifen_t = {"正": "辛未 壬午 戊子 癸卯 丙午 壬子 乙卯 己未", "二": "戊子 乙未 癸丑", "三": "丁卯 庚午 戊寅 己卯 壬寅 甲寅",
 "四": "丁卯 己卯 辛卯 癸卯 乙卯", "五": "乙丑 丁丑 己丑 辛丑 癸丑", "六": "戊寅 己卯 庚辰 己未", "七": "丙子 壬子 丙辰 己未",
 "八": "乙丑 己巳 丁丑 己丑 癸丑", "九": "己巳 己卯 丙午 己未", "十": "丁卯 戊辰 辛未 丁未 乙卯", "十一": "戊辰 甲辰 丙辰",
 "十二": "戊辰 己巳 戊寅 癸巳 壬寅 甲寅 乙卯"}
jifen = {"page": 223, "pdf": 247, "title": "逐月季分吉日", "_note": "原书只列日，无说明；十一月「戊」字墨污，可辨", "months": {m: v.split() for m, v in jifen_t.items()}}

# ---- 登天表（PDF 249–251），每格 [阳贵时, 阴贵时]，表头「日干 / 陽貴 / 陰貴」 ----
DT = [("雨水", "亥", "卯酉 寅戌 丑亥 亥丑 酉卯 戌寅 申辰 未巳 巳未"), ("春分", "戌", "寅申 丑酉 子戌 戌子 申寅 酉丑 未卯 午辰 辰午"),
 ("穀雨", "酉", "丑未 子申 亥酉 酉亥 未丑 申子 午寅 巳卯 卯巳"), ("小滿", "申", "子午 亥未 戌申 申戌 午子 未亥 巳丑 辰寅 寅辰"),
 ("夏至", "未", "亥巳 戌午 酉未 未酉 巳亥 午戌 辰子 卯丑 丑卯"), ("大暑", "午", "戌辰 酉巳 申午 午申 辰戌 巳酉 卯亥 寅子 子寅"),
 ("處暑", "巳", "酉卯 申辰 未巳 巳未 卯酉 辰申 寅戌 丑亥 亥丑"), ("秋分", "辰", "申寅 未卯 午辰 辰午 寅申 卯未 丑酉 子戌 戌子"),
 ("霜降", "卯", "未丑 午寅 巳卯 卯巳 丑未 寅午 子申 亥酉 酉亥"), ("小雪", "寅", "午子 巳丑 辰寅 寅辰 子午 丑巳 亥未 戌申 申戌"),
 ("冬至", "丑", "巳亥 辰子 卯丑 丑卯 亥巳 子辰 戌午 酉未 未酉"), ("大寒", "子", "辰戌 卯亥 寅子 子寅 戌辰 亥卯 酉巳 申午 午申")]
STEMS = ["甲", "乙", "丙", "丁", "戊庚", "己", "辛", "壬", "癸"]
rows = []
for i, (qi, jiang, cells) in enumerate(DT):
    cs = cells.split(); assert len(cs) == 9
    rows.append({"qi": qi, "month": MN[i], "jiang": jiang, "page": 225 + i // 4, "pdf": 249 + i // 4, "cells": {s: [c[0], c[1]] for s, c in zip(STEMS, cs)}})
zi = Z.index
def gr(row, k):  # 贵人 = 亥 + 月将 − 时支
    return {s: Z[(11 + zi(row["jiang"]) - zi(row["cells"][s][k])) % 12] for s in STEMS}
yang, yin = gr(rows[0], 0), gr(rows[0], 1)
for r in rows: assert gr(r, 0) == yang and gr(r, 1) == yin, r["qi"]
def split(d): return {g: v for s, v in d.items() for g in s}
guiren = {"yang": split(yang), "yin": split(yin), "_note": "原书本段未列贵人表，由登天表按「时支＝亥＋月将－贵人支」反推，12 行 216 格一致"}
dengtian = {"page": [224, 225, 226, 227], "pdf": [248, 249, 250, 251], "_note": "每格两个时辰按原书表头「陽貴」「陰貴」先后：[阳贵登天时, 阴贵登天时]；行首原印「正月雨水後 太陽躔亥宮」等，qi 照原印繁体；月将按中气换；书页 224 为讲义文字", "rows": rows}

# ---- 麒麟（PDF 253–260）----
yuejiang = {"page": 229, "pdf": 253, "title": "月將吉方", "雨水": "亥", "春分": "戌", "穀雨": "酉", "小滿": "申", "夏至": "未", "大暑": "午", "處暑": "巳", "秋分": "辰", "霜降": "卯", "小雪": "寅", "冬至": "丑", "大寒": "子"}
qf = {"page": 230, "pdf": 254, "立春": "戌", "立秋": "戌", "驚蟄": "子", "白露": "子", "清明": "寅", "寒露": "寅", "立夏": "辰", "立冬": "辰", "芒種": "午", "大雪": "午", "小暑": "申", "小寒": "申"}
HE = "丑辰申 子巳酉 亥午戌 戌未亥 酉申子 申酉丑 未戌寅 午亥卯 巳子辰 辰丑巳 卯寅午 寅卯未".split()
zhihua = {"page": 230, "pdf": 254, "_note": "天狗白虎占某宫，麒麟星到宫、照宫（对冲）、合照（六合一支＋三合两支，原印小字顺序照录，已放大核）皆可制",
          "到宫": {z: z for z in Z}, "照宫": {z: Z[(i + 6) % 12] for i, z in enumerate(Z)}, "合照": {z: list(HE[i]) for i, z in enumerate(Z)}}
SEG = [("正", "立春", "子", "戌"), ("正", "雨水", "亥", "戌"), ("二", "驚蟄", "亥", "子"), ("二", "春分", "戌", "子"),
 ("三", "清明", "戌", "寅"), ("三", "穀雨", "酉", "寅"), ("四", "立夏", "酉", "辰"), ("四", "小滿", "申", "辰"),
 ("五", "芒種", "申", "午"), ("五", "夏至", "未", "午"), ("六", "小暑", "未", "申"), ("六", "大暑", "午", "申"),
 ("七", "立秋", "午", "戌"), ("七", "處暑", "巳", "戌"), ("八", "白露", "巳", "子"), ("八", "秋分", "辰", "子"),
 ("九", "寒露", "辰", "寅"), ("九", "霜降", "卯", "寅"), ("十", "立冬", "卯", "辰"), ("十", "小雪", "寅", "辰"),
 ("十一", "大雪", "寅", "午"), ("十一", "冬至", "丑", "午"), ("十二", "小寒", "丑", "申"), ("十二", "大寒", "子", "申")]
# 各段子时所占宫（看图）；其余 11 时看图逐格对过，均自子时宫顺排
ZI0 = "戌亥丑寅辰巳未申戌亥丑寅辰巳未申戌亥丑寅辰巳未申"
qrows = []
for k, (m, seg, jiang, fang) in enumerate(SEG):
    start = zi(ZI0[k]); hours = {Z[h]: Z[(start + h) % 12] for h in range(12)}
    qrows.append({"seg": f"{m}月{seg}後", "jiang": jiang, "fang": fang, "page": 231 + k // 4, "pdf": 255 + k // 4, "hours": hours})
qilin_shi = {"page": [231, 232, 233, 234, 235, 236], "pdf": list(range(255, 261)), "rows": qrows}
zhifa = {"page": 228, "pdf": 252, "text_points": [
 "嫁娶年天狗、白虎占女命一宫、五宫（男女宫）、七宫（夫妻宫）时，以麒麟星制。",
 "起例：以中气月将加所用时，顺数至麒麟星方，所落之宫即该时麒麟星所占宫。",
 "麒麟星与天狗或白虎同宫为「到宫」，可制。",
 "麒麟星所占宫与天狗白虎宫三合照、六合照、到宫、拱照，均可制（书页 230 表另列照宫＝对冲）。",
 "无麒麟星可用时，取太阳、月将或贵人登天时，亦可制。",
 "下列逐月各节气月将方、麒麟星方及各时麒麟星占宫，以便制化。"],
 "example": {"女命": "甲子", "年": "子", "五宫": "男女宫，天狗占戌", "七宫": "夫妻宫，白虎占申", "用事": "正月雨水后嫁娶，月将亥，麒麟星方戌",
             "酉时": "亥将加酉，顺数至戌→申宫，与白虎同宫，到宫可制白虎", "亥时": "亥将加亥，顺数至戌→戌宫，与天狗同宫，到宫可制天狗"}}

# =================== 自检 ===================
out = []
def P(*a): out.append(" ".join(str(x) for x in a))
YAN = [Z[(10 - m) % 12] for m in range(12)]
AFTER = dict(zip(Z, "癸艮甲乙巽丙丁坤庚辛乾壬"))
def rule(m, gz):  # 协纪定义：厌前干配厌后支＝不将；厌后自配＝阴将；厌前自配＝阳将；厌后干配厌前支＝俱将
    g, z = gz; y = zi(YAN[m])
    if z == YAN[m]: return "月厌"
    if z == Z[(y + 6) % 12]: return "厌对"
    hou_z = {Z[(y + i) % 12] for i in range(1, 6)}
    qian_g = {AFTER[Z[(y - i) % 12]] for i in range(1, 7)} & set(G); qian_g.add("己" if m in (0, 1, 2, 9, 10, 11) else "戊")
    return {(True, True): "不将", (True, False): "阴将", (False, True): "阳将", (False, False): "俱将"}[(z in hou_z, g in qian_g)]
bad = []
for m, mn in enumerate(MN):
    d = jiangshen[mn]["days"]; assert len(d) == 60 and set(d.values()) <= set(V.values())
    for gz, v in d.items():
        if v != rule(m, gz): bad.append(f"{mn}月 {gz} 原印{v} 推{rule(m, gz)}")
P("一、将神名目 12×60＝720 格齐全，只用六种值。与推法（月厌/厌对＋协纪四将定义）不合格：", len(bad)); [P("   ", b) for b in bad]
pm = {p["where"].split("（")[0]: p["use"] for p in printed_js}
P("   printed 结论＝推法：", sum(1 for b in bad if pm.get(b.split(" 原印")[0]) == b.split("推")[1]), "/", len(bad))
yy = [f"{mn}月:{YAN[m]}/{Z[(zi(YAN[m])+6)%12]}" for m, mn in enumerate(MN) if [g for g, v in jiangshen[mn]["days"].items() if v == "月厌"] != [g for g in JZ if g[1] == YAN[m]]]
P("   月厌格逐月＝本月厌支 5 日：", not yy, yy)
def bj_set(m, use_fix):
    d = dict(jiangshen[MN[m]]["days"])
    if use_fix:
        for k, v in pm.items():
            mm, gz = k.split()
            if mm == MN[m] + "月": d[gz] = v
    return {gz for gz, v in d.items() if v == "不将"}
B007a = json.loads((D / "B007-p335-349.json").read_text(encoding="utf-8"))
lc = next(t for t in B007a["tables"] if "不将" in t["table"])["by_month"]
B007b = json.loads((D / "B007-p154-193.json").read_text(encoding="utf-8"))["bujiang"]["months"]
B083 = json.loads((D / "B083-xieji-fulu.json").read_text(encoding="utf-8"))["yinyang_bujiang"]["阴阳不将"]["tables"][0][1:]
B008 = json.loads((D / "B008-rishen.json").read_text(encoding="utf-8"))["bujiang"]["months"]
B013 = json.loads((D / "B013-v3-jiaqu.json").read_text(encoding="utf-8"))
B011 = json.loads((D / "B011-jiri.json").read_text(encoding="utf-8"))["表"][34]["months"]
B078 = json.loads((D / "B078-j09-10a.json").read_text(encoding="utf-8"))["tables"][15]["rows"]
P("二、不将日逐月比对（B050 原印 → 按 printed 改后；他书全集：B007 卷九立成 PDF345、B007 卷四圆图 PDF178、B083 书184、B008 段388–392）")
for m in range(12):
    raw, fx = bj_set(m, False), bj_set(m, True)
    comp = {gz for gz in JZ if rule(m, gz) == "不将"}
    srcs = {"B007立成": set(lc[list(lc)[m]]), "B007圆图": set(list(B007b.values())[m]["diagram"]),
            "B083": set(re.sub(r"（.*?）", "", B083[m][2]).split("、")), "B008": set(B008[m]["source"])}
    line = f"  {MN[m]}月 原印{len(raw)} 改后{len(fx)} 推{len(comp)}{'' if fx == comp else ' 改后≠推!'}"
    if raw != fx: line += f" ｜原印少{sorted(fx-raw)}"
    for k, s in srcs.items():
        if s != fx: line += f" ｜{k}：多{sorted(s-fx)} 少{sorted(fx-s)}"
    P(line)
    sub = {"B013定局": set(B013["不將"]["逐月不將吉日定局"][MN[m]].get("主", []) + B013["不將"]["逐月不將吉日定局"][MN[m]].get("外", [])),
           "B011": set(B011[MN[m]]), "B078上层": set(re.findall("..", B078[m][1].replace(" ", "").replace("无大吉日", "")))}
    for k, s in sub.items():
        if s - fx: P(f"      {k} 所列非本书不将：{sorted(s - fx)}")
P("   B013 正月例四将分类与本书正月比对：")
for k, v in B013["不將"]["正月例"].items():
    nm = {"不將": "不将", "亦不將而不載": "不将", "陽將": "阳将", "陰將": "阴将", "陰陽俱將": "俱将"}[k]
    diff = [gz for gz in v if jiangshen["正"]["days"][gz] != nm]
    if diff: P(f"      B013 {k}：{[(gz, jiangshen['正']['days'][gz]) for gz in diff]}")
P("三、登天 12×9×2＝216 格按「时支＝亥＋月将－贵人」全合；贵人反推 阳", yang, "阴", yin)
assert all(qr["hours"][Z[h]] == Z[(zi(qr["fang"]) - zi(qr["jiang"]) + h) % 12] for qr in qrows for h in range(12))
P("四、麒麟 24×12＝288 格按「麟方－月将＋时支」全合；月将/麟方与书页229、230 表一致：",
  all(yuejiang[SEG[k][1]] == SEG[k][2] for k in range(1, 24, 2)) and all(qf[SEG[k][1]] == SEG[k][3] for k in range(0, 24, 2)),
  "；节后段月将＝上一中气月将：", all(SEG[k][2] == SEG[k - 1][2] for k in range(2, 24, 2)) and SEG[0][2] == SEG[23][2])
LH = dict(zip(Z, "丑子亥戌酉申未午巳辰卯寅"))
P("五、制化表 合照＝六合＋三合：", all(zhihua["合照"][z][0] == LH[z] and set(zhihua["合照"][z][1:]) == {Z[(i + 4) % 12], Z[(i + 8) % 12]} for i, z in enumerate(Z)))
P("六、季分吉日比对（B078 书页331–332 下层「合季分」；B013 書頁188–189 注「合季分」者）")
for m in range(12):
    b = set(jifen["months"][MN[m]]); y = set(B078[m][2].split())
    t = B013["逐月嫁娶吉日"]["表"][MN[m]]; a = set()
    for seg in t.split("；"):
        mm = re.match(r"(.*?)（(.*?)）", seg)
        if mm and "合季分" in mm.group(2) and "不合季分" not in mm.group(2): a |= set(mm.group(1).split("、"))
    P(f"  {MN[m]}月 B050{len(b)}｜B078下层：多{sorted(y-b)} 少{sorted(b-y)}｜B013合季分{sorted(a)}，不在B050：{sorted(a-b)}｜B050季分中本书不将日：{sorted(b & bj_set(m, True))}")
print("\n".join(out))

# =================== 写文件 ===================
REV = "AI 录入整理；创始人 2026-12-06 授权默认审定"
A = {"_source": "天星居士《剋择讲义注解》上册第三期（进源书局；台账 B050），书页 211–223（PDF 235–247）", "_review": REV,
     "_note": "将神名目逐格照原印；值取 阴将/阳将/俱将/不将/月厌/厌对；原印与他格不一致的照录，另记 printed（use＝核定后取值）；九月辛未原印「不陰」录作不将。列自右向左、列内自上而下读，每列 8 日。原书标题作「十一月」「十二月」（第一轮表头「冬月」「腊月」为整理者用语）。本段只有表，无讲解文字",
     "jiangshen": jiangshen, "jifen": jifen, "printed": printed_js, "blur": blur}
B = {"_source": "天星居士《剋择讲义注解》上册第三期（进源书局；台账 B050），书页 224–236（PDF 248–260）", "_review": REV,
     "_note": "逐格看图照录；节气名照原印繁体。登天表先阳贵后阴贵（原表头）；麒麟各时表每段 12 时逐格对图。本段未见印误",
     "guiren_used": guiren, "dengtian": dengtian, "zhifa": zhifa, "yuejiang": yuejiang, "qilin_fang": qf, "zhihua": zhihua,
     "qilin_shi": qilin_shi, "printed": []}
for name, obj in (("B050-s2-jiangshen", A), ("B050-s2-dengtian", B)):
    (D / f"{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
L = [A["_source"], A["_review"], A["_note"], "", "将神名目（阴＝阴将 阳＝阳将 俱＝俱将 不＝不将 厌＝月厌 对＝厌对；原印值）", "日　　" + "　".join(MN)]
ab = {"阴将": "阴", "阳将": "阳", "俱将": "俱", "不将": "不", "月厌": "厌", "厌对": "对"}
for gz in JZ: L.append(gz + "　" + "　".join(ab[jiangshen[m]["days"][gz]] for m in MN))
L += ["", "原印疑误与核定："] + [f"  书页{p['page']}（PDF{p['pdf']}）{p['where']}：原印「{p['printed']}」→ {p['use']}。{p['an']}" for p in printed_js]
L += ["字迹："] + [f"  书页{p['page']} {p['where']}：{p['note']}" for p in blur]
L += ["", "逐月季分吉日（书页 223）"] + [f"  {m}月：{'、'.join(v)}" for m, v in jifen["months"].items()]
(D / "B050-s2-jiangshen.txt").write_text("\n".join(L) + "\n", encoding="utf-8")
L = [B["_source"], B["_review"], B["_note"], "", "贵人（据表反推）：阳 " + " ".join(f"{k}{v}" for k, v in guiren["yang"].items()) + "；阴 " + " ".join(f"{k}{v}" for k, v in guiren["yin"].items()),
     "", "贵人登天时（书页 225–227；每格 阳贵、阴贵）", "中气后 月将｜" + "｜".join(STEMS)]
for r in rows: L.append(f"{r['month']}月{r['qi']}後 {r['jiang']}｜" + "｜".join("".join(r["cells"][s]) for s in STEMS))
L += ["", "制天狗白虎法（书页 228）要点："] + ["  " + t for t in zhifa["text_points"]] + ["  例：" + "；".join(f"{k}：{v}" for k, v in zhifa["example"].items())]
L += ["", "月将吉方（书页 229）：" + " ".join(f"{k}後在{v}" for k, v in yuejiang.items() if len(k) == 2 and k != "pdf")]
L += ["麒麟星方（书页 230）：" + " ".join(f"{k}後{v}" for k, v in qf.items() if len(k) == 2 and k != "pdf")]
L += ["制化表（书页 230）：占宫｜到宫｜照宫｜合照"] + [f"  {z}｜{z}｜{zhihua['照宫'][z]}｜{''.join(zhihua['合照'][z])}" for z in Z]
L += ["", "逐节气各时麒麟星占宫（书页 231–236）", "时段 月将 麟方｜子丑寅卯辰巳午未申酉戌亥时"]
for q in qrows: L.append(f"{q['seg']} {q['jiang']} {q['fang']}｜" + "".join(q["hours"].values()))
(D / "B050-s2-dengtian.txt").write_text("\n".join(L) + "\n", encoding="utf-8")
