# B050 六十女（下册书页 314–371，乙未女至癸亥女）按 q46 组逐格复核（docs/sources/data/B050-q46-60nv-heyan.json）改正
# B050-60nv-extra.txt，再用原生成脚本 nv2json.py 重生成 B050-60nv.json，并同步 apps/huangli/server/data/ 副本。
# 注语用字照原书：麟阳（非麒阳）、某某恋合自化、某时栏（欄）之、红艳（豔）。2026-12-12，AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法：python B050-q46-patch60nv.py          （幂等：已改过则各条报「已是新文」）
import json, os, re, subprocess, sys, io, tempfile, shutil
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
DATA = os.path.join(ROOT, "docs", "sources", "data")
EXTRA = os.path.join(DATA, "B050-60nv-extra.txt")
NV2JSON = os.path.join(ROOT, "docs", "sources", "scripts", "主会话-B050-B078-B014-B064-B044等", "b6", "nv2json.py")
COPIES = [os.path.join(DATA, "B050-60nv.json"), os.path.join(ROOT, "apps", "huangli", "server", "data", "B050-60nv.json")]
RANGE = "乙未 丙申 丁酉 戊戌 己亥 庚子 辛丑 壬寅 癸卯 甲辰 乙巳 丙午 丁未 戊申 己酉 庚戌 辛亥 壬子 癸丑 甲寅 乙卯 丙辰 丁巳 戊午 己未 庚申 辛酉 壬戌 癸亥".split()

M = "犯埋儿杀大凶，俗忌勿用"
SHI = {  # 末栏时辰忌：符号从左到右对应各栏（原数据有从右往左对应或个别录反）
    "乙未": f"◐卯月：绝房杀，取食神有气吉|●卯时：{M}|●丑时：相冲，偏冲亦忌勿用|◐戌时：犯三杀，非真贵解亦罕用|◐申时：犯红艳，庚正官壬正印制",
    "丙申": f"◐申月：绝房杀，此月无利不忌|●申时：{M}|●寅时：相冲，偏冲亦忌勿用|◐未时：犯三杀，非真贵解亦罕用|●寅时：犯红艳并相冲，凶亦勿用",
    "辛丑": f"◐卯月：绝房杀，取食神有气吉|●卯时：{M}|●未时：相冲，偏冲亦忌勿用|◐辰时：犯三杀，非真贵解亦罕用|◐酉时：犯红艳，丙正官戊正印制",
    "乙巳": f"◐申月：绝房杀，取食神有气吉|●申时：{M}|●亥时：相冲，偏冲亦忌勿用|◐辰时：犯三杀，非真贵解亦罕用|●申时：犯红艳并埋儿杀大凶",
    "丙午": f"○丑月：绝房杀，逢大利月不忌|●丑时：{M}|●子时：相冲，偏冲亦忌勿用|●丑时：犯三杀并埋儿杀大凶|◐寅时：犯红艳，癸正官乙正印制",
    "丁未": f"◐卯月：绝房杀，取食神有气吉|●卯时：{M}|●丑时：相冲，偏冲亦忌勿用|◐戌时：犯三杀，非真贵解亦罕用|◐未时：犯红艳，壬正官甲正印制",
    "己酉": f"○丑月：绝房杀，逢大利月不忌|●丑时：{M}|●卯时：相冲，偏冲亦忌勿用|◐辰时：犯三杀，非真贵解亦罕用|◐辰时：犯红艳又三杀，非真贵解亦罕用",
    "癸丑": f"◐卯月：绝房杀，取食神有气吉|●卯时：{M}|●未时：相冲，偏冲亦忌勿用|◐辰时：犯三杀，非真贵解亦罕用|◐申时：犯红艳，戊正官庚正印制",
    "甲寅": f"◐申月：绝房杀，此月无利，不忌|●申时：{M}|●申时：相冲并埋儿杀大凶|◐丑时：犯三杀，非真贵解亦罕用|◐午时：犯红艳，辛正官癸正印制",
    "己未": f"◐卯月：绝房杀，取食神有气吉|●卯时：{M}|●丑时：相冲，偏冲亦忌勿用|◐戌时：犯三杀，非真贵解亦罕用|◐辰时：犯红艳，甲正官丙正印制",
}
SSYQ = {  # 食神有气：按原书格内所印（干栏里印「堆」的照录在干栏）
    "乙未": "干：甲进生 癸进旺 壬进禄 巳酉丑进马 丙丁进贵|支：酉堆生 巳堆旺 午堆禄 巳堆马 酉亥堆贵",
    "己亥": "干：子堆生 申堆旺 酉堆禄 巳堆马 甲戊庚进贵|支：寅午堆贵",
    "辛丑": "干：庚进生 丁己进旺 丙戊进禄 亥卯未进马 壬癸进贵|支：卯堆生 亥堆旺 子堆禄 亥堆马 卯巳堆贵",
    "乙巳": "干：甲进生 癸进旺 壬进禄 巳酉丑进马 丙丁进贵|支：酉堆生 巳堆旺 午堆禄 巳堆马 酉亥堆贵",
    "丁未": "干：丁己进生 庚进旺 辛进禄 亥堆马 丙丁进贵|支：酉堆生 巳堆旺 午堆禄 亥堆马 子申堆贵",
    "辛亥": "干：庚进生 丁己进旺 丙戊进禄 亥卯未进马 壬癸进贵|支：卯堆生 亥堆旺 子堆禄 亥堆马 卯巳堆贵",
    "癸丑": "干：癸进生 甲进旺 乙进禄 巳堆马 壬癸进贵|支：午堆生 寅堆旺 卯堆禄 巳堆马 子申堆贵",
    "丁巳": "干：丁己进生 庚进旺 辛进禄 亥堆马 丙丁进贵|支：酉堆生 巳堆旺 午堆禄 亥堆马 子申堆贵",  # 原漏录整块
    "己未": "干：子堆生 申堆旺 酉堆禄 巳堆马 甲戊庚进贵|支：寅午堆贵",
}
REP = [  # (女, 旧, 新) 单处替换
    ("庚子", "或卯时制之", "或卯时栏之"), ("癸卯", "或午时制之", "或午时栏之"), ("丙午", "或酉时制之", "或酉时栏之"),
    ("壬子", "或卯时制之", "或卯时栏之"), ("戊午", "或酉时制之", "或酉时栏之"),
    ("辛丑", "酉时红鸾", "酉时红艳"), ("己酉", "辰时又犯红鸾", "辰时又犯红艳"),
    ("己酉", "己比肩脱 戊劫财脱 壬正财合化 癸偏财制", "己比肩脱 戊劫财脱 壬正财脱 癸偏财制"),
    ("癸丑", "或甲戌庚日或甲戌庚时进贵", "或甲戊庚日或甲戊庚时进贵"),
    ("甲寅", "寅与亥六合，巳自包拱化", "寅与亥恋合，巳自包拱化"), ("甲寅", "甲寅时禄", "甲寅禄元"),
    ("壬子", "子申合冲生申", "子申恋合冲生申"),
    ("戊午", "注 巳：宜取天帝天后救护之，丑或酉三合，逢一可合化", "注 巳：宜取天帝天后救护之，丑或酉三合或取申六合，逢一可合化"),
]
NOTE_DROP = re.compile(r"^# 存疑：末栏五圈印.*$")
NOTE_FIX = {"己酉": ("# 存疑：丁偏印制化栏印「壬正财脱之」（他女作「壬正财合化之」），照录", "# 存疑：丁偏印制化栏印「壬正财脱之」（他女作「壬正财合化之」），照原书录「脱」（q46 复核 2026-12-12）")}

def patch(text):
    blocks = re.split(r"(?m)^(?=## )", text); n = 0; out = []
    for b in blocks:
        nv = b[3:5] if b.startswith("## ") else ""
        if nv not in RANGE: out.append(b); continue
        lines = b.split("\n"); new = []
        for l in lines:
            o = l
            if NOTE_DROP.match(l): n += 1; continue
            if nv in SHI and l.startswith("时 "): l = "时 " + SHI[nv]
            if nv in SSYQ and l.startswith("食神有气 "): l = "食神有气 " + SSYQ[nv]
            if l.startswith("注 "):
                l = l.replace("麒阳", "麟阳")
                l = re.sub(r"([子丑寅卯辰巳午未申酉戌亥]{2})合自化", r"\1恋合自化", l)
            if nv in NOTE_FIX and l == NOTE_FIX[nv][0]: l = NOTE_FIX[nv][1]
            for w, a, c in REP:
                if w == nv and a in l: l = l.replace(a, c)
            if nv == "丁巳" and l.startswith("时 ") and not any(x.startswith("食神有气 ") for x in lines):
                new.append("食神有气 " + SSYQ["丁巳"]); n += 1
            n += l != o; new.append(l)
        out.append("\n".join(new))
    return "".join(out), n

def main():
    t = open(EXTRA, encoding="utf-8").read()
    t2, n = patch(t)
    # 自检：每条 REP 新文已在、旧文不在；范围内不再有「麒阳」「两支合自化」；10 女埋儿时为●
    for w, a, c in REP:
        blk = re.search(rf"(?ms)^## {w}.*?(?=^## |\Z)", t2).group(0)
        assert c in blk, (w, c)
        assert a not in blk or a in c, (w, a)
    for w in RANGE:
        blk = re.search(rf"(?ms)^## {w}.*?(?=^## |\Z)", t2).group(0)
        assert "麒阳" not in blk and not re.search(r"[子丑寅卯辰巳午未申酉戌亥]{2}合自化", blk), w
        assert re.search(r"(?m)^食神有气 ", blk) or w not in SSYQ, w
    for w in SHI: assert SHI[w].split("|")[1].startswith("●") and M in SHI[w].split("|")[1], w
    with open(EXTRA, "w", encoding="utf-8", newline="\n") as f: f.write(t2)
    tmp = os.path.join(tempfile.mkdtemp(), "nv.json")
    subprocess.run([sys.executable, NV2JSON, os.path.join(DATA, "B050-60nv.txt"), tmp, EXTRA], check=True)
    d = json.load(open(tmp, encoding="utf-8"))
    d["source"] = json.load(open(COPIES[0], encoding="utf-8"))["source"]
    s = json.dumps(d, ensure_ascii=False, indent=1)
    for p in COPIES:
        with open(p, "w", encoding="utf-8", newline="\n") as f: f.write(s)
    print("改动行数", n, "；已写", len(COPIES), "份 JSON")

if __name__ == "__main__":
    main()
