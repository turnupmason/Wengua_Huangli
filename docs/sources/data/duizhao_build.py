"""诸书逐日对照表（G1）：把四部书的「月 × 日干支」逐日表合成一张，供 App 的「诸书对照／查漏补缺」用。

输入（均为本目录已录数据，AI 录入整理；创始人 2026-12-06 授权默认审定）：
- B007《协纪辨方书》月表（B007-yuebiao.json）：吉神、凶神、宜、忌；
- B013《鳌头通书》十二月逐日宜忌（B013-v6-months.json）：吉神、凶神、宜、忌（繁体转简体，t2s_terms.py）；
- B066《诹吉便览》逐日（B066-zhuji.json）：吉神、凶神、宜；
- B079《臞仙肘后神枢》逐月吉凶日（B079-zhuyue.json）：等级；
- B015《董公选择日要览》十二月 × 建除逐日（B015-dong-yueri.json）：宜、忌（1.14.0 起，D-0010）；
- B085《选择》卷五 薛凤祚《历学会通·中法选择部》逐日（B085-lixue-720.jsonl）：宜、不宜（1.14.0 起，D-0010）。
董公记票（创始人 2026-12-07「不必被《董公选》里苛刻的神煞吓到」）：只记书中点名的事——点名所忌，或原文写「百事／诸事」忌（buyi）；
点名所宜且该干支细判不为凶类者记宜。当日总断、干支细判为凶而未点名此事的，不记票。日下神煞吉凶混列，不拆入吉神／凶神栏。
输出：duizhao-720.json（本目录）与 apps/huangli/server/data/duizhao-720.json（逐字节相同）。
月一律为节气月（1 = 寅月）。运行：python -X utf8 duizhao_build.py
"""
import json
from pathlib import Path

from t2s_terms import T2S, t2s

D = Path(__file__).resolve().parent
OUT = [D / "duizhao-720.json", D.parents[2] / "apps" / "huangli" / "server" / "data" / "duizhao-720.json"]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
CN_MONTH = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]

xieji = json.loads((D / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]
aotou = json.loads((D / "B013-v6-months.json").read_text(encoding="utf-8"))["months"]
zhuji = {d["day"]: d for d in json.loads((D / "B066-zhuji.json").read_text(encoding="utf-8"))["days"]}
quxian = json.loads((D / "B079-zhuyue.json").read_text(encoding="utf-8"))["days"]
lixue = {}
for line in (D / "B085-lixue-720.jsonl").read_text(encoding="utf-8").splitlines():
    r = json.loads(line)
    lixue[(CN_MONTH.index(r["month"]) + 1, r["day"])] = {"jishen": [], "xiongshen": [], "yi": r["yi"], "ji": r["buyi"]}
assert len(lixue) == 720

DONG_BAD = {"凶", "大凶", "不可用", "不吉", "不宜", "不利", "忌用", "忌", "更不吉", "不用（按语）"}
DONG_GOOD = {"上吉", "大吉", "吉", "次吉", "又次吉", "小吉", "可用"}
JIANCHU = "建除满平定执破危成收开闭"
dong = {}
for mo in json.loads((D / "B015-dong-yueri.json").read_text(encoding="utf-8"))["months"]:
    m = mo["month"]
    for day in mo["days"]:
        for gz in (g for g in JIAZI if g[1] == day["zhi"]):
            assert JIANCHU[(ZHI.index(gz[1]) - ZHI.index(ZHI[(m + 1) % 12])) % 12] == day["jianchu"], (m, gz)
            det = day["ganzhi"].get(gz) or day["ganzhi"].get("余" + gz[1]) or {}
            lv = det.get("level") or day["verdict"]
            ji = list(day["ji"])
            ok = lv not in DONG_BAD and (lv in DONG_GOOD or day["verdict"] in DONG_GOOD | {"分干支"})
            yi = list(day["yi"]) if ok else []
            dong[(m, gz)] = {"jishen": [], "xiongshen": [], "yi": yi, "ji": ji,
                             "buyi": any("百事" in t or "诸事" in t for t in ji)}
            # fix14 K1：干支细判原话（「同上」「同甲申」照所指那条展开），只给页面如实说明，不记票（不改等级）
            why = det.get("why") or ""
            keys = list(day["ganzhi"])
            while why == "同上" or (why.startswith("同") and why[1:] in day["ganzhi"]):
                ref = keys[keys.index(next(k for k in keys if day["ganzhi"][k] is det)) - 1] if why == "同上" else why[1:]
                det = day["ganzhi"][ref]
                why = det.get("why") or ""
            if why:
                dong[(m, gz)]["xi"] = why
                dong[(m, gz)]["xl"] = lv
assert len(dong) == 720

assert len(set(T2S)) == len(T2S)
months = {}
for m in range(1, 13):
    a = next(x for x in aotou if x["month"] == CN_MONTH[m - 1])
    row = {}
    for gz in JIAZI:
        x = xieji[str(m)]["日"][gz]
        o = a["byGanzhi"][gz]
        z = zhuji[gz]["months"][m - 1]
        assert z["m"] == m, (gz, m)
        row[gz] = {
            "xieji": {"jishen": x.get("吉神", []), "xiongshen": x.get("凶神", []), "yi": x.get("宜", []), "ji": x.get("忌", []),
                      "buyi": bool(x.get("诸事不宜"))},
            "aotou": {"jishen": [t2s(t) for t in o.get("ji", [])], "xiongshen": [t2s(t) for t in o.get("xiong", [])],
                      "yi": [t2s(t) for t in o.get("yi", [])], "ji": [t2s(t) for t in o.get("ji_", [])]},
            "zhuji": {"jishen": z.get("ji", []), "xiongshen": z.get("xiong", []), "yi": z.get("yi", [])},
            "quxian": quxian[gz][m - 1],
            "dong": dong[(m, gz)],
            "lixue": lixue[(m, gz)],
        }
    months[str(m)] = row

out = {
    "source": "诸书逐日对照（月×日干支 720 格）：B007 协纪月表、B013 鳌头通书逐日、B066 诹吉便览逐日、B079 臞仙逐月吉凶日、B015 董公逐日、B085 历学会通逐日。由 duizhao_build.py 从本目录数据生成；AI 录入整理；创始人 2026-12-06 授权默认审定。",
    "books": {
        "xieji": "《钦定协纪辨方书》卷二十至三十一月表（清乾隆官修）",
        "aotou": "《鳌头通书大全》十二月逐日宜忌（明熊宗立，钟义明校）",
        "zhuji": "《诹吉便览》逐日（清嘉庆，依协纪编的官修速查本）",
        "quxian": "《臞仙肘后神枢》逐月吉凶日（明朱权，成化刊本）",
        "dong": "《董公选择日要览》十二月建除逐日（清嘉庆蒋奇峰序本）",
        "lixue": "《历学会通·中法选择部》逐日宜忌（清薛凤祚；据《古今图书集成·选择部》）",
    },
    "months": months,
}
text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
for p in OUT:
    p.write_text(text, encoding="utf-8", newline="")
print("ok", len(text))
