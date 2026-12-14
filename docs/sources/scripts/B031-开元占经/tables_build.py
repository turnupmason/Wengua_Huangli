"""B031《开元占经》卷一至三十 机读表构建＋自检（S4/S5）。
输入：docx_lines.py 生成的全文行文件（1 444 行）。输出 docs/sources/data/B031-<表>.json 与同名 .txt。
用法：python -X utf8 -P -E tables_build.py <lines.txt> [<周髀算经.docx>]
自检结果打印到标准输出，并写进每个 json 的 "check" 字段。原文照录，疑误不改（核定见 books/B031/yiwu.md）。"""
import json, os, re, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.normpath(os.path.join(HERE, "..", "..", "data"))
L = open(sys.argv[1], encoding="utf-8").read().split("\n")
assert len(L) == 1444, len(L)
line = lambda n: L[n - 1]
GZ = [a + b for a, b in zip("甲乙丙丁戊己庚辛壬癸" * 6, "子丑寅卯辰巳午未申酉戌亥" * 5)]
ZHI = "子丑寅卯辰巳午未申酉戌亥"
MON = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
MONRE = r"(正|十一|十二|二|三|四|五|六|七|八|九|十)"
STATUS = "AI 录入整理；创始人 2026-12-06 授权默认审定"
REPORT = []


def save(name, title, src, rows, cols, check, note=""):
    doc = {"book": "B031 开元占经", "table": title, "source": src, "columns": cols, "rows": rows,
           "check": check, "note": note, "status": STATUS}
    p = os.path.join(DATA, f"B031-{name}")
    json.dump(doc, open(p + ".json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(p + ".txt", "w", encoding="utf-8") as f:
        f.write(f"B031《开元占经》{title}\n出处：{src}\n" + (f"说明：{note}\n" if note else "") + "\n")
        f.write("　|　".join(cols) + "\n")
        for r in rows:
            f.write("　|　".join("" if r.get(c) is None else str(r.get(c)) for c in cols) + "\n")
        f.write("\n自检：\n" + "\n".join("- " + c for c in check) + f"\n\n{STATUS}\n")
    REPORT.append(f"{name}: {len(rows)} 行；" + "；".join(check))


# ---------- 1. 二十四气晷长六家（卷五 日晷影，行 190–196） ----------
CNUM = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}


def cn2(s):
    if not s:
        return 0
    if s == "十":
        return 10
    if "十" in s:
        a, b = s.split("十")
        return (CNUM.get(a, 1) if a else 1) * 10 + (CNUM.get(b, 0) if b else 0)
    return CNUM[s]


def chi(s):
    """「一丈二尺五寸小分五」→ 分（1 丈＝1000 分，小分＝1/6 分）；不能解析返回 None。"""
    t = s.replace("长", "").replace("景", "").replace("铜表", "")
    m = re.fullmatch(r"(?:(一)?丈)?(?:([一二三四五六七八九十]+)尺)?(?:([一二三四五六七八九十]+)寸)?"
                     r"(?:([一二三四五六七八九十]+)分)?(?:小分([一二三四五六七八九]?)|([一二三四五六七八九]))?", t)
    if not m or not t:
        return None
    zhang = 1 if "丈" in t else 0
    v = zhang * 1000 + cn2(m[2]) * 100 + cn2(m[3]) * 10 + cn2(m[4])
    xf = CNUM.get(m[5] or m[6] or "", 0)
    return round(v + xf / 6, 4)


QI = ["冬至", "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨", "立夏", "小满", "芒种",
      "夏至", "小暑", "大暑", "立秋", "处暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪"]
txt = "".join(L[188:196]).replace("〉〈", "")
rows = []
for i, q in enumerate(QI):
    if q == "冬至":
        m = re.search(r"又曰冬至晷长([^〈]+)〈按(.*?)〉", txt)
    else:
        m = re.search(q + r"(?:〈[^〉]*〉)?晷长([^〈]+)〈(?:按|案)(.*?)〉", txt)
    assert m, q
    r = {"序": i + 1, "气": q, "易纬": m[1].strip()}
    note = m[2]
    for k, pat in [("周髀", r"周髀(?:曰)?(?:长)?(.*?)(?=刘向|何承天|$)"), ("刘向", r"刘向长(.*?)(?=何承天|$)"),
                   ("何承天", r"何承天(?:长)?(.*?)(?=祖暅|$)"), ("祖暅", r"祖暅(?:铜表)?(?:长)?(.*?)(?=今历|$)"),
                   ("今历", r"今历(?:景)?(?:长)?(.*?)$")]:
        mm = re.search(pat, note)
        r[k] = mm[1].strip() if mm else ""
    rows.append(r)
cols6 = ["易纬", "周髀", "刘向", "何承天", "祖暅", "今历"]
for r in rows:
    for k in cols6:
        r[k + "_分"] = chi(r[k]) if r[k] else None
dist = lambda r: min(r["序"] - 1, 25 - r["序"])  # 距冬至的气数
chk = []
unparsed = [f"{r['气']}{k}「{r[k]}」" for r in rows for k in cols6 if r[k] and r[k + "_分"] is None]
chk.append(f"144 格中有数 {sum(1 for r in rows for k in cols6 if r[k])} 格，不能折算 {unparsed or '无'}")
bad = [f"{r['气']}（{r['易纬']}）" for r in rows if r["易纬_分"] != 1300 - 96 * dist(r)]
chk.append(f"易纬按冬至一丈三尺、每气损益九寸六分推算：不合 {bad or '无'}（小暑见 yiwu N06）")
if len(sys.argv) > 2:
    x = zipfile.ZipFile(sys.argv[2]).read("word/document.xml").decode("utf-8")
    zt = "\n" + "\n".join("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p)) for p in re.findall(r"<w:p[ >].*?</w:p>", x, flags=re.S))
    zb = {}
    for q in QI:
        qq = "启蛰" if q == "惊蛰" else q
        m = re.search(r"\n" + qq + r"(?:晷长)?([丈一二三四五六七八九十尺寸分]+)(?:，小分([一二三四五六七八九]?))?", zt)
        if m:
            zb[q] = chi(m[1] + ("小分" + m[2] if m[2] else ""))
    diff = [f"{r['气']}（本书「{r['周髀']}」，B029 折 {zb.get(r['气'])} 分）" for r in rows if r["周髀_分"] != zb.get(r["气"])]
    chk.append(f"周髀一栏与 B029《周髀算经》逐气比对：{24 - len(diff)} 气相合，不合 {len(diff)} 气：{'；'.join(diff)}"
               "。其中小暑、秋分是 B029 交付本脱衍（B029 yiwu T10），其余 8 气是本书转引之误（yiwu Y080、Y082–Y084、Y086、N02–N05；B029 yiwu T01–T09）")
theo = lambda k: round(1350 - (99 + 1 / 6) * k, 4)
bad = [r["气"] for r in rows if r["周髀_分"] is not None and abs(r["周髀_分"] - theo(dist(r))) > 0.01]
chk.append(f"周髀按「气损益九寸九分六分分之一」推算：不合 {bad or '无'}")
for k in ["何承天", "祖暅", "今历"]:
    asym = [f"{rows[a]['气']}{rows[a][k]}／{rows[24 - a]['气']}{rows[24 - a][k]}"
            for a in range(1, 12) if rows[a][k + "_分"] != rows[24 - a][k + "_分"]]
    chk.append(f"{k}前后对称节气不等：{'；'.join(asym) or '无'}（见 yiwu N07–N10）")
save("guiying", "二十四气晷长六家对照（卷五 日占一·日晷影）",
     "全文行 190–196；易纬正文，小注「按」列周髀、刘向、何承天、祖暅、今历",
     rows, ["序", "气"] + cols6 + [c + "_分" for c in cols6], chk,
     "「_分」列为折算成分（1 丈＝1000 分，小分＝1/6 分）；原文照录，疑误不改，见 books/B031/yiwu.md")

# ---------- 2. 河图十二月日躔（卷五 日行度，行 183） ----------
m = re.search(r"推历考宿(.*?)　", line(183))
rows = [{"月": a + "月", "日躔": b} for a, b in re.findall(MONRE + r"月在([^正二三四五六七八九十]+)", m[1])]
order = ["营室", "奎", "胃", "毕", "东井", "柳", "翌", "角", "房", "尾", "斗", "牵牛"]
chk = [f"12 个月齐全：{len(rows) == 12}", f"宿序与日行东行次序一致（每月约行两宿半）：{[r['日躔'] for r in rows] == order}"]
save("hetu-rizhan", "河图十二月日躔宿（卷五 日行度）", "全文行 183：天元十一月甲子夜半朔日月俱起牵牛初度", rows, ["月", "日躔"], chk)

# ---------- 3. 日月五星行道（行 183–184） ----------
s = line(183)[line(183).find("河图曰日月五星同道"):]
hetu = s[:s.find("洛书曰")]
luo = s[s.find("洛书曰"):] + line(184)
luo = luo[:luo.find("在上者为北")]
rows = []
for seg in re.split(r"行历|行", luo.replace("洛书曰日月五星", "").replace("张内十八尺翌", "张内十八尺行翌")):  # 原文「翌」前漏「行」
    mm = re.match(r"(.+?)(内|外|中|两股间)([一二三四五六七八九十]+尺)?$", seg)
    if mm:
        rows.append({"书": "洛书", "宿": mm[1], "位": mm[2], "尺": mm[3] or ""})
    elif seg.strip():
        mm = re.match(r"(.+?)(内|外)([一二三四五六七八九十]+尺)?(.+?)(内|外)([一二三四五六七八九十]+尺)?$", seg)
        if mm:  # 「翌内十六尺」前漏「行」，与张连写
            rows.append({"书": "洛书", "宿": mm[1], "位": mm[2], "尺": mm[3] or ""})
            rows.append({"书": "洛书", "宿": mm[4], "位": mm[5], "尺": mm[6] or ""})
h = hetu.replace("河图曰日月五星同道过", "").replace("此日月五星行常道也", "")
for piece in re.split(r"(?=贯|出)|(?<=尺)", h):
    if piece.startswith("贯"):
        rows.append({"书": "河图", "宿": piece[1:].replace("复至牛", ""), "位": "贯（正当其道）", "尺": ""})
        continue
    mm = re.match(r"出?(.+?)(?:皆行其)?(南|北)(?:之)?([一二三四五六七八九十丈]+尺)$", piece)
    if mm:
        rows.append({"书": "河图", "宿": mm[1], "位": mm[2], "尺": mm[3]})
    elif piece.strip():
        rows.append({"书": "河图", "宿": piece.lstrip("出"), "位": "", "尺": ""})
SU = ['角', '亢', '氐', '房', '心', '尾', '箕', '斗', '牛', '女', '虚', '危', '室', '璧', '奎', '娄', '胃', '昴', '毕', '觜', '参', '井', '鬼', '柳', '七星', '张', '翌', '轸']
luosu = "".join(r["宿"] for r in rows if r["书"] == "洛书")
chk = [f"洛书列 {sum(1 for r in rows if r['书'] == '洛书')} 宿（应 28），缺：{[x for x in SU if x not in luosu]}（见 yiwu Y069）",
       f"河图列 {sum(1 for r in rows if r['书'] == '河图')} 组，贯（正当其道）者：{'、'.join(r['宿'] for r in rows if r['位'].startswith('贯'))}"]
save("xingdao", "日月五星行道：河图宿南北尺数、洛书宿内外尺数（卷五 日行度）", "全文行 183–184", rows, ["书", "宿", "位", "尺"], chk,
     "河图「牵牛女虚危室璧奎娄胃昴皆行其南之九尺」合为一组；洛书「在上者为北」")

# ---------- 4. 六十甲子日蚀（卷十 日六甲蚀三，行 462–470） ----------
t = "".join(L[461:471])
d = {g: {"干支": g, "潜潭巴": "", "京房": ""} for g in GZ}
for src, g, body in re.findall(r"(春秋[潜濳]潭巴|京氏易传|京房易传|京氏|京房)曰(..)日日?蚀(?:者)?(.*?)(?=　|春秋[潜濳]潭巴曰|京氏曰|京房曰|$)", t):
    if g in d:
        k = "潜潭巴" if "潭巴" in src else "京房"
        d[g][k] = (d[g][k] + "；" if d[g][k] else "") + body.strip()
rows = list(d.values())
miss_q = [r["干支"] for r in rows if not r["潜潭巴"]]
miss_j = [r["干支"] for r in rows if not r["京房"]]
chk = [f"60 干支；潜潭巴缺 {len(miss_q)}：{'、'.join(miss_q) or '无'}", f"京房缺 {len(miss_j)}：{'、'.join(miss_j) or '无'}",
       "缺项是交付本段落断续处脱文（行 463/464 等行首行尾残字），不补"]
save("liushi-rishi", "六十甲子日蚀占（卷十 日六甲蚀三：春秋潜潭巴、京房）", "全文行 462–470", rows, ["干支", "潜潭巴", "京房"], chk)

# ---------- 5. 十二月日蚀（卷十 日十二月蚀二，行 457–461） ----------
t = "".join(L[457:461])
d = {m_: {"月": m_ + "月"} for m_ in MON}
for src, mo, body in re.findall(r"(京氏易传|京房易传|石氏|陈卓)曰" + MONRE + r"月日蚀(.*?)(?=　|京氏易传曰|京房易传曰|石氏曰|陈卓曰|$)", t):
    k = "京房" if "京" in src else src
    d[mo][k] = (d[mo].get(k, "") + "；" if d[mo].get(k) else "") + body.strip()
rows = [d[m_] for m_ in MON]
chk = [f"{k}缺月：{[r['月'] for r in rows if not r.get(k)] or '无'}" for k in ["京房", "石氏", "陈卓"]]
chk.append("陈卓对国：" + "".join(r["月"] + (r.get("陈卓", "?")[:1]) for r in rows))
save("shieryue-rishi", "十二月日蚀占（卷十 日十二月蚀二：京房易传、石氏、陈卓）", "全文行 457–461", rows, ["月", "京房", "石氏", "陈卓"], chk)

# ---------- 6. 十二辰日蚀（卷十 日十二辰蚀四，行 473） ----------
t = line(473)
rows = [{"日支": z, "国": guo, "死期": q} for z, guo, q in
        re.findall(r"([子丑寅卯辰巳午未申酉戌亥])日日蚀(?:者)?(.+?)王死期在(.+?月.+?月)", t)]
yu = re.findall(r"日蚀(...)(.)域招谋者(.+?)也", t)
chk = [f"十二支齐全且依次：{''.join(r['日支'] for r in rows) == ZHI}",
       "日支相冲者死期相同（子午五月十一月、丑未六月十二月……）：" + str(all(r["死期"] == rows[(i + 6) % 12]["死期"] for i, r in enumerate(rows))),
       "感精符五行域：" + "；".join(f"{a}{b}域→{c}" for a, b, c in yu),
       "魏氏异说（小注）：辰日越王死、酉日吴国王死"]
save("shierchen-rishi", "十二辰日蚀对国与死期（卷十 日十二辰蚀四：孝经雌雄图；感精符五行域）", "全文行 473", rows, ["日支", "国", "死期"], chk)

# ---------- 7. 太阴所在与岁星所居（卷二十三，行 994） ----------
s = line(994)
s = s[s.find("春秋纬曰太阴在亥"):s.find("运之常也")]
rows = [{"太阴": a, "岁星所居": b} for a, b in re.findall(r"太阴在(.)岁星居(.+?)(?=太阴|$)", s)]
chk = [f"12 辰：{len(rows) == 12}；太阴次序 {''.join(r['太阴'] for r in rows)}（原文「已」「戍」即巳、戌，yiwu Y364）",
       "所居宿相接：角亢→氐房心→尾箕→斗牵牛→须女虚危→营室东壁→奎娄→胃昴毕→觜参伐→东井舆鬼→柳九（七）星张→翼轸，二十八宿各一见（「九星」当作「七星」）"]
save("taiyin-suixing", "太阴所在与岁星所居（卷二十三 岁星名主一，春秋纬）", "全文行 994", rows, ["太阴", "岁星所居"], chk,
     "原文照录（「已」「戍」「柳九星张」未改，核定见 yiwu Y364）")

# ---------- 8. 月十干蚀（卷十七，行 848） ----------
s = line(848)
a, b = s.split("司马迁天官书曰")
GAN = r"(甲乙|丙丁|戊巳|庚辛|壬癸)"
rows = [{"日干": g.replace("巳", "己"), "洛书（年成）": v.strip()} for g, v in
        re.findall(GAN + r"(?:日)?蚀(.*?)(?=(?:甲乙|丙丁|戊巳|庚辛|壬癸)|$)", a.replace("洛书曰月以", ""))]
geo = {g.replace("巳", "己"): v.strip() for g, v in re.findall(GAN + r"(.*?)(?=(?:甲乙|丙丁|戊巳|庚辛|壬癸)|月蚀皆|$)", b.replace("月蚀甲乙", "甲乙"))}
for r in rows:
    r["天官书（地域）"] = geo.get(r["日干"], "")
chk = [f"五组日干齐全：{len(rows) == 5 and all(r['天官书（地域）'] for r in rows)}", "原文「戊巳」读作「戊己」（yiwu Y323）"]
save("yueshi-shigan", "月十干蚀（卷十七 月十干蚀十三：洛书年成、天官书地域）", "全文行 848", rows, ["日干", "洛书（年成）", "天官书（地域）"], chk)

# ---------- 9. 月十二月蚀（卷十七，行 843–846） ----------
s = "".join(L[842:846]).replace("荆州占曰", "　荆州占曰").replace("京房", "　京房")
d = {m_: {"月": m_ + "月"} for m_ in MON}
src = "荆州占"
for seg in s.split("　"):
    mm = re.match(r"(荆州占|帝览嬉)曰", seg)
    if mm:
        src, seg = mm[1], seg[mm.end():]
    for mo, body in re.findall(MONRE + r"月(?:月)?蚀(.*?)(?=(?:正|十一|十二|二|三|四|五|六|七|八|九|十)月(?:月)?蚀|$)", seg):
        d[mo][src] = (d[mo].get(src, "") + "；" if d[mo].get(src) else "") + body.strip()
rows = [d[m_] for m_ in MON]
chk = [f"{k}缺月：{[r['月'] for r in rows if not r.get(k)] or '无'}" for k in ["荆州占", "帝览嬉"]]
chk.append("荆州占原文只有正月、十二月条，不是脱漏；十二月条下「尽乃以日辰占其野」是错简（yiwu Y322）")
save("yueshi-shieryue", "月十二月蚀（卷十七 月十二月蚀十二：荆州占、帝览嬉）", "全文行 843–846", rows, ["月", "荆州占", "帝览嬉"], chk)

print("\n".join(REPORT))
