import { transferableAbortController } from 'node:util';
/** 推算每一项各自成包（ToolRun.tsx）：测试一画就要有，用到推算的那几份先取好。放在 beforeAll，各份自己的 vi.mock 照样管用。 */
import { readFileSync } from 'node:fs';
import { beforeAll, expect } from 'vitest';

// 没有的那天（4月31号、2月30号），Node 当成下个月 1 号放过，iPhone 的 Safari 解不出来、一算就报错。测试里照 Safari 的来，才照得出这类整页打不开的错
const parse0 = Date.parse, gone = (s: unknown) => { const m = typeof s === 'string' && /^(\d{4})-(\d\d)-(\d\d)(?!\d)/.exec(s); return !!m && Number(m[3]) > new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate(); };
globalThis.Date = new Proxy(Date, { construct: (D, a, N) => Reflect.construct(D, a.length === 1 && gone(a[0]) ? [NaN] : a, N), get: (D, k) => (k === 'parse' ? (s: string) => (gone(s) ? NaN : parse0(s)) : Reflect.get(D, k)) });

// Node 26 的 Request 只认自己的 AbortSignal，jsdom 换上去的那个一传就报错；换回 Node 的
{ const c = transferableAbortController(); globalThis.AbortController = c.constructor as typeof AbortController; globalThis.AbortSignal = c.signal.constructor as typeof AbortSignal; }

beforeAll(async () => {
  const f = expect.getState().testPath;
  const t = f ? readFileSync(f, 'utf8') : '';
  if (/ui\/(ProView|ProHome)'/.test(t)) await (await import('../src/ui/ProHome')).readySheet();
  if (/ui\/App'/.test(t) && !/first-load|startup-/.test(f!)) await (await import('../src/ui/App')).SettingsMenu.preload();
  if (/ui\/PickView'/.test(t) && /alm-snap|[?&]v=/.test(t)) await (await import('../src/ui/PickView')).SnapCard.preload(); // 链接带着分享来的，页面自己也是等它取好才画（PickView ready）
  if (/ui\/dianji\//.test(t) && !/round40-8-late/.test(f!)) await (await import('../src/ui/dianji/ToolRun')).readyTools(), await (await import('../src/ui/dianji/DianjiView')).readyBook();
  // 首屏后到的那几块（shell.tsx late、pickRules、求助认词、繁体字表）：测试里先取齐，画出来的就是最后的样子。没取到时什么样，tests/first-load.test.tsx 另测
  if (/\.\.\/src\/(ui|services|domain)\//.test(t) && !/first-load|startup-/.test(f!) && /ui\/(App|TodayView|PickView|AlmanacLeaf|DayDetail|common|PickedDays|JiaCard|MineView|DateBox)'/.test(t)) await readyFirst();
});

async function readyFirst() {
  const [{ readyOwn }, { loadAsk }, { loadRules, loadOwn }] = await Promise.all([import('../src/services/startup'), import('../src/domain/askLate'), import('../src/ui/pickRules')]);
  await Promise.all([import('../src/domain/fieldHelp'), import('../src/domain/fanti'), import('../src/ui/CrisisHelp'), import('../src/ui/todayLate'), loadAsk(), loadRules(), loadOwn()]);
  await readyOwn();
}
