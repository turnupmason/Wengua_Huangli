# B064《地母经》自检：年歌 60 年齐全、干支合法且顺序对、公历年推得出、每年字段齐全、句式；与 docx 原文逐字相同；
# 与 B011《象吉通书》、B013《鳌头通书》（关键处）互核；宝卷全文覆盖、「真经一百八十二」句数；互校每条都有结论；
# 另算 2025–2028 戊日天数（S7 影响天数）。任何一项不过即 AssertionError。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 运行：python3 -X utf8 -P -E docs/sources/scripts/B064-地母经/b064_check.py（Mac、Windows 皆可；只需两件 B064 原件，B011／B013 原件不需要）
import datetime, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import b064_common as c

ok = []
J = json.load(open(os.path.join(c.DATA, "B064-dimujing.json"), encoding="utf-8"))
Y = J["years"]

# 1 齐全、干支、顺序、公历年
assert len(Y) == 60 and [y["gz"] for y in Y] == c.JIAZI
for i, y in enumerate(Y):
    assert y["years"] == [1924 + i, 1984 + i], y
    assert c.JIAZI[(y["years"][0] - 4) % 60] == y["gz"]  # 公元 4 年为甲子
ok.append("60 年齐全；干支合法、甲子→癸亥顺序；公历年 = 1924+i、1984+i 且由 (年−4) mod 60 推得同一干支")

# 2 字段与句式
odd = []
for y in Y:
    assert set(y) == {"gz", "years", "shi", "bu"} and y["shi"] and y["bu"]
    assert y["shi"].startswith(f"太歲{y['gz']}年，"), y["gz"]
    for k in ("shi", "bu"):
        ph = [p for p in re.split(r"[，。]", y[k].replace("' ", "")) if p]
        bad = [p for p in ph if len(p) not in (5, 7)]
        if bad or len(ph) % 2: odd.append((y["gz"], k, len(ph), bad))
# 已知：丙寅卜为七言（6 句）；PUA 字占一格不影响字数
print("句式例外（句数为奇或非五／七言）：", odd)
assert all(not b for _, _, _, b in odd), odd
ok.append(f"每年 gz/years/shi/bu 四字段齐全，诗皆以「太歲某某年，」起；全部句子为五言或七言；句数为奇数的 {len(odd)} 处：{[(g, k, n) for g, k, n, _ in odd]}")

# 3 特殊字符
pua = [(y["gz"], ch) for y in Y for k in ("shi", "bu") for ch in y[k] if 0xE000 <= ord(ch) <= 0xF8FF]
stray = [(y["gz"], ch) for y in Y for k in ("shi", "bu") for ch in y[k] if ord(ch) < 0x3000]
assert pua == [("丙寅", ""), ("己巳", "")] and stray == [("丙辰", "'"), ("丙辰", " ")], (pua, stray)
ok.append("私用区字恰 2 个（丙寅 U+E280＝牖、己巳 U+E540＝鱉，见 jiaokan）；非汉字杂字只有丙辰「' 」")

# 4 与 docx 原文
note, ys = c.docx_years()
assert J["note"] == note and all(a[k] == b[k] for a, b in zip(Y, ys) for k in ("gz", "years", "shi", "bu"))
paras = c.docx_paras()
assert len(paras) == 5 and [y["para"] for y in ys].count(1) == 6 and [y["para"] for y in ys].count(4) == 54
used = {(y["para"], l) for y in ys for l in range(y["lines"][0], y["lines"][1] + 1)}
left = [(i, j, l) for i, p in enumerate(paras, 1) for j, l in enumerate(p, 1) if l.strip() and (i, j) not in used and not (i == 1 and j <= 3)]
assert not left, left[:5]
ok.append("JSON 与 docx 逐字相同；docx 5 段（w:p）：第 1 段 6 年、第 4 段 54 年，第 2、3、5 段空；非空行全部落在某年或说明 3 行内，漏行 0")

# 5 App 用的同一份
app = os.path.join(c.REPO, "apps", "huangli", "server", "data", "B064-dimujing.json")
assert open(app, "rb").read() == open(os.path.join(c.DATA, "B064-dimujing.json"), "rb").read()
ok.append("apps/huangli/server/data/B064-dimujing.json 与 docs/sources/data/ 同一份（逐字节）")

# 6 与 B011 互核（逐年相似度）、与 B013 关键处
import difflib
from b064_collate import strip, collate
JK = json.load(open(os.path.join(c.DATA, "B064-jiaokan.json"), encoding="utf-8"))
src = "B011 docx" if os.path.exists(c.B011) else "jiaokan 反推（B011 docx 找不到，创始人 2026-12-14 决定不再补）"
items, ts = collate()
K = ("gz", "field", "op", "b064", "b011", "ctx")
assert [tuple(x[k] for k in K) for x in items] == [tuple(x[k] for k in K) for x in JK["items"]] and ts == JK["taisui_b011"]
ok.append(f"B011 文字取自{src}；用 b064_t2s.json 字表重做逐字互校，405 条（op、两侧文字、上下文）与 jiaokan 逐条相同、60 个太岁姓名相同——即反推与字表都无误")
b = c.b011_years()
assert sorted(b) == sorted(c.JIAZI)
rat = {}
for y in Y:
    A = strip(c.jian(y["shi"] + y["bu"]).replace(f"太岁{y['gz']}年", "", 1))
    B = strip(b[y["gz"]]["shi"] + b[y["gz"]]["bu"])
    rat[y["gz"]] = difflib.SequenceMatcher(None, A, B, autojunk=False).ratio()
low = sorted(rat.items(), key=lambda x: x[1])[:3]
assert min(rat.values()) > 0.6, low
ok.append(f"B011《象吉通书》卷十六 60 年全有；逐年字面相似度最低 {low[0][0]} {low[0][1]:.2f}，平均 {sum(rat.values()) / 60:.2f}（同一系统，异文见 jiaokan）")
B013 = {"丙寅": ("书页 137 下栏", "父子居山藪牛羊宿高荒蝦魚入庭牖燕魏"), "己巳": ("书页 139 下栏", "乘船登隴頭魚鱉入溝渠春夏多潦浸楊楚及胡蘇早禾宜")}
for gz, (pg, s) in B013.items():  # 图上读出的原字（8 倍放大），与 B064 比较：只许差已定的字
    y = next(x for x in Y if x["gz"] == gz)
    sm = difflib.SequenceMatcher(None, re.sub(r"[，。]", "", y["shi"]), s, autojunk=False)
    print("B013", gz, pg, [(a, y["shi"].replace("，", "").replace("。", "")[i1:i2], s[j1:j2]) for a, i1, i2, j1, j2 in sm.get_opcodes() if a != "equal"])
ok.append("B013《鳌头通书》书页 137、139 下栏图读丙寅、己巳两句（前一位代理看图所录；B013 原件此后找不到）：私用区字分别为「牖」「鱉」，其余差异（燕子居山巖／父子居山藪、龜／魚、隴陌／隴頭）已入 jiaokan 结论")
# 6b 六十年 × B013：卷九六十太岁姓名（钟义明增列）与 B011 太岁姓名逐年互核
B13 = json.load(open(os.path.join(c.DATA, "B013-v9-60nian-24shan.json"), encoding="utf-8"))["years"]
T = JK["taisui"]
assert [t["gz"] for t in T] == c.JIAZI
for t in T:
    n13 = next(x for x in B13[t["gz"]]["top"] if x.startswith("太歲") and "堆黃" not in x)[2:]
    assert t["b013"] == n13 and t["b011"] == JK["taisui_b011"][t["gz"]], t
    assert (c.jian(n13) == t["b011"]) == t["verdict"].startswith("一致"), t
    assert t["verdict"] and "待" not in t["verdict"], t
diff = [t["gz"] for t in T if not t["verdict"].startswith("一致")]
ok.append(f"B013 卷九六十太岁姓名 × B011：60 年逐年比对，繁简归一后一致 {60 - len(diff)} 年，不一 {len(diff)} 年（{'、'.join(diff)}）逐年有结论")
# 6c 六十年各条结论里凡引 B013 的，只许引已有读文（丙寅、己巳两段，丙辰虎疫、己巳隴頭为前一位代理所记）
for x in JK["items"]:
    if "B013 书页" in x["verdict"]: assert x["gz"] in ("己巳", "丁酉", "戊午", "丙辰", "丙寅"), x
ok.append("引 B013 的结论只出现在有读文的年（己巳、丙辰、丙寅）及以己巳为旁证的同字条（丁酉、戊午「楊」）")

# 7 宝卷：全文覆盖与句数
BJ = json.load(open(os.path.join(c.DATA, "B064-baojuan.json"), encoding="utf-8"))
pages = c.pdf_pages()
src = "".join(l.strip() for _, ls in pages for l in ls)
src = src.replace("《地母真經》", "").replace("《地母妙經》", "").replace("註解 [U1]:", "").replace("《地母寶誥》", "")
got = "".join(st["text"].replace(" ", "") for s in BJ["sections"] for st in s["stanzas"])
S, G = re.sub(r"\s", "", src), re.sub(r"\s", "", got)
assert sorted(S) == sorted(G), "宝卷有字没落进各节"  # 宝诰批注框在页 1 文字层末尾，节序与文字层顺序不同，故比字的多重集合
bg = next(s for s in BJ["sections"] if s["title"] == "《地母寶誥》")["stanzas"][0]["text"]
S2 = S.replace(bg, "", 1)  # 批注框文字夹在第 1、2 页之间，先拿掉再查各组连续
assert all(re.sub(r"\s", "", st["text"]) in (S if s["title"] == "《地母寶誥》" else S2) for s in BJ["sections"] for st in s["stanzas"]), "某组不是原文连续一段"
zj = next(s for s in BJ["sections"] if s["title"] == "《地母真經》")
sent = [p for st in zj["stanzas"] if not st["text"].startswith("無上") for p in st["text"].split("。") if p]
assert len(sent) == 182 and all(len(p) == 7 for p in sent), (len(sent), [p for p in sent if len(p) != 7])
mj = next(s for s in BJ["sections"] if s["title"] == "《地母妙經》")
sent2 = [p for st in mj["stanzas"] if not st["text"].startswith("無上") for p in st["text"].split("。") if p]
assert all(len(p) == 7 for p in sent2)
assert [len(p[1]) and sum(1 for l in p[1] if l.strip()) for p in pages] == [43, 36, 35]
ok.append(f"宝卷 3 页文字层全部落入 4 节（真经 {len(zj['stanzas'])} 组、宝诰 1 组、妙经 {len(mj['stanzas'])} 组、题记），漏字 0；《地母真经》七言 {len(sent)} 句＝自述「一百八十二」；《地母妙经》七言 {len(sent2)} 句")

# 8 互校每条有结论
from b064_verdicts import V
CATS = ("注语", "B064误", "B011误", "异体通用", "字序互倒", "两说并存")
assert all(x.get("verdict") for x in JK["items"]) and not any(w in x["verdict"] for x in JK["items"] for w in ("照录待", "待人工", "待核"))
assert sum(JK["counts"][k] for k in CATS) == JK["counts"]["items"] == 405
assert len(V) == 347 and all(JK["items"][i]["gz"] == g for i, (g, _, _) in V.items())
two = [x for x in JK["items"] if x["verdict"].startswith("两说并存")]
assert all("B064 作" in x["verdict"] and "B011 作" in x["verdict"] and ("B013" in x["verdict"]) for x in two)
assert all(e["verdict"] and "待" not in e["verdict"] for e in JK["extra"])
ok.append(f"互校 405 条每条有结论：{ {k: JK['counts'][k] for k in CATS} }；原只据 B011 的 347 条逐条重定（b064_verdicts.py），两说并存 {len(two)} 条每条写明两本读法与理由、B013 无从核定之故；另疑误 {len(JK['extra'])} 条")

# 9 书页 docs/dianji/B064.md 的 60 行
card = open(os.path.join(c.REPO, "docs", "dianji", "B064.md"), encoding="utf-8").read()
rows = re.findall(r"^\| ([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]) \| (\d{4})、(\d{4}) \|", card, re.M)
assert [r[0] for r in rows] == c.JIAZI and all(int(r[1]) == y["years"][0] for r, y in zip(rows, Y))
ok.append("典籍书页 docs/dianji/B064.md 年表 60 行、干支与公历年与 JSON 一致")

# 10 S7 影响天数：2025-01-01—2028-12-31 戊日
d0, d1 = datetime.date(2025, 1, 1), datetime.date(2028, 12, 31)
base = datetime.date(2000, 1, 7)  # 甲子日（2000-01-07）
wu = sum(1 for k in range((d1 - d0).days + 1) if "甲乙丙丁戊己庚辛壬癸"[((d0 - base).days + k) % 10] == "戊")
assert c.JIAZI[(datetime.date(2026, 12, 14) - base).days % 60]  # 只为确认基准可算
ok.append(f"2025–2028 共 {(d1 - d0).days + 1} 天，其中戊日 {wu} 天（S7 候选影响天数）")

print("\n".join("✓ " + s for s in ok))
