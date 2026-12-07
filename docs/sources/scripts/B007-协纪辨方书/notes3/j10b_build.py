# build j10b-11.json from j10b_draft.txt and diff against 刘本 files
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
L = [l.rstrip("\n") for l in open(f"{S}/notes3/j10b_draft.txt", encoding="utf-8")]
sp = lambda s: [x for x in s.split("、") if x]
ents, evs, pz, tbl, diffs, closing, baiji = [], [], [], {}, [], "", []
cur = None
for l in L:
    if l.startswith("@百忌日|"):
        pg = int(l.split("|")[1].split()[0])
        for m in re.finditer(r"([甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥])日忌([^、]+?)(?=、[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]日忌|。)", l):
            baiji.append({"day": m.group(1), "ji": m.group(2), "page": pg})
        cur = None; continue
    if l.startswith("@E"):
        n, p = l[2:].split("|"); cur = {"name": n, "page": p, "yi": [], "ji": [], "note": ""}; evs.append(cur); continue
    if l.startswith("@"):
        n, p = l[1:].split("|"); cur = {"shen": sp(n), "page": p, "yi": [], "ji": [], "cond": "", "notes": []}; ents.append(cur); continue
    if l.startswith("PZ"):
        pz.append(l.split(" ", 1)[1]); continue
    if l.startswith("TBL "):
        name, body = l[4:].split("：", 1)
        if name.startswith("表头"): tbl["header"] = body; continue
        name = name.split("（")[0]
        row = {}
        for cell in body.split("｜"):
            col, _, c = cell.partition(" ")
            row[col] = [] if c.strip() in ("", "—") else [g.split() for g in c.split("；")]
        tbl[name] = {c: row.get(c, []) for c in ["上", "上次", "中", "中次", "下", "下次"]}; continue
    if l.startswith("CLOSING:"): closing = l[8:]; continue
    if cur is None or ":" not in l[:3]: continue
    k, v = l.split(":", 1)
    if k == "D": diffs.append((cur.get("name") or "、".join(cur["shen"]), cur["page"], v))
    if "name" in cur:
        if k == "Y": cur["yi"] = sp(v)
        elif k == "J": cur["ji"] = sp(v)
        elif k == "YA": cur["yi_also"] = v
        elif k in ("N", "M", "D"): cur["note"] += ("；" if cur["note"] else "") + v
    else:
        if k == "Y": cur["yi"] = sp(v)
        elif k == "J": cur["ji"] = sp(v)
        elif k == "C":
            cur["cond"] += ("；" if cur["cond"] else "") + v
            w, _, t = v.partition(" => ")
            if w.startswith("止不忌"): cur["bu_ji"] = sp(t)
            if w.startswith("止注"): cur["zhi_zhu"] = sp(t.split("（")[0])
            if w.startswith("不注") and "bu_zhu" not in cur: cur["bu_zhu"] = sp(t)
        else: cur["notes"].append(f"{k}:{v}")
out = {"source": "孙正治注译《协纪辨方书》中册（中医古籍出版社2012）PDF p46-97（书页454-505）：卷十 宜忌（月害至百忌日、宜忌等第表、铺注条例）、卷十一 用事；据页面影像录入",
       "label": "j10b-11", "entries": ents, "baiji_ri": baiji,
       "dengdi_table": {"page": "75-76", "cols": ["上", "上次", "中", "中次", "下", "下次"], "header": tbl.pop("header"), "rows": tbl,
                        "cell_format": "每格为若干组，组=[月份, 所值神…]；照印录",
                        "notes": ["表头末栏孙本印「下次」，释语「凶叠大凶，遇下下德亦诸事皆忌」（衍「下下」）；即正文之「最下」、刘本之「下下」", "闭日行印作「闭目」", "月厌·中「寅申月 戊日」为「成日」之误", "大时·下「子午酉月 收日」与中次重出，末栏「收日 卯月 月刑」应属「下」（正文：卯月值月刑从月刑论；月刑行卯月收日大时在「下」）——孙本排印误", "月害行置于「中」「中次」两栏，与正文合（刘本录在上次、中）"]},
       "puzhu_tiaoli": pz, "lists": None,
       "lists_note": "孙本卷十一卷首（p82）只有序，不印御用六十七事/民用三十七事/通书六十事清单",
       "events": evs, "closing_anyu": closing}
json.dump(out, open(f"{S}/notes3/j10b-11.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("entries", len(ents), "events", len(evs), "pz", len(pz), "baiji", len(baiji), "tblrows", len(tbl), "manual diffs", len(diffs))

# ---- auto diff vs 刘本
A = {"整容剃头": ["整容", "剃头"], "行幸遣使": ["行幸", "遣使"], "招贤举正直": ["招贤", "举正直"], "诏贤举正直": ["招贤", "举正直"],
     "伐木栽种": ["伐木", "栽种"], "覃恩肆赦": ["覃恩", "肆赦"], "庆赐赏贺": ["庆赐", "赏贺"], "捕捉畋猎": ["捕捉", "畋猎"],
     "祭礼": ["祭祀"], "求福": ["求嗣"], "求医疗目": ["求医疗病"], "安抚过境": ["安抚边境"], "恤孤茕": ["恤孤惸"],
     "平治道涂": ["平治道途"], "安碓碨": ["安碓硙"], "宣布政事": ["宣布政事"]}
def atoms(xs):
    o = set()
    for x in xs:
        x = re.sub(r"（.*?）", "", x)
        o.update(A.get(x, [x]))
    return o
Y = json.load(open(f"{R}/B007-p350-384.json", encoding="utf-8"))
U = json.load(open(f"{R}/B007-p385-399.json", encoding="utf-8"))
liu = {}
for e in Y["entries"]:
    liu.setdefault(e["shen"][0], []).append(e)
rows = []
def cmp(tag, a, b, where, pg):
    x, y = atoms(a), atoms(b)
    if x != y: rows.append((where, pg, tag, sorted(y - x), sorted(x - y)))  # (only 刘, only 孙)
for e in ents:
    k = e["shen"][0]
    cand = liu.get(k, [])
    cand = [c for c in cand if not (k == "收日" and c["page"] == 357) and not (k == "平日" and c["page"] == 356)]
    if not cand: rows.append(("、".join(e["shen"]), e["page"], "刘本无对应条", [], [])); continue
    c = cand[-1]
    cmp("忌", e["ji"], c["ji"], "、".join(e["shen"]), e["page"])
    cmp("宜", e["yi"], c["yi"], "、".join(e["shen"]), e["page"])
    lb = next((x.get("bu_ji") for x in c["cond"] if "bu_ji" in x and x["when"].startswith("止不忌")), None)
    if lb is not None or "bu_ji" in e: cmp("止不忌", e.get("bu_ji", []), lb or [], "、".join(e["shen"]), e["page"])
    lz = next((x.get("yi") for x in c["cond"] if x.get("when", "").startswith("止注")), None)
    if lz is not None or "zhi_zhu" in e: cmp("止注", e.get("zhi_zhu", []), lz or [], "、".join(e["shen"]), e["page"])
    lbz = next((x.get("bu_zhu") for x in c["cond"] if "bu_zhu" in x), None)
    if lbz is not None or "bu_zhu" in e: cmp("不注", e.get("bu_zhu", []), lbz or [], "、".join(e["shen"]), e["page"])
le = {e["name"]: e for e in U["events"]}
for e in evs:
    c = le.get(e["name"])
    if not c: rows.append((e["name"], e["page"], "刘本无此条", [], [])); continue
    cmp("宜", e["yi"], c["yi"], e["name"], e["page"]); cmp("忌", e["ji"], c["ji"], e["name"], e["page"])
for n in le:
    if n not in {e["name"] for e in evs}: rows.append((n, "-", "孙本无此条", [], []))
# 等第表
lt = Y["dengdi_table"]["rows"]; cols = ["上", "上次", "中", "中次", "下", "下次"]
for r, row in tbl.items():
    lr = lt.get(r)
    for i, col in enumerate(cols):
        s = sorted("".join(g) for g in row.get(col, []))
        l2 = sorted("".join(t for t in g if t).replace(" ", "") for g in (lr[i] if lr else []))
        if s != l2: rows.append((f"等第表·{r}", "75-76", col, l2, s))
# 铺注条例 / 百忌
lp = Y["puzhu_tiaoli"]
norm = lambda s: re.sub(r"[（(].*?[)）]|[，、。；,\s]|印.*", "", s)
for i, p in enumerate(pz):
    if not any(norm(p)[:18] == norm(q)[:18] for q in lp): rows.append(("铺注条例", "77-78", f"孙本第{i}条无刘本逐字对应", [], [p[:40]]))
lbj = {(b["day"], b["ji"]) for b in Y["baiji_ri"]}; sbj = {(b["day"], b["ji"]) for b in baiji}
if lbj != sbj: rows.append(("百忌日", 74, "差", sorted(lbj - sbj), sorted(sbj - lbj)))
json.dump(rows, open(f"{S}/notes3/j10b_autodiff.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
for r in rows: print(r)
