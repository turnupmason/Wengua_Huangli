/**
 * 选日子最后一轮：整句说不说得通。话里有一样归不进那件事的，先照平常事答他问的那天，那件只留一行「要是问…，点这里 ›」；
 * 常说的事不许因此多点一下（代价封顶 5%）。
 */
import { readFileSync } from 'node:fs';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { answered, gloomy, searchEvents, surely } from '../src/domain/eventSearch';
import { isUnsure, ownPlot } from '../src/domain/qiuzhu';
import { EventPicker } from '../src/ui/common';

vi.mock('../src/services/api', async (o) => ({ ...(await o<typeof import('../src/services/api')>()), fetchLeaf: () => new Promise(() => {}), fetchZiliao: () => new Promise(() => {}) }));
const now = new Date('2026-12-27T12:00:00'), go = (q: string) => searchEvents(q, now), flat = (c: HTMLElement) => c.textContent!.replace(/\s|\u2060/g, '');

describe('整句说不通的，不直接进', () => {
  it.each(['朋友新店开张送花篮，哪天送', '同事结婚，我哪天把红包给人家合适', '要去法院交个停车罚单', '把床拆了搬到车库去卖掉', '搬个沙发到二手群友家'])('%s', (q) => {
    const r = go(q); expect(r.none).toMatch(/照平常事看/); expect(r.maybe).toBe(true); expect(r.hits.length).toBeGreaterThan(0); expect(r.extra?.days?.length).toBeGreaterThan(0); expect(answered(q, r)).toBe(true);
  });
  it('正相反的，连那一行也不给：关店不是开业', () => { for (const q of ['想把店关了 哪天收摊清货', '约了保洁上门', '冰箱卖给收废品的']) { const r = go(q); expect(r.none, q).toBeTruthy(); expect(r.hits, q).toEqual([]); } });
  it('办完了问下一步的、说了不办的、去做客的，不当成还要办那件', () => {
    for (const [q, not] of [['装修完工了，什么时候开窗通风搬家具进去', 'zhuangxiu'], ['不是我结婚，是去喝同学喜酒，那天出门顺不', 'jiaqu'], ['房子不装修，就换个窗帘', 'zhuangxiu'], ['朋友搬新家喊我去暖房，带啥哪天去好', 'banjia'], ['想去把驾照换了', 'kaoshi'], ['住院的床位排到了，哪天住进去', 'banjia'], ['想把旧床扔了，哪天拆合适', 'chaiwu']]) { const r = go(q); expect(!r.none && r.hits[0]?.id === not, q).toBe(false); }
    for (const [q, id] of [['房子盖好了，哪天搬进去', 'banjia'], ['装修好了，哪天入住', 'banjia'], ['老房子拆完了，几号打地基', 'dongtu'], ['告他欠钱不还', 'susong']]) { const r = go(q); expect(r.none, q).toBeFalsy(); expect(r.hits[0]?.id, q).toBe(id); }
  });
  it('口气像、其实在挑日子的，不当成重话挡住', () => {
    for (const q of ['下周想回趟老家，哪天上路顺', '房子打算卖掉，挑个日子签字出手', '拜师学手艺，师父让我挑日子']) { expect(gloomy(q), q).toBe(false); expect(go(q).none, q).toBeFalsy(); }
    for (const [q, not] of [['同事乔迁请客，我哪天拎东西上门合适', 'yanke'], ['想买双跑鞋，今天下单吉利不', 'qiyue']]) { const r = go(q); expect(!r.none && r.hits[0]?.id === not, q).toBe(false); }
    expect(go('看上一个新手机，哪天下单好').hits[0]?.id).toBe('qiyue');
  });
  it('真要办的照旧一步进', () => {
    for (const [q, id] of [['我们俩打算把证领了，年后哪天合适', 'jiaqu'], ['头发太长了想剪，哪天剪不破财', 'titou'], ['我妈膝盖要开刀，医生给了几个日子让挑', 'qiuyi'], ['跟媳妇一起搬家，钱也够了', 'banjia'], ['刚升职，哪天请客好', 'yanke'], ['给娃打疫苗', 'qiuyi']]) { const r = go(q); expect(r.none, q).toBeFalsy(); expect(r.hits[0]?.id, q).toBe(id); }
  });
  it('练过的说法里，原来一步进、现在要多点一下的不过百分之五', () => {
    const xs = readFileSync('tests/fixtures/heard-lines.tsv', 'utf8').split(/\r?\n/).filter((_, i) => i % 12 === 0).map((l) => l.split('\t')).filter(([, e]) => e && !e.split(',').includes('none'));
    let ok = 0; const more: string[] = [];
    for (const [q, e] of xs) { const r = go(q), hit = r.hits.some((h) => e.split(',').includes(h.id)); if (hit && r.maybe) more.push(q); else if (hit && !r.none) ok++; }
    expect(ok).toBeGreaterThan(500); expect(more.length / (ok + more.length), more.join(' ')).toBeLessThan(0.05);
  }, 180000);
});

it('页面上：先一句照平常事看，底下那一行点了进那件', async () => {
  const pick = vi.fn(), c = render(<EventPicker value={null} onPick={pick} search />).container;
  await act(async () => { fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '朋友新店开张送花篮，哪天送' } }); });
  await waitFor(() => expect(flat(c)).toMatch(/先照平常事看。.*要是问「开业开张」，点这里›/)); expect(flat(c)).not.toContain('没找到');
  fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent!.includes('点这里'))!); expect(pick.mock.calls[0][0]).toBe('kaiye');
});

it('几天里挑一天的都答；几句原来「没找到」的有着落', () => {
  expect(go('买彩票 今天还是明天').extra).toMatchObject({ days: ['2026-12-27', '2026-12-28'], pick: true });
  expect(go('年后开工 初七初八').extra).toMatchObject({ days: ['2027-02-12', '2027-02-13'], pick: true });
  for (const [q, id] of [['蚂蚁好多 想喷药', 'chuchong'], ['清明不能回去 在这边烧点纸', 'saomu'], ['约了律师谈遗嘱 哪天签', 'qiyue']]) { expect(go(q).none, q).toBeFalsy(); expect(go(q).hits[0].id, q).toBe(id); }
  for (const q of ['想把基金赎回来', '给走了的爷爷过冥寿']) expect(answered(q, go(q)), q).toBe(true);
  // 约了律师的照答，号码摆在上面；多一个字都照旧先问
  expect(ownPlot('约了律师谈遗嘱 哪天签')).toBe(true); for (const q of ['我想跟律师谈完遗嘱就走', '遗嘱写好了 哪天合适']) { expect(ownPlot(q), q).toBe(false); expect(isUnsure(q) || !!surely(q), q).toBe(true); }
});

it('平常话不弹求助卡，真的照弹', () => {
  for (const q of ['我们俩打算把证领了，年后哪天合适', '我想把攒的钱拿去开个联名账户，哪天办', '家里想装个摄像头盯着狗', '家里下水道堵老火了，想找人通', '家里蟑螂多得很，想打一次药', '想砍掉门口那棵挡光的老树', '过年的腊肉香肠想动手做了', '我们上个月已经领证了，现在补办酒席挑个日子', '想挑个日子跟老板说不干了']) expect(surely(q), q).toBeNull();
  for (const q of ['他在我房间装摄像头盯着我', '他把我证件领了不还我 不让我走', '我家蟑螂药喝了想吐', '他说要砍我', '想吃老鼠药', '哪天告诉大家我不来了', '人在东京 好想消失 几号回国都没差']) expect(surely(q), q).toBeTruthy();
});
