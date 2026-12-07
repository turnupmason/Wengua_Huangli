# 组装 docs/sources/data/B007-yuebiao.json（月表十二月 × 六十日）
import json, re, sys, importlib.util
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
spec = importlib.util.spec_from_file_location("ys", f"{R}/B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
P = json.load(open(f"{S}/yb_parsed.json", encoding="utf-8"))
B = {d["day"]: d for d in json.load(open(f"{R}/B066-zhuji.json", encoding="utf-8"))["days"]}
WU = {t["神煞"].split("(")[0]: t["values"] for t in json.load(open(f"{R}/B007-p194-230.json", encoding="utf-8"))["tables"]}
BAO = {gz: k for k, v in WU["宝义制专伐日"].items() for gz in v}
NY = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
JIAZI, ZHI = ys.JIAZI, ys.ZHI
KEEP = ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")
CN = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def num(s):
    s = s.replace("初", "")
    if "十" not in s:
        return CN[s]
    a, b = s.split("十")
    return (CN[a] if a else 1) * 10 + (CN[b] if b else 0)


def head(m, t):
    t = t.replace("¶", "").replace("十二月长星", "十二日长星")  # 十一月印「十二月长星」，月乃日之误
    out = {"raw": t[: t.find("孟")] if "孟" in t else t}
    ls = re.search(r"([初一二三四五六七八九十、日]+?)长星[，,]?([一二三四五六七八九十、日]+?)短星", t)
    if ls:
        out["长星"] = [num(x) for x in re.findall(r"[初一二三四五六七八九十]+", ls.group(1))]
        out["短星"] = [num(x) for x in re.findall(r"[初一二三四五六七八九十]+", ls.group(2))]
    for k, rx in (("往亡", r"(?:([立惊清芒小白寒大][^，,。、]{0,2}?)后|[绝离][,，、]?后)([一二三四五六七八九十]+)日往亡"), ("月将宫", r"在(\S)宫为"), ("宜用时", r"宜用(\S{4})时")):
        mm = re.search(rx, out["raw"])
        if mm:
            out[k] = (mm.group(1) or "四立") + "后" + mm.group(2) + "日" if k == "往亡" else mm.group(1)
    out["紫白九宫"] = "（月表首页孟仲季年月紫白九宫格 OCR 串列，未录；可按卷八月九星推得）"
    return out


months = {}
for m in range(1, 13):
    days = {}
    for k, gz in enumerate(JIAZI):
        x = P[f"{m}|{gz}"]
        jc = next(c for c, z in ys.JCROW[m - 1].items() if z == gz[1])
        calc = {c for c in ys.shensha(m, gz) if not c.endswith("日") or c in KEEP}
        d = {"纳音": NY[k // 2], "日体": BAO[gz], "建除": jc}
        if x.get("missing"):
            b = B[gz]["months"][m - 1]
            d.update({"来源": "docx 缺此日（OCR 漏页），吉凶神与宜取 B066《诹吉便览》同日同月格，忌缺", "吉神": b["ji"], "凶神": b["xiong"],
                      "宜": b["yi"], "忌": None})
        else:
            book = set(x["ji"]) | set(x["xiong"])
            hdr = x["hdr"] or ""
            if (hb := re.search(r"([宝义制专伐])([建除满平定执破危成收开闭])", hdr)) and (hb.group(1) != BAO[gz] or hb.group(2) != jc):
                d["日头印本"] = hdr
            d.update({"来源": "docx", "吉神": x["ji"], "凶神": x["xiong"], "诸事不宜": x["zhushi_buyi"], "宜": x["yi"], "忌": x["ji_shi"]})
            if x["flags"]:
                d["OCR"] = x["flags"]
            if x["ocr_left"]:
                d["OCR残字"] = x["ocr_left"]
            bo, co = sorted(book - calc), sorted(calc - book)
            if bo or co:
                d["与推算不合"] = {"书有算无": bo, "算有书无": co}
            byi = B[gz]["months"][m - 1]["yi"]
            if not x["zhushi_buyi"]:
                ex = lambda xs: {y for v in xs for y in {"修造动土": ["修造", "动土"], "立券交易": ["立券", "交易"], "开仓库出货财": ["开仓库", "出货财"], "平治道途": ["平治道涂"]}.get(v, [v])}
                a, c = ex(x["yi"]), ex(byi) - {"诸事不宜"}
                if a != c:
                    d["与B066宜不合"] = {"本书有": sorted(a - c), "B066有": sorted(c - a)}
        days[gz] = d
    months[str(m)] = {"卷": 19 + m, "月首": head(m, P[f"{m}|_head"]["text"]), "日": days}

out = {
    "source": "B007《钦定协纪辨方书》卷二十至卷三十一 月表一至十二。底本：创始人交付《协纪辨方书》中、下册 docx（中医古籍出版社 2012 孙正治注译本，OCR 文字层），用脚本按六十甲子顺序切日、按词表切词。AI 录入整理；创始人 2026-12-06 授权默认审定。",
    "conventions": [
        "月 = 节气月（1 = 寅月，立春至惊蛰前）；键为日干支。",
        "纳音、日体（宝义制专伐）、建除为本书推法算出（卷一、卷五、卷四），与印本日头不合者另存「日头印本」。",
        "吉神、凶神、宜、忌照 docx 顺序；OCR 误字已按词表校正（校正表见 B007-yuebiao-check.py 引用的 yb_build 规则，记于知识库 20-31 篇）；校不出的字存「OCR残字」。",
        "「与推算不合」= 本书所列神煞与 B007-yueshen.py 按义例推算之差：多为 OCR 漏字或误字，少数为本书体例（如月表不列兵吉兵福兵宝兵禁、四仲月不列天德）。",
        "「与B066宜不合」= 与《诹吉便览》同格「宜」之差，供核对；B066 自有误刻，不以之改本书。",
        "docx 缺的 15 日以 B066 补吉凶神与宜，忌为 null，「来源」写明。",
    ],
    "months": months,
}
json.dump(out, open(f"{R}/B007-yuebiao.json", "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
n = sum(1 for mo in months.values() for d in mo["日"].values())
bad = sum(1 for mo in months.values() for d in mo["日"].values() if "与推算不合" in d)
print("days", n, "with calc diff", bad, "B066 filled", sum(1 for mo in months.values() for d in mo["日"].values() if d["来源"] != "docx"))
for m, mo in months.items():
    print(m, mo["月首"].get("长星"), mo["月首"].get("短星"), mo["月首"].get("往亡"), mo["月首"].get("中气"), mo["月首"].get("宜用时"))
