# Build m07.json: start from OCR draft, apply corrections read off 下册 PDF p72-p91 images (every day re-read on zoom).
import json
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-yuebiao.json"
OUT = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3/m07.json"
d = json.load(open(R, encoding="utf-8"))["months"]["7"]["日"]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
S = lambda s: s.split()
TU = ["平治道途", "平治道涂"]  # 本月图版一律印「道涂」
days = {}
for i, gz in enumerate(JZ):
    v = d[gz]
    days[gz] = {"page": 72 + i // 3, "header": f"{gz}{v['纳音']}{v['日体']}{v['建除']}日",
                "ji": list(v["吉神"]), "xiong": list(v["凶神"]), "yi": list(v["宜"] or []),
                "ji_shi": list(v["忌"] or []), "zhushi_buyi": bool(v.get("诸事不宜")), "extra": ""}
# ---- corrections from the images ----
P = days
P["丁卯"]["xiong"] = S("天吏 致死 五虚 七符 朱雀")          # 印「七符」（当为土符）
P["戊辰"]["yi"].insert(0, "祭祀")
P["甲戌"].update(ji=S("母仓 阳德 守日 天巫 福德 六仪 敬安 司命"), xiong=S("厌对 招摇 天狗 九空"),
                 yi=S("上册受封 上表章 会亲友 裁衣 经络 补垣塞穴 栽种 牧养 纳畜"),
                 ji_shi=S("祭祀 袭爵受封 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 求医疗病 修仓库 开市 立券交易 纳财 开仓库出货财 取鱼 乘船渡水"))
P["丙子"].update(xiong=S("死气 触水龙"),
                 yi=S("祭祀 祈福 求嗣 上册受封 上表章 龙爵受封 会亲友 冠带 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 沐浴 裁衣 修造动土 竖柱上梁 修仓库 经络 酝酿 开市 立券交易 纳财 开仓库出货财 安碓硙 牧养 纳畜 破土 启攒"),
                 ji_shi=S("解除 求医疗病 修置产室 取鱼 乘船渡水 栽种"))
P["丁丑"]["ji"][0] = "同德合"                                  # 印「同德合」（当为月德合）
for gz, k in (("丁丑", "yi"), ("戊寅", "ji_shi")):
    L = P[gz][k]; L[L.index("袭爵受封")] = "龙爵受封"           # 印「龙爵受封」（当为袭爵受封）
for gz in ("癸酉", "乙酉", "丁酉", "己酉", "辛酉"):
    L = P[gz]["xiong"]; L[L.index("元武")] = "玄武"
L = P["癸未"]["ji_shi"]; L.insert(L.index("上表章"), "上册受封"); L.insert(L.index("修仓库"), "竖柱上梁"); L.insert(L.index("牧养"), "栽种")
P["丙戌"]["extra"] = "宜栏首字印作「忌」（「忌上册受封…纳畜」），据体例当为宜"
P["己丑"]["header"] = "己丑霹雳火专扫日"                        # 印「扫」（当为执）
P["壬辰"].update(yi=S("祭祀 祈福 求嗣 上册受封 上表章 会亲友 入学 进人口 解除 裁衣 筑堤防 修造动土 竖柱上梁 修仓库 经络 酝酿 开市 立券交易 纳财 开仓库出货财 安碓硙 牧养 纳畜 安葬"),
                 ji_shi=S("出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 移徙 远回 求医疗病 针刺 开渠 畋猎 取鱼 栽种"))
P["癸巳"]["yi"] = S("祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 解除 裁衣 修造动土 竖柱上梁 修仓库 经络 酝酿 开市 立券交易 纳财 开仓库出货财 捕捉 栽种 牧养 纳畜")
P["戊戌"]["yi"].insert(0, "上册受封")
L = P["壬寅"]["ji_shi"]; L.insert(L.index("移徙"), "进人口")
P["甲辰"]["yi"].insert(0, "祭祀")
for gz in ("甲辰", "丁未"):
    L = P[gz]["ji_shi"]; L[L.index("交易")] = "立券交易"
L = P["丁未"]["ji_shi"]; L.insert(L.index("整手足甲"), "剃头")
P["戊申"]["extra"] = "本日无忌栏"
P["庚戌"]["yi"].insert(0, "上册受封")
L = P["辛亥"]["ji_shi"]; L.insert(L.index("酝酿"), "经络")
P["丙辰"]["ji_shi"].insert(0, "祈福")
L = P["丁巳"]["ji_shi"]; L.insert(L.index("畋猎"), "破屋坏垣")
P["戊午"].update(xiong=S("耗 白虎"), ji_shi=S("求医疗病 苫盖 伐木 破猎 取鱼"))   # 凶神印「耗、白虎」；忌印「破猎」（当为畋猎）
P["庚申"].update(xiong=S("月建 小时 土府 复日 五离 八专 天牢 阳错"),
                 ji_shi=S("祈福 求嗣 上册受封 上表章 会亲友 结婚姻 纳采问名 嫁娶 安床 解除 剃头 整手足甲 求医疗病 筑堤防 修造动土 竖柱上梁 修仓库 经络 立券交易 开仓库出货财 修置产室 开渠穿井 安碓硙 补垣 修饰垣墙 平治道涂 破屋坏垣 伐木 栽种 破土 安葬 启攒"))
for v in days.values():
    for k in ("yi", "ji_shi"):
        v[k] = [TU[1] if x == TU[0] else x for x in v[k]]
head = ("立秋七月节，天道北行，宜向北行，宜修造北方。天德在癸，天德合在戊，月德在壬，月德合在丁、月空在丙，宜修造、取土。"
        "月建在申，月破在寅，月厌在辰，月刑在寅，月害在亥，劫煞在巳，灾煞在午，月煞在未，忌修造、取土。"
        "初八日长星，二十二日短星。立秋前一日四绝，后九日往亡。处暑七月中，日躔在巳宫为七月将，宜用甲丙庚壬时。")
out = {"month": 7, "juan": 26, "pages": [70, 92],
       "head": {"text": "七月：甲己年建壬申，乙庚年建甲申，丙辛年建丙申，丁壬年建戊申，戊癸年建庚申。" + head,
                "zibai": {"孟年": [["黑", "赤", "白"], ["紫", "黄", "白"], ["绿", "碧", "白"]],
                          "仲年": [["白", "绿", "碧"], ["白", "黑", "赤"], ["白", "紫", "黄"]],
                          "季年": [["黄", "白", "紫"], ["碧", "白", "绿"], ["赤", "白", "黑"]]}},
       "days": days,
       "tail": "右六十干支，从建申者，始立秋，终处暑。其神煞吉凶，用事宜忌，具于表。"}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(days))
