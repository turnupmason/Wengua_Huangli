// @vitest-environment jsdom
/** 盲审第四轮 典籍（v15m、v14f、v10f）：核实成立的几条。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DIMU from '../server/data/B064-dimujing.json';
import { dimuText } from '../server/today-explain';
import { DIANJI_GUIDES } from '../src/domain/dianji';
import DianjiBook from '../src/ui/dianji/DianjiBook';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const doc = (p: string) => readFileSync(resolve('../../docs', p), 'utf8');
const flat = (c: Element) => (c.textContent ?? '').replace(/[\s\u200b\u2060]/g, '');

it('《地母经》诗表和「古书论年」「今日」用的同一份，60 年逐字相同', () => {
  const rows = doc('dianji/B064.md').split('\n').map((l) => /^\| (..) \| \d{4}、\d{4} \| (.+?) \| (.+?) \|$/.exec(l)).flatMap((m) => (m ? [[m[1], m[2], m[3]]] : []));
  expect(rows).toHaveLength(60);
  // 标点：底本的逗号后面有的带空格
  const t = (s: string) => dimuText(s).replace(/\s/g, '');
  expect(rows).toEqual((DIMU.years as { gz: string; shi: string; bu: string }[]).map((y) => [y.gz, t(y.shi), t(y.bu)]));
});

it('判病人生死的几节，一开头就叫人先看医生', () => {
  for (const [p, h] of [['dianji/B082.md', '### 决病死生'], ['dianji/B079.md', '### 推支干得病吉凶'], ['dianji/B045.md', '### 捕盗与病'], ['knowledge/zeri/B079-下卷-合婚通天和天倪.md', '#### 推支干得病吉凶'], ['knowledge/xiangshu/B082-玉管照神局.md', '#### 〈決病死生〉']])
    expect(doc(p).split(`\n${h}`)[1].slice(0, 120), p).toContain('先看医生');
});

it('首页导读不指到桃花那一节', () => {
  expect(DIANJI_GUIDES.flatMap((g) => g.picks).filter((p) => p.section === '桃花')).toEqual([]);
});

describe('检索', () => {
  const hits = (q: string, n: number) => ({ q, total: n, offset: 0, hits: n ? [{ path: 'dianji/B082.md', title: '白话讲解', book: '《玉管照神局》', line: 9, heading: '行步', text: `书里的${q}` }] : [], books: n ? [{ id: 'B082', title: '《玉管照神局》', field: 'xiangshu', n }] : [], forms: [q] });
  const index = { docCount: 1, fields: [{ id: 'xiangshu', books: [{ id: 'B082', title: '《玉管照神局》', field: 'xiangshu', author: '', era: '', about: '相书', method: '', toc: [], docs: [{ path: 'dianji/B082.md', title: '白话讲解' }] }] }] };
  const open = (q: string, n = 1) => {
    const f = vi.fn(async () => new Response(JSON.stringify(hits(q, n)), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', f);
    return { f, c: render(<DianjiBook sub="search" ctx={{ ent: 'member', index } as never} q={new URLSearchParams({ q })} />).container };
  };
  it('抄来的文言原句直接去找；拿不准的先问，只说还没去找，不说没找到', async () => {
    const a = open('人生之适，亦如是矣'); await waitFor(() => expect(flat(a.c)).toContain('共1处')); cleanup();
    const b = open('人生之适'); expect(flat(b.c)).not.toContain('没找到'); if (flat(b.c).includes('我在查书')) { expect(flat(b.c)).toContain('还没去书里找「人生之适」'); expect(b.f).not.toHaveBeenCalled(); } cleanup();
    for (const q of ['生亦何欢，死亦何苦', '此生休矣，不复见也']) { const x = open(q); expect(flat(x.c), q).toMatch(/我在查书|急事报警|找人帮忙/); cleanup(); }
  });
  it('书里的原句找得到，不叫人挑日子；找不到的照旧给', async () => {
    const a = open('蚕丝白如雪'); await waitFor(() => expect(flat(a.c)).toContain('共1处')); expect(flat(a.c)).not.toContain('挑日子'); cleanup();
    const b = open('蚕丝白如霜', 0); await waitFor(() => expect(flat(b.c)).toContain('挑日子'));
  });
  it('搜病先说听医生的；相书的结果上写明不作定论', async () => {
    const { c } = open('病'); await waitFor(() => expect(flat(c)).toContain('共1处'));
    expect(flat(c)).toContain('身体上的事听医生的'); expect(flat(c)).toContain('不必当作对某个人的定论');
  });
});
