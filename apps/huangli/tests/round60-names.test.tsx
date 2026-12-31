// @vitest-environment jsdom
/** 同一个动作全站一个叫法、一个样子（docs/ui/按钮叫法.md）；页脚几处一个说法。资料全是虚构的。 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { see, setup } from './one-voice/kit';

beforeAll(setup);

it('按钮上不出现换了名字的叫法', () => {
  const names = execFileSync(process.execPath, ['scripts/button-names.cjs'], { encoding: 'utf8' }).split('\n').slice(1).map((l) => l.split('\t')[0]).filter(Boolean);
  expect(names.length).toBeGreaterThan(400);
  const old = /^(存下|改过来|改好了|存上去|保存图片|撤销|移除|展开看说明|展开全部|换个日子|另挑一天)$|存成一张图|发给家里人|全部清掉|删去|查看全部|[放加]进(手机)?日历|放进手机日历|(?<!确认|^)删除(?!账号)/;
  expect(names.filter((n) => old.test(n) && !/^(删除账号|确认删除)$/.test(n))).toEqual([]);
});

it('页脚：App、按事看吉日、产品介绍页一句话、一个公司名、条款在隐私前头', () => {
  for (const f of ['src/ui/App.tsx', 'server/zeri.ts', '../../site/huangli/index.html']) {
    const s = readFileSync(f, 'utf8'), foot = s.slice(s.lastIndexOf('<footer'), s.lastIndexOf('</footer>'));
    expect(foot, f).toContain('传统民俗文化，仅供参考。'); expect(foot, f).toMatch(/© (?:2026 )?Wengua Labs LLC</);
    expect(foot.indexOf('>使用条款<'), f).toBeGreaterThan(0); expect(foot.indexOf('>隐私政策<'), f).toBeGreaterThan(foot.indexOf('>使用条款<'));
  }
});

it('提醒页定好的日子和「我的」同一排：换一天是按钮，去掉是淡字', async () => {
  const ls = { 'huangli.picked.v1': { banjia: ['2027-03-06'] }, 'huangli.picked.info.v1': { 'banjia|2027-03-06': { a: '2026-12-20' } } };
  for (const hash of ['#/tixing', '#/wode']) await see(hash, { ls, tag: hash, act: async () => {
    const all = [...document.querySelectorAll('button')], by = (t: string) => all.filter((b) => b.textContent!.replace(/[\u200b\u2060]/g, '') === t);
    expect(by('换一天').length, hash).toBeGreaterThan(0); expect(by('换一天').every((b) => !b.classList.contains('dj-inline')), hash).toBe(true);
    expect(by('去掉').length, hash).toBeGreaterThan(0);
  } });
}, 90000);

it('「可以办」大卡说过，依据里不再说一遍', async () => {
  const r = await see('#/pick?e=banjia&m=2027-03&d=2027-03-06', { member: true, tag: '依据' });
  expect(r.txt).toMatch(/\d 部(古?书)都?说可以/) /* 专门名单没列进这天的，第七轮起写「3 部书说可以，但……名单里没有这天」（y59f-2） */; expect(r.txt).not.toMatch(/(可考虑|可以办(，很好)?)[：，][^。]{0,12}部古?书/);
}, 90000);
