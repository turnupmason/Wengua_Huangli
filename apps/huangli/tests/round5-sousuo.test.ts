import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { zuoqi } from '../src/domain/zuoqi';

const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);

describe('D-0021 第 29 条：搜索', () => {
  // D-0023 第 23 点取代：不硬对古书条目，给今日与出行两个出口
  it('Q-04 表白、约会不硬对古书条目', () => {
    for (const q of ['表白', '约会']) {
      expect(ids(q)).toEqual([]); // 第十一轮 r04-10：出行改成链接
      expect(searchEvents(q).meet).toBe(true);
    }
  });
  it('Q-05 剖腹产、备孕不择日，听医生安排', () => {
    for (const q of ['剖腹产', '备孕', '剖宫产']) {
      expect(ids(q)).toEqual(q === '备孕' ? ['qiusi'] : []); // 第三十三批 F2（N23h-1）：备孕给「求子」（去庙里求的日子），备孕本身照旧不择日
      expect(searchEvents(q).none).toMatch(/医生/); // 第十一轮 r13-2：话改短
    }
  });
  it('Q-20 百日宴（1.28.0 起有入口）、抓周指到满月酒；Q-21 车子开光指到提车', () => {
    expect(ids('百日宴')).toEqual(['bairi']);
    expect(ids('抓周')).toEqual(['yanke']); // D-0035 F42（B）：抓周在周岁当天办，另挑日子请客按宴客开席
    expect(ids('车子开光')).toEqual(ids('提车'));
    expect(searchEvents('车子开光').hits[0].note).toMatch(/^签单付款、过户按「签约交易」看；.*只给车子求平安的，看「祈福还愿」$/);
    expect(ids('开光')).toContain('kaiguang');
  });
  it('F-20 面试同时给考试面试和上任入职', () => {
    expect(ids('面试')).toEqual(['kaoshi', 'shangren']);
  });
  it('F-36 做七指到推算 › 做七排期', () => {
    expect(searchEvents('头七').link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('百日宴').link).toBeUndefined();
  });
});

describe('F-36 做七排期', () => {
  it('过世当天算第一天，每七天一七，百日是第 100 天', () => {
    const r = zuoqi('2026-12-08');
    expect(r.map((x) => x.label)).toEqual(['头七', '二七', '三七', '四七', '五七', '六七', '七七', '百日', '周年', '三周年']); // D-0022 第 39 点加周年、三周年
    expect(r[0]).toEqual({ label: '头七', day: 7, date: '2026-12-14' });
    expect(r[6]).toEqual({ label: '七七', day: 49, date: '2027-01-25' });
    expect(r[7]).toEqual({ label: '百日', day: 100, date: '2027-03-17' });
  });
  it('跨闰年二月', () => {
    expect(zuoqi('2028-02-23')[0].date).toBe('2028-02-29');
  });
});

describe('第五轮 Q 区：搜不到就直说，常见口语补上', () => {
  it('Q-01～Q-03、Q-05：拜拜、搬东西、看病一类、考驾照', () => {
    expect(ids('拜拜')).toEqual(['qifu', 'jisi']);
    for (const q of ['搬东西', '搬東西', '搬个柜子', '搬个小东西', '搬货']) {
      expect(ids(q), q).toEqual(['banjia']);
      expect(searchEvents(q).hits[0].note).toMatch(/一般不用挑日子/);
    }
    for (const q of ['打疫苗', '打针', '去医院', '看牙', '睇醫生']) expect(ids(q), q).toEqual(['qiuyi']);
    for (const q of ['考驾照', '驾照', '四六级']) expect(ids(q), q).toEqual(['kaoshi']);
  });
  it('Q-04：只共一个字的不猜；日常小事直说没有，给今日宜忌链接', () => {
    expect(ids('辞职')).toEqual(['shangren']); // 第八轮 U12-11（z2-T8）：辞职不用挑日子，新工作入职看上任入职
    // 第九轮 T9（x15-T3）：粤语「饮茶」是上茶楼吃饭，指到宴客开席（先说平常不用挑）
    expect(searchEvents('飲茶').hits.map((h) => h.id)).toEqual(['yanke']);
    expect(searchEvents('飲茶').hits[0].note).toMatch(/平常不用挑日子/);
    for (const q of ['买彩票', '直播', '上夜班', '开会'] /* 1.29.0：安灵有了入口（D-0025 第 17 点）；第十四轮 N18-2：西藏给出行 */ /* 纹眉：D-0023 第 23 点对到理发剃头 */) {
      const r = searchEvents(q);
      expect(r.hits, q).toEqual([]);
      expect(r.none, q).toMatch(/还没有单独的一条|老黄历里没有写|^今天财神在/) /* 第十轮 p04-4、p39-7 */;
      expect(r.link?.href, q).toMatch(/^#\/today(\?to=fang)?$/); // 问财位的直达方位卡（第十轮回归 p04）
    }
    expect(ids('实习')).toEqual(['shangren']);
    expect(ids('谈生意')).toEqual(['chuxing', 'qiyue', 'xingfan']); // 第七轮 x18 加外出经商
  });
  it('Q-06～Q-13：出行、装修、门、开店、回娘家', () => {
    for (const q of ['蜜月', '回国', '行山', '回鄉', '騎車', '回娘家']) expect(ids(q), q).toEqual(['chuxing']);
    expect(ids('装新房')).toEqual(['zhuangxiu']);
    expect(ids('水电')).toEqual(['zhuangxiu']);
    expect(ids('盖新房')[0]).toBe('xiuzao');
    expect(ids('垒院墙')).toEqual(['zhuqiang']);
    expect(ids('婚房')).toEqual(['zhuangxiu', 'banjia', 'anchuang']);
    expect(ids('见客户')).toEqual(['chuxing', 'qiyue', 'xingfan']); // 第七轮 x18 加外出经商
    for (const q of ['装门', '换门', '换门锁']) expect(ids(q), q).toEqual(['anmen']);
    for (const q of ['开咖啡店', '挂招牌', '试营业']) expect(ids(q), q).toEqual(['kaiye']);
    expect(ids('招聘')).toEqual(['kaiye', 'shangren']);
    expect(ids('簽合約')).toEqual(['qiyue']);
    expect(ids('歸寧')).toEqual(['jiaqu', 'chuxing']);
    expect(ids('拜地基主')).toEqual(['jisi']);
  });
  it('Q-17、Q-19～Q-25、Q-27、Q-28', () => {
    expect(ids('剃頭')).toEqual(['titou', 'titai']);
    expect(searchEvents('火化').hits[0].note).toMatch(/殡仪馆/);
    expect(ids('移柩')).toEqual(['chubin', 'anzang']); // 1.28.0 出殡（移柩）有入口
    for (const q of ['进塔', '树葬', '海葬']) expect(ids(q), q).toEqual(['anzang', 'chubin']);
    expect(ids('除服')).toEqual(['chuling']);
    expect(ids('百日')).toEqual(['bairi']); // 1.28.0 百日宴入口
    expect(searchEvents('百日').link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('百日宴').link).toBeUndefined();
    expect(ids('jiehun')).toEqual(['jiaqu']);
    expect(ids('开光')).toEqual(['kaiguang', 'qifu']);
    expect(searchEvents('回老家').hits[0].note).toMatch(/归忌/);
    expect(searchEvents('备孕').none).toMatch(/求子.*胎神/);
    expect(searchEvents('剖腹产').none).not.toMatch(/求子/);
    expect(searchEvents('买铺').hits[0].note).toMatch(/买车位/);
    expect(searchEvents('室内装修').hits).toEqual([{ id: 'zhuangxiu', label: '室内装修' }]);
    expect(searchEvents('提车').hits[0].note).toMatch(/提车」看「签约交易」/); // 第十轮 p09-2：不先说「古书里没有」
  });
});
