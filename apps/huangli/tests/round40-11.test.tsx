/**
 * @vitest-environment jsdom
 * 第三十三批第 11 组：分享出去的图。今日图三个样子说的话和今日页同一份、字不出边不相叠、看得清；
 * 选日子的图叫人家自己选的名字；推算图最多三块；顺不顺的月图默认不带自己写的。
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eventMonth, leafAnswer } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { YANKE_FEST, tierOf } from '../src/domain/almanacShared';
import { festLead, folkLead } from '../src/domain/plain';
import { nianOf } from '../src/domain/talk';
import { festOpen, todayShare, westOf } from '../src/domain/todayShare';
import { briefWhy, cardSaid, drawDayShort, drawShareImage, drawSheetImage, drawTodayImage, drawTodayShort, fold, sealOf, shareImageContent, shortLines, shortWords, todayImageContent, type ShareImageContent, type TodayImageContent } from '../src/domain/shareImage';
import { lookAt, looksOf, nextOf, setPreviewReady, showPreview } from '../src/domain/shareDelivery';
import { drawScene, drawShun, drawWord, lookName, sceneOf } from '../src/domain/shareLooks';
import { MONTHS, SCENES } from '../src/domain/shareScenes';
import { shareText } from '../src/domain/share';
import { appPage } from '../server/sharePage';
import { shunMonth, type Shuns } from '../src/domain/shun';
import { shareSays } from '../src/services/talk';
import { DayDetail } from '../src/ui/DayDetail';
import { drawToolCard, type ToolCard } from '../src/ui/dianji/toolShare';
import { SharePreview } from '../src/ui/ShareButtons';

const cards: ShareImageContent[] = [];
vi.mock('../src/domain/shareImage', async (orig) => ({ ...(await orig<typeof import('../src/domain/shareImage')>()), dayImageFile: async (x: ShareImageContent) => (cards.push(x), null) }));
vi.mock('../src/services/api', async (orig) => ({ ...(await orig<object>()), fetchLeaf: async (d: string) => leafAnswer(d) }));

const W = 1080;
interface Text { t: string; x0: number; x1: number; y0: number; y1: number; px: number; color: string }
/** 只记下画了什么的假画布：汉字按字号算宽，数字、字母、横线按 0.6 个字（比真字体宽一点），平移、放大都算进去。 */
function pen() {
  const log = { texts: [] as Text[], fills: [] as { w: number; h: number; color: string }[], qr: { x: W, y: 9999 } };
  let at = { x: 0, y: 0, k: 1 }; const kept: (typeof at)[] = [];
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font as string)![1]);
  const wide = (s: string) => [...s].reduce((n, c) => n + (c < '\u2e80' && !/[‘’“”…—]/.test(c) ? (c === '\u2009' ? 0.2 : 0.6) : 1), 0) * px();
  const ctx: Record<string, unknown> = {
    font: '10px x', fillStyle: '', textAlign: 'left', textBaseline: 'alphabetic',
    measureText: (s: string) => ({ width: wide(s), actualBoundingBoxAscent: 0 }),
    fillText: (t: string, x: number, y: number, max = Infinity) => {
      if (!t) return;
      const w = Math.min(wide(t.replace(/[，。；：、？]$/, '')) /* 行尾的标点悬在外面 */, max) * at.k, p = px() * at.k, X = at.x + x * at.k, Y = at.y + y * at.k;
      const x0 = X - (ctx.textAlign === 'center' ? w / 2 : ctx.textAlign === 'right' ? w : 0), top = ctx.textBaseline === 'top' ? Y : ctx.textBaseline === 'middle' ? Y - p / 2 : Y - p * 0.84;
      log.texts.push({ t, x0, x1: x0 + w, y0: top, y1: top + p * 0.94, px: p, color: String(ctx.fillStyle) });
    },
    fillRect: (x: number, y: number, w: number, h: number) => { log.fills.push({ w, h, color: String(ctx.fillStyle) }); if (w === h && w >= 5 && w <= 12 && Number.isInteger(w)) log.qr = { x: Math.min(log.qr.x, at.x + x * at.k), y: Math.min(log.qr.y, at.y + y * at.k) }; },
    save: () => void kept.push({ ...at }), restore: () => { at = kept.pop() ?? at; },
    translate: (x: number, y: number) => { at = { ...at, x: at.x + x * at.k, y: at.y + y * at.k }; }, scale: (k: number) => { at = { ...at, k: at.k * k }; },
  };
  const g = new Proxy(ctx, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => ((o[k as string] = v), true) });
  return { log, canvas: { width: 0, height: 0, getContext: () => g } as unknown as HTMLCanvasElement };
}
type Draw = (c: HTMLCanvasElement) => void;
const drawn = (draw: Draw) => { const { log, canvas } = pen(); draw(canvas); return { ...log, h: canvas.height, all: log.texts.map((x) => x.t).join('') }; };
/** 出边的、相叠的、压着二维码的；没有就是空。 */
function wrong({ texts, qr, h }: ReturnType<typeof drawn>, edge = 60): string[] {
  const out = texts.filter((t) => t.x0 + (/^[（「『《]/.test(t.t) ? t.px / 2 : 0) /* 行首的开括号往左悬半个字，墨在边线上 */ < edge || t.x1 > W - edge || t.y0 < 20 || t.y1 > h - 20).map((t) => `出边「${t.t}」${Math.round(t.x0)}–${Math.round(t.x1)}`);
  texts.forEach((a, i) => { for (const b of texts.slice(i + 1)) if (!(b.y0 === a.y0 && /[，。、；：」』）》]$/.test(a.t) && /^[，。、；：！？「『（《」』）》]/.test(b.t)) /* 同一行连着的标点挤掉半格（shareImage tight），不算叠 */ && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 4 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 5) out.push(`相叠「${a.t}」「${b.t}」`); });
  if (qr.x > 540) out.push(...texts.filter((t) => t.y1 > qr.y && t.x1 > qr.x - 8).map((t) => `压着码「${t.t}」`));
  return out;
}
const lum = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const words = (d: string): TodayImageContent => { const f = leafAnswer(d); return todayImageContent(f, todayZiliao(d).hours, undefined, false, undefined, { say: shareSays(f, f.tiers)[0].say, url: `https://wengualabs.com/huangli/d/${d}?off=-480` }); };
/** 平常日、凶日、节日、节气、话最长的几天。 */
const FESTS = ['2026-12-25', '2027-01-01', '2027-01-15', '2027-01-30', '2027-02-05', '2027-02-06', '2027-02-14', '2027-02-20', '2027-04-05', '2027-05-09', '2027-06-09', '2027-06-20', '2027-08-08', '2027-08-16', '2027-09-15', '2027-10-08', '2027-12-22'];
const DAYS = [...new Set([...Array.from({ length: Number(process.env.LOOKS_DAYS ?? 45) }, (_, i) => plus('2026-12-24', i)), ...FESTS, '2027-03-08', '2027-07-07', '2027-10-23', '2027-11-11'])];
const LOOKS: [string, (c: HTMLCanvasElement, x: TodayImageContent) => void][] = [['撕页', drawTodayShort], ['大字', drawWord], ['节日、月色', drawScene]];

beforeEach(() => { localStorage.clear(); cards.length = 0; vi.stubGlobal('Path2D', class {}); HTMLCanvasElement.prototype.getContext = (() => pen().canvas.getContext('2d')) as never; /* 长图先在一张空画布上量高 */ Element.prototype.scrollIntoView = () => {}; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setPreviewReady(false); });

describe('今日图三个样子', () => {
  const all = DAYS.map((d) => [d, words(d)] as const);
  it('头一句就是今日页那句：节日先说节日，平日是当天那句；三个样子和宜忌两行一字不差', () => {
    for (const [d, x] of all) {
      const f = leafAnswer(d), { lead, rows } = shortWords(x), say = shareSays(f, f.tiers)[0].say, fest = festLead([f.festival ?? '', f.jieqi ?? ''], f.ji) || folkLead(f.lunarLabel);
      if (nianOf({ n: f.festival, l: f.lunarLabel })) expect(say.startsWith(lead.replace(/。$/, '')), `${d} ${lead}｜${say}`).toBe(true); // 除夕到初三：首页那句
      else if (fest) expect(fest.replace(/；/g, '。').startsWith(lead.replace(/。$/, '')), `${d} ${lead}｜${fest}`).toBe(true);
      else if (!x.west) expect(`${say}平常的事照常做，大事另挑日子。`.includes(lead.replace(/。$/, '')), `${d} ${lead}｜${say}`).toBe(true);
      for (const [name, draw] of LOOKS) {
        const got = drawn((c) => draw(c, x)), hit = name === '节日、月色' ? sceneOf(x)?.name ?? f.lunarLabel : undefined;
        expect(got.all, `${d} ${name}`).toContain(hit && lead.startsWith(hit) ? lead.slice(hit.length).replace(/^[：，]/, '') : lead);
        if (name !== '大字') for (const [, body] of rows) expect(got.all, `${d} ${name}`).toContain(body);
        expect(got.all, `${d} ${name}`).not.toMatch(/…|规则|版本|AI|底本|幸运|运势/);
      }
    }
  }, 120_000);
  it('字不出边、不相叠、不压二维码；最小 36 号（402 宽的手机上 13 点多）', () => {
    const bad = all.flatMap(([d, x]) => [...LOOKS, ['长图', drawTodayImage] as const].flatMap(([name, draw]) => { const got = drawn((c) => draw(c, x)); return [...wrong(got), ...got.texts.filter((t) => t.px < 36).map((t) => `字小「${t.t}」${t.px}`)].map((w) => `${d} ${name} ${w}`); }));
    expect(bad).toEqual([]);
  }, 120_000);
  it('每个底色上的字对比够 4.5；二十四节气、十六个节都有小景；清明、中元是素的', () => {
    for (const [name, s] of Object.entries(SCENES)) expect(contrast(s.bg, s.ink), name).toBeGreaterThanOrEqual(4.5);
    MONTHS.forEach((m, i) => expect(contrast(m.bg, m.ink), `${i + 1}月`).toBeGreaterThanOrEqual(4.5));
    for (const [d, x] of all) { const got = drawn((c) => drawWord(c, x)); expect(contrast(got.fills[0].color, got.texts[0].color), d).toBeGreaterThanOrEqual(4.5); }
    const names = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
    for (const n of [...names, ...'元旦 腊八 小年 除夕 春节 元宵 清明 端午 七夕 中元 中秋 重阳 圣诞节 情人节 母亲节 父亲节'.split(' ')]) expect(SCENES[n!], n!).toBeTruthy();
    for (const n of ['清明', '中元']) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(SCENES[n].bg.slice(i, i + 2), 16)); expect(SCENES[n].glad, n).toBeFalsy(); expect(r - Math.max(g, b), n).toBeLessThan(30); }
  }, 60_000);
  it('过节用红顶的只有那六个节；清明不红；家里有白事的不出喜庆那一款', () => {
    const red = (x: TodayImageContent) => drawn((c) => drawTodayShort(c, x)).fills.some((f) => f.color === '#b8261a' && f.w > 900);
    for (const [d, x] of all) expect(red(x), d).toBe(x.lunar.split(' · ').some((f) => YANKE_FEST.has(f) || YANKE_FEST.has(`${f}节`)));
    const spring = words('2027-02-06');
    expect(lookName(spring)).toBe('春节');
    expect(lookName({ ...spring, fest: false })).toBe('月色');
    expect(red({ ...spring, fest: false })).toBe(false);
  }, 60_000);
  it('手机用深色的，出的图和浅色一样', () => {
    const x = words('2027-02-06'), take = () => LOOKS.map(([, draw]) => { const g = drawn((c) => draw(c, x)); return JSON.stringify([g.texts, g.fills]); });
    const light = take();
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    document.documentElement.dataset.theme = 'dark';
    expect(take()).toEqual(light);
    delete document.documentElement.dataset.theme;
  });
  it('跨年的写年份，今年的不写；没有宜的事那天写平常能做的', () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T10:00:00+08:00'), toFake: ['Date'] });
    expect(drawn((c) => drawWord(c, words('2027-01-01'))).all).toMatch(/^2027年1月1日/);
    expect(drawn((c) => drawWord(c, words('2026-12-25'))).all).toMatch(/^12月25日/);
    vi.useRealTimers();
    expect(shortWords(words('2026-12-25')).rows[0][1]).toBe('上班、上学、平常出门');
    expect(shortWords(words('2027-01-01')).lead).toMatch(/^元旦/);
  });
  it('挑过的样子记住，下次先出它；换样子不改话', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (f: File) => `blob:${f.name}`, revokeObjectURL: () => {} }));
    const make = () => { const f = new File(['x'], `${lookAt()}.png`); looksOf.set(f, { names: ['撕页', '大字', '月色'], draw: async (i) => new File(['x'], `${i}.png`) }); return f; };
    render(<SharePreview />);
    void showPreview(make());
    fireEvent.click(await screen.findByRole('button', { name: '大字' }));
    expect(lookAt()).toBe(1);
    await waitFor(() => expect((screen.getByAltText('要分享的图片，大字') as HTMLImageElement).src).toBe('blob:1.png'));
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    void showPreview(make());
    await waitFor(() => expect(screen.getByRole('button', { name: '大字' }).getAttribute('aria-pressed')).toBe('true'));
  });
});

describe('选日子的图', () => {
  const open = (p: object) => { render(<DayDetail date="2027-01-15" event="titou" member={false} judged={null as never} checking={false} owners={{} as never} previewTier="上吉" {...(p as object)} />); };
  const image = async () => { const btn = await screen.findByRole('button', { name: '分享图片' }); await waitFor(() => expect((btn as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(btn); await waitFor(() => expect(cards.length).toBe(1)); return cards[0]; };
  it('染发、美甲、提新车：图头是自己选的名字，图上不再出现「理发」「签约交易」；没按生肖算的先说', async () => {
    for (const [event, word] of [['titou', '染发'], ['titou', '美甲'], ['qiyue', '提新车'], ['yanke', '见家长']]) {
      cards.length = 0; open({ event, word });
      const x = await image(), got = drawn((c) => drawDayShort(c, x));
      expect(x.event).toBe(word);
      expect(got.all).toContain(word); expect(got.all).toContain('好日子');
      expect(got.all).not.toMatch(/理发|签约交易|宴客开席/);
      expect(got.all).toContain('还没按家里人的生肖算，定之前先核对一遍');
      expect(wrong(got)).toEqual([]);
      cleanup();
    }
  }, 60_000);
  it('看病那天不算好：盖「照常去」，不写「不宜」；照习俗开市的不写等级；不宜的先说换到哪天', async () => {
    open({ event: 'qiuyi', word: '拔牙', previewTier: '凶' });
    const bad = await image(), got = drawn((c) => drawDayShort(c, bad));
    expect(got.all).toContain('照常去'); expect(got.all).toContain('照定好的时间去'); expect(got.all).toContain('证件、病历先放一起'); /* 日子别人定的，原来写「看病、手术听医院安排」和等级 */ expect(got.all).not.toContain('不宜');
    cleanup(); cards.length = 0;
    open({ event: 'kaiye', date: '2027-02-10', asIs: true, shareNote: ['老店年后开门照习俗开，不用挑', '新店头一次开张的，另挑日子'], previewTier: undefined });
    const shop = await image();
    expect(sealOf(shop.tier)).toMatchObject({ text: '照习俗', sub: '' });
    expect(drawn((c) => drawShareImage(c, shop)).all).not.toMatch(/吉|凶|平/);
    cleanup(); cards.length = 0;
    open({ event: 'banjia', date: '2027-01-12', previewTier: '大凶', outSay: '最近的好日子是1月23日（周六），上吉' });
    expect((await image()).lines[0]).toBe('换到1月23日（周六），上吉');
  }, 60_000);
  it('短图、长图字不出边不相叠，最小 36 号；放不下的整条不印，不截半句', () => {
    const lines = ['男方属狗，女方属鼠', '说到的 4 部古书都说可以', '这天（丙子日）在《玉匣记》「嫁娶吉日」的名单里', '要留意：正月是新娘的「小利月」，可以出嫁，但比「大利月」差一些', '这天冲属马、煞南；属马的家人当天留意即可', '好时辰：巳时（9–11 点，上午）、申时（15–17 点，下午）、酉时（17–19 点，傍晚）', '备选：2027年6月16日（周三），次吉'];
    const x: ShareImageContent = { clock: '', url: '', date: '2027年2月26日', week: '周五', lunar: '农历正月廿一 · 丙子日', event: '婚嫁', tier: '上吉', lines, qr: 'https://wengualabs.com/huangli/s/jiaqu/2027-02-26' };
    for (const y of [x, { ...x, tier: '平', noHour: '这天交节，前后都没有能用的时辰' }, { ...x, sang: true, event: '安葬' }, { ...x, note: '某某堂，电话 000-0000 1234' }, { ...x, lines: lines.slice(0, 1) }]) for (const draw of [drawDayShort, drawShareImage]) {
      const got = drawn((c) => draw(c, y));
      expect(wrong(got)).toEqual([]);
      expect(Math.min(...got.texts.map((t) => t.px))).toBeGreaterThanOrEqual(36);
      expect(got.all).not.toContain('…');
    }
    expect(shortLines(['新郎属狗', '说到的 4 部古书都说可以', '备选：6月16日（周三），次吉', '接亲只有巳时（9–11 点，上午）能用']).slice(0, 3)).toEqual(['接亲只有巳时（9–11 点，上午）能用', '备选：6月16日（周三），次吉', '说到的 4 部古书都说可以']);
  });
  it('折行：从分号断；逗号后头不剩一两个字；事项名不拆开', () => {
    const m = (s: string) => [...s].reduce((n, c) => n + (c < '\u2e80' ? 0.6 : 1), 0);
    expect(fold(m, '3 部书说可以，没有说忌的；其余没提到这件事', 21)).toEqual(['3 部书说可以，没有说忌的；', '其余没提到这件事']);
    expect(fold(m, '要留意：正月是新娘的「小利月」，可以出嫁，但比「大利月」差一些', 23)).toEqual(['要留意：正月是新娘的「小利月」，可以出嫁，', '但比「大利月」差一些']);
    expect(fold(m, '2027年5月9日（次吉）、2027年5月15日（次吉）、2027年5月21日（次吉）', 20)).toEqual(['2027年5月9日（次吉）、', '2027年5月15日（次吉）、', '2027年5月21日（次吉）']); // 日子和它的等级不分开
    for (const r of fold(m, '元宵：赏花灯、吃元宵。宜宴客开席、出行远行等；上班、出门照常', 19)) expect(r).not.toMatch(/出行$|^远行|^等/);
  });
});

describe('推算的图、客户单、顺不顺的月图', () => {
  const card: ToolCard = { tool: '八字合婚', big: '五行相生，合得来', sub: '男方属狗，女方属鼠', file: 'a', qr: { url: 'https://wengualabs.com/huangli/app/#/tuisuan/hehun', caption: '扫码自己算一算' },
    lines: ['生肖：狗和鼠不冲不合，平平常常', '纳音五行：山头火、涧下水，水克火，两个人脾气急的时候各让一步', '两人生日：干支没有相冲', '最近能办的月份：2027年2月', '大利月：六月、十二月', '老书上说相差四岁的，家里长辈多半放心，日子是两个人过出来的，不靠这一句定。'] };
  it('最多三块，字不小于 36 号，不出边不相叠，不截成「…」', () => {
    for (const x of [card, { ...card, lines: card.lines.slice(0, 2) }, { ...card, big: '李沐阳', sub: undefined }, { ...card, big: '梦见被蛇追着咬：多半是有件事想躲' }, { ...card, sang: true }]) {
      const got = drawn((c) => drawToolCard(c, x)), said = x.lines.filter((l) => got.all.includes(l.replace(/^[^：]+：/, '').slice(0, 6)));
      expect(said.length).toBeGreaterThan(0); expect(said.length).toBeLessThanOrEqual(3);
      expect(wrong(got)).toEqual([]);
      expect(Math.min(...got.texts.map((t) => t.px))).toBeGreaterThanOrEqual(36);
      expect(got.all).not.toContain('…'); expect(got.h).toBe(1440);
    }
    const all = drawn((c) => drawToolCard(c, { ...card, list: true })); // 逐行的单子行行都在，图随内容加高
    for (const l of card.lines) expect(all.all).toContain(l.replace(/。$/, ''));
    expect(wrong(all)).toEqual([]);
  });
  it('发给客人的日课单图：最小 34 号，字不出边；做七半行放不下的一天一行', () => {
    const pic = { office: '某某堂', title: '安葬日课', to: '致 丁先生（虚构）', meta: ['家属商量后定'], day: '2026年12月24日择', items: [{ what: '安葬', day: '2027年1月11日（周一）', hour: '辰时（7–9 点，早上）', rows: [['农历', ['腊月初四（庚寅日）', '冲猴，煞北']]] as [string, string[]][] }], more: ['做七', '头七：2027年11月20日（周六）', '二七：2027年11月27日（周六）', '三七：2027年12月4日（周六）'], master: '择日师：某师傅', shop: '馆址：某某路 8 号', seal: true, basis: '择日为传统民俗参考。' };
    const got = drawn((c) => drawSheetImage(c, pic, true));
    expect(wrong(got)).toEqual([]);
    expect(Math.min(...got.texts.map((t) => t.px))).toBeGreaterThanOrEqual(34);
    for (const t of pic.more) expect(got.texts.some((v) => v.t === t), t).toBe(true);
  });
  const days = (m: string, n: number): Shuns => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${m}-${String(i + 1).padStart(2, '0')}`, { v: ([1, 0, 1, -1] as const)[i % 4], ...(i % 3 ? {} : { n: '开会顺，老同学回了消息' }) }]));
  it('这个月满 10 天才给，月初给上个月；都没满不给', () => {
    expect(shunMonth(days('2026-12', 9), '2026-12-24')).toBeUndefined();
    expect(shunMonth(days('2026-12', 10), '2026-12-24')?.month).toBe('2026-12');
    expect(shunMonth({ ...days('2026-12', 20), ...days('2027-01', 2) }, '2027-01-03')?.month).toBe('2026-12');
  });
  it('自己写的默认不进图，点了才带；数的天数对，字不出边，对比够', () => {
    const x = shunMonth(days('2026-12', 20), '2026-12-24')!, [no, yes] = [false, true].map((w) => drawn((c) => drawShun(c, x, w, 'https://wengualabs.com/huangli/app/#/today')));
    expect(no.all).not.toContain('开会顺'); expect(yes.all).toContain('开会顺');
    expect(no.all).toContain('12月，顺了 10 天');
    for (const g of [no, yes]) { expect(wrong(g)).toEqual([]); expect(Math.min(...g.texts.map((t) => t.px))).toBeGreaterThanOrEqual(36); expect(contrast(g.fills[0].color, g.texts[0].color)).toBeGreaterThanOrEqual(4.5); expect(g.all).not.toMatch(/准|因为/); }
    expect(nextOf).toBeInstanceOf(WeakMap);
  });
});

describe('第二轮四处', () => {
  it('办事短图：平、不宜的，降等那条和换哪天排在最前；次吉的也在前三条；太长的整样整样地去', () => {
    const base = { clock: '', url: '', date: '2027年2月4日', week: '周四', lunar: '农历腊月廿八 · 甲寅日', event: '搬家', qr: 'https://wengualabs.com/huangli/s/banjia/2027-02-04' };
    const why = '这天交节，前后都没有能用的时辰；这天是妈妈出生年的空亡日（老书算小不利），所以差一些；不看家里的情况时是「次吉」';
    const x: ShareImageContent = { ...base, tier: '平', noHour: '这天交节，前后都没有能用的时辰', lines: ['男方属狗，女方属鼠', '2 部古书说可以，《玉匣记》《鳌头通书》说不宜', why, '要留意：这天冲属猴', '好时辰：巳时（9–11 点，上午）', '备选：2027年2月10日（周三），次吉'] };
    expect(shortLines(x.lines, '平').slice(0, 3)).toEqual([why, x.lines[5], x.lines[4]]);
    const got = drawn((c) => drawDayShort(c, x));
    expect(got.all).toContain('这天交节，前后都没有能用的时辰，'); expect(got.all).toContain('所以差一些'); expect(got.all).toContain('备选：'); expect(wrong(got)).toEqual([]);
    expect(got.all).not.toContain('古书说可以，但'); // 一半书说不宜的，不说「古书说可以，但……」
    expect(briefWhy(`这天是赤口日，请客摆酒古书说忌；${'房子朝向今年逢岁破，动工要避；'.repeat(4)}和我家的配合：相冲；这天白天没有能用的时辰，所以不宜；不看家里的情况时是「平」`)).toMatch(/^这天白天没有能用的时辰；这天是赤口日，.*，所以不宜$/);
    // 真算一遍：每件事三个月，凡有降等那条的都在前三条、画得出来
    let n = 0; const bad: string[] = [];
    for (const [ev, z] of [['banjia', { gz: '丙午', nv: '乙亥', shan: '子' }], ['anzang', { shan: '子' }], ['yanke', { gz: '丙午' }], ['chuxing', { gz: '丙午' }], ['kaiye', undefined]] as const) for (const m of ['2027-02', '2027-09']) for (const d of eventMonth(m, ev, undefined, z as never).days) {
      const c = shareImageContent({ date: d.date, eventLabel: '某事', judged: d, ev, owners: {}, notes: ['备选：2027年6月16日（周三），次吉'] } as never), w = c.lines.find((l) => /所以(差一些|不宜)|好坏相抵|没有能用的时辰/.test(l) && !l.startsWith('要留意'));
      if (!w) continue; n++;
      const t = drawn((k) => drawDayShort(k, { ...c, qr: base.qr })).all;
      if (shortLines(c.lines, c.fixed ? '' : c.tier).indexOf(w) > 2 || !t.includes(briefWhy(w).slice(-5)) || (/平|凶/.test(c.tier) && !c.fixed && !t.includes('备选：'))) bad.push(`${d.date} ${ev} ${c.tier} ${briefWhy(w)}`);
    }
    expect(n).toBeGreaterThan(60); expect(bad.join('；')).toBe('');
  }, 60_000);
  it('母亲节、父亲节：图和页面问同一处；记着忌日、一年里送走过人的只留节日名', async () => {
    expect(['2027-05-09', '2027-06-20', '2027-05-02', '2027-12-25', '2027-02-14'].map(westOf)).toEqual(['母亲节', '父亲节', '', '圣诞节', '情人节']);
    const f = (d: string) => leafAnswer(d), say = (d: string) => todayShare(f(d), todayZiliao(d).hours), put = (x: unknown) => localStorage.setItem('huangli.family.v1', JSON.stringify(x));
    expect(say('2027-05-09').summary).toMatch(/^母亲节，祝天下妈妈节日快乐。/);
    put([{ id: 'a', kind: 'ji', name: '妈妈', m: 3, d: 2 }]);
    for (const d of ['2027-05-09']) { expect(say(d).summary + festOpen(f(d))).not.toMatch(/祝天下/); expect(say(d).lunar).toContain('母亲节'); }
    expect(say('2027-06-20').summary).toMatch(/祝天下爸爸/); // 爸爸还在，父亲节照旧
    put([{ id: 'a', kind: 'birth', name: '妈妈', m: 3, d: 2 }]);
    expect(festOpen(f('2027-05-09'))).toMatch(/祝天下妈妈/);
    localStorage.setItem('huangli.zuoqi', '"2027-01-10"');
    expect(festOpen(f('2027-05-09')) + festOpen(f('2027-06-20'))).toBe('');
    expect(festOpen(f('2028-06-18'))).toMatch(/祝天下爸爸/); // 过了一年
  });
});

describe('日子别人定的（考试、面试、看病、手术、体检、打疫苗、入职、开庭）：发出去只说照定好的时间去', () => {
  const BAN = /凶|不宜|没有好时辰|没有能用|另挑|能改的|换到|可考虑|诸事|冲[属鼠牛虎兔龙蛇马羊猴鸡狗猪]|这天行不行/;
  const SET = [['kaoshi', '考试', '证件、文具'], ['kaoshi', '考试面试', '证件、文具'], ['kaoshi', '面试', '证件、简历'], ['qiuyi', '看病', '证件、病历'], ['qiuyi', '手术', '证件、病历'], ['qiuyi', '体检', '证件、病历'], ['qiuyi', '打疫苗', '接种本'], ['shangren', '入职', '要带的装进包里'], ['susong', '开庭', '证据、材料']] as const;
  it('一整个月：短图、长图、复制的字、链接卡片都是「照定好的时间去」加前一晚备什么；不是好日子的盖「照常去」', () => {
    for (const [ev, name, eve] of SET) for (const j of eventMonth('2027-01', ev).days) {
      const o = { date: j.date, eventLabel: name, judged: j, ev } as never, x = { ...shareImageContent(o), qr: 'https://wengualabs.com/huangli/s/x' }, good = /吉/.test(tierOf(j)), at = `${name} ${j.date} ${tierOf(j)}`;
      for (const draw of [drawDayShort, drawShareImage]) {
        const got = drawn((c) => draw(c, x));
        expect(got.all, at).toContain('照定好的时间去'); expect(got.all, at).toContain(eve); expect(got.all, at).not.toMatch(BAN);
        expect(got.all.includes('照常去'), at).toBe(!good); expect(got.all, at).not.toContain('照常办'); expect(wrong(got), at).toEqual([]);
      }
      const t = shareText(o); if (!good) expect(t.split('\n')[0], at).toMatch(/，照常去$/); expect(t.split('\n')[1], at).toBe(ev === 'qiuyi' ? '哪天做听医生的，照定好的时间去' : '照定好的时间去'); expect(t, at).toContain(eve); expect(t, at).not.toMatch(BAN);
      if (j.date > '2027-01-06') continue;
      for (const free of ['凶', '平', undefined]) expect(shareText({ date: j.date, eventLabel: name, ev, previewTier: free, leaf: leafAnswer(j.date), out: '1月8日更好' } as never), at).not.toMatch(BAN);
      const go = name === '面试' ? '?go=m' : name === '开庭' ? '?go=t' : '', h = appPage(new URL(`https://x.y/s/${ev}/${j.date}${go}`))!.html, card = h.slice(0, h.indexOf('<body')) + /<h1>[\s\S]*?<a class="btn"/.exec(h)![0];
      expect(card, at).toContain('照定好的时间去'); expect(card, at).toContain(ev === 'qiuyi' ? '证件、病历' /* 哪种看病不写进网址，卡片上都叫看病 */ : eve); expect(card.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''), at).not.toMatch(BAN);
      if (go) expect(card, at).toContain(name);
    }
  }, 60_000);
  it('自己挑日子考的照旧：路考这类叫法、页面上点了「能自己挑哪天的」', () => {
    const j = eventMonth('2027-01', 'kaoshi').days[0], text = (p: object) => shareText({ date: j.date, eventLabel: '考试', judged: j, ev: 'kaoshi', ...p } as never);
    for (const p of [{ eventLabel: '路考' }, { eventLabel: '科目二' }, { own: true }]) { expect(text(p)).not.toContain('照定好的时间去'); expect(text(p)).toContain(tierOf(j)); }
    expect(text({ own: true, fixed: '考试' })).toContain('照定好的时间去'); // 自己挑的，挑定了也是照定好的时间去
    expect(appPage(new URL(`https://x.y/s/kaoshi/${j.date}?go=0`))!.html).not.toContain('照定好的时间去');
    expect(shareText({ date: j.date, eventLabel: '打官司', judged: eventMonth('2027-01', 'susong').days[0], ev: 'susong' } as never)).not.toContain('照定好的时间去'); // 自己去递材料的
  });
  it('页面上点出来的：会员、免费、已定的三份图都是这两句', async () => {
    const j = eventMonth('2027-01', 'kaoshi').days.find((d) => d.date === '2027-01-05')!, open = (p: object) => render(<DayDetail date="2027-01-05" event="kaoshi" word="考试" member={false} judged={null as never} checking={false} owners={{} as never} {...(p as object)} />);
    const image = async () => { const b = await screen.findByRole('button', { name: '分享图片' }); await waitFor(() => expect((b as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(b); await waitFor(() => expect(cards.length).toBe(1)); return cards[0]; };
    const want = ['照定好的时间去', '前一晚：证件、文具先放进包里，别熬夜'];
    for (const [p, tier] of [[{ member: true, judged: j }, '照常去'], [{ previewTier: '凶' }, '照常去'], [{}, '照常去'], [{ previewTier: '次吉' }, '次吉']] as const) { cards.length = 0; open(p); const x = await image(); expect([x.tier, x.lines]).toEqual([tier, want]); if (tier === '照常去') expect(x.qr).not.toMatch(/[?&#](v|h|hs)=/); /* 扫开也不会又看到「另挑日子」 */ cleanup(); }
    cards.length = 0; localStorage.setItem('huangli.picked.v1', '{"kaoshi":"2027-01-05"}'); open({ previewTier: '凶' });
    const set = await image(); expect(set).toMatchObject({ tier: '已定', lines: want });
    expect(cardSaid(set)).toBe(`考试，2027年1月5日。已定。${want.join('。')}`); // 读屏念的和图上同一份
    expect(cardSaid({ ...set, tier: '照常去' })).toContain('。照常去。照定好的时间去。');
  });
});
