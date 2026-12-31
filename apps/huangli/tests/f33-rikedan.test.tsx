// @vitest-environment jsdom
/** 日课单、开通卡逐屏看图后的改动（2026-12-25）：真的 App ＋ 真的服务器函数。不改任何一天的等级。资料均为虚构。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { listSay, sameFinal, type FinalVersion } from '../src/domain/pro';
import { linesOf, see, settle, setup, tap } from './one-voice/kit';

beforeAll(async () => { await setup(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });

const KEY = 'huangli.pro.v1';
const base = (type: string, items: string[], over: object = {}) => ({ id: '20261225-0001', type, createdAt: '2026-12-22T01:00:00.000Z', office: '某某堂', master: '某师傅', client: '甲先生（虚构）', couple: null, print: { client: true, couple: true }, from: '2026-12', months: 2, items, choices: {}, finals: [], ...over });
const open = (c: { id: string } & Record<string, unknown>, tag: string, member: boolean, ...acts: ((el: HTMLElement) => Promise<void>)[]) => see(`#/pro?c=${c.id}`, { member, ls: { [KEY]: [c] }, tag, act: async (el) => { for (const a of acts) await a(el); } });
const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
const saved = () => (JSON.parse(localStorage.getItem(KEY)!) as { finals: FinalVersion[] }[])[0].finals;
const SURE = async (el: HTMLElement) => { await settle(el); el.querySelector<HTMLInputElement>('.pro-sure input')?.click(); };
const RU = base('ruzhai', ['banjia'], { choices: { banjia: { date: '2026-12-24', hour: '未时（13–15 点，下午）' } } });

describe('定过稿再打开', () => {
  it('最上面能打开单子；资料和各件收成一行，带等级和时辰；点「改一下」才摊开', async () => {
    const p = await open(RU, '定稿', true, SURE, tap(/^定稿$/));
    expect(flat(p.el.querySelector('.pro-ready'))).toBe('已定稿（第 1 版）打开单子');
    expect(flat(p.el.querySelector('#pro-info'))).toContain('改资料');
    expect(p.el.querySelectorAll('.pro-form')).toHaveLength(0);
    expect(flat(p.el.querySelector('#pro-item-banjia'))).toMatch(/2026年12月24日（周四）(上吉|次吉|平).*未时（13–15 点，下午）/);
    const again = await open({ ...RU, finals: saved() }, '再改', true, tap(/^改一下$/));
    expect(again.el.querySelector('#pro-item-banjia .pro-form')).not.toBeNull();
  });
});

describe('定稿后还看得见先后反了', () => {
  it('入宅定在装修开工前：卡片上带等级、标「先后反了」；安床离婚期远不算反', async () => {
    const d = (date: string, hour: string) => ({ date, hour });
    const z = base('zhuangxiu', ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'], { months: 6, shan: { shan: '乾', jian: '' }, zhuBirth: '1988-02-04', nvBirth: '1990-11-20', choices: { dongtu: d('2027-01-14', '辰时'), anmen: d('2027-02-23', '酉时'), anzao: d('2027-03-06', '辰时'), banjia: d('2027-01-10', '辰时'), anchuang: d('2027-03-27', '午时') } });
    const p = await open(z, '反了定稿', true, SURE, tap(/^定稿$/));
    const card = (id: string) => flat(p.el.querySelector(`#pro-item-${id}`));
    expect(card('banjia')).toMatch(/2027年1月10日.*(吉|平|凶).*先后反了/);
    expect(card('dongtu')).toContain('2027年1月14日');
    expect(card('dongtu')).not.toContain('先后反了');
    const h = base('marriage', ['nacai', 'anchuang', 'jiaqu'], { from: '2027-01', months: 6, couple: { bride: '子', groom: '戌', groomGz: '戊戌', brideGz: '庚子' }, choices: { nacai: d('2026-12-30', '巳时'), anchuang: d('2027-01-14', '戌时'), jiaqu: { date: '2027-01-23' } } });
    const q = await open(h, '婚嫁定稿', true, SURE, tap(/^定稿$/));
    expect(flat(q.el.querySelector('#pro-item-anchuang'))).not.toContain('先后反了');
  });
});

describe('换了说法、排法，老稿不动', () => {
  it('名单那句只换一次；老稿（旧说法、没有排法记号）和今天新算的算同一版', async () => {
    const was = '这天（戊子日）在《玉匣记》「安床吉日」的名单里', now = '《玉匣记》「安床吉日」列了这天';
    expect([listSay(was), listSay(now), listSay('这天有天德合吉神')]).toEqual([now, now, '这天有天德合吉神']);
    const p = await open(RU, '定稿', true, SURE, tap(/^定稿$/)), v = saved()[0];
    expect(v.layout).toBe(2);
    const old = { ...v, layout: undefined, items: v.items.map((i) => ({ ...i, clientReasons: [was] })) };
    expect(sameFinal(old, { ...v, items: v.items.map((i) => ({ ...i, clientReasons: [now] })) })).toBe(true);
    expect(sameFinal(old, { ...v, items: v.items.map((i) => ({ ...i, clientReasons: ['另写的'] })) })).toBe(false);
    void p;
  });
  it('客人的单子：老稿照印原项目顺序，新定的不印；新的分行标「冲」', async () => {
    const c = base('zaozang', ['shuzao', 'anzang'], { months: 6, shan: { shan: '卯', jian: '' }, fen: { shan: '卯', jian: '' }, choices: { shuzao: { date: '2027-03-04', hour: '巳时' }, anzang: { date: '2027-02-23', hour: '午时' } } });
    const p = await open(c, '造葬', true, SURE, tap(/^定稿$/), tap(/^客户日课表$/)), v = saved()[0];
    const sheet = flat(p.el.querySelector('.print-sheet'));
    expect(sheet).not.toContain('原项目顺序');
    expect(p.el.querySelectorAll('.print-sheet .ps-k').length).toBeGreaterThanOrEqual(4);
    const old = await open({ ...c, finals: [{ ...v, layout: undefined }] }, '老稿', true, tap(/^客户日课表$/));
    expect(flat(old.el.querySelector('.print-sheet'))).toContain('按时间排列，原项目顺序为竖造、安葬');
    expect(old.el.querySelectorAll('.print-sheet .ps-k')).toHaveLength(0);
  });
});

describe('不在候选里的，不当推荐', () => {
  it('入宅定在安床以后：只写晚于哪件，推荐卡给的那天都在安床以前', async () => {
    const c = base('zhuangxiu', ['anzao', 'banjia', 'anchuang'], { shan: { shan: '乾', jian: '' }, zhuBirth: '1988-02-04', nvBirth: '1990-11-20', months: 6, choices: { anzao: { date: '2027-03-06' }, banjia: { date: '2027-04-17' } /* 安床后七天以内的算得过去（盲审六 x53m-2），这里取更晚的 */, anchuang: { date: '2027-03-27' } } });
    const p = await open(c, '入宅晚于安床', true, async (el) => { [...el.querySelectorAll<HTMLButtonElement>('.pro-stages .pro-summary button')].find((b) => /入宅/.test(b.textContent!))!.click(); }, tap(/^换一天$/));
    const card = p.el.querySelector('#pro-item-banjia')!;
    expect(flat(card.querySelector('.alm-rank'))).not.toContain('4月17日');
    expect(flat(card)).toContain('别的日子改过以后，这天晚于「安床」（3月27日）') /* 从候选里点的，不说自己定的（盲审四 v07m-6） */;
  });
});

it('宝宝日课没填生日：定稿处也写着要先填', async () => {
  const p = await open(base('baobao', ['manyue']), '没填生日', true);
  expect(flat(p.el.querySelector('.pro-problems'))).toContain('请先填写宝宝生日');
});

describe('免费走到定稿', () => {
  it('没有按不动的「定稿」：能点的开通键、两档价钱各一行、样单；整页只有这一处', async () => {
    const p = await open({ ...RU, choices: {} }, '免费', false), lock = p.el.querySelectorAll('.alm-lock');
    expect(lock).toHaveLength(1);
    expect(p.el.querySelector('.pro-final')).toBeNull();
    expect(linesOf(lock[0]).join('\n')).toContain('免费试 7 天，定稿打印');
    expect(lock[0].querySelectorAll('.alm-lock-price b')).toHaveLength(2);
    expect(lock[0].querySelector('.pro-sample img')).not.toBeNull();
    expect(flat(lock[0])).toMatch(/自动续费/);
  });
  it('丧事那张钮上不写「免费试」；能试的在价钱底下小字说清楚（iPhone 看图 F14）', async () => {
    const p = await open(base('sangshi', ['chubin'], { death: '2026-12-23' }), '丧事免费', false);
    expect(flat(p.el.querySelector('.alm-lock button'))).toBe('开通会员，定稿打印');
    expect(flat(p.el.querySelector('.alm-lock-price'))).toMatch(/先免费试 7 天，第 8 天起扣款并自动续费/);
  });
});

describe('免费版的日课单', () => {
  const after = async (jiaqu: object | undefined, tag: string) => {
    const c = base('marriage', ['nacai', 'anchuang', 'jiaqu'], { from: '2027-01', months: 6, couple: { bride: '子', groom: '戌', groomGz: '戊戌', brideGz: '庚子' }, choices: { nacai: { date: '2026-12-30', hour: '巳时' }, anchuang: { date: '2027-01-14', hour: '戌时' }, ...(jiaqu ? { jiaqu } : {}) } });
    return flat((await open(c, tag, false, settle)).el);
  };
  it('别的几件都定了，不再叫人「先把那件定下来」；还有没定的才叫', async () => {
    const all = await after({ date: '2027-01-23', hour: '' }, '免费都定了');
    expect(all).toContain('单看它最好的那天，次序会反');
    expect(all).not.toContain('先把那件定下来');
    const some = await after(undefined, '免费还有没定的');
    expect(some).not.toContain('单看它最好的那天');
    expect(some).toContain('先把那件定下来');
  });
});
