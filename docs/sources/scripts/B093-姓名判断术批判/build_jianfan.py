"""B093 附录「由简体字查繁体字」：录入稿 jianfan_raw.txt → docs/sources/data/B093-jianfan.json，并自检。

用法：python -X utf8 -I build_jianfan.py [仓库根]
录入稿格式见 jianfan_raw.txt 文件头。自检：每条简体为单字、繁体为单字列表；简体不重复；
笔画组单调不减（2→12）；页码落在 PDF p257–p269；□ 只用于读不清处并须附备注。
"""
import json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[3]
TOK = re.compile(r'^(\*?)(.)(.+?)(?:\((\d+)\))?(?:\{(.+)\})?$')


def parse(text):
    page = book = strokes = qibi = None
    out = []
    for ln in text.splitlines():
        ln = ln.strip()
        if not ln or ln.startswith('# '):
            continue
        for t in re.findall(r'[^\s{]*\{[^}]*\}|\S+', ln):  # 备注内可含空格
            if t.startswith('@'):
                page, book = int(t[1:]), None
            elif page and book is None and t.isdigit():
                book = int(t)
            elif t.startswith('#'):
                strokes, qibi = int(t[1:]), None
            elif t.startswith('%'):
                qibi = t[1:]
            else:
                m = TOK.match(t)
                assert m, t
                star, jian, fan, note, rem = m.groups()
                assert '{' not in fan and '(' not in fan, t
                e = {'简': jian, '繁': list(fan), '简体笔画组': strokes, '起笔': qibi, 'PDF页': page, '书页': book}
                if star:
                    e['星号'] = True
                if note:
                    e['原表注号'] = int(note)
                if rem:
                    e['备注'] = rem
                out.append(e)
    return out


def check(rows):
    seen = set()
    last = 0
    for r in rows:
        j, f = r['简'], r['繁']
        assert len(j) == 1 and f and all(len(c) == 1 for c in f), r
        if '□' in j + ''.join(f):
            assert r.get('备注'), ('□ 须有备注', r)
        else:
            assert j not in seen, ('简体重复', j)
            assert j not in f, ('简繁同形', r)
            seen.add(j)
        assert 2 <= r['简体笔画组'] <= 12 and r['简体笔画组'] >= last, r
        last = r['简体笔画组']
        assert 257 <= r['PDF页'] <= 269 and r['书页'] == r['PDF页'] - 5, r
        assert r['起笔'] in (None, '一', '丨', '丿', '丶', '乛'), r
    # 抽查（逐页核过的常用字）
    d = {r['简']: r['繁'] for r in rows}
    for j, f in {'干': '乾榦', '历': '歷曆', '发': '發髮', '台': '臺檯颱', '钟': '鐘鍾', '脏': '臟髒', '恶': '惡噁', '马': '馬', '书': '書'}.items():
        assert ''.join(d[j]) == f, (j, d[j])


def main():
    rows = parse((HERE / 'jianfan_raw.txt').read_text(encoding='utf-8'))
    check(rows)
    unclear = sum('□' in r['简'] for r in rows)
    data = {
        'source': {'书名': '姓名判断术批判', '著者': '碧耕耘编著', '出版': '旅游教育出版社 1993 年 11 月第 1 版', '台账': 'B093',
                   '版权说明': '附录为简繁字形对照（字形事实，逐字录入）；原表属《简化字总表》系检字表'},
        'pages': 'PDF p257–p269（书页 252–264）；本扫描本至 12 笔丨部「畴」止，其后缺页',
        'stroke_basis': '「简体笔画组」为原表按简体字笔画分组（2–12 笔）；繁体笔画需另按康熙字典计，本表不给',
        'note': '「星号」照原表「*」（可作简化偏旁类推的字）；「原表注号」为原表圈码，原书未印注文，小字读数仅供参考；'
                '□＝扫描读不清或被污渍遮（见备注）；一简对多繁时「繁」列多字，次序照原表。',
        'count': len(rows), 'unclear': unclear,
        'entries': rows,
    }
    out = ROOT / 'docs/sources/data/B093-jianfan.json'
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    by = {}
    for r in rows:
        by[r['简体笔画组']] = by.get(r['简体笔画组'], 0) + 1
    print(f'B093-jianfan：{len(rows)} 条（读不清 {unclear}），各笔画组 {by}，一简多繁 {sum(len(r["繁"]) > 1 for r in rows)} 条 →', out)


if __name__ == '__main__':
    main()
