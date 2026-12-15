# B064 年歌 × B011《象吉通书》卷十六「地母经占」逐年逐字互校（去标点后按字对齐）。
# 输出：每年的异文列表 [ {gz, field, b064, b011, ctx, kind} ]；kind：注语（B011 多出的「是某也」一类小注）／异文。
# AI 录入整理；创始人 2026-12-06 授权默认审定。被 b064_build.py 导入。
import difflib, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import b064_common as c

PUNCT = re.compile(r"[，。、；：？！,.\s'·]")
GLOSS = re.compile(r"(是[^是]{1,5}也|[^，。]{1,3}也|木名|油麻|麦也|秧也|稻也|多雨水也|牛多死|豆麻麦贵|此年蚕少|秋夏主雨水多)$")


SAME = str.maketrans("於後", "于后")  # 系统字表不转的两个字，免得算成异文


def strip(s):
    return PUNCT.sub("", s).translate(SAME)


def collate():
    _, ys = c.docx_years()
    b = c.b011_years()
    out = []
    for y in ys:
        gz = y["gz"]
        a_shi = c.jian(y["shi"]).replace(f"太岁{gz}年，", "", 1)
        a_bu = c.jian(y["bu"])
        e = b[gz]
        pairs = [("shi", a_shi, e["shi"]), ("bu", a_bu, e["bu"])] if e["bu"] else [("shi+bu", a_shi + a_bu, e["shi"])]
        for field, A, B in pairs:
            A2, B2 = strip(A), strip(B)
            sm = difflib.SequenceMatcher(None, A2, B2, autojunk=False)
            for op, i1, i2, j1, j2 in sm.get_opcodes():
                if op == "equal": continue
                x, z = A2[i1:i2], B2[j1:j2]
                kind = "注语" if (op == "insert" and GLOSS.search(z)) else "异文"
                out.append({"gz": gz, "field": field, "op": op, "b064": x, "b011": z,
                            "ctx": A2[max(0, i1 - 4):i1] + "【" + x + "】" + A2[i2:i2 + 4], "kind": kind})
    return out, {g: v["taisui"] for g, v in b.items()}


if __name__ == "__main__":
    v, _ = collate()
    print(len(v), sum(1 for x in v if x["kind"] == "注语"))
    for x in v: print(x["gz"], x["field"], x["op"], x["b064"], "|", x["b011"], "|", x["ctx"], x["kind"])
