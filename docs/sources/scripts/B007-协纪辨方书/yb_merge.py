# 月表：十二个月图录（notes3/mNN.json）→ docs/sources/data/B007-yuebiao.json（以孙本扫描影像为准）
import json, re, sys, importlib.util
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
spec = importlib.util.spec_from_file_location("ys", f"{R}/B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
OLD = json.load(open(f"{S}/yuebiao_ocr.json", encoding="utf-8"))["months"]
EV = set(json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))["lists"]["通书"]) | {"立券交易", "开仓库出货财", "补垣", "塞穴", "修造", "动土", "平治道涂", "安碓硙", "整容", "开渠", "穿井", "求医疗病"}
EV -= {"平治道途"}
SH = set(x for e in json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))["entries"] for x in e["shen"]) | {
    "天罡", "河魁", "大会", "小会", "阴阳交破", "阴阳击冲", "阳破阴冲", "阴道冲阳", "阳错", "阴错", "阴阳俱错", "孤辰", "单阴", "纯阴", "孤阳",
    "纯阳", "岁薄", "逐阵", "行狠", "了戾", "阴位", "三阴", "绝阴", "绝阳", "普护", "四废", "天赦", "触水龙", "元武"}
SH -= {"善护"}
# 全书通用的「印本字 → 规范名」（印本误字与异写；依各月读者核图所记）
G = {"玄武": "元武", "平治道途": "平治道涂", "安碓碨": "安碓硙", "安稚硝": "安碓硙", "发碓碨": "安碓硙", "安礁碨": "安碓硙", "安稚皑": "安碓硙",
     "安难硝": "安碓硙", "安硙": "安碓硙", "础": "安碓硙", "龙爵受封": "袭爵受封", "上官放任": "上官赴任", "上官卦任": "上官赴任",
     "上官赴任赴任": "上官赴任", "破屋坏墙": "破屋坏垣", "破怀坏垣": "破屋坏垣", "破屋坏培": "破屋坏垣", "破屋壤垣": "破屋坏垣", "破屋坏屋": "破屋坏垣",
     "求医疗目": "求医疗病", "立卷交易": "立券交易", "收养": "牧养", "牧畜": "牧养", "扫舍字": "扫舍宇", "扫舍": "扫舍宇", "畋错": "畋猎", "欧猎": "畋猎",
     "破猎": "畋猎", "乘船泼水": "乘船渡水", "乘船流水": "乘船渡水", "乘般渡水": "乘船渡水", "开仓出货财": "开仓库出货财", "开仓库地出货财": "开仓库出货财",
     "喜铸": "鼓铸", "临政新民": "临政亲民", "临政亲世": "临政亲民", "沐洛": "沐浴", "淋浴": "沐浴", "远泅": "远回", "裁认": "裁衣", "裁农": "裁衣",
     "酝殃": "酝酿", "酝酸": "酝酿", "修置产宣": "修置产室", "修置房产": "修置产室", "修置产业": "修置产室", "修饰浴墙": "修饰垣墙", "会亲龙": "会亲友",
     "上册求封": "上册受封", "土册受封": "上册受封", "平消道涂": "平治道涂", "不治道涂": "平治道涂", "平治道垒": "平治道涂", "发葬": "安葬",
     "启赞": "启攒", "求因": "求嗣", "补坦塞穴": "补垣塞穴", "纳政": "纳财", "纳则": "纳财", "诉福": "祈福", "祀福": "祈福", "纳来问名": "纳采问名",
     "栽重": "栽种", "苫盍": "苫盖", "纳婚姻": "结婚姻", "纳蓄": "纳畜", "整手指甲": "整手足甲", "整的足甲": "整手足甲", "立易": "立券交易",
     "开吏": "天吏", "天使": "天吏", "金田": "金匮", "朋建": "月建", "天建": "月建", "大财": "大败", "同德合": "月德合", "月官": "月害",
     "扫摇": "招摇", "身忌": "血忌", "身支": "血支", "天时": "大时", "成池": "咸池", "往日": "往亡", "牲亡": "往亡", "往正": "往亡", "四想": "四相",
     "时队": "时阴", "明阴": "时阴", "天匮": "金匮", "劫熬": "劫煞", "继世": "续世", "续也": "续世", "定光": "宝光", "五虎": "白虎", "上符": "土符",
     "生期": "生气", "八会": "八专", "王国": "王日", "亥武": "元武", "九虚": "九虎", "九尾": "九虎", "傲水龙": "触水龙", "鸣次": "鸣吠",
     "阴神": "除神", "大坎": "九坎", "大恩": "天恩", "天君": "天恩", "骏马": "驿马", "阴阳俱冲": "阴阳击冲", "勾车": "勾陈", "鸣吠封": "鸣吠对",
     "逐陈": "逐阵", "对心": "圣心", "益使": "益后", "天容": "天牢", "对德": "时德", "气死": "死气", "九穴": "九空", "小砂": "小时", "忌祈": "祈福", "求医": "求医疗病", "结婚": "结婚姻", "日德": "月德", "圣": "圣心",
     "上封": "上册受封", "受封": "上册受封", "竖梁修柱": "竖柱上梁", "补垣修墙": "补垣塞穴", "补垣修路": "补垣塞穴"}
# 合写拆开者
JOIN = [("竖柱", "上梁", "竖柱上梁"), ("上封", "受封", None)]
DAYMAP_KEYS = ("misprints", "misprint", "printed_errata", "errata")


def canon(lst, voc, daymap):
    out, fixes = [], {}
    lst = list(lst or [])
    i = 0
    while i < len(lst):
        t = lst[i].strip()
        if t == "竖柱" and i + 1 < len(lst) and lst[i + 1] == "上梁":
            t, i = "竖柱上梁", i + 1
        c = daymap.get(t) or G.get(t) or t
        c = re.sub(r"（.*?）|\(.*?\)", "", c)
        if c != t:
            fixes[t] = c
        for x in c.split("、"):
            if x not in out:  # 印本一事重出（或误字归并后重出）只留一次
                out.append(x)
        i += 1
    return out, fixes


months = {}
stat = {"names_unknown": [], "calc_diff_days": 0, "days": 0}
for m in range(1, 13):
    d = json.load(open(f"{S}/notes3/m{m:02d}.json", encoding="utf-8"))
    vol = "中" if m <= 3 else "下"
    days = {}
    for k, gz in enumerate(ys.JIAZI):
        v = d["days"][gz]
        dm = {}
        for key in DAYMAP_KEYS:
            x = v.get(key)
            if isinstance(x, dict):
                dm.update({a: str(b) for a, b in x.items() if a and b and len(a) <= 8})
        rec = {"页": f"{vol}册 PDF p{v.get('page')}", "日头（印本）": v.get("header", "")}
        jc = next(c for c, z in ys.JCROW[m - 1].items() if z == gz[1])
        rec["建除"] = jc
        allfix = {}
        for f, out, voc in (("ji", "吉神", SH), ("xiong", "凶神", SH), ("yi", "宜", EV), ("ji_shi", "忌", EV)):
            lst, fx = canon(v.get(f), voc, dm)
            rec[out] = lst
            allfix.update(fx)
        rec["诸事不宜"] = bool(v.get("zhushi_buyi"))
        # 规则辅助：神煞名仍不在词表、且当日推算恰缺一名者，补为该名（记入印本误字）
        calc = {c for c in ys.shensha(m, gz) if not c.endswith("日") or c in ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")}
        book = set(rec["吉神"]) | set(rec["凶神"])
        unk = [t for t in book if t not in SH]
        miss = sorted(calc - book)
        if len(unk) == 1 and len(miss) == 1:
            for f in ("吉神", "凶神"):
                rec[f] = [miss[0] if t == unk[0] else t for t in rec[f]]
            allfix[unk[0]] = miss[0] + "（据推算）"
            book = set(rec["吉神"]) | set(rec["凶神"])
        for f, voc in (("吉神", SH), ("凶神", SH), ("宜", EV), ("忌", EV)):
            for t in rec[f]:
                if t not in voc:
                    stat["names_unknown"].append((m, gz, f, t))
        if allfix:
            rec["印本误字"] = allfix
        bo, co = sorted(book - calc), sorted(calc - book)
        if bo or co:
            rec["与推算不合"] = {"书有算无": bo, "算有书无": co}
            stat["calc_diff_days"] += 1
        note = "；".join(str(v[x]) for x in ("extra", "note") if v.get(x))
        if note:
            rec["附注"] = note
        old = OLD[str(m)]["日"][gz]
        diff = {}
        for f in ("吉神", "凶神", "宜", "忌"):
            a, b = set(rec[f]), set(G.get(x, x) for x in (old.get(f) or []))
            if a != b:
                diff[f] = {"图有OCR无": sorted(a - b), "OCR有图无": sorted(b - a)}
        if diff:
            rec["较OCR稿"] = diff
        stat["days"] += 1
        days[gz] = rec
    head = d.get("head", {})
    months[str(m)] = {"卷": 19 + m, "页": f"{vol}册 PDF p{d['pages'][0]}–p{d['pages'][1]}", "月首原文": head.get("text", "") if isinstance(head, dict) else str(head),
                      "紫白九宫（孟仲季年）": head.get("zibai") if isinstance(head, dict) else None, "月尾": d.get("tail", ""),
                      "月首长星短星": OLD[str(m)]["月首"].get("长星"), "月首短星": OLD[str(m)]["月首"].get("短星"), "日": days}
    months[str(m)]["月首长星"] = months[str(m)].pop("月首长星短星")

out = {"source": "B007《钦定协纪辨方书》卷二十至卷三十一 月表一至十二。底本：孙正治注译本（中医古籍出版社 2012）中、下册扫描影像，逐日放大看图录入（每个名目对图核过）；docx OCR 稿只作对照。AI 录入整理；创始人 2026-12-06 授权默认审定。",
       "conventions": ["月 = 节气月（1 = 寅月）；键为日干支；「页」为扫描 PDF 页码（中册 + 408、下册 + 871 = 书页）。",
                       "吉神、凶神、宜、忌照印本顺序，名目已归为规范名（玄武→元武、道途→道涂、碓碨→碓硙等异写，及印本误字）；凡改动都记在当日「印本误字」（印本字 → 规范名）。",
                       "建除按本书推法算；「日头（印本）」照印。",
                       "「与推算不合」= 规范名与 B007-yueshen.py 推算之差，经读者放大复看，多为本版印误（如漏「合」字）；「较OCR稿」= 与旧 docx 录本之差。",
                       "「附注」照录读者所记的印本特殊处（如宜段印作「忌」、有忌无宜、项目重出、标点漏印等）。"],
       "months": months}
json.dump(out, open(f"{R}/B007-yuebiao.json", "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
print(stat["days"], "days; calc diff days", stat["calc_diff_days"], "; unknown names", len(stat["names_unknown"]))
for x in stat["names_unknown"]:
    print("  ", x)
