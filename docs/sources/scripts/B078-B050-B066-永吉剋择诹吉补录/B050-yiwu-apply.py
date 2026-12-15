# B050《剋择讲义注解》下册原书疑误逐条核定（docs/sources/books/B050/yiwu.md）之后的数据补丁。
# 只改下面列出的格；可重复执行（已改的跳过，旧值新值都不在就报错停下）。2026-12-14，AI 录入整理；创始人 2026-12-06 授权默认审定。
# **未经创始人确认不要跑**：第 A、B 组改动会改变 App 里的提醒文字（影响见 yiwu.md 第五节、B050-yiwu-impact.mjs）。
#
# 用法：python B050-yiwu-apply.py [ROOT]      ROOT 缺省为本仓库根；可先拷一份仓库到别处试跑。
#   A 六十女：改 B050-60nv.txt / B050-60nv-extra.txt，再用 nv2json.py 重生成两份 B050-60nv.json（docs 与 apps/huangli/server）。
#   B 二十四山：改两份 B050-24shan.json（docs 与 apps/huangli/server，改后仍逐字节相同）与 B050-24shan.txt。
#   C 第六至九期：改 B050-q46/q7/q89-build.py 里的字面值，再重跑三个 build（重跑前已核：不改脚本时重跑结果与现有数据除换行外逐字相同），
#     产物统一成 LF，q89 三份再拷到 apps/huangli/server/data。
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
DATA = os.path.join(ROOT, "docs", "sources", "data")
SRV = os.path.join(ROOT, "apps", "huangli", "server", "data")
SCR = os.path.join(ROOT, "docs", "sources", "scripts", "B078-B050-B066-永吉剋择诹吉补录")
NV2JSON = os.path.join(ROOT, "docs", "sources", "scripts", "主会话-B050-B078-B014-B064-B044等", "b6", "nv2json.py")
LOG = []


def sub1(text, old, new, where, count=1):
    """old→new，恰 count 处；已改（new 在、old 不在）则跳过。"""
    if old in text:
        n = text.count(old)
        assert count == 0 or n == count, f"{where}：「{old}」出现 {n} 处，应 {count}"
        LOG.append(f"改 {where}：{old[:40]} → {new[:40]}（{n} 处）")
        return text.replace(old, new)
    assert new in text, f"{where}：旧值新值都不在：{old[:60]}"
    return text


def block_sub(text, head, old, new, where):
    """只在以 head 开头的「## 」块里替换（六十女、二十四山 txt 按块）。"""
    m = re.search(rf"(?ms)^{re.escape(head)}.*?(?=^## |\Z)", text)
    assert m, f"找不到块 {head}"
    b = sub1(m.group(0), old, new, where)
    return text[:m.start()] + b + text[m.end():]


def rw(path, fn, newline="\n"):
    raw = open(path, "rb").read()
    crlf = b"\r\n" in raw
    t = raw.decode("utf-8").replace("\r\n", "\n")
    t2 = fn(t)
    if t2 != t:
        open(path, "w", encoding="utf-8", newline="\r\n" if crlf else newline).write(t2)


# ------------------------------------------------------------------ A 六十女（yiwu.md N06 N20 N21 N24 N29 N30 N53 N61 N62 N65 N68 N70 N71 N73 N74 N75 N76 N77）
NV_TXT = [  # (女, 行内旧串, 新串, 编号)
    ("壬申女", "日 寅 ● 冲母腹 犯红鸾 冲生杀", "日 寅 ● 冲母腹 犯驿马 冲生杀", "N73"),
    ("庚辰女", "日 寅 ◐ 冲命宫 犯天狗 犯驿马", "日 寅 ● 冲命宫 犯天狗 犯驿马", "N74"),
    ("戊申女", "日 巳 ◐ 犯破碎 冲夫宫 犯三刑", "日 巳 ◐ 冲夫宫 犯三刑", "N61"),
    ("甲寅女", "日 申 ○ 冲天嗣 冲母腹 冲命宫", "日 申 ● 冲天嗣 冲母腹 冲命宫", "N68"),
    ("乙卯女", "日 酉 ◐ 犯胎元 冲母腹 冲命宫", "日 酉 ● 犯胎元 冲母腹 冲命宫", "N76"),
    ("丁巳女", "日 酉 ◐ 犯胎元 犯破碎", "日 酉 ◐ 冲胎元 犯破碎", "N70"),
]
NV_SELF = ("仅丁巳女一处不合（见该条存疑）", "丁巳女原印「犯胎元」据同页注作冲胎元后全合（books/B050/yiwu.md N70）")
NV_EXTRA = [
    ("戊辰女", "六神 ○甲七杀 ○乙正官 ○丙偏印 ●丁正印 ○戊比肩 ○己劫财 ●庚食神 ○辛伤官 ●壬偏财 ○癸正财",
     "六神 ●甲七杀 ○乙正官 ●丙偏印 ○丁正印 ○戊比肩 ○己劫财 ○庚食神 ●辛伤官 ○壬偏财 ○癸正财", "N06"),
    ("丁丑女", "注 酉：己酉日真冲胎元神（凶），乙酉日真冲胎元凶", "注 酉：己酉日真冲胎元凶，乙酉日正冲胎元凶", "N21 N75"),
    ("丁丑女", "注 戌：宜取柱中戌三合", "注 戌：宜取柱中午三合", "N20"),
    ("庚辰女", "●戌时：犯红艳并相冲，凶亦勿用", "●戌时：犯红艳并相冲，凶勿用", "N24"),
    ("壬午女", "申进长生，四柱逢一字均可制；乙卯正冲，其余", "申堆长生，四柱逢一字均可制；乙卯正冲凶，其余", "N29 N30"),
    ("丁酉女", "○丑月：绝房杀，逢大利月不忌", "○丑月：绝房杀，此逢利月不忌", "N53"),
    ("己酉女", "丁偏印：己比肩脱 戊劫财脱 壬正财脱", "丁偏印：己比肩脱 戊劫财脱 壬正财合化", "N62"),
    ("庚戌女", "戊偏印：甲偏财制 乙正财制 庚比肩制 辛劫财制", "戊偏印：甲偏财制 乙正财制 庚比肩脱 辛劫财脱", "N65"),
    ("癸亥女", "干：癸堆生 甲堆旺 乙堆禄 巳堆马", "干：癸进生 甲进旺 乙进禄 巳堆马", "N71"),
    ("癸亥女", "●辰时：犯红鸾并埋儿杀大凶", "●申时：犯红艳并埋儿杀大凶", "N77"),
]


def maier(js):
    out = {}
    for w in js["women"]:
        for s in w["shi"]:
            m = re.match(r"^[●◐](.)时：犯埋儿杀大凶，俗忌勿用", s)
            if m: out[w["nv"]] = m.group(1)
    return out


def part_a():
    txt, ext = os.path.join(DATA, "B050-60nv.txt"), os.path.join(DATA, "B050-60nv-extra.txt")
    def fa(t):
        for nv, o, n, k in NV_TXT: t = block_sub(t, f"## {nv}", o, n, f"60nv.txt {nv} {k}")
        return sub1(t, *NV_SELF, "60nv.txt 自检句")
    def fb(t):
        for nv, o, n, k in NV_EXTRA: t = block_sub(t, f"## {nv}", o, n, f"60nv-extra.txt {nv} {k}")
        return t
    rw(txt, fa); rw(ext, fb)
    copies = [os.path.join(DATA, "B050-60nv.json"), os.path.join(SRV, "B050-60nv.json")]
    old = json.load(open(copies[0], encoding="utf-8"))
    tmp = os.path.join(tempfile.mkdtemp(), "nv.json")
    subprocess.run([sys.executable, NV2JSON, txt, tmp, ext], check=True, stdout=subprocess.DEVNULL)
    d = json.load(open(tmp, encoding="utf-8")); d["source"] = old["source"]
    assert maier(d) == maier(old), "埋儿时表变了"  # shichen.ts 只读埋儿时
    s = json.dumps(d, ensure_ascii=False, indent=1)
    for p in copies:
        if open(p, encoding="utf-8").read() != s:
            open(p, "w", encoding="utf-8", newline="\n").write(s); LOG.append(f"重写 {os.path.relpath(p, ROOT)}")


# ------------------------------------------------------------------ B 二十四山（yiwu.md Q01 Q02 Q05 Q06 Q12 Q14–Q18 Q20）
SHA = [  # (山, 格名, 旧值开头, 新值开头, 编号)；值形如「丙丁 丁巳 日（小注）」，只换括号前
    ("申", "星曜杀", "丙丁 丁巳 日", "丙午 丁巳 日", "Q20"),
    ("坤", "坐山罗睺", "己午年", "巳午年", "Q15"),
    ("寅", "太岁堆黄", "乙丑年", "庚寅年", "Q14"),
    ("甲", "夹都天", "乙庚月", "乙庚年", "Q17"),
    ("庚", "夹都天", "丁壬日", "丁壬年", "Q17"),
]
SHA_NOTE = [("辰", "穿山罗睺", "（忌修宅，填宜太阳木星补局）", "（忌坐山，宜水德水星，制修不忌）", "Q18")]
SHA_KEY = [("辰", "八座金", "八座方", "Q16")]
YEARS = [  # (年, 山, 行, 旧, 新, 编号)
    ("甲寅", "坤", 1, "兼未不利", "兼申不利", "Q01"),
    ("丁巳", "乾", 1, "兼戌不利", "兼亥不利", "Q02"),
    ("丁卯", "酉", 1, "大凶大用", "大凶勿用", "Q05"),
    ("甲午", "申", 1, "大千血刃", "千金血刃", "Q06"),
    ("庚寅", "卯", 0, "戊都独火", "己都独火", "Q12"),
]
TXT_NOTE = ("# 存疑：甲寅年坤格左行印似「兼亥不利」，按坤山兼未兼申作兼未",
            "# 校正（yiwu 2026-12-14）：甲寅年坤格左行原印「兼亥不利」；丙寅、戊寅、庚寅、壬寅四年坤格同行皆「兼申不利／勿用」（寅年岁破在申），改作兼申（books/B050/yiwu.md Q01）")


def part_b():
    p1, p2 = os.path.join(DATA, "B050-24shan.json"), os.path.join(SRV, "B050-24shan.json")
    assert open(p1, "rb").read() == open(p2, "rb").read(), "两份 24shan.json 本来就不同，先查"
    d = json.load(open(p1, encoding="utf-8"))
    S = {x["shan"]: x for x in d["shan"]}
    for s, k, o, n, q in SHA:
        v = S[s]["sha"][k]
        if v.startswith(o): S[s]["sha"][k] = n + v[len(o):]; LOG.append(f"改 24shan {s}山 {k} {o}→{n}（{q}）")
        else: assert v.startswith(n), (s, k, v)
    for s, k, o, n, q in SHA_NOTE:
        v = S[s]["sha"][k]
        if o in v: S[s]["sha"][k] = v.replace(o, n); LOG.append(f"改 24shan {s}山 {k} 小注（{q}）")
        else: assert n in v, (s, k, v)
    for s, o, n, q in SHA_KEY:
        sha = S[s]["sha"]
        if o in sha: S[s]["sha"] = {(n if kk == o else kk): vv for kk, vv in sha.items()}; LOG.append(f"改 24shan {s}山 格名 {o}→{n}（{q}）")
        else: assert n in sha, (s, o)
    for y, s, i, o, n, q in YEARS:
        cell = d["years"][y][s]
        if cell[i] == o: cell[i] = n; LOG.append(f"改 24shan {y}年 {s}格 {o}→{n}（{q}）")
        else: assert cell[i] == n, (y, s, cell)
    out = json.dumps(d, ensure_ascii=False, indent=1)
    for p in (p1, p2):
        if open(p, encoding="utf-8").read() != out: open(p, "w", encoding="utf-8", newline="").write(out)

    def ft(t):
        for s, k, o, n, q in SHA: t = block_sub(t, f"## {s}山", f"|{k} {o}", f"|{k} {n}", f"24shan.txt {s}山 {k}")
        for s, o, n, q in SHA_KEY: t = block_sub(t, f"## {s}山", f"|{o} ", f"|{n} ", f"24shan.txt {s}山 格名")
        for y, s, i, o, n, q in YEARS:
            m = re.search(rf"(?m)^年 {y}\|.*$", t); new = m.group(0)
            cell = re.search(rf"\|{s}:([^|]*)", new).group(1).split(" ")
            if cell[i] == o: cell[i] = n; LOG.append(f"改 24shan.txt {y}年 {s}格（{q}）")
            else: assert cell[i] == n, (y, s, cell)
            new = re.sub(rf"\|{s}:[^|]*", f"|{s}:" + " ".join(cell), new)
            t = t[:m.start()] + new + t[m.end():]
        return sub1(t, *TXT_NOTE, "24shan.txt 甲寅坤格注")
    rw(os.path.join(DATA, "B050-24shan.txt"), ft)


# ------------------------------------------------------------------ C 第六至九期 build 脚本字面值（yiwu.md K04 K05 K10 T05 T06 T07 T13 F04 F06 F12 F13 及第八节抽查新见录文）
BUILD = {
    "B050-q46-build.py": [
        ('"午": ("丁壬", {"丁": "乙癸", "壬": "庚戊"}, "丁壬")', '"午": ("丁壬", {"丁": "乙癸", "壬": "庚戊"}, "丙辛")', 1),  # K10 录文改回原印
        ('("鲁班跌蹼杀", "忌发槌凶", C(', '("鲁班跌蹼杀", "忌发槌凶（十二月印「子」，据《永吉通书》卷十书页 364「排列与往亡同」当作丑）", C(', 1),  # K05
        ("（印「甲寅」；按前四项每隔十四日之例应作丙寅，存疑照录）", "（与《永吉通书》卷十书页 364–366、《鳌头通书》倒家煞同作甲寅；按倒栏杀推法戊癸年遁甲寅亦合，原印不误）", 1),  # K04
    ],
    "B050-q7-build.py": [
        ("妻宿制", "娄宿制", 0),  # 抽查新见：原印「婁宿」
        ("啬损", "畜损", 0),  # 抽查新见：原印「畜損」
        ("ZHUSHI.replace('回头贡杀', '冲阳气（勿用）；冲天官（正冲勿用）；回头贡杀')",
         "ZHUSHI.replace('相冲（日时不用）', '相冲（日时大凶）').replace('箭刃全（三合、六合、贵人可化）', '箭刃全（三合贵人化）').replace('回头贡杀', '冲阳气（勿用）；冲天官（正冲勿用）；回头贡杀')", 1),
        ("ZHUSHI.replace('回头贡杀', '冲阴胎（勿用）；冲天嗣（偏冲亦忌）；冲遁真食神；回头贡杀')",
         "ZHUSHI.replace('相冲（日时不用）', '相冲（日时大凶）').replace('箭刃全（三合、六合、贵人可化）', '箭刃全（三合贵人化）').replace('回头贡杀', '冲阴胎（勿用）；冲天嗣（偏冲亦忌）；冲遁真食神；回头贡杀')", 1),
        ("SEASON(['子', '亥'], ['寅', '卯'], ['巳', '午'], ['午', '酉']), printed='冬三月两行作午、酉'", "SEASON(['子', '亥'], ['寅', '卯'], ['巳', '午'], ['申', '酉']), printed='冬三月两行作午、酉'", 1),  # T05 值改申、原印留 printed
        ("an='刀砧通例春亥子、夏寅卯、秋巳午、冬申酉，冬「午」疑「申」之误'",
         "an='据《永吉通书》书页 344–346（冬申酉）与本书书页 413 伐木刀砧（冬申），冬「午」当作「申」'", 1),  # T05
        ("an='两行照录；第二行逐季递减（六五四、廿七廿六廿五、二十十九十八、十三十二十一），第一行三月初三、四至六月、八月廿七、九月十七与之不合，存疑'",
         "an='两行照录；与本书书页 417、455、583 瘟入日甲乙两栏对：第一行＝甲栏（甲栏空月补填乙栏同日），第二行＝乙栏，两行所含日子与他页全同，原印不误'", 1),  # T06
        ("an='第二行＝瘟星入第二行加三日；第一行多空，存疑'",
         "an='第一行＝书页 417、455 瘟出甲栏，第二行＝乙栏（＝瘟星入第二行加三日），与他页全同，原印不误'", 1),  # T06
        ("壬干原印甲寅／庚申，按五虎遁（壬寅起）当为甲辰／正冲戊戌，存疑照录", "壬干原印甲寅／庚申，据本书推法（他九干皆按五虎遁取食神，正冲取剋食神之干＋冲支）改作甲辰／正冲庚戌；数据照录原印", 1),  # T07
        ("'note': '表意书中未说明，与各山长生、帝旺不合，照录存疑'",
         "'note': '表意书中未说明；按《鳌头通书》李淳风穿井经（坐山纳甲八组取长生、帝旺），生方十六格相合，木山生方空而旺方填卯，乙、坤印甲、甲卯缺卯、乾亥卯位不合，照录'", 1),  # T13
    ],
    "B050-q89-build.py": [
        ("def zt(seq):\n    return {DAYN[d]: {'zhi': seq[d % len(seq)], 'ji': seq[d % len(seq)] == '亡', 'bi': BI[seq[d % len(seq)]]} for d in range(30)}",
         "def zt(seq, n=30):  # 小月只到廿九（书页 571、591）\n    return {DAYN[d]: {'zhi': seq[d % len(seq)], 'ji': seq[d % len(seq)] == '亡', 'bi': BI[seq[d % len(seq)]]} for d in range(n)}", 1),
        ("'小月': zt(XIAO_YJ)}", "'小月': zt(XIAO_YJ, 29)}", 1),
        ("'小月': zt(XIAO_CL)}", "'小月': zt(XIAO_CL, 29)}", 1),
        ("it('正八座日', '修添俱忌', RULE['正八座'], kind='年支'),",
         "it('正八座日', '修添俱忌', RULE['正八座'], kind='年支', printed='申年印「乙巳」', an='书页 545、556、573、606 及《永吉》入座日均作己巳，此处印误'),", 1),  # F12
        ("it('真灭没', '俗忌勿用', RULE['真灭没'])],\n    'sisha_chaotian'",
         "it('真灭没', '俗忌勿用（朔、上弦、盈、望）／俗大忌勿用（下弦、晦、虚）', RULE['真灭没'])],\n    'sisha_chaotian'", 1),  # 第八节 R08
        ("an='本页晦鬼、虚娄与书页 555、559、576 等「晦娄、虚鬼」互倒；书页 632 专条亦作晦遇娄、虚鬼，本页疑误'",
         "an='本页晦鬼、虚娄与书页 555、559、576「晦娄、虚鬼」两种标法；书页 632 专条：小月廿九虚逢娄、晦逢鬼，大月三十虚逢鬼、晦逢娄，虚晦都指月末，两标法所忌日子相同，原印不误'", 1),  # F04
        ("an='四月「廿六」与五月重；按瘟出乙栏减三当作廿七，存疑'",
         "an='四月「廿六」与五月重；据本书书页 417、455 瘟入乙栏四月廿七改作廿七（数据照录原印）'", 1),  # F06
        ("'zhengyue': {'子午卯酉': '艮', '辰戌丑未': '中', '寅申巳亥': '坤'}},",
         "'zhengyue': {'子午卯酉': '艮', '辰戌丑未': '中', '寅申巳亥': '坤'}, 'printed': '注解例「寅申巳亥年，正月申，二月坎」', 'an': '诀作「寅申巳亥坤位发」，逆布二月坎亦合坤起，「申」当作坤'},", 1),  # F13
    ],
}
GEN = ["B050-q46-liuqi.json", "B050-q46-liuqi.txt", "B050-q46-60nv-bu.json", "B050-q46-60nv-bu.txt",
       "B050-q7-jili.json", "B050-q7-jili.txt", "B050-q7-zhoutang.json", "B050-q7-zhoutang.txt", "B050-q7-fangwei.json", "B050-q7-fangwei.txt",
       "B050-q89-jili.json", "B050-q89-jili.txt", "B050-q89-zhoutang.json", "B050-q89-zhoutang.txt", "B050-q89-xianming.json", "B050-q89-xianming.txt"]


def part_c():
    for name, reps in BUILD.items():
        def f(t, reps=reps, name=name):
            for o, n, c in reps: t = sub1(t, o, n, name, c)
            return t
        rw(os.path.join(SCR, name), f)
    before = {g: open(os.path.join(DATA, g), "rb").read() for g in GEN if os.path.exists(os.path.join(DATA, g))}
    env = dict(os.environ, PYTHONIOENCODING="utf-8")
    for name in BUILD:
        subprocess.run([sys.executable, os.path.join(SCR, name)], check=True, cwd=SCR, env=env, stdout=subprocess.DEVNULL)
    for g in GEN:  # build 在 Windows 写 CRLF；各文件保持原来的换行（.json 为 LF，.txt 工作区可能是 CRLF）
        p = os.path.join(DATA, g)
        if not os.path.exists(p): continue
        b = open(p, "rb").read().replace(b"\r\n", b"\n")
        if b"\r\n" in before.get(g, b""): b = b.replace(b"\n", b"\r\n")
        if b != before.get(g): LOG.append(f"重生成 docs/sources/data/{g}")
        open(p, "wb").write(b)
        s = os.path.join(SRV, g)
        if g.startswith("B050-q89") and g.endswith(".json") and os.path.exists(s) and open(s, "rb").read() != b:
            open(s, "wb").write(b); LOG.append(f"同步 apps/huangli/server/data/{g}")


if __name__ == "__main__":
    part_a(); part_b(); part_c()
    print("\n".join(LOG) or "全部已是改后值，未动任何文件")
