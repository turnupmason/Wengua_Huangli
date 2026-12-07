# 月表（卷二十至三十一）逐日解析：docx 文字流 → 12 月 × 60 日 {header, ji, xiong, yi, ji_shi(忌), raw}
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
Z = [json.loads(l) for l in open(f"{S}/docx/zhong.jsonl", encoding="utf-8")]
X = [json.loads(l) for l in open(f"{S}/docx/xia.jsonl", encoding="utf-8")]
SEG = {1: [(Z, 3962, 4045)], 2: [(Z, 4045, 4129)], 3: [(Z, 4129, len(Z)), (X, 0, 45)], 4: [(X, 45, 129)], 5: [(X, 129, 221)],
       6: [(X, 221, 311)], 7: [(X, 311, 397)], 8: [(X, 397, 503)], 9: [(X, 503, 604)], 10: [(X, 604, 707)], 11: [(X, 707, 803)],
       12: [(X, 803, 884)]}
JUAN = {m: 19 + m for m in SEG}
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
# OCR 校正（只用于定位与切词；原样另存 raw）
FIX = [("纳釆", "纳采"), ("釆", "采"), ("庁", "疗"), ("祯", "侦"), ("裁农", "裁衣"), ("安碓股", "安碓硙"), ("安碓礎", "安碓硙"),
       ("安碓破", "安碓硙"), ("安碓碾", "安碓硙"), ("苦盖", "苫盖"), ("筑提防", "筑堤防"), ("平治道涂", "平治道途"),
       ("增治道除", "平治道途"), ("袭爵受卦", "袭爵受封"), ("龙爵受封", "袭爵受封"), ("临政新民", "临政亲民"), ("嫁亙", "嫁娶"),
       ("纳蓄", "纳畜"), ("岀", "出"), ("求医疗病", "求医疗病"), ("凶熬", "灾煞"), ("灾熬", "灾煞"), ("熬", "煞"), ("余", "煞"),
       ("天史", "天吏"), ("月思", "月恩"), ("互墓", "五墓"), ("玄武", "元武"), ("T", "丁")]
TS_EVENTS = json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))["lists"]["通书"]
EV = sorted(set(TS_EVENTS) | {"立券交易", "开仓库出货财", "补垣", "塞穴", "整容", "开渠", "穿井", "诸事不宜", "上册进表章", "宴会",
                             "整容剃头", "般移", "裁制", "修宫室", "缮城郭", "营建宫室", "兴造动土", "颁诏", "覃恩", "肆赦", "施恩封拜",
                             "招贤", "举正直", "宣政事", "布政事", "行幸", "遣使", "安抚边境", "选将", "训兵", "出师", "庆赐", "赏贺",
                             "施恩惠", "恤孤惸", "行惠爱", "雪冤枉", "缓刑狱", "诏命公卿", "修造", "动土", "平治道涂"}, key=len, reverse=True)
SH = set(x for e in json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))["entries"] for x in e["shen"])
SH |= {"天罡", "河魁", "大会", "小会", "阴阳交破", "阴阳击冲", "阴阳冲击", "阳破阴冲", "阴道冲阳", "阳错", "阴错", "阴阳俱错", "孤辰",
       "单阴", "纯阴", "孤阳", "纯阳", "岁薄", "逐阵", "行狠", "了戾", "阴位", "三阴", "绝阴", "绝阳", "普护", "天道", "四废", "天赦"}
SH = sorted(SH - {"善护"}, key=len, reverse=True)


def stream(L, a, e):
    out = []
    for x in L[a:e]:
        if "p" in x:
            out.append(x["p"])
        else:
            for row in x["t"]:
                out += [c for c in row if c.strip()]
    return "¶".join(out)


def clean(s):
    s = re.sub(r"[\s　]+", "", s)
    for a, b in FIX:
        s = s.replace(a, b)
    return s


def tokens(s, vocab):
    """贪心最长匹配；返回 (tokens, leftovers)"""
    s = re.sub(r"[、，,。.．:：;；！!「」『』·•\-—_¶'\"“”‘’()（）\[\]【】0-9a-zA-Z/\\|^～~？?]", "", s)
    out, bad, i = [], [], 0
    while i < len(s):
        for v in vocab:
            if s.startswith(v, i):
                out.append(v); i += len(v); break
        else:
            bad.append(s[i]); i += 1
    return out, "".join(bad)


HDR = re.compile(r"([甲乙丙丁戊己已庚辛壬癸])([子丑寅卯辰巳已午未末申酉戌亥于])(.{0,4}?)([宝义制专伐])?([建除满平定执破危成收开闭])日")
months = {}
for m, segs in SEG.items():
    juan = JUAN[m]
    txt = "¶".join(stream(L, a, e) for L, a, e in segs)
    idx = [mm.start() for mm in re.finditer(r"吉\s*神", txt)]
    days = []
    for n, k in enumerate(idx):
        end = idx[n + 1] if n + 1 < len(idx) else len(txt)
        pre = txt[max(0, k - 40):k]
        h = None
        for mm in HDR.finditer(re.sub(r"\s", "", pre)):
            h = mm
        body = txt[k:end]
        # 下一日的日头落在 body 末尾：截去
        tail = re.sub(r"\s", "", body)
        hm = list(HDR.finditer(tail))
        if hm and n + 1 < len(idx):
            tail = tail[:hm[-1].start()]
        days.append({"hdr": h.group(0) if h else None, "gz": (h.group(1).replace("已", "己") + h.group(2).replace("已", "巳").replace("末", "未").replace("于", "子")) if h else None,
                     "jc": h.group(5) if h else None, "bao": h.group(4) if h else None, "body": tail})
    months[m] = {"juan": juan, "head_text": txt[: idx[0]] if idx else txt, "days": days}

json.dump(months, open(f"{S}/yb_raw.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
for m, v in months.items():
    gz = [d["gz"] for d in v["days"]]
    print(m, "days", len(gz), "no-hdr", gz.count(None), "seq-breaks", sum(1 for i in range(1, len(gz)) if gz[i] and gz[i - 1] and JIAZI.index(gz[i]) != (JIAZI.index(gz[i - 1]) + 1) % 60))
