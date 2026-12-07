"""诸书逐日对照表（G1）：把四部书的「月 × 日干支」逐日表合成一张，供 App 的「诸书对照／查漏补缺」用。

输入（均为本目录已录数据，AI 录入整理；创始人 2026-12-06 授权默认审定）：
- B007《协纪辨方书》月表（B007-yuebiao.json）：吉神、凶神、宜、忌；
- B013《鳌头通书》十二月逐日宜忌（B013-v6-months.json）：吉神、凶神、宜、忌（繁体转简体，t2s_terms.py）；
- B066《诹吉便览》逐日（B066-zhuji.json）：吉神、凶神、宜；
- B079《臞仙肘后神枢》逐月吉凶日（B079-zhuyue.json）：等级。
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
        }
    months[str(m)] = row

out = {
    "source": "诸书逐日对照（月×日干支 720 格）：B007 协纪月表、B013 鳌头通书逐日、B066 诹吉便览逐日、B079 臞仙逐月吉凶日。由 duizhao_build.py 从本目录数据生成；AI 录入整理；创始人 2026-12-06 授权默认审定。",
    "books": {
        "xieji": "《钦定协纪辨方书》卷二十至三十一月表（清乾隆官修）",
        "aotou": "《鳌头通书大全》十二月逐日宜忌（明熊宗立，钟义明校）",
        "zhuji": "《诹吉便览》逐日（清嘉庆，依协纪编的官修速查本）",
        "quxian": "《臞仙肘后神枢》逐月吉凶日（明朱权，成化刊本）",
    },
    "months": months,
}
text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
for p in OUT:
    p.write_text(text, encoding="utf-8", newline="")
print("ok", len(text))
