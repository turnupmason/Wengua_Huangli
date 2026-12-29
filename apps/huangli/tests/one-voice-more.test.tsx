/** 「一处一个说法」总检查（D-0040 第四节）：和日子无关、照试用者原样走的两处对比。说明见 one-voice.test.tsx。 */
process.env.TZ = 'Asia/Shanghai';
import { setup } from './one-voice/kit';
import { CROSS } from './one-voice/cross';
import { FIRST, done, plan, report } from './one-voice/report';

beforeAll(setup);
const rules = CROSS.filter((r) => !r.screen && !r.daily);
afterAll(done(rules.length));
// 全套分几份跑时，只有第一份跑这些
it.runIf(FIRST).each(rules)('$id', async (r) => report(r, await r.run(plan)), 3_600_000);
