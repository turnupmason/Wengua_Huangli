# B086《解梦大全》（Lewis《The Dream Encyclopedia》第二版中译本）逐页录文 → 机读表。
# 运行（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B086-解梦大全/build.py
# 输入：本目录 lu/*.tsv（AI 逐页看图录入：render.py 0.9 倍渲染，字小页 2 倍；目录页 2–4 倍）
#   ye-*.tsv 逐页日志（311 页）；xz-*.tsv 下篇象征条目；tm-*.tsv 上篇条目；toc.tsv 目录逐条照印
# 输出 docs/sources/data/：
#   B086-xiangzheng.json/.txt  下篇象征条目（932）
#   B086-tiaomu.json/.txt      上篇条目（导论＋168 主题＋下篇解梦简介＝170）
#   B086-mulu.json/.txt        目录逐条（前 2＋上 168＋下 932）
#   B086-yeye.json/.txt        逐页日志（PDF 1–311，页脚书页码照印）
#   B086-duizhao-B097.json/.txt 与 B097《周公解梦》同象征对照（只列对照，不判对错）
# 版权：现代著作，只录条目名、英文原词与整理者自拟的一句话要点（≤30 字），不录原文句子。
# AI 录入整理；创始人 2026-12-06 授权默认审定。自检见 check.py。
import csv, json, sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
DATA = ROOT / 'docs/sources/data'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = ('James R. Lewis、Evelyn Dorothy Oliver《解梦大全》（The Dream Encyclopedia 2nd ed., Visible Ink 2009），'
       '刘勇军译，重庆出版社 2010 年 6 月第 1 版（ISBN 978-7-229-02423-9）；台账 B086；PDF 页＝书页＋16')


def rows(pattern):
    out = []
    for f in sorted((HERE / 'lu').glob(pattern)):
        with open(f, encoding='utf-8', newline='') as fh:
            out += list(csv.DictReader(fh, delimiter='\t'))
    return out


def lst(s):
    return [x.strip() for x in s.split(';') if x.strip()] if s else []


def num(s):
    return int(s) if s and s != '无' else None


def xiangzheng():
    es = []
    for r in rows('xz-*.tsv'):
        e = {'ming': r['ming'], 'biaoti': r['biaoti'], 'bu': r['bu'], 'pdf': int(r['pdf']), 'shuye': num(r['shuye']),
             'yao': r['yao']}
        if r['en']: e['en'] = lst(r['en'])
        if r['jian']: e['jian'] = lst(r['jian'])
        if r['bei']: e['bei'] = r['bei']
        es.append(e)
    return es


def tiaomu():
    es = []
    for r in rows('tm-*.tsv'):
        e = {'ming': r['ming'], 'bu': r['bu'], 'lei': r['lei'], 'pdf': int(r['pdf']), 'pdfzhi': int(r['pdfzhi']),
             'shuye': num(r['shuye']), 'yao': r['yao']}
        if r['en']: e['en'] = lst(r['en'])
        if r['jian']: e['jian'] = lst(r['jian'])
        if r['bei']: e['bei'] = r['bei']
        es.append(e)
    return es


def mulu():
    return [{'pian': r['pian'], 'bu': r['bu'], 'buye': num(r['buye']), 'tpdf': int(r['tpdf']), 'biaoti': r['biaoti']}
            for r in rows('toc.tsv')]


def yeye():
    return sorted(({'pdf': int(r['pdf']), 'shuye': num(r['shuye']), 'zt': r['zt'], 'n': int(r['n']), 'sm': r['sm']}
                   for r in rows('ye-*.tsv')), key=lambda x: x['pdf'])


def duizhao(xz):
    # B097 梦象（xiang）里含本书象征名的，列出来；单字名只认梦象以它开头或整条就是它，免得「水」「火」之类泛滥。
    zg = json.loads((DATA / 'B097-zhougong.json').read_text(encoding='utf-8'))['entries']
    # 今语与周公书用字不同的，另配古字（只为找对照，不改条目名）
    ALIAS = {'牙齿': '齿', '牙齿脱落': '齿落', '头发': '发', '眼睛': '眼', '镜子': '镜', '太阳': '日', '月亮': '月', '星星': '星',
             '房子': '屋', '母亲': '母', '父亲': '父', '兄弟': '兄弟', '婴儿': '儿', '孩子': '儿', '棺材': '棺', '坟墓': '坟',
             '大门': '门', '鞋子': '鞋', '帽子': '帽', '衣服': '衣', '尸体': '尸', '死': '死', '血': '血', '洗澡': '浴'}
    out, seen = [], set()
    for e in xz:
        m = e['ming']
        if m in seen: continue
        seen.add(m)
        k = ALIAS.get(m, m)
        hit = [z for z in zg if (k in z['xiang'] if len(k) > 1 else z['xiang'].startswith(k) or z['xiang'] == k)]
        if hit:
            out.append({'ming': m, 'b086': [x['pdf'] for x in xz if x['ming'] == m], 'yao': e['yao'],
                        'b097': [{'men': z['men'], 'ju': z['ju'], 'jx': z['jx']} for z in hit]})
    return out


def build():
    xz, tm, ml, ye = xiangzheng(), tiaomu(), mulu(), yeye()
    return {'xiangzheng': xz, 'tiaomu': tm, 'mulu': ml, 'yeye': ye, 'duizhao': duizhao(xz)}


FIELDS = {
    'xiangzheng': {'ming': '条目名（标题去「梦见」）', 'biaoti': '标题照印', 'bu': '字母部（拼音首字母）', 'pdf': 'PDF 页',
                   'shuye': '书页（页脚照印）', 'yao': '一句话要点（整理者转述，≤30 字）', 'en': '正文印出的英文词',
                   'jian': '正文明写的参见', 'bei': '备注（跨页、同名重复、疑：…）'},
    'tiaomu': {'ming': '小标题照印', 'bu': '字母部（导＝导论，下导＝下篇解梦简介）', 'lei': '类别（12 类）', 'pdf': '标题所在 PDF 页',
               'pdfzhi': '正文止于 PDF 页', 'shuye': '书页（页脚照印）', 'yao': '一句话要点（整理者转述，≤30 字）',
               'en': '正文印出的英文词', 'jian': '正文明写的参见', 'bei': '备注（疑：…）'},
    'mulu': {'pian': '前／上／下', 'bu': '字母部', 'buye': '目录印的该部起始书页', 'tpdf': '印在目录哪一 PDF 页', 'biaoti': '条目标题照印'},
    'yeye': {'pdf': 'PDF 页', 'shuye': '页脚书页码照印（无＝null）', 'zt': '已录／空白／字小已放大', 'n': '本页新开条目数', 'sm': '本页内容'},
    'duizhao': {'ming': '本书象征名', 'b086': '本书 PDF 页', 'yao': '本书要点', 'b097': '《周公解梦》梦象含此名的条（门类、原句、吉凶）'},
}
NAME = {'xiangzheng': '下篇象征条目', 'tiaomu': '上篇条目', 'mulu': '目录逐条', 'yeye': '逐页日志', 'duizhao': '与 B097《周公解梦》同象征对照'}


def txt(key, es):
    L = [f'# B086《解梦大全》{NAME[key]}（{len(es)} 条）', f'# 出处：{SRC}', f'# {REVIEW}；机读版 B086-{"duizhao-B097" if key == "duizhao" else key}.json；生成脚本 docs/sources/scripts/B086-解梦大全/build.py', '']
    if key == 'xiangzheng':
        cur = None
        for e in es:
            if e['bu'] != cur:
                cur = e['bu']; L.append(f'\n## {cur} 部')
            ex = ''.join(f'〔{k}：{"; ".join(e[k]) if isinstance(e[k], list) else e[k]}〕' for k in ('en', 'jian', 'bei') if k in e)
            L.append(f"  p{e['pdf']:03d}[{e['shuye']}]  {e['ming']:<8}　{e['yao']}{ex}")
    elif key == 'tiaomu':
        cur = None
        for e in es:
            if e['bu'] != cur:
                cur = e['bu']; L.append(f'\n## {cur}')
            ex = ''.join(f'〔{k}：{"; ".join(e[k]) if isinstance(e[k], list) else e[k]}〕' for k in ('en', 'jian', 'bei') if k in e)
            L.append(f"  p{e['pdf']:03d}–{e['pdfzhi']:03d}[{e['shuye']}]  {e['ming']}｜{e['lei']}｜{e['yao']}{ex}")
    elif key == 'mulu':
        cur = None
        for e in es:
            if (e['pian'], e['bu']) != cur:
                cur = (e['pian'], e['bu']); L.append(f"\n## {e['pian']}篇 {e['bu']}（起书页 {e['buye']}）")
            L.append(f"  p{e['tpdf']:03d}  {e['biaoti']}")
    elif key == 'yeye':
        L.append('PDF页  书页   状态        新条  内容')
        for e in es:
            L.append(f"p{e['pdf']:03d}   {str(e['shuye'] or '无'):<5} {e['zt']:<8}  {e['n']:>3}   {e['sm']}")
    else:
        for e in es:
            L.append(f"\n## {e['ming']}（本书 p{', p'.join(map(str, e['b086']))}）：{e['yao']}")
            for z in e['b097']:
                L.append(f"  B097〔{z['men']}〕{z['ju']}（{z['jx']}）")
    return '\n'.join(L) + '\n'


def main():
    out = build()
    for key, es in out.items():
        j = {'source': SRC, 'review': REVIEW, 'note': f'B086 {NAME[key]}；生成脚本 docs/sources/scripts/B086-解梦大全/build.py；自检 check.py；bei 里「疑：」各条的核定结论见 docs/sources/books/B086.md 第六节',
             'fields': FIELDS[key], 'count': len(es), 'entries': es}
        fn = 'duizhao-B097' if key == 'duizhao' else key
        (DATA / f'B086-{fn}.json').write_text(json.dumps(j, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        (DATA / f'B086-{fn}.txt').write_text(txt(key, es), encoding='utf-8')
        print(f'B086-{fn}: {len(es)}')


if __name__ == '__main__':
    main()
