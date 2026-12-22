// @vitest-environment node
/**
 * 第十轮复测 D 组：典籍里不许有整理时写给自己的话（p26-2、p26-3）；检索书名排第一（p26-N2）；「每部书怎么说」落到对应的篇（p26-6）。
 * 全库扫描走接口（与 App 看到的同一份文字），扫到就红，报书、行、原句。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { docsFiles, docsRoot } from '../scripts/docsFiles';
import { handleKnowledgeRequest, resetKnowledgeIndex } from '../server/knowledge';
import { dropDraft, dropErrata } from '../src/domain/dianjiDraft';
import type { DianjiIndex, DianjiSearch } from '../src/domain/dianji';

const call = async (p: string) =>
  (await handleKnowledgeRequest(
    { method: 'GET', path: p.split('?')[0], params: new URLSearchParams(p.split('?')[1] ?? ''), authorization: 'Bearer x' },
    { files: docsFiles, supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
  )).body;

/** 每一类草稿话一条。放行的写在正则里（紧挨着的字），都是书里自己的话。 */
const DRAFT: [string, RegExp][] = [
  ['旧稿、分稿', /旧稿|舊稿|分稿|初稿|稿次|第一轮|非第[一二三]轮/],
  ['页面接续', /[续转接][下上][页頁叶葉段]|跨页|跨頁|续前页|前接上一|承上[页頁葉叶条]|[（(]承上/],
  ['左右叶、版心', /^#+ [LR]\b|[左右][叶葉](?!门)|[（(][左右][–-][左右]?[）)]|接下叶|版心|每页书口/],
  ['自检、核对', /自检(?!束)|互核|已核|未核|核定|核数|复算|覆核|逐格核|看图核|倍放大|已全格/],
  ['事实点', /事实点|事实要点|无原书事实|无吉凶裁决|无新原文|无改表|只补断句|只改标点|不改字/],
  ['文件与扫描', /PDF|文字层|docx|JSON|扫描|补扫|重扫|图像不清|SS\s*号|DX\s*号|数字图书馆|数字化|条码|CIP/i],
  ['页码行号', /[（(](?:前言|目录|序|书)\s*\d+[）)]|(?:[一-鿿]{2} \d{2,3}；){4}|\/\s*书\s*\d|§|¶|\\#\d|(?<![A-Za-z])p\.?\s?\d|[（，、]行\s\d{2,}(?!\d|\s*(?:又|度|日|格|年|周))/],
  ['悬空的「见」「据」', /[，；、。（(]\s*(?:详|又|另|参)?(?:见|据)\s*[）)】〕；。，]/],
  ['校字指引', /疑作疑|疑作即|疑字|疑误表|列疑误|见[^，。；|「」]{0,10}疑误|缺字图|误字括注|→\s*改作|正文已按|已逐条/],
  ['整理交代', /存疑|待核|待考|待查|本文件|未逐字录|不转录|逐字录(?!，)|只录四库|整理者|录入|照印录|照记，未改/],
  ['孤零零的标记', /^(?!#).*[（(](?:续完?|完|见|略|同条|续[，,；].{0,6})[）)](?=\s*(?:[：:|，。；]|$))|^\s*(?:[-*]\s*)?[）)。；，、：]+\s*$/],
  ['断句', /，，|。。|；；|：：|（）|「」|『』|（[，；、。]|[，；、：]）|，。|[，；：]\s+[，；。]|[＝=]\s*[；。、]|(?:^|[；。])\s*起为/],
  ['内部说法', /旧录|首轮|首輪|不入软件|知识库|数据文件|入库时|篇已记|\*\*新增\*\*|封底标记|扉页印|：复述|装订错入/],
  ['做产品的打算', /(?:^|流派[^。]*。)\s*可用：|只能提示|不进规则|不作规则|规则库|命中清单|黄历可用|资料可用|可做[「成规查提]|可直接[作编]|若上线|用户|对比卡|知识卡片|需方位功能|可能去向|择时功能|「问卦」/],
  ['日期', /2026-\d\d-\d\d(?!（| [甲乙丙丁戊己庚辛壬癸]| 黄历)/],
];
/** 书里原话或给读者的说明，逐条列；新增要写明出处。 */
const OK: RegExp[] = [
  /元辰有隐、见，/, // 康熙本卷二：元辰有隐有见
  /\| 龙（见） \|/, // 二十八宿吞啖表：龙现
  /前一甲子日 2026-10-17/, // 《禽星易见》推算例的日期
];

describe('全库没有草稿话', () => {
  beforeAll(() => resetKnowledgeIndex());
  it('58 部逐篇逐行扫', async () => {
    const idx = (await call('/api/knowledge/index')) as DianjiIndex;
    const books = idx.fields.flatMap((f) => f.books);
    expect(books.length).toBeGreaterThanOrEqual(58);
    const bad: string[] = [];
    for (const b of books)
      for (const d of b.docs) {
        const { text } = (await call(`/api/knowledge/doc?p=${encodeURIComponent(d.path)}`)) as { text: string };
        text.split('\n').forEach((l, i) => {
          const line = l.replace(/\]\([^)]*\)/g, ']');
          for (const [kind, re] of DRAFT) {
            const m = re.exec(line);
            if (m && !OK.some((x) => x.test(line))) bad.push(`${kind}｜${d.path}:${i + 1}｜…${line.slice(Math.max(0, m.index - 30), m.index + 40)}…`);
          }
        });
      }
    if (process.env.SCAN_OUT) (await import('node:fs')).writeFileSync(process.env.SCAN_OUT, bad.join('\n'));
    expect(bad.slice(0, 30)).toEqual([]);
  });
});
