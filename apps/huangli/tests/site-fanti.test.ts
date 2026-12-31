/**
 * 官网介绍页 site/huangli/index.html 的简繁切换（第三轮 N-07、K）：页尾脚本内嵌一份只含本页用字的字表，
 * 由 App 的 toFan 生成。这里核对：本页每段文字用内嵌字表转出来，与 App 的 toFan 逐字相同。
 * 改了页面文字：MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts 重做字表。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { toFanFor } from '../src/domain/fanti';
const toFan = toFanFor(''); // 官网和择日专题页同一份字表；手机按钮叫法（「加入小工具」）只在 App 里换（盲审七 y40m-2）

const FILE = resolve('../../site/huangli/index.html');
const HAN = /[一-鿿]/;

/** 页面脚本会转的文字：<title>、body 里的文字节点（脚本除外）、alt／aria-label／data-l 属性。 */
function pageStrings(html: string): string[] {
  const title = html.match(/<title>([^<]*)<\/title>/)![1];
  const body = html.slice(html.indexOf('<body>')).replace(/<script>[\s\S]*?<\/script>/g, '');
  const texts = [...body.matchAll(/>([^<]+)</g)].map((m) => m[1]);
  const attrs = [...body.matchAll(/\s(?:alt|aria-label|data-l)="([^"]*)"/g)].map((m) => m[1]);
  return [title, ...texts, ...attrs].filter((s) => HAN.test(s));
}

/** 逐字（不看词）转，用来找出要按词转的地方。 */
const charwise = (s: string) => [...s].map((c) => toFan(c)).join('');

function build(strings: string[]) {
  const chars = new Map<string, string>();
  for (const s of strings) for (const c of s) if (HAN.test(c) && toFan(c) !== c) chars.set(c, toFan(c));
  // 词：逐字转与 toFan 不同的最短片段（2–6 字），已收的词不再套进更长的片段
  const words = new Map<string, string>();
  for (let len = 2; len <= 6; len++)
    for (const s of strings)
      for (let i = 0; i + len <= s.length; i++) {
        const sub = s.slice(i, i + len);
        if (!HAN.test(sub[0]) || [...words.keys()].some((w) => sub.includes(w))) continue;
        const to = strings.includes(sub) ? toFan(sub) : toFan(`、${sub}、`).slice(1, -1); // 「自定」单独一颗按钮才叫「自訂」，句子里照字转
        if (to !== charwise(sub)) words.set(sub, to);
      }
  return { J: [...chars.keys()].join(''), F: [...chars.values()].join(''), W: [...words].map(([a, b]) => `${a} ${b}`).join(' ') };
}

function pageToFan(html: string): (s: string) => string {
  const block = html.match(/\/\/ <fanti>([\s\S]*?)\/\/ <\/fanti>/)![1];
  return new Function(`${block}; return toFan;`)() as (s: string) => string;
}

describe('官网介绍页的繁体字表', () => {
  let html = readFileSync(FILE, 'utf8');
  if (process.env.MAKE_SITE_FANTI) {
    const { J, F, W } = build(pageStrings(html));
    html = html.replace(/var FJ = '[^']*';/, `var FJ = '${J}';`).replace(/var FF = '[^']*';/, `var FF = '${F}';`).replace(/var FW = '[^']*';/, `var FW = '${W}';`);
    writeFileSync(FILE, html);
  }

  it('本页每段文字的转法与 App 相同', () => {
    const fan = pageToFan(html);
    const strings = pageStrings(html);
    expect(strings.length).toBeGreaterThan(100);
    for (const s of strings) expect(fan(s), s).toBe(toFan(s));
  });

  it('一简对多繁按词：黄历、历法', () => {
    const fan = pageToFan(html);
    expect(fan('问卦•黄历')).toBe('問卦•黃曆');
    expect(fan('历法核对过')).toBe(toFan('历法核对过'));
  });
});
