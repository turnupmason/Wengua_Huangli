// @vitest-environment node
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { docsFiles } from '../scripts/docsFiles';
import { eventMonth } from '../server/almanac';
import { buildIndex } from '../server/knowledge';
import { EVENT_GROUPS, PICK_COUNT, RATING_BOOKS, tierOf, type EventId } from '../src/domain/almanacShared';
import { ORIGINAL_BOOKS } from '../src/domain/dianji';
import { toFan } from '../src/domain/fanti';
import { HUANGLI_PRODUCTS } from '../src/domain/products';

/** App Store 商店页（docs/ios/APP_STORE.md）、配图（docs/ios/store-shots.cjs、e2e/ios-store/scenes.cjs）、发帖稿里写死的字数、例子、数字，都要和程序一致。 */
const read = (f: string) => readFileSync(resolve(__dirname, '../../..', f), 'utf8').replace(/\r\n/g, '\n');
const need = createRequire(import.meta.url);
const doc = read('docs/ios/APP_STORE.md'), posts = read('docs/site/LAUNCH_POSTS.md');
const field = (lang: string) => [...doc.split(`\n## ${lang}\n`)[1].split('\n## ')[0].matchAll(/### (.+)：(\d+) 字（上限 (\d+)）\n\n```text\n([\s\S]*?)\n```/g)].map(([, name, n, max, text]) => ({ name, n: +n, max: +max, text }));
const LANGS = ['简体中文', '繁體中文', 'English'];
type Shot = { raw: string; t: string[]; fan: string[]; tag?: string[] };
const { COPY, TAG } = need('../../../docs/ios/store-shots.cjs') as { COPY: Shot[]; TAG: Record<string, string[]> };
const day = (e: EventId, d: string) => eventMonth(d.slice(0, 7), e).days.find((x) => x.date === d)!;
const short = (xs: readonly string[]) => xs.map((x) => x.replace(/（.*）/, '')).sort();

it('三栏六项都在，字数写对、不超过苹果的上限', () => {
  for (const l of LANGS) {
    const f = field(l);
    expect(f.map((x) => [x.name, x.max]), l).toEqual([['名称', 30], ['副标题', 30], ['关键词', 100], ['推广文本', 170], ['描述', 4000], ['这一版的新东西', 4000]]);
    for (const x of f) { expect(x.text.length, `${l} ${x.name}`).toBe(x.n); expect(x.n).toBeLessThanOrEqual(x.max); }
    // 关键词不和名称、副标题重复，自己也不重复
    const keys = f[2].text.split(',');
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(`${f[0].text}${f[1].text}`.toLowerCase(), `${l} 关键词「${k}」重复`).not.toContain(k.toLowerCase());
  }
});

it('繁体是从简体转出来的，只有「設定」一处照 iPhone 繁体系统的叫法改', () => {
  const [jian, fan] = [field('简体中文'), field('繁體中文')];
  jian.forEach((x, i) => expect(fan[i].text).toBe(toFan(x.text).replace('iPhone「設置」', 'iPhone「設定」')));
  for (const c of COPY) {
    expect(c.fan).toEqual(c.t.map((x) => toFan(x)));
    for (const line of c.t) expect([...line.replace(/\d+ /, '')].length, line).toBeLessThanOrEqual(8);
  }
  for (const [a, b] of [...Object.values(TAG), ...COPY.flatMap((c) => (c.tag ? [c.tag] : []))]) expect(b).toBe(toFan(a));
  expect(COPY).toHaveLength(10); // 苹果每种尺寸最多十张
});

it('文案、发帖稿、配图里举的日子和程序算的一样', () => {
  const CASES: [EventId, string, string, string[], string[]][] = [
    ['banjia', '2027-04-17', '上吉', ['玉匣记', '协纪辨方书', '臞仙', '历学会通'], []],
    ['kaiye', '2027-04-17', '平', ['玉匣记', '协纪辨方书', '臞仙', '历学会通'], ['鳌头通书']],
    ['jisi', '2027-04-17', '凶', ['臞仙'], ['鳌头通书', '协纪辨方书']],
    ['banjia', '2027-04-20', '平', ['鳌头通书', '臞仙', '董公选择日要览'], ['玉匣记', '协纪辨方书']],
  ];
  for (const [e, d, tier, yes, no] of CASES) {
    const x = day(e, d);
    expect(tierOf(x), `${d} ${e}`).toBe(tier);
    expect(short(x.zonghe!.yes), `${d} ${e} 说宜`).toEqual([...yes].sort());
    expect(short(x.zonghe!.no).map((b) => (b === '玉匣记' && x.zonghe!.slot) || b).sort(), `${d} ${e} 说忌`).toEqual([...no].sort());
  }
  // 第 2 张：四月搬家两天上吉；第 3 张：这对新人六月订婚三天好日子
  const top = (days: ReturnType<typeof eventMonth>['days']) => days.filter((x) => tierOf(x) === '上吉').map((x) => x.date);
  expect(top(eventMonth('2027-04', 'banjia').days)).toEqual(['2027-04-02', '2027-04-17']);
  const { COUPLE, FAMILY, DAY, NOW } = need('../e2e/ios-store/scenes.cjs') as { COUPLE: { sets: { birth: string; nvBirth: string }[] }; FAMILY: { sets: { elders: { year: number }[] }[] }; DAY: string; NOW: string };
  const gz = (y: number) => '甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(y - 4) % 12];
  const g = gz(+COUPLE.sets[0].birth.slice(0, 4)), b = gz(+COUPLE.sets[0].nvBirth.slice(0, 4));
  expect(eventMonth('2027-06', 'dinghun', { groom: g[1], bride: b[1], groomGz: g, brideGz: b }).days.filter((x) => tierOf(x).endsWith('吉')).map((x) => x.date)).toEqual(['2027-06-05', '2027-06-16', '2027-06-28']);
  // 第 4 张：丙寅日冲属猴的爸爸；倒数 19 天和描述里写的一样
  expect(gz(FAMILY.sets[0].elders[0].year)[1]).toBe('申');
  expect(doc).toContain(`「搬家还有 ${(Date.parse(DAY) - Date.parse(NOW.slice(0, 10))) / 864e5} 天」`);
});

it('件数、书数、价钱、试用天数照程序；不写不该写的话', () => {
  const [monthly, yearly] = ['monthly', 'yearly'].map((k) => HUANGLI_PRODUCTS.find((x) => x.id.endsWith(k))!);
  const num = (s: string) => /\d+\.\d+/.exec(s)![0];
  for (const t of [field('简体中文')[4].text, posts]) for (const s of [`${PICK_COUNT} 件事`, `${num(monthly.price)} 美元 / 月`, `${num(yearly.price)} 美元 / 年`, `${yearly.trialDays} 天`]) expect(t).toContain(s);
  expect(field('English')[4].text).toContain(`US$${num(yearly.price)} per year`);
  expect(RATING_BOOKS).toHaveLength(8);
  expect(posts).toContain(`分 ${EVENT_GROUPS.length} 类`);
  const shown = [...LANGS.flatMap((l) => field(l).map((x) => x.text)), ...COPY.flatMap((c) => c.t)].join('\n');
  for (const w of ['运势', '運勢', '算命', '改运', '灵验', '保证', '第一名', '最准', '必定', '幸运', '底本', '规则集', '●', '◎', '□', '梅花']) expect(shown, w).not.toContain(w);
});

it('典籍部数、有原文的部数、推算项数照程序', async () => {
  const books = (await buildIndex(docsFiles)).index.fields.flatMap((f) => f.books), orig = books.filter((b) => ORIGINAL_BOOKS[b.id]).length;
  // iPhone 首版不列四部梦书（D-0047 第 269 条），商店文案照首版数；网页的帖子照全数
  const hid = /\? \[([^\]]+)\]/.exec(/HIDDEN_BOOKS.*/.exec(read('apps/huangli/src/domain/flags.ts'))![0])![1].match(/B\d+/g)!, app = books.filter((b) => !hid.includes(b.id));
  expect(hid.length).toBe(4);
  expect(field('简体中文')[4].text).toContain(`收了 ${app.length} 部书`);
  expect([...read('docs/ios/APP_STORE.md').matchAll(/(\d+) books(?: in the library|\))/g)].map((m) => +m[1])).toEqual([app.length, app.length]); // 英文描述、给审核员的说明
  expect(COPY.flatMap((c) => c.t)).toContain(`${app.length} 部书讲给你听`);
  expect(posts).toContain(`${books.length} 部典籍里 ${orig} 部有原文`);
  // iPhone 首版比网页少三项（小六壬、眼跳耳鸣占、解梦），文案写「十几样」；多到二十项要改字
  expect(field('简体中文')[4].text).toContain('十几样推算');
  const tools = +/TOOL_COUNT = (\d+) - HIDDEN_TOOLS/.exec(read('apps/huangli/src/ui/AccountSheet.tsx'))![1] - 3; // 这个数和推算页对不对，tests/round8-share 核
  expect(tools).toBeGreaterThan(10);
  expect(tools).toBeLessThan(20);
});
