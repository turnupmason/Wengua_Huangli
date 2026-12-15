# B050 s2 组机读表自检（上册 PDF 151–310、下册 PDF 1–127）：格数、干支合法、可推之格与推法比对、与本书他处及他书同表互核、与现行代码常量互核。
# 运行（仓库根目录）：python "docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/B050-s2-check.py"
# 读：docs/sources/data/B050-s2-{suijin,fangwei,jiaqu,hegua,jiangshen,dengtian,geju}.json；B050-60nv.json；B050-q7-jili.json（本书同名表）；
#     B078-j09-10a.json（《永吉通书》卷九）、B013-v3-jiaqu.json（《鳌头通书》嫁娶）；apps/huangli/server/yuxiaji.ts、b050.ts 常量。
# 每项打印 OK／DIFF；DIFF 是「原书与推法或他书不同」的记录（已在各 json printed 或 s2.md 第四节核定），不是脚本失败。
# 只有「本应必合」的项（格数、干支合法、核定后取值与推法）不合时 assert 中止。
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[4]
D = ROOT / "docs/sources/data"
TS = (ROOT / "apps/huangli/server/yuxiaji.ts").read_text(encoding="utf-8")
TS50 = (ROOT / "apps/huangli/server/b050.ts").read_text(encoding="utf-8")
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MON = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
DAYN = ["初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十", "十一", "十二", "十三", "十四", "十五",
        "十六", "十七", "十八", "十九", "二十", "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"]
zi = ZHI.index
z = lambda i: ZHI[i % 12]
jian = lambda m: z(m + 2)  # 节令月 m（0=正月）的月建
L = lambda f: json.load(open(D / f, encoding="utf-8"))
S = {k: L(f"B050-s2-{k}.json") for k in ("suijin", "fangwei", "jiaqu", "hegua", "jiangshen", "dengtian", "geju")}
NV = {w["nv"]: w for w in L("B050-60nv.json")["women"]}
B078 = {t["id"]: t for t in L("B078-j09-10a.json")["tables"]}
Q7 = L("B050-q7-jili.json")["_std"]
res = {"OK": 0, "DIFF": 0}


def ok(name, cond, diff=""):
    res["OK" if cond else "DIFF"] += 1
    print(("OK   " if cond else "DIFF ") + name + ("" if cond else "：" + diff))


def must(name, cond, diff=""):
    assert cond, name + "：" + diff
    ok(name, True)


def ts_str(name, src=TS):
    m = re.search(rf"const {name}\s*=\s*'([^']+)'", src)
    return m.group(1)


def ts_arr(name, src=TS):
    m = re.search(rf"const {name}\s*=\s*\[([^\]]+)\]", src)
    return re.findall(r"'([^']+)'", m.group(1))


# ================================================================ 一、格数与干支合法
must("碎金赋 33 句", len(S["suijin"]["fu"]) == 33)
J = S["jiaqu"]["jili"]
must("嫁娶忌例 47 项（表一 9、表二 10、表三 4、表四 3、表五 8〔人民离、正四废各两栏并一项〕、表六 4、表七 2、表八 2、表九 5）", len(J) == 47, str(len(J)))
for it in J:
    for x in it.get("months", []):
        for v in (x if isinstance(x, list) else [x]):
            assert v in ZHI or v in JZ or v in DAYN, (it["name"], v)
    for v in it.get("every_month", []):
        assert v in JZ, (it["name"], v)
    if "months" in it:
        assert len(it["months"]) == 12, it["name"]
ok("嫁娶忌例逐格值均为合法地支／干支／农历日，逐月 12 格齐", True)
js = S["jiangshen"]["jiangshen"]
must("将神名目 12 月 × 60 日 = 720 格", sum(len(js[m]["days"]) for m in MON) == 720)
VAL = {"阴将", "阳将", "俱将", "不将", "月厌", "厌对"}
must("将神名目只用六种值", all(v in VAL for m in MON for v in js[m]["days"].values()))
dt = S["dengtian"]
must("贵人登天 12 行 × 9 栏 × 2 时 = 216 格", sum(len(r["cells"]) * 2 for r in dt["dengtian"]["rows"]) == 216)
must("麒麟各时 24 段 × 12 时 = 288 格", sum(len(r["hours"]) for r in dt["qilin_shi"]["rows"]) == 288)
hg = S["hegua"]
must("合卦对照表 60 女 × 13 格 = 780", sum(len(v) for s in ("阳女", "阴女") for v in hg["duizhao"][s]["rows"].values()) == 780)
must("六十四卦 64 × 6 爻", len(hg["liuyao"]) == 64 and all(len(g["yao"]) == 6 for g in hg["liuyao"].values()))
gj = S["geju"]
must("格局集锦 193 条", len(gj["geju"]) == 193, str(len(gj["geju"])))

# ================================================================ 二、可推之格与推法比对
# 2.1 女命利月：阳女顺、阴女逆，进 1/2/3/4/5 位并冲，本位并冲
ly = S["jiaqu"]["liyue"]["rows"]
for k, row in ly.items():
    b = zi(k[0]); s = 1 if b % 2 == 0 else -1
    exp = [z(b + s * n) + z(b + s * n + 6) for n in (1, 2, 3, 4, 5, 0)]
    exp = ["".join(sorted(e, key=zi)) for e in exp]
    must(f"利月 {k}女 按碎金赋推法（书页 179）", ["".join(sorted(x, key=zi)) for x in row] == exp, f"{row} vs {exp}")
# 2.2 嫁娶周堂：八日一轮；小月前七位为大月逆序、厨固定第八
zj = S["jiaqu"]["zhoutang_jiaqu"]
big = [r["zhi"] for r in zj["big"]]; small = [r["zhi"] for r in zj["small"]]
must("嫁娶周堂小月＝大月前七位逆序（从妇起）＋厨", small[:7] == [big[(6 - i) % 7] for i in range(7)] and small[7] == "厨", f"{big} {small}")
must("嫁娶周堂白虎值小月＝大月逆序", [r["baihu"] for r in zj["small"]] == [r["baihu"] for r in zj["big"]][::-1])
zn = S["jiaqu"]["zhoutang_naxu"]
nb = [r["zhi"] for r in zn["big"]]; ns = [r["zhi"] for r in zn["small"]]
ok("纳婿周堂小月＝大月逆序", ns == nb[::-1], f"大月 {nb}，小月逆序 {ns[::-1]}（大月初二原印「灶」，按小月逆序当「姑」）")
nb_fix = nb[:]; nb_fix[1] = "姑"
must("纳婿周堂大月初二核定作「姑」后小月＝大月逆序", ns == nb_fix[::-1])
# 2.3 嫁娶忌例按推法
row = {it["name"]: it for it in J}
mon = lambda n: row[n]["months"]
must("月破＝月建冲", mon("月破日") == [z(m + 8) for m in range(12)])
must("天狗日＝满日（月建＋2）", mon("天狗日") == [z(m + 4) for m in range(12)])
must("月厌：正戌逆行", mon("月厌日") == [z(10 - m) for m in range(12)])
must("厌对＝月厌冲", mon("厌对日") == [z(16 - m) for m in range(12)])
must("咸池＝月建三合桃花（寅午戌卯…）", mon("咸池日") == [{"寅": "卯", "午": "卯", "戌": "卯", "巳": "午", "酉": "午", "丑": "午", "申": "酉", "子": "酉", "辰": "酉", "亥": "子", "卯": "子", "未": "子"}[jian(m)] for m in range(12)])
must("荒芜：春巳酉丑、夏申子辰、秋亥卯未、冬寅午戌逐月", mon("天地荒芜") == list("巳酉丑申子辰亥卯未寅午戌"))
must("自缢日 ≡ 月份＋6（模 12）", all(sorted(DAYN.index(d) + 1 for d in mon("自缢日")[m]) == [d for d in range(1, 31) if (d - (m + 1) - 6) % 12 == 0] for m in range(12)))
must("翻弓日 ≡ 月份（模 4）", all(sorted(DAYN.index(d) + 1 for d in mon("翻弓日")[m]) == [d for d in range(1, 31) if (d - (m + 1)) % 4 == 0] for m in range(12)))
lan = [sorted(DAYN.index(d) + 1 for d in mon("拦路虎")[m]) for m in range(12)]
lan_exp = [[d for d in range(1, 31) if (d - (m + 1) - 3) % 12 == 0] for m in range(12)]
ok("拦路虎 ≡ 月份＋3（模 12）", lan == lan_exp, "；".join(f"{MON[m]}月 印{lan[m]} 推{lan_exp[m]}" for m in range(12) if lan[m] != lan_exp[m]) + "（十二月「初亥」已按 use 作初三；三月缺三十照原印）")
must("天罡约绞：阳月平日、阴月收日", mon("天罡约绞") == [z(m + 2 + (3 if m % 2 == 0 else 9)) for m in range(12)])
must("河魁约绞：阳月收日、阴月平日", mon("河魁约绞") == [z(m + 2 + (9 if m % 2 == 0 else 3)) for m in range(12)])
must("人隔：正酉逆二位、六月一周", mon("人隔日") == [z(9 - 2 * m) for m in range(12)])
zq = row["朱雀坤"]["every_month"]
must("朱雀坤＝甲子起震宫、排山掌一日一宫顺行落坤（甲子后第 8、17…日）", zq == [JZ[i] for i in range(60) if i % 9 == 8], str(zq))
must("正四废春庚申辛酉夏壬子癸亥秋甲寅乙卯冬丙午丁巳", [tuple(x) for x in mon("正四废")] == [("庚申", "辛酉")] * 3 + [("壬子", "癸亥")] * 3 + [("甲寅", "乙卯")] * 3 + [("丙午", "丁巳")] * 3)
# 2.4 妻星、夫星：五虎遁
WH = {g: "丙戊庚壬甲"[GAN.index(g) % 5] for g in GAN}
dun = lambda g, tg: tg + ZHI[(2 + (GAN.index(tg) - GAN.index(WH[g])) % 10) % 12]
shen = lambda g, dw, same: GAN[((GAN.index(g) // 2 + dw) % 5) * 2 + (GAN.index(g) % 2 if same else 1 - GAN.index(g) % 2)]
zhengcai = lambda g: shen(g, 2, False)   # 我剋、异性
zhengguan = lambda g: shen(g, 3, False)  # 剋我、异性
shishen = lambda g: shen(g, 1, True)     # 我生、同性
chong = lambda gz: GAN[(GAN.index(gz[0]) + 6) % 10] + z(zi(gz[1]) + 6)  # 天剋地冲：剋我同性之干＋对冲之支
fx = S["jiaqu"]["fuxing"]
must("男命妻星＝五虎遁正财", all(fx["nan"]["妻星"][g] == dun(g, zhengcai(g)) for g in GAN))
must("男命天官＝五虎遁正官", all(fx["nan"]["天官"][g] == dun(g, zhengguan(g)) for g in GAN))
must("女命夫星＝五虎遁正官", all(fx["nv"]["夫星"][g] == dun(g, zhengguan(g)) for g in GAN))
must("女命天嗣＝五虎遁食神", all(fx["nv"]["天嗣"][g] == dun(g, shishen(g)) for g in GAN))
for side, a, b in (("nan", "妻星", "正冲妻星"), ("nan", "天官", "正冲天官"), ("nv", "夫星", "正冲夫星"), ("nv", "天嗣", "正冲天嗣")):
    must(f"{a}正冲＝天剋地冲", all(fx[side][b][g] == chong(fx[side][a][g]) for g in GAN))
# 2.5 第二期方位诸表
fw = S["fangwei"]
ZS = {"甲": "亥", "乙": "午", "丙": "寅", "丁": "酉", "戊": "寅", "己": "酉", "庚": "巳", "辛": "子", "壬": "申", "癸": "卯"}
must("冲生杀长生＝十二长生阳顺阴逆（戊同丙、己同丁）", fw["chongsheng"]["zhangsheng"] == ZS)
must("冲生杀日＝长生之冲", all(fw["chongsheng"]["day"][g] == z(zi(ZS[g]) + 6) for g in GAN))
must("红鸾＝卯逆行、天喜＝红鸾冲", all(fw["tianxi_hongluan"]["hongluan"][x] == z(3 - zi(x)) and fw["tianxi_hongluan"]["tianxi"][x] == z(9 - zi(x)) for x in ZHI))
must("天帝支＝月建（按中气）", [v[1] for v in fw["tiandi_tianhou"]["tiandi"].values()] == [jian(m) for m in range(12)])
must("天后日干按丙甲壬庚循环", [v[1] for v in fw["tiandi_tianhou"]["tianhou"].values()] == list("丙甲壬庚" * 3))
hs = {}
for fang, days in fw["heshen"]["rows"]:
    for d in days.split():
        hs[d] = fang
seq = []
for fang, n in zip("艮震巽离坤兑乾坎", (6, 5, 6, 5, 6, 5, 6, 5)):
    seq += [fang] * n
must("鹤神游方＝己酉起艮六震五巽六离五坤六兑五乾六坎五、其后十六日在天", len(hs) == 60 and all(hs[JZ[(45 + i) % 60]] == (seq[i] if i < 44 else "在天吉") for i in range(60)))
LS = "坎坤震巽乾兑艮离"; RING = "坎艮震巽离坤兑乾"
bm = fw["bamen"]
for gi, g in enumerate(bm["groups"]):
    for d in g.split():
        i = JZ.index(d)
        assert (i // 3) % 8 == gi, (d, gi)
    for key, start in (("dongzhi", LS[gi]), ("xiazhi", "离艮兑乾巽震坤坎"[gi])):
        k0 = RING.index(start)
        assert bm[key][gi] == "".join(RING[(k0 + j) % 8] for j in range(8)), (key, gi)
ok("日家八门 16 行 × 8 门按「三日一组、冬至后坎坤震巽乾兑艮离、夏至后离艮兑乾巽震坤坎，休门起顺布」逐格合", True)
must("月吉方气后太阳＝本书书页 229 月将（雨水后亥…）", [fw["yueji_fang"]["months"][m][1] for m in MON] == list("亥戌酉申未午巳辰卯寅丑子"))
must("月吉方天德方＝碎金赋书页 192 天德方", [fw["yueji_fang"]["months"][m][2] for m in MON] == fw["tiande_fang_p192"]["months"])
ydm = fw["yuede_fang_p192"]["rows"]
must("月吉方月德方＝书页 192 月德方（按月建三合）", [fw["yueji_fang"]["months"][m][3] for m in MON] == [next(v for k, v in ydm.items() if jian(m) in k) for m in range(12)])
must("驿马＝三合长生之病位、拦＝马前一位", all(v[0] == {"申子辰": "寅", "寅午戌": "申", "巳酉丑": "亥", "亥卯未": "巳"}[k] and v[1] == z(zi(v[0]) + 1) for k, v in fw["yima"]["rows"].items()))
# 2.6 将神名目：协纪四将定义（与第一轮归纳规律等价）
JG = {"正": "甲乙戊壬癸", "二": "甲戊辛壬癸", "三": "戊庚辛壬癸", "四": "己庚辛壬癸", "五": "丁己庚辛壬", "六": "丙丁己庚辛", "七": "丙丁己庚辛", "八": "乙丙丁己庚",
      "九": "甲乙丙丁己", "十": "甲乙丙丁戊", "十一": "甲乙丙戊癸", "十二": "甲乙戊壬癸"}


def jiang(m, gz):
    y = (10 - MON.index(m)) % 12; k = (zi(gz[1]) - y) % 12
    if k == 0: return "月厌"
    if k == 6: return "厌对"
    yin = k < 6; j = gz[0] in JG[m]
    return ("阴将" if j else "不将") if yin else ("俱将" if j else "阳将")


use = {(p["where"].split()[0].replace("月", ""), p["where"].split()[1][:2]): p["use"] for p in S["jiangshen"]["printed"] if "use" in p and len(p["where"].split()) > 1}
bad = [(m, d, v, jiang(m, d)) for m in MON for d, v in js[m]["days"].items() if v != jiang(m, d)]
ok("将神名目原印与推法", not bad, "；".join(f"{m}月{d} 印{v} 推{e}" for m, d, v, e in bad))
bad2 = [(m, d) for m, d, v, e in bad if use.get((m, d)) != e]
must("将神名目不合各格核定（printed.use）后全合推法", not bad2, str(bad2))
# 2.7 贵人登天、麒麟各时
YG = dict(zip("甲乙丙丁戊己庚辛壬癸", "未申酉亥丑子丑寅卯巳")); YN = dict(zip("甲乙丙丁戊己庚辛壬癸", "丑子亥酉未申未午巳卯"))
cnt = 0
for r in dt["dengtian"]["rows"]:
    for gk, (a, b) in r["cells"].items():
        g = gk[0]
        assert a == z(11 + zi(r["jiang"]) - zi(YG[g])) and b == z(11 + zi(r["jiang"]) - zi(YN[g])), (r["qi"], gk)
        cnt += 2
must(f"贵人登天 {cnt} 格合「亥＋月将－贵人」（先阳贵后阴贵）", cnt == 216)
for r in dt["qilin_shi"]["rows"]:
    for h, v in r["hours"].items():
        assert v == z(zi(r["fang"]) - zi(r["jiang"]) + zi(h)), (r["seg"], h)
ok("麒麟各时 288 格合「麟方－月将＋时支」", True)
# 2.8 合卦对照表
for sx in ("阳女", "阴女"):
    t = hg["duizhao"][sx]
    for nv, cells in t["rows"].items():
        assert cells == [JZ[(JZ.index(nv) + c) % 60] for c in t["cha"]], nv
must("合卦对照表 780 格＝女命干支＋年差", True)
YANGQ = ["中", "乾", "兑", "艮", "离", "坎", "坤", "震", "巽"]; YINQ = ["中", "巽", "震", "坤", "坎", "离", "艮", "兑", "乾"]
XIANG = dict(zip("乾坎艮震巽离坤兑", "天水山雷风火地泽"))
for sx, up, Q, zhong in (("阳女", "艮", YANGQ, "坤"), ("阴女", "坤", YINQ, "离")):
    for c, name in zip(hg["duizhao"][sx]["cha"], hg["duizhao"][sx]["gua"]):
        low = Q[(c % 24) % 9]; low = zhong if low == "中" else low
        assert (name == up + "为" + XIANG[up]) if up == low else name.startswith(XIANG[up] + XIANG[low]), (sx, c, name, low)
ok("合卦首行 26 格合 k＝(男年−女年) mod 24 与宫序（落中阳男坤、阴男离）", True)
# 2.9 男厄、女产
must("男厄娶妻年＝男命支＋7（从未顺）", all(gj["nane"][x] == z(zi(x) + 7) for x in ZHI))
must("女产嫁夫年＝卯逆（从卯逆）", all(gj["nvchan"][x] == z(3 - zi(x)) for x in ZHI))

# ================================================================ 三、与本书他处互核
for nv, w in NV.items():
    g, b = nv[0], nv[1]
    assert w["fuxing"] == fx["nv"]["夫星"][g] and w["tiansi"] == fx["nv"]["天嗣"][g], nv
    assert w["fuxing_chong"] == fx["nv"]["正冲夫星"][g] and w["tiansi_chong"] == fx["nv"]["正冲天嗣"][g], nv
    assert w["chanji"] == fw["tianxi_hongluan"]["hongluan"][b] == gj["nvchan"][b], nv
ok("六十女逐女表夫星／天嗣／正冲（60 女）＝书页 247 表；女产忌年＝书页 196 红鸾＝下册 312 女产年", True)
lm = {k: v for k, v in ly.items()}
diffs = []
for nv, w in NV.items():
    r = next(v for k, v in lm.items() if nv[1] in k)
    for key, col in (("大利", 0), ("吉利", 1), ("妨翁姑", 2), ("妨父母", 3)):
        if sorted((jian(m - 1) for m in w["months"][key]), key=zi) != sorted(r[col], key=zi):
            diffs.append(f"{nv}{key}")
ok("六十女逐女月利（240 格）＝书页 206 利月表", not diffs, str(diffs))
fm = fw["fanmu"]["rows"]; fd = []
for nv, w in NV.items():
    r = next((v for k, v in fm.items() if nv[1] in k), None)
    got = w["ji"].get("反目", "").split()[0]
    if r is None:
        r = "寅申"  # 原表缺巳亥，见 printed
    if sorted(got, key=zi) != sorted(r, key=zi):
        fd.append(f"{nv}:{got}")
ok("六十女反目（60 女）＝书页 181 反目表（巳亥女按补作寅申）", not fd, str(fd))
gc = fw["guchen"]["rows"]; gd = []
for nv, w in NV.items():
    r = next(v for k, v in gc.items() if nv[1] in k)
    if sorted(w["ji"]["孤辰寡宿"].split()[0], key=zi) != sorted(r, key=zi):
        gd.append(nv)
ok("六十女孤辰寡宿（60 女）＝书页 189", not gd, str(gd))
md = []
for nv, w in NV.items():
    r = next(v for k, v in fw["maier"]["rows"].items() if nv[1] in k)
    hit = [s for s in w["shi"] if "埋儿" in s]
    if not hit or hit[0][1] != r:
        md.append(f"{nv}:{hit}")
ok("六十女埋儿时（60 女）＝书页 185", not md, str(md))
for n, k in (("月破日", "月破"), ("受死日", "受死"), ("天贼日", "天贼"), ("白虎日", "白虎"), ("朱雀日", "朱雀"), ("红纱日", "红纱")):
    ok(f"嫁娶忌例 {n}＝本书下册第七期同名表（B050-q7-jili.json _std）", mon(n) == Q7[k], f"{mon(n)} vs {Q7[k]}")

# ================================================================ 四、与他书同表互核
xy = {r[0]: r[1:] for r in B078["j09-jiaqu-xiongri"]["rows"]}
cols = B078["j09-jiaqu-xiongri"]["columns"][1:]
b78 = lambda c: [xy[f"{m}月"][cols.index(c)] for m in MON]
for ours, theirs in (("月厌日", "月厌"), ("厌对日", "厌对"), ("归忌日", "擒忌"), ("天贼日", "天贼"), ("月破日", "月破"), ("受死日", "受死"), ("往亡日", "往亡"),
                     ("红纱日", "红纱（改正）"), ("披麻日", "披麻杀"), ("天罡约绞", "天罡勾绞"), ("河魁约绞", "河魁勾绞"), ("天地荒芜", "荒芜"),
                     ("天争雄", "天雄"), ("地争雄", "地雄")):
    ok(f"{ours}＝B078《永吉》卷九书页 328–329 {theirs}", mon(ours) == b78(theirs), f"B050 {''.join(mon(ours))}｜B078 {''.join(b78(theirs))}")
ya, yi = mon("阳差日"), mon("阴错日")
ok("阳差／阴错两栏逐月合计＝B078 卷九阳错＋阴错（＝《协纪》）", all({ya[m], yi[m]} == {b78("阳错")[m], b78("阴错")[m]} for m in range(12)))
same = [m for m in range(12) if ya[m] == b78("阳错")[m]]
ok("阳差栏名与 B078／《协纪》「阳错」同名", len(same) == 12, f"只 {','.join(MON[m] for m in same)} 月同名，其余八个月 B050 阳差＝他书阴错（两栏名目互倒；五、十一月两栏同干支）")
jy = B078["j09-jiaqu-yue"]["rows"] if "j09-jiaqu-yue" in B078 else None
if jy:
    MI = {c: i for i, c in enumerate(["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"])}
    ok("利月表＝B078 卷九书页 327 女命行嫁月（行数）", len(jy) == 6)
zt78 = {r[0]: (r[1], r[2]) for r in B078["j09-jiaqu-zhoutang"]["rows"]}
must("嫁娶周堂大小月逐日＝B078 卷九嫁娶周堂", all(zt78[d] == (zj["big"][i % 8]["zhi"], zj["small"][i % 8]["zhi"] if d != "三十" else zt78[d][1]) for i, d in enumerate(DAYN)))
xj78 = {r[0]: (r[1], r[2]) for r in B078["j09-xingjia-zhoutang"]["rows"]}
must("嫁娶周堂「白虎值」栏逐日＝B078 卷九行嫁周堂", all(xj78[d] == (zj["big"][i % 8]["baihu"], zj["small"][i % 8]["baihu"] if d != "三十" else xj78[d][1]) for i, d in enumerate(DAYN)))
nx78 = {r[0]: (r[1], r[2]) for r in B078["j09-naxu-zhoutang"]["rows"]}
nxd = [d for i, d in enumerate(DAYN) if nx78[d][0] != zn["big"][i % 8]["zhi"]]
ok("纳婿周堂大月逐日＝B078 卷九纳婿周堂", not nxd, f"{','.join(nxd)}（B078 作姑，本书大月初二行印灶）")
must("纳婿周堂小月逐日＝B078 卷九纳婿周堂", all(nx78[d][1] == zn["small"][i % 8]["zhi"] for i, d in enumerate(DAYN) if d != "三十"))
rg = B078["j09-naxu-rengeri"]["rows"]
must("人隔＝B078 卷九纳婿人隔日", all(mon("人隔日")[MON.index(r[0].split()[0])] == r[1] for r in rg))
B13 = L("B013-v3-jiaqu.json")
q13 = B13["嫁娶年月"]["女命嫁月"] if "嫁娶年月" in B13 else None
if q13:
    CN = {"正": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}
    def ms(s):
        out, i = [], 0
        while i < len(s):
            if s[i:i + 2] in ("十一", "十二"):
                out.append(11 if s[i + 1] == "一" else 12); i += 2
            else:
                out.append(CN[s[i]]); i += 1
        return sorted(out)
    dd = []
    for k, v in ly.items():
        for col, key in ((0, "大利"), (2, "妨翁姑"), (3, "妨父母")):
            if ms(q13[k][key]) != sorted(zi(x) - 1 if zi(x) >= 2 else zi(x) + 11 for x in v[col]):
                dd.append(k + key)
    ok("利月大利／妨翁姑／妨父母＝B013《鳌头》女命嫁月", not dd, str(dd))
zq13 = re.search(r'"紅嘴朱雀[^"]*": (\[[^\]]*\])', json.dumps(B13, ensure_ascii=False))
ok("朱雀坤六日＝B013《鳌头》「红嘴朱雀（损宅长）」", bool(zq13) and json.loads(zq13.group(1)) == zq, "B013 红嘴朱雀条未找到或不同")

# ================================================================ 五、与现行代码常量互核
MM = {k: (a, b) for k, a, b in re.findall(r"(子午|丑未|寅申|卯酉|辰戌|巳亥): \{ 大利: \[(\d+), (\d+)\]", TS)}
must("利月大利＝yuxiaji.ts MARRY_MONTHS 大利", all(sorted(zi(x) for x in ly[k][0]) == sorted((int(a) + 1) % 12 for a in v) for k, v in MM.items()))
for col, key in ((1, "小利"), (2, "妨翁姑"), (3, "妨父母"), (4, "妨夫主"), (5, "妨本身")):
    got = {k: v for k, v in re.findall(rf"(子午|丑未|寅申|卯酉|辰戌|巳亥): \{{[^}}]*?{key}: \[(\d+, \d+)\]", TS)}
    lab = ['', '小利', '妨翁姑', '妨父母', '不利前栏＝妨夫主', '不利后栏＝妨本身'][col]
    must(f"利月{lab}＝MARRY_MONTHS {key}",
         all(sorted(zi(x) for x in ly[k][col]) == sorted((int(a) + 1) % 12 for a in v.split(", ")) for k, v in got.items()) and len(got) == 6)
must("天贼＝yuxiaji.ts TIANZEI（1.7.0 通书排法）", all(dict(re.findall(r"(.): '(.)'", re.search(r"const TIANZEI[^}]+}", TS).group(0)))[jian(m)] == mon("天贼日")[m] for m in range(12)))
must("往亡＝WANGWANG", mon("往亡日") == list(ts_str("WANGWANG")))
must("归忌＝GUIJI", mon("归忌日") == list(ts_str("GUIJI") * 4))
must("月厌＝YUEYAN", mon("月厌日") == list(ts_str("YUEYAN")))
must("受死＝SHOUSI", mon("受死日") == list(ts_str("SHOUSI")))
must("人隔＝RENGE", mon("人隔日") == list(ts_str("RENGE") * 2))
must("白虎中＝BAIHU_ZHONG", row["白虎中"]["every_month"] == ts_arr("BAIHU_ZHONG"))
ok("阳差／阴错两栏合计＝YANGCUO＋YINCUO", all({ya[m], yi[m]} == {ts_arr("YANGCUO")[m], ts_arr("YINCUO")[m]} for m in range(12)))
ok("阳差栏＝YANGCUO（同名）", ya == ts_arr("YANGCUO"), "名目八个月互倒（二、十月同名，五、十一月两栏同干支）：现行提醒写「阳错日」的那天本书叫阴错（反之亦然），日子集合相同")
yg = {int(k): [int(x) for x in v.split(",")] for k, v in re.findall(r"(\d+): \[([\d, ]+)\]", re.search(r"const YANGGONG[^}]+}", TS).group(0))}
yg_b = [[DAYN.index(d) + 1 for d in mon("杨公忌")[m]] for m in range(12)]
ok("杨公忌＝YANGGONG", all(yg[m + 1] == yg_b[m] for m in range(12)), f"六月现行 {yg[6]}，本书 {yg_b[5]}（ZHENGLI N10 已定并忌）")
yj_b = [[DAYN.index(d) + 1 for d in mon("月忌日")[m]] for m in range(12)]
ok("月忌每月一日（本书）＝通行每月初五十四廿三", all(len(x) == 3 for x in yj_b), "本书每月只列一日（C4-14 已记）")
must("嫁娶周堂值夫值妇日＝yuxiaji.ts 周堂提醒日 [1,7,9,15,17,23,25]", sorted(DAYN.index(d) + 1 for r in zj["big"] if r["zhi"] in "夫妇" for d in r["days"]) == [1, 7, 9, 15, 17, 23, 25])
must("周堂杀＝同上七日", sorted(DAYN.index(d) + 1 for d in row["周堂杀"]["days"]) == [1, 7, 9, 15, 17, 23, 25])
must("天狗日＝b050.ts TIANGOU（月建＋2）", "(m0(f) + 4) % 12" in TS50)
ok("红纱只季月丑日（本书注）＝yuxiaji.ts 红纱提醒 m % 3 === 2 && 丑", "m % 3 === 2 && f.zhi === '丑'" in TS)

# ================================================================ 六、逐页覆盖表核页数（docs/sources/books/B050/s2.md 第一节）
md = (ROOT / "docs/sources/books/B050/s2.md").read_text(encoding="utf-8")
up = [int(x) for x in re.findall(r"^\| [^|]+ \| 上 (\d+) \|", md, re.M)]
dn = [int(x) for x in re.findall(r"^\| [^|]+ \| 下 (\d+) \|", md, re.M)]
must("s2.md 覆盖表上册 PDF 151–310 每页一行、漏页 0、重页 0", sorted(up) == list(range(151, 311)), f"{len(up)} 行")
must("s2.md 覆盖表下册 PDF 1–127 每页一行、漏页 0、重页 0", sorted(dn) == list(range(1, 128)), f"{len(dn)} 行")
print(f"\n合计：OK {res['OK']}，DIFF {res['DIFF']}（DIFF 均为原印或他书异文，核定见 docs/sources/books/B050/s2.md 第四节）")
