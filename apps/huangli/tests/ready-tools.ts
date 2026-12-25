/** 推算每一项各自成包（ToolRun.tsx）：测试一画就要有，用到推算的那几份先取好。放在 beforeAll，各份自己的 vi.mock 照样管用。 */
import { readFileSync } from 'node:fs';
import { beforeAll, expect } from 'vitest';

beforeAll(async () => {
  const f = expect.getState().testPath;
  if (f && /ui\/dianji\/(Tools|DianjiView|ToolPage|ToolRun)'/.test(readFileSync(f, 'utf8'))) await (await import('../src/ui/dianji/ToolRun')).readyTools();
});
