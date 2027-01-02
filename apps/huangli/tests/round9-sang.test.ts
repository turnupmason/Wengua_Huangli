// 第九轮（w6、v15、w10、x1、x9、z15、v10 等 13 人）：丧事日课成服按成服吉日表挑，12 月一天都没有，排到三七；出殡被它拖到五七。
// 改成：成服照礼从过世后第三天起列（不拿等级当门槛，等级照写），出殡、安葬照旧按日子先后跟在后面。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { eventMonth } from '../server/almanac';
import { afterBound, candBound, chengfuSpan, CHENGFU_LI, finalize, nearOrder, newCommission, orderWarnings, type Commission } from '../src/domain/pro';
import { isGood, noHourDay, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { zuoqi } from '../src/domain/zuoqi';

const TODAY = '2026-12-19';
const DEATH = '2026-12-18';
// 1.43.0 换例（原过世 12-18、今天 12-19）：12 月中下旬没有能安葬的日子了
const DEATH1 = '2027-01-12', TODAY1 = '2027-01-13';
const cache = new Map<EventId, AlmanacJudgedData[]>();
const daysOf = (ev: EventId) => cache.get(ev) ?? cache.set(ev, ['2027-01', '2027-02'].flatMap((m) => eventMonth(m, ev).days)).get(ev)!;

/** 照日课单（ProView ItemCard）的排法：成服按 chengfuSpan 列第一张；出殡、安葬按丧事 nearOrder、前一件定的日子为下限，取第一张定下。 */
function plan(home: boolean, death?: string): Commission {
  const c: Commission = { ...newCommission('sangshi', '2027-01', new Date(`${TODAY1}T08:30:00+08:00`)), ...(death ? { death } : {}), ...(home ? { home: true } : { office: '某某堂', master: '某师傅' }) };
  const dateOf = (id: string) => c.choices[id]?.date;
  const li = chengfuSpan(c, 'chengfu', TODAY1)!;
  const cf = daysOf('chengfu').filter((d) => d.date >= li.from && d.date <= li.to);
  expect(cf.length).toBe(5);
  c.choices.chengfu = { date: cf[0].date };
  for (const id of ['chubin', 'anzang'] as const) {
    const b = candBound(c, id, dateOf);
    const g = nearOrder(daysOf(id).filter((d) => d.date >= TODAY1 && isGood(d) && !noHourDay(d) && afterBound(d.date, b)), true, true, TODAY1);
    c.choices[id] = { date: g[0].date };
  }
  return c;
}

describe('丧事日课：成服照礼排，出殡、安葬不被拖后（过世 2027-01-12，今天 1-13）', () => {
  for (const home of [true, false])
    it(home ? '家用版' : '专业版', () => {
      const c = plan(home, DEATH1);
      const [cf, cb, az] = ['chengfu', 'chubin', 'anzang'].map((id) => c.choices[id]!.date!);
      const touqi = zuoqi(DEATH1)[0].date; // 头七
      expect(touqi).toBe('2027-01-18');
      expect(cf).toBe('2027-01-14'); // 过世后第三天（过世当天算第一天）
      expect(cb >= cf).toBe(true);
      expect(cb.slice(0, 7)).toBe('2027-01');
      expect(cb <= touqi).toBe(true); // 改前（过世 12-18 那例）出殡 1/9（五七）
      expect(az >= cb && az.slice(0, 7) === '2027-01').toBe(true);
      expect(orderWarnings('sangshi', (id) => c.choices[id]?.date, home)).toEqual([]);
      // 定稿：成服那天按吉日表不是吉日的，单子上写照礼，不印「另有不宜」
      const j = (id: string, date: string) => daysOf(id as EventId).find((d) => d.date === date) ?? null;
      const f = finalize(c, j, new Date(`${TODAY1}T09:00:00+08:00`)).finals[0];
      const it0 = f.items.find((x) => x.itemId === 'chengfu')!;
      expect(isGood(j('chengfu', cf)!)).toBe(false);
      expect(it0.clientReasons).toEqual([CHENGFU_LI]);
      expect(it0.buyi).toBeUndefined();
      expect(it0.dateSource).toBe('规则候选');
    });

  it('第三天已过、没填过世的日子：从今天起列', () => {
    expect(chengfuSpan({ type: 'sangshi', death: '2026-12-06' }, 'chengfu', TODAY)).toEqual({ from: TODAY, to: '2026-12-23', third: '2026-12-08' });
    expect(chengfuSpan({ type: 'sangshi' }, 'chengfu', TODAY)).toEqual({ from: TODAY, to: '2026-12-23' });
    expect(chengfuSpan({ type: 'sangshi', death: DEATH }, 'chubin', TODAY)).toBeNull();
    expect(chengfuSpan({ type: 'zaozang', death: DEATH }, 'chengfu', TODAY)).toBeNull();
  });

  it('日课单候选用 chengfuSpan（等级不当门槛），不挑「最近能用」', () => {
    const src = readFileSync('src/ui/ProView.tsx', 'utf8');
    expect(src).toContain('const good0 = li ? pool.filter((d) => d.date >= li.from && d.date <= li.to) :');
    expect(src).toContain('if (li) return { best: [], worst: [], behind: [] };');
  });

  it('x20、v10：带入「我家」或家用版新建时，「选日子」丧事页填过的过世的人生日、坟坐山一起带（已填的不覆盖；专业版给按钮）', () => {
    const src = readFileSync('src/ui/ProView.tsx', 'utf8');
    expect(src).toContain("hasWang(x) && !x.wangBirth && pickWang ? { wangBirth: pickWang, wangTime: undefined, wangRole: '亡者' as const }");
    expect(src).toContain("hasFen(x) && !fenOf(x)?.shan && pickFen ? { fen: { shan: pickFen, jian: SHAN_JIAN[pickFen] ? ZHENG_XIANG : '' } }"); // 第九轮 J9：四维山默认不兼（正向）
    expect(src).toContain("fromPick.wangBirth ? {} : { wangBirth: wb, wangTime: wt, wangRole: '主祭' as const }");
    expect(src).toContain("...fromPick, ...who,");
    // 第九轮 J9（z8-A1、z9-B2）：丧事家用版默认带入「我家」当前一套（带入时连「选日子」填的一起带，jiaPatch 里 ...fromPick）；「我家」没有能带的仍只带「选日子」填的
    expect(src).toContain("else if (c.type === 'sangshi' && Object.keys(pickOf(c)).length) set({ ...pickOf(c), jiaAuto: 'pick' });");
    expect(src).toContain('...fromPick, ...who');
    expect(src).toContain("(!c.wangBirth || (c.wangRole === '主祭' && c.wangBirth !== pickWang)) && pickWang");
  });
});
