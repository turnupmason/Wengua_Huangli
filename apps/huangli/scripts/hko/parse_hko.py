"""解析香港天文台 T{year}c.txt（1901–2100）为紧凑 JSON 测试数据，并逐年自检（日期连续、星期正确、每年 24 节气按序、农历日逐日 +1、月序与闰月衔接）。

usage: python3 -I scripts/hko/parse_hko.py <raw_dir> tests/fixtures/hko/hko-1901-2100.json
"""
import datetime, json, re, sys, hashlib, os

raw, out = sys.argv[1], sys.argv[2]
DAYS = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
        '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
        '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十']
MONTHS = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
WEEK = ['星期一','星期二','星期三','星期四','星期五','星期六','星期日']
JQ = ['小寒','大寒','立春','雨水','驚蟄','春分','清明','穀雨','立夏','小滿','芒種','夏至',
      '小暑','大暑','立秋','處暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至']

def prev_label(label):
    # month before a new month that is NOT a leap: e.g. 正月 -> 十二月 (could be leap 十二月? none in range)
    leap = label.startswith('閏')
    base = label[1:] if leap else label
    i = MONTHS.index(base)
    if leap:
        return base  # month before 閏X月 is X月
    return MONTHS[i-1]

years = []
hashes = {}
prev_end = None  # (label, day) of Dec 31 previous year
for y in range(1901, 2101):
    fn = os.path.join(raw, f'T{y}c.txt')
    data = open(fn, 'rb').read()
    hashes[y] = hashlib.sha256(data).hexdigest()
    lines = data.decode('utf-8-sig').splitlines()
    m = re.match(r'\s*(\d{4})\((\S\S)\s*-\s*肖(\S)\)年', lines[0])
    assert m and int(m.group(1)) == y, (y, lines[0])
    ygz, shu = m.group(2), m.group(3)
    rows = []
    for l in lines[1:]:
        p = l.split()
        if not p or not p[0][0].isdigit():
            continue
        dm = re.fullmatch(r'(\d{4})年(\d{1,2})月(\d{1,2})日', p[0])
        assert dm, (y, l)
        date = datetime.date(int(dm.group(1)), int(dm.group(2)), int(dm.group(3)))
        assert len(p) in (3, 4), (y, l)
        assert p[2] == WEEK[date.weekday()], (y, l)
        jq = p[3] if len(p) == 4 else ''
        assert jq == '' or jq in JQ, (y, l)
        rows.append((date, p[1], jq))
    exp_len = (datetime.date(y + 1, 1, 1) - datetime.date(y, 1, 1)).days
    assert len(rows) == exp_len, (y, len(rows))
    assert rows[0][0] == datetime.date(y, 1, 1)
    # first month label in file
    if prev_end is None:
        first_new = next(r[1] for r in rows if r[1] not in DAYS)
        # walk back: Jan 1's month is the month preceding first_new
        cur_label = prev_label(first_new)
    else:
        cur_label = prev_end[0]
    # rebuild
    months, jqs = [], []
    cur_day = prev_end[1] if prev_end else None
    first = None
    for i, (date, lab, jq) in enumerate(rows):
        if lab in DAYS:
            d = DAYS.index(lab) + 1
            if cur_day is not None:
                assert d == cur_day + 1, (date, lab, cur_day)
            if lab == '初一':
                raise AssertionError(('bare 初一', date))
        else:
            assert lab in MONTHS or (lab.startswith('閏') and lab[1:] in MONTHS), (date, lab)
            assert cur_day in (29, 30, None), (date, cur_day)
            # sequence check
            if lab.startswith('閏'):
                assert lab[1:] == cur_label, (date, lab, cur_label)
            else:
                assert prev_label(lab) == cur_label.lstrip('閏') or prev_label(lab) == cur_label, (date, lab, cur_label)
            cur_label = lab
            d = 1
            months.append([i, lab, ])
        if i == 0:
            first = [cur_label, d]
        cur_day = d
        if jq:
            jqs.append([i, jq])
        # store month lengths implicitly
    assert len(jqs) == 24, (y, len(jqs))
    prev_end = (cur_label, cur_day)
    years.append({'y': y, 'gz': ygz, 'shu': shu, 'first': first,
                  'm': [[i, lab] for i, lab in months], 'jq': [i for i, _ in jqs]})
    # jq names should be the 24 in canonical order starting at 小寒
    assert [n for _, n in jqs] == JQ, (y, [n for _, n in jqs])

doc = {
    'source': 'Hong Kong Observatory, Gregorian-Lunar Calendar Conversion Table, https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T{year}c.txt',
    'retrieved': '2026-12-06',
    'format': 'per year: first=[lunar month label of Jan 1, lunar day of Jan 1]; m=[[dayIndex(0=Jan 1), label of month beginning that day (初一)]]; jq=dayIndex of the 24 solar terms in order 小寒..冬至; labels are HKO traditional Chinese',
    'sha256': {str(k): v for k, v in hashes.items()},
    'years': years,
}
json.dump(doc, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ok', len(years), os.path.getsize(out))
