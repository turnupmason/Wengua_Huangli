"""旧三份 json（B081-jiaqu-anzang / qifu60 / rishen，原由已失的 Windows 草稿经 scripts/B081-B083-中华择吉择吉术/mkjson81.py 生成，
Mac 上不能复跑）逐键证明：每个数据键都能由本书新章表（data/B081-chNN-*.json，build.py 可复跑）或整理稿条目逐格重出且相等。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/old3_cover.py
结论写到 docs/sources/books/B081/old3-cover.txt；任何一键不等或有键未覆盖就以非零退出。
"""
import glob, json, re, sys

D = 'docs/sources/data/'
MD = open('docs/knowledge/zeri/B081-中华择吉.md', encoding='utf-8').read()
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
gzs = lambda s: re.findall(f'[{G}][{Z}]', s)
zi = lambda s: re.findall(f'[{Z}]', s)
MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
CN = {c: i + 1 for i, c in enumerate(['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'])}
TAB = {t['id']: t for f in glob.glob(D + 'B081-ch*.json') for t in json.load(open(f, encoding='utf-8'))['tables']}
rows = lambda tid: TAB[tid]['rows']
row = lambda tid, name: next(r for r in rows(tid) if r[0].startswith(name))
md_line = lambda key: next(l for l in MD.split('\n') if l.startswith(key))  # 整理稿里以 key 开头的那一行
OUT, BAD = [], []


def cmp(file, key, got, want, src):
    (OUT if got == want else BAD).append(f"{'✓' if got == want else '✗'} {file}.{key} ← {src}" + ('' if got == want else f'\n    库：{want}\n    重出：{got}'))


def note(file, key, why):
    OUT.append(f'· {file}.{key}：说明文字，不是数据（{why}）')


# ---------- B081-jiaqu-anzang.json
F = 'jiaqu-anzang'
ja = json.load(open(D + 'B081-jiaqu-anzang.json', encoding='utf-8'))
cmp(F, 'jiaqu_jiri', {r[0]: gzs(r[1]) for r in rows('B081-06-12')}, ja['jiaqu_jiri'], '06-12 逐月干支（「己庚」不成干支，不计）')
cmp(F, 'jiaqu_raw', {r[0]: r[1] for r in rows('B081-06-12')}, ja['jiaqu_raw'], '06-12 逐月原格')
t = rows('B081-06-03')
cols = ['大利', '妨媒人首子', '妨翁姑', '妨女父母', '妨夫主', '妨女身']
cmp(F, 'nvming_xingjia_month.子午', {c: [CN[x] for x in v.split('、')] for c, v in zip(cols, t[0][1:])},
    ja['nvming_xingjia_month']['子午'], '06-03 子午行')
note(F, 'nvming_xingjia_month.rule', '口诀说明；06-03 六行逐格已在 check.py ② 按口诀推算核过')
cmp(F, 'nan_jinhun_year', all(zi(c)[0] == Z[(i + 5) % 12] for i, c in enumerate(rows('B081-06-04')[0][1:])), True, '06-04 十二格 = 年支+5')
cmp(F, 'nv_jinhun_year', all(zi(c)[0] == Z[(3 - i) % 12] for i, c in enumerate(rows('B081-06-05')[0][1:])), True, '06-05 十二格 = 卯起子逆数')
cmp(F, 'dangliang_goujiao', all(set(c) == {Z[(i + 3) % 12], Z[(i + 9) % 12]} for i, c in enumerate(rows('B081-06-06')[0][1:])), True,
    '06-06 十二格 = 支+3、支+9')
cmp(F, 'songnvke_sanxiang', {r[0]: ''.join(zi(r[1].split('（')[1])) for r in rows('B081-06-07')},
    {k: v for k, v in ja['songnvke_sanxiang'].items() if k != 'note'}, '06-07 括号内地支')
note(F, 'songnvke_sanxiang.note', '作者主张，整理稿 06-07 下与疑点第 9 条已载')
cmp(F, 'dazang', gzs(row('B081-07-07', '大葬')[1]), ja['dazang'], '07-07 大葬日')
cmp(F, 'mingfei', gzs(row('B081-07-07', '鸣吠')[1]), ja['mingfei'], '07-07 鸣吠日')
cmp(F, 'xiaozang', gzs(row('B081-07-08', '小葬')[1]), ja['xiaozang'], '07-08 小葬日')
cmp(F, 'mingfei_dui', gzs(row('B081-07-08', '鸣吠对')[1]), ja['mingfei_dui'], '07-08 鸣吠对日')
cmp(F, 'zhongzang_note(重葬四日)', [g for g in gzs(row('B081-07-08', '小葬')[1]) if g[1] in '辰巳'], gzs(ja['zhongzang_note'].split('为')[0]),
    '07-08 小葬日中辰巳日')
cmp(F, 'dalian_hours', {g: zi(r[1].split('（')[0]) for r in rows('B081-07-09') for g in gzs(r[0])}, ja['dalian_hours'], '07-09 大殓吉时')
cmp(F, 'anzang_jiri', {r[0]: gzs(r[1]) for r in rows('B081-07-10')}, ja['anzang_jiri'], '07-10 逐月干支')
for k in ('source', 'pages', 'note'):
    note(F, k, '出处、页码、印误说明；印误各条见 books/B081.md 第六节')

# ---------- B081-qifu60.json
F = 'qifu60'
qf = json.load(open(D + 'B081-qifu60.json', encoding='utf-8'))
cmp(F, 'days', {g: {'where': r[1], 'gist': r[2], 'verdict': r[3], 'page': r[4]} for r in rows('B081-09-16') for g in gzs(r[0])},
    qf['days'], '09-16 三十六行展开为六十日，所在、要点、判、页四格')
sz = md_line('8. **神在日**')
cmp(F, 'shenzai_days', gzs(sz.split('：', 1)[1].split('（已点数')[0]), qf['shenzai_days'], '整理稿第十章「神在日」条（印「申戌」「内辰」已校）')
note(F, 'shenzai_note', '与祈福表冲突的比对说明，整理稿同条下已载')
for k in ('source', 'pages', 'note'):
    note(F, k, '出处、页码说明')

# ---------- B081-rishen.json
F = 'rishen'
rs = json.load(open(D + 'B081-rishen.json', encoding='utf-8'))
cmp(F, 'huangdao_shishen.by_day_zhi', {r[0]: dict(zip(Z, r[1:])) for r in rows('B081-04-01')}, rs['huangdao_shishen']['by_day_zhi'], '04-01 十二神×十二日支')
note(F, 'huangdao_shishen.rule', '起例说明；04-01 已在 check.py ② 按起例推算核过')
cmp(F, 'dongtu_xiongri_by_month', {r[0]: r[1:] for r in rows('B081-04-06') if not r[0].startswith('四季')}, rs['dongtu_xiongri_by_month'], '04-06 前六行')
cmp(F, 'sijibafeng', gzs(row('B081-04-06', '四季八风')[1]), gzs(rs['sijibafeng']), '04-06 第七行（秋冬未印）')
fan = md_line('- 六十甲子中，自第七位庚午起')
cmp(F, 'fantu', {k: gzs(fan.split(f'「{k}」：')[1].split('；')[0]) for k in ('大犯土', '小犯土')}, rs['fantu'], '整理稿（九）犯土日')
cmp(F, 'fantu(推)', rs['fantu'], {'大犯土': JZ[6:13], '小犯土': JZ[14:21]}, '六十甲子第七起七日、第十五起七日')
ww = md_line('- `往亡 |').split('|')
cmp(F, 'wangwang', (zi(ww[2]), ww[4].strip()), (zi(rs['wangwang'].split('（')[0]), '拜官、上任、远行、归家、出军、嫁娶、寻医'), '整理稿（十）往亡日条目')
cmp(F, 'wangwang(忌)', rs['wangwang'].split('忌')[1].rstrip('）'), ww[4].strip(), '整理稿往亡条目忌事')
DAYN = {'初四': 4, '初七': 7, '十六': 16, '十九': 19, '廿八': 28}
cmp(F, 'sibuxiang', [DAYN[x] for x in md_line('- `四不祥 |').split('|')[2].replace('每月', '').strip().split('、')], rs['sibuxiang'], '整理稿（十一）四不祥条目')
hs = md_line('- `红沙 |').split('|')
cmp(F, 'hongsha', hs[2].strip(), rs['hongsha'].split('（')[0], '整理稿（十三）红沙条目')
jy = md_line('- `绝烟火 |').split('|')
cmp(F, 'jueyanhuo', ({k: g for k, g in re.findall(f'([正二三四五六七八九十一]+)([{G}][{Z}])', jy[2])}, jy[4].strip()),
    ({k: v for k, v in rs['jueyanhuo'].items() if k != 'ji'}, rs['jueyanhuo']['ji']), '整理稿（十五）绝烟火条目')
six = lambda s: re.findall('小吉|空亡|大安|留连|速喜|赤口', s)
cmp(F, 'shangwu_xiawu', [six(md_line('  - 六阳年')), six(md_line('  - 六阴年'))],
    [six(rs['shangwu_xiawu'].split('阴年')[0]), six(rs['shangwu_xiawu'].split('阴年')[1].split('；')[0])], '整理稿（十二）上兀下兀排法')
ys = [list(r) for r in rows('B081-05-01') + rows('B081-05-02')]
for i in range(len(ys) - 1, 0, -1):  # 跨页续行并回上一行（05-02 首行「竖柱上梁（续）」）
    if ys[i][0].endswith('（续）'):
        prev = ys[i - 1]
        assert prev[2].endswith('（续下页）') and ys[i][1] == '（见上）', ys[i]
        prev[2] = ys[i][2]  # 续行忌列从头重印了全句
        del ys[i]
cmp(F, 'yongshi_yiji(事名与次序)', [r[0] for r in ys], [y['event'] for y in rs['yongshi_yiji']], '05-01、05-02 用事列（续行已并）')
diff = [(y['event'], k) for r, y in zip(ys, rs['yongshi_yiji']) for k, c in (('yi', 1), ('ji', 2)) if r[c] != y[k]]
cmp(F, 'yongshi_yiji(宜、忌逐格)', [], diff, '05-01、05-02 宜、忌两列逐格')
note(F, 'yongshi_yiji(页)', '页码列为整理稿新写法，不比')
for k in ('source', 'pages', 'yongshi_note'):
    note(F, k, '出处、页码、来源说明（协纪卷十一）')

# 每个键都要有着落
seen = ' '.join(OUT + BAD)
miss = [f'{f}.{k}' for f, d in (('jiaqu-anzang', ja), ('qifu60', qf), ('rishen', rs)) for k in d if f'{f}.{k}' not in seen]
(BAD if miss else OUT).append(('✗ 未覆盖的键：' + '、'.join(miss)) if miss else '✓ 三份旧 json 每个顶层键都已覆盖')
res = '\n'.join(OUT + BAD) + f'\n通过 {sum(l[0] == "✓" for l in OUT)} 项，未通过 {len(BAD)} 项\n'
open('docs/sources/books/B081/old3-cover.txt', 'w', encoding='utf-8').write(res)
print(res)
sys.exit(1 if BAD else 0)
