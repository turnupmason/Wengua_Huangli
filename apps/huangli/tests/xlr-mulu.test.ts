/**
 * 小六壬总目录（第十四次盲测乙：没见过的四十句里十三句反问或答偏）：一千四百多句按生活面穷举，和「没见过的东西 × 问法 × 口气」全排，
 * 逐句看六宫：不反问，好坏方向不反，六宫说法不重。平时目录全看、全排抽着看（一分钟内），ALL=1 全看。
 * 目录每行「面、向、句」：好（盼它成）、怕（盼它别来）、快慢（只说早晚）、看不出（直说一课答不了）、做（要不要）、找（丢了东西）、
 * 卡（求助那边先接，归 qiuzhu.ts）、反问（话里拿不准，先问一声是有意的）。
 */
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { shapeOf } from '../src/domain/askShape';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import { bodyOf, GONGS, knows, surely, thing, type Want } from '../src/domain/xiaoliuren';
import { readyLate } from '../src/ui/dianji/toolBase';
import { answerOf } from '../src/ui/dianji/tools/XiaoliurenTool';

beforeAll(async () => { await readyLate(); });
const GOOD = ['大安', '速喜', '小吉'], NAMES = GONGS.map((g) => g.name);
const UP = /偏顺|偏稳|平稳|能成|快了|多半(?!不|没)|赢面大/, DOWN = /偏不顺|不成$|多半不(?!耽误|太晚|错)|多半没(?!人拿|什么|丢)|输面|要当心|抓紧|别太指望/;
/** 目录里盼的是哪样，就点哪颗。 */
const TAP: Record<string, Want> = { 好: 'yes', 怕: 'no', 快慢: 'when', 做: 'which' };
const asked = (q: string) => !!(thing(q) || helpKind(q) || bodyOf(q) || surely(q));
/** 这一句答得不对的地方；对的给空。 */
const wrong = (q: string, want: string): string => {
  if (isUnsure(q) || !knows(q)) return '反问';
  const first = NAMES.map((n) => ({ n, ...answerOf(n, q) })), pan = !!first[0]!.ask;
  if (pan) { // 拿不准的：头一屏只说大意，六宫各不同、不带好坏；点了按钮的再照盼怕看
    if (want === '看不出') return '该直说看不出的，去问盼什么了';
    if (!first.every((x) => x.ask && x.plain) || new Set(first.map((x) => x.head)).size < 6 || first.some((x) => UP.test(x.head) || DOWN.test(x.head))) return `大意说了好坏：${first.map((x) => x.head).join('；')}`;
  }
  const a = pan ? NAMES.map((n) => ({ n, ...answerOf(n, q, TAP[want]) })) : first;
  if (a.some((x) => x.loose)) return '没答';
  if (want === '看不出') return a.every((x) => x.plain) ? '' : `没说看不出：${a[0]!.head}`;
  if (new Set(a.map((x) => x.head)).size < 6) return `六宫说法重了：${a.map((x) => x.head).join('；')}`;
  if (want === '找') return a[0]!.kind === 'find' ? '' : `不是找东西：${a[0]!.head}`;
  for (const { n, head } of a) {
    const good = GOOD.includes(n);
    if (want === '怕' && (good ? /多半会|多半有|要当心|偏不顺/.test(head) : /多半不|多半没|放宽心/.test(head))) return `方向反了：${n} ${head}`;
    if (want === '快慢' && /偏顺|偏不顺|能成|不成|可以，/.test(head)) return `下了好坏：${n} ${head}`;
    if (/^[好做]$/.test(want) && (good ? DOWN : UP).test(head)) return `方向反了：${n} ${head}`;
  }
  return '';
};

it('总目录：不反问，方向不反，六宫说法不重', () => {
  const rows = readFileSync('tests/fixtures/xlr-mulu.tsv', 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split('\t') as [string, string, string]);
  expect(rows.length).toBeGreaterThan(1400); expect(new Set(rows.map((r) => r[2])).size).toBe(rows.length);
  const asks = rows.filter(([, , q]) => knows(q) && answerOf('大安', q).ask).length; console.log(`总目录 ${rows.length} 句：出「你盼的是？」${asks}，整页反问 ${rows.filter(([, , q]) => isUnsure(q) || !knows(q)).length}`); expect(asks / rows.length).toBeLessThan(0.3); // 太爱问也不行
  const back = rows.filter((r) => r[1] === '反问').length; expect(back / rows.length).toBeLessThan(0.02);
  expect(rows.filter(([, w]) => !/卡|反问/.test(w)).map(([, w, q]) => [q, wrong(q, w)]).filter(([, w]) => w).map((x) => x.join(' → '))).toEqual([]);
}, 600_000);

/** 代码里一样都不认得的东西。 */
const THINGS = ['竹蜻蜓', '走马灯笼', '绿豆糕模子', '风筝线轴', '老式缝纫机', '石磨盘', '蓑衣', '算盘珠子', '皮影戏台', '拨浪鼓', '搪瓷缸', '木屐', '鱼灯队', '糖画摊子', '藤编箱子', '铜火锅', '烤红薯桶', '泥塑胚子', '蜡染布料', '打铁炉', '乌篷船', '竹筏', '稻草人', '捕梦网', '沙画台', '天文望远镜', '热气球', '无人机航线', '编钟', '唢呐班', '龙舟桨', '雪橇', '滑翔伞', '观星帐篷', '漂流瓶', '橡皮艇', '活字印版', '香囊', '油纸伞骨', '木偶头'];
const SHAPES: [string, string[]][] = [
  ['怕', ['会不会坏', '会不会断', '会不会被收走', '会不会出问题', '会不会漏', '会不会不让用', '会不会又出毛病', '会不会太重', '会不会散架', '会不会没人要', '会不会缩水', '该不会裂了吧', '难不难弄']],
  ['好', ['能不能弄好', '弄得好吗', '修不修得成', '做得成不', '卖得出去吗', '能成不', '会不会成', '搞得定吗', '有没有人要', '有戏没', '有没有指望', '派得上用场吗', '好不好用', '结实不结实', '怎么样', '到得了吗', '赶得上不']],
  ['快慢', ['什么时候弄好', '几时能用', '啥时候开', '几号能完工', '多久能干', '还要等多久', '几天能做好', '到什么时候', '哪天能轮到']],
  ['做', ['要不要买', '要不要换', '该不该留', '买不买', '用不用收起来']],
];
const TALK = ['X', '我想问下X', '那个X啊', 'X 谢谢', 'X 急死了', '唉 X', 'X 都好几天了', '麻烦帮我看看X'];
it.each(SHAPES)('没见过的东西 × 问法 × 口气，盼怕「%s」：照问法答，不反问，方向不反', (want, forms) => {
  const bad: string[] = []; let n = 0;
  THINGS.forEach((o, i) => forms.forEach((f, j) => TALK.forEach((w, k) => {
    if (!process.env.ALL && (i * 3 + j * 5 + k) % 16) return;
    const q = w.replace('X', o + f); if (asked(q)) return; n++;
    const no = wrong(q, want); if (no) bad.push(`${q} → ${no}`);
  })));
  console.log(`全排 ${want} ${n} 句，不对 ${bad.length}`);
  expect(bad).toEqual([]);
}, 900_000);

it('问法认得准，苹果老系统也能开（不用后行断言）', () => {
  for (const [q, form, want] of [['煤气停了，什么时候通', 'when'], ['冰箱会不会坏', 'will', 'no'], ['他会不会来', 'will', 'yes'], ['这壶酒放到过年会不会更香', 'will'], ['门票抢得到吗', 'can', 'yes'], ['还有没有座', 'any', 'yes'], ['这瓜甜不甜', 'nice', 'yes'], ['同学叫我打牌，去不去', 'do'], ['碗脏不脏', 'will', 'no']] as const) expect(shapeOf(q), q).toEqual({ form, ...(form === 'will' || want ? { want } : {}) });
  expect(shapeOf('老板')).toBeNull(); expect(shapeOf('嗯')).toBeNull();
  expect(readFileSync('src/domain/askShape.ts', 'utf8')).not.toMatch(/\(\?<[=!]/);
});
