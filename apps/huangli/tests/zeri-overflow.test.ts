import { expect, it } from 'vitest';
import { MONTH_TOPICS, monthPage, wedMonth, type WedYear } from '../server/zeriMonth';
import { legend } from '../server/zeri';
// 第三十轮盲审 m07、m16、m29：领证、结婚按月页的生肖格子，跨年的日期锁成一整块，手机上冲出格子被旁边盖住
it('生肖格子里「最近」「好日子要到」和日期分开，能折行', () => {
  const t = MONTH_TOPICS.find((x) => x.slug === 'lingzheng')!, wed: WedYear = {};
  for (const m of ['2027-09', '2027-10', '2027-11', '2027-12', '2028-01']) wed[`${m}c`] = wedMonth(m, true);
  const h = monthPage(t, '2027-10', '2027-01-02', wed).body, zoo = h.slice(h.indexOf('class="zoo"')).slice(0, 8000);
  expect(zoo).toContain('<span class="nw">最近</span><span class="nw">2028年</span>');
  expect(zoo).not.toMatch(/<span class="nw">(?:最近|好日子要到|到黄历|到\d)[^<]*\d月/);
});
it('「土王用事」那句解释能折行，不锁成一行', () => { expect(legend('土王用事')).toContain('<span class="say">「土王用事」'); });
it('「另有…」里长的日期窄屏能折行，顿号跟着前一天走', async () => {
  const { zeriPage } = await import('../server/zeri');
  const h = JSON.stringify(zeriPage('/huangli/zeri/titou', false, new Date('2027-01-02T04:00:00Z')));
  expect(h).toContain('.rows .wide .nw{display:inline-block;max-width:100%;white-space:normal}');
  expect(h).not.toMatch(/日(?:（[^）]*）)?<\/span>、/);
});
