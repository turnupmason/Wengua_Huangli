# python -W ignore m09_build.py — 九月（卷二十八，下册 p114–p135）：OCR 草稿 + 逐页看图所得补改 → m09.json
import json, sys
sys.stdout.reconfigure(encoding='utf8')
REPO = 'D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258'
D = json.load(open(REPO + '/docs/sources/data/B007-yuebiao.json', encoding='utf8'))['months']['9']['日']
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
K = {'ji': '吉神', 'xiong': '凶神', 'yi': '宜', 'ji_shi': '忌'}


def ins(lst, name, after=None, first=False):
    if first: lst.insert(0, name)
    elif after is None: lst.append(name)
    else: lst.insert(len(lst) - lst[::-1].index(after), name)  # after the last occurrence


def rep(lst, old, new):
    lst[lst.index(old)] = new


days = {}
for i, g in enumerate(JZ):
    s = D[g]
    d = {'page': 116 + i // 3, 'header': g + s['纳音'] + s['日体'] + s['建除'] + '日'}
    for k, c in K.items():
        d[k] = [('平治道涂' if x == '平治道途' else '玄武' if x == '元武' else x) for x in s[c]]  # 图作「涂」「玄武」
    d['zhushi_buyi'] = s['诸事不宜']; d['extra'] = ''
    days[g] = d

M = {}  # 印误：印本字 → 当作
def mis(g, printed, meant): M.setdefault(g, {})[printed] = meant

g = days
ins(g['甲子']['ji'], '天符', '民日'); mis('甲子', '天符', '天巫（推算）')
ins(g['戊辰']['ji_shi'], '祈福', first=True)
ins(g['己巳']['xiong'], '血忌', '天贼')
ins(g['壬申']['xiong'], '五离'); ins(g['壬申']['yi'], '袭爵受封', '上表章')
rep(g['丙子']['yi'], '袭爵受封', '龙爵受封'); mis('丙子', '龙爵受封', '袭爵受封')
ins(g['戊寅']['ji_shi'], '纳采问名', '结婚姻')
ins(g['辛巳']['yi'], '上册受封', '祭祀')
for x in ('甲申', '乙酉'): g[x]['header'] = g[x]['header'].replace('泉中水', '井泉水')
ins(g['甲申']['yi'], '安碓硙', '开渠穿井')
ins(g['己丑']['xiong'], '亥武'); mis('己丑', '亥武', '玄武')
ins(g['庚寅']['ji_shi'], '上官赴任', '出行'); ins(g['庚寅']['ji_shi'], '剃头', '解除')
ins(g['庚寅']['ji_shi'], '修置垣墙', '开仓库出货财'); mis('庚寅', '修置垣墙', '修置产室')
ins(g['壬辰']['ji_shi'], '祈福', first=True)
ins(g['丙申']['ji'], '金神'); mis('丙申', '金神', '金匮、鸣吠（推算）'); ins(g['丙申']['yi'], '袭爵受封', '上表章')
rep(g['丁酉']['xiong'], '天吏', '开吏'); mis('丁酉', '开吏', '天吏')
g['庚子']['xiong'] = ['灾煞', '天灾', '四忌', '九虚', '大煞', '归忌', '天牢']
mis('庚子', '天灾', '天火'); mis('庚子', '九虚', '九虎')
rep(g['庚子']['ji_shi'], '疗目', '求医疗目'); mis('庚子', '求医疗目', '求医疗病（或疗目）')
g['辛丑']['yi'] = ['祭祀']; rep(g['辛丑']['ji_shi'], '疗目', '求医疗目'); mis('辛丑', '求医疗目', '求医疗病（或疗目）')
mis('辛丑', '福德', '福生（推算）')
ins(g['壬寅']['ji_shi'], '结婚姻', '临政亲民')
rep(g['癸卯']['yi'], '疗目', '求医疗目'); mis('癸卯', '求医疗目', '求医疗病（或疗目）')
mis('癸卯', '开仓库', '开仓库出货财（忌列只印「开仓库」）')
rep(g['戊申']['yi'], '安碓硙', '安稚硝'); rep(g['戊申']['yi'], '扫舍宇', '扫舍字')
mis('戊申', '安稚硝', '安碓硙'); mis('戊申', '扫舍字', '扫舍宇')
ins(g['己酉']['xiong'], '天灾', '月害'); mis('己酉', '天灾', '天吏')
rep(g['己酉']['yi'], '扫舍宇', '扫舍字'); mis('己酉', '扫舍字', '扫舍宇')
g['辛亥']['ji'] = ['天德合', '月德合', '天恩', '相日', '吉期', '五富', '相日', '吉期', '五富', '敬安', '玉堂']
mis('辛亥', '相日、吉期、五富', '重出（印本连印两次）')
g['辛亥']['xiong'] = ['劫煞', '四穷', '九尾', '五虚', '土符', '重日']; mis('辛亥', '九尾', '九虎')
ins(g['辛亥']['yi'], '沐浴', '解除'); ins(g['辛亥']['ji_shi'], '平消道涂', '修饰垣墙'); mis('辛亥', '平消道涂', '平治道涂')
ins(g['壬子']['ji_shi'], '仓库', '竖柱上梁'); mis('壬子', '仓库', '修仓库')
ins(g['甲寅']['ji'], '鸣吠对'); ins(g['乙卯']['ji'], '鸣吠对')
rep(g['丙辰']['ji_shi'], '安碓硙', '安稚硝'); mis('丙辰', '安稚硝', '安碓硙')
g['丁巳']['extra'] = '宜列印作「忌祭祀、安床、畋猎」（首字「宜」误作「忌」），据文例归入宜'
g['己未']['header'] = '已未天上火专日'; mis('己未', '已未天上火专日', '己未天上火专收日（「己」作「已」，脱「收」）')
ins(g['己未']['ji_shi'], '安床', '移徙'); ins(g['己未']['ji_shi'], '破怀坏垣', '修饰垣墙')
mis('己未', '移徙（第一个）', '结婚姻'); mis('己未', '破怀坏垣', '破屋坏垣')
for x, v in M.items(): g[x]['misprint'] = v

head = ('寒露九月节，天道南行，宜向南行，宜修造南方。天德在戌，天德合在辰，月德在丙，月德合在辛，月空在壬，宜修造、取土。'
        '月建在戌，月破在辰，月厌在寅，月刑在未，月害在酉，劫煞在亥，灾煞在子，月煞在丑，忌修造、取土。三日、四日长星，十六日、十七日短星。'
        '寒露后二十七日往亡，土王用事后忌修造动土，巳、午日添母仓。霜降九月中，日躔在卯宫为九月将，宜用癸乙丁辛时。')
out = {'month': 9, 'juan': 28, 'pages': [114, 135],
       'head': {'text': head, 'jianyue': '甲己年建甲戌、乙庚年建丙戌、丙辛年建戊戌、丁壬年建庚戌、戊癸年建壬戌',
                'zibai': {'孟年': [['紫', '黄', '绿'], ['赤', '碧', '白'], ['黑', '白', '白']],
                          '仲年': [['白', '黑', '白'], ['绿', '紫', '黄'], ['白', '赤', '碧']],
                          '季年': [['碧', '白', '赤'], ['白', '白', '黑'], ['黄', '绿', '紫']]}},
       'days': days, 'tail': '右六十干支，从建戌者，始寒露，终霜降。其神煞吉凶，用事宜忌，具于表。',
       'note': '名目照印本原字（含印误）；印误逐日列于 misprint（印本字→当作）。「立券、交易」「开仓库、出货财」印本或断开，统一录作「立券交易」「开仓库出货财」。'}
json.dump(out, open('m09.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('ok', len(days))
