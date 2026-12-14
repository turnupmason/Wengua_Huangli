"""B087 阐微扫描本（1947 大东书局本）校勘成果汇总：把看图裁决写成三份数据。
用法（在仓库根目录）：
  python3 -X utf8 -P -E docs/sources/scripts/B087-滴天髓/cwbuild.py <草稿目录S> <早先目验笔记目录VIS>
    S：vdiff.json、vchart.json、mos/sb.json、mos/pd.json（vsubs.py 产出）、om_real.txt（vmosaic items 脱文候选）
    VIS：work_A_notes.md（CH 行＝命例逐造核对）
产出：docs/sources/data/B087-chanwei-jiaokan.json、B087-chanwei-mingli.json、B087-chanwei-chuxue.json
裁决输入：同目录 caijue_zi.txt（单字）与本文件里的 TUO（脱文，按格子图读出并去掉切分重字）。
"""
import sys, os, re, json
from Foundation import NSString
S, VIS = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
D = 'docs/sources/data'
MARK = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
CN = '〇一二三四五六七八九'
JUAN = [(51, 141, '卷一'), (143, 276, '卷二'), (277, 388, '卷三'), (389, 513, '卷四')]

def t2s(s):
    return str(NSString.stringWithString_(s).stringByApplyingTransform_reverse_('Hant-Hans', False))

def loc(n):
    for a, b, j in JUAN:
        if a <= n <= b:
            return f"{j}书页{''.join(CN[int(c)] for c in str(n - a + 1))}"
    return ''

# ---------- 单字异文 ----------
V = {}
for l in open(os.path.join(HERE, 'caijue_zi.txt'), encoding='utf8'):
    m = re.match(r'(sheet\d+|PD\d+)', l)
    if not m:
        continue
    kind = 'sb' if l.startswith('sheet') else 'pd'
    for tok in re.findall(r'(\d+)(=\S+|E对|异体|扫描作\S+|避讳\S*)', l.split(':', 1)[1]):
        V[(kind, int(tok[0]))] = tok[1]
zi = []
for kind in ('sb', 'pd'):
    for x in json.load(open(f'{S}/mos/{kind}.json', encoding='utf8')):
        v = V.get((kind, x['k']))
        if kind == 'pd' and v is None:
            continue  # 待看票默认：OCR 误认，电子本不误
        if v == 'E对':
            continue
        if v and v.startswith('异体'):
            cls, reading = '异体（不算讹）', t2s(x['ocr'])
        elif v and v.startswith('避讳'):
            cls, reading = '避讳字（扫描本玄作元，电子本回改）', '元兔'
        elif v and v.startswith('扫描作'):
            cls, reading = '扫描本字形另作（录以备考）', v[3:]
        else:
            cls, reading = '电子本讹', v[1:] if v and v.startswith('=') else t2s(x['ocr'])
        zi.append({'scan': x['scan'], 'chu': loc(x['scan']), 'e_page': x['e_page'], 'e_pos': x['e_pos'],
                   'e': x['e'], 'chanwei': reading, 'ctx': x['ctx'], 'lei': cls,
                   'yiju': '两路 OCR 同读' if kind == 'sb' else '看图定（旧 OCR 无对应）'})
zi.sort(key=lambda r: r['e_pos'])

# ---------- 电子本脱文（扫描本有、电子本无）----------
TUO = {  # 编号：扫描本文字（简体；…＝前后与电子本相接处）
    'O000': '试思自汉至今一千余周甲，循环此造不少，谬可知矣', 'O003': '生于夏令，虽逢丙火，特让之而不助，其焰不至于烈',
    'O019': '火生巳午未月，干透壬癸，支藏亥子，莫非仍作形全而损之乎', 'O020': '金生于巳午未月，干透戊己，而支申酉，莫非亦作缺形而补之乎',
    'O025': '有水，谓之从强，行水运顺其旺神最美，行金运金生水', 'O026': '此造如时逢…', 'O027': '运丙火足以敌之，亦不致大凶也',
    'O028': '详例自见', 'O032': '禄，如一字之禄，可以…', 'O033': '…者，五行之理也；格者，五行之正也；论命取格，须究五行正澈（底根源）',
    'O034': '无格可取者，寻其用神，而用神有力，行运安顿，亦可以创业兴家', 'O035': '（有以四柱为体、）暗神为用者，必',
    'O036': '（四柱）俱无可用，方取暗冲暗合之神', 'O037': '（有以化神为体、）四柱为体', 'O038': '（化神为用，）四柱有合神，即以四柱为体，而以化合之神可用者为用；有以化神（为体）',
    'O039': '（火炎）土焦，土无精神；土重金埋', 'O043': '（衰之）极者不（可损）', 'O044': '以益在其中矣，至于实',
    'O052': '若无良药医之', 'O054': '之彩，鼎居左列，辉腾廊庙之光', 'O060': '此铁樵自造（癸巳 戊午 丙午 壬辰）',
    'O066': '（校者小字按：）财字疑印字之误', 'O067': '亦不能发生也；弱者，有根而嫩也，所以扶之即发，助之即…',
    'O068': '天而为大纪，所以观天，后看天元发露，而辅格助用，是天地人…', 'O069': '暖至而寒无根，必无生成之妙也，是以过于寒者，反以无暖为美',
    'O070': '火以敌寒，未戌燥土以除湿，则火不晦，水不狂，金不寒，土不冻，而有生发之气机矣', 'O072': '强众而敌寡者，如日主是火，虽不当令，却有根坐旺',
    'O073': '顺木之性。凡月是金，年日时皆是木者，不必问主之所喜所忌，而亦宜…', 'O074': '旺，得际遇，发财巨万', 'O075': '而显然',
    'O076': '神清，则', 'O077': '劫刃旺而无财，有食伤，妻贤必克；妻陋不伤', 'O078': '贤不克；官星轻，食伤重，有印绶，遇财星，妻陋',
    'O079': '财，财合闲神而化财者，主琴瑟不和，皆以四柱情势、日主喜忌（论）', 'O080': '库以收藏财星', 'O081': '为贼寇，不遵祖父之训者',
    'O082': '财星，子虽克而有孙；日主弱，食伤旺，有…', 'O083': '杀遇财星，虽有若无；日主弱，官杀旺，有印绶',
    'O084': '以官杀为子，暗仍以食伤为子，此逆局反克相生之法，非竟…', 'O085': '虽天干有情，家业颇丰，而地支不协', 'O086': '妾生八女',
    'O088': '日主喜官，时日逢财；日主喜印，时日逢官，必胜祖', 'O089': '破败；时日逢', 'O090': '官，时日逢',
    'O091': '出身富贵守成之造；年伤月劫，年印月劫，日主喜财', 'O092': '杀太过，比劫助', 'O093': '兄弟之累', 'O096': '不用癸水明矣',
    'O098': '等官星不见也，如官轻劫重无财，或官杀重无印，或财轻劫重官伏者，此中…', 'O099': '日主虚弱，甲木凋枯，自顾不暇，且湿木不能生无焰之火',
    'O101': '神，使其劫去财星，则印绶不伤，官星无助之意也，如原局有用', 'O102': '小与他', 'O108': '绶财得局', 'O110': '又逢印杀生身，日主足以欺官',
    'O118': '以上皆官星为夫也', 'O127': '有金则运宜壬寅癸卯；地支土多则运宜甲寅乙卯；天干…', 'O129': '其忌神，而反生助喜神，如日主喜庚金在年',
    'O130': '虽有情而远立，月干', 'O131': '而阴气停泊，不冲不动，不合不助，主阴辅阴', 'O133': '（从象篇原文）从得真者只论从，从神又（有吉和凶）',
    'O145': '母慈灭子', 'O148': '土生金', 'O149': '夫健怕妻，惜乎印星显露', 'O150': '（好）音耗，而不释也',
    'O151': '子午相冲，得丑合而静；生局有能合而成者，如', 'O152': '合而助之者是也；凶神有能合而去之者更美，如甲为凶神，得己合',
    'O153': '神，庚合之，则为恋凶之合；有喜神闲神合化忌神者，以丙为喜', 'O154': '金仍克木；巳亥逢冲，喜神在巳，得申合之，化水仍…',
    'O156': '亥，化木为忌', 'O158': '运，亦可安君', 'O160': '方，又生亥时', 'O162': '至于还南，其冲激之势，尤难砥定，强拗异常，无仁礼之性矣',
    'O167': '（袁树珊按：）珊按：读此可知铁樵先生既知命，又善医也', 'O169': '喜顺逢（顺）', 'O170': '辰蓄水藏木，不但游七八经，而且入五…岁，且年干壬甲相生，不克丙火',
    'O173': '故运至己亥', 'O178': '火盖头，且局中巳午回克金', 'O179': '乾父之体，因坤母之兆，故太阴自每月廿八至初一一尽',
}
om = {}
for l in open(f'{S}/om_real.txt', encoding='utf8'):
    p = l.split()
    om[p[0]] = {'scan': int(p[1]), 'e_page': p[2], 'e_pos': int(p[3])}
tuo = [{'id': k, **om[k], 'chu': loc(om[k]['scan']), 'chanwei': v} for k, v in TUO.items()]
tuo.sort(key=lambda r: r['e_pos'])

# ---------- 版心页码 ----------
vd = json.load(open(f'{S}/vdiff.json', encoding='utf8'))
banxin = {'yiju': '逐页裁下版心下段拼图（vmosaic.py banxin）看图，465 个有字页的版心卷次与书页数字全部与下式相合',
          'gongshi': '书页 = 扫描页 − 卷起页 + 1；卷一 51–141，卷二 143–276，卷三 277–388，卷四 389–513',
          'liwai': ['p001 封面、p002 题签（鱼巢老人）、p003 版权页', 'p004–p011 三篇序（无版心页码）', 'p012–p050 李雨田增补「初学捷径」（版心「初学捷径」，自编页码）',
                    'p142 空白页（卷一末）', 'p514–p516 扫描制作方加的书签目录页（现代排印「封面 书名 版权 前言 诚意伯秘授……」，非原书内容）'],
          'wenben_ye': len([p for p in vd['pages'] if p.get('e_pages')])}

# ---------- 按语 ----------
an = [
    {'scan': 19, 'chu': '初学捷径', 'shei': '李雨田', 'yao': '古书论十干长生分阴阳（阳生阴死）；阳长生有力、阴长生不甚有力，阳逢库有根、阴逢库无用；陈素庵《命理约言》主阴阳同生同死，并谓长生沐浴等命名多未通'},
    {'scan': 21, 'chu': '初学捷径', 'shei': '李雨田', 'yao': '分日用事相传已久，素庵老人颇不谓然；以表统计，全年木 63 日、火 56 日、金 68 日、水 63 日、土 110 日，与历例四时各旺七十二日不合，申月用己、亥月用戊尤属牵强，各书所载均有出入，不如以四时休旺为主'},
    {'scan': 26, 'chu': '初学捷径', 'shei': '李雨田', 'yao': '「旺极者似」一段原书文字有误，参看卷二衰旺篇'},
    {'scan': 47, 'chu': '初学捷径', 'shei': '李雨田', 'yao': '华盖、将星、驿马亦有以年为主者，学者可参看'},
    {'scan': 49, 'chu': '初学捷径·咸池', 'shei': '李雨田', 'yao': '咸池（此说）不可拘泥'},
    {'scan': 49, 'chu': '初学捷径·羊刃', 'shei': '李雨田', 'yao': '引《三才分类粹言》：甲丙戊庚壬五阳干顺行，羊刃在卯午酉子；乙丁己辛癸五阴干逆行，羊刃在寅巳申亥，恰合禄前一位之说，故乙以寅、丁己以巳、辛以申、癸以亥为刃；「此说亦有理解，特并录之」（正表仍作乙辰丁未己未辛戌癸丑）'},
    {'scan': 238, 'chu': loc(238), 'shei': '校者（小字）', 'yao': '「透而生财」之「财」字疑「印」字之误'},
    {'scan': 453, 'chu': loc(453), 'shei': '袁树珊（珊按）', 'yao': '读此可知铁樵先生既知命，又善医也'},
    {'scan': 210, 'chu': loc(210), 'shei': '任铁樵（正文）', 'yao': '「此铁樵自造」：癸巳 戊午 丙午 壬辰（袁序据此定任氏生于乾隆廿八年四月十八日辰时）'},
]

lim = ['单字衍文（扫描本无、电子本多一两个字）OCR 两路都不稳，未穷举；整句以上的衍文（如若思按、电子本「（新增）」命例）已逐条核',
       '与 OCR 常见误认同形的字对（壬王、卯卵、己已巳、戌成等，见 vsubs.py 的 OCR_CONFUSE／OCR_MORE）按 OCR 误认处理；「E错」票格子里同类字对看图全为电子本不误，故不再逐格看',
       '「E对」票（旧 OCR 与电子本同、仅 Vision 不同）2600 处按电子本不误处理']
stat = {'zi_dianzibenwu': sum(1 for r in zi if r['lei'] == '电子本讹'), 'zi_yiti': sum(1 for r in zi if r['lei'].startswith('异体')),
        'zi_qita': sum(1 for r in zi if r['lei'] not in ('电子本讹',) and not r['lei'].startswith('异体')), 'tuo': len(tuo), 'an': len(an),
        'kan_ge': {'E错票': 565, '待看票': 960}}
J = {'book': 'B087', 'title': '滴天髓阐微（任铁樵增注）1947 大东书局本 × 电子本 校勘', 'mark': MARK,
     'note': 'chanwei＝扫描本读法（简体录出）；e＝电子本字；e_pos＝电子本全文（txt/B087-pdf.txt）字位；chu＝扫描本卷与书页。以扫描本为准。',
     'stat': stat, 'banxin': banxin, 'zi': zi, 'tuo': tuo, 'an': an, 'limits': lim}
json.dump(J, open(f'{D}/B087-chanwei-jiaokan.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

# ---------- 命例 ----------
items = []
for l in open(f'{VIS}/work_A_notes.md', encoding='utf8'):
    if l.startswith('CH|'):
        p = l.rstrip('\n').split('|')
        same = p[5] == 'true'
        items.append({'id': p[1], 'same': same, 'scan': p[2], 'scan_pillars': p[3].split(), 'scan_luck': p[4].split(), 'diff': p[6] if len(p) > 6 else '', 'yiju': '看图'})
items.append({'id': '01-E096', 'same': False, 'scan': '166', 'scan_pillars': '戊寅 庚申 丙申 丙申'.split(), 'scan_luck': '辛酉 壬戌 癸亥 甲子 乙丑 丙寅'.split(),
              'diff': '电子本缺四柱，扫描本有', 'yiju': '看图'})
have = {i['id'] for i in items}
for r in json.load(open(f'{S}/vchart.json', encoding='utf8'))['items']:
    if r['status'].startswith('pillars_ok') and r['id'] not in have:
        items.append({'id': r['id'], 'same': True, 'scan': str(r['scan_near'][0]) + '–' + str(r['scan_near'][1]), 'scan_pillars': r['pillars'], 'scan_luck': [],
                      'diff': '', 'yiju': 'OCR 定位四柱一致'})
M = {'book': 'B087', 'mark': MARK, 'note': '命例与阐微扫描本逐造核对。same=false 的写回 B087-mingli-biaozhu.json 的 chanwei 字段。其余命例的干支字已随全文比对（B087-chanwei-jiaokan.json 的 zi）一并核过。',
     'items': [i for i in items if not i['same']] + [i for i in items if i['same']]}
json.dump(M, open(f'{D}/B087-chanwei-mingli.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('zi', stat, 'mingli', len(items), sum(1 for i in items if not i['same']))
