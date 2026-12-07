"""B089 卷十二神煞类机读表自检：每神展开格数齐全；本书例题逐个复算；与协纪（B007）表对照，核实「同／异」标注属实。
用法：python -I check_j12_shensha.py [仓库根]
"""
import json, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
L = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
doc = L('B089-j12-shensha.json')
assert {'source', 'pages', 'note', 'shensha'} <= set(doc)
S = {e['名']: e for e in doc['shensha']}
assert len(S) == len(doc['shensha']), '神名重复'

G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
GONG = set('坎坤震巽中乾兑艮离')
GRP4 = {'申子辰', '寅午戌', '巳酉丑', '亥卯未'}
GRP5 = {'甲己', '乙庚', '丙辛', '丁壬', '戊癸'}

# —— 1. 格数齐全 ——
SHAPE = {'年干': [set(G)], '月干': [set(G)], '命干': [set(G)], '年支': [set(Z)], '命支': [set(Z)], '月': [set(MON)], '季': [set('春夏秋冬')],
         '年干支': [set(JZ)], '山': [set(SHAN24)], '年组×月': [GRP4, set(MON)], '年支×月': [set(Z), set(MON)], '年干×月': [set(G), set(MON)],
         '阴阳年×月': [{'阳年', '阴年'}, set(MON)], '年干支×月': [set(JZ), set(MON)], '命干×年干': [set(G), set(G)],
         '年干组×命干支': [GRP5, set(JZ)], '命干组×太岁干支': [GRP5, set(JZ)], '年支（月同）': [set(Z)]}


def shape_ok(v, levels):
    if not levels:
        return True
    return isinstance(v, dict) and set(v) == levels[0] and all(shape_ok(x, levels[1:]) for x in v.values())


n_full = 0
for e in doc['shensha']:
    for f in ('名', '类别', '键', '起例', '据', '值', '宜忌', '制', '段号', '协纪'):
        assert f in e, (e['名'], f)
    assert e['段号'].startswith('¶'), e['名']
    if e['值'] is None:
        assert any(w in e['据'] for w in ('残', '无表', '未附')) or '说明' in e, e['名']
        continue
    if e['键'] in SHAPE:
        assert shape_ok(e['值'], SHAPE[e['键']]), e['名']
        n_full += 1
# 特殊形状
assert shape_ok(S['大月建']['值'], [{'甲庚丁癸', '乙辛戊', '丙壬己'}, set(MON)]) and set('甲庚丁癸乙辛戊丙壬己') == set(G)
assert shape_ok(S['月家丙丁火']['值'], [GRP5, set(MON), {'丙', '丁'}])
assert shape_ok(S['月太岁一星（元经，月）']['值'], [{'子午卯酉', '辰戌丑未', '寅申巳亥'}, set(MON)])
ts = S['太岁一星（元经，年）']['值']
assert all(set(ts[k]) == set(JZ) for k in ('上元', '中元', '下元')) and set(ts['太岁一星所在宫']) == set(Z)
assert len(S['天恩']['值']) == 15 and set(S['元经五行断（太岁一星应验）']['值']).__len__() == 15
assert set(S['六十甲子纳音']['值']) == set(JZ)
for k in ('大月建', '小月建（小儿杀）', '天官符（月家飞宫）', '地官符（月家飞宫）', '打头火（月家飞宫）', '天赦（飞宫方）', '月杀都天', '正气官星（年官飞宫）'):
    def leaves(v):
        return [x for y in v.values() for x in (leaves(y) if isinstance(y, dict) else [y])]
    assert set(leaves(S[k]['值'])) <= GONG, k

# —— 2. 本书推法与例题复算 ——
PN = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离'}
SEQ = [5, 6, 7, 8, 9, 1, 2, 3, 4]
fly = lambda c, t: PN[SEQ[((JZ.index(t) - JZ.index(c)) % 60) % 9]]
flyz = lambda c, t: PN[SEQ[((Z.index(t) - Z.index(c)) % 12) % 9]]
assert flyz('寅', '午') == '离'                               # ¶10827 庚午年戊寅入中，壬午到离（打头火）
assert S['打头火（月家飞宫）']['值']['寅午戌']['正月'] == '离'
assert S['天官符（月家飞宫）']['值']['申子辰']['正月'] == '中'   # ¶10797 子年正月寅入中，亥在中宫
assert S['地官符（月家飞宫）']['值']['子']['正月'] == '兑'       # ¶10809 子年正月寅入中遇辰（兑）
assert flyz('巳', '卯') == '乾'                               # ¶11011 母仓：四月巳入中，卯到乾
assert flyz('酉', '戌') == '乾'                               # ¶11005 天恩还宫：八月酉入中，戌在乾
assert S['正气官星（年官飞宫）']['值']['甲']['三月'] == '艮'      # ¶11023 甲年三月戊辰入中，辛未到艮
assert fly('己亥', '甲寅') == '坤' and fly('己亥', '乙卯') == '震' and fly('己亥', '丁巳') == '中'   # ¶11029–11031 戊戌命
assert fly('己亥', '己未') == '兑' and fly('己亥', '乙丑') == '巽'
assert fly('壬午', '丁亥') == '坎'                            # ¶11093 麒麟：庚子年五月壬午入中，丁亥到坎
assert fly('庚午', '壬申') == '兑'                            # ¶11123 本命官符：甲子年五月庚午入中，壬申到兑
assert S['阴的杀']['值']['戊癸']['丁未'] == '巽'                # ¶11283 癸亥生，丁未年于巳上起门楼
assert fly('甲子', '己巳') == '坎' and fly('己巳', '丙子') == '震'   # ¶10953 太岁吊替：甲子年作震
assert fly('丁丑', '庚辰') == '艮' and fly('庚辰', '辛巳') == '乾'   # ¶10997 紫白冲：丁丑年十二月作巳山亥向
assert fly('甲辰', '丙寅') == '离' and fly('甲辰', '壬寅') == '离'   # ¶11505 曾文辿课：岁禄岁马丙寅、命马壬寅到离
assert fly('癸亥', '戊子') == '震'                            # ¶11529 杨仙解讼（协纪引作阴贵戊子到震）
# 大将军还位（¶11627）：甲己年将军卯为丁卯，只有乙亥月丁卯回卯（震）；本书作「丙子月」不合
assert [m for m in ('丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥', '丙子', '丁丑') if fly(m, '丁卯') == '震'] == ['乙亥']
# 元经太岁一星恒在岁破宫（¶11229），并复算甲子年离、下元甲子六月月例（¶11203）
for c in range(1, 10):
    for zg, p in zip(Z, '坎艮艮震巽巽离坤坤兑乾乾'):
        o = {'中': 0, '乾': 1, '兑': 2, '艮': 3, '离': 4, '坎': 5, '坤': 6, '震': 7, '巽': 8}
        P = {v: k for k, v in o.items()}
        t = (c + o[p] - 1) % 9 + 1                             # 年星 c 入中，年支宫得星 t
        land = P[(c - t) % 9]                                  # 以 t 入中，c 所到之宫
        assert land == S['太岁一星（元经，年）']['值']['太岁一星所在宫'][zg], (c, zg)
assert S['太岁一星（元经，年）']['值']['下元']['甲子'] == 7 and S['太岁一星（元经，年）']['值']['下元']['乙丑'] == 6
assert S['月太岁一星（元经，月）']['值']['子午卯酉']['六月'] == 3   # ¶11203 六月三碧入中
# 都天太岁两例（¶11257–11259）：洛书数顺轮
order = lambda start: [PN[(start - 1 + i) % 9 + 1] for i in range(12)]
SILI = '太岁 太阳 丧门 太阴 官符 死符 岁破 龙德 白虎 福德 吊客 病符'.split()
assert order(1)[SILI.index('死符')] == '乾' == S['月杀都天']['值']['阳年']['正月']
assert order(8)[SILI.index('丧门')] == '坎' == S['月杀都天']['值']['阴年']['二月']
# 大月建：¶11325 逐宫表（宫：[艮起, 中起, 坤起] 所含月）
T11325 = {'中': ('四', '正十', '七'), '乾': ('三十二', '九', '六'), '兑': ('二十一', '八', '五'), '艮': ('正十', '七', '四'), '离': ('九', '六', '三十二'),
          '坎': ('八', '五', '二十一'), '坤': ('七', '四', '正十'), '震': ('六', '三十二', '九'), '巽': ('五', '二十一', '八')}
parse = lambda s: {'正': ['正月', '十月'], '正十': ['正月', '十月'], '三十二': ['三月', '十二月'], '二十一': ['二月', '十一月']}.get(s, [s + '月'])
dyj = S['大月建']['值']
for gong, cols in T11325.items():
    for grp, s in zip(('甲庚丁癸', '乙辛戊', '丙壬己'), cols):
        assert sorted(m for m in MON if dyj[grp][m] == gong) == sorted(parse(s)), (gong, grp)
# 天贼（推补）印证：十二月乙亥日
assert S['天贼']['值']['十二月'] == '亥' and S['天瘟']['值']['十二月'] == '卯' and S['天瘟']['值']['五月'] == '午'
# 盗方 ¶11129：甲金乙水丙火丁土戊木 循环
assert ''.join(S['盗方（逐年盗方纳音）']['值'][g]['纳音'][-1] for g in G) == '金水火土木金水火土木'
assert S['盗方（逐年盗方纳音）']['值']['戊']['干支'] == '辛酉'
# 戊己煞、天金神与原文 ¶10861 逐组
assert S['戊己煞（戊己都天）']['值']['乙'] == ['寅', '卯', '子', '丑'] and S['天金神（游天暗曜）']['值']['丙'] == ['寅', '卯', '子', '丑']
assert S['戊己煞（戊己都天）']['值']['丁'] == ['申', '酉'] and S['天金神（游天暗曜）']['值']['戊'] == ['申', '酉']
# 纳音表 ¶11889–11907 原文核对
assert S['六十甲子纳音']['值']['甲子'] == '海中金' and S['六十甲子纳音']['值']['壬戌'] == '大海水' and S['六十甲子纳音']['值']['庚寅'] == '松柏木'

# —— 3. 与协纪（B007）对照：「同」者逐格相等，「异」者确有不同 ——
X8 = L('B007-p306-334.json')
XY = {t['name']: t for t in L('B007-p110-153.json')['tables']}
XM = {t['神煞']: t for t in L('B007-p194-230.json')['tables']}
yr = lambda z: [g for g in GRP4 if z in g][0]
for grp, row in X8['飞天官符']['rows'].items():
    assert [S['天官符（月家飞宫）']['值'][grp][m] for m in MON] == row, grp
for z, row in X8['飞地官符']['rows_年支'].items():
    assert [S['地官符（月家飞宫）']['值'][z][m] for m in MON] == row, z
for grp, row in X8['飞大煞']['rows'].items():
    assert [S['打头火（月家飞宫）']['值'][grp][m] for m in MON] == row, grp
xs = X8['小月建']['rows_rule']
assert [S['小月建（小儿杀）']['值']['阳年'][m] for m in MON] == xs['阳年(子寅辰午申戌)']
assert [S['小月建（小儿杀）']['值']['阴年'][m] for m in MON] == xs['阴年(丑卯巳未酉亥)']
for g in GRP5:
    for i, m in enumerate(MON):
        assert S['月家丙丁火']['值'][g][m] == X8['丙丁独火']['rows_年干'][g][i], (g, m)
# 大月建：按年干（宗镜）与按年支（协纪）不同的年份
xdy = X8['大月建']['书定(依元经改正, 图同)']
diff_years = []
for y in JZ:
    zb = [k for k in xdy if y[1] in k][0]
    gb = [k for k in dyj if y[0] in k][0]
    if [dyj[gb][m] for m in MON] != xdy[zb]:
        diff_years.append(y)
assert len(diff_years) > 0 and all(y not in diff_years for y in JZ[:10])   # 甲子至癸酉十年相合
assert S['炙退（天皇炙退）']['值'] == X8['灸退']['rows_年支']
assert S['年独火']['值'] == X8['独火']['rows_年支']
assert S['巡山罗睺']['值'] == X8['巡山罗睺']['通书注(书斥为传写之误)'] != X8['巡山罗睺']['起例(图同,书从此)']
assert {g: ''.join(S['浮天空亡']['值'][g]) for g in G} == X8['浮天空亡']['选择宗镜']
assert any(set(S['浮天空亡']['值'][g]) != set(X8['浮天空亡']['起例(图同)'][g]) - set('乾坤艮巽坎离震兑') for g in G)
assert {k: ''.join(v) for k, v in {'丁壬': S['正阴符（年）']['值']['丁'], '戊癸': S['正阴符（年）']['值']['戊']}.items()} == {'丁壬': '离', '戊癸': '震'}
assert X8['阴府太岁']['起例_正阴府(图同)']['丁壬'] == '乾离'
for z in Z:
    assert S['天官符']['值'][z] == X8['天官符']['rows_年支'][z]
ZI = {z: i for i, z in enumerate(Z)}
for name, xname in (('地官符', '官符'), ('大将军', '大将军'), ('伏兵', '伏兵'), ('大祸', '大祸'), ('黄旛（墓库）', '黄幡')):
    assert [S[name]['值'][z] for z in Z] == XY[xname]['cells'], name
assert [S['三杀（劫杀、灾杀、岁杀）']['值'][z][0] for z in Z] == XY['劫煞']['cells']
assert [S['三杀（劫杀、灾杀、岁杀）']['值'][z][2] for z in Z] == XY['岁煞']['cells']
assert [S['破败五鬼']['值'][g] for g in G] == XY['破败五鬼']['cells']
assert [S['岁德合']['值'][g] for g in G] == XY['岁德合']['cells']
assert [S['岁德']['值'][g] for g in G] != XY['岁德']['cells']                       # 阴年不同
assert [S['岁刑']['值'][z] for z in Z] == XY['岁刑']['cells']
assert [S['天德（方）']['值'][m] for m in MON] == XM['天德']['values']
assert [S['月德（方）']['值'][m] for m in MON] == XM['月德']['values']
assert [S['月德合（方）']['值'][m] for m in MON] == XM['月德合']['values']
assert XM['天恩']['values'] == list(S['天恩']['值'])
assert [S['解神（天解、地解、月解、日解）']['值']['③正月起申顺行'][m] for m in MON] != XM['解神']['values']
xtz = L('B007-p231-268.json')
def find(o, name):
    if isinstance(o, dict):
        if o.get('神煞') == name or o.get('name') == name:
            return o
        if isinstance(o.get(name), dict):
            return o[name]
        for v in o.values():
            r = find(v, name)
            if r: return r
    if isinstance(o, list):
        for v in o:
            r = find(v, name)
            if r: return r
tz = find(xtz, '天贼')
assert tz and [S['天贼']['值'][m] for m in MON] != tz['row']
print(f'all checks passed：{len(S)} 神，{n_full} 神按键逐格齐全；大月建宗镜（年干）与协纪（年支）不同年份 {len(diff_years)} 个')
