# B007《协纪辨方书》月神推算（卷四至九义例、立成）：给定节气月（1=寅月）与日干支，算出当日应列的吉神、凶神。
# 用途：校验月表（卷二十至三十一）逐日所列神煞；也是「清代官修口径」神煞部分的机读底稿。
# 只用本书已录数据（B007-p154-193、p194-230、p231-268、p335-349.json）；立成印误处改用义例正文（见 FIXED）。
# 不能由干支与月份推出的（母仓「土王后巳午」、天狗以外的按日历条件）不在此算。
import json
from pathlib import Path

D = Path(__file__).resolve().parent
J = {p.stem[5:]: json.loads(p.read_text(encoding="utf-8")) for p in D.glob("B007-p*.json")}
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MZ = "寅卯辰巳午未申酉戌亥子丑"


def _t(title):
    return next(t for t in J["p335-349"]["tables"] if t["table"].startswith(title))["rows"]


M12 = {}  # 名 → 12 格（每格可含多字：干、支或干支）
for title in ("月神取月建三合者", "月神随月建顺行者", "月神随建旺取墓辰者", "月神随月建三合逆行一方者", "月神随四序行三合者",
              "月神随四时行三合纳甲者", "月神随月建行纳甲六辰者", "月神随月建逆行一方者", "月神随月建三合顺行一方者",
              "月神随孟仲季顺行三支者", "月神随月建阴阳顺行六辰者", "月神随月将逆行者", "月神随月建行阴阳六辰者", "月神取月建生比者"):
    for k, r in _t(title).items():
        names = [k.split("(")[0]] + (k.split("小字:")[1].rstrip(")").replace("/", " ").split() if "小字:" in k else [])
        if names[0] in "建除满平定执破危成收开闭":  # 建除及其同位神另算
            continue
        if title.startswith("月神随月建行阴阳六辰者") and names[0] == "天德":
            names = ["宝光"]  # 黄道之「天德」，编者改称宝光（卷七）
        for n in names:
            if n not in ("阳月天罡", "阴月河魁", "阴月天罡", "阳月河魁"):
                M12.setdefault(n, [c.replace("/", "") for c in r])
# 立成印误（卷五 p197、p200、卷五九坎文）：月德二十月甲、月空四八十二月甲、九坎十一申十二巳
FIXED = {"月德": list("丙甲壬庚丙甲壬庚丙甲壬庚"), "月空": list("壬庚丙甲壬庚丙甲壬庚丙甲"), "九坎": list("辰丑戌未卯子酉午寅亥申巳")}
M12.update(FIXED)
M12["九焦"] = M12["九坎"]
M12["天愿"] = [c.replace("/", "") for c in _t("月神随月将逆行者")["天愿"]]
JC = J["p154-193"]["jianchu_by_month"]
JCROW = [dict(zip(JC["cols"], JC["rows"][k])) for k in JC["rows"]]
SEASON = {k.split("(")[0]: v for k, v in _t("月神随四序者").items()}
WU = {t["神煞"].split("(")[0]: t["values"] for t in J["p194-230"]["tables"]}
LICH = J["p154-193"]["lichen_p188"]["rows"]


def bujiang(m):
    yan = (10 - (m - 1)) % 12
    zs = [ZHI[(yan + i) % 12] for i in range(1, 6)]
    after = dict(zip(ZHI, "癸艮甲乙巽丙丁坤庚辛乾壬"))
    gs = {after[ZHI[(yan - i) % 12]] for i in range(1, 7)} & set(GAN)
    gs.add("己" if m in (1, 2, 3, 10, 11, 12) else "戊")
    return {g + z for g in gs for z in zs if GAN.index(g) % 2 == ZHI.index(z) % 2}


def hit(cell, gz):
    if not cell or any(c not in GAN + ZHI for c in cell):
        return False
    if len(cell) % 2 == 0 and all(cell[k] in GAN and cell[k + 1] in ZHI for k in range(0, len(cell), 2)):
        return gz in [cell[k:k + 2] for k in range(0, len(cell), 2)]
    return gz[0] in cell if cell[0] in GAN else gz[1] in cell


def shensha(m, gz):
    """m: 1..12（节气月，寅月为 1）；返回本书推法下当日应列的神煞名集合（不分吉凶）"""
    s, i, q = set(), m - 1, (m - 1) // 3
    g, z = gz
    for name, row in M12.items():
        c = row[i]
        if name in ("天道", "兵吉", "兵禁"):  # 月表不列兵吉、兵禁、兵福、兵宝（只入选将出师之占）
            continue
        if name == "天德" and c in "坤乾艮巽":  # 卦月：本函数不判，见调用处
            continue
        if name in ("兵吉", "三合"):
            if z in c:
                s.add(name)
        elif name in ("月德", "月德合", "月空", "月恩", "复日", "天德合"):
            if c and g == c:
                s.add(name)
        elif hit(c, gz):
            s.add(name)
    jc = JCROW[i]
    day = next(k for k, v in jc.items() if v == z)
    s.add(day + "日")
    s |= {"建": {"月建"}, "破": {"月破"}}.get(day, set())
    comp = {"建": ["小时", "土府"], "除": ["吉期"], "满": ["天巫", "福德"], "平": ["死神"], "定": ["时阴", "死气"],
            "执": ["小耗"], "破": ["大耗"], "成": ["天喜", "天医"], "开": ["时阳", "生气"], "闭": ["血支"]}
    s |= set(comp.get(day, []))
    if day == "平":
        s.add("天罡" if m % 2 else "河魁")
    if day == "收":
        s.add("河魁" if m % 2 else "天罡")
    if m == 7 and z == "戌":
        s.add("天狗")
    for name, row in SEASON.items():
        c = row[q].split("/")[0]
        if name == "大赦":
            name = "天赦"
            c = c.replace("戊甲", "戊申")
        if name in ("四废", "八风", "五虚", "母仓", "四相"):
            parts = [c[k:k + 2] for k in range(0, len(c), 2)] if name in ("四废", "八风") else list(c)
            if (name in ("四废", "八风") and gz in parts) or (name in ("五虚", "母仓") and z in parts) or (name == "四相" and g in parts):
                s.add(name)
        elif len(c) == 2 and c[0] in GAN:
            if gz == c:
                s.add(name)
        elif z == c:
            s.add(name)
    if gz in bujiang(m):
        s.add("不将")
    for name in ("天恩", "鸣吠日", "鸣吠对日", "八专", "触水龙"):
        if gz in WU.get(name, []):
            s.add(name.replace("日", "") if name.startswith("鸣吠") else name)
    if z in "巳亥":
        s.add("重日")
    if z in "寅卯":
        s.add("五合")
    if z in "申酉":
        s |= {"五离", "除神"}
    for k in ("八龙七鸟九虎六蛇",):
        if gz in WU[k][q]:
            s.add({0: "八龙", 1: "七鸟", 2: "九虎", 3: "六蛇"}[q])
    for key, nm in (("dahui_lichen", "大会"), ("xiaohui_lichen", "小会")):
        r = J["p154-193"][key]["rows"]
        mk = "正二三四五六七八九十十一十二"
        lab = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"][i]
        if lab in r and r[lab][0] == gz:
            s.add(nm)
    # 卷四 p190 按语：《明原》小会与阴道冲阳二、八月互误，改正为小会二月己卯、八月己酉；月表即用改正后之说
    if (m, gz) in ((2, "己酉"), (8, "己卯")):
        s.discard("小会"); s.add("阴道冲阳")
    elif (m, gz) in ((2, "己卯"), (8, "己酉")):
        s.add("小会")
    for name, row in LICH.items():
        if name == "阴道冲阳":
            continue
        if gz in row[i].split():
            s.add(name)
    return s


if __name__ == "__main__":
    assert shensha(1, "丙寅") >= {"月德", "建日", "兵福", "不将", "王日"}, shensha(1, "丙寅")
    print(sorted(shensha(1, "甲子")))
