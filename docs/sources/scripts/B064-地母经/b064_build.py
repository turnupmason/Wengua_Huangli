# B064《地母经》构建：从两件原文件重出机读数据与人读版。
#   1. 年歌：docx 逐段逐行切出六十年，与 docs/sources/data/B064-dimujing.json 逐字比对（不改 JSON，App 在用同一份），写同名 .txt
#   2. 宝卷：pdf 文字层（NFKC 归一）切成《地母真经》《地母宝诰》《地母妙经》＋题记，写 B064-baojuan.json/.txt
#   3. 互校：年歌 × B011《象吉通书》卷十六「地母经占」逐字异文＋逐条结论，写 B064-jiaokan.json/.txt
#   4. 打印覆盖表（docx 逐段逐行、pdf 逐页逐组）供盘点 books/B064.md 第二节
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 运行：python3 -X utf8 -P -E docs/sources/scripts/B064-地母经/b064_build.py（Mac、Windows 皆可；B011 docx 不在时由 jiaokan 反推，见 b064_common.b011_from_jiaokan）
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import b064_common as c
from b064_collate import collate
from b064_verdicts import V

STAMP = "AI 录入整理；创始人 2026-12-06 授权默认审定"
PUA = {"": "牖", "": "鱉"}  # docx 里两个私用区字；据 B011 卷十六、B013 书页 137／139 认定（见 jiaokan）

# ---------------------------------------------------------------- 1 年歌
note, ys = c.docx_years()
J = json.load(open(os.path.join(c.DATA, "B064-dimujing.json"), encoding="utf-8"))
assert J["note"] == note, "说明段与 docx 不合"
assert len(J["years"]) == len(ys) == 60
for a, b in zip(J["years"], ys):
    for k in ("gz", "years", "shi", "bu"):
        assert a[k] == b[k], (a["gz"], k, a[k], b[k])
print("年歌：JSON 与 docx 逐字相同（60 年 × gz/years/shi/bu，另说明段）")


def show(s):
    for k, v in PUA.items(): s = s.replace(k, f"〔私用区字，当作「{v}」〕")
    return s


L = ["# B064《太岁地母经》六十年诗卜（繁体照录，人读版）",
     f"# {STAMP}；机读版 B064-dimujing.json；生成脚本 docs/sources/scripts/B064-地母经/b064_build.py",
     "# 底本：创始人交付「万年历地母经.docx」（电子转录本），docx 第 1 段（嵌套表格）甲子—己巳、第 4 段庚午—癸亥；〔〕内为整理注，异文与结论见 B064-jiaokan.txt",
     "", "说明：" + note, ""]
for y in J["years"]:
    d = next(x for x in ys if x["gz"] == y["gz"])
    L += [f"## {y['gz']}（{y['years'][0]}、{y['years'][1]}；docx 第 {d['para']} 段第 {d['lines'][0]}–{d['lines'][1]} 行）",
          "  诗曰：" + show(y["shi"]), "  卜曰：" + show(y["bu"]), ""]
open(os.path.join(c.DATA, "B064-dimujing.txt"), "w", encoding="utf-8").write("\n".join(L))

# ---------------------------------------------------------------- 2 宝卷
secs = c.pdf_sections()
POINTS = [  # 可表化的要点：页、原句、类别（逐条对 pdf 图核过）
    (1, "地母本是戊己土", "地母属性"),
    (2, "地母十月十八生", "圣诞"), (3, "十月十八午時生", "圣诞"), (3, "地母聖誕方方成", "圣诞"),
    (2, "家家誦念地母經。香燈供果排齊整。做會誦經申表文", "供奉"),
    (2, "男女忌戊敬地母", "戊忌"), (2, "處處立壇把戊忌", "戊忌"), (2, "方方立壇把戊忌", "戊忌"),
    (3, "每月三戊要虔誠", "戊忌"), (3, "諸凡日期都無忌。三十六戊要忌全", "戊忌"),
    (3, "六盞明燈五柱香。黃錢白紙茶水清", "供奉"), (3, "男女立壇把戊忌。立壇忌戊講分明", "戊忌"),
    (3, "黃臘寶燭常供獻", "供奉"), (3, "心記口念七次誦", "诵法"), (3, "終朝每日常時念", "诵法"),
    (2, "真經一百八十二。句句說的是真言", "经文自述"),
    (2, "壽活十二萬年載。九千六百刻時辰", "地母寿数"),
    (2, "無上虛空地母玄化養生保命慈尊大慈尊。(三稱十叩)", "宝号礼数"),
    (3, "無上虛空地母玄化養身保命慈尊大慈尊(廿四叩)", "宝号礼数"),
    (3, "辰戍丑未易改成", "原书疑误：戍当作戌"),
]
full = {p: "".join(l) for p, l in c.pdf_pages()}
pts = []
for p, q, k in POINTS:
    assert q.replace("。", "") in full[p].replace("。", "").replace(" ", "").replace("\n", ""), (p, q)
    pts.append({"page": p, "text": q, "kind": k})
BJ = {"source": "B064 宝卷《地母真经》（创始人交付「地母经.pdf」，3 页，有文字层；题记「九天道場普照提供」；PDF 元数据 Acrobat PDFMaker 7.0 for Word，2010-02-08）",
      "note": f"{STAMP}。文字取 pdf 文字层并做 NFKC 归一（文字层用了 243 个 CJK 兼容表意字），逐页对 150dpi 全页图与 2.6 倍裁图核过；一组＝原书四句一行的一段。《地母宝诰》赞文在原 Word 批注框里（PDF 第 1 页右栏）。",
      "sections": secs, "points": pts}
json.dump(BJ, open(os.path.join(c.DATA, "B064-baojuan.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
L = ["# B064 宝卷《地母真经》《地母宝诰》《地母妙经》（繁体照录，人读版）",
     f"# {STAMP}；机读版 B064-baojuan.json；生成脚本 docs/sources/scripts/B064-地母经/b064_build.py", ""]
for s in secs:
    L.append(f"## {s['title']}（{s['kind']}，PDF 第 {s['page']} 页起，{len(s['stanzas'])} 组）")
    L += [f"  [p{st['page']}] {st['text']}" for st in s["stanzas"]]
    L.append("")
L.append("## 要点（可表化）")
L += [f"  [p{x['page']}] {x['kind']}：{x['text']}" for x in pts]
open(os.path.join(c.DATA, "B064-baojuan.txt"), "w", encoding="utf-8").write("\n".join(L))

# ---------------------------------------------------------------- 3 互校
items, taisui = collate()
B064_WRONG = {  # (年, B064 异文片段[简体]) → 结论：B064 转录误，据他书改读
    ("丙寅", ""): "据 B011 卷十六「虾鱼入庭牖」、B013 书页 137 下栏「蝦魚入庭牖」改作「牖」（与走、厚押韵）；docx 为私用区字，非缺文",
    ("己巳", ""): "据 B011 卷十六「龟鳖入沟渠」、B013 书页 139 下栏「魚鱉入溝渠」改作「鱉」；docx 为私用区字。上一字 B064、B011 作「龜」，B013 作「魚」，两说并存",
    ("丙寅", "燕"): "据 B011、B013 书页 137「父子居山藪」改作「父」（下句同改「藪」）",
    ("丙寅", "岩"): "据 B011、B013 书页 137 改作「藪」",
    ("丁卯", "米"): "据 B011「犹未得时丰」改作「未」（形近误）",
    ("乙亥", "忧"): "据 B011「九夏甘泉竭」改作「夏」（与下句「三秋」相对）",
    ("乙亥", "帛入"): "「入」据 B011「丝绵人皆贵」改作「人」；「帛／绵」两说并存",
    ("甲戌", "篙"): "据 B011「篷蒿」改作「蒿」（「篷」通「蓬」，即蓬蒿）",
    ("庚辰", "畿"): "据 B011「六畜尽遭伤」改作「畜」（形近误）",
    ("甲辰", "弃"): "据 B011「桑叶末后贵」改作「葉」（「棄」「葉」形近）",
    ("甲寅", "兵初"): "「兵」文义不通，B011 作「价人高」；读作「五谷价初高」（「兵」疑「價」之误），B011「人」字不取",
}
B011_WRONG = {  # B011 现代排印本误字，B064 不改
    "室", "僚", "兰", "虐", "束", "辕", "庸", "速", "商于楚", "旧", "弱", "蓝相对", "开秋秋", "回是淮麻也",
}
for x in items:
    k = (x["gz"], x["b064"])
    if k in B064_WRONG: x["verdict"] = "B064 误：" + B064_WRONG[k]
    elif x["kind"] == "注语" or ("也" in x["b011"] and x["op"] != "delete"): x["verdict"] = "B011 小注（解隐语），不是异文；收入知识库隐语表"; x["kind"] = "注语"
    elif x["b011"] in B011_WRONG: x["verdict"] = "B011 排印误（形近或衍脱），B064 不改"
    elif x["gz"] == "己亥" and len(x["b064"]) > 10: x["verdict"] = "B011 脱「稼穑不值钱，仓囤缺粮米」等四句并丢「地母曰」，B064 不改"
    elif x["gz"] == "丁巳" and x["field"] == "bu" and len(x["b064"]) > 6: x["verdict"] = "B011 脱「蚕娘虽哭叶，还得秤头丝」，B064 不改"
    else: x["verdict"] = None  # 由 b064_verdicts.V 逐条给结论
# 2026-12-14 重定：原先只据 B011 记「两说并存」的 347 条，逐条按 b064_verdicts.V 定（依据见该文件页首）
B013_NO = "B013 无从核定（所需底本找不到，创始人 2026-12-14 决定不再补；看过的见 note）"
q = lambda t: f"「{t}」" if t else "（无）"
for i, x in enumerate(items):
    if i not in V:
        assert x["verdict"], (i, x)
        continue
    gz, cat, why = V[i]
    assert gz == x["gz"] and x["verdict"] is None, (i, x)
    ab = f"B064 作{q(x['b064'])}，B011 作{q(x['b011'])}"
    x["verdict"] = {"两说": f"两说并存：{ab}；{why}；{B013_NO}",
                    "B064误": f"B064 误：{ab}；{why}",
                    "B011误": f"B011 排印误：{ab}；{why}；B064 不改",
                    "异体": f"异体通用：{ab}；{why}；不算异文，底本照录",
                    "倒文": f"字序互倒：{ab}；{why}",
                    "注语": f"B011 小注：{why}；不是异文"}[cat]
    if cat == "注语": x["kind"] = "注语"
# B011 太岁姓名 × B013 卷九「六十年太岁二十四山立成」各年上栏首行「太歲某某」（钟义明增列，data/B013-v9-60nian-24shan.json）。
# B064 本书不列太岁姓名；两本都是今人排印或增列，无原刻可凭，不一致的一律两说并存，只把一本明显衍讹的标出。
TAISUI = {
    "甲子": "两说并存：「辨」「赤」", "乙丑": "两说并存：「材」「泰」", "己巳": "两说并存：「燥」「燦」形近",
    "辛未": "B011 衍「王」（姓李名素，B011 作「李王素」三字，与它年两字名不合）；从 B013「李素」",
    "癸酉": "两说并存：「志」「忠」形近", "庚辰": "两说并存：「童」「董」形近", "壬午": "两说并存：「陆」「路」音近",
    "癸未": "两说并存：「仁」「明」", "丙戌": "两说并存：姓「白」「向」形近", "戊子": "两说并存：「镗」「班」",
    "己丑": "两说并存：B011 作「佑」，B013 末字看不清（录入时注「似儘」）", "癸巳": "两说并存：「贾」「舜」",
    "甲辰": "两说并存：B011「季诚」、B013「李成」，季李形近、诚成音近", "丙午": "两说并存：「佑」「祈」形近",
    "己酉": "两说并存：「实」「寅」形近（實／寅）", "庚戌": "两说并存：「秒」「秋」形近", "辛亥": "两说并存：「铿」「堅」音近",
    "癸丑": "两说并存：「专」「薄」", "戊午": "两说并存：B011「黎卿」、B013「姚黎」，姓名一倒一异",
    "己未": "两说并存：「倘」「悦」", "壬戌": "两说并存：「克」「氾」",
}
B013Y = json.load(open(os.path.join(c.DATA, "B013-v9-60nian-24shan.json"), encoding="utf-8"))["years"]
taisui_x = []
for g in c.JIAZI:
    n13 = next(t for t in B013Y[g]["top"] if t.startswith("太歲") and "堆黃" not in t)[2:]
    same = c.jian(n13) == taisui[g]
    assert same != (g in TAISUI), (g, taisui[g], n13)
    taisui_x.append({"gz": g, "b011": taisui[g], "b013": n13, "verdict": "一致（繁简之别）" if same else TAISUI[g]})

EXTRA = [  # 互校之外的疑误（本书自查与宝卷）
    {"where": "年歌·己巳 诗", "text": "楊楚及胡蘇", "verdict": "三方同作「胡蘇」（B064、B011 卷十六、B013 书页 139 读文），疑指湖州、苏州（作「湖」）只是推测，别无他本，无从核定；底本照录，显示加「疑为湖」注"},
    {"where": "年歌·丙辰 诗", "text": "桑葉樹頭多，' 蠶絲白如雪", "verdict": "「' 」（撇号＋空格）为转录衍文，据 B011「桑叶树头多，蚕丝白如雪」删"},
    {"where": "年歌·己巳 诗", "text": "乘船登隴陌", "verdict": "两说并存：B064、B011 作「陇陌」，B013 书页 139 作「隴頭」；二对一，底本照录"},
    {"where": "年歌·丙辰 诗", "text": "亦兼多癘疫", "verdict": "两说并存：B011 作「虎疫」，前一位代理看 B013 书页 139 图亦记「虎疫」（本次 B013 原件找不到，无图可复核）；B064「癘疫」义亦通（同 jiaokan 丙辰条）"},
    {"where": "年歌·戊辰 卜", "text": "龍頭禾半熟，蛇頭喜得全", "verdict": "两说并存：B011 作「龙尾」（辰年尾、巳年头相接，文义较顺）；B013 戊辰条无读文，无从核定（所需底本找不到，创始人 2026-12-14 决定不再补）"},
    {"where": "宝卷·妙经 p3", "text": "辰戍丑未易改成", "verdict": "图亦作「戍」（8 倍放大核过）；四季土当作「辰戌丑未」，据通例改读「戌」"},
    {"where": "宝卷·真经 p2 与 妙经 p3", "text": "養生保命／養身保命", "verdict": "本书前后自相出入，两说并存（宝号三称十叩作「養生」，廿四叩作「養身」）"},
    {"where": "宝卷·真经 p2", "text": "真經一百八十二", "verdict": "核得《地母真经》七言句：30 组×6 句＋末组 2 句＝182 句（不计宝号），与自述相合（b064_check.py 断言）"},
    {"where": "宝卷·真经 p2", "text": "地母敕封蓮花增", "verdict": "「增」疑「層」或「臺」，无他本可校，无从核定（只此一本，已看 pdf 图）"},
    {"where": "宝卷文字层", "text": "CJK 兼容表意字 243 个", "verdict": "非原文错字：Word 字体导出所致，NFKC 归一后与图一致"},
]
PREFIX = {"注语": ("B011 小注",), "B064误": ("B064 误",), "B011误": ("B011 排印误", "B011 脱"), "异体通用": ("异体通用",),
          "字序互倒": ("字序互倒",), "两说并存": ("两说并存",)}
JK = {"source": "B064 年歌（万年历地母经.docx）× B011《象吉通书》下册卷十六「地母经占」（陈明注，中医古籍出版社 2010，docx 文字，2026-12-14 在 Windows 上逐字互校）；第三方 B013《鳌头通书大全》（武陵本）书页 135–145 下栏",
      "note": f"{STAMP}。B064 片段转简体（b064_t2s.json 逐字表，与原 Windows 字表在本书用字上一致，check 断言）、去标点后按字对齐；op：replace 改字／insert B011 多出／delete B011 缺。B011 正文前附太岁姓名，「地母曰」即 B064「卜曰」。"
              "【B013 第三方】B013 武陵本 PDF 与 B011 下册 docx 原件此后都找不到（创始人 2026-12-14：「找不到」，不再补）；B011 一侧文字由本文件反推（b064_common.b011_from_jiaokan），互校可复现。"
              "凡结论写「B013 无从核定」的，已看过：仓库内 B013 只有书页 137 丙寅、139 己巳两段看图读文（b064_check.py 第 6 项）与前一位代理记下的丙辰「虎疫」、己巳「隴頭」；"
              "data/B013-v3-suishi.json（书页 133–145 上栏岁时杂占，地母经「未另錄全文」）；knowledge/zeri/B013/part2 书页 135–145 行（地母经「未逐字对校」）；"
              "data/B013-v9-60nian-24shan.json（卷九六十太岁姓名，用于下面 taisui 互核）；另查过 claude/r14-merge 分支 B011 康熙本数据，只有卷一至七，卷十六「地母經占太歲姓名」只见于总目录（data/B011-kx-j07-mulu），无正文。"
              "2026-12-14 起 347 条原「两说并存」逐条重定（依据：本书他处、B011 他处、押韵、句数、形近、文义；见 scripts/B064-地母经/b064_verdicts.py）。",
      "counts": {"items": len(items), **{k: sum(1 for x in items if x["verdict"].startswith(p)) for k, p in PREFIX.items()}, "其他疑误": len(EXTRA),
                 "太岁姓名不一": sum(1 for t in taisui_x if not t["verdict"].startswith("一致"))},
      "taisui_b011": taisui, "taisui": taisui_x, "items": items, "extra": EXTRA}
assert sum(JK["counts"][k] for k in PREFIX) == len(items), JK["counts"]
json.dump(JK, open(os.path.join(c.DATA, "B064-jiaokan.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
L = ["# B064 年歌 × B011《象吉通书》地母经占 逐字互校（人读版）",
     f"# {STAMP}；机读版 B064-jiaokan.json；生成脚本 docs/sources/scripts/B064-地母经/b064_build.py",
     f"# 计数：{json.dumps(JK['counts'], ensure_ascii=False)}", ""]
for x in items:
    L.append(f"{x['gz']}·{x['field']}　{x['ctx'].replace(chr(0xe280), '□').replace(chr(0xe540), '□')}　B064「{show(x['b064'])}」／B011「{x['b011']}」→ {x['verdict']}")
L += ["", "## 互校之外的疑误"] + [f"{e['where']}　「{e['text']}」→ {e['verdict']}" for e in EXTRA]
L += ["", "## 太岁姓名：B011 卷十六 × B013 卷九（钟义明增列）"] + [f"{t['gz']}　B011「{t['b011']}」／B013「{t['b013']}」→ {t['verdict']}" for t in taisui_x]
L += ["", "## 说明", JK["note"]]
open(os.path.join(c.DATA, "B064-jiaokan.txt"), "w", encoding="utf-8").write("\n".join(L))
print("互校：", JK["counts"])

# ---------------------------------------------------------------- 4 覆盖表
paras = c.docx_paras()
print("\n| docx 段 | 行数 | 非空行 | 内容 |")
for i, p in enumerate(paras, 1):
    inside = [y["gz"] for y in ys if y["para"] == i]
    what = (f"说明 3 行＋{inside[0]}—{inside[-1]} {len(inside)} 年" if i == 1 else f"{inside[0]}—{inside[-1]} {len(inside)} 年") if inside else "空段（表格间隔或节末）"
    print(f"| {i} | {len(p)} | {sum(1 for l in p if l.strip())} | {what} |")
print("\n| PDF 页 | 文字层行 | 字数（NFKC） | 组数 | 内容 |")
for pno, lines in c.pdf_pages():
    g = [(s["title"], sum(1 for st in s["stanzas"] if st["page"] == pno)) for s in secs]
    print(f"| {pno} | {sum(1 for l in lines if l.strip())} | {sum(len(l.strip()) for l in lines)} | {sum(n for _, n in g)} | {'、'.join(f'{t}{n}' for t, n in g if n)} |")
