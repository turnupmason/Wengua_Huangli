/**
 * 首页「为什么」「出处」引的那几句，点过去要在书里找得到（r26i-1）：把《宿曜经》两卷七曜、各宿、三九各位的原话，
 * 和《协纪辨方书》月表里那几件小事各在哪几天，一行一条接在白话讲解对应那一节的末尾。只照 docs/sources/data 的录入排，不改字（繁体转简体）。
 * 重生成：npx vite-node scripts/build-yuanwen.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { XIEJI_SMALL } from '../src/domain/dayTip';
import { toJian } from '../src/domain/jianti';

const data = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}.json`, 'utf8'));
const J = (x: unknown) => toJian([x].flat().filter(Boolean).join('、')).replace(/昇/g, '升');
const say = (yi: unknown, ji: unknown) => [J(yi) && `宜${J(yi)}`, J(ji) && `忌${J(ji)}`].filter(Boolean).join('；');
/** 接在这一节末尾；已经有的先换掉。 */
function put(file: string, head: string, lead: string, rows: string[]) {
  const p = `../../docs/dianji/${file}`, L = readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const at = L.findIndex((l) => l.replace(/^#+\s*/, '') === head && l.startsWith('#'));
  if (at < 0) throw Error(`${file} 没有这一节：${head}`);
  let end = L.findIndex((l, i) => i > at && l.startsWith('#')); if (end < 0) end = L.length;
  const old = L.findIndex((l, i) => i > at && i < end && l === lead), keep = L.slice(at, old < 0 ? end : old);
  while (!keep.at(-1)) keep.pop();
  writeFileSync(p, [...L.slice(0, at), ...keep, '', lead, '', ...rows.map((r) => `- ${r}`), '', ...L.slice(end)].join('\n'));
}

const T = data('B056-tables'), Y = T.qiyao_P12_P14_P27_P30, S = T.sanjiu_P11_P12_P26_P27, X = data('B056-27xiu').xiu as Record<string, string & string[]>[], Q = data('B056-qilei'), bi = T.xingdong_jinbi_P26.jinbi as Record<string, string>;
const VOL = [['卷上', 'juanshang'], ['卷下', 'juanxia']] as const;
put('B056.md', '各曜当值日的宜忌', '两卷的原话，一行一条：', (Y.order as string[]).flatMap((d, i) => VOL.map(([v, k]) => ((y) => `${v}星期${'日一二三四五六'[i]}（${d}曜）：${say(y.yi, y.ji)}。`)(Y[k === 'juanshang' ? 'juanshang_P12_P14' : 'juanxia_P27_P30'][d]))));
put('B056.md', '各宿当值日宜做什么、忌做什么', '两卷的原话，一行一条（后半句是它那一类七八个宿通用的）：', X.flatMap((x) => VOL.flatMap(([v, k]) => {
  const lei = Object.entries(Q[k === 'juanshang' ? 'juanshang_P11_P12' : 'juanxia_P25_P26'] as Record<string, Record<string, string>>).find(([, l]) => l.xiu?.includes(x.xiu));
  const own = say(x[`${k}_yi`], x[`${k}_ji`]), all = lei && say(lei[1].yi, lei[1].ji), no = k === 'juanxia' ? bi[x.xiu] : '';
  return own || all || no ? [`${v}${J(x.xiu)}宿当值：${[own, no && J(no), all && `属${J(lei![0])}一类，${all}`].filter(Boolean).join('。')}。`] : [];
})));
const POS = '命業胎榮衰安危成壞友親';
put('B056.md', '第三步：看今天落在哪一位', '两卷的原话，一行一条：', [...POS].flatMap((p) => VOL.map(([v, k]) => {
  const t = S[k === 'juanshang' ? 'zhiri_juanshang_P12' : 'zhiri_juanxia_P27'] as Record<string, string>;
  const xs = Object.entries(t).filter(([n]) => n.length < 4 && !/[又優]/.test(n) && n.includes(p)).map(([, x]) => J(x)), more = '命胎危壞'.includes(p) && t.又一說 ? [`又一说，${J(t.又一說)}`] : [];
  return xs.length + more.length ? `${v}「${J(p)}」位：${[...xs, ...more].join('。')}。` : '';
})).filter(Boolean));

const M = data('B007-yuebiao').months as Record<string, { 日: Record<string, { 宜: string[] }> }>, ZHI = '寅卯辰巳午未申酉戌亥子丑', CN = '正二三四五六七八九十';
put('B007.md', '卷二十至三十一：月表——每月六十日的现成答案', '几件平常小事，月表里各在哪几天（从当月那个节算起，不是农历初一）：', XIEJI_SMALL.flatMap(({ q }) => Object.keys(M).map((m) => {
  const ds = Object.entries(M[m].日).filter(([, x]) => x.宜.includes(q)).map(([d]) => d);
  return ds.length ? `${ZHI[Number(m) - 1]}月（${Number(m) > 10 ? ['十一', '十二'][Number(m) - 11] : CN[Number(m) - 1]}月）宜${q}：${ds.join('、')}日。` : '';
}).filter(Boolean)));
