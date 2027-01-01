/** 第四轮 Q 区（搜索与事项入口）、K-08（繁体搜索）、D 区（价格「约合」、付款说明）可直接改的部分。 */
import { askSearch } from '../src/domain/searchAsk';
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { toJian } from '../src/domain/fanti';
import { TRIAL_NOTE, approxBoth, fxRegion, priceLine } from '../src/domain/products';

const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);

describe('K-08、Q-08 繁体输入先转简体', () => {
  it('繁体词转简体', () => {
    expect(toJian('裝修 領證 訂婚 結婚 滿月 剃頭 簽約 面試 上樑 喬遷 開張 擺酒 過大禮')).toBe('装修 领证 订婚 结婚 满月 剃头 签约 面试 上梁 乔迁 开张 摆酒 过大礼');
    expect(toJian('剪頭髮')).toBe('剪头发');
  });
  it('繁体搜得到，和简体一样', () => {
    for (const [fan, jian] of [['裝修', '装修'], ['訂婚', '订婚'], ['領證', '领证'], ['滿月', '满月'], ['開業', '开业'], ['結婚登記', '结婚登记'], ['上樑', '上梁'], ['安門', '安门']])
      expect(ids(fan), fan).toEqual(ids(jian));
    expect(ids('裝修')).toEqual(['zhuangxiu']);
    expect(ids('入厝')).toEqual(['banjia']);
    expect(ids('出殯')).toEqual(['chubin', 'anzang']); // 1.28.0 出殡有入口
    expect(ids('開舖')).toEqual(['kaiye']);
  });
});

describe('Q 区别名只对到现有事项', () => {
  it('各类说法', () => {
    expect(ids('暖房')).toEqual(['banjia', 'yanke']); // fix16 E-04f：暖房另给宴客开席
    expect(ids('搬宿舍')).toEqual(['banjia']);
    expect(ids('收房')).toEqual(['maifang', 'banjia']);
    expect(ids('打灶')).toEqual(['anzao']);
    expect(ids('立契')).toEqual(['qiyue']);
    expect(ids('剪彩')).toEqual(['kaiye']);
    expect(ids('搬屋')).toEqual(['banjia']);
    expect(ids('拜山')).toContain('saomu');
    expect(ids('上契')).toEqual(['jiebai']);
    expect(ids('求婚')).toEqual(['dinghun']);
    expect(ids('过彩礼')).toEqual(['dinghun']);
    expect(ids('回门')).toEqual(['jiaqu', 'chuxing']); // 第五轮 Q-13：回门跟着婚期，另挑日子回娘家看出行
    expect(ids('产检')).toEqual(['qiuyi']);
    expect(ids('手术')).toEqual(['qiuyi']);
    expect(ids('冬至')).toEqual(['jisi']);
    // 第十一轮 S 组：「转运」先给本命年那页，再指去祈福
    expect(askSearch('转运', new Date('2026-12-22T00:00:00Z'))?.go.map((g) => g.href)).toEqual([expect.stringContaining('benming'), '#/pick?e=qifu&m=2027-02']);
    expect(ids('下葬')).toEqual(['anzang', 'chubin']);
    expect(ids('迁坟')).toEqual(['gaizang']);
    expect(ids('守孝')).toEqual(['chengfu']);
    expect(ids('移徙')).toEqual(['banjia']);
    expect(ids('出远门')).toEqual(['chuxing']);
    expect(ids('烫头')).toEqual(['titou']);
    expect(ids('买手机')).toEqual(['qiyue']);
    expect(ids('百天')).toEqual(['bairi']); // 1.28.0（D-0024 第 5 点）百日宴有入口（原 D-0021 第 29 条指到满月酒）
    expect(ids('种地')).toContain('zaizhong');
    expect(ids('割麦')).toEqual(['gehe']);
    expect(ids('翻修')).toEqual(['xiuzao', 'dongtu', 'zhuangxiu']);
    expect(ids('赶集')).toEqual(['chuxing', 'qiyue']);
    expect(ids('寿材')).toEqual(['shoumu']);
  });
  it('Q-07、Q-19：提示里的词与输入一样；事项本名、同一件事的别称不说「古书里没有」', () => {
    expect(searchEvents('开工').hits.map((h) => h.id)).toEqual(['kaiye', 'zhuangxiu', 'dongtu']); // 第六轮 Q-21：装修开工也给
    expect(searchEvents('开工').hits[0].note).toBe('年后开工、复工看「开业开张」；装修开工看「室内装修」；工地破土开工看「破土动工」');
    expect(searchEvents('合租').hits[0].note).toBe('搬进去按「搬家入宅」看，签租约按「签约交易」看');
    expect(searchEvents('入职').hits[0].note).toBeUndefined();
    expect(searchEvents('乔迁').hits[0].note).toBeUndefined();
    expect(searchEvents('面试').hits[0].note).toBe('面试当天看「考试面试」，入职报到看「上任入职」');
  });
  it('Q-14、Q-16：搜不到给最接近的几件，口气统一；Q-13 英文提示只支持中文；Q-17 起名指到推算', () => {
    // 第五轮 Q-01～Q-04：只共一个字的不猜，直说没有
    const r = searchEvents('种植园');
    expect(r.none).toMatch(/^「种植园」(?:还没有单独的一条|老书没单列)/) /* 第十轮 p04-4：不说「不硬猜」；第十一轮 r28-9：不说冷话 */;
    expect(r.hits.map((h) => h.id)).toEqual([]); // 第十二次盲测：没有真凭据的，不列「最近的一件」（原第十四轮 N18-2）
    // D-0023 第 23 点：表白改给今日与出行两个出口（见 round9-jia-search）
    expect(searchEvents('表白').link?.href).toBe('#/today');
    expect(searchEvents('wedding').hits.map((h) => h.id)).toEqual(['jiaqu']);
    expect(searchEvents('kaiye').hits.map((h) => h.id)).toEqual(['kaiye']);
    expect(searchEvents('xyz').none).toMatch(/只能用中文/);
    expect(searchEvents('520', new Date(2026, 11, 11)).link?.href).toBe('#/today?d=2027-05-20'); // D-0023 第 23 点给今日与出行两个出口；fix16 E-04g 今日链到 5 月 20 日那天
    expect(searchEvents('起名').link?.href).toBe('#/tuisuan/qiming');
  });
});

describe('D 区：约合本地价、付款与试用说明', () => {
  it('D-09：按时区认地区，认不出再看语言', () => {
    expect(fxRegion(['zh-TW'], 'Asia/Shanghai')).toBe('CN');
    expect(fxRegion(['zh-HK'], 'America/Vancouver')).toBe('CA');
    expect(fxRegion(['zh-CN'], 'Australia/Sydney')).toBe('AU');
    expect(fxRegion(['zh-HK'], 'Europe/Paris')).toBe('EU'); // 第二十七轮盲审 i04：欧元区按欧元
    expect(fxRegion(['zh-HK'], 'Europe/Zurich')).toBe('HK');
  });
  it('D-04：锁卡价格一句带约合；D-0023：试用只一句（订阅先试用 7 天）', () => {
    expect(approxBoth('CN')).toBe('约合人民币 ¥201 / 年、¥40 / 月');
    // 第五轮 D-27：约合价各跟在年价、月价后面
    expect(priceLine('CN')).toBe('会员 29.99 美元 / 年（约合人民币 ¥201，折合每月约 2.50 美元），或 5.99 美元 / 月（约合人民币 ¥40），按美元扣款。符合条件的账号可先免费试用 7 天，每个账号限一次。要先填付款方式，第 8 天起扣款，在那之前取消不收钱。试用资格与首次扣款日以付款确认页为准。');
    expect(priceLine(null)).not.toContain('约合');
    expect(TRIAL_NOTE).not.toMatch(/新账号|3 天/);
  });
});
