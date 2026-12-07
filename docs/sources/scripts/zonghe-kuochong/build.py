"""综合评级扩充候选（ZHENGLI 第十二节）：把候选各书的逐月／逐日宜忌统一成「节气月 × 日干支」720 格。

只为估算影响用，不进 App（不改 server/zonghe.ts、不升规则集）。输入均为 docs/sources/data/ 已录数据
（AI 录入整理；创始人 2026-12-06 授权默认审定）：
- dong   B015《董公选择日要览》十二月 × 建除逐日判词（B015-dong-yueri.json）
- lixue  B085《选择》卷五 薛凤祚《历学会通·中法选择部》逐日宜、不宜（B085-lixue-720.jsonl）
- xiangji B011《象吉通书》逐月某事吉日（B011-jiri.json；坐山定局与不分事的上吉、次吉日表不收）
- yongji B078《崇正辟谬永吉通书》卷九至十三逐月某事吉日（B078-j*.json，标题含「吉日」、有十二月行者）
- zhonghua B081《中华择吉》逐月嫁娶吉日（B081-jiaqu-anzang.json）
- aotou_jiri B013《鳌头通书》卷四逐月某事吉日（B013-v4-jiri.json；只作同源比对，鳌头已是五家之一）
吉日表只给「宜」（主栏、外栏都算），表外日记「未提」。董公：点名所忌或「百事／诸事」忌、或该干支细判为凶类者记忌；
点名所宜且细判不为凶者记宜。月一律按节气月（1＝寅月；各书「正月」即立春后）。
运行：python -X utf8 docs/sources/scripts/zonghe-kuochong/build.py  → docs/sources/data/kuochong-720.json
"""
import json
import re
from pathlib import Path

D = Path(__file__).resolve().parents[2] / "data"
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MNO = {k: i + 1 for i, k in enumerate("正 二 三 四 五 六 七 八 九 十 十一 十二".split())}
JIANCHU = "建除满平定执破危成收开闭"
BAD = {"凶", "大凶", "不可用", "不吉", "不宜", "不利", "忌用", "忌", "更不吉", "不用（按语）"}
GOOD = {"上吉", "大吉", "吉", "次吉", "又次吉", "小吉", "可用"}

cells = {m: {gz: {} for gz in JIAZI} for m in range(1, 13)}


def put(book, m, gz, kind, name):
    c = cells[m][gz].setdefault(book, {"yi": [], "ji": []})
    if name not in c[kind]:
        c[kind].append(name)


def expand(tok):
    """「五卯」＝五个卯日；「甲子日吉」去尾字；不成干支的丢弃。"""
    tok = re.sub(r"日吉?$", "", tok.strip())
    if len(tok) == 2 and tok[0] == "五" and tok[1] in ZHI:
        return [g for g in JIAZI if g[1] == tok[1]]
    return [tok] if tok in JIAZI else []


def month_no(k):
    return MNO[k.replace("月", "")]


def event_of(title):
    # 只留表名里的用事字样，供 duizhao ALIASES 包含匹配
    return re.sub(r"[（(].*?[）)]|逐月|考定|考正|吉日|定局|选定|新增补|·", "", title).strip() or title


# 董公
dong = json.loads((D / "B015-dong-yueri.json").read_text(encoding="utf-8"))
for mo in dong["months"]:
    m = mo["month"]
    jzhi = ZHI[(m + 1) % 12]
    for day in mo["days"]:
        for gz in (g for g in JIAZI if g[1] == day["zhi"]):
            assert JIANCHU[(ZHI.index(gz[1]) - ZHI.index(jzhi)) % 12] == day["jianchu"], (m, gz)
            det = day["ganzhi"].get(gz) or day["ganzhi"].get("余" + gz[1]) or {}
            lv = det.get("level") or day["verdict"]
            for t in day["ji"]:
                put("dong", m, gz, "ji", t)
            if lv in BAD:
                put("dong", m, gz, "ji", f"百事（{lv}）")
            elif lv in GOOD or day["verdict"] in GOOD | {"分干支"}:
                for t in day["yi"]:
                    put("dong", m, gz, "yi", t)

# 历学会通
for line in (D / "B085-lixue-720.jsonl").read_text(encoding="utf-8").splitlines():
    r = json.loads(line)
    m = month_no(r["month"])
    for t in r["yi"]:
        put("lixue", m, r["day"], "yi", t)
    for t in r["buyi"]:
        put("lixue", m, r["day"], "ji", t)

# 象吉
for t in json.loads((D / "B011-jiri.json").read_text(encoding="utf-8"))["表"]:
    title = t["篇名"]
    if "坐" in title or "向" in title or title.startswith("十二月") or not t["months"]:
        continue
    ev = event_of(title)
    for src in (t["months"], t.get("extra") or {}):
        for k, days in src.items():
            for tok in days:
                for gz in expand(tok):
                    put("xiangji", month_no(k), gz, "yi", ev)

# 永吉
for f in sorted(D.glob("B078-j*.json")):
    for t in json.loads(f.read_text(encoding="utf-8")).get("tables", []):
        rows = t.get("rows") or []
        if "吉日" not in t["title"] or "凶" in t["title"] or len(rows) < 12 or not str(rows[0][0]).endswith("月"):
            continue
        if not all(str(r[0]).replace("月", "") in MNO for r in rows[:12]):
            continue
        for r in rows:
            k = str(r[0]).replace("月", "")
            if k not in MNO:
                continue
            for cell in r[1:3]:
                for tok in str(cell).split():
                    for gz in expand(tok):
                        put("yongji", MNO[k], gz, "yi", event_of(t["title"]))

# 中华择吉（嫁娶）
for k, days in json.loads((D / "B081-jiaqu-anzang.json").read_text(encoding="utf-8"))["jiaqu_jiri"].items():
    for tok in days:
        for gz in expand(tok):
            put("zhonghua", month_no(k), gz, "yi", "嫁娶")

# 鳌头逐月吉日（只作同源比对）
for name, t in json.loads((D / "B013-v4-jiri.json").read_text(encoding="utf-8"))["逐月吉日"].items():
    for k, v in t.get("月", {}).items():
        for tok in v.get("主", []) + v.get("外", []):
            for gz in expand(tok):
                put("aotou_jiri", month_no(k), gz, "yi", event_of(name))

books = {
    "dong": "《董公选择日要览》（B015）",
    "lixue": "《历学会通·中法选择部》（B085《选择》卷五）",
    "xiangji": "《象吉通书》逐月吉日（B011）",
    "yongji": "《崇正辟谬永吉通书》逐月吉日（B078）",
    "zhonghua": "《中华择吉》逐月嫁娶吉日（B081）",
    "aotou_jiri": "《鳌头通书》卷四逐月吉日（B013，只作同源比对）",
}
out = {"source": "综合评级扩充候选 720 格（docs/sources/scripts/zonghe-kuochong/build.py 生成；AI 录入整理；创始人 2026-12-06 授权默认审定）。只作估算，不进 App。",
       "books": books, "months": {str(m): cells[m] for m in cells}}
(D / "kuochong-720.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="")
cnt = {b: sum(1 for m in cells for gz in cells[m] if b in cells[m][gz]) for b in books}
print("ok", cnt)
