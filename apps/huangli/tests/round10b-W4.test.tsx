/** 第十轮复测 W 组：产品名写法全站扫、日课单的朝向与生日带到推算、更新记录八部书。 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GENGXIN } from '../server/gengxin';
import { ProView } from '../src/ui/ProView';
import { avoidFrom } from '../src/ui/dianji/tools/AnzaoTool';
import { lastBirth, lastShan } from '../src/ui/dianji/toolKit';

afterEach(() => { cleanup(); localStorage.clear(); });
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return f === 'node_modules' ? [] : statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css|html|json|webmanifest)$/.test(f) ? [p] : []; });

it('产品名只有「问卦•黄历」一种写法：U+2022，前后不空格（p31-N3）', () => {
  const files = ['src', 'server', 'worker', 'public', '../../site/huangli'].flatMap((d) => walk(resolve(d))).concat(resolve('index.html'));
  expect(files.length).toBeGreaterThan(100);
  let n = 0;
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    n += s.split('问卦•黄历').length - 1;
    expect(s.match(/问卦(?:\s*[·・‧∙●.．]\s*|\s+•\s*|\s*•\s+)黄历/g), f).toBeNull();
  }
  expect(n).toBeGreaterThan(20);
});

describe('日课单填过的带到推算（p17-10）', () => {
  const one = (o: object) => ({ id: 'T1', type: 'zhuangxiu', createdAt: '2026-12-22T00:00:00.000Z', office: '', master: '', client: '', home: true, couple: null, print: { client: true, couple: false }, from: '2027-02', months: 3, items: ['dongtu'], choices: {}, finals: [], shan: { shan: '子', jian: '' }, zhuBirth: '1990-05-12', ...o });
  const open = (o: object) => { localStorage.setItem('huangli.pro.v1', JSON.stringify([one(o)])); return render(<ProView query="c=T1" entitlement="free" onRetryEntitlement={() => {}} />); };
  it('替客户出的单、丧事的单不带；自家的单带朝向与生日', async () => {
    for (const o of [{ home: false }, { type: 'sangshi', items: ['chubin'] }]) { open(o); await new Promise((r) => setTimeout(r, 50)); expect(lastShan()).toBe(''); expect(lastBirth('me')).toBeUndefined(); cleanup(); }
    open({});
    await waitFor(() => expect(lastShan()).toBe('子'));
    expect(lastBirth('me')?.birth).toBe('1990-05-12');
  });
});

it('安灶「避开的日子」从单子上安灶那个月列起（p17-N3）', () => {
  expect(avoidFrom('2027', '2026-12-22', '2027-03-11')).toBe('2027-03-01');
  expect(avoidFrom('2027', '2027-03-05', '2027-03-11')).toBe('2027-03-05');
  expect(avoidFrom('2027', '2026-12-22', '')).toBe('2027-02-04'); // 年份按立春换（第三十批第 2 组）
  expect(avoidFrom('2026', '2026-12-22', '')).toBe('2026-12-22');
  expect(avoidFrom('2028', '2026-12-22', '2027-03-11')).toBe('2028-02-04');
});

it('更新记录写明七部加到八部（p33-N3）', () => expect(GENGXIN.find((g) => g.date === '2026-12-13')!.items[0]).toContain('由七部增加到八部，加入《剋择讲义》'));
