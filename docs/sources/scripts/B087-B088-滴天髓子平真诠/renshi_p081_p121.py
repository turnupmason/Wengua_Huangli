"""B087《滴天髓》PDF 本 p081–p121 任氏命造例题：从文字层抽四柱、大运，按例号合入 03 稿的概括与整理者标注，自检，出 JSON。

用法（Python 3，标准库即可；仓库根目录）：
  python -X utf8 -I docs/sources/scripts/B087-B088-滴天髓子平真诠/renshi_p081_p121.py <B087-pdf.txt> <输出 JSON> [<03 稿 .md>]
  - B087-pdf.txt：extract.py 抽出的文字层（每页以「=== p001 ===」分隔；含原书全文，不进 Git）。
  - 输出 JSON：docs/sources/data/B087-renshi-p081-p121.json
  - 03 稿：docs/knowledge/bazi/B087/03-p081-p121.md（默认即此路径；只读，不改写）。从中按例号取篇名、
    四柱与大运首末步（作对照）、整理者概括 summary。
四柱、大运一律从文字层抽：文字层把每页命造排在页末，顺序是「四柱 4 格 + 大运 N 格」一造接一造。
每页每造的大运步数（LUCK，默认 6）、大运讹字（FIX）、缺格（PILLAR_INS）、p090 的错位（BLOCK_IDS）
都是对照渲染图与版面坐标人工核定的，逐条写在下面常量里。
自检（assert）：172 造（E001–E172）齐全；每页抽到的干支格数与核定的造数、步数完全吻合；
四柱、大运都是六十甲子；大运自月柱起逐步相连（顺或逆），首末步与 03 稿一致；四柱与 03 稿一致；
五虎遁（年干定月干）、五鼠遁（日干定时干）不合者只能是已登记的 3 造；无大运者只能是 E148–E151；
标注行与例号逐条对齐，用神五行只取木火土金水或空，旺衰档只取规定值。
整理：Claude，2026-12-07；AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, os, re, sys

sys.stdout.reconfigure(encoding="utf-8")  # python -I 会忽略 PYTHONIOENCODING
G = "甲乙丙丁戊己庚辛壬癸"
Z = "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
IDX = {g: i for i, g in enumerate(JZ)}
WX = set("木火土金水")
WS = {"旺极", "偏旺", "中和", "偏弱", "衰极", ""}

PAGES = range(81, 122)
# 每页各造大运步数（未列的页：每造 6 步）。依据：文字层顺序与版面坐标（四柱列 x≈110、大运列 x≈142）
LUCK = {84: [5, 6, 6, 6, 6, 6], 86: [6, 8, 6, 8, 6, 6], 100: [6, 8, 6], 103: [7, 6, 6, 6], 114: [6, 0, 0, 0, 0]}
# 文字层的造块与例号不按页序一一对应者（p090：E048 旁印的是 E049 的四柱，依次错位，末造 E050 重印一次）
BLOCK_IDS = {90: ["E045", "E046", "E047", "E049", "E050", None]}
# 大运讹字：(例号, 第几步[0 起]) → 正字（「乙／己」形近，据前后步相连）
FIX = {("E035", 1): "己卯", ("E064", 4): "己亥", ("E068", 3): "己未"}
# 文字层缺的四柱格：例号 → (位置, 补字, 说明)
PILLAR_INS = {"E103": (3, "壬辰", "时柱文字层作「午辰」（非干支），按五鼠遁（辛日辰时为壬辰）与断语「伤官壬透」作壬辰")}
# 五虎遁、五鼠遁不合（原书如此，存疑）
FLAG_OK = {"E005": "年干丁、月柱丙寅不合五虎遁（丁年寅月应为壬寅）；断语亦称「天干丙丁庚辛」，原书即如此",
           "E124": "日干己、时柱丙辰不合五鼠遁（己日辰时应为戊辰）；断语又称「时干丙火」，疑原书时柱有误",
           "E127": "日干癸、时柱己卯不合五鼠遁（癸日卯时应为乙卯）；断语称「食神太重」，疑「己卯」为「乙卯」之讹"}
NO_LUCK = {"E148", "E149", "E150", "E151"}  # p114 台阁四造，原书只列四柱
NOTE = {
    "E015": "原书大运只列五步",
    "E027": "原书大运列八步", "E029": "原书大运列八步", "E096": "原书大运列八步", "E104": "原书大运列七步",
    "E048": "原书本例四柱缺：版面此例旁所印「丁未 壬寅 甲子 丙寅」属 E049，依次错位（03 稿疑点）",
    "E049": "文字层此四柱印在 E048 旁（错位），按 03 稿归 E049",
    "E050": "文字层此四柱印在 E049 旁（错位），本例旁又重印一次，按 03 稿归 E050",
    "E099": "03 稿记「原书列七步、末步壬寅」；版面坐标核得本造大运只 6 步（丙申至辛丑），「壬寅」在四柱列，是 E100 的年柱",
    "E031": "断语称「与前只换一戌字」，实际与 E030 年、月两柱都不同（03 稿疑点）",
    "E088": "断语称「八字同」，实为 E087 年支与日支互换（03 稿疑点）",
}

# 整理者标注（据 03 稿概括的任氏断语；逐条按例号）：例号|任氏取用（简述）|用神五行|旺衰档
# 用神五行：只在任氏明言用、喜、取某神，或明言从某神（从格以所从之神为用，原注 p078）时填；未明言留空。
# 旺衰档：旺极／偏旺／中和／偏弱／衰极，只在断语明言旺、弱、中和、从格、旺之极等时填；未明言留空。
ANN = """
E001|戊癸化火是真，时壬劫水夺财为病（未明言用神）||
E002|假从杀（乙卯木），亥水隔住、源浊流清|木|衰极
E003|从杀（水），用财（金）更妙|金|衰极
E004|从官（木），不作身衰论|木|衰极
E005|从杀（火），寅亥化木生火|火|衰极
E006|不得不从杀（乙卯木）|木|衰极
E007|甲己假化土而有情，运喜生助化神|土|
E008|甲己假化不清，须赖丙火解寒|火|
E009|甲己假化土有情，南方火地生助化神|土|
E010|日主从戊癸合化火|火|
E011|日干从丁合化木（取用未明言）||
E012|水木从儿，用时干丙火（儿又生儿）；壬水为病|火|
E013|水木从儿，财星有势（未明言用）||
E014|火土从儿，用丑中辛金财星|金|
E015|火土从儿，辛金（财）独发|金|
E016|从儿（火），不论身强弱|火|
E017|从儿（金），壬水旺而逢生（未明言用）||
E018|从儿（金），支会财局|金|
E019|金水从儿|水|
E020|金水从儿|水|
E021|君赖臣生：戊土止水，木托根|土|
E022|君赖臣生：戌（带火之土）补日主之虚，戊根更固|土|
E023|君赖臣生：亥中甲木（财）辗转得生|木|
E024|印旺火土焦，需带金之水制火润土（局中无水）|水|
E025|儿能救母：丙火制庚|火|
E026|儿能救母：两丙解寒，寒木向阳|火|
E027|儿能生母：甲乙制土|木|
E028|儿能生母：用辛金制杀|金|
E029|母慈灭子：顺母之性，喜比劫（火）助日元|火|
E030|母多灭子：庚申助起日元、顺母之性|金|
E031|母多灭子，壬运犯母之性（未明言用）||
E032|母多灭子：喜东方木地顺母助子|木|
E033|夫健怕妻：木火去土金，印旺担财官（未明言单一用神）||
E034|夫健怕妻，土为病（未明言用）||
E035|夫健怕妻：喜东方木地助印扶身|木|
E036|夫健怕妻：坐下戌藏丁火印，财不能破印|火|
E037|寅拱午印，以杀化印|火|
E038|财杀肆逞，印局被冲破（无可用）||
E039|天地交战；中运南方火制杀|火|
E040|时干甲木元神发露，天干之水有所归|木|
E041|气浊神枯（无可用）||
E042|木火助印扶身|火|
E043|天地交战，克泄交加（未明言用）||
E044|用神在木，忌神在金；亥水通金生木|木|
E045|顺金水之性，以寅木为用|木|
E046|杀印相生被丁壬、寅亥合破（未明言用）||
E047|甲己合之宜，日主不受克（未明言用）||
E048|四柱缺||
E049|以丙火解冻敌寒为用，壬水为忌|火|
E050|用丁被合、用戊被克，合之不宜（无可用）||
E051|君盛臣衰，顺君之性，用月干丙火|火|偏旺
E052|君盛臣衰，嫌局中无火行之|火|偏旺
E053|臣盛君衰至极，喜午火流通木性，带土之火运|火|偏旺
E054|存君之子，以癸水为用|水|偏旺
E055|臣盛君衰，火土燥烈（未明言用）||
E056|君臣两盛（未明言用）||
E057|母旺子孤，子顺母意，运喜火土|火|偏旺
E058|母众子孤，一点丙火虚露（未明言用）||
E059|子旺母孤，母子情谐（未明言用）||
E060|满局皆木，日主恋己土（未明言用）||
E061|五行中和，无争战||中和
E062|土虚寡信，木多金缺（性情例）||
E063|火炎土燥，偏枯混乱（性情例）||
E064|丑时湿土收丙之烈，顺其性|土|旺极
E065|烈到极点，宜土顺其性而局无|土|旺极
E066|冲奔不可遏，反用庚金顺其气势|金|旺极
E067|冲奔之势，寅时纳壬水之旺神|木|旺极
E068|只可顺势不可逆流，嫌未、戊激水（未明言用）||旺极
E069|壬水济火，辰土调和|水|
E070|木奔南方，申金被克尽（性情例）||
E071|子水、癸水流通金性、泄其菁华|水|偏旺
E072|金衰水旺，丙火混局（性情例）||
E073|甲木得辰土通根，纳水|木|
E074|金水同心可顺不可逆，须逢木运生化|木|旺极
E075|丑时湿土收焚烈炎上之势|土|旺极
E076|炎上，局中无土吐秀（未明言用）||旺极
E077|木旺得丙透，顺生之机；嫌壬申金水之击|火|偏旺
E078|顺生之机，嫌金水之击（未明言用）||
E079|旺之极，从其旺神（木）|木|旺极
E080|逆生之序，巳时闲神冲克（未明言用）||
E081|衰极从弱，顺火土之性|火|衰极
E082|食神生旺，真神得用|土|
E083|阳明之气，喜西北阴浊之运（未明言用）||
E084|阴浊藏火，喜东南阳明之运（未明言用）||
E085|阴浊至极，喜南方阳明（未明言用）||
E086|巳酉丑全成金局，财官化枭（未明言用）||
E087|羊刃局旺，喜辰时壬水既济|水|偏旺
E088|申金远隔，不接壬水之气（未明言用）||
E089|提纲刃强被冲泄，弱（未明言用）||偏弱
E090|刃受制、弱，喜时上壬水吐秀（未明言用）||偏弱
E091|杀刃两旺，喜丙火敌寒（未明言用）||
E092|夏木逢水，伤官佩印，卯木去病|水|
E093|月干壬水无根，全赖庚金滋水|水|
E094|用神在辰土，比肩佐之；日元必虚|土|偏弱
E095|冬金喜火只取暖局，用神在酉金|金|偏弱
E096|五行和：用庚金制杀|金|
E097|弱神无根宜去，旺神太过宜泄：午火泄杀生身|火|
E098|卯时泄其菁英，精足神旺|木|偏旺
E099|燥土焚木克金，精枯（疾病例）||
E100|肺亏肾涸（疾病例）||
E101|木火同心可顺不可逆，壬水为忌（未明言用）||旺极
E102|火虚无焰，用神在木|木|偏弱
E103|日主孤立，用神在土|土|偏弱
E104|春金杀旺，用神在土|土|
E105|杀旺逢财局，客神化忌（疾病例）||
E106|用神在木，精气神三足|木|
E107|格取食神用印|水|
E108|顺局从儿，亥水为病|火|
E109|精华全在辛金|金|
E110|假从财，以水为用|水|衰极
E111|金水伤官，伤官佩印|土|
E112|金水伤官，必以水为用神|水|
E113|身衰，不用火（未明言用）||偏弱
E114|火土印绶「热」（疾病例）||
E115|火土印绶「燥」（疾病例）||
E116|日主旺，过于寒湿（未明言用）||偏旺
E117|毒郁火金（疾病例）||
E118|木火伤官用印，庚金生癸|水|
E119|病不应则应于六亲（未明言用）||
E120|用寅中丙火（伏而逢生）|火|
E121|时干丙火独透，通辉纯粹|火|
E122|弱中变旺，用丑内藏辛（财）|金|偏旺
E123|伤官太旺泄气，用神在土（巳中戊）|土|偏弱
E124|杀旺提纲，清得尽（未明言用）||
E125|清得尽（未明言用）||
E126|冬木喜火，丁火通根|火|
E127|独印得用（辰酉化金）|金|
E128|喜印旺于月提|土|
E129|喜己土泄火生金|土|
E130|喜辰土当令制杀|土|
E131|身杀两停，戌中辛金暗藏为用|金|
E132|伤官制官，四柱无印（未明言用）||
E133|弃命从杀|木|衰极
E134|用神在水不在火|水|
E135|邀未拱木为用|木|
E136|用巳火秀气，戊土去浊留清|火|
E137|杀势太旺、日主虚弱，起而不起（未明言用）||偏弱
E138|官星坐下无根，财官不通（未明言用）||
E139|财劫官伤（未明言用）||
E140|清而少神，用土用木皆不宜（无可用）||
E141|金水太旺，喜运走南方火土（未明言用）||
E142|七杀当令，运扶身制杀（未明言用）||
E143|木火通辉，财神归库（未明言用）||
E144|日元反弱，午火真神得用|火|偏弱
E145|身杀两停，财露生杀为病（未明言用）||
E146|官（癸）透为用|水|
E147|湿土逢金，丁火虚而无根（未明言用）||
E148|天然清气在庚金（只列四柱，未论用神）||
E149|天然清气在丙火（只列四柱，未论用神）||
E150|天然清气在乙木（只列四柱，未论用神）||
E151|天然清气在丁火（只列四柱，未论用神）||
E152|酉金羊刃当权为用|金|
E153|午火旺刃当权为用|火|
E154|子水当权会局，杀刃神清|水|
E155|必用卯刃|木|
E156|财官印俱得生助，劫比帮身（未明言用）||
E157|伤官用财|金|
E158|日元足以用官|火|
E159|偏官旺、印太重（未明言用）||
E160|官星清透，子未相破（未明言用）||
E161|天干浊，清处在寅（未明言用）||
E162|丁火吐秀，清在火（未明言用）||
E163|杀印留清，丑合子水（未明言用）||
E164|地支官印相生，天干财坏印（未明言用）||
E165|天干三戊旺，精气在申金泄其精英|金|偏旺
E166|水泛，巳火难用（未明言用）||
E167|足以用火|火|
E168|足以用木生火|木|
E169|木火旺，土金伤（未明言用）||
E170|群比争财（未明言用）||
E171|旺刃当权，庚辛不通根（未明言用）||偏旺
E172|伤官用劫，所忌者金|木|
"""


def parse_md(path):
    t = open(path, encoding="utf-8").read()
    body = t.split("## 正文")[1].split("## 规则候选")[0]
    sec = sub = ""
    rows = {}
    for ln in body.splitlines():
        m = re.match(r"^### (?:[〇一二三四五六七八九十]+、)?(.+?)（", ln)
        if m:
            sec, sub = m.group(1), ""
            continue
        m = re.match(r"^#### (?:（[一二三四]）|\d+\. )?(.+?)（", ln)
        if m:
            sub = m.group(1)
            continue
        m = re.match(r"^- \*\*(E\d{3})\*\* (p\d{3})｜(.*)$", ln)
        if not m or m.group(1) in rows:
            continue
        parts = m.group(3).split("｜")
        four = [x for x in re.findall(r"[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]", parts[0])][:4]
        lm = re.match(r"运 (\S\S)→(\S\S)（(顺|逆)", parts[1]) if len(parts) > 2 else None
        rows[m.group(1)] = {"page": m.group(2), "section": sec, "sub": sub, "pillars": four if len(four) == 4 else None,
                            "luck_ends": (lm.group(1), lm.group(2), lm.group(3)) if lm else None,
                            "summary": parts[-1].strip()}
    return rows


def load(txt_path, md):
    txt = open(txt_path, encoding="utf-8").read()
    pages = re.split(r"^=== p(\d+) ===$", txt, flags=re.M)
    by_page = {}
    for eid, r in md.items():
        by_page.setdefault(int(r["page"][1:]), []).append(eid)
    charts = {}
    for i in range(1, len(pages), 2):
        p = int(pages[i])
        if p not in PAGES:
            continue
        seq = [s.strip() for s in pages[i + 1].split("\n") if s.strip() in IDX]
        ids = BLOCK_IDS.get(p, sorted(by_page.get(p, [])))
        steps = LUCK.get(p, [6] * len(ids))
        assert len(steps) == len(ids), (p, steps, ids)
        k = 0
        for eid, n in zip(ids, steps):
            np_ = 3 if eid in PILLAR_INS else 4
            four, luck = seq[k:k + np_], seq[k + np_:k + np_ + n]
            k += np_ + n
            if eid is None:  # p090 末造重印
                continue
            fix = []
            if eid in PILLAR_INS:
                pos, v, why = PILLAR_INS[eid]
                four.insert(pos, v)
                fix.append(why)
            for j in range(len(luck)):
                if (eid, j) in FIX:
                    fix.append("运%d文字层作「%s」，据前后步作「%s」" % (j + 1, luck[j], FIX[(eid, j)]))
                    luck[j] = FIX[(eid, j)]
            charts[eid] = {"id": eid, "page": "p%03d" % p, "pillars": four, "luck": luck, "fix": fix}
        assert k == len(seq), ("p%03d" % p, k, len(seq))
    charts["E048"] = {"id": "E048", "page": "p090", "pillars": None, "luck": [], "fix": []}
    return [charts[e] for e in sorted(charts)]


def check(charts, md):
    assert [c["id"] for c in charts] == ["E%03d" % i for i in range(1, 173)]
    assert set(md) == {c["id"] for c in charts}, set(md) ^ {c["id"] for c in charts}
    bad_dun = set()
    for ch in charts:
        r = md[ch["id"]]
        assert ch["page"] == r["page"], ch
        if ch["pillars"] is None:
            assert ch["id"] == "E048"
            continue
        assert ch["pillars"] == r["pillars"], (ch["id"], ch["pillars"], r["pillars"])
        assert all(x in IDX for x in ch["pillars"] + ch["luck"]), ch
        y, m, d, h = ch["pillars"]
        if ch["id"] in NO_LUCK:
            assert not ch["luck"] and r["luck_ends"] is None, ch
        else:
            assert ch["luck"], ch
            st = 1 if IDX[ch["luck"][0]] == (IDX[m] + 1) % 60 else -1
            assert IDX[ch["luck"][0]] == (IDX[m] + st) % 60, ch
            for a, b in zip(ch["luck"], ch["luck"][1:]):
                assert IDX[b] == (IDX[a] + st) % 60, ch
            ch["direction"] = "顺" if st == 1 else "逆"
            ch["sex_by_luck"] = "男" if (st == 1) == (G.index(y[0]) % 2 == 0) else "女"
            a, b, dr = r["luck_ends"]
            assert (ch["luck"][0], dr) == (a, ch["direction"]), (ch["id"], ch["luck"], r["luck_ends"])
            assert ch["luck"][-1] == b or ch["id"] == "E099", (ch["id"], ch["luck"], r["luck_ends"])
        ms = G[(G.index(y[0]) % 5 * 2 + 2 + (Z.index(m[1]) - 2) % 12) % 10]  # 五虎遁
        hs = G[(G.index(d[0]) % 5 * 2 + Z.index(h[1])) % 10]                # 五鼠遁
        if ms != m[0] or hs != h[0]:
            bad_dun.add(ch["id"])
            ch["doubt"] = FLAG_OK[ch["id"]]
    assert bad_dun == set(FLAG_OK), bad_dun ^ set(FLAG_OK)
    # 03 稿：原书例题都没写性别，从断语看全是男命；按大运方向推得亦全为男
    assert all(c.get("sex_by_luck", "男") == "男" for c in charts), [c["id"] for c in charts if c.get("sex_by_luck") == "女"]


def merge(charts, md):
    rows = [r for r in ANN.strip().split("\n")]
    assert len(rows) == len(charts), (len(rows), len(charts))
    for ch, r in zip(charts, rows):
        eid, ys, wx, ws = r.split("|")
        assert eid == ch["id"], (eid, ch["id"])
        assert wx == "" or wx in WX, r
        assert ws in WS, r
        m = md[eid]
        ch["section"] = m["section"]
        if m["sub"]:
            ch["sub"] = m["sub"]
        ch["yongshen"], ch["yong_wx"], ch["wangshuai"] = ys, wx, ws
        ch["summary"] = m["summary"]
        if eid in NOTE:
            ch["fix"].append(NOTE[eid])
    order = ["id", "page", "section", "sub", "pillars", "luck", "fix", "direction", "sex_by_luck", "doubt",
             "yongshen", "yong_wx", "wangshuai", "summary"]
    return [{k: ch[k] for k in order if k in ch} for ch in charts]


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
    md_path = sys.argv[3] if len(sys.argv) > 3 else os.path.join(root, "docs", "knowledge", "bazi", "B087", "03-p081-p121.md")
    md = parse_md(md_path)
    charts = load(sys.argv[1], md)
    check(charts, md)
    charts = merge(charts, md)
    data = {"source": {"title": "滴天髓（任铁樵《滴天髓阐微》合原注本）", "file": "滴天髓.pdf", "ledger": "B087",
                       "sha256": "13b65f27f6de19113837e093c1ffe3b569ad1430b6aa4d7de98008a8fd95026b"},
            "pages": "p081–p121",
            "note": "任氏命造例题 172 造（E001–E172，03 段自编号）：四柱、大运从文字层抽出，讹字与错位在 fix 注明；"
                    "direction 为大运顺逆，sex_by_luck 按大运方向推得（原书未写性别）。section/sub 为篇名，summary 为 03 稿整理者概括。"
                    "yongshen、yong_wx、wangshuai 为整理者据任氏断语标注：yong_wx 只在任氏明言用／喜／取某神或从某神时填，"
                    "空串＝断语未明言用神五行；wangshuai 取旺极／偏旺／中和／偏弱／衰极，空串＝断语未明言。"
                    "E148–E151 原书只列四柱无大运；E048 原书四柱缺。AI 录入整理；创始人 2026-12-06 授权默认审定。",
            "charts": charts}
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    n_wx = sum(1 for c in charts if c["yong_wx"])
    n_ws = sum(1 for c in charts if c["wangshuai"])
    print("ok", len(charts), "charts；用神五行已标", n_wx, "；旺衰档已标", n_ws, "→", sys.argv[2])


if __name__ == "__main__":
    main()
