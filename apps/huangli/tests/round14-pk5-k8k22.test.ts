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
    expect(body).toContain('本月另有周末好日子的，也给最近的一个');
  });
  it('不再写「师傅核对单」、旧名「出日课」、光秃秃的「推算」', () => {
    expect(body).not.toContain('师傅核对单');
    expect(body).not.toContain('出日课');
    expect(body).not.toMatch(/「推算」/);
    expect(body).toContain('在「选日子」顶上的「专项推算」里');
  });
  it('典籍页指去专项推算，和底栏入口同名', () => {
    const dj = readFileSync(resolve('src/ui/dianji/DianjiView.tsx'), 'utf8');
    expect(dj).toContain('请到「选日子」顶上的');
    expect(dj).not.toContain('请到<span className="nobr">「<a className="dj-inline" href="#/tuisuan">推算</a>」');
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
  it('有最近能办的：分享只给这一句，不带几年后的「最合的月份」', () => {
    expect(r.plan.soon.length).toBeGreaterThan(0);
    const w = hehunWhen(r.plan);
    expect(w).toHaveLength(1);
    expect(w[0]).toMatch(/^最近能办的：/);
    expect(w.join()).not.toMatch(/最理想|2032/);
  });
  it('最近能办的那几段选日子里都没有好日子时，给最合的月份并写明是哪本书', () => {
    const w = hehunWhen(r.plan, r.plan.soonSpan.map((s) => s.join('~')));
    expect(w).toHaveLength(1);
    expect(w[0].startsWith(`${HUN_BEST}（`)).toBe(true);
    expect(HUN_BEST).toContain('《八字合婚》');
  });
  it('页面与分享同一叫法，Tools 里不再有「按书最理想」', () => {
    const tools = readFileSync(resolve('src/ui/dianji/Tools.tsx'), 'utf8');
    expect(tools).not.toMatch(/<b>按书最理想|按书最理想：|「按书最理想」/);
  });
});
