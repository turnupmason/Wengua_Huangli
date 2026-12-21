/**
 * 第六轮回归后（第二轮）分享组：regress6 区域 E 不过的 E-10、E-11、E-15、第五轮 E-31，rE「新发现」7 条，u2「下载被拦仍说已保存」。
 * 一个说法全站一种：断言同一句不说两遍、互斥的两种说法不同时出现、分享文字不露代码残留。
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { basisOf, eventMonth } from '../server/almanac';
import { isGood, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { bestWhy, rankMonth } from '../src/domain/rank';
import { ALL_SEVEN, plainBooks, plainLead, plainVotes, plainZonghe } from '../src/domain/plain';
import { detailCautions, dayShareLines, hourHeed, heedFromCodes, noHourSay, shareText, type DayShareOpts } from '../src/domain/share';
import { sealOf, shareImageContent, showPreview } from '../src/domain/shareImage';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { SharePreview } from '../src/ui/ShareButtons';
import { byText } from './textMatch';

const MONTHS = new Map<string, AlmanacJudgedData[]>();
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => {
  const k = `${d.slice(0, 7)}|${ev}|${JSON.stringify(couple ?? '')}|${JSON.stringify(zhu ?? '')}`;
  if (!MONTHS.has(k)) MONTHS.set(k, eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]);
  return MONTHS.get(k)!.find((x) => x.date === d)!;
};
const opts = (ev: EventId, d: string, zhu?: Zhu, extra: Partial<Omit<DayShareOpts, 'judged'>> = {}) => ({ date: d, eventLabel: ev, judged: day(ev, d, undefined, zhu), hours: basisOf(d, ev, undefined, zhu).hours, ev, shan: zhu?.shan, ...extra });
const count = (t: string, s: string) => t.split(s).length - 1;
const LEAK = /\$|undefined|NaN|\[object|[{}]/;

describe('E-15：书数说法全站一种「都说可以」', () => {
  it('列表、详情结论块、最吉卡、分享、印章小字都不出「都赞成」', () => {
    expect(ALL_SEVEN).toBe('说到的 6 部古书都说可以');
    expect(plainBooks({ yes: ['a'], no: [] }, '上吉')).toBe('古书说可以') // 2026-12-17 创始人：不报「只有一部书」;
    expect(plainLead({ yes: ['a', 'b', 'c', 'd', 'e', 'f'], no: [] }, '上吉', { bad: 2 })).toBe('很好，可以办，说到的 6 部古书都说可以；只是有几条小讲究不太好');
    expect(plainVotes({ yes: ['a', 'b', 'c'], no: [] })).toBe('说到的 3 部古书都说可以');
    const days = eventMonth('2026-12', 'kaiye', undefined, { gz: '壬戌', nv: '甲子', shan: '子' }).days as AlmanacJudgedData[];
    for (const d of days.filter(isGood)) {
      const all = [plainLead(d.zonghe!, d.zonghe!.tier, { bad: 2 }), plainBooks(d.zonghe!, d.zonghe!.tier), bestWhy(d), shareText({ date: d.date, eventLabel: '开业开张', judged: d }), sealOf(d.zonghe!.tier, true).sub].join('\n');
      expect(all, d.date).not.toMatch(/都赞成|它赞成/);
    }
  });
});

describe('新发现 7：「黄道吉日」从源头改说「黄道日」（最吉卡、落地页「为什么」、详情、分享、日课单同一句）', () => {
  it('plainZonghe、bestWhy 都不出「黄道吉日」', () => {
    // 1.34.0（D-0031）：2027-02 开业已没有好日子，换有好日子的 2027-03
    const days = eventMonth('2027-03', 'kaiye').days as AlmanacJudgedData[];
    const r = rankMonth(days.filter(isGood));
    for (const d of days.filter((x) => x.zonghe)) expect([...plainZonghe(d.zonghe!).lines, bestWhy(d)].join('\n'), d.date).not.toContain('黄道吉日');
    expect(r.best.length).toBeGreaterThan(0);
  });
});

describe('第五轮 E-31：「只有《X》说不宜」不说两遍', () => {
  const Y4: Zhu = { gz: '丙子' };
  for (const [ev, d] of [['kaoshi', '2026-12-16'], ['titou', '2026-12-18'], ['banjia', '2026-12-24'], ['titai', '2026-12-21'], ['anzang', '2027-01-06']] as [EventId, string][]) {
    it(`${ev} ${d}`, () => {
      const o = opts(ev, d, Y4, { grave: ev === 'anzang' });
      const t = shareText(o);
      const book = /只有(《[^》]+》)说不宜/.exec(t)?.[1];
      if (book) {
        expect(t).not.toContain('有 1 部古书说不宜（说可以的更多）');
        expect(count(t, book), t).toBeLessThanOrEqual(2); // 「只有《X》说不宜」一次，原因里最多再点一次名
        expect(count(t, '说不宜的原因'), t).toBeLessThanOrEqual(1);
      }
      // 落地页照短码仍写一句（链接里照带）
      const s = dayShareLines(o);
      if (o.judged.zonghe!.no.length && isGood(o.judged)) expect(s.heedCodes.split('.')).toContain(`n${o.judged.zonghe!.no.length}`);
      expect(t).not.toMatch(LEAK);
      expect(t).not.toMatch(/；；|：；|；\n/); // 空的一条不留下多余的分号
    });
  }
});

describe('新发现 1、2、3：安葬分享', () => {
  const W6: Zhu = { gz: '乙未', who: ['过世的人', '过世的人'], fen: '子' } as Zhu;
  const K23: Zhu = { gz: '丙申', who: ['过世的人', '过世的人'], fen: '午' } as Zhu;
  for (const [nm, z, jw] of [['w6 我们家', W6, '过世的人'], ['k23 一个人', K23, '过世的人']] as [string, Zhu, string][]) {
    it(`${nm}：坟的坐山不说成房子朝向、不说「和我家／我的配合：坟…」；不夹「填了过世的人的生日会自动算进去」`, () => {
      for (const d of ['2026-12-12', '2027-01-06']) {
        const t = shareText(opts('anzang', d, z, { grave: true, jiaWord: jw, owners: { [z.gz![0]]: '过世的人', [z.gz![1]]: '过世的人' } }));
        expect(t, d).not.toMatch(/房子朝向|和我家的配合|和我的配合|填了过世的人的生日|家里人/);
        expect(t, d).not.toMatch(LEAK);
      }
    });
  }
  it('详情：不写「填了过世的人的生日会自动算进去」这种操作说明（通读 C51）', () => {
    const j = day('anzang', '2026-12-12');
    expect(detailCautions(j, 'anzang', undefined, true).map((c) => c.text).join('')).not.toContain('填了过世的人的生日会自动算进去');
    expect(detailCautions(j, 'anzang').map((c) => c.text).join('')).not.toContain('填了过世的人的生日会自动算进去');
  });
});

describe('新发现 5：一个人用时不说「家里人」', () => {
  it('出行、理发、开业：fam=我', () => {
    const me: Zhu = { gz: '甲戌' };
    for (const [ev, d] of [['chuxing', '2026-12-18'], ['titou', '2026-12-18'], ['kaiye', '2026-12-18']] as [EventId, string][]) {
      const t = shareText(opts(ev, d, me, { single: true, jiaWord: '我', fam: '我', xph: ['和小美（属蛇）相刑'] }));
      expect(t, `${ev} ${d}`).not.toContain('家里人');
    }
  });
  it('店铺的时辰写「店门朝向」', () => {
    const hours = [{ zhi: '未', range: '13–15', verdict: '大吉', notes: ['刑破害注意：未时与「美甲店」的坐向（子山）相害（只提醒，不改等级）'] }] as never;
    const t = shareText({ ...opts('kaiye', '2026-12-18'), hours, fam: '我', shop: true });
    expect(t).not.toContain('相害'); // 第八轮 T1.4：分享只列时辰（原断言「未时和店门朝向相害」）
    expect(hourHeed(hours, undefined, undefined, { fam: '我', shop: true })).toBe('未时和店门朝向相害'); // 详情仍按店门朝向说
  });
});

describe('新发现 6：交节当天没有能用的时辰，一件事一种说法', () => {
  // 1.34.0（D-0031）：1/5 另有两条说忌的旧书讲究，平降成凶，印章不再说时辰；换同样交节、前后都没有能用时辰、仍是平的 2028-12-06
  it('动土 2028-12-06：升降一句、印章小字、要留意同一句，不说两遍', () => {
    const z: Zhu = { gz: '己巳', nv: '辛未', shan: '巽' };
    const o = opts('dongtu', '2028-12-06', z);
    const say = noHourSay(o.judged);
    if (!say) return; // 规则组改了等级、这天不再是「没有能用的时辰」时不适用
    const t = shareText(o);
    const img = shareImageContent({ ...o, eventLabel: '破土动工', judged: o.judged });
    expect(count(t, '没有能用的时辰'), t).toBe(1);
    expect(t).toContain(say);
    expect(sealOf(img.tier, img.flatDown, '', img).sub).toContain(say);
    expect(t).not.toMatch(say === '这天交节，前后都没有能用的时辰' ? /一般办的时段里没有能用的时辰/ : /这天交节，前后都没有/);
    // 落地页照短码写的那句也是同一说法
    for (const h of heedFromCodes(dayShareLines(o).heedCodes)) if (/没有能用的时辰/.test(h)) expect(h).toBe(say);
  });
});

// ---------------------------------------------------------------- 预览层（E-11 合婚等、u2）
describe('E-11、u2：全站分享图先出预览；下载不说「已保存」', () => {
  beforeEach(() => vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })));
  afterEach(() => vi.unstubAllGlobals());
  it('合婚、解梦这类直接调分享的，也先出预览', async () => {
    render(<SharePreview />);
    expect(await showPreview(new File(['x'], 'a.png', { type: 'image/png' }))).toBe('shown');
    expect(await screen.findByRole('dialog', { name: '分享图片预览' })).toBeTruthy();
  });
  it('点「保存图片」：交给浏览器下载，不说「已保存」；下载出错说「没能保存」，预览留着', async () => {
    render(<SharePreview />);
    showPreview(new File(['x'], 'a.png', { type: 'image/png' }));
    fireEvent.click(await screen.findByRole('button', { name: '保存图片' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/图片已存到「下载」里/));
    expect(document.body.textContent).not.toContain('已保存');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => { throw new Error('blocked'); }, revokeObjectURL: () => {} }));
    fireEvent.click(screen.getByRole('button', { name: '保存图片' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/没能保存/));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

// ---------------------------------------------------------------- 落地页（新发现 4）
const route = (r: Partial<PickRoute>): PickRoute => ({ event: 'anzang', month: '2026-12', date: '2026-12-12', bride: '', groom: '', ...r });
describe('新发现 4：丧事落地页的降等不说成「家里的情况」', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/verify') ? Promise.resolve(new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } })) : new Promise(() => {}))));
  });
  afterEach(() => (vi.unstubAllGlobals(), history.replaceState(null, '', '#/')));
  it('安葬 v=凶、v0=平', async () => {
    history.replaceState(null, '', '#/pick?e=anzang&m=2026-12&d=2026-12-12&v=%E5%87%B6&v0=%E5%B9%B3&s=abc');
    render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({})} onRoute={() => {}} />);
    // fix16 B2-05a、B2-06c：说降了几等；链接没带 fz（没选坐山）不说坟
    expect(await screen.findByText(byText(/，差了一些：不看过世的人的出生年时是「平」/))).toBeTruthy();
    expect(document.body.textContent).not.toContain('因为家里的情况');
  });
});
