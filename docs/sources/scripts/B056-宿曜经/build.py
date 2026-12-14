"""B056《宿曜经》2026-12-14 补齐构建脚本。
生成：
  docs/sources/data/B056-qilei.json   七类宿两卷宜忌（P11–P12、P25–P26）
  docs/sources/data/B056-riming.json  十五日名两卷分录（P16–P19）
  docs/sources/data/B056-tu.json      二十七宿十二宫图两幅（P21、P22，看图录入）
  docs/sources/data/B056-fanming.json 梵汉（胡、波斯）名对照（由各表汇出）
  docs/sources/data/B056-*.txt        每份 B056 JSON 的人读版
  docs/knowledge/tianwen/B056-宿曜经/01-卷上.md、02-卷下.md（据 segments.py）
  docs/sources/books/B056/fugai.md    逐页、逐段覆盖表
用法：python -X utf8 -P -E build.py [宿曜经.pdf]
AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, os, re, sys
import fitz
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
KB = os.path.join(ROOT, 'docs', 'knowledge', 'tianwen', 'B056-宿曜经')
BOOK = os.path.join(ROOT, 'docs', 'sources', 'books', 'B056')
PDF = sys.argv[1] if len(sys.argv) > 1 else '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/宿曜经.pdf'
sys.path.insert(0, HERE)
from segments import S as SEGS

META = {"source": "宿曜经.pdf（《文殊师利菩萨及诸仙所说吉凶时日善恶宿曜经》，唐不空译、杨景风修注，大正藏 T21 No.1299，CBETA 2023.Q4 电子本）",
        "ledger": "B056", "by": "Claude（AI）", "date": "2026-12-14", "review": "AI 录入整理；创始人 2026-12-06 授权默认审定",
        "locator": "P = PDF 页（1 起；PDF 页 = 电子书印码 + 1）；原字照 CBETA 繁体"}

def dump(name, obj):
    with open(os.path.join(DATA, name), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1); f.write('\n')

# ── 七类宿（逐字依 CBETA 文字层，顿号分项）
QILEI = {
 "juanshang_P11_P12": {
  "安重": {"xiu": "畢翼斗壁", "yi": "造宮殿、伽藍、館宇、寺舍，種蒔、修園林、貯納倉庫、收積穀米、結交朋友、婚姻、榮命時相、造家具、設學、供養、入道場及安穩，并就師長入壇受灌頂法，造久長之事", "ji": "遠行、索債、無保進路、造酒、剃頭剪甲、博戲", "sheng": "安重威肅、正福德、有大名聞"},
  "和善": {"xiu": "觜角房奎", "yi": "入道場、問學技藝、習真言、結齋戒、立道場受灌頂、造功德、設音樂，及吉祥事喜慶、求婚、舉放、對君王參將相、冠帶出行、服藥合和", "ji": "", "sheng": "柔軟溫良，聰明而愛典教"},
  "毒害": {"xiu": "參柳心尾", "yi": "圍城破營、設兵掠賊、交陣破敵、劫盜攎蒱、射獵", "ji": "", "sheng": "磣毒、剛猛惡性"},
  "急速": {"xiu": "鬼軫胃婁", "yi": "放債貸錢、買賣交關、進路出行、調六畜、乘習鷹鷂、設齋行道、入學受業、服藥、入道場受灌頂、市買", "ji": "", "sheng": "剛猛而捷疾，有筋力"},
  "猛惡": {"xiu": "星張箕室", "yi": "守路設險、劫掠相攻、攎蒱、博戲、造兵器、謀斷、決囚徒、放藥、行酪、射獵、祭天祀神、承兵威", "ji": "", "sheng": "兇害猛殺，宜捨身出家作沙門"},
  "輕燥": {"xiu": "井亢女虛危", "alias": "行宿", "yi": "學乘象馬、驕射馳走、浮江汎舟、奉使絕域和國入蕃，又勸行禮樂、蘭閱兵馬、種蒔、造酒、合和藥", "ji": "", "sheng": "澆薄，不然則質直平穩"},
  "剛柔": {"xiu": "昴氐", "yi": "鍛鍊爐治、修五行家具，及造瓦、買賣之事。又宜設齋、送葬、鑽鍊酥乳、計算畜生、入宅、王者作盟會", "ji": "", "sheng": "為性寬柔而猛，君子之人流也"}},
 "juanxia_P25_P26": {
  "安重": {"xiu": "畢翼斗壁", "yi": "造莊宅、宮殿、寺觀、義堂，種蒔裁接、修立園林、貯納倉庫、收積穀麥、納交投友、成禮為婚，冊君王、封將相、授官榮、錫班職，造裝具、設齋供、入道修行及祈安隱，并就師學、入壇場受灌頂，造一切久長事務", "ji": "舉債、充保、遠行進路、造酒、剃毛髮、除爪甲、結仇嫌恨讎隙、習婬慾、學擹蒲"},
  "和善": {"xiu": "觜角房奎", "yi": "入道、問學、伎藝，能習呪法、結齋戒、入壇受灌頂、建功德、設音樂，吉祥事、慶善業，成禮求婚、還錢舉債，見君王、參宰相，服飾新衣裳、冠帶好珠寶、作交關、營家業、進途、結親友、服湯藥、醫療眼、造一切穩善事務", "ji": ""},
  "毒害": {"xiu": "參柳心尾", "yi": "圍城破營、徵兵喫賊、欺誑鬪爭、烈陣交鋒、申決烈破、和合行盜劫、設誓、攎蒱博戲、造械具戰具、閱兵馬點募健兒、採覘寇敵、漸決兇逆、誅戮罪人、施毒藥、施磣害、調習象馬、練祿鷹犬，一切猛浪事務", "ji": "", "fu": "其尾宿日，宜種蒔苗稼、栽接樹木、營造宅屋、立園林，一切嚴固鬪競剛柔猛浪辛苦等事"},
  "急速": {"xiu": "鬼軫牛婁", "yi": "放錢貸債、賣交關、行途進路、往使征伐、估客上道、商主過磧、調伏畜生、教習鷹犬、設齋行施、習讀經書、教人典誥、學諸伎能、服食湯藥并受佩持護身之術、竪幢建旌麾、造扇障營蓋傘、入壇場受灌頂、騎象馬乘輿", "ji": ""},
  "猛惡": {"xiu": "胃星張箕室", "yi": "守路嶮、行劫行盜、構鬪端、起設誑、博戲攎蒱、強梁侵奪、姦非婬穢、國城斫營、造械具戰具、書兵謀、放毒藥、施磣害、斬決怨敵、誅戮罪逆、穰祭星辰、祈禱軍福，一切艱難事務", "ji": "", "fu": "又張宿，宜作愛敬法。又其箕宿，宜鑿井穿坑、填水渠、開河路，一切勞擾事務"},
  "輕": {"xiu": "井亢女虛危", "alias": "行宿（段首衍「軫」字，見 S6）", "yi": "學乘騎象馬驢騾駝䮫及水牛等諸畜，調習野獸并捉乘騎，汎舟繫棹、渡水浮江，奉使騁域、說敵和怨、徵納庸調、收斂租稅，觀音樂、看大禮、買賣興販、營造車、乘點閱兵士，一切輕捷事務", "ji": "", "fu": "又其危、井宿直，宜營稼穀、造酒醴、穿坑、通決河渠、合湯藥"},
  "剛柔": {"xiu": "昴氐", "alias": "平等宿；兼善惡、帶剛柔", "yi": "鍛鍊鐵、銷鑠金銀、打釧鈿環珮、造作五行調度、燒瓶瓦器、設齋造葬、焚屍埋殯、鑽燧變火、擊酪出酥、壓蒲桃、搦粆糖，放牛行禮、遣馬逐群、檢幸厩牧、點數畜生，造車器械具、從域出莊返城，移入新宅、棄劫舊墟室，笞責非為、決戮罪過并王者盟誓結信", "ji": "", "fu": "又其氐宿，宜種蒔花藥、栽接樹木"}},
}
QILEI_NOTE = "卷上七類只用 27 宿（無牛），每宿恰一次；卷下把胃移入猛惡、牛列入急速，成 28 宿每宿恰一次（check.py 核）。兩卷生人性情只卷上有。"

# ── 十五日名，兩卷分錄
R = lambda name, god, yi, ji='', shi='': {k: v for k, v in dict(name=name, god=god, yi=yi, ji=ji, shi=shi).items() if v}
RIMING = {
 "juanshang_P16_P17": {
  "1/16": R('建名日', '梵天', '為善業、學道求仙及事師尊宿', '遠出行'),
  "2/17": R('得財日', '造化神', '合藥、按摩、工巧、出行、結交、婚親、增益田宅'),
  "3/18": R('威力日', '那羅延', '摧敵除逆、習戰畜獸、獎訓下人、營田種蒔'),
  "4/19": R('猛武日', '閻羅天', '作惡業、殺害殘賊、摧伏叛逆', '為善事却凶'),
  "5/20": R('圓滿日', '日天子（卷下作月天子，見 S6）', '為善業，修營床帳及車乘衣服、營田宅、結婚'),
  "6/21": R('求名日', '童子神', '久長安定事，營宅宇、寢廟，及建國邑、伽藍、牛馬坊廐', '出行'),
  "7/22": R('友朋日', '北斗天', '結交、慶喜、安定、和藥，王者初服及造旌旗帷帳', '遠行'),
  "8/23": R('大戰日', '婆藪天', '力用之事，造兵仗、城壘、穿濠塹'),
  "9/24": R('凶猛日', '毘舍闍鬼', '圍城縛敵、進途伐逆', '入宅及削髮'),
  "10/25": R('善法日', '善法神', '安久之事及急速飛捷，穿鑿井竈、修道、作功德、伽藍順法之事'),
  "11/26": R('慈猛日', '自在天', '新立宅舍、營建城廟館宇厩[土*曹]，及設大祭、祀天神'),
  "12/27": R('名聞日', '日天子', '作久長安國之事，及車乘倉庫', '放債'),
  "13/28": R('最勝日', '大魔王', '所作皆急速，著衣服華鬘、金玉裝畫，嫁娶、修車乘、入壇場學法求道'),
  "14/29": R('勇猛日', '藥叉大將', '擒縛掩捕、詭詐相謀害', '遠行'),
  "15/30": R('吉祥日', '魂靈神', '祭先亡、作婆羅門大祭求福、布施供養師僧尊長、學戒、善事、求法')},
 "juanxia_P18_P19": {
  "1/16": R('建名日', '鉢闍鉢底（唐云梵王）', '善業、學伎藝、苦節修行布施等事，及作愛敬、增益長久之事', '遠行'),
  "2/17": R('得財日', '苾利訶馺鉢底神（唐云造化神）', '按摩、合藥、作工巧法、遠行進路、結交婚姻'),
  "3/18": R('威力日', '毘紐神（亦云那羅延天）', '摧敵除逆、調習象馬四足諸畜等，及訓將惡人下賤之類，營田種蒔有大為作事', '', '十八日夜惡，中夜已後還吉'),
  "4/19": R('猛武日', '閻謨神（唐云閻羅王）', '作惡業、殺害、一切不善殘酷業；摧敵破逆吉', '餘不吉', '四日夜不吉，中夜已後吉'),
  "5/20": R('圓滿日', '蘇謨神（唐云月天子）', '修福善業，作臥具床座、衣服莊飾物及車輿等物，營田宅、結婚姻，諸慶樂事'),
  "6/21": R('求名日', '摩羅神（唐云童子天）', '諸久長安定之事，營田宅及天廟、福舍、伽藍、建城邑，立牛馬坊、諸畜坊厩', '遠行進路'),
  "7/22": R('朋友日', '七婆怛沙耶仙神（唐云北斗）', '結朋友、安定之事，王者服新衣，及纛幟床座臥具、大寶嚴飾之物', '', '二十二晝惡，午後吉'),
  "8/23": R('力戰日', '婆娑善神（唐云婆藪天）', '力用之事，修造攻戰之具、置邊衝險固城壘塚塹、調乘象馬', '', '八日晝惡，午後吉'),
  "9/24": R('凶猛日', '嚕達囉尼神（唐云毘舍闍鬼王）', '圍城縛敵、進途伐逆取毒', '入宅、修理髮', ''),
  "10/25": R('善法日', '蘇達謨神（唐云善法神）', '久長事及急速事，置井、穿鑿坑塹、行法修道，作功德福舍、伽藍，諸順法及愛敬等事', '', '二十五日夜不吉，半夜已後通吉'),
  "11/26": R('慈猛日', '嚕捺嚧神（唐云自在天）', '新立宅舍、營天廟、城邑、官曹館室、伽藍殿塔，及火祭室、功德福舍', '', '十一日夜惡，中夜後還吉'),
  "12/27": R('名聞日', '阿逸都神（唐云「曰天子」，當作日天子，見 S6）', '久長安定事，及修輦輿、嚴飾頭髮、置倉生藏', '放債取債'),
  "13/28": R('最勝日', '鉢折底神（唐云天魔）', '急速事，敬愛之事、取婦人及乘車輿，入壇場習行道術'),
  "14/29": R('勇猛日', '藥蒭神（唐云藥叉將）', '擒縛、相詭誑事、暴虐惡人、作非法之物，行詐妄詭誘怨敵', '遠行進路', '二十九日晝惡，午後吉'),
  "15/30": R('吉相日', '必多盧神（唐云魂靈神）', '祭先亡、作婆羅門大祠求安隱法，及布施、供養父母尊者諸天，持齋戒施食，及諸祭祠', '', '十五日晝惡，午後吉')},
}

# ── 二十七宿十二宫图两幅（看图录入：外圈逆时针 12 格；中圈、内圈、中心均逆时针，自正上方分隔线左侧一格起）
OUTER = [['角亢', '二月十五日', '角'], ['氐房', '三月十五日', '氐'], ['心尾', '四月十五日', '心'], ['箕斗', '五月十五日', '箕'],
         ['女虛危', '六月十五日', '女'], ['室壁奎', '七月十五日', '室'], ['婁胃', '八月十五日', '婁'], ['昴畢', '九月十五日', '昴'],
         ['觜參井', '十月十五日', '觜'], ['鬼柳', '十一月十五日', '鬼'], ['星張', '十二月十五日', '星'], ['翼軫', '正月十五日', '翼']]
MIDDLE = ['第九弓宮', '第十摩竭宮', '第十一寶瓶宮', '第十二魚宮', '第一羊宮', '第二牛宮', '第三男女宮', '第四蟹宮', '第五師子宮', '第六雙女宮', '第七秤宮', '第八蝎宮']
TU = {"meta": META,
 "note": "兩幅都是大正藏原圖的掃描影像（無文字層），看圖逐格錄入（PyMuPDF 3–8 倍渲染）。四層：外圈 27 宿分 12 格、各格標一個「某月十五日」即該月望宿；中圈十二宮（羊宮為第一，同卷下行動禁閉法）；內圈宮主「某位」；中心一圈 12 個曜字。各層都按逆時針順序遞進；兩幅只是各層相對轉的位置不同。",
 "outer_ccw": [{"xiu": a, "label": b, "wang": c} for a, b, c in OUTER],
 "middle_ccw": MIDDLE,
 "fig1_P21": {
  "top": "外圈正上方分隔線左為角亢（二月十五日），右為翼軫（正月十五日）；中圈正上方分隔線左為第九弓宮，右為第八蝎宮",
  "outer_over_middle": {m: OUTER[i][0] for i, m in enumerate(MIDDLE)},
  "inner_ccw": ['歲星位', '鎮星位', '鎮星位', '歲星位', '熒惑位', '太白位', '辰星位', '大陽位', '太陰位', '辰星位', '太白位', '熒惑位'],
  "center_ccw": '木土土木火金水月日水金火',
  "obs": "內圈與中圈對位：弓歲、摩竭鎮、寶瓶鎮、魚歲、羊熒惑、牛太白、男女辰、女辰、秤太白、蝎熒惑皆合經文；唯蟹宮內作「大陽位」、師子宮內作「太陰位」，與經文（師子太陽、蟹太陰）及中心圈（師子對「日」、蟹對「月」）相反。外圈與中圈：角亢在弓宮上，與經文（角亢屬秤宮）差 2 格。"},
 "fig2_P22": {
  "top": "外圈正上方分隔線左為昴畢（九月十五日），右為婁胃（八月十五日）；中圈同第一幅（左第九弓宮、右第八蝎宮）",
  "outer_over_middle": {m: OUTER[(i + 7) % 12][0] for i, m in enumerate(MIDDLE)},
  "inner_ccw": ['大陰位', '大陽位', '辰星位', '太白位', '熒惑位', '歲星位', '鎮星位', '鎮星位', '歲星位', '熒惑位', '太白位', '辰星位'],
  "center_ccw": '月日水金火木土土木火金水',
  "obs": "內圈自身次序（太陰、太陽、辰、太白、熒惑、歲、鎮、鎮、歲、熒惑、太白、辰）即蟹、師子、女……的宮主，次序合經文；但整圈相對中圈轉了 5 格（弓宮內是太陰位）。外圈昴畢在弓宮上、角亢在牛宮上，與經文（角亢屬秤宮）差 5 格；兩幅外圈互差 7 格。"},
 "conclusion": "兩圖外圈、內圈相對中圈的位置互不相同，都不合經文第一品（P4–P5）十二宮配宿與宮主；推定原圖是可轉動對位的「宿曜盤」示意，印本各層位置不定。宮宿配屬、宮主以經文 P4–P5 為準（S6-05）；外圈 12 格的望宿標記兩圖一致，且與 P6、P20 月名、推法逐月相合（check.py 核）。"}

def build_fanming(x27, tab):
    q = tab['qiyao_P12_P14_P27_P30']['names_P28']
    yao = {'日': '太陽', '月': '太陰', '火': '熒惑', '水': '辰星', '木': '歲星', '金': '太白', '土': '鎮星'}
    return {"meta": META,
            "note": "由本書各處匯出的梵、胡、波斯名與唐名對照；七曜出卷下第八品 P28，十五日神出卷下白黑月所宜吉凶曆 P18–P19，月名出 P5–P6、P20，二十七宿神名與姓出卷上第二品 P7–P11。",
            "qiyao_P28": [{"yao": k, "tang": yao[k], **v} for k, v in q.items()],
            "riming_shen_P18_P19": [{"day": k, "fan_tang": v['god']} for k, v in RIMING['juanxia_P18_P19'].items()],
            "yueming_P5_P20": [{"tang": f"{m}月", "xiu_month": f"{w}月"} for m, w in zip(['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], '翼角氐心箕女室婁昴觜鬼星')] + [{"tang": "九月", "fan": "迦提（梵語昴星名）"}],
            "xiu_shen_xing_P7_P11": [{"xiu": x['xiu'], "shen": x['god'], "xing": x['surname']} for x in x27['xiu']]}

# ── 人读版 .txt
def txt_lines(o, ind=0):
    sp = '  ' * ind
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, (dict, list)) and v and not all(isinstance(z, (str, int, float)) for z in (v.values() if isinstance(v, dict) else v)):
                yield f'{sp}{k}：'; yield from txt_lines(v, ind + 1)
            elif isinstance(v, dict):
                yield f'{sp}{k}：' + '；'.join(f'{a} {b}' for a, b in v.items())
            elif isinstance(v, list):
                yield f'{sp}{k}：' + '、'.join(str(z) for z in v)
            else:
                yield f'{sp}{k}：{v}'
    elif isinstance(o, list):
        for i, v in enumerate(o):
            if isinstance(v, dict) and all(not isinstance(z, (dict, list)) or isinstance(z, list) and all(isinstance(w, str) for w in z) for z in v.values()):
                yield sp + '｜'.join(f'{a}：{"、".join(b) if isinstance(b, list) else b}' for a, b in v.items() if b not in (None, '', []))
            else:
                yield f'{sp}[{i + 1}]'; yield from txt_lines(v, ind + 1)
    else:
        yield f'{sp}{o}'

def grid(rows, cols, title):
    out = [title, '      ' + ' '.join(f'{c:>3}' for c in cols)]
    for r, vals in rows:
        out.append(f'{r:>5} ' + ' '.join(f'{v:>3}' for v in vals))
    return out

def write_txt(name):
    o = json.load(open(os.path.join(DATA, name), encoding='utf-8'))
    head = [f"# {name}（人读版，build.py 生成；以同名 .json 为准）", f"# {o.get('meta', {}).get('source', '')}", '# AI 录入整理；创始人 2026-12-06 授权默认审定', '']
    body = []
    o2 = {k: v for k, v in o.items() if k != 'meta'}
    if name == 'B056-yuexiu.json':
        tb = o2.pop('table_by_rule')
        body += grid([(f'{d}日', [tb[str(m)][str(d)] for m in range(1, 13)]) for d in range(1, 31)], [f'{m}月' for m in range(1, 13)], '【按经文推法的月宿表 table_by_rule：行＝农历日，列＝农历月】')
        raw = o2.pop('datang_yuejian_tu_P6_P7_raw')
        body += [''] + grid([(k, list(v)) for k, v in raw['rows'].items()], ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], '【大唐月建图原样（P6–P7）：行＝日，列＝表头所标月】')
        body += [f"  check：{raw['check']}", f"  note：{raw['note']}", '']
    if name == 'B056-27xiu.json':
        xs = o2.pop('xiu')
        body += ['【逐宿】']
        for x in xs:
            body.append(f"■ {x['xiu']}宿（27 宿序 {x['order27']}）　星 {x['stars']}｜形 {x['shape']}｜神 {x['god']}｜姓 {x['surname']}｜食 {x['food']}")
            for k, lab in [('juanshang_yi', '卷上宜'), ('juanshang_ji', '卷上忌'), ('juanxia_yi', '卷下宜'), ('juanxia_ji', '卷下忌')]:
                if x.get(k): body.append(f"    {lab}：{'、'.join(x[k])}")
            body.append(f"    裁衣：卷上「{x['juanshang_caiyi']}」｜卷下歌「{x['caiyi_song']}」｜可裁 {'是' if x['caiyi_ok'] else '否'}")
            body.append(f"    七类：卷上 {x['group_juanshang']}｜卷下 {x['group_juanxia']}｜宫足 {'、'.join(x['gong_zu'])}｜触身 {x['touch_part']}｜月合 {x['yuehe']}")
            z = x['jingfeng_zhongguo']
            body.append(f"    生人（概括）：{x['shengren_gaikuo']}｜景风注中国天文：{z['stars']} 星，主{z['zhu']}，{z['fang']}方")
        body.append('')
    body += list(txt_lines(o2))
    with open(os.path.join(DATA, name[:-5] + '.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(head + body) + '\n')

# ── 逐段文字定位
def pages_text():
    d = fitz.open(PDF)
    out = []
    for i, p in enumerate(d):
        t = re.sub(r'^\s*\d+\s*\n', '', p.get_text(), count=1)  # 去页首印码
        out.append(re.sub(r'\s', '', t))
    return out

def locate():
    pt = pages_text()
    full, starts = '', []
    for t in pt:
        starts.append(len(full)); full += t
    pos, res = 0, []
    for s in SEGS:
        if s['anchor'] is None:
            res.append(dict(s, at=None, pages=[s['page']])); continue
        k = full.find(s['anchor'], pos)
        if k < 0: raise SystemExit(f"锚找不到：{s['id']} {s['anchor']}")
        res.append(dict(s, at=k)); pos = k + 1
    texted = [r for r in res if r['at'] is not None]
    for a, b in zip(texted, texted[1:] + [None]):
        end = (b['at'] if b else len(full)) - 1
        pg = lambda c: max(i for i, st in enumerate(starts) if st <= c) + 1
        a['pages'] = list(range(pg(a['at']), pg(max(end, a['at'])) + 1)); a['chars'] = end - a['at'] + 1
    return res, full, starts, pt

def expand(p, x27, tab):
    if not p.startswith('AUTO:'): return [p]
    _, kind, key = (p.split(':', 2) + [''])[:3]
    X = {x['xiu']: x for x in x27['xiu']}
    if kind == 'up':
        x = X[key]; z = x['jingfeng_zhongguo']
        out = [f"{key}宿：经 {x['stars']} 星，形如{x['shape']}，{x['god']}，姓{x['surname']}，食{x['food']}。"]
        if x['juanshang_yi']: out.append('直日宜：' + '、'.join(x['juanshang_yi']) + '。')
        if x['juanshang_ji']: out.append('不宜：' + '、'.join(x['juanshang_ji']) + '。')
        if key != '牛': out.append(f"裁衣：「{x['juanshang_caiyi']}」。")
        else: out.append('牛宿不值日（西国除牛宿）；景风注：天竺以牛宿为吉祥之宿，每日牛时直事，以牛时为吉祥时；瞿昙氏历经有「牛宿吉祥女圖術」。')
        out.append(f"生人：{x['shengren_gaikuo']}。")
        out.append(f"景风注中国天文：{key}{z['stars']} 星，主{z['zhu']}，{z['fang']}方之宿。")
        return out
    if kind == 'dn':
        x = X[key]
        out = ['宜：' + '、'.join(x['juanxia_yi'] or []) + '。']
        if x['juanxia_ji']: out.append('不宜：' + '、'.join(x['juanxia_ji']) + '。')
        return out
    if kind in ('qilei_up', 'qilei_dn'):
        q = QILEI['juanshang_P11_P12' if kind == 'qilei_up' else 'juanxia_P25_P26']
        if key == '猛惡附': return [q['猛惡']['fu'] + '。']
        g = q[key]
        out = [f"{'、'.join(g['xiu'])}为{key}宿{('（' + g['alias'] + '）') if g.get('alias') else ''}。", f"宜：{g['yi']}。"]
        if g.get('ji'): out.append(f"不宜：{g['ji']}。")
        if g.get('fu') and key != '猛惡': out.append(g['fu'] + '。')
        if g.get('sheng'): out.append(f"生人：{g['sheng']}。")
        return out
    if kind in ('yao_up', 'yao_dn'):
        q = tab['qiyao_P12_P14_P27_P30']; y = q['juanshang_P12_P14' if kind == 'yao_up' else 'juanxia_P27_P30'][key]
        out = ['宜：' + '、'.join(y['yi']) + '。', '不宜：' + '、'.join(y['ji']) + '。']
        if y.get('other'): out.append(y['other'] + '。')
        if y.get('sheng'): out.append(f"此日生人：{y['sheng']}。")
        w = y.get('wuyue5') if kind == 'yao_up' else q['wuyue5_juanxia'][key]
        s = y.get('shi') if kind == 'yao_up' else q['shi_dizhen_juanxia'][key]
        if w: out.append(f'五月五日值此曜：{w}。')
        if s: out.append(f'此日日月蚀、地动：{s}。')
        return out
    if kind == 'yaoname':
        v = tab['qiyao_P12_P14_P27_P30']['names_P28'][key]
        return [f"{key}曜：胡名{v['胡']}，波斯名{v['波斯']}，天竺名{v['天竺']}。"]
    if kind in ('riming_up', 'riming_dn'):
        g = RIMING['juanshang_P16_P17' if kind == 'riming_up' else 'juanxia_P18_P19'][key]
        out = [f"入月{key.replace('/', '日、')}日名{g['name']}，{g['god']}下。", f"宜：{g['yi']}。"]
        if g.get('ji'): out.append(f"不宜：{g['ji']}。")
        if g.get('shi'): out.append(f"昼夜：{g['shi']}。")
        return out
    if kind == 'caiyi':
        return ['裁缝衣裳用宿歌：' + '，'.join(f"{x['xiu']}{x['caiyi_song']}" for x in x27['xiu'] if x['caiyi_song']) + '。']
    raise SystemExit(p)

KB_HEAD = """# 《宿曜经》{juan}分段要点

> 来源：创始人交付 `宿曜经.pdf`（《文殊师利菩萨及诸仙所说吉凶时日善恶宿曜经》，唐不空译、杨景风修注，大正藏 T21 No.1299，CBETA 2023.Q4 电子本），台账 B056。
> 整理：Claude（AI），2026-12-14，据 `docs/sources/scripts/B056-宿曜经/segments.py` 由 build.py 生成。**AI 录入整理；创始人 2026-12-06 授权默认审定。**
> 每段一节：段号、PDF 页、要点。「」内为经文原句（唐代经文）。异文与疑误的结论见 [盘点 S6](../../../sources/books/B056.md)。总纲见 [B056-宿曜经.md](../B056-宿曜经.md)。

"""

def kb_clean(q):
    """知识库是给读者的：去掉「见 S6-xx」「自检」这类内部校记编号（结论在盘点 S6）。"""
    q = re.sub(r'[，、]?\s*[见見]?\s*S6(?:-\d+)?(?:、自检)?', '', q)
    return q.replace('（）', '')

def main():
    x27 = json.load(open(os.path.join(DATA, 'B056-27xiu.json'), encoding='utf-8'))
    tab = json.load(open(os.path.join(DATA, 'B056-tables.json'), encoding='utf-8'))
    dump('B056-qilei.json', {"meta": META, "note": QILEI_NOTE, **QILEI})
    dump('B056-riming.json', {"meta": META, "note": "白月 n 日與黑月 n 日（入月 n＋15 日）同名同神；卷上（P16–P17）、卷下（P18–P19）分錄。", **RIMING})
    dump('B056-tu.json', TU)
    dump('B056-fanming.json', build_fanming(x27, tab))
    for n in sorted(os.listdir(DATA)):
        if n.startswith('B056-') and n.endswith('.json'): write_txt(n)
    res, full, starts, pt = locate()
    os.makedirs(KB, exist_ok=True); os.makedirs(BOOK, exist_ok=True)
    npts = 0
    for juan, pre, fn in [('卷上（含封面、目次、编辑说明）', ('F01', 'F02', 'F03', 'U'), '01-卷上.md'), ('卷下（含两幅圆图、赞助页）', ('D', 'T', 'F04'), '02-卷下.md')]:
        lines = [KB_HEAD.format(juan=juan)]
        for r in res:
            if not r['id'].startswith(pre): continue
            pts = [q for p in r['pts'] for q in expand(p, x27, tab)]
            npts += len(pts)
            pg = '、'.join(f'P{p}' for p in r['pages'])
            lines.append(f"## {r['id']}　{r['title']}（{pg}）\n")
            lines += [f'- {kb_clean(q)}' for q in pts]
            lines.append(f"- 数据去向：{r['to']}\n")
        open(os.path.join(KB, fn), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    # 覆盖表
    by_page = {i: [] for i in range(1, len(pt) + 1)}
    for r in res:
        for p in r['pages']: by_page[p].append(r['id'])
    L = ['# B056《宿曜经》逐页、逐段覆盖表（build.py 生成）', '',
         '> AI 录入整理；创始人 2026-12-06 授权默认审定。段的切分与要点见 `docs/sources/scripts/B056-宿曜经/segments.py`；要点全文在知识库 `docs/knowledge/tianwen/B056-宿曜经/`。', '',
         '## 一、逐页（34 页）', '', '| PDF 页 | 印码 | 文字层字数 | 段 | 状态 |', '|---|---|---|---|---|']
    for p in range(1, len(pt) + 1):
        ids = by_page[p]
        st = '已录（看图）' if p in (1, 21, 22) else '已录'
        if p in (32, 33, 34): st = '已录（非经文：CBETA 赞助信息）'
        if p in (2, 3): st = '已录（非经文：目次、编辑说明）'
        L.append(f"| {p} | {'—' if p == 1 else p - 1} | {len(pt[p - 1])} | {ids[0]}–{ids[-1]}（{len(ids)}） | {st} |" if ids else f'| {p} | — | {len(pt[p-1])} | （无） | **漏** |')
    L += ['', f'## 二、逐段（{len(res)} 段）', '', '| 段 | 页 | 锚（段首原文） | 标题 | 要点条数 | 去向 |', '|---|---|---|---|---|---|']
    for r in res:
        n = len([q for p in r['pts'] for q in expand(p, x27, tab)])
        L.append(f"| {r['id']} | {'、'.join(map(str, r['pages']))} | {r['anchor'] or '（图）'} | {r['title']} | {n} | {r['to']} |")
    open(os.path.join(BOOK, 'fugai.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
    miss = [p for p, v in by_page.items() if not v]
    print('段', len(res), '要点', npts, '漏页', miss, '文字总字数', len(full), '各段字数和', sum(r.get('chars', 0) for r in res))

if __name__ == '__main__':
    main()
