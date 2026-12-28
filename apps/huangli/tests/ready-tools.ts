/** 推算每一项各自成包（ToolRun.tsx）：测试一画就要有，用到推算的那几份先取好。放在 beforeAll，各份自己的 vi.mock 照样管用。 */
import { readFileSync } from 'node:fs';
import { beforeAll, expect } from 'vitest';

beforeAll(async () => {
  const f = expect.getState().testPath;
  const t = f ? readFileSync(f, 'utf8') : '';
  if (/ui\/(ProView|ProHome)'/.test(t)) await (await import('../src/ui/ProHome')).readySheet();
  if (/ui\/dianji\//.test(t) && !/round40-8-late/.test(f!)) await (await import('../src/ui/dianji/ToolRun')).readyTools(), await (await import('../src/ui/dianji/DianjiView')).readyBook();
  // 首屏后到的那几块（shell.tsx late、pickRules、求助认词、繁体字表）：测试里先取齐，画出来的就是最后的样子。没取到时什么样，tests/first-load.test.tsx 另测
  if (/\.\.\/src\/(ui|services|domain)\//.test(t) && !/first-load|startup-/.test(f!) && /ui\/(App|TodayView|PickView|AlmanacLeaf|DayDetail|common|PickedDays|JiaCard|MineView|DateBox)'/.test(t)) await readyFirst();
});

async function readyFirst() {
  const [{ readyOwn }, { loadAsk }, { loadRules, loadOwn }] = await Promise.all([import('../src/services/startup'), import('../src/domain/askLate'), import('../src/ui/pickRules')]);
  await Promise.all([import('../src/domain/fieldHelp'), import('../src/domain/fanti'), import('../src/ui/CrisisHelp'), import('../src/ui/todayLate'), loadAsk(), loadRules(), loadOwn()]);
  await readyOwn();
}
