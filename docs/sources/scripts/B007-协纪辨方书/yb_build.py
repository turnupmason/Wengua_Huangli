# 月表日条 → 结构化（吉神、凶神、宜、忌），切词按词表，记录 OCR 残余
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
D = json.load(open(f"{S}/yb_days.json", encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
FIX = [("纳釆", "纳采"), ("釆", "采"), ("庁", "疗"), ("裁农", "裁衣"), ("裁认", "裁衣"), ("安碓股", "安碓硙"), ("安碓礎", "安碓硙"),
       ("安碓破", "安碓硙"), ("安碓碾", "安碓硙"), ("安碓硬", "安碓硙"), ("安碓根", "安碓硙"), ("苦盖", "苫盖"), ("筑提防", "筑堤防"),
       ("平治道涂", "平治道途"), ("增治道除", "平治道途"), ("袭爵受卦", "袭爵受封"), ("龙爵受封", "袭爵受封"), ("临政新民", "临政亲民"),
       ("嫁亙", "嫁娶"), ("纳蓄", "纳畜"), ("岀", "出"), ("纳婚姻", "结婚姻"), ("結", "结"), ("坚柱", "竖柱"), ("竖拄", "竖柱"),
       ("灾熬", "灾煞"), ("熬", "煞"), ("天史", "天吏"), ("天使", "天吏"), ("月思", "月恩"), ("互墓", "五墓"), ("玄武", "元武"),
       ("扫摇", "招摇"), ("凶柿", "凶神"), ("吉祌", "吉神"), ("谱事不宜", "诸事不宜"), ("掺事不宜", "诸事不宜"), ("裁种", "栽种"),
       ("鸣吠封", "鸣吠对"), ("天君", "天恩"), ("劫余", "劫煞"), ("矗星", "短星"), ("安碓偎", "安碓硙"), ("安稚硝", "安碓硙"), ("±府", "土府"), ("土俯", "土府")] + [('醵祀', '祭祀'), ('祭柘', '祭祀'), ('蔡祀', '祭祀'), ('祭花', '祭祀'), ('缺祀', '祭祀'), ('孃祀', '祭祀'), ('球祀', '祭祀'), ('診祀', '祭祀'), ('上官放任', '上官赴任'), ('破屋坏墙', '破屋坏垣'), ('扫舍字', '扫舍宇'), ('会亲龙', '会亲友'), ('纳来问名', '纳采问名'), ('紺采问名', '纳采问名'), ('纷采问名', '纳采问名'), ('开吏', '天吏'), ('朋建', '月建'), ('安碓艰', '安碓硙'), ('安碓礙', '安碓硙'), ('安碓喂', '安碓硙'), ('安碓®', '安碓硙'), ('安碓段', '安碓硙'), ('安碓砸', '安碓硙'), ('夭火', '天火'), ('嫁当', '嫁娶'), ('嫁警', '嫁娶'), ('攧娶', '嫁娶'), ('同德合', '月德合'), ('针剌', '针刺'), ('祈箱', '祈福'), ('求医疔病', '求医疗病'), ('疔', '疗'), ('日德', '月德'), ('月徳', '月德'), ('徳', '德'), ('诚人口', '进人口'), ('进入口', '进人口'), ('由行', '出行'), ('补壇', '补垣'), ('鸣快', '鸣吠'), ('稣学', '入学'), ('&葬', '安葬'), ('上册蚤封', '上册受封'), ('上册要封', '上册受封'), ('上册菱封', '上册受封'), ('冠歌', '冠带'), ('重旧', '重日'), ('整手忠甲', '整手足甲'), ('经卷', '经络'), ('土券', '立券'), ('喜铸', '鼓铸'), ('身忌', '血忌'), ('身支', '血支'), ('动±', '动土'), ('±', '土'), ('收养', '牧养'), ('气死', '死气'), ('触龙', '触水龙'), ('金田', '金匮')]
EV = json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))["lists"]["通书"]
EV = sorted(set(EV) | {"立券交易", "开仓库出货财", "补垣", "塞穴", "整容", "开渠", "穿井", "修造", "动土", "平治道途"}, key=len, reverse=True)
SH = set(x for e in json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))["entries"] for x in e["shen"])
SH |= {"天罡", "河魁", "大会", "小会", "阴阳交破", "阴阳击冲", "阴阳冲击", "阳破阴冲", "阴道冲阳", "阳错", "阴错", "阴阳俱错", "孤辰",
       "单阴", "纯阴", "孤阳", "纯阳", "岁薄", "逐阵", "行狠", "了戾", "阴位", "三阴", "绝阴", "绝阳", "普护", "四废", "天赦", "触水龙"}
SH = sorted((SH - {"善护"}) - {x for x in SH if x.endswith("日") and x not in ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")},
            key=len, reverse=True)
JUNK = re.compile(r"[钦饮].{0,2}[定疋走].{0,3}库全书[^¶]{0,6}|协纪.{0,2}方书|子[部都]")
PUN = re.compile(r"[、，,。.．:：;；！!「」『』·•\-—_¶'\"“”‘’()（）\[\]【】0-9a-zA-Z/\\|^～~？?=＝:]")


def norm(s):
    s = JUNK.sub("", s)
    for a, b in FIX:
        s = s.replace(a, b)
    return s


def toks(s, vocab):
    s = PUN.sub("", s)
    out, bad, i = [], [], 0
    while i < len(s):
        for v in vocab:
            if s.startswith(v, i):
                out.append(v); i += len(v); break
        else:
            bad.append(s[i]); i += 1
    return out, "".join(bad)


res = {}
for key, v in D.items():
    m, gz = key.split("|")
    if gz == "_head":
        res[key] = {"text": norm(v["body"])}
        continue
    if v["body"] is None:
        res[key] = {"missing": True}
        continue
    b = norm(v["body"])
    b = re.split(r"右六十干支", b)[0]  # 月末总结语与下月表头不属本日
    b = b.replace("诸.事不宜", "诸事不宜")
    km = re.search(r"凶[神柿祌]\s*[:：•「]?|¶凶\s*[:：]", b)
    head = b[: km.start()] if km else b
    hm = re.match(r"^([^:：]{0,16}?)(?:吉神?|甜)\s*[:：「•]?", head) or re.match(r"^([^:：]{0,14}?)[:：「•]", head)
    pre = hm.group(1) if hm else ""
    hdr_full = ((v["hdr"] or "") + pre).replace("¶", "")
    after_ji = head[hm.end():] if hm else head
    flags = []
    if not km:
        flags.append("凶神栏缺（OCR）")
    YJ = re.compile(r"诸事不宜|¶[^¶]{0,8}?(?=宜)|¶[^¶]{0,8}?(?=忌)")
    if km:
        rest = b[km.end():]
        jm = YJ.search(rest)
        jipart = after_ji
        xiongpart, yj = (rest[: jm.start()], rest[jm.start():]) if jm else (rest, "")
    else:
        jm = YJ.search(after_ji)
        jipart, xiongpart, yj = (after_ji[: jm.start()], "", after_ji[jm.start():]) if jm else (after_ji, "", "")
    if not jm:
        flags.append("宜忌栏缺（OCR）")
    # 宜忌栏：凶神栏后第一个 ¶ 起（OCR 常丢「宜」字、或把「宜」认成「忌」）
    if km:
        cut = rest.find("¶")
        xiongpart, yj = (rest[:cut], rest[cut:]) if cut >= 0 else (rest, "")
    yj = yj.strip("¶")
    zs = "诸事不宜" in yj[:12]
    secs = yj.split("忌")  # 用事名无「忌」字，凡「忌」皆为分栏
    if zs:
        yi_s, ji_s = "", yj.split("诸事不宜", 1)[1]
    elif len(secs) >= 3 and len(PUN.sub("", secs[0])) <= 2:  # 首个「忌」乃「宜」之误认
        yi_s, ji_s = secs[1], "".join(secs[2:])
        flags.append("宜字误认作忌（OCR）")
    elif len(secs) >= 2:
        yi_s, ji_s = secs[0], "".join(secs[1:])
    else:
        yi_s, ji_s = yj, ""
    yi_s = re.sub(r"^[^祭祈求上袭会冠出临结纳嫁进移远安解沐剃整疗针裁筑修竖鼓苫经酝开立交扫平破伐捕畋取乘栽牧启]{0,4}?宜?", "", yi_s)
    ji, b1 = toks(jipart, SH)
    xi, b2 = toks(xiongpart, SH)
    yi, b3 = toks(yi_s, EV)
    jj, b4 = toks(ji_s, EV)
    res[key] = {"hdr": hdr_full, "flags": flags, "ji": ji, "xiong": xi, "zhushi_buyi": zs, "yi": yi, "ji_shi": jj,
                "ocr_left": {k: x for k, x in (("ji", b1), ("xiong", b2), ("yi", b3), ("ji_shi", b4)) if x}, "raw": b}

json.dump(res, open(f"{S}/yb_parsed.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
errs = [k for k, x in res.items() if x.get("err")]
left = {k: x["ocr_left"] for k, x in res.items() if x.get("ocr_left")}
print("days", sum(1 for k in res if "_head" not in k), "missing", sum(1 for x in res.values() if x.get("missing")), "err", errs)
print("cells with OCR leftovers", len(left))
from collections import Counter
c = Counter()
for v in left.values():
    for s in v.values():
        c[s] += 1
print(c.most_common(80))
