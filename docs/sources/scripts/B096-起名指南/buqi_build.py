"""B096《起名指南》补齐（2026-12-14，按 docs/sources/STANDARD.md S4）：
1. 把正文里尚未机读的小表录成 docs/sources/data/B096-buyi.json（2026-12-14 逐格对图：p016、p065、p095、p096）；
2. 给 docs/sources/data/B096-*.json 每一份生成同名 .txt 人读版（只由 json 生成，不另录）。

用法：python -X utf8 -I docs/sources/scripts/B096-起名指南/buqi_build.py
自检在同目录 buqi_check.py。
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SRC = {"书名": "起名指南", "著者": "张书岩、王保福", "出版": "群众出版社，1991 年 4 月第 1 版，北京", "台账": "B096",
       "版权": "现代著作，有版权。只录书中列举的字、名、辈字与误写对照（事实），不录论述原文；类别名为整理者概括。"}

BUYI = {
    "source": SRC,
    "pages": "PDF p016、p065、p095、p096（书页 9、58、89、90；书页＝PDF−7 至 p088，p089 起＝PDF−6）",
    "stroke_basis": "不适用：本表不涉笔画",
    "note": "AI 录入整理；创始人 2026-12-06 授权默认审定。2026-12-14 补录：原先只在分段稿里写成文字、未机读的四处小表。逐格对图。",
    "jituo_yongzi": {
        "页": "p016", "书页": 9,
        "说明": "第二章「言志和抒情」：愿望与书中所举用字（书为行文列举，整理成表）",
        "rows": [
            {"愿望": "富贵", "字": ["富", "贵", "福", "禄"]},
            {"愿望": "步步高升", "字": ["升", "昇", "陞", "擢", "举", "登"], "注": "昇、陞书印在括号里，为升的异写"},
            {"愿望": "长寿", "字": ["寿", "延年", "千秋"]},
            {"愿望": "诸事顺利、平安健康", "字": ["吉", "安", "亨", "利", "通", "康", "健", "弃疾", "去病"]},
            {"愿望": "女孩美貌", "字": ["美", "艳", "娇", "嫣", "兰", "梅", "菊", "莲", "荷", "薇"], "注": "兰以下为花名"},
            {"愿望": "伦理道德", "字": ["德", "忠", "孝", "仁", "义", "礼", "智", "信", "温", "良", "恭", "俭", "让"]},
            {"愿望": "延续宗族", "字": ["兴宗", "耀先", "继祖"]},
            {"愿望": "长得结实（北方农村男孩）", "字": ["柱儿", "根", "拴柱", "铁柱", "根柱"], "注": "辛弃疾之子小名「铁柱」"},
        ],
    },
    "xingming_luanxie": {
        "页": "p065", "书页": 58,
        "说明": "第八章第四条「写法始终如一」：名字乱写与姓的误写（每对「本字／误写」）",
        "名字乱写": [["凤", "风"], ["华", "花"], ["桂", "贵"]],
        "名字乱写例": {"本名": "李淑清", "又写": ["李淑青", "李素清", "李淑琴", "李淑卿"]},
        "姓·形近误写": [["侯", "候"], ["杨", "扬"], ["卢", "芦"], ["邢", "刑"], ["董", "懂"], ["隋", "随"]],
        "姓·同音简写": [["萧", "肖"], ["傅", "付"], ["扈", "户"], ["潘", "泮"], ["戴", "代"], ["詹", "占"]],
        "后果例": "刘惠琴汇款单与工作证「刘惠芹」不符，凭户口本才取出",
    },
    "beizi": {
        "页": "p095–p096", "书页": "89–90",
        "四字例": ["忠厚传家", "紫气东来"],
        "毛氏（据《毛泽东家世》）": ["立显荣朝士", "文方运际祥", "祖恩贻泽远", "世代永承昌"],
        "孔氏 50 辈字": ["希言公彦承", "弘闻贞尚衍", "兴毓传继广", "昭宪庆繁祥", "令德维垂佑",
                      "钦绍念显扬", "建道敦安定", "懋修肇益常", "裕文焕景瑞", "永锡世绪昌"],
        "孔氏注": "书说孔子后裔约 100 万人，有人另用不带辈字的大名",
        "贾府（《红楼梦》，单名按偏旁分辈）": [
            {"辈": "水", "名": ["贾源", "贾演"]},
            {"辈": "文", "名": ["贾敷", "贾敬", "贾赦", "贾政", "贾敏"]},
            {"辈": "玉", "名": ["贾珍", "贾琮", "贾琏", "贾珠", "贾环"]},
            {"辈": "草", "名": ["贾蓉", "贾菌", "贾菖", "贾芸", "贾芹", "贾芷"]},
        ],
        "五行序辈": {"次序": ["木", "火", "土", "金", "水"], "说明": "单名按木生火、火生土、土生金、金生水、水生木依次用木、火、土、金、水旁排辈（p096）"},
        "他书异文": "孔氏第 6 字 B093 书页 49、B094 书页 58 作「宏」；第 17 字 B094 作「先」；毛氏第 15 字 B093 书页 49 作「运」。见盘点 books/B096.md 疑点核定。",
    },
}


def fmt(v):
    if isinstance(v, list) and all(not isinstance(x, (dict, list)) for x in v):
        return '、'.join(map(str, v))
    if isinstance(v, list) and all(isinstance(x, list) for x in v):
        return '；'.join('／'.join(map(str, x)) for x in v)
    if isinstance(v, dict) and all(not isinstance(x, (dict, list)) for x in v.values()):
        return '｜'.join(f'{k}={x}' for k, x in v.items())
    return None


def walk(k, v, ind, L):
    pre = '  ' * ind
    s = fmt(v)
    if s is not None or not isinstance(v, (dict, list)):
        L.append(f'{pre}{k}：{s if s is not None else v}')
        return
    L.append(f'{pre}{k}：')
    if isinstance(v, dict):
        for kk, vv in v.items():
            walk(kk, vv, ind + 1, L)
    else:
        for i, x in enumerate(v, 1):
            if isinstance(x, dict):
                L.append(f'{pre}  {i}. ' + '｜'.join(f'{a}={fmt(b) if fmt(b) is not None else (b if isinstance(b, str) else json.dumps(b, ensure_ascii=False))}' for a, b in x.items()))
            else:
                walk(str(i), x, ind + 1, L)


def head(name, j):
    src = j.get('source', {})
    t = src.get('书名') or src.get('title')
    return [f'# {name}（B096《{t}》，张书岩、王保福著，群众出版社 1991）',
            f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {name}.json；人读版由 docs/sources/scripts/B096-起名指南/buqi_build.py 生成',
            f'# 页码：{j.get("pages", "")}', '']


def txt_baijiaxing(j, L):
    L.append(f'共 {j["count"]} 位，不同姓 {j["distinct"]}（200、285 同印「涂」）。每行 10 位：名次姓（PDF 页）')
    e = j['entries']
    for i in range(0, len(e), 10):
        L.append('　'.join(f'{x["名次"]}{x["姓"]}' for x in e[i:i + 10]) + f'　（{e[i]["页"]}）')


def txt_yitizi(j, L):
    L.append(j['note'])
    for k, r in j['restored'].items():
        L.append(f'{k} 恢复：{"".join(r["字"])}（{r["说明"]}）')
    page = None
    for g in j['groups']:
        if g['页码'] != page:
            page = g['页码']
            L.append(f'\n## PDF p{page}（书页 {g["书页"]}）')
        extra = ''.join(f'｛{k}：{"、".join(g[k]) if isinstance(g[k], list) else g[k]}｝' for k in ('1988年恢复为规范字', '1986年类推简化后为规范字', '注') if k in g)
        L.append(f'{g["正体"]}〔{"".join(g["异体"])}〕{extra}')


def txt_jianhuazi(j, L):
    for k in ('note', 'counts'):
        walk(k, j[k], 0, L)
    walk('1964 通知', j['tongzhi_1964'], 0, L)
    cur = None
    for e in j['entries']:
        key = (e['表别'], e.get('字母'))
        if key != cur:
            cur = key
            L.append(f'\n## {e["表别"]} {e.get("字母") or ""}（{e["页"]}）')
        rest = '｜'.join(f'{k}={v}' for k, v in e.items() if k not in ('简', '繁', '表别', '字母', '页'))
        L.append(f'{e["简"]}〔{"".join(e["繁"])}〕' + (f'　{rest}' if rest else ''))


def txt_jiancha(j, L):
    for k in ('note', 'stroke_basis'):
        L.append(f'{k}：{j[k]}')
    for part in ('zi', 'ming'):
        L.append(f'\n## {part}（{len(j[part])} 条）')
        for c, tags in j[part].items():
            L.append(c + '：' + '；'.join('｜'.join(f'{a}={b}' for a, b in t.items()) for t in tags))
    L.append(f'\n## xing（{len(j["xing"])} 姓）')
    L.append('　'.join(f'{x}{v["名次"]}' for x, v in j['xing'].items()))


SPECIAL = {'B096-baijiaxing': txt_baijiaxing, 'B096-yitizi': txt_yitizi,
           'B096-jianhuazi': txt_jianhuazi, 'B096-jiancha-all': txt_jiancha}


def render(f):
    j = json.loads(f.read_text(encoding='utf-8'))
    L = head(f.stem, j)
    if f.stem in SPECIAL:
        SPECIAL[f.stem](j, L)
    else:
        for k, v in j.items():
            if k not in ('source', 'pages'):
                walk(k, v, 0, L)
    return '\n'.join(L) + '\n'


# 异体字表逐组核定（S6）：□ 组与识读存疑组的结论；未列的识读存疑组按 DEFAULT_READ
LOOKED = '库内已查：B093 附录简繁表（B093-jianfan）、B092／B094／B095 起名字库；均无 1955 原表或收这些字形的字书'
VERDICT = {
    '糊': '两说并存：印本 p144「糊〔粘餬〕」与 p148「粘〔黏〕」两处都明印（2026-12-14 看图），是原表一字两用（作「糊」义为异体，作 nián 为正体），照录',
    '撅': '据本书图核定：印本异体确为「噘」（口旁加厥），照录',
    '參': '据本书他处核定：p151 另有參〔葠蓡〕（shēn）一组，两组分读 cān／shēn，非重出',
}
DEFAULT_READ = '按字形识读，码位为整理者所定；无从以他书核定（' + LOOKED + '）'
DEFAULT_BOX = '无从核定：扫描字形无通行码位或读不清，保留字形说明（' + LOOKED + '）；需对 1955 原表或大型字书'


def hedian(y):
    L = ['# B096 异体字表逐组核定（S6）', '',
         '> 由 docs/sources/scripts/B096-起名指南/buqi_build.py 从 B096-yitizi.json 生成，勿手改。AI 录入整理；创始人 2026-12-06 授权默认审定。',
         '> 2026-12-14：逐页逐栏数图，印本 19 页共 809 组（每页组数见 buqi_check.py），录入不缺组；p144「話〔語〕」看图改为「話〔諙〕」（言旁右作昏）。',
         '', '| # | PDF 页 | 组 | 字形说明（录入时） | 结论 |', '|---|---|---|---|---|']
    n = 0
    for g in y['groups']:
        if '注' not in g:
            continue
        n += 1
        v = VERDICT.get(g['正体']) or (DEFAULT_BOX if '□' in g['异体'] else DEFAULT_READ)
        L.append(f'| {n} | p{g["页码"]} | {g["正体"]}〔{"".join(g["异体"])}〕 | {g["注"]} | {v} |')
    return '\n'.join(L) + '\n'


def main():
    (DATA / 'B096-buyi.json').write_text(json.dumps(BUYI, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    for f in sorted(DATA.glob('B096-*.json')):
        t = render(f)
        f.with_suffix('.txt').write_text(t, encoding='utf-8', newline='\n')
        print(f.with_suffix('.txt').name, t.count('\n'), '行')
    out = ROOT / 'docs/sources/books/B096/yitizi-hedian.md'
    out.parent.mkdir(exist_ok=True)
    out.write_text(hedian(json.loads((DATA / 'B096-yitizi.json').read_text(encoding='utf-8'))), encoding='utf-8', newline='\n')
    print(out.name)


if __name__ == '__main__':
    main()
