import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { answerTeaser, eventMonth, leafOf } from '../server/almanac';
import { PICK_COUNT, tierOf } from '../src/domain/almanacShared';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');

it('黄历官网的事项总数、示例链接及票数与选日结果一致', () => {
  expect(page).toContain('八部古书一起看');
  // 表里八部书都列出：第八部《剋择讲义》一行只复核、不计票
  expect(page).toContain('最后一行《剋择讲义》不计票，只复核忌日。');
  expect(page).toContain('<tr class="review"><th scope="row">剋择讲义<small>复核，不计票</small></th><td aria-describedby="review-note">可化解†</td><td aria-describedby="review-note">可化解†</td><td>—</td></tr>');
  expect([...page.matchAll(/(\d+) 件/g)].map((m) => Number(m[1])).filter((n) => n > 50)).toContain(PICK_COUNT);
  for (const m of page.matchAll(/(\d+) 件事/g)) expect(Number(m[1])).toBe(PICK_COUNT);
  for (const [event, yes, no] of [['banjia', 3, 0], ['kaiye', 3, 1], ['titou', 1, 1]] as const) {
    const day = eventMonth('2027-04', event).days[16];
    const link = `e=${event}&amp;m=2027-04&amp;d=${day.date}`;
    const card = page.split('<div class="verdict"').find(block => block.split('</div>')[0].includes(link));
    expect(card?.split('</div>')[0]).toContain(`<b>${tierOf(day)}</b>`);
    expect(day.zonghe?.yes).toHaveLength(yes);
    expect(day.zonghe?.no).toHaveLength(no);
    // 搬家、开业逢《剋择讲义》的小忌，都是可化解、不改等级的；搬家没有别的提醒
    const kz = day.cautions.filter((c) => c.startsWith('《剋择讲义》'));
    expect(kz.length > 0).toBe(event !== 'titou');
    expect(kz.every((c) => c.includes('等级不变'))).toBe(true);
    if (event === 'banjia') expect(day.cautions).toEqual(kz);
  }
});

it('婚嫁示例取综合等级，避免误用单书结论', () => {
  const day = eventMonth('2027-10', 'jiaqu', { bride: '巳', groom: '辰' }).days[16];
  expect(page).toContain(`datetime="${day.date}"`);
  expect(day.zonghe?.yes).toHaveLength(3);
  expect(day.zonghe?.no).toHaveLength(1);
  expect(tierOf(day)).toBe('平'); // 1.40.0（D-0035 F01 ③）：老讲究对婚嫁不叠加降等（1.34.0–1.39.0 是凶）
  expect(page).toContain('新娘属蛇、新郎属龙。三部书说宜、一部说忌，所以算一般（平）；另有几条老讲究说不宜，同样一般的日子里排在后面。');
});

it('「今日吉凶」示例的宜忌与当天撕页一致（1.37.0 起宜只列上吉、次吉）', () => {
  const leaf = leafOf('2026-12-24');
  const m = /<time datetime="2026-12-24">[^<]*<\/time>\s*<p>黄道吉日。宜([^，]+)，忌([^。]+)。<\/p>/.exec(page);
  expect(m).not.toBeNull();
  for (const x of m![1].split('、')) expect(leaf.yi).toContain(x);
  for (const x of m![2].split('、')) expect(leaf.ji).toContain(x);
});

/** 2026-12-22 首屏「你要办什么事」：点一件就取免费预告。这里核对每件事都在选日子里、能取到预告；结婚要新人生肖，只引去填。 */
it('首屏的六件事都能选；除结婚外，不填资料也取得到免费预告', () => {
  const asks = [...page.matchAll(/<a href="\/huangli\/app\/#\/pick\?e=(\w+)" data-e="(\w+)">/g)];
  expect(asks.map((m) => m[2])).toHaveLength(6);
  const now = new Date('2026-12-22T04:00:00Z');
  for (const [, href, e] of asks) {
    expect(href).toBe(e);
    const got = answerTeaser((k) => ({ m: '2027-01', e, from: '2026-12-22' })[k] ?? null, now);
    expect(got.status, e).toBe(e === 'jiaqu' ? 400 : 200);
  }
});

/** 「打开就是这个样子」第一、二张图的说明写死了日子，规则改了要重拍（docs/ios/store-shots.cjs）。 */
it('软件画面的说明和现行结论一致：2027 年 4 月搬家', () => {
  const days = eventMonth('2027-04', 'banjia').days;
  const on = (t: string) => days.filter((d) => tierOf(d) === t).map((d) => Number(d.date.slice(8)));
  expect(on('上吉')).toEqual([2, 17]);
  expect(on('平')).toEqual([5, 29]);
  expect(on('次吉')).toEqual([]);
  expect(days[28].zonghe?.yes).toHaveLength(2);
  expect(days[28].zonghe?.no).toHaveLength(1);
});
