import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { eventMonth, leafOf } from '../server/almanac';
import { PICK_COUNT, tierOf } from '../src/domain/almanacShared';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');

it('黄历官网的事项总数、示例链接及票数与选日结果一致', () => {
  expect(page).toContain('八部择日古书一起看');
  // 表里八部书都列出：第八部《剋择讲义》一行只复核、不计票；2027-04-17 只有天贼日的提醒，和逐日结论一致（第十轮换的示例日）
  expect(page).toContain('最后一行《剋择讲义》不计票，只复核忌日。');
  expect(page).toContain('<tr class="review"><th scope="row">剋择讲义<small>复核，不计票</small></th><td aria-describedby="review-note">提醒†</td><td>—</td><td aria-describedby="review-note">提醒†</td></tr>');
  expect(page).toContain(`选日子里共 ${PICK_COUNT} 件事`);
  for (const [event, yes, no] of [['banjia', 3, 0], ['chuxing', 3, 0], ['kaiye', 3, 1]] as const) {
    const day = eventMonth('2027-04', event).days[16];
    const link = `e=${event}&amp;m=2027-04&amp;d=${day.date}`;
    const card = page.split('<div class="verdict"').find(block => block.split('</div>')[0].includes(link));
    expect(card?.split('</div>')[0]).toContain(`<b>${tierOf(day)}</b>`);
    expect(day.zonghe?.yes).toHaveLength(yes);
    expect(day.zonghe?.no).toHaveLength(no);
    // 天贼日：搬家、开业《剋择讲义》只提醒；出行按古书降一等
    expect(/天贼[^|]*只提醒/.test(day.cautions.join('|'))).toBe(event !== 'chuxing');
    expect(day.zonghe?.why.join('；').includes('这天是天贼日，出远门古书说忌，降一等')).toBe(event === 'chuxing');
    // 示例日不能带「俗忌」「不宜」一类保留意见（第十轮 p02-7、p11-12）
    expect(day.cautions.join('；')).not.toMatch(/俗忌|不宜/);
  }
});

it('婚嫁示例取综合等级，避免误用单书结论', () => {
  const day = eventMonth('2027-09', 'jiaqu', { bride: '巳', groom: '辰' }).days[10];
  expect(page).toContain(`datetime="${day.date}"`);
  expect(day.zonghe?.yes).toHaveLength(6);
  expect(day.zonghe?.no).toHaveLength(0);
  expect(tierOf(day)).toBe('上吉');
  expect(page).toContain('新娘属蛇、新郎属龙。六部书都说宜，没有书说忌，是上吉。');
});

it('「今日吉凶」示例的宜忌与当天撕页一致（1.37.0 起宜只列上吉、次吉）', () => {
  const leaf = leafOf('2026-12-24');
  const m = /<time datetime="2026-12-24">[^<]*<\/time>\s*<p>黄道吉日。宜([^，]+)，忌([^。]+)。<\/p>/.exec(page);
  expect(m).not.toBeNull();
  for (const x of m![1].split('、')) expect(leaf.yi).toContain(x);
  for (const x of m![2].split('、')) expect(leaf.ji).toContain(x);
});
