import { readFileSync } from 'node:fs';
import { beforeEach, afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS } from '../src/domain/almanacShared';
import { askSpan } from '../src/domain/askSpan';
import { searchEvents } from '../src/domain/eventSearch';

beforeEach(() => new Promise((r) => setTimeout(r, 50))); // 每条之间让一让，不然 vitest 等不到回话报超时

/** 一件事平常人怎么说（117 件、每件 15 种以上）、两个日子两件事、前后左右是地方还是时间、反着的动作：全排。平时抽着跑，ALL=1 全跑。 */
const T = '2026-12-28', NOW = new Date(`${T}T12:00:00`), ALL = !!process.env.ALL;
beforeAll(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date'] }); });
afterAll(() => { vi.useRealTimers(); });
const rows = readFileSync('tests/fixtures/entry-says.tsv', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const pick = <X,>(xs: X[], n: number) => (ALL ? xs : xs.filter((_, i) => i % n === 0));
const span = (q: string) => { const s = askSpan(q, T); return s ? `${s.from}~${s.to}` : ''; };
const top = (q: string) => searchEvents(q, NOW).hits[0]?.id ?? '';
/** 一条太久会等不到回话，拆成小段 */
const parts = <X,>(name: string, xs: X[], size: number, f: (x: X) => string | null) => {
  for (let i = 0; i < xs.length; i += size) it(`${name} ${i / size + 1}`, async () => { await new Promise((r) => { setTimeout(r, 20); }); expect(xs.slice(i, i + size).map(f).filter(Boolean)).toEqual([]); });
};

describe('每件事的说法目录', () => {
  it('看得见的事一件不缺，每件不少于 15 种，不重样', () => {
    const ids = EVENT_LIST.map((e) => e.id).filter((e) => !HIDDEN_EVENTS.includes(e));
    expect(rows.map((r) => r[0]).filter((x) => x !== 'none').sort()).toEqual([...ids].sort());
    expect(rows.filter((r) => new Set(r.slice(1)).size < 15 || new Set(r).size !== r.length).map((r) => r[0])).toEqual([]);
  });
  /** 「说法=另一件」：两件都说得通的 */
  const says = rows.filter((r) => r[0] !== 'none').flatMap(([id, ...w]) => w.map((x) => { const [q, alt = ''] = x.split('='); return { q: q!, ok: [id!, ...alt.split('|')].filter(Boolean) }; }));
  const FRAME = ['X', 'X哪天好', '三月X', 'X 三月哪天', '帮忙看下X挑个日子', '下个月初八X行不行'];
  parts('进对', pick(FRAME.flatMap((f, k) => says.filter((_, i) => ALL || k === 0 || i % 5 === k - 1).map((x) => ({ ...x, q: f.replace('X', x.q) }))), 1), 400, ({ q, ok }) => (ok.includes(top(q)) ? null : `${q} → ${top(q)}`));
  it('没有单独一条的、反着的（填井不是挖井）：直说没有', () => {
    const none = rows.find((r) => r[0] === 'none')!.slice(1);
    expect(none.filter((q) => { const r = searchEvents(q, NOW); return r.hits.length || !r.none; })).toEqual([]);
    for (const [q, id] of [['撤灵位', 'chuling'], ['拆灶台', 'chaiwu'], ['猪圈推倒', 'chaiwu'], ['门面不租了', 'qiyue'], ['送走神像', 'chuhuo'], ['婚礼改期', 'jiaqu'], ['旧床扔了换张新床', 'anchuang'], ['把井填了盖房子', 'xiuzao']]) expect(top(q!), q).toBe(id);
  });
});

describe('两个日子两件事：问哪件就用哪件的日子', () => {
  const DAY = [['3月5号', '3月8号', '8号'], ['2月', '4月', '4月'], ['下周三', '下周五', '周五'], ['正月初八', '正月十六', '十六'], ['五一', '国庆', '国庆']];
  const E = [['搬家', 'banjia'], ['请客', 'yanke'], ['提车', 'qiyue'], ['理发', 'titou'], ['结婚', 'jiaqu'], ['开业', 'kaiye'], ['安床', 'anchuang'], ['领养狗', 'naquan'], ['上坟', 'saomu']];
  const F: [f: (A: string, a: string, B: string, b: string) => string, later: boolean][] = ['，', ' ', '。', ''].flatMap((c) => [
    ...['行吗', '合适吗', '好不好', '怎么样'].flatMap((q): typeof F => [[(A, a, B, b) => `${A}${a}${c}${B}${b}${q}`, true], [(A, a, B, b) => `${A}${a}${q}${c || '，'}${B}${b}`, false]]),
    [(A, a, B, b) => `${A}${a}${c}${B}${b}，${b}行吗`, true], [(A, a, B, b) => `${b}行不行，${A}${a}${c}${B}${b}`, true], [(A, a, B, b) => `${A}${a}${c}${B}${b}，先看${a}`, false], [(A, a, B, b) => `${A}${a}${c}${B}${b}`, false],
  ]);
  const all = DAY.flatMap(([A, B, b2]) => E.flatMap(([a, ea], i) => E.flatMap(([b, eb], j) => (i === j ? [] : F.map(([f, later]) => ({ q: f(A!, a!, b2!, b!), w: span(`${later ? B : A}搬家`), e: later ? eb! : ea! }))))));
  parts('全排', pick(all, 23), 300, ({ q, w, e }) => (span(q) === w && top(q) === e ? null : `${q} → ${span(q)} ${top(q)}`));
  it('前头是已经定了的事，从那天往后看；只是说周几的、说一段的不算两件', () => {
    const from = (q: string) => span(q).slice(0, 10);
    expect(from('我妈一月九号住院 哪天能手术')).toBe('2027-01-09'); expect(span('我妈一月九号住院 哪天能手术') > '2027-01-09~2027-01-31').toBe(true);
    expect(from('3月2号交房，哪天装修好')).toBe('2027-03-02'); expect(from('女儿六月毕业，暑假去日本玩')).toBe('2027-07-01');
    expect(span('5月2号结婚，哪天染头发').slice(11)).toBe('2027-05-01');
    expect(span('二月份想开张 周六日最好')).toBe('2027-02-01~2027-02-28'); expect(span('腊月十五到腊月二十五哪天剪头')).toBe('2027-01-22~2027-02-01'); expect(span('年底回国探亲，几号启程比较吉利')).toBe('2026-12-28~2026-12-31');
  });
});

describe('「前」「后」是地方还是时间', () => {
  const P = '坟 墓 碑 门 店 屋 房 神 佛 灵 庙 院 楼 窗 床 灶 门口 牌位'.split(' '), V = '种树 摆花 烧纸 上香 磕头 装灯 修路 放炮'.split(' ');
  const all = P.flatMap((p) => ['前', '后'].flatMap((s) => V.flatMap((v) => [['三月', '2027-03-01~2027-03-31'], ['下周六', '2027-01-09~2027-01-09'], ['', '']].flatMap(([t, w]) => [`${t}在${p}${s}${v}`, `想去${p}${s}${v}${t ? ` ${t}` : ''}`].map((q) => ({ q, w: w! }))))));
  parts('全排', pick(all, 5), 600, ({ q, w }) => (span(q) === w ? null : `${q} → ${span(q)}`));
  it('真说时间的照旧', () => { expect(span('三月前搬')).toBe('2026-12-28~2027-02-28'); expect(span('过年前院子要弄好').slice(11)).toBe('2027-02-05'); });
});

describe('过寿、坟上的东西、过节、仲裁', () => {
  it('给谁过几十，是祝寿；碑、坟头、墓门坏了不是「坏了就修」', () => {
    for (const q of ['二月初五给奶奶过八十', '我爸过六十', '给外婆做七十', '爷爷过六十六请客', '妈妈满八十岁']) expect(top(q), q).toBe('yanke');
    for (const q of ['爷爷的墓碑裂了 哪天换一块', '石碑倒了重新立']) expect(top(q), q).toBe('libei');
    for (const q of ['坟头塌了修一修', '墓门坏了要换', '坟上的围栏坏了 哪天修', '祖坟裂了补一补']) expect(top(q), q).toBe('gaizang');
  });
  it('「中秋哪天好」怎么问都和单说「中秋」一样答', () => {
    for (const f of ['中秋', '端午', '重阳', '元宵', '腊八']) { const one = searchEvents(f, NOW).none; expect(one).toMatch(/不用另挑/); for (const q of [`${f}哪天好`, `想问一下${f}哪天好呀`, `${f}节哪天合适`, `今年${f}哪天好`]) expect(searchEvents(q, NOW).none, q).toBe(one); }
  });
  it('仲裁直接进打官司；羊圈头一件不是牛栏', () => {
    for (const q of ['被公司辞退 去仲裁', '公司拖欠工资，下周想去仲裁']) { const r = searchEvents(q, NOW); expect(r.hits[0]?.id, q).toBe('susong'); expect(r.maybe, q).toBeUndefined(); }
    expect(top('羊圈修补')).toBe('xiuzao');
  });
});

describe('前半句是由头，后半句才是要办的', () => {
  it('交房、住院、签证下来……几号之后做别的：从那天往后看，进后头那件', () => {
    const S = '交房 拿钥匙 收房 办过户 我妈住院 我爸出院 孩子放假 沙发到货 货到 签证下来 签证到手 房贷下来 拿到房本 拆线 毕业 领证 回国 下葬 发工资'.split(' ');
    const D = [['一月十八号', '2027-01-18'], ['3月2号', '2027-03-02'], ['下周三', '2027-01-06'], ['三月中旬', '2027-03-11'], ['正月十六', '2027-02-21']];
    const E = [['动工砸墙', 'zhuangxiu dongtu chaiwu'], ['动工', 'zhuangxiu dongtu xiuzao'], ['搬家', 'banjia'], ['安床', 'anchuang'], ['请客', 'yanke'], ['去旅游', 'chuxing'], ['理发', 'titou'], ['提车', 'qiyue']];
    const F = ['A B 哪天X', 'AB 哪天X好', 'A B，哪天能X', 'AB，之后哪天X好', 'AB了 什么时候X好', 'A B 想X 哪天好', 'AB以后哪天X', 'AB，打算X，挑个日子'];
    const all = D.flatMap(([a, from]) => S.flatMap((b) => E.flatMap(([x, ok]) => F.map((f) => ({ q: f.replace('A', a!).replace('B', b).replace('X', x!), from: from!, ok: ok!.split(' ') })))));
    const days = (x: string, y: string) => (Date.parse(x) - Date.parse(y)) / 864e5;
    expect(pick(all, 13).filter(({ q, from, ok }) => { const s = askSpan(q, T); return !s || s.from < from || days(s.from, from) > 33 || days(s.to, s.from) < 14 || !ok.includes(top(q)); }).map((x) => x.q)).toEqual([]);
  }, 600_000);
  it('发工资、面试过了、房子卖了……再去买东西、报到、旅游', () => {
    const R = '月底发工资了 面试过了 考试过了 出院了 离婚了 辞职了 拿到offer了 贷款批了 房子卖了 彩票中了 手术做完了 毕业了 年终奖发了 婚期定了 合同签了'.split(' ');
    const E = [['去买金镯子', 'zhuanglian qiyue'], ['买个戒指', 'zhuanglian qiyue'], ['去旅游', 'chuxing'], ['去报到', 'shangren ruxue'], ['剪头发', 'titou'], ['请客', 'yanke'], ['去还愿', 'qifu'], ['换张床', 'anchuang'], ['养只猫', 'namao'], ['装空调', 'anji']];
    const all = R.flatMap((r) => E.flatMap(([e, ok]) => ['R 想E', 'R E 哪天好', 'R，哪天E', 'RE', 'R，准备E，看个日子'].map((f) => ({ q: f.replace('R', r).replace('E', e!), ok: ok!.split(' ') }))));
    expect(pick(all, 5).filter(({ q, ok }) => !ok.includes(top(q))).map((x) => `${x.q}→${top(x.q)}`)).toEqual([]);
    for (const q of ['跟客户把合同签了哪天好', '合同签了哪天合适']) expect(top(q), q).toBe('qiyue');
    expect([top('拆线，顺便理发，周六'), top('想挖游泳池'), top('下个月辞职，几号递信合适'), top('我想签合同，下个月')]).toEqual(['qiuyi', 'dongtu', 'shangren', 'qiyue']); // 「顺便」的是第二件
    for (const q of ['妈下个月过六十 想挑个周末', '外公三月过七十，想挑个周六']) expect(top(q), q).toBe('yanke');
    expect(top('阳台想搭个小花架种点多肉')).toMatch(/^zai(?:hua|zhong)$/);
  }, 600_000);
  it('「开工」「动工」看说的是什么：房子、祠堂、墙、坟、路是动土修造，店、公司、年后是开业', () => {
    const V = ['要重修 哪天X', '哪天X', 'X哪天好', '准备X 看个日子', '修一下 什么时候X合适', '想三月X'], bad: string[] = [];
    for (const n of '房子 老家房子 祠堂 庙 围墙 墙 屋顶 厨房 卫生间 厕所 阳台 坟 祖坟 门口那条路 桥 地基 车库 猪圈 院子 客厅'.split(' ')) for (const v of V) for (const x of ['开工', '动工']) { const q = n + v.replace('X', x); if (!/^(?:dongtu|xiuzao|zhuangxiu|xiufang|gaiwu|xiuchu|zuoce|zhuqiang|gaizang|xiuqiao|pingji|cangku|zhujuan|chaiwu)$/.test(top(q))) bad.push(`${q}→${top(q)}`); }
    for (const n of '店里 公司 厂里 奶茶店 工作室 年后 过完年 节后 饭店'.split(' ')) for (const v of ['哪天开工', '开工哪天好', '准备开工 看个日子', '几号开工合适']) if (top(n + v) !== 'kaiye') bad.push(`${n}${v}→${top(n + v)}`);
    expect(bad).toEqual([]);
  }, 120_000);
  it('东西在前、动作在后，中间隔着「想、不要了、捐了」', () => {
    const O = [['头发', '剪', 'titou'], ['刘海', '剪', 'titou'], ['门口那棵枯树', '挖', 'famu'], ['院里的老树', '砍', 'famu'], ['旧空调', '换', 'anji'], ['油烟机', '换', 'anji'], ['大门', '换', 'anmen'], ['旧灶台', '拆', 'chaiwu'], ['床', '换', 'anchuang'], ['隔断墙', '拆', 'zhuangxiu'], ['鱼塘', '挖', 'kaitang']];
    const bad = O.flatMap(([o, v, id]) => ['把O想V了', 'O想V了', '想把OV了', 'O打算V一下 哪天好', 'O准备V 三月哪天', '想把O给V了 哪天合适'].map((f) => f.replace('O', o!).replace('V', v!)).filter((q) => top(q) !== id).map((q) => `${q}→${top(q)}`));
    expect(bad).toEqual([]);
    expect([top('想把头发捐了 哪天剪'), top('把旧空调拆了换个新的'), top('把旧空调拆掉')]).toEqual(['titou', 'anji', '']);
  }, 120_000);
  it('别人的店关了，不当成自己关店', () => {
    for (const q of ['裁缝店关门了衣服改天再取', '我常去的店关门了', '楼下理发店关了 换家店剪头', '奶茶店倒闭了会员卡怎么退']) expect(searchEvents(q, NOW).none ?? '', q).not.toMatch(/把账算清/);
    expect(searchEvents('想把店关了', NOW).none).toMatch(/把账算清/);
  });
});

it('定过的别名（docs/decisions、docs/catalog/EVENTS.md）：换说法不许盖掉', () => {
  const A = '装修=zhuangxiu 吊顶=zhuangxiu 动工=dongtu 破土=dongtu 打地基=dongtu 奠基=dongtu 动土装修=dongtu+zhuangxiu 动土=dongtu+zhuangxiu 翻修=xiuzao+dongtu+zhuangxiu 盖房=xiuzao+dongtu+zhuangxiu 做寿材=shoumu 修生基=shengji 美甲=titou 美容=titou 做脸=titou 做指甲=titou 入殓=rulian 大殓=rulian 入棺=rulian 封钉=rulian 封棺=rulian 出殡=chubin+anzang 出山=chubin+anzang 移柩=chubin+anzang 发引=chubin+anzang 送殡=chubin+anzang 起灵=chubin+anzang 下葬=anzang+chubin 骨灰=anzang+chubin 百日宴=bairi 百天=bairi 百日=bairi 做功德=jisi 法事=jisi 超度=jisi 坟墓谢土=xietu 安龙谢土=xietu 捡骨=shigu 拾金=shigu 洗骨=shigu 生基=shengji 寿坟=shengji 寿材=shoumu 棺材=shoumu 立碑=libei 安灵=anling 安牌位=anling 灵屋=hulingcuo+rulingcuo 纸厝=hulingcuo+rulingcuo 烧灵厝=hulingcuo+rulingcuo 添葬=fuzang+anzang 合葬=fuzang+anzang 修一角=xiufang+zhuangxiu 局部修缮=xiufang+zhuangxiu 寿衣=caishouyi 寿裤=caishouyi 长生衣=caishouyi 做寿衣=caishouyi 老衣=caishouyi 抓周=yanke';
  const bad = A.split(' ').flatMap((x) => { const [w, ids] = x.split('=') as [string, string], h = searchEvents(w, NOW).hits.map((x) => String(x.id ?? x)), want = ids.split('+'); return want.every((i) => h.includes(i)) && want.includes(h[0]!) ? [] : [`${w}→${h}`]; });
  expect(bad).toEqual([]);
});
