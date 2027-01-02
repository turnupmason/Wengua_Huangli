/**
 * 第七轮 fix14 pk5：K8 介绍页、App 内叫法与登录方式和 App 实际一致；K22 合婚分享不写读不懂的「按书最理想：2032 年」。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { phoneLoginReady } from '../src/services/accounts';
import { HUN_BEST, hehunWhen } from '../src/ui/dianji/Tools';

const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
const site = readFileSync(resolve('../../site/huangli/index.html'), 'utf8');
const body = site.slice(site.indexOf('<body'));

describe('K8 介绍页与 App 同一叫法（第七轮 x2 k9 x14 x11）', () => {
  it('免费栏照实写周末好日子（最好的那天就是周末、本月没有周末好日子时不另给）', () => {
    expect(body).not.toContain('和最近的周末好日子');
    expect(body).toContain('再给你最近一个周末的好日子');
  });
  it('不再写「师傅核对单」、旧名「出日课」、光秃秃的「推算」', () => {
    expect(body).not.toContain('师傅核对单');
    expect(body).not.toContain('出日课');
    expect(body).toContain('项「推算」');
  });
  it('典籍页指去推算，和底栏入口同名', () => {
    const dj = readFileSync(resolve('src/ui/dianji/DianjiView.tsx'), 'utf8');
    expect(dj).not.toContain('请到「选日子」顶上的');
    expect(dj).toContain('<span className="nobr">请到「<a className="dj-inline" href="#/tuisuan">推算</a>{squeeze(\'」。\')}'); // 续十六：相邻标点收半格
  });
  it('开发预览不自动显示手机号登录（和正式站、官网、条款一致）；密码一项写明给已设过密码的账号', async () => {
    expect(await phoneLoginReady()).toBe(false);
    const sheet = readFileSync(resolve('src/ui/AccountSheet.tsx'), 'utf8');
    expect(sheet).toContain('已设过密码的账号，用密码登录');
    expect(sheet).not.toMatch(/>用密码登录</);
  });
});

describe('K22 合婚分享的婚期一句（第七轮 k11）', () => {
  const r = hehun({ y: 1998, m: 5, d: 20 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-11');
  // 2026-12-16 创始人：婚期以选日子逐日等级为准，分享给具体日子；还没核对时才给书里的大利月并写明没核对
  it('核对到上吉、次吉：分享只给最近的三天', () => {
    const days = ['2027-03-02', '2027-05-10', '2027-06-16', '2027-09-01'].map((date) => ({ date, tier: '次吉' }));
    expect(hehunWhen(r.plan, { days, flat: [] })).toEqual(['最近宜婚的日子：2027年3月2日（周二，次吉）、5月10日（周一，次吉）、6月16日（周三，次吉）']);
  });
  it('三年里没有上吉、次吉：说清楚，给最近的「平」', () => {
    expect(hehunWhen(r.plan, { days: [], flat: [{ date: '2027-01-08', tier: '平' }] })).toEqual(['往后三年没有上吉、次吉的日子；最近「平」的日子：2027年1月8日（周五，平）']);
    expect(hehunWhen(r.plan, { days: [], flat: [] })).toEqual([]);
  });
  it('还没核对：给书里的大利月，说是按女方生肖的；节气月名、站内路径不发出去（r14h-7），没核对这件事页面上说', () => {
    const w = hehunWhen(r.plan);
    // 第八轮三 H1：有比大利月更早能办的月份时先列它，大利月那句接在后面
    expect(w.filter((x) => x.startsWith(`${HUN_BEST}：`))).toHaveLength(1);
    expect(w.every((x) => /^(最近能办的月份|按女方生肖的大利月)：/.test(x))).toBe(true);
    expect(w.join()).not.toMatch(/节气|辰月|核对|选日子/);
    expect(readFileSync(resolve('src/ui/dianji/tools/HehunTool.tsx'), 'utf8')).toContain('大利月只看女方生肖。具体哪天能办，到「选日子 › 婚嫁」看。');
  });
  it('页面与分享同一叫法，Tools 里不再有「按书最理想」', () => {
    const tools = readFileSync(resolve('src/ui/dianji/tools/HehunTool.tsx'), 'utf8');
    expect(tools).not.toMatch(/<b>按书最理想|按书最理想：|「按书最理想」/);
  });
});
