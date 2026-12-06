# 卷十一、卷十：docx（孙正治本 OCR）与 PDF（刘道超本影像录入）逐条对照
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
U = json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))
Y = json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))
SH = set(x for e in Y["entries"] for x in e["shen"]) | {"普护", "地火", "天后", "天狗", "招摇", "咸池", "生气", "土王用事后", "每月十二日",
                                                       "十五日", "每月一日", "六日", "十九日", "二十一日", "二十三日", "伏社日", "亥子日", "雨水后立夏前",
                                                       "霜降后立春前", "立冬后立春前"}
EVS = set(e for x in Y["entries"] for e in x["yi"] + x["ji"])
VOC = sorted(SH | EVS | {"无"}, key=len, reverse=True)
FIX = [("有德合", "月德合"), ("天史", "天吏"), ("月思", "月恩"), ("互墓", "五墓"), ("劫余", "劫煞"), ("纳釆", "纳采"), ("釆", "采"),
       ("茕", "惸"), ("±", "土")]


def toks(s):
    for a, b in FIX:
        s = s.replace(a, b)
    s = re.sub(r"[\s、，,。.．;；:：「」]", "", s)
    out, i, bad = [], 0, ""
    while i < len(s):
        for v in VOC:
            if s.startswith(v, i):
                out.append(v); i += len(v); break
        else:
            bad += s[i]; i += 1
    return out, bad


lines = [re.sub(r"^\[\d+\]\s*", "", l).strip() for l in open(f"{S}/juan/j11.txt", encoding="utf-8")]
lines = [l for l in lines if l and not l.startswith(("|", "<", "【")) and "库全书" not in l]
ev, cur = {}, None
for l in lines:
    l2 = re.sub(r"^宣", "宜", l)
    if l2.startswith(("宜", "忌")) and cur:
        k = "yi" if l2[0] == "宜" else "ji"
        if "宜定日" in l2 and "冠带" in l2:  # docx 把冠带标题挤到宜行之后
            cur = "冠带"; ev[cur] = {"yi": ["定日"], "ji": []}; continue
        ev[cur][k] += toks(l2[1:])[0]
    elif len(l2) <= 16 and not l2.startswith(("又", "右", "按")):
        cur = re.sub(r"[（(].*?[)）]|\s", "", l2)
        ev.setdefault(cur, {"yi": [], "ji": []})
diffs = []
for e in U["events"]:
    n = e["name"]
    d = ev.get(n) or next((v for k, v in ev.items() if k and (k in n or n in k)), None)
    if d is None:
        diffs.append((n, "docx 无此条", [], []))
        continue
    for f in ("yi", "ji"):
        a = set(t for t in e[f] if t != "无")
        b = set(t for t in d[f] if t != "无")
        if a != b:
            diffs.append((n, f, sorted(a - b), sorted(b - a)))
print("卷十一 PDF 条目", len(U["events"]), "docx 条目", len(ev), "不合", len(diffs))
for x in diffs:
    print("  ", x)
json.dump(diffs, open(f"{S}/j11_diff.json", "w", encoding="utf-8"), ensure_ascii=False)

# 卷十：docx 宜/忌行逐条与 PDF 条目最相近者比对
L10 = [re.sub(r"^\[\d+\]\s*", "", l).strip() for l in open(f"{S}/juan/j10.txt", encoding="utf-8")]
cand = []
for l in L10:
    l2 = re.sub(r"^宣", "宜", l)
    if l2[:1] in "宜忌" and "、" in l2:
        cand.append((l2[0], set(toks(l2[1:])[0])))
d10 = []
for e in Y["entries"]:
    for f, key in (("宜", "yi"), ("忌", "ji")):
        a = set(e[key])
        if len(a) < 2:
            continue
        best = max((c for c in cand if c[0] == f), key=lambda c: len(a & c[1]) / len(a | c[1]))
        if best[1] != a:
            d10.append(("、".join(e["shen"]), e["page"], f, sorted(a - best[1]), sorted(best[1] - a)))
print("卷十 宜/忌 列表（≥2 项）不合", len(d10))
for x in d10:
    print("  ", x)
json.dump(d10, open(f"{S}/j10_diff.json", "w", encoding="utf-8"), ensure_ascii=False)
