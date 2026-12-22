/** 测试里的假网络：《梦林玄解》拆小的那几份（/api/knowledge/menglin?n=…），照真资料现拆。不是这个地址的给 undefined。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { packMenglin } from '../server/menglinPack';

let parts: Record<string, unknown> | undefined;
export function menglinRes(url: string): Response | undefined {
  const n = /\/api\/knowledge\/menglin\?n=(\w+)$/.exec(url)?.[1];
  if (!n) return undefined;
  parts ??= packMenglin(JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data/B102-menglin-jiemeng.json'), 'utf8')));
  return new Response(JSON.stringify(parts[n]), { status: 200, headers: { 'content-type': 'application/json' } });
}
