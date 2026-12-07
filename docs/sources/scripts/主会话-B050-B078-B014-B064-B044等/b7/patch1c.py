p = r'D:\Wengua_Huangli\apps\huangli\server\yuxiaji.ts'
s = open(p, encoding='utf-8').read()


def sub(o, n):
    global s
    assert s.count(o) == 1, (o[:80], s.count(o))
    s = s.replace(o, n)


# import
first_import = s.index('import ')
sub("const GAN = [...'甲乙丙丁戊己庚辛壬癸'];", "import { aoList, aoMonth, aoMonths, aoTable, aoUse } from './aotou';\n\nconst GAN = [...'甲乙丙丁戊己庚辛壬癸'];")

NEW = r'''
  // ---------------- 1.12.0 新增（ZHENGLI 11.3 E1–E3，创始人「按建议执行」；规则记录 docs/rules/R-YXJ-1C0-001.md）
  // 日表出《鳌头通书大全》（B013，钟义明校本），宜忌照该书本篇；《玉匣记》无此篇目。
  ...AO_EVENTS(),
];

/** 人隔日（正七酉、二八未、三九巳、四十卯、五十一丑、六十二亥；《鳌头通书》养子纳婿）。 */
const RENGE = '酉未巳卯丑亥';
const isRenge = (f: DayFacts) => RENGE[(f.monthNo - 1) % 6] === f.zhi;
const AO = '《鳌头通书》';

function aoMonthRule(id: EventId, label: string, name: string, extra: Partial<EventRule> = {}): EventRule {
  const { byMonth, outer } = aoMonth(name);
  return {
    id, label, section: `${name}（${AO}）`, byMonth,
    listQuote: `${AO}《${name}》逐月开列（主日、外日）。`,
    ...extra,
    notes: (f) => [
      ...(outer[f.monthNo]?.has(f.ganzhi) ? [`${f.ganzhi}为本月「外」日，次吉`] : []),
      ...(byMonth[f.monthNo]?.size === 0 ? [`${AO}本月无${label}吉日`] : []),
      ...(extra.notes?.(f) ?? []),
    ],
  };
}

function AO_EVENTS(): EventRule[] {
  const susong = aoUse('公庭訴訟') as { 六壬理訟: Record<string, string[]> };
  const [zhiRi, faRi] = Object.values(susong.六壬理訟) as string[][];
  const zuolan = aoUse('小兒坐欄') as { 猖鬼敗亡: string[]; 逐月: Record<string, { 主: string[]; 外?: string[] }> };
  const kezhang = aoUse('雕刻印板') as { 逐月: Record<string, { 主: string[]; 外?: string[] }> };
  const muyu = aoUse('洗頭沐浴') as { 吉日: string[] };
  const chengfu = aoTable('逐月成服吉日') as { months: Record<string, { 主: string[]; 外?: string[] }> };
  const gaimu = aoTable('五音改墓吉月吉日') as { 會同改墓吉日: string[] };
  const fazan = aoTable('發攢棺厝鳴吠對日') as { 通用: string[] };
  const zl = aoMonths(zuolan.逐月);
  const kz = aoMonths(kezhang.逐月);
  const cf = aoMonths(chengfu.months);
  const SANFU_NOTE = (f: DayFacts) => (['立秋'].includes(f.jieqi) ? ['立秋日：洗头沐浴所忌'] : []);
  return [
    // E1 常用
    {
      id: 'jisi', label: '祭祀拜神', section: `祭祀鬼神通用日（${AO}）`, list: aoList('祭祀鬼神通用日'), ji: '建破',
      listQuote: `${AO}卷四《祭祀鬼神通用日》：宜祭祀、祈神、作福；忌天狗、游祸、寅日，建、破日。`,
      extraJi: (f) => (f.zhi === '寅' ? '寅日：祭祀所忌（《鳌头通书》）' : null),
      notes: () => ['天狗、游祸未计；祭灶另见「祭灶」'],
    },
    {
      id: 'saomu', label: '扫墓祭墓', section: `祭墓吉日（${AO}）`, list: aoList('祭墓吉日'),
      listQuote: `${AO}卷四《祭墓吉日》22 日。`,
      notes: (f) => (['清明'].includes(f.jieqi) ? ['清明当日：俗例扫墓，不拘日表'] : []),
    },
    aoMonthRule('chuhuo', '出火移香火', '逐月避宅出火吉日', { notes: () => ['避宅出火、安香火同此表；入宅归火另见「搬家入宅」'] }),
    {
      id: 'chaiwu', label: '拆屋拆旧', section: `拆屋吉日（${AO}）`, list: aoList('拆屋吉日'), yi: '除破',
      listQuote: `${AO}卷四《拆屋吉日》34 日，除、破日；忌正四废、赤口、天贼日。`,
      extraJi: (f) => [
        isSiFei(f) && `正四废日（${f.ganzhi}）：拆屋所忌`,
        TIANZEI[f.monthZhi] === f.zhi && '天贼日：拆屋所忌（排法据通书）',
      ].filter((x): x is string => !!x),
      notes: () => ['赤口日未计'],
    },
    {
      id: 'muyu', label: '洗头沐浴', section: `洗头沐浴（${AO}）`, list: new Set(muyu.吉日),
      listQuote: `${AO}卷三《洗头沐浴》16 日；忌立秋、三伏、二社、四煞之神。`,
      notes: (f) => [...SANFU_NOTE(f), '三伏、二社、四煞之神未计'],
    },
    {
      id: 'yanke', label: '宴客开席', section: `铺筵设席（${AO}）`, ji: '破',
      match: (f) => ('除满定执危成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，铺筵设席所宜` } : null),
      miss: (f) => `${f.jianchu}日，不在《铺筵设席》所宜除、满、定、执、危、成、开之列`,
      listQuote: `${AO}卷三《铺筵设席》：宜除、满、定、执、危、成、开日；忌赤口、破日、酉日、上朔日（忌作乐）。`,
      notes: (f) => [
        ...(f.zhi === '酉' ? ['酉日：铺筵设席所忌（大筵宴忌，小饮急客不忌；书中禳法：大书「酉」字倒悬）'] : []),
        ...(BAIHU_ZHONG.includes(f.ganzhi) ? ['白虎入中宫：忌坐中席'] : []),
        '赤口、上朔未计',
      ],
    },
    {
      id: 'chengfu', label: '成服戴孝', section: `逐月成服吉日（${AO}）`, byMonth: cf.byMonth,
      listQuote: `${AO}卷五《逐月成服吉日》。`,
    },
    {
      id: 'gaizang', label: '修坟改葬', section: `会同改墓吉日（${AO}）`, list: new Set(gaimu.會同改墓吉日), ji: '建破',
      listQuote: `${AO}卷五《五音改墓吉月吉日》会同改墓吉日；忌月建、转杀同日。`,
      extraJi: (f) => (ZHUAN_SHA[jiOf(f)].includes(f.ganzhi) ? '转杀日：改墓所忌' : null),
      notes: (f) => [...(new Set(fazan.通用).has(f.ganzhi) ? ['发攒棺厝鸣吠对日：启攒、移棺尤宜'] : []), '五音（宫商角徵羽）改墓吉月需墓主五音，未计'],
    },
    // E2 次常用
    {
      id: 'yangzi', label: '收养入赘', section: `养子纳婿（${AO}）`,
      match: (f) => {
        const de = deShen(f);
        const hd = huangHei(f.jianchu).label === '黄道';
        return de.length || hd ? { top: de.length > 0 && hd, reason: [de.length && `值${de.join('、')}`, hd && '黄道日'].filter(Boolean).join('、') + '，养子所宜' } : null;
      },
      miss: (f) => `${f.ganzhi}日无天德月德、非黄道日，不在《养子纳婿》所宜之列`,
      extraJi: (f) => (isRenge(f) ? `人隔日（${f.zhi}）：养子纳婿所忌` : null),
      listQuote: `${AO}卷三《养子纳婿》：养子宜天德、月德、天月德合、黄道、益后、续世、六合、天喜；纳婿宜忌与嫁娶同，忌人隔日。`,
      notes: () => ['益后、续世、天喜未计；入赘（纳婿）请另按「婚嫁」看'],
    },
    {
      id: 'jiebai', label: '认亲结拜', section: `兄弟结义（${AO}）`, ji: '破',
      match: (f) => {
        const de = deShen(f);
        const hd = huangHei(f.jianchu).label === '黄道';
        return de.length || hd ? { top: de.length > 0 && hd, reason: [de.length && `值${de.join('、')}`, hd && '黄道日'].filter(Boolean).join('、') + '，结义所宜' } : null;
      },
      miss: (f) => `${f.ganzhi}日无天德月德、非黄道日，不在《兄弟结义》所宜之列`,
      extraJi: (f) => (isRenge(f) ? `人隔日（${f.zhi}）：结义契拜所忌` : null),
      listQuote: `${AO}卷三《兄弟结义（小儿契拜父母）》：宜司命、黄道、生炁、天德、月德、天月德合、五合、六合、三合；忌五离、八绝、人隔、赤口、咸池、天败、六不成、破日。`,
      notes: () => ['五离、八绝、赤口、咸池、天败、六不成未计'],
    },
    {
      id: 'susong', label: '诉讼打官司', section: `公庭诉讼（${AO}）`, ji: '破', wantDe: true,
      match: (f) => (new Set(zhiRi).has(f.ganzhi) ? { top: false, reason: `${f.ganzhi}为制日（干剋支），上讼下用` } : new Set(faRi).has(f.ganzhi) ? { top: false, reason: `${f.ganzhi}为伐日（支剋干），下讼上用` } : null),
      miss: (f) => `${f.ganzhi}日非六壬理讼制日、伐日（不在《公庭诉讼》所用之列）`,
      extraJi: (f) => [kuiGang(f) && `${kuiGang(f)}日（魁罡）：诉讼所忌`, f.gan === '癸' && '癸日：诉讼所忌'].filter((x): x is string => !!x),
      listQuote: `${AO}卷三《公庭诉讼》：宜天德、月德、天月德合、成、定日；忌破、罪至、刑狱、伏罪、牢日、天狱、天吏、魁罡、勾绞、癸日。六壬理讼：制日上讼下、伐日下讼上。`,
      notes: () => ['仅作民俗参考，不构成法律意见；罪至、刑狱、牢日、天狱、天吏未计'],
    },
    aoMonthRule('xiuqiao', '修路建桥', '逐月竖桥下桥石上石板行桥通用吉日'),
    { id: 'nibi', label: '泥壁粉刷', section: `泥壁吉日（${AO}）`, list: aoList('泥壁吉日'), ji: '破', listQuote: `${AO}卷四《泥壁吉日》24 日。` },
    aoMonthRule('zhuanglian', '打造首饰妆奁', '逐月造作妆奁吉日'),
    {
      id: 'kezhang', label: '刻章刻碑', section: `雕刻印板牌坊（${AO}）`, byMonth: kz.byMonth, wantDe: true, yi: '成开除满',
      listQuote: `${AO}卷三《雕刻印板牌坊》逐月开列；宜天月德、二德合、成开除满日；忌天火、天贼、荒芜、正四废、伏断、灭没等。`,
      extraJi: (f) => [
        TIANZEI[f.monthZhi] === f.zhi && '天贼日：雕刻所忌（排法据通书）',
        isSiFei(f) && `正四废日（${f.ganzhi}）：雕刻所忌`,
        isFuduan(f) && `伏断日（${f.zhi}日${f.xiu}宿）：雕刻所忌`,
      ].filter((x): x is string => !!x),
      notes: (f) => [...(kz.outer[f.monthNo]?.has(f.ganzhi) ? [`${f.ganzhi}为本月「外」日，次吉`] : []), '天火、荒芜、灭没未计'],
    },
    {
      id: 'zuolan', label: '小儿学坐', section: `小儿坐栏（${AO}）`, byMonth: zl.byMonth,
      extraJi: (f) => (zuolan.猖鬼敗亡.includes(f.ganzhi) ? `猖鬼败亡日（${f.ganzhi}）：小儿坐栏所忌` : null),
      listQuote: `${AO}卷三《小儿坐栏》逐月开列；忌猖鬼败亡日；坐栏轿日时另按命干忌三合（甲己命忌巳酉丑等）。`,
    },
    aoMonthRule('zaochuang', '造床', '逐月造床吉日', { extraJi: (f) => (['心', '昴', '奎', '娄', '箕', '尾', '参', '危'].includes(f.xiu) ? `造床忌宿歌：心昴奎娄箕尾参，危宿逢之总不安（今日${f.xiu}宿）` : null) }),
    aoMonthRule('shezhai', '设斋建醮', '设斋建醮·逐月设斋建醮吉日', { notes: (f) => (['戊辰', '戊戌'].includes(f.ganzhi) ? ['戊辰、戊戌日：《道门定制》不可上章'] : []) }),
    // E3 农牧
    aoMonthRule('jiaoniu', '教牛', '逐月教牛吉日'),
    aoMonthRule('chuanniu', '穿牛鼻', '逐月穿牛吉日'),
    aoMonthRule('jiaomaju', '教马驹', '逐月教马驹吉日'),
    aoMonthRule('yangzhan', '作羊栈', '逐月作羊栈吉日'),
    aoMonthRule('shixin', '五谷试新', '逐月试新吉日'),
    {
      id: 'zaihua', label: '栽接花果', section: `栽接移花果吉日（${AO}）`, list: aoList('栽接移花果吉日'), yi: '满成收开闭',
      listQuote: `${AO}卷四《栽接移花果吉日》：宜满、成、收、开、闭日；甲子、丙子、丁丑、己卯、癸未、壬辰；正月丙日。`,
      match: (f) => (aoList('栽接移花果吉日').has(f.ganzhi) || (f.monthNo === 1 && f.gan === '丙') ? { top: '满成收开闭'.includes(f.jianchu), reason: `${f.ganzhi}日，栽接移花果所宜` } : null),
      extraJi: (f) => (f.gan === '乙' ? '彭祖百忌：乙不栽植，千株不长' : null),
    },
  ];
}
'''

# 在 EVENTS 结尾插入
end_marker = "    notes: () => ['暗金伏断日时（需七元禽星值年）未计，请师傅复核；本条出胡晖《选择求真》，非《玉匣记》'],\n  },\n];\n"
NL = chr(10)
head, helpers = NEW.split('];' + NL, 1)
sub(end_marker, end_marker[:-4] + head + '];' + NL)
sub('export const EVENTS: EventRule[] = [', helpers + NL + 'export const EVENTS: EventRule[] = [')
open(p, 'w', encoding='utf-8').write(s)
print('ok')
