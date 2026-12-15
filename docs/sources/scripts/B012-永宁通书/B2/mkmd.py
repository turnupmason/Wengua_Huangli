import os
import json, re
DATA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '..')) + '/docs/sources/data'
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '..')) + '/docs/knowledge/zeri/B012-永宁通书-地集一下.md'
KEYS = ["taisui-dizhi-ji","taisui-tiangan-xiong","taisui-dizhi-xiong","yuejia-ji","yuejia-xiong","rijia-ji","rijia-xiong"]
F = {k: json.load(open(f"{DATA}/B012-dj1b-{k}.json", encoding="utf8")) for k in KEYS}
SEC = {k: n for n, k in zip("一二三四五六七", KEYS)}
TITLE = {k: F[k]["tables"][0]["title"].split("（")[0] for k in KEYS}
zhu = json.load(open(f"{DATA}/B012-dj1a-shensha-zhu.json", encoding="utf8"))
ZHU = []
for t in zhu["tables"]:
    for r in t["rows"]:
        ZHU.append((t["title"], [p for p in re.split("[、]", r["name"])], r["cells"][0], r["cells"][1]))
ALIAS = {"长星":["长短星"],"短星":["长短星"],"大空亡":["大小空亡"],"小空亡":["大小空亡"],"赤口日":["赤口"],"伏断日":["伏断"],
 "土忌跌扑":["土忌","跌蹼"],"天休废":["大休废"],"灭门月火":["灭门","月火"],"流财划削":["流财","划削"],"天牢破败":["天牢","破败"],
 "狭败":["殃败卧尸"],"卧尸":["殃败卧尸"],"披麻煞":["披麻"],"土皇煞":["土皇"],"飞廉火煞":["飞廉","火煞"],"瘟星出入":["瘟星"],
 "丁公忌方":["丁公忌"],"正旁四废":["正傍四废"],"亡赢":["亡嬴"],"土瘟天狗":["土瘟","天狗"],"六不成":["六不成往亡"],"往亡":["六不成往亡"],
 "触水龙":["触水龙入风"],"八风":["触水龙入风"],"天官续世":["天官","续世"],"解辰天医":["解辰","天医"],"天翻地覆":["天翻地覆"],
 "金匮天财天宝":["天财","天宝","金柜"],"天喜进禄":["天喜进禄"],"正转建转":["正转","建转"],"四方耗":["四方耗"],"大小耗":["大小耗"],"敬心":["敬心神在"],"满德":["满德活曜"],"活曜":["满德活曜"]}
def yiji(name, kinds):
    exact, sub = [], []
    want = ALIAS.get(name, [name])
    for tt, parts, yj, pg in ZHU:
        if any(k in tt for k in kinds) and (any(w in parts for w in want) or "、".join(parts) in want):
            exact.append(f"（{yj}）〔书页 {pg}，注作「{'、'.join(parts)}」〕" if name not in parts else f"（{yj}）〔书页 {pg}〕")
    if exact: return "；".join(dict.fromkeys(exact))
    for tt, parts, yj, pg in ZHU:
        if not any(k in tt for k in kinds): continue
        if name in parts: exact.append(f"（{yj}）〔书页 {pg}〕")
        elif any(len(p) >= 2 and p in name for p in parts): sub.append(f"（{yj}）〔书页 {pg} {'、'.join(parts)}〕")
    return "；".join(exact or sub) or "（本书书页 131–144 注未单列）"
L = []
A = L.append
A("# B012《永宁通书》地集一卷（后半，书页 168–205）· 整理\n")
A("> 来源：创始人交付 `永宁通书 现代版.docx`（团结出版社，王维德著、李非白话注评；sha256 见 [B012.md](../../sources/books/B012.md)），图 d097–d115。本段石印本 PDF 没有，docx 是唯一来源，逐格录入。")
A("> AI 录入整理；创始人 2026-12-06 授权默认审定。2026-12-14 Claude 每页裁成 4–6 块放大 4–5 倍逐格看，疑难格再放大 6–12 倍。")
A("> 版权：本段全是古文原表（王维德原书，公有领域），全收；本段没有〔简释〕。逐格的表在 `docs/sources/data/B012-dj1b-*.json`（每页一表），本文写读法、全部神煞名、日家两表全文、择日相关与疑误。")
A("> 各神煞的所宜所忌在前半段书页 131–144（年家、月家、日家吉凶神注），见 [B012-永宁通书-地集一上.md](B012-永宁通书-地集一上.md) 与 `B012-dj1a-shensha-zhu.json`；本文「择日相关」一节把注文与本段日表对上。\n")
A("## 〇、逐页覆盖表\n")
A("| 书页 | 图 | 内容 | 状态 | 录到哪里 |\n|---|---|---|---|---|")
pages = {}
for k in KEYS:
    for i, tb in enumerate(F[k]["tables"]):
        p = tb["pages"][0]
        head = (TITLE[k] + "：") if i == 0 else ""
        names = [r["name"] for r in tb["rows"]]
        cont = head + "、".join(names) if len(names) <= 14 else head + "、".join(names[:6]) + f"……{names[-1]}（共 {len(names)} 行）"
        pages[p] = f"| {p} | {tb['images'][0]} | {cont} | 已录（字小已放大） | §{SEC[k]}；`B012-dj1b-{k}.json`「{tb['title']}」 |"
assert sorted(pages) == list(range(168, 206))
for p in sorted(pages): A(pages[p])
A(f"\n范围内 38 页，漏页 0，空白页 0。七张表共 {sum(len(tb['rows']) for k in KEYS for tb in F[k]['tables'])} 行神煞（行数按 json，分年起例的一年算一行）。\n")
READ = {
 "taisui-dizhi-ji": "按太岁地支查：先找当年年支所在一列，往下读每个吉神这一年落在哪一方（二十四山或八卦）。多数行十二年依序移一山（如玉皇、金轮、水轮），或按三合四年一周（如大吉进田、青龙迎财），或按四正四隅三年一周（如天权国贵、太乙）；看到不合周期的格，先照本行周期核，见疑误。用法：修方、造葬时取这些吉神到山到向以制煞（注见书页 131–132）。",
 "taisui-tiangan-xiong": "按太岁天干查：找当年年干一列，往下读每个凶神所临的山或卦。大多五年一周（甲与己同、乙与庚同……），可用来核对。用法：坐山、修方避这些方（注见书页 133–136）。",
 "taisui-dizhi-xiong": "原表左上角题「横推是岁支，直下是凶方」。找当年年支一列，往下读每个凶神所在方位。年三煞、天官符、地官符、大将军、黄幡、豹尾、吊客、丧门、白虎、五鬼、病符、死符、岁刑、力士、飞廉等与《协纪辨方书》年表（B007-nianbiao.txt）逐格相同；巡山罗睺另成一说。用法：动土、修方、造葬避方。",
 "yuejia-ji": "按月查，分年起例的先找当年那一组（如活天德到山先看是甲己年还是乙庚年……），再横读正月到十二月，格内为该月此吉神飞到的九宫方位（中、乾、兑、艮、离、坎、坤、震、巽；子午卯酉即坎离震兑）。「十二支罗天进」与凶神表的「罗天退」格中「天」字，原印如此，指该月此星在天、不落九宫。",
 "yuejia-xiong": "按月查，分年起例的先找当年那组（小儿煞分阳年、阴年；升玄血刃、正阴府、大月建、暗刀煞、独刀丙丁煞、隐伏血刃、旁阴府按年干；天地官符、飞天打头火、月游火煞、罗天退按年支），再横读该月凶神所在的方位。暗刀煞所犯一组上下两行合读成一处（犬楼、猪牢、厕堂、牛栏、蚕畜、厨灶、仓库、门厕、羊栈、奴婢、鸡栖），○ 表示该月无。书页 194 的十二禁向、月厌方、流财星、天煞月煞、月刑、月游火血、剑锋、独火、官符、太岁游、帝重、月游刀砧、翎毛大禁向不分年，每月一格。",
 "rijia-ji": "原表左上角题「横推是月，直下是日」。找当月一列，往下读：日子的地支（或天干、干支）与格内相同，即值此吉神。按季排的几行（天赦、催官、母仓、喝散、天贵）每季占三格，读法见下表注。",
 "rijia-xiong": "读法同日家吉神定局。书页 202–205 后半的长星、短星、杨公忌、月忌、龙禁、大小空亡、赤口、四不祥、天休废、天地败、四方耗、天翻地覆、瘟星出入是按农历日数，不看干支。这几行原印两三行竖排挤在一格，错位、缺字最多（排印问题，不是扫描不清），已按周期与他书改正，原印留在 json 的 printed。",
}
for k in KEYS:
    f = F[k]; tb0 = f["tables"][0]
    A(f"## {SEC[k]}、{TITLE[k]}（书页 {tb0['pages'][0]}–{f['tables'][-1]['pages'][0]}）\n")
    A("**表式**：" + tb0["axis"] + "\n")
    A("**读法与用法**：" + READ[k] + "\n")
    if k.startswith("rijia"):
        cols = tb0["columns"]
        A("全文（已改正的格加 *，原印与依据见 json 与疑误；按季排的照原格）：\n")
        A("| 神煞 | 书页 | " + " | ".join(c.replace("月", "") for c in cols) + " |")
        A("|---|---|" + "---|" * len(cols))
        for tb in f["tables"]:
            for r in tb["rows"]:
                pr = r.get("printed", {})
                cells = [c + ("*" if cols[i] in pr else "") for i, c in enumerate(r["cells"])]
                A(f"| {r['name']} | {tb['pages'][0]} | " + " | ".join(cells) + " |")
        A("")
        A("表注（按行）：\n")
        for tb in f["tables"]:
            for r in tb["rows"]:
                if "整行" in r.get("an", {}): A(f"- {r['name']}：{r['an']['整行']}")
        A("")
    else:
        A("各页神煞（全名照原印；逐格见 json）：\n")
        for tb in f["tables"]:
            A(f"- 书页 {tb['pages'][0]}：" + "、".join(r["name"] for r in tb["rows"]))
        notes = [(r["name"], r["an"]["整行"]) for tb in f["tables"] for r in tb["rows"] if "整行" in r.get("an", {})]
        if notes:
            A("\n表注（按行）：\n")
            for n, t in notes: A(f"- {n}：{t}")
        A("")
# ---------- 择日相关 ----------
A("## 八、择日相关（给主代理比对现行规则）\n")
A("与现行软件（`apps/huangli/server/yuxiaji.ts`）先比要点：\n")
A("- **天贼**：本书书页 199 正辰、二酉、三寅、四未、五子、六巳、七戌、八卯、九申、十丑、十一午、十二亥，与现行 TIANZEI（通书排法，1.7.0）逐月相同。旧盘点所记「正辰、二酉、三寅……」确认。")
A("- **短星**：正月「廿一」看清（放大 9 倍），与现行 1.2.0 相同。十一月本书印「廿三」（放大 9 倍看清），现行与《协纪》《剋择讲义》都是廿二：两说并存，不改软件。")
A("- **杨公忌**：二月原印只一「十」字，按逐月退二日与《剋择讲义》改作十一；六月本书只「初三」，现行六月取初二、初三（多一日），供裁决参考。")
A("- **长星**：本书八月只初二、九月只初四；《协纪》《剋择讲义》八月初二初五、九月初三初四。")
A("- **月忌**：每月初五、十四、廿三，与现行相同。**往亡、归忌、月厌、受死、天瘟、荒芜、灭门、土瘟天狗、四废、四穷、阴错阳错**与《协纪》或《剋择讲义》相同。")
A("- **九空、咸池、地贼、天火、地火、天仓、土禁、五虚、天罡、河魁、亡赢、八风**本书另成一说，见疑误；若哪条规则用到这些，按本书会出不同日子。\n")
A("| 名称 | 排法或日表 | 所宜所忌原文 | 书页 | 对应 json 表 |\n|---|---|---|---|---|")
def compact(r, cols):
    if r["name"] in ("四离", "四绝", "月忌") or (r.get("an", {}).get("整行", "").startswith("读法")):
        t = r.get("an", {}).get("整行", "")
        return t.split("。")[0].replace("读法：", "") if t.startswith("读法") else t.replace("原印跨格一句：", "").replace("原印通栏一格：", "")
    if len(set(r["cells"])) == 1: return "每月" + r["cells"][0]
    return "；".join(c + v for c, v in zip(cols, r["cells"]))
for k, kinds in (("rijia-ji", ["日家吉神"]), ("rijia-xiong", ["日家凶神"])):
    for tb in F[k]["tables"]:
        for r in tb["rows"]:
            A(f"| {r['name']} | {compact(r, tb['columns'])} | {yiji(r['name'], kinds)} | {tb['pages'][0]} | `B012-dj1b-{k}.json`「{tb['title']}」 |")
for k, nm in (("taisui-dizhi-xiong", ["年三煞","天官符","地官符","大将军","巡山罗睺","坐山罗睺","飞廉煞","黄幡","豹尾"]), ("taisui-tiangan-xiong", ["正阴府","旁阴府"])):
    for tb in F[k]["tables"]:
        cols = tb["columns"]
        for r in tb["rows"]:
            if r["name"] in nm:
                pl = "；".join(c + v for c, v in zip(cols, r["cells"]))
                A(f"| {r['name']}（年家方位） | {pl} | {yiji(r['name'], ['年家凶神'])} | {tb['pages'][0]} | `B012-dj1b-{k}.json`「{tb['title']}」 |")
A("")
# ---------- 疑误 ----------
A("## 九、疑误\n")
A("| # | 书页 | 原印 | 结论 | 依据 |\n|---|---|---|---|---|")
n = 0
FW = []
def srcs(t):
    s = re.findall(r"B\d{3}[-\w.]*", t)
    return "；".join(dict.fromkeys(s)) or "本行（同页）周期规律"
for k in KEYS:
    for tb in F[k]["tables"]:
        p = tb["pages"][0]
        for r in tb["rows"]:
            for c, v in r.get("printed", {}).items():
                b = r["an"][c]
                if "〔方位互核" in b:   # 方位互核新增各条排在原有各条之后，不动原编号
                    FW.append((b[b.index("〔方位互核") + 6:b.index("〕", b.index("〔方位互核"))], p, f"{r['name']}·{c}「{v}」", b[:b.index("〔方位互核")], "原印放大 3–4 倍核对；" + srcs(b))); continue
                n += 1
                A(f"| {n} | {p} | {r['name']}·{c}「{v}」 | {b} | 原印放大 4–10 倍核对；{srcs(b)} |")
            t = r.get("an", {}).get("整行", "")
            for c, x in re.findall(r"〔方位互核 (FW-\d+)〕([^〔]*)", t):
                FW.append((c, p, f"{r['name']}（整行）", x, "原印放大 3–4 倍核对；" + srcs(x)))
            t = t.split("〔方位互核")[0]
            for kw in ("无从核定（", "两说并存（"):
                if kw in t:
                    i = t.index(kw); j = t.index("）", i)
                    # 括号内可能嵌套「（」，取到配对的「）」
                    depth = 0
                    for j in range(i + len(kw), len(t)):
                        if t[j] == "（": depth += 1
                        elif t[j] == "）":
                            if depth == 0: break
                            depth -= 1
                    n += 1
                    A(f"| {n} | {p} | {r['name']}（整行） | {t[i:j+1]} | {t[:i].rstrip('；，。 ')} |")
                    break
EXTRA = [
 (184, "岁活马到山·乙丁己辛癸巳酉五年（名称）", "据本书书页 184 本组「寅午戌年」「亥卯未年」之例改作「巳酉丑年」（json 名称保留原印，改读写在 an）", "三合分组"),
 (184, "岁活贵人到山·乙巳年（名称）", "据本书书页 184 本组甲戊庚、丙丁、壬癸年分干之例改作「乙己年」（json 名称保留原印）", "巳、己形近"),
 (188, "正阴府临方·午年（名称）", "据本书书页 188 本组甲己、乙庚、丙辛、丁壬、戊癸成对之例改作「辛年」（json 名称保留原印）", "本组排列"),
 (198, "茭龙（名称，字形近「焚」）", "据本书书页 142 日家凶神注改作「茭龙」", "原印放大 10 倍"),
 (199, "流财划削（名称第二行模糊）", "据本书书页 142 日家凶神注改作「流财」「划削」", "原印放大 10 倍"),
]
for p, a, b, c in EXTRA:
    n += 1; A(f"| {n} | {p} | {a} | {b} | {c} |")
for c, p, a, b, d in sorted(FW, key=lambda x: (int(x[0][3:]), x[1])):   # 方位互核（docs/sources/books/B012/fangwei-huhe.md）
    n += 1; A(f"| {n} | {p} | {a}〔{c}〕 | {b} | {d} |")
A(f"\n共 {n} 条。另：原表题书页 188 印作「逐年月家凶神临方之方定局」（衍「临方」或「之方」），照原印作表名。\n")
open(OUT, "w", encoding="utf8").write("\n".join(L) + "\n")
print("md ok", n, len(L))
