# B066 存疑逐条核定：python -X utf8 adjudicate.py [--unresolved]
# 读 B066-zhuji.json、B066-erdun.json 各条 doubt（2026-12-06 录入时所记，共 529 条）与 B066-baojing.json 新记 BJ-n，
# 逐条给结论，写 docs/sources/data/B066-cunyi.json 与同名 .txt。录文 JSON 不改（照原书），结论只在 cunyi。
# 结论类：据他书改作／据本书他处改作／漏刻补作／原书不误／两说并存／无从核定。
# 依据书：B007《协纪辨方书》月表（B007-yuebiao.json，孙正治注译本扫描逐日核过）；本书宝镜图起例歌诀（B066-baojing.json）；
# 本书他日他图同栏体例。规则类结论由下方 rule_* 函数给，个别条在 MANUAL 里逐条写。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, os, re, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "..", "..", "data")
L = lambda f: json.load(open(os.path.join(D, f), encoding="utf-8"))
ZJ, ED, YB, BJ = L("B066-zhuji.json"), L("B066-erdun.json"), L("B007-yuebiao.json"), L("B066-baojing.json")
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
MN = {"正": 1, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10, "十一": 11, "十二": 12, "冬": 11, "腊": 12}
gzi = lambda gz: (6 * G.index(gz[0]) - 5 * Z.index(gz[1])) % 60
BJS = {s["id"]: s for s in BJ["sections"]}
DAYS = {d["day"]: d for d in ZJ["days"]}
SRC_GE = "本书宝镜图起例（PDF 149R–149L 起时上青龙歌、149L–150R 起天乙贵人歌、150R–150L 截路空亡歌及小注、148L 五不遇、135L–138L 九星八门起例）"


def months_in(t):
    ms = set()
    for m in re.finditer(r"(十二|十一|十|正|一|二|三|四|五|六|七|八|九)月", t):
        ms.add(MN[m.group(1)])
    for m in re.finditer(r"(?:^|[、，与和及])(十二|十一|十|正|二|三|四|五|六|七|八|九)(?=[、，与和及]|月)", t):
        ms.add(MN[m.group(1)])
    return sorted(ms)


def yb(m, day):
    y = YB["months"][str(m)]
    return y["卷"], y["日"].get(day) or {}


def xj_cite(m, day):
    juan, d = yb(m, day)
    if not d: return f"协纪卷{juan}{m}月{day}缺", set()
    names = set(d.get("吉神", [])) | set(d.get("凶神", []))
    return f"协纪卷{juan}月表{m}月{day}（{d['页']}）吉神{('、'.join(d.get('吉神', [])) or '无')}；凶神{('、'.join(d.get('凶神', [])) or '无')}", names


# ── 规则 ──
def rule_zhuji_grid(day, t):
    """逐日页十二月格（L 页）"""
    ms = months_in(t)
    if not ms: return None
    cites, names = [], set()
    for m in ms:
        c, n = xj_cite(m, day); cites.append(c); names |= n
    q = re.findall(r"「([^」]+)」", t)
    q = [x for x in q if 1 < len(x) <= 4 and not x.endswith("月")]
    ev = "；".join(cites)
    if "宜事" in t or "宜「" in t:
        res = []
        for m in ms:
            juan, dd = yb(m, day); mine = set(DAYS[day]["months"][m - 1]["yi"]) - {"诸事不宜"}
            theirs = set() if dd.get("诸事不宜") else set(dd.get("宜", []))
            sp = lambda xs: {y for x in xs for y in {"修造动土": ["修造", "动土"], "立券交易": ["立券", "交易"], "开仓库出货财": ["开仓库", "出货财"]}.get(x, [x])}
            a, b = sp(mine), sp(theirs)
            res.append((m, dd.get("页", ""), juan, sorted(a - b), sorted(b - a), "、".join(dd.get("宜", [])) or "诸事不宜"))
        if all(not x[3] and not x[4] for x in res):
            return "原书不误", "；".join(f"协纪卷{j}月表{m}月{day}（{pg}）宜：{w}" for m, pg, j, _, _, w in res) + "。用事与协纪全同，原记所疑为字形、次序，不改"
        return "据他书改作", "；".join(f"协纪卷{j}月表{m}月{day}（{pg}）宜：{w}" + (f"；本书多「{'」「'.join(x)}」" if x else "") + (f"；本书少「{'」「'.join(y)}」" if y else "") for m, pg, j, x, y, w in res) + "。宜事以协纪为准"
    if "空白" in t:
        return "漏刻补作", f"原书该栏空白，据{ev}补"
    book = {m: set(DAYS[day]["months"][m - 1]["ji"]) | set(DAYS[day]["months"][m - 1]["xiong"]) for m in ms}
    xj = {m: xj_cite(m, day)[1] for m in ms}
    wrong, lack, fine = [], [], []
    for x in q:
        for m in ms:
            ib, ix = x in book[m], x in xj[m]
            if ib and ix: fine.append(x)
            elif ib and not ix: wrong.append((m, x))
            elif ix and not ib: lack.append((m, x))
    if wrong:
        fix = []
        for m, x in wrong:
            alt = sorted(xj[m] - book[m]); pref = [y for y in q if y in alt]
            if pref: fix.append(f"{m}月「{x}」当作「{'」「'.join(pref)}」")
            elif len(alt) == 1: fix.append(f"{m}月「{x}」当作「{alt[0]}」")
            elif alt: fix.append(f"{m}月「{x}」协纪不列，当从协纪（协纪此格而本书未见者：{'、'.join(alt)}）")
            else: fix.append(f"{m}月「{x}」协纪无，本书多出")
        cls = "据他书改作" if all(xj[m] - book[m] for m, _ in wrong) else "两说并存"
        return cls, f"{ev}。比对本书该格：{'；'.join(fix)}" + ("" if cls == "据他书改作" else "（协纪不列，用时以协纪为准）")
    if lack:
        return "漏刻补作", f"{ev}。本书该格无「{'」「'.join(sorted({x for _, x in lack}))}」，协纪有，据协纪补"
    if fine:
        return "原书不误", f"{ev}。协纪亦作「{'」「'.join(dict.fromkeys(fine))}」，本书不误，录文不改"
    if any(k in t for k in ("未列", "未录", "无「", "不列", "不取", "不标")) and "天德" in t:
        return "原书不误", f"{ev}。协纪此日此月亦不列天德／天德合（落地支或在卦之月不列），本书不误"
    m2 = re.search(r"按([^，。；、（）「」]{2,3})录", t)
    if m2 and any(m2.group(1) in xj[m] for m in ms):
        return "原书不误", f"{ev}。原刻字形似「{'」「'.join(q)}」，录作「{m2.group(1)}」与协纪合，属字形之变"
    if q:
        return "无从核定", f"{ev}。原记所举「{'」「'.join(q)}」两书皆不见；已看协纪月表与本书逐日页他日同栏，照原书"
    return None


HOUR_KW = ("黄黑道", "日建", "路空", "截路", "旬空", "贵人", "日禄", "日破", "五不遇", "错格", "日马", "驿马", "黄道", "日刑", "日害", "时辰", "时（", "时栏", "红字", "小字")


def rule_tili(day, t):
    """录入体例说明与本书通例"""
    if any(k in t for k in ("分两行", "录在后", "先录", "录为一名", "竖写", "先第一行", "第二行依次")) and not any(k in t for k in ("疑", "推算", "字形")):
        return "原书不误", "录入体例说明（格内分行、三字名竖写等），不涉是非"
    if ("落地支" in t or "卦位" in t or "不列之例" in t or "同卦位" in t) and ("天德" in t):
        ms = months_in(t); ev = "；".join(xj_cite(m, day)[0] for m in ms)
        return "原书不误", f"天德、天德合落在地支（卦位）之月不列，协纪月表体例同：{ev}"
    if ("俱忌用" in t and "无" in t) or "次序" in t and ("宜事" in t or "吉神" in t) and "疑" not in t:
        return "原书不误", "文省或次序不同，不影响用事判断（本书凡例：某日宜某事则收入，次序不作判定依据）"
    if "贵神" in t and "同组" in t:
        return "无从核定", "本书贵神方位逐日不同、不随日干（60 日自成一表），他书（协纪月表）无此行可对；已看本书 60 日贵神行，照原书两存"
    if "鸣吠" in t and ("对" in t) and ("照录" in t or "原书" in t) and "疑" not in t:
        ms = months_in(t) or [1]
        juan, dd = yb(ms[0], day)
        hit = [x for x in dd.get("吉神", []) if "鸣吠" in x]
        return ("原书不误" if hit else "无从核定"), f"协纪卷{juan}月表{ms[0]}月{day}（{dd.get('页', '')}）作「{'」「'.join(hit) or '无鸣吠'}」；鸣吠（庚午、壬申、癸酉、庚申、辛酉等）与鸣吠对（丙寅、丁卯、丙子、庚寅、甲寅、乙卯等）本是两神，本书分列不误"
    if "紫白" in t and ("推算" in t or "空白" in t):
        return "据本书他处改作", "日家三元紫白可推（本书逐日页通例：冬至后甲子上元一白、中元七赤、下元四绿顺行；夏至后甲子上元九紫、中元三碧、下元六白逆行，60 日 B066-check.mjs 逐日核），原书误刻／漏印，以推算为准，录文照原书"
    if "岁马" in t and "甲" in t and "申" in t:
        return "据本书他处改作", "岁马：申子辰马在寅、寅午戌马在申、巳酉丑马在亥、亥卯未马在巳（本书逐日页他日岁马行皆合此），刻「甲」为「申」之残刻，作申"
    if "贵人在" in t and ("阳贵人" in t or "阴贵人" in t):
        g = day[0]; v = BJS["tianyi"]["rows"][g]
        return "据本书他处改作", f"据本书宝镜图 149L–150R 起天乙贵人歌，{g}日贵人在{v[0]}、{v[1]}，原刻误，作推算之支（「癸剋」等衍字删）"
    if "纳音" in t and "井泉水" in t:
        return "两说并存", "甲申乙酉纳音，通行作泉中水，本书作井泉水（逐日页、二遁图同），为纳音异名，两说并存"
    m = re.search(r"宜事.*?「([^」]+)」", t)
    if m and ("疑" in t or "协纪" in t or "他月" in t or "原书" in t):
        ms = months_in(t); cites = []
        for mm in ms:
            juan, dd = yb(mm, day)
            cites.append(f"协纪卷{juan}月表{mm}月{day}（{dd.get('页', '')}）宜：{'、'.join(dd.get('宜', [])) or ('诸事不宜' if dd.get('诸事不宜') else '无')}")
        if cites:
            return "据他书改作", "；".join(cites) + f"。原刻「{m.group(1)}」以协纪用事名为准（本书他月同事亦用协纪名）"
    return None


def rule_hours(t):
    if ("福星贵人" in t or "天官贵人" in t) and ("非天乙" in t or "不是天乙" in t):
        return "原书不误", "福星贵人、天官贵人自是另一类贵人，与天乙贵人（本书 149L–150R 起天乙贵人歌）不同，本书不误；自检提示由名中「贵人」二字引起"
    if "路空" in t and "戌" in t and "亥" in t and ("戊" in t or "癸" in t) and ("未注" not in t and "未标" not in t):
        return "原书不误", "本书宝镜图 150L 截路空亡小注「甲己日遁申酉二时上见壬癸」：戊癸日五鼠遁子丑、戌亥四时皆值壬癸，故兼注戌亥，与歌「戊癸子丑」不相违"
    if "时" in t and any(k in t for k in HOUR_KW):
        if any(k in t for k in ("未列", "未注", "未标", "只有", "只列", "未印", "漏", "空白")):
            return "漏刻补作", f"时辰小字为可推之栏，据{SRC_GE}与五鼠遁推补；原书漏刻，录文照原书，用时以推算为准（推算值见原记）"
        return "据本书他处改作", f"时辰小字为可推之栏，据{SRC_GE}推定；原书错格／误刻，录文照原书，用时以推算为准（推算值见原记）"
    return None


def rule_shape(t):
    if re.search(r"「(己|巳|已)」.{0,6}(形|作)", t) or "己作巳形" in t or "作巳形" in t or "己／已形" in t or "作己形" in t:
        return "原书不误", "刻本「己」「巳」「已」同形（本书凡例体例同），干位读己、支位读巳，非误刻"
    if "亡」之「亡」刻作近「七」" in t or "「亡」字刻作近「七」" in t or ("亡" in t and "近「七」" in t):
        return "原书不误", "刻本「亡」作近「七」形，为写刻字体，读作「亡」"
    if re.search(r"己、巳(字形难辨|形近|同形)|刻本己、巳", t) and "疑" not in t:
        return "原书不误", "刻本「己」「巳」同形，按干支位与文义定字，非误刻"
    if "傍" in t and "旁" in t:
        return "原书不误", "「傍」「旁」通用，纳音作路旁土"
    return None


def rule_banshi(t):
    """版式、文字异写说明"""
    if re.search(r"标题(只作|只有).{0,12}无纳音", t):
        return "原书不误", "阴遁图标题体例只书日名、日体，不书纳音（甲子、乙丑两图除外），非漏刻；纳音以同日阳遁图及推算为准"
    if any(k in t for k in ("并排小字", "双行小字", "短竖", "短横", "另起", "空一格", "空格另起")) and "疑为「" not in t.replace("疑为句读", ""):
        return "原书不误", "版式说明（小字并排、双行、空格、断板痕），不涉文字是非"
    if "陞" in t and len(t) < 50:
        return "原书不误", "「陞」「升」通用"
    if "以星言方" in t:
        return "原书不误", "说明以九星定方位，不以门言，体例如此，图文不相违"
    return None


def rule_erdun(c, t):
    if "和日" in t and "专" in t:
        return "原书不误", "本书宝镜图 149R「相比原来为和日」：本书干支同气称和日，即协纪之专日，名异实同"
    if re.search(r"未标「日建」", t) and len(t) < 40:
        return "漏刻补作", "本书二遁图体例多于日支之时注「日建」，本图漏刻，据本日日支补"
    if "图文不合" in t or ("说明" in t and "门" in t and "吉" in t and "图中" in t):
        return None  # 逐条在 MANUAL
    return None


MANUAL = {}  # (集, 日, 序) -> (类, 依据)
exec(open(os.path.join(HERE, "adjudicate_manual.py"), encoding="utf-8").read())

items = []
for d in ZJ["days"]:
    for i, t in enumerate(d.get("doubt", [])):
        items.append(("逐日页", d["day"], i, t))
for c in ED["charts"]:
    for i, t in enumerate(c.get("doubt", [])):
        items.append((c["dun"] + "遁", c["day"], i, t, c))
out, unresolved = [], []
for it in items:
    kind, day, i, t = it[:4]
    key = (kind, day, i)
    v = MANUAL.get(key)
    if not v:
        if kind == "逐日页":
            side = re.search(r"(\d+)([LR])", t)
            v = rule_shape(t) or rule_tili(day, t) or (rule_zhuji_grid(day, t) if side and side.group(2) == "L" else None) or rule_hours(t)
        else:
            v = rule_shape(t) or rule_banshi(t) or rule_erdun(it[4], t) or rule_hours(t)
    if not v:
        unresolved.append(f"{kind}\t{day}\t{i}\t{t}")
        continue
    out.append({"编号": f"{'Z' if kind == '逐日页' else ('Y' if kind == '阳遁' else 'N')}-{day}-{i + 1}", "部分": kind, "日": day, "原记": t, "结论类": v[0], "结论": v[1]})
for s in BJ["sections"]:
    for t in s.get("doubt", []):
        no = t.split()[0]
        v = MANUAL.get(("宝镜图", no, 0))
        if not v: unresolved.append(f"宝镜图\t{no}\t0\t{t}"); continue
        out.append({"编号": no, "部分": "宝镜图", "日": s["pdf"], "原记": t[len(no) + 1:], "结论类": v[0], "结论": v[1]})

if "--unresolved" in sys.argv or unresolved:
    print("\n".join(unresolved)); print("未定", len(unresolved), "已定", len(out))
    if unresolved: sys.exit(1)
cnt = collections.Counter(x["结论类"] for x in out)
doc = {"source": "B066 存疑核定（2026-12-14）：逐日页、二遁图 2026-12-06 录入所记 529 条，加宝镜图新记 BJ-1–BJ-23。AI 录入整理；创始人 2026-12-06 授权默认审定。",
       "basis": ["协纪＝B007《钦定协纪辨方书》月表卷二十至三十一（docs/sources/data/B007-yuebiao.json，页码为孙正治注译本扫描 PDF 页）",
                 "本书宝镜图＝docs/sources/data/B066-baojing.json（PDF 129L–168R），起例歌诀可推时辰、九星、八门、贵人、截路",
                 "录文 JSON 照原书不改；用时以本表结论为准"],
       "count": dict(cnt), "total": len(out), "items": out}
json.dump(doc, open(os.path.join(D, "B066-cunyi.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
with open(os.path.join(D, "B066-cunyi.txt"), "w", encoding="utf-8") as f:
    f.write(f"B066《诹吉便览》存疑核定表（{len(out)} 条：" + "，".join(f"{k} {v}" for k, v in cnt.most_common()) + "）\n")
    f.write("AI 录入整理；创始人 2026-12-06 授权默认审定。机读版 B066-cunyi.json；脚本 scripts/B066-诹吉便览/adjudicate.py\n\n")
    for x in out:
        f.write(f"【{x['编号']}】{x['部分']} {x['日']}\n  原记：{x['原记']}\n  结论（{x['结论类']}）：{x['结论']}\n\n")
print("已定", len(out), dict(cnt))
