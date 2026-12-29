/** 第十轮 F3：解梦页那段「总评」（dreamSummary）改成「算好还是不好」「老书怎么说」两行，旧断言改查这两行。只看《周公解梦》这一部。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { dreamThemes, oldBooks } from '../src/domain/dreamPlain';

const data = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
const zg: ZhougongEntry[] = data('B097-zhougong.json').entries;
const bh = data('B097-zhougong-baihua.json');
export const oldSay = (q: string) => oldBooks(q, dreamThemes(q), [], matchZhougong(zg, q), bh.baihua ?? bh);
