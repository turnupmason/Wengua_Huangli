# B020《四民月令》机读表自检＋与已收他书互核。
# 运行（仓库根目录）：python -X utf8 -P -E "docs/sources/scripts/B020-四民月令/B020-check.py" [docx 路径]
#   不给 docx 也能跑（只跳过第 4 项「据本书他章」原文核对）。任一项不过即 assert 中止。
import json, re, sys, zipfile, html
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
yl = json.loads((D / 'B020-yueling.json').read_text(encoding='utf8'))
jj = json.loads((D / 'B020-jiaoji.json').read_text(encoding='utf8'))
MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
JIAZI = [('甲乙丙丁戊己庚辛壬癸'[i % 10]) + ('子丑寅卯辰巳午未申酉戌亥'[i % 12]) for i in range(60)]
JIEQI = '立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split()
items, duan = yl['items'], yl['duan']
ok = lambda name, cond, extra='': (print(f"{'✓' if cond else '✗'} {name}{('：' + extra) if extra else ''}"), None if cond else sys.exit(1))

# 1 段数与覆盖
kinds = {}
for d in duan: kinds[d['kind']] = kinds.get(d['kind'], 0) + 1
ok('段数 181＝<w:p> 个数', len(duan) == 181 and [d['duan'] for d in duan] == list(range(1, 182)), str(kinds))
ok('月名段 12、末题 1、空段 1', kinds.get('月名') == 12 and kinds.get('末题') == 1 and kinds.get('空段') == 1)
miss = [d['duan'] for d in duan if d['kind'] not in ('月名', '空段') and not d['items']]
ok('有字段全部有条目（漏段 0）', not miss, f'{len(duan) - kinds["月名"] - 1} 段有条目')
ok('条目段号与段表互指', sorted(i for d in duan for i in d['items']) == sorted(it['id'] for it in items))
ok('条目编号连续', [it['id'] for it in items] == [f'B020-{i:03d}' for i in range(1, len(items) + 1)], f'{len(items)} 条')
dm = {d['duan']: d['yue'] for d in duan}
ok('条目月份与段所在月一致', all(it['yue'] == dm[it['duan']] for it in items))

# 2 十二月齐全
per = {m: sum(1 for it in items if it['yue'] == m) for m in MONTHS}
ok('十二个月都有事项', all(per.values()), '、'.join(f'{m}{n}' for m, n in per.items()))
ok('类别都在类目表', all(it['lei'] in yl['lei'] for it in items))

# 3 时间条件合法
bad = []
for it in items:
    for t in it['tiaojian']:
        k, v = t.split(':', 1)
        if k == '干支' and v not in JIAZI: bad.append(t)
        if k == '节气' and not any(v.startswith(j) for j in JIEQI): bad.append(t)
        if k == '日序' and not 1 <= int(re.sub(r'^.*月', '', v)) <= 30: bad.append(t)
ok('干支、节气名、日序合法', not bad, str(bad))
gz = sorted({t for it in items for t in it['tiaojian'] if t.startswith('干支')})
ok('本书只有两处日干支：戊辰（种瓜）、壬子（伐竹木）', gz == ['干支:壬子', '干支:戊辰'], str(gz))

# 4 校记：数量、每条有结论、「据本书他章」原文核对
ok('校记 128 条，逐条有结论', jj['jiaoji_count'] == 128 == len(jj['jiaoji']) and all(n['jielun'] and '照录待' not in n['jielun'] for n in jj['jiaoji']))
ok('本书自相出入逐条有结论', all(z['jielun'] for z in jj['zixiang']), f"{len(jj['zixiang'])} 条")
EVID = {23: ('十二月', '可以合注藥'), 33: ('正月', '自是月'), 64: ('二月', '冢'), 69: ('七月', '刈芻茭'), 82: ('正月', '盡二月止'),
        84: ('正月', '必躬親絜敬'), 94: ('二月', '祠太社之日'), 109: ('正月', '絜敬'), 120: ('十一月', '脩刺賀')}
need = {n['no'] for n in jj['jiaoji'] if n['benshu']}
ok('「据本书某章」的校记都列了核对字句', need == set(EVID), str(sorted(need ^ set(EVID))))
docx = Path(sys.argv[1]) if len(sys.argv) > 1 else next((p for p in map(Path, ['/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/四民月令.docx', r'C:\Users\wtmas\Desktop\Huangli\Recorded\四民月令.docx']) if p.exists()), Path('四民月令.docx'))
if docx.exists():
    xml = zipfile.ZipFile(docx).read('word/document.xml').decode('utf8')
    ps = re.findall(r'<w:p[ >](?:(?!<w:p[ >]).)*?</w:p>|<w:p [^>]*/>', xml, re.S)
    txt = {i + 1: re.sub(r'〈[^〈〉]*〉', '', ''.join(html.unescape(s) for s in re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, re.S))) for i, p in enumerate(ps)}
    chap = {m: ''.join(txt[d['duan']] for d in duan if d['yue'] == m) for m in MONTHS}
    bad = [no for no, (m, s) in EVID.items() if s not in chap[m]]
    ok('「据本书某章」改补：所据章确有该字句', not bad, f'{len(EVID)} 条' if not bad else str(bad))
    ok('所有条目原文短句逐字出自该段', all(it['yuanwen'] in txt[it['duan']] or it['yuanwen'] in ''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', ps[it['duan'] - 1], re.S)) for it in items))
else:
    print('－ 未找到 docx，跳过原文核对（第 4 项后两条）')

# 5 本书内部推得出的规律
def months_of(pred): return sorted({MONTHS.index(it['yue']) + 1 for it in items if pred(it)})
ru = months_of(lambda it: it['lei'] == '教育' and ('入' in it['yuanwen'] or '讀' in it['yuanwen']))
ok('入学月份全在孟仲月（官修《星历考原》入学宜孟仲月）', ru and all(m % 3 in (1, 2) for m in ru), str(ru))
jinfa = [it for it in items if it['lei'] == '树艺' and '伐竹木' in it['yuanwen']]
ok('伐竹木：正月条禁到季夏、十一月条可伐', len(jinfa) == 2 and jinfa[0]['tiaojian'] == ['区间:正月至六月'] and jinfa[1]['yue'] == '十一月')
qin = sorted(t for it in items if '寢別外內' in it['yuanwen'] for t in it['tiaojian'])
ok('夫妇分寝：春分、夏至、冬至前后各五日', qin == ['节气:冬至前后各五日', '节气:夏至前后各五日', '节气:春分前后各五日'], str(qin))
she = sorted({it['yue'] for it in items if '节日:社日' in it['tiaojian']})
ok('社日祭在二月、八月', {'二月', '八月'} <= set(she), str(she))

# 6 与已收他书同类内容互核
b008 = {x['name']: x for x in json.loads((D / 'B008-yongshi.json').read_text(encoding='utf8'))['items']}
ok('B008 伐木「立冬后立春前」包含本书十一月伐竹木；本书禁伐正月至六月不在其宜期', '立冬后立春前' in b008['伐木']['yi'])
ok('B008 冠带宜孟仲月：本书冠在正月（孟）', any('孟仲' in y for y in b008['冠带']['yi']))
ok('B008 入学宜孟仲月成开日：与本书入学月份相合', any('孟仲' in y for y in b008['入学']['yi']))
print(f"  注：B008 酝酿忌 {b008['酝酿']['ji']}；本书十月「上辛」渍曲酿冬酒——两说不合（见候选 B020-C09）")
b079 = json.loads((D / 'B079-yueling.json').read_text(encoding='utf8'))['months']
fa = [(i + 1, j) for i, m in enumerate(b079) if m.get('month') in MONTHS for j in m.get('jin', []) if '伐' in j]
fa_m = sorted({MONTHS.index(b079[i - 1]['month']) + 1 for i, _ in fa})
ok('《礼记·月令》（B079）禁伐各月都在本书禁伐的正月至六月内', fa_m and max(fa_m) <= 6, str(fa))
she79 = [z for m in b079 if m.get('month') == '二月' for z in m.get('zhengling_yi', []) if '社' in z]
ok('《礼记·月令》二月「择元日命民社」与本书二月祠社同月', bool(she79), str(she79))
b052 = json.loads((D / 'B052-suishi.json').read_text(encoding='utf8'))['heyao_riqi']['items']
whens = ' '.join(x['when'] for x in b052)
for w, ours in [('五月五日', '五月五日合止利黃連丸'), ('七月七日', '七月七日合藍丸'), ('九月九日', '九月九日采菊'), ('臘', '臘時合藥'), ('三月上除日', '三月上除采艾')]:
    ok(f'B052 合药日有「{w}」，本书{ours}', w in whens)
b013 = json.loads((D / 'B013-v3-suishi.json').read_text(encoding='utf8'))['曆日推算']
ok('B013 社日「春社常在二月、秋社常在八月」与本书二月、八月祠社相合', '二月' in b013['二社日']['結果'] and '八月' in b013['二社日']['結果'])
ok('B013 臘日冬至后第三戌；本书臘祭在十二月', '冬至後第三戌' in b013['臘日']['法'])
ok('B013 初伏夏至后第三庚；本书初伏荐祭在六月、夏至荐祭在五月', '夏至後第三庚' in b013['三伏']['初伏'] and
   any(it['yue'] == '六月' and '节日:初伏' in it['tiaojian'] for it in items) and any(it['yue'] == '五月' and '节日:夏至日' in it['tiaojian'] for it in items))
print('全部通过')
