/** 「一处一个说法」总检查（D-0040 第四节）：同一屏不打架、不拿坏消息卖会员。说明见 one-voice.test.tsx。 */
process.env.TZ = 'Asia/Shanghai';
import { setup } from './one-voice/kit';
import { PAGE, type Scene } from './one-voice/rules';
import { CROSS } from './one-voice/cross';
import { scenes } from './one-voice/scenes';
import { FIRST, FULL, done, plan, report } from './one-voice/report';

let all: Scene[] = [];
beforeAll(async () => { await setup(); /* 不等它，「今日」和定日卡互相等着，屏一张也开不出来 */ all = await scenes(plan, FULL, FIRST); }, 3_600_000);
const cross = CROSS.filter((r) => r.screen);
afterAll(done(PAGE.length + cross.length));
it.each(PAGE)('$id', (r) => report(r, all.filter((s) => !r.on || r.on.includes(s.kind)).flatMap((s) => r.test(s.p, s))));
it.each(cross)('$id', async (r) => report(r, await r.run(plan)), 3_600_000);
