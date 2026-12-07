"""B087《滴天髓》三段命例的统一标注表（回归测试索引）：用神五行、旺衰档。

用法（仓库根目录；标准库即可；先跑完三段命例脚本）：
  python -X utf8 -I docs/sources/scripts/B087-B088-滴天髓子平真诠/b087_biaozhu.py
输入（都在仓库内）：
  docs/sources/data/B087-p001-p040-mingli.json、B087-renshi-p041-p080.json、B087-renshi-p081-p121.json
  docs/knowledge/bazi/B087/01-p001-p040.md（01 段的任氏取用只写在稿中表格里，取其加粗短语）
输出：docs/sources/data/B087-mingli-biaozhu.json（覆盖重写）
标注办法（不改三段原 JSON，统一字段集中在本表）：
  - 03 段：照抄 renshi_p081_p121.py 里逐条人工标注（method=hand）。
  - 01 段衰旺篇 20 造：稿中明列「太旺／旺极／太衰／衰极」与所喜五行（method=table）。
  - 01 段其余、02 段：按任氏取用短语自动抽取（method=auto）。只在短语明说「以…为用」「用…」「…为用」「用神在…」，
    或从财、从杀、从官、从旺、从强、顺某行时取五行，都没有才看「喜…」「宜…」（不取「运喜」「所喜」「喜神」）；短语里先出现的是两个五行连写（如「火土」「金水」）则留空；「用…被…」「用…则…」「纵用」「不用」「若用」之类不取。
    十神按日干折算五行。旺衰档按关键词（旺极、从强、炎上…／衰极、从杀、弃命…／中和／身旺…／身弱…），
    互相矛盾则留空。src 记下所据短语，便于人工复核；auto 结果未逐条人工核对。
  - 空串＝原文或稿中未明言，不是「无用神」。
自检（assert）：共 517 条（01 段 150＋原注 2、02 段 193、03 段 172），例号不重；字段取值合法；
  抽取器对 01 段衰旺篇 20 造的结果不与稿中「所喜五行」（JSON diandao）矛盾，且至少 18 造抽中（另 2 造短语为两行连写，按规则留空）。
整理：Claude，2026-12-07；AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, os, re, sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
DATA = os.path.join(ROOT, "docs", "sources", "data")
WXS = "木火土金水"
GAN_WX = dict(zip("甲乙丙丁戊己庚辛壬癸", "木木火火土土金金水水"))
ZHI_WX = dict(zip("子丑寅卯辰巳午未申酉戌亥", "水土木木土火火土金金土水"))
WS = {"旺极", "偏旺", "中和", "偏弱", "衰极", ""}
SHENG = {w: WXS[(i + 1) % 5] for i, w in enumerate(WXS)}   # 我生
KE = {w: WXS[(i + 2) % 5] for i, w in enumerate(WXS)}      # 我克
SHENG_ME = {v: k for k, v in SHENG.items()}                 # 生我
KE_ME = {v: k for k, v in KE.items()}                       # 克我


def shishen_wx(word, me):
    if word[0] in "印枭":
        return SHENG_ME[me]
    if word[0] == "财":
        return KE[me]
    if word[0] in "官杀":
        return KE_ME[me]
    if word[0] in "食伤儿":
        return SHENG[me]
    if word[0] in "比劫刃禄":
        return me
    return ""


def elem(clause, me):
    """短语里第一个能定五行的字：五行字、干支、十神；开头两个五行字连写则不定。"""
    for i, ch in enumerate(clause):
        if ch in WXS:
            nxt = clause[i + 1] if i + 1 < len(clause) else ""
            return "" if nxt and nxt in WXS and nxt != ch else ch
        if ch in GAN_WX and i + 1 < len(clause) and clause[i + 1] in ZHI_WX:  # 干支连写，如「申金」以下一字为准
            continue
        if ch in ZHI_WX and clause[i + 1:i + 2] == "中":  # 「丑中辛金」：取所藏之干
            continue
        if ch in GAN_WX:
            return GAN_WX[ch]
        if ch in ZHI_WX:
            return ZHI_WX[ch]
        if me and ch in "印枭财官杀食伤比劫刃禄":
            return shishen_wx(ch, me)
    return ""


PATS = [r"以([^，；。、——]{1,12}?)为用", r"([^，；。、——以]{1,10}?)为用(?!神)", r"用神在([^，；。]{1,8})",
        r"用(?!神)([^，；。——]{1,10})", r"从(财|杀|官|旺|强)", r"顺([木火土金水])",
        r"(?<![运所])(?:喜|宜)(?![神用忌])([^，；。]{1,8})"]


def yong(text, me):
    for p in PATS:
        for m in re.finditer(p, text):
            cl = m.group(1)
            if "被" in cl or "则" in cl or text[max(0, m.start() - 1):m.start()] in ("纵", "不", "难", "若"):
                continue  # 「用官被庚合坏」「纵用甲木」之类是否定或假设，不取
            if p.startswith("从"):
                w = {"财": KE.get(me, ""), "杀": KE_ME.get(me, ""), "官": KE_ME.get(me, ""), "旺": me, "强": me}[cl]
            else:
                w = elem(cl, me)
            if w:
                return w, m.group(0)
    return "", ""


KW = [("旺极", r"旺极|旺之极|从强|从旺|强势|炎上|润下|从革|稼穑|曲直|权在一人|二人同心"),
      ("衰极", r"衰极|弱极|从弱|弱势|从杀|从官|从财|从势|弃命|合而从"),
      ("中和", r"中和"),
      ("偏弱", r"身弱|日主弱|日元弱|虚弱|日元虚|旺中变弱|必作弱推|身衰|身轻"),
      ("偏旺", r"身旺|日主旺|日元旺|身强|日元强|日主强")]


def wangshuai(text):
    hits = {k for k, p in KW if re.search(p, text)}
    if "旺极" in hits:
        hits.discard("偏旺")
    if "衰极" in hits:
        hits.discard("偏弱")
    return hits.pop() if len(hits) == 1 else ""


def main():
    a = json.load(open(os.path.join(DATA, "B087-p001-p040-mingli.json"), encoding="utf-8"))
    b = json.load(open(os.path.join(DATA, "B087-renshi-p041-p080.json"), encoding="utf-8"))
    c = json.load(open(os.path.join(DATA, "B087-renshi-p081-p121.json"), encoding="utf-8"))
    md = open(os.path.join(ROOT, "docs", "knowledge", "bazi", "B087", "01-p001-p040.md"), encoding="utf-8").read()
    bold = {}
    for ln in md.splitlines():
        m = re.match(r"\| (E\d{3}b?) \|", ln)
        if m and m.group(1) not in bold:
            bold[m.group(1)] = "；".join(re.findall(r"\*\*(.+?)\*\*", ln))
    out = []

    def me_of(p):
        return GAN_WX[p[2][0]] if p and len(p) > 2 and p[2] else ""

    # 01 段
    dd = a["diandao"]
    n_table = n_hit = 0
    for x in a["examples"]:
        p = x.get("pillars")
        me = me_of(p)
        txt = bold.get(x["id"], "")
        sec = x["section"]
        row = {"id": "01-" + x["id"], "seg": "01", "page": x["page"], "section": sec, "pillars": p,
               "luck": x.get("dayun", x.get("dayun_printed")), "direction": x.get("direction", "")}
        st = re.match(r"衰旺·(.)(太旺|旺极|太衰|衰极)$", sec)
        w, src = yong(txt, me)
        if st:
            ws = {"太旺": "偏旺", "太衰": "偏弱"}.get(st.group(2), st.group(2))
            yi = dd[st.group(1)][st.group(2)]["yi"]
            assert w in (yi, ""), (x["id"], w, txt)  # 抽取器回归：不得与稿中颠倒表矛盾
            n_hit += w == yi
            row.update(yong_wx=yi, wangshuai=ws, method="table", src="衰旺篇：%s%s；%s" % (st.group(1), st.group(2), src))
            n_table += 1
        else:
            row.update(yong_wx=w, wangshuai=wangshuai(txt), method="auto", src=txt[:60])
        out.append(row)
    for y in a["yuanzhu_examples"]:
        out.append({"id": "01-" + y["id"], "seg": "01", "page": y["page"], "section": y["section"], "pillars": y["pillars"],
                    "luck": [], "direction": "", "yong_wx": "", "wangshuai": "", "method": "none", "src": "原注举例，未论用神"})
    # 02 段
    for x in b["charts"]:
        me = me_of(x["pillars"])
        w, src = yong(x["yongshen"], me)
        out.append({"id": x["id"], "seg": "02", "page": x["page"], "section": x["section"], "pillars": x["pillars"],
                    "luck": x["luck"], "direction": x["direction"], "yong_wx": w,
                    "wangshuai": wangshuai(x["juzhong"] + "；" + x["yongshen"]), "method": "auto",
                    "src": (x["yongshen"] if not src else src)[:60]})
    # 03 段
    for x in c["charts"]:
        out.append({"id": "03-" + x["id"], "seg": "03", "page": x["page"], "section": x["section"], "pillars": x["pillars"],
                    "luck": x["luck"], "direction": x.get("direction", ""), "yong_wx": x["yong_wx"],
                    "wangshuai": x["wangshuai"], "method": "hand", "src": x["yongshen"]})
    # 自检
    assert len(out) == 517 and len({r["id"] for r in out}) == 517, len(out)
    assert n_table == 20 and n_hit >= 18, (n_table, n_hit)  # 两造「宜火土」「宜金水」两行连写，抽取器按规则留空
    for r in out:
        assert r["yong_wx"] == "" or r["yong_wx"] in WXS, r
        assert r["wangshuai"] in WS, r
    stat = {}
    for r in out:
        s = stat.setdefault(r["seg"], [0, 0, 0])
        s[0] += 1
        s[1] += bool(r["yong_wx"])
        s[2] += bool(r["wangshuai"])
    data = {"source": {"title": "滴天髓（任铁樵《滴天髓阐微》）命例统一标注", "ledger": "B087"},
            "pages": "p003–p120",
            "note": "回归测试索引：三段命例的四柱、大运与统一标注（yong_wx 用神五行、wangshuai 旺衰档：旺极／偏旺／中和／偏弱／衰极）。"
                    "method：hand＝03 段逐条人工标注；table＝01 段衰旺篇稿中明列；auto＝按任氏取用短语自动抽取，未逐条人工核对；"
                    "none＝原注举例。空串＝原文或稿中未明言，不是无用神。src 为所据短语。整理者标注，不是原书字段。"
                    "AI 录入整理；创始人 2026-12-06 授权默认审定。",
            "stat": {k: {"条数": v[0], "用神五行已标": v[1], "旺衰档已标": v[2]} for k, v in stat.items()},
            "items": out}
    path = os.path.join(DATA, "B087-mingli-biaozhu.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print("OK", len(out), "条", json.dumps(data["stat"], ensure_ascii=False), "→", path)


if __name__ == "__main__":
    main()
