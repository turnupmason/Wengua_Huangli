/** 第二十九批 1 组：分享和图。发出去的只看那一天；定了的和没定的一样全；日课单存成的图照预览；替人写好要发的话。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { leafAnswer, oftenOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import { askOut } from '../src/domain/duo';
import { FOR_ME_EVENTS, forMe, forMeCard, type Tiers } from '../src/domain/forMe';
import { cellsOf, drawRedSheet, unitsOf, type RedBlock } from '../src/domain/redSheetImage';
import { drawSheetImage, wrapRows, type SheetPic } from '../src/domain/shareImage';
import { copySay } from '../src/domain/shareDelivery';
import { sheetWords } from '../src/domain/sheetWords';
import { nianOf } from '../src/domain/talk';
import { leafDay } from '../src/domain/leafDay';
import { todayShareText } from '../src/domain/todayShare';
import { bigSince } from '../src/services/meet';
import { shareClock } from '../src/domain/calendarShare';
import { setZone } from '../src/services/api';
import { shareSays } from '../src/services/talk';
import { add, copyOf, fill, see, setup, tap, type Look, type Who } from './one-voice/kit';

beforeAll(setup);
const at = (when: string) => vi.setSystemTime(new Date(`${when}+08:00`));
const DAYS = Array.from({ length: 120 }, (_, i) => add('2026-12-24', i));
const words = (d: string, f: AlmanacLeafData = leafAnswer(d)) => todayShareText(f, todayZiliao(d).hours, undefined, false, undefined, { say: shareSays(f, f.tiers)[0].say });

describe('今日的图和字：只看那一天（N25g-1、N13g-1、N13g-3）', () => {
  it('120 天：头天晚上发和当天中午发一字不差；不写今天明天、不写凶神的名字、不带老条目', () => {
    for (const d of DAYS) {
      const f = leafAnswer(d);
      at(`${add(d, -1)}T22:00`); const eve = words(d);
      at(`${d}T12:00`);
      expect(words(d), d).toBe(eve);
      expect(eve, d).not.toMatch(/今天|明天|今晚|作厕|求子/);
      for (const n of Object.values(f.smallWhy ?? {}).flat().filter((x) => !x.startsWith('《'))) expect(eve, `${d} ${n}`).not.toContain(n);
    }
  }, 180_000);
  it('「换一句」：除了过年那几天，每天都有别的可换，换来换去不重样', () => {
    for (const d of DAYS) {
      const f = leafAnswer(d), says = shareSays(f, f.tiers).map((x) => x.say);
      expect(new Set(says).size, d).toBe(says.length);
      if (!nianOf(leafDay(f))) expect(says.length, d).toBeGreaterThanOrEqual(3);
      expect(says.join(), d).not.toMatch(/今天|明天/);
    }
  });
  it('晚上 9 点以后，「复制文字」出来的是明天那天，和第二天中午发的一样；旁边留一颗「发今天的」', async () => {
    at('2027-01-23T21:30'); const night = await copyOf('#/today', { tag: '晚上' }), page = await see('#/today', { tag: '晚上看' });
    expect(page.txt).toContain('分享明天的黄历');
    expect(page.txt).toContain('发今天的');
    at('2027-01-24T12:00'); const noon = await copyOf('#/today', { tag: '中午' });
    expect(night).toMatch(/1月24日/);
    expect(noon).toBe(night);
    at('2027-01-23T21:40'); expect(await copyOf('#/today', { tag: '发今天的', act: tap(/^发今天的( ›)?$/) /* 站内去别处、换一样的都带「›」（第三十三批） */ })).toMatch(/1月23日/);
  }, 180_000);
  it('推算里发出去的也写日期：宿曜不写「今天」；出行不说「今天的好时辰已经过了」', async () => {
    at('2027-01-23T21:30');
    const a = await copyOf('#/tuisuan/suyao', { act: fill(['1999-06-18', '', '2027-01-23'], /^看本命宿/), tag: '宿曜' }), b = await copyOf('#/tuisuan/chuxing', { act: fill(['2027-01-23'], /^看出行/), tag: '出行' });
    expect(a).toMatch(/\n1月23日：/);
    expect(b).toMatch(/\n(?:2027年)?1月23日：/);
    expect(a + b).not.toMatch(/今天|明天/);
  }, 180_000);
});

describe('「对我」的图和发给 TA 的图（N11g-8、N17g-14）', () => {
  it('有一样顺就写顺的那几样，不拿「慢慢来」打头；不写今天明天', () => {
    let shun = 0;
    for (const birth of ['1996-08-14', '2003-07-09', '1990-11-30']) for (const d of DAYS.slice(0, 40)) {
      const f = forMe(birth, d, Object.fromEntries(oftenOf(d, 1, FOR_ME_EVENTS.map((e) => ({ e }))).days[0].tiers.map((t, k) => [FOR_ME_EVENTS[k], t.tier])) as Tiers)!, c = forMeCard(f);
      expect(JSON.stringify(c), d).not.toMatch(/今天|明天/);
      if (f.items.some((x) => x.word === '顺')) { shun++; expect(c.big, `${birth} ${d}`).toMatch(/顺$/); }
    }
    expect(shun).toBeGreaterThan(30);
  });
  it('满 100 天的图写从哪天起', () => {
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ next: [{ name: '在一起满 100 天', date: '2027-01-17', hash: '#/today' }] }));
    expect(bigSince('2027-01-17')).toBe('2026-10-10');
    localStorage.clear();
  });
});

describe('合婚：发出去的和屏上同一句大字、同样几条（N17g-8）', () => {
  it('准备结婚、已经结婚：复制文字头一句就是屏上那句，每一条都在屏上找得到', async () => {
    for (const mode of [/^准备结婚/, /^已结婚/]) {
      const act = async (c: HTMLElement) => { await tap(mode)(c); await fill(['1996-08-12', '1998-03-25'], /^看结果/)(c); };
      const p = await see('#/tuisuan/hehun', { act, tag: `看${mode}` }), txt = p.txt.replace(/\s/g, '');
      const got = (await copyOf('#/tuisuan/hehun', { act, tag: String(mode) })).split('\n');
      expect(txt, got[1]).toContain(got[1].replace(/\s/g, ''));
      const facts = got.filter((x) => /^(生肖|纳音五行|命宫配对|配婚年表)/.test(x) && !/只看出生年/.test(x));
      expect(facts.length).toBeGreaterThan(2);
      for (const x of facts) expect(txt, x).toContain(x.replace(/^[^：]*：/, '').replace(/\s/g, ''));
    }
  }, 180_000);
});

describe('定了以后「分享这天」和没定时一样全（N04-13）', () => {
  const HASH = '#/pick?e=jiaqu&m=2027-05&d=2027-05-22', jia = { birth: '1999-06-18', self: '男', nvBirth: '2000-04-09', engaged: true } as Who;
  const cp = { 'huangli.couple': null, 'huangli.hunGz': { groom: '己卯', bride: '庚辰' } }, set: Look = { jia, ls: { ...cp, 'huangli.picked.v1': { jiaqu: '2027-05-22' }, 'huangli.picked.info.v1': { 'jiaqu|2027-05-22': { a: '2026-12-22' } } } };
  it('接亲几点、上午接亲的两回都有；定了的不问「行不行」，也不再写备选（N04h-3）', async () => {
    at('2026-12-23T12:00');
    const free = (await copyOf(HASH, { jia, ls: cp, tag: '没定' })).split('\n'), done = (await copyOf(HASH, { ...set, tag: '定了' })).split('\n');
    const same = free.filter((x) => /^接亲|^书上挑|^上午接亲|^备选/.test(x));
    expect(same).toEqual(['书上挑的接亲钟点是申时（15–17 点，下午）；上午接亲的，照当地习惯定时间就行。', '备选：2027年5月24日（周一），上吉。']);
    expect(done).toEqual(expect.arrayContaining(same.filter((x) => !x.startsWith('备选'))));
    expect(done[0]).toMatch(/2027年5月22日（周六），已定$/);
    expect(done.join()).not.toMatch(/行不行|次吉|备选/);
  }, 180_000);
  it('凶的那天写了换到哪天，就不再写一遍备选；定都定了的，发出去不写「不宜」', async () => {
    at('2026-12-23T12:00');
    const bad = '#/pick?e=jiaqu&m=2027-05&d=2027-05-23', done = { ...set, ls: { ...cp, 'huangli.picked.v1': { jiaqu: '2027-05-23' } } };
    for (const member of [false, true]) {
      const was = await copyOf(bad, { jia, ls: cp, member, tag: `凶 ${member}` });
      expect(was.match(/换到|好日子是|备选：/g), String(member)).toHaveLength(1);
      expect(was, String(member)).toMatch(/\n不得不这天办的，(接亲)?挑未时/); // 免费、会员同一种说法，不在「凶」下面直接教几点接亲
      const t = await copyOf(bad, { ...done, member, tag: `凶定了 ${member}` });
      expect(t).toMatch(/2027年5月23日（周日），已定\n/);
      expect(t).not.toMatch(/不宜|凶/);
    }
    setZone('America/New_York'); // 人在外地发的，写了几点就写哪里的时间
    for (const x of ['不得不这天办的，挑未时（13–15 点，下午）', '书上挑的接亲钟点是申时（15–17 点，下午）；上午接亲的，照当地习惯定时间就行。']) expect(shareClock('2027-05-23', x), x).toBe('时辰按纽约时间');
    setZone('');
  }, 180_000);
});

/** 只记下画了什么的假画布：一个字按字号算宽。 */
function pen() {
  const log = { texts: [] as { t: string; x: number; y: number; px: number; color: string; mid: boolean }[], boxes: [] as { x: number; y: number; w: number; h: number; dash: number }[], lines: [] as number[] };
  let from = 0, dash: number[] = [];
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)![1]);
  const ctx = {
    font: '10px x', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left', textBaseline: 'top',
    measureText: (s: string) => ({ width: [...s].reduce((n, c) => n + (c < '\u2e80' ? 0.5 : 1), 0) * px() }),
    fillText: (t: string, x: number, y: number) => log.texts.push({ t, x, y, px: px(), color: ctx.fillStyle, mid: ctx.textAlign === 'center' }),
    strokeRect: (x: number, y: number, w: number, h: number) => log.boxes.push({ x, y, w, h, dash: dash.length }),
    setLineDash: (d: number[]) => { dash = d; }, moveTo: (x: number) => { from = x; }, lineTo: (x: number) => { if (x === from) log.lines.push(x); },
    fillRect() {}, beginPath() {}, stroke() {}, save() {}, restore() { dash = []; }, scale() {}, translate() {}, rotate() {},
  };
  return { log, canvas: { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement };
}
describe('日课单存成的图和预览一样（N39g-7）', () => {
  const item = (what: string) => ({ what, day: '2027年1月23日（周六）', hour: '巳时（9–11 点，上午）', rows: [['农历', ['腊月十六（壬寅日）', '冲猴，煞北']], ['简要理由', ['这天值金匮黄道']]] as [string, string[]][] });
  const sheet = (x: Partial<SheetPic> = {}): SheetPic => ({ office: '某某堂', title: '婚嫁日课', to: '致 丁先生、戊女士', meta: [], day: '2026年12月29日择', items: [item('纳采'), item('安床'), item('嫁娶')], master: '择日师：林师傅', shop: '馆址：某某路 8 号', seal: true, basis: '择日为传统民俗参考。', ...x });
  it('馆号居中、红字；外面一道文武线框，一件一块，块和块之间留空；落款右边有盖章处', () => {
    const { log, canvas } = pen(); drawSheetImage(canvas, sheet());
    expect(log.texts.find((x) => x.t.replace(/\s/g, '') === '某某堂')).toMatchObject({ mid: true, color: '#8a2c22' });
    // 第三十三批 4：单子改版，图跟着改——盖章处从虚线框「盖章」改成实线框里浅浅一个「印」，画的次序是三件、印、文武线两道
    expect(log.boxes).toHaveLength(6);
    const solid = log.boxes.slice(0, 3), seal = log.boxes[3], [out, inner] = log.boxes.slice(4);
    solid.slice(1).forEach((b, i) => expect(b.y - solid[i].y - solid[i].h).toBeGreaterThanOrEqual(24));
    expect(seal.x + seal.w).toBe(solid[0].x + solid[0].w);
    expect(seal.w).toBe(seal.h);
    for (const b of [...solid, seal]) expect(b.x > inner.x && b.y > inner.y && b.y + b.h < inner.y + inner.h).toBe(true);
    expect(inner.x).toBeGreaterThan(out.x);
    expect(log.texts.some((x) => x.t === '印')).toBe(true);
    // 字都在框里、都在图里
    for (const t of log.texts) expect(t.y + t.px, t.t).toBeLessThan(canvas.height);
  });
  it('家用版没有盖章处；有安葬的不用红', () => {
    const a = pen(); drawSheetImage(a.canvas, sheet({ seal: false, master: '' }));
    expect(a.log.texts.some((x) => x.t === '印')).toBe(false);
    const b = pen(); drawSheetImage(b.canvas, sheet(), true);
    expect(b.log.texts.some((x) => x.color === '#8a2c22')).toBe(false);
  });
  it('竖排：分栏线两边都让开字，「冲猴……」那行小字不压线；一栏不只剩一个字', () => {
    const one = (what: string): RedBlock[] => [{ text: what, kind: 'head' }, { text: '二〇二七年一月二十三日　巳时（九至十一点，上午）', kind: 'day' }, { text: '农历腊月十六　四柱：丙午年　辛丑月　壬寅日　乙巳时　这天（壬寅日）在《玉匣记》「纳婿定亲吉日」的名单里；这天值金匮黄道', kind: 'body' }, { text: '冲猴（丙申、戊申正冲），煞北，属猴十一、五十九、七十一岁者当天宜谨慎', kind: 'small' }];
    const { log, canvas } = pen(); drawRedSheet(canvas, [{ text: '婚嫁日课', kind: 'title' }, ...one('纳采（过大礼）'), ...one('安床'), ...one('嫁娶（迎亲）'), { text: '二〇二六年十二月二十九日择', kind: 'small', end: true }, { text: '某某堂', kind: 'head', end: true, join: true }, { text: '印', kind: 'seal', end: true, join: true }]);
    expect(log.lines).toHaveLength(3); // 第一件前面不画，同预览；落款前面有一道
    // 落款一栏靠底：盖章处贴着栏底，馆号在它上面、同一栏
    const seal = log.boxes.at(-1)!, office = log.texts.find((x) => x.t === '堂')!;
    expect(seal.y + seal.h).toBeCloseTo(1754 - 90);
    expect(office.x).toBeCloseTo(seal.x + seal.w / 2);
    expect(office.y).toBeLessThan(seal.y);
    sealAir(log);
    for (const lx of log.lines) for (const t of log.texts) expect(Math.abs(t.x - lx) - t.px / 2, `${t.t} 离线太近`).toBeGreaterThan(4);
    const cols = new Map<number, number>(); for (const t of log.texts) cols.set(t.x, (cols.get(t.x) ?? 0) + 1);
    expect(Math.min(...cols.values())).toBeGreaterThan(1);
  });
  /** 盖章处离最近的字至少 4 毫米：画布宽 1240 点是 210 毫米。 */
  const sealAir = (log: ReturnType<typeof pen>['log']) => {
    const s = log.boxes.at(-1)!;
    for (const t of log.texts) if (t.t !== '印') expect(Math.hypot(Math.max(t.x - t.px / 2 - s.x - s.w, s.x - t.x - t.px / 2, 0), Math.max(t.y - t.px / 2 - s.y - s.h, s.y - t.y - t.px / 2, 0)) / (1240 / 210), `「${t.t}」离盖章处`).toBeGreaterThanOrEqual(4);
  };
  it('竖排存成的图：馆址长、件数多，盖章处四周离字也有 4 毫米', () => {
    const item = (what: string): RedBlock[] => [{ text: what, kind: 'head' }, { text: '二〇二七年一月二十三日　巳时（九至十一点，上午）', kind: 'day' }, { text: '农历腊月十六　四柱：丙午年　辛丑月　壬寅日　乙巳时　这天值金匮黄道', kind: 'body' }];
    for (const n of [1, 3, 5]) for (const shop of ['馆址：某某路八号', `馆址：${'某某区某某大道一百二十八号'.repeat(6)}`]) {
      const { log, canvas } = pen(); drawRedSheet(canvas, [{ text: '开业开店日课', kind: 'title' }, ...Array.from({ length: n }, () => item('开业开张')).flat(), { text: '二〇二六年十二月二十九日择', kind: 'small', end: true }, { text: '某某堂', kind: 'head', end: true, join: true }, { text: '择日师：某师傅', kind: 'body', end: true, join: true }, { text: '印', kind: 'seal', end: true, join: true }, { text: shop, kind: 'note', end: true }, { text: '依据八部古书综合。'.repeat(12), kind: 'small' }]);
      sealAir(log);
    }
  });
  it('「71 岁者」「当天」「名单里」「吉神」不拆成两半（横排、竖排）', () => {
    const say = '冲猴（丙申、戊申正冲），煞北，属猴 11、59、71 岁者当天宜谨慎。这天有月德吉神；这天（壬寅日）在《玉匣记》「纳婿定亲吉日」的名单里', words = ['71 岁者', '当天', '名单里'];
    for (let w = 90; w < 400; w += 10) { const rows = wrapRows((x) => [...x].length * 10, say, w); for (const k of words) expect(rows.some((r) => r.includes(k)), `${w} ${k}\n${rows.join('\n')}`).toBe(true); }
    const u = unitsOf(cellsOf('这天有月德吉神；这天（丙寅日）在《玉匣记》「安床吉日」的名单里')).map((x) => x.join(''));
    expect(u).toContain('吉神；'); expect(u).toContain('名单里');
  });
});

describe('替人写好要发的话（N39、N17）', () => {
  const it0 = (itemId: string, label: string, date: string, hour: string) => ({ itemId, label, date, hour }) as never;
  const v = { client: '丁先生、戊女士', items: [it0('nacai', '纳采（过大礼）', '2027-01-23', '巳时（9–11 点，上午）'), it0('anchuang', '安床', '2027-02-17', '午时（11–13 点，中午）'), it0('jiaqu', '嫁娶（迎亲）', '2027-03-04', '')] };
  it('「发给客人」说最近还没办的那天：哪天、几点、办什么', () => {
    expect(sheetWords('marriage', v, '2027-01-14')).toBe('丁先生、戊女士：下周六（1月23日）上午 9–11 点纳采，2027年2月17日（周三）中午 11–13 点安床，2027年3月4日（周四）迎亲，日子都在单子上，东西提前备好。'); // 婚期没定时辰，不说「时辰都在」
    expect(sheetWords('marriage', v, '2027-01-21')).toMatch(/^丁先生、戊女士：周六（1月23日）上午 9–11 点纳采/);
    expect(sheetWords('marriage', v, '2027-01-23')).toBe('丁先生、戊女士：今天（1月23日）上午 9–11 点纳采，2027年2月17日（周三）中午 11–13 点安床，2027年3月4日（周四）迎亲，日子都在单子上。');
    expect(sheetWords('kaidian', { client: '', items: [it0('qiyue', '签约交易', '2027-02-20', '未时（13–15 点，下午）'), it0('kaiye', '开业开张', '2027-05-03', '巳时（9–11 点，上午）')] }, '2027-01-14')).toContain('2027年5月3日（周一）上午 9–11 点开业开张'); // 最要紧那件也写，带钟点
    expect(sheetWords('marriage', v, '2027-01-24')).toMatch(/2027年2月17日（周三）中午 11–13 点安床/);
    expect(sheetWords('marriage', v, '2027-03-01')).toMatch(/周四（3月4日）迎亲/); // 没填时辰的不写几点
    expect(sheetWords('marriage', { ...v, client: '' }, '2027-03-05')).toBe('婚嫁日课发过来了，日子和时辰都在单子上。');
  });
  it('复制成了说已复制；没成的把话摆出来照着发', async () => {
    expect(await copySay('明天见')).toBe('已复制，粘贴到聊天里就能发：「明天见」');
    const was = navigator.clipboard; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(Error('x')) } });
    expect(await copySay('明天见')).toBe('没能复制，请照着发：「明天见」');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: was });
  });
  it('「跟小雅说一声」：上班的日子约傍晚、中午；没有合适的钟点不写几点', () => {
    expect(askOut('2026-12-25', '周五', ['酉', '巳'], '小雅')).toBe('周五 17 点到 19 点，出来吃个饭？');
    expect(askOut('2026-12-25', '周五', ['巳', '未'], '小雅')).toBe('周五晚上有空吗？出来吃个饭。');
    expect(askOut('2026-12-26', '周六', ['未'], '小雅')).toBe('周六 13 点到 15 点，出来喝点东西？');
  });
});
