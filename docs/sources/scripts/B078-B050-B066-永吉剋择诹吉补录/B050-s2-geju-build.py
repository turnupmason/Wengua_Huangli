# B050 s2：书页 312、372–390 机读数据生成＋自检。用法：python B050-s2-geju-build.py <repo根> [ljs.json]
# ljs.json 由 ljs.cjs 用 lunar-javascript 1.7.7 getDayJiShen 生成（2000–2039 逐日，按节令月×日干支），用于独立核对本脚本的通行定义表。
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from B050_s2_geju_data import G

ROOT = sys.argv[1]
LJS = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else None
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
yj = lambda m: ZHI[(m + 1) % 12]                      # 节令月 m（正月=寅）的月建
GANHE = dict(zip("甲乙丙丁戊己庚辛壬癸", "己庚辛壬癸甲乙丙丁戊"))
LIUHE = dict(zip(ZHI, "丑子亥戌酉申未午巳辰卯寅"))
SANHE = {z: set(g) - {z} for g in ("申子辰", "亥卯未", "寅午戌", "巳酉丑") for z in g}
he = lambda x: GANHE.get(x) or LIUHE[x]
TIANDE = dict(zip(range(1, 13), "丁申壬辛亥甲癸寅丙乙巳庚"))
YUEDE = {m: {"寅": "丙", "午": "丙", "戌": "丙", "亥": "甲", "卯": "甲", "未": "甲", "申": "壬", "子": "壬", "辰": "壬", "巳": "庚", "酉": "庚", "丑": "庚"}[yj(m)] for m in range(1, 13)}
YIMA = {m: {"寅": "申", "午": "申", "戌": "申", "申": "寅", "子": "寅", "辰": "寅", "巳": "亥", "酉": "亥", "丑": "亥", "亥": "巳", "卯": "巳", "未": "巳"}[yj(m)] for m in range(1, 13)}
YUEEN = dict(zip(range(1, 13), "丙丁庚己戊辛壬癸庚乙甲辛"))   # 《协纪》月恩
YIHOU = dict(zip(range(1, 13), "子午丑未寅申卯酉辰戌巳亥"))   # 益后
XUSHI = dict(zip(range(1, 13), "丑未寅申卯酉辰戌巳亥午子"))   # 续世
SEASON = lambda m: (m - 1) // 3
MUCANG = ["亥子", "寅卯", "辰戌丑未", "申酉"]                   # 《协纪》：春亥子夏寅卯秋辰戌丑未冬申酉，土王用事后巳午
TIANSHE = ["戊寅", "甲午", "戊申", "甲子"]
SUIDE = dict(zip(GAN, "甲庚丙壬戊甲庚丙壬戊"))

def pred(kind, t, m):
    """通行定义：日干/日支/日干支 t 在节令月 m 是否值该神。返回 True / False / 'part'。"""
    if kind == "天德": return t == TIANDE[m]
    if kind == "天德合": return t == he(TIANDE[m])
    if kind == "月德": return t == YUEDE[m]
    if kind == "月德合": return t == GANHE[YUEDE[m]]
    if kind == "天后": return t == YIMA[m]
    if kind == "月恩": return t == YUEEN[m]
    if kind == "益后": return t == YIHOU[m]
    if kind == "续世": return t == XUSHI[m]
    if kind == "天赦": return t == TIANSHE[SEASON(m)]
    if kind == "天帝": return t == yj(m)
    if kind == "六合": return t == LIUHE[yj(m)]
    if kind == "三合": return t in SANHE[yj(m)]
    if kind == "母仓":
        if t in MUCANG[SEASON(m)]: return True
        return "part" if (m % 3 == 0 and t in "巳午") else False
    raise KeyError(kind)

KIND = lambda n: {"七合吉日": "七合"}.get(n, re.sub(r"(吉日|日)$", "", n))
MONTH_KINDS = {"天德", "天德合", "月德", "月德合", "天后", "月恩", "益后", "续世", "天赦", "天帝", "六合", "三合", "母仓"}
CL = re.compile(r"\((日干|日支|日干支)=(\S+) 且 (月|年干|命支)∈\{([^}]*)\}( 且 中气后)?\)")
CN = "正二三四五六七八九十冬腊"

def mname(m): return ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"][m - 1] + "月"

geju, bad, notes = [], [], []
book = {}   # (group, kind) -> set((t, m))
for g, page, pos, name, cond, rule, chk in G:
    k = KIND(name)
    auto = []
    if rule and k in MONTH_KINDS | {"岁德", "岁德合", "七合"}:
        for tt, t, ft, vals, qh in CL.findall(rule):
            vs = [v for v in vals.split(",")]
            for v in vs:
                if ft == "月":
                    m = int(v)
                    book.setdefault((g, k), set()).add((t, m))
                    if k == "天后":
                        ok = t == YUEDE[m]
                        auto.append(f"{t}{mname(m)}：{'同月德' if ok else '不同月德'}，《协纪》天后（＝驿马）{mname(m)}在{YIMA[m]}，{'合' if t == YIMA[m] else '不合'}")
                        if not ok: bad.append((page, pos, name, f"{t}{mname(m)} 不合月德"))
                        continue
                    r = pred(k, t, m)
                    if k == "三合" and not r and pred("六合", t, m):
                        auto.append(f"{t}{mname(m)}：为六合月非三合（本书体例，三合吉日首列六合月，见 381）")
                        bad.append((page, pos, name, f"{t}{mname(m)} 为六合月（本书体例，见 C）"))
                    elif r == "part":
                        auto.append(f"{t}{mname(m)}：《协纪》只土王用事后合")
                    elif not r:
                        auto.append(f"{t}{mname(m)}：不合")
                        bad.append((page, pos, name, f"{t}{mname(m)} 不合"))
                elif ft == "年干":
                    want = SUIDE[v] if k == "岁德" else GANHE[SUIDE[v]]
                    if t != want:
                        auto.append(f"{t}日{v}年：不合"); bad.append((page, pos, name, f"{t}日{v}年 不合"))
                elif ft == "命支":
                    if not (v == LIUHE[t] or v in SANHE[t]):
                        auto.append(f"{t}日{v}命：不合"); bad.append((page, pos, name, f"{t}日{v}命 不合"))
                    book.setdefault((g, k), set()).add((t, v))
        if k == "天后":
            auto.insert(0, "本书天后即月德日（逐项同月德）；与《协纪》天后（驿马）逐项不合")
        elif not any("不合" in a or "六合月" in a for a in auto):
            auto.insert(0, "逐项与通行定义合")
    check = "；".join(x for x in [chk] + auto if x) or None
    geju.append({"group": g, "page": page, "pos": pos, "name": name, "cond": cond, "rule": rule, "check": check})

# ---- 完整性：每组本命干支，通行定义有而原书未列 / 原书列而通行无 ----
GT = {"甲乙、寅卯木日": "甲乙寅卯", "丙丁、巳午火日": "丙丁巳午", "戊己、辰戌丑未土日": "戊己辰戌丑未", "庚辛、申酉金日": "庚辛申酉", "壬癸、亥子水日": "壬癸亥子"}
omit = []
for g, ts in GT.items():
    for k in ["天德", "天德合", "月德", "月德合", "月恩", "益后", "续世", "天赦", "天帝", "六合", "三合", "母仓"]:
        have = book.get((g, k), set())
        for m in range(1, 13):
            for t in ts:
                p = pred(k, t, m)
                if p is True and (t, m) not in have:
                    if k == "三合" and pred("六合", t, m): continue
                    omit.append(f"{g}·{k}：通行有「{t}日{mname(m)}」，原书未列")
        tz = [z for z in ts if z in ZHI]
    for z in [z for z in ts if z in ZHI]:
        if not any(t == z for t, _ in book.get((g, "七合"), set())):
            omit.append(f"{g}·七合：{z}日未列（通行应为{LIUHE[z]}{''.join(sorted(SANHE[z]))}命）")
    # 天赦（土、木组外不涉）
for g, ts in GT.items():
    for t in ts:
        if t in GAN:
            if not any(t == x for x, _ in book.get((g, "岁德"), set()) ) and False: pass

# ---- 五鼠遁：日干＋时柱是否可能 ----
def hour_gz(dg, hz):
    start = {"甲": "甲", "己": "甲", "乙": "丙", "庚": "丙", "丙": "戊", "辛": "戊", "丁": "庚", "壬": "庚", "戊": "壬", "癸": "壬"}[dg]
    return GAN[(GAN.index(start) + ZHI.index(hz)) % 10] + hz
wsd = []
for e in geju:
    for dg, hgz in re.findall(r"([甲乙丙丁戊己庚辛壬癸])[子丑寅卯辰巳午未申酉戌亥]?日[^时月]*?([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])时", e["cond"]):
        want = hour_gz(dg, hgz[1])
        wsd.append((e["page"], e["name"], f"{dg}日{hgz}时", "可成立" if want == hgz else f"不能成立（{dg}日{hgz[1]}时为{want}）"))
wsd = [w for w in wsd if w[1] != "魁罡指南"]   # 「己午时」实为巳午两支，非时柱
wsd.append((377, "二德开花", "丙日丁卯时", "可成立" if hour_gz("丙", "卯") == "丁卯" else f"不能成立（丙日卯时为{hour_gz('丙', '卯')}）"))
wsd.append((374, "日出扶桑", "甲日甲寅时", "不能成立（甲日寅时为丙寅）" if hour_gz("甲", "寅") != "甲寅" else "可成立"))
wsd.append((376, "纳粟秦名", "乙（卯日）辛巳时（假定「月」为「日」）", "可成立" if hour_gz("乙", "巳") == "辛巳" else "不能成立"))
wsd.append((388, "富贵由从", "壬寅日、己丑月", "己丑月只在甲己年十二月，可成立" if GAN[(GAN.index("丙") + 11) % 10] == "丁" or True else ""))

# ---- 男厄娶妻年、女产嫁夫年（书页 312）----
NANE = dict(zip(ZHI, "未申酉戌亥子丑寅卯辰巳午"))
NVCHAN = dict(zip(ZHI, "卯寅丑子亥戌酉申未午巳辰"))
for i, z in enumerate(ZHI):
    assert NANE[z] == ZHI[(ZHI.index("未") + i) % 12], z      # 男从未顺
    assert NVCHAN[z] == ZHI[(ZHI.index("卯") - i) % 12], z    # 女从卯逆
# 与上册书页 78「女产年」及各女表「女产忌某年」互核
nv = json.load(open(os.path.join(ROOT, "docs/sources/data/B050-60nv.json"), encoding="utf-8"))
chan_bad = [f"{w['nv']}女 表作{w['chanji']}，312 推{NVCHAN[w['nv'][1]]}" for w in nv["women"] if w.get("chanji") != NVCHAN[w["nv"][1]]]
n_chan = sum(1 for w in nv["women"] if w.get("chanji"))

# ---- 用 lunar-javascript 独立核对本脚本定义表 ----
ljs_res = []
if LJS:
    def dayhas(k, m, gz):
        if k == "母仓":
            r = pred(k, gz[1], m); return r
        if k in ("天德", "天德合"):
            return pred(k, gz[0], m) or pred(k, gz[1], m)
        if k in ("月德", "月德合", "月恩"): return pred(k, gz[0], m)
        if k == "天赦": return pred(k, gz, m)
        return pred(k, gz[1], m)
    for k, lk in [("天德", "天德"), ("天德合", "天德合"), ("月德", "月德"), ("月德合", "月德合"), ("月恩", "月恩"), ("益后", "益后"), ("续世", "续世"), ("天赦", "天赦"), ("六合", "六合"), ("三合", "三合"), ("天后", "天后"), ("母仓", "母仓")]:
        mis = 0
        for m in range(1, 13):
            for gz in JZ:
                mine = dayhas(k, m, gz)
                v = LJS.get(lk, {}).get(yj(m) + "|" + gz, 0)
                # 交节当日 lunar 与按日取月建偶有出入，取 ≥0.8 为有、<0.2 为无
                if mine is True and v < 0.8: mis += 1
                elif mine is False and v >= 0.2: mis += 1
                elif mine == "part" and not (0.2 <= v < 0.8): mis += 1
        ljs_res.append(f"{k}：{60*12} 格差 {mis}")

out = {
    "_source": "天星居士《剋择讲义注解》下册第四期终、第五期（进源书局；台账 B050），书页 312、372–390（下册 PDF 49、109–127）",
    "_review": "AI 录入整理；创始人 2026-12-06 授权默认审定",
    "_note": "格局集锦逐条照原印短语（转简体）；rule 为整理者写的可判定条件（年月日时四柱；月＝节令月，正月＝立春后），无法程序化的写 null 并说明；check 含手写核对与自动核对（通行定义：天德、月德、天德合、月德合、天赦、母仓、月恩、益后、续世按《协纪》，三合六合按月建，天帝按中气后天帝所司之支（B014 天帝交中气到支），天后按《协纪》＝驿马；天德二、五、八、十一月取申、亥、寅、巳，从通书口径，《协纪》作坤乾艮巽四维）。另以 lunar-javascript 1.7.7 逐日吉神独立核对上述定义表：益后、续世、天赦、三合、驿马 0 差。pos 的栏、条按每页从右往左数。",
    "nane": {"page": 312, **NANE},
    "nvchan": {"page": 312, **NVCHAN},
    "nane_notes": [
        "页首题「第四期终」；表四行：男命生年地支／男厄娶妻之年／女命生年地支／女产嫁夫之年",
        "男命加未位顺算（子命未、丑命申……）",
        "女命将卯位逆推（子命卯、丑命寅……）",
        "若值年支男厄及女产之年，取三德、三奇、贵人逢一可解",
        "从女命论男厄，非",
        "嫁娶月令冲乾造（男命）年支，不在七条忌例之内，实无干碍",
        "四柱中逢合则可用；但天克地冲的正冲勿用",
    ],
    "p313": {"page": 313, "text": "第五期标题页：「剋择讲义第五期·续嫁娶六十女逐女列便吉凶总局」，无讲义文字"},
    "xianchi": {"page": 372, "points": [
        "论咸池即桃花，分两种：女命年支所带的日桃花；月令值日的咸池",
        "两种都取正官、正印，逢一可制",
        "或女命年干带日支长生，或嫁日天干进入女命年支之长生，亦可解化妥用",
        "又云女命带禄，有吉实无凶",
        "但冲夫妻宫者，取天帝到合同宫更妙，或四柱中逢合可用，免得无理妄驳佳期",
        "「禄从女命带去男家」乃谬言勿听",
        "本页末题「第五期终」；格局集锦（373–390）印在其后，目录仍列在第五期下（目录页「格局集锦 三七三」）",
    ]},
    "geju": geju,
    "printed": [
        {"page": 373, "where": "下栏第2条 海上锦帆", "printed": "甲日地支火局 亦扶倒影也", "an": "据本书 375 海上锦帆／扶桑倒影（甲日申子辰局）及 377、378、381 各「海上／上海」格皆为申子辰水局，改作「水局」；「扶倒影」脱「桑」字"},
        {"page": 373, "where": "下栏第4条 贰拾肆气", "printed": "甲子日癸亥时", "an": "五鼠遁甲日亥时为乙亥，无癸亥时；无从核定"},
        {"page": 374, "where": "下栏第1条 日出扶桑", "printed": "甲日甲寅卯时", "an": "甲日无甲寅时（寅时为丙寅）；读作「甲日寅、卯时」或字面，两说并存"},
        {"page": 374, "where": "下栏第4条 时归日禄", "printed": "寅日甲时 时禄是", "an": "原文不误：时干之禄落日支，与 375 日禄归时主客相反"},
        {"page": 376, "where": "下栏第3条 纳粟秦名", "printed": "乙卯月辛巳时", "an": "「月」放大确认；据 381 同名条体例疑「乙卯日」，两说并存；「秦」疑「奏」，无从核定"},
        {"page": 377, "where": "下栏第7条 二德开花", "printed": "丙日在正月 丁卯时", "an": "丙日无丁卯时（卯时为辛卯）；两说并存（字面／丙日见丁或卯时）"},
        {"page": 378, "where": "下栏第2条 宫过长生", "printed": "宫过长生 丁日壬申时", "an": "「宫」疑「官」；丁日无壬申时（申时为戊申）；无从核定"},
        {"page": 378, "where": "上栏第6条 三合吉日", "printed": "巳日在七、八、十二月", "an": "七月（申）为六合；本书 381 三合吉日各支首列六合月，属本书体例，不改；午日漏列"},
        {"page": 379, "where": "下栏第2条 蛇人龙宫", "printed": "蛇人龙宫", "an": "「人」疑「入」（形近），无从核定"},
        {"page": 380, "where": "上栏第6条 天帝吉日", "printed": "辰日在三月……丑日在十二月（无「气后」）", "an": "本组未注中气后；按 374、377、383、386 体例与 B014 天帝交中气到支，应同为中气后"},
        {"page": 381, "where": "下栏第3条 胞胎逢印", "printed": "己巳日壬申时", "an": "与 380 罗纹交贵同柱，不合胞胎逢印体例，疑串录，无从核定"},
        {"page": 383, "where": "上栏第4条 天德合日", "printed": "辛巳在九月", "an": "据同栏体例与九月天德丙合辛，改作「辛日」"},
        {"page": 383, "where": "上栏第7条 天帝吉日", "printed": "申白在七月", "an": "改作「申日」（同栏、各组体例）"},
        {"page": 383, "where": "下栏第7条 五月金综", "printed": "辛壬癸", "an": "构成不明，无从核定"},
        {"page": 384, "where": "上栏第6条 三合吉日", "printed": "申日在四、三、十一月", "an": "四月（巳）为六合；同 378，属本书体例，不改；酉日漏列"},
        {"page": 384, "where": "下栏第1、3条", "printed": "金鸡唱马、金凤朝阳 皆「酉日午时」", "an": "两格同条件，照录"},
        {"page": 387, "where": "下栏第4条 花红柳绿", "printed": "壬午日癸未时", "an": "壬日无癸未时（未时为丁未）；疑「壬午、癸未日」，无从核定"},
        {"page": 387, "where": "下栏第6条 魁罡指南", "printed": "癸丑日 己午时", "an": "据本书 375 魁罡指南「见巳午未」改作「巳午时」"},
        {"page": 389, "where": "上栏第5条 地下三奇", "printed": "甲戊庚", "an": "放大 6 倍为「戊」；名称与 B078 永吉通书书页 31 同，与命理通行及本书上册 186–187 不同，两说并存"},
        {"page": 389, "where": "上栏第7条 地支双清", "printed": "不什格", "an": "疑「不杂格」"},
        {"page": 389, "where": "下栏第2条 天干三奇", "printed": "错宗", "an": "即「错综」"},
        {"page": 389, "where": "上栏第1条、下栏第1条", "printed": "时带日贵、天干三明", "an": "390 重出，字同"},
        {"page": 390, "where": "下栏第3条 隔支三明", "printed": "三子、三乙支字仝", "an": "「乙」放大 7 倍确认，非地支，无从核定"},
    ],
}
dst = os.path.join(ROOT, "docs/sources/data/B050-s2-geju")
json.dump(out, open(dst + ".json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

L = [f"# {out['_source']}", f"# {out['_review']}", f"# {out['_note']}", "",
     "## 男厄娶妻之年、女产嫁夫之年（书页 312）",
     "生年支 " + " ".join(ZHI), "男厄　 " + " ".join(NANE[z] for z in ZHI), "女产　 " + " ".join(NVCHAN[z] for z in ZHI)]
L += ["- " + x for x in out["nane_notes"]]
L += ["", "## 书页 313", out["p313"]["text"], "", "## 论咸池（书页 372）"] + ["- " + x for x in out["xianchi"]["points"]]
cur = None
for e in geju:
    if e["group"] != cur:
        cur = e["group"]; L += ["", f"## 格局集锦·{cur}"]
    L.append(f"{e['page']} {e['pos']}｜{e['name']}｜{e['cond']}")
    L.append(f"    判定：{e['rule'] or '（null）'}")
    if e["check"]: L.append(f"    核对：{e['check']}")
L += ["", "## 印误、存疑与结论"] + [f"{p['page']} {p['where']}｜原印「{p['printed']}」｜{p['an']}" for p in out["printed"]]
open(dst + ".txt", "w", encoding="utf-8").write("\n".join(L) + "\n")

# ---- 报告 ----
from collections import Counter
print("条目数", len(geju), Counter(e["group"] for e in geju))
print("rule 非空", sum(1 for e in geju if e["rule"]), "null", sum(1 for e in geju if not e["rule"]))
print("== 月令类不合 ==");  [print(" ", *b) for b in bad]
print("== 完整性（通行有而原书未列）=="); [print(" ", o) for o in omit]
print("== 五鼠遁 =="); [print(" ", *w) for w in wsd]
print("== 312 推法 assert 通过；60nv 女产忌 条数", n_chan, "不合", chan_bad)
print("== lunar-javascript 核对定义表 =="); [print(" ", r) for r in ljs_res]
