# 月表逐日解析（按六十甲子顺序定位日头）→ yb_days.json
import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
Z = [json.loads(l) for l in open(f"{S}/docx/zhong.jsonl", encoding="utf-8")]
X = [json.loads(l) for l in open(f"{S}/docx/xia.jsonl", encoding="utf-8")]
SEG = {1: [(Z, 3962, 4045)], 2: [(Z, 4045, 4129)], 3: [(Z, 4129, len(Z)), (X, 0, 45)], 4: [(X, 45, 129)], 5: [(X, 129, 221)],
       6: [(X, 221, 311)], 7: [(X, 311, 397)], 8: [(X, 397, 503)], 9: [(X, 503, 604)], 10: [(X, 604, 707)], 11: [(X, 707, 803)],
       12: [(X, 803, 884)]}
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
VAR = {"己": "己已巳", "巳": "巳已己", "未": "未末", "子": "子于孑", "戌": "戌戍成", "戊": "戊茂戍", "午": "午牛", "申": "申中", "辰": "辰晨",
       "丁": "丁T", "壬": "壬王", "癸": "癸葵", "酉": "酉西", "庚": "庚康"}


def stream(L, a, e):
    out = []
    for x in L[a:e]:
        if "p" in x:
            out.append(x["p"])
        else:
            for row in x["t"]:
                out += [c for c in row if c.strip()]
    return "¶".join(out)


NY = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()


def gzre(gz):
    return "[" + VAR.get(gz[0], gz[0]) + "][" + VAR.get(gz[1], gz[1]) + "]"


days = {}
for m, segs in SEG.items():
    t = re.sub(r"[ \t\u3000\n]+", "", "¶".join(stream(L, a, e) for L, a, e in segs))
    pos, found = 0, []
    for k, gz in enumerate(JIAZI):
        # 日头：干支后 8 字内有「日」，且其后 12 字内出现 吉/凶 标签或 ¶
        ny = NY[k // 2]
        rx = re.compile("(?:" + gzre(gz) + r"[^¶]{0,8}?[日目曰白冃]|¶(?!" + JIAZI[k ^ 1] + r")[^¶]{1,2}" + ny[:2] + ")")
        mm = rx.search(t, pos)
        # 防止跳太远：不得越过下两日的日头
        nxt = [re.compile(gzre(JIAZI[(k + j) % 60]) + r"[^¶]{0,8}?[日目曰白冃]").search(t, pos) for j in (1, 2)]
        lim = min([n.start() for n in nxt if n] + [len(t)])
        if mm and mm.start() <= lim:
            found.append((gz, mm.start(), mm.end(), mm.group(0)))
            pos = mm.end()
        else:
            found.append((gz, None, None, None))
    for i, (gz, s0, e0, h) in enumerate(found):
        if s0 is None:
            days[(m, gz)] = {"hdr": None, "body": None}
            continue
        nxt = next((f[1] for f in found[i + 1:] if f[1] is not None), len(t))
        days[(m, gz)] = {"hdr": h, "body": t[e0:nxt]}
    days[(m, "_head")] = {"hdr": None, "body": t[: next(f[1] for f in found if f[1] is not None)]}
    print(m, "missing", [gz for gz, s0, *_ in found if s0 is None])

json.dump({f"{m}|{g}": v for (m, g), v in days.items()}, open(f"{S}/yb_days.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
