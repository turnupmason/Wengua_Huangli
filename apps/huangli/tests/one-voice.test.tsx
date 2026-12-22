/**
 * 「一处一个说法」总检查（D-0040 第四节），逐日比两处的。
 * 和日子无关的两处在 one-voice-more.test.tsx，同一屏里的在 one-voice-screen.test.tsx（分三个文件是为了一起跑）。
 * 把真的 App、网页、分享、订阅都打开，取屏上的字比：同一天同一件事，几处说的等级、怎么办、几点好、避开几点要一样。
 * - 日常：npx vitest run tests/one-voice（抽样）
 * - 全套：node tests/one-voice/full.mjs（往后 60 天 × 17 件事 × 三种「我家」× 免费会员，分 60 块，可只跑几块）
 * 报错写明哪天、哪件事、哪两处、各说了什么。带「已知·归 X 组」的照样算不合格；修好一条就把 one-voice/known.ts 里那条去掉。
 */
process.env.TZ = 'Asia/Shanghai';
import { setup } from './one-voice/kit';
import { CROSS } from './one-voice/cross';
import { done, plan, report } from './one-voice/report';

beforeAll(setup);
const rules = CROSS.filter((r) => r.daily);
afterAll(done(rules.length));
it.each(rules)('$id', async (r) => report(r, await r.run(plan)), 3_600_000);
