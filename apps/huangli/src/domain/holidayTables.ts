/**
 * 节假日（第三轮 F-05，D-0020「按建议执行」）：日历上标中国大陆、香港、台湾（第四轮 O-02，D-0021）、新加坡、马来西亚（第五轮 O-04，D-0022）、美国联邦假日（D-0022）的假日，可勾「只看周末和假日」。只标日子，不改择日等级。
 *
 * 两种来源，分开写：
 * 1. 已公布的年份：照官方公告逐日录入，含大陆的调休上班日、香港的补假。
 *    - 中国大陆 2026：《国务院办公厅关于2026年部分节假日安排的通知》（国办发明电〔2025〕7号，2025-11-04 发布；新华网、人民日报 2025-11-05 第 4 版刊载全文）。
 *    - 中国大陆 2027：《国务院办公厅关于2027年部分节假日安排的通知》（国办发明电〔2026〕10号，2026-11-05 发布；www.gov.cn/zhengce/content/202611/content_7085101.htm）。
 *    - 香港 2026、2027：香港特区政府一站通「公众假期」页（www.gov.hk/sc/about/abouthk/holiday/2026.htm、2027.htm），
 *      与劳工处「法定假日」页、教育局《2026/27 学年公众假期》表核对（清明节翌日、复活节星期一翌日、佛诞翌日、重阳节翌日等补假照录）。
 *    - 中国台湾 2026、2027：行政院人事行政总处「政府行政机关办公日历表」（www.dgpa.gov.tw 辦公日曆表专区）。
 *      115 年（2026）：行政院 114-06-13 院授人培字第11430248312号函核定（公告页 www.dgpa.gov.tw/information?pid=12599&uid=83，
 *      新闻稿 information?pid=12574&uid=41：总放假 120 日，3 日以上连假 9 个）；
 *      116 年（2027）：行政院 115-05-21 院授人培字第1153026132号函核定（公告页 information?uid=30&pid=12982，
 *      新闻稿 information?uid=82&pid=12983：总放假 121 日，2/9–2/10、4/6、12/31 补假）。
 *      公告网页只登条文（《纪念日及节日实施条例》第 4、6 条的放假日，逢星期六前一上班日补假、逢星期日次一上班日补假，2025 年起不再调移补班），
 *      逐日表在附件（未下载）；下面按网页条文与新闻稿逐日排出，与两年公告的总放假日数、各连假天数逐一核对一致。
 *      2028 年起官方还没公告（每年 6 月底前公告下一年），不推、不编：日历上写明没有。
 *    - 新加坡 2026、2027：人力部「Public holidays」页（www.mom.gov.sg/employment-practices/public-holidays，2026-06-19 更新，2026-12-09 网页上读）；
 *      2026 年的表与创始人 2026-12-09 所给一致。法定假日逢星期日，次一工作日补假（2026：6/1、8/10、11/9；2027：2/8）；逢星期六不补。
 *    - 马来西亚 2026：首相署 BKPP 官方 PDF（www.kabinet.gov.my/hari-kelepasan-am/，创始人 2026-12-09 下载交来）；2027：创始人 2026-12-09 所给联邦及主要跨州假日表（2027 官方 PDF 未核对）。
 *      App 不分州：全国性的照名字标；只在部分州放的标「，部分州」（2026 收官方表里两州以上放的；2027 只收创始人列的跨州那几条），单州的州属假日（各州苏丹诞辰等）不收。
 *      新加坡、马来西亚 2028 年起官方还没公告，不推、不编。
 * 2. 还没公布的年份（2028 年起）：只按法定规则推出固定日期与农历节日，不推调休、补假（未公布就不编）。
 *    - 中国大陆：《全国年节及纪念日放假办法》（2024 年修订，2025-01-01 起施行）——元旦 1 天，春节 4 天（除夕、正月初一至初三），
 *      清明 1 天（清明节气当天），劳动节 2 天（5 月 1、2 日），端午 1 天，中秋 1 天，国庆 3 天（10 月 1 至 3 日）。
 *    - 香港：《公众假期条例》（第 149 章）列的 17 天公众假期；逢星期日的补假以政府每年公布为准，这里不推。
 * 2026 年以前不收（已经过去，日历上只淡显）。每年 11、12 月官方公布下一年安排后，把那一年加进 CN_PUBLISHED、HK_PUBLISHED。
 *
 * 3. 美国联邦假日（D-0022 第 36 点，F-22）：5 U.S.C. §6103(a) 列的 11 天，按固定规则逐年算，不用等公告——
 *    元旦 1/1、马丁·路德·金纪念日（1 月第三个周一）、总统日（2 月第三个周一）、阵亡将士纪念日（5 月最后一个周一）、
 *    六月节 6/19、独立日 7/4、劳工节（9 月第一个周一）、哥伦布日（10 月第二个周一）、退伍军人节 11/11、感恩节（11 月第四个周四）、圣诞节 12/25。
 *    逢周六在前一天（周五）补假、逢周日在后一天（周一）补假（§6103(b)、第 11582 号行政令）；次年元旦逢周六，补假落在当年 12/31。
 *
 * 4. 加拿大联邦法定假日（fix16 B2-03，r1·x17 多伦多用户）：《加拿大劳工法》（Canada Labour Code）第 166 条列的 10 天 general holidays，按固定规则逐年算——
 *    元旦 1/1、耶稣受难日（复活节前的周五）、维多利亚日（5/25 之前的周一）、加拿大国庆日 7/1、劳动节（9 月第一个周一）、
 *    全国真相与和解日 9/30、感恩节（10 月第二个周一）、国殇纪念日（Remembrance Day）11/11、圣诞节 12/25、节礼日 12/26。
 *    逢周末的，法条（第 166(2) 款，2021 年修订）是「前一个或后一个工作日」由雇主定，所以不标补假；各省另有省定假日，见第 5 条。
 *    （canada.ca「Annual vacations and general holidays for employees working for federally regulated employers」，2026-12-11 网上读。）
 *
 * 5. 加拿大两省的法定假日（D-0042 L06-9），按固定规则逐年算，同第 4 条不标补假：
 *    - 安大略：《Employment Standards Act, 2000》的 9 天——元旦、家庭日（2 月第三个周一）、耶稣受难日、维多利亚日、加拿大国庆日、劳动节、感恩节、圣诞节、节礼日。
 *      真相与和解日、国殇纪念日、8 月第一个周一（Civic Holiday）不是省法定假日，不标。
 *      （2026-12-22：ontario.ca 官方页自动读取被拒，没亲眼对上；条目与日期规则照安省社区法律教育机构 CLEO「What are the rules about public holidays」页。）
 *    - 卑诗：《Employment Standards Act》第 1 条的 11 天——元旦、家庭日（2 月第三个周一）、耶稣受难日、维多利亚日、加拿大国庆日、卑诗日（8 月第一个周一）、劳动节、
 *      真相与和解日、感恩节、国殇纪念日、圣诞节。节礼日不是。（省政府「Statutory holidays」页 2026、2027 年逐日表，2026-12-22 网上读，逐日一致。）
 *
 * 本文件只查日期表。未公布年份的农历换算由 holidays.ts 按需注入。
 */
export type HolidayRegion = 'cn' | 'hk' | 'tw' | 'sg' | 'my' | 'us' | 'ca' | 'ca-on' | 'ca-bc';
/** name：假日名；work：调休上班（只大陆有）；guess：按法定规则推的（调休、补假未公布）。 */
export interface Holiday { name: string; work?: true; guess?: true }

/** 第一个收录的年份。 */
export const FIRST_YEAR = 2026;

/** 大陆已公布：放假区间 [起, 止, 名, 节日当天]（止含当天；没写当天的就是头一天），调休上班日。 */
const CN_PUBLISHED: Record<number, { off: [string, string, string, string?][]; work: string[] }> = {
  2026: {
    off: [['01-01', '01-03', '元旦'], ['02-15', '02-23', '春节', '02-17'], ['04-04', '04-06', '清明节', '04-05'], ['05-01', '05-05', '劳动节'], ['06-19', '06-21', '端午节'], ['09-25', '09-27', '中秋节'], ['10-01', '10-07', '国庆节']],
    work: ['01-04', '02-14', '02-28', '05-09', '09-20', '10-10'],
  },
  2027: {
    off: [['01-01', '01-03', '元旦'], ['02-05', '02-13', '春节', '02-06'], ['04-03', '04-05', '清明节', '04-05'], ['05-01', '05-05', '劳动节'], ['06-09', '06-09', '端午节'], ['09-15', '09-15', '中秋节'], ['10-01', '10-07', '国庆节']],
    work: ['01-31', '02-14', '05-08', '09-26', '10-09'],
  },
};

/** 香港已公布的公众假期（含补假）。 */
const HK_PUBLISHED: Record<number, [string, string][]> = {
  2026: [
    ['01-01', '一月一日'], ['02-17', '农历年初一'], ['02-18', '农历年初二'], ['02-19', '农历年初三'], ['04-03', '耶稣受难节'], ['04-04', '耶稣受难节翌日'],
    ['04-06', '清明节翌日（复活节星期一）'], ['04-07', '复活节星期一翌日'], ['05-01', '劳动节'], ['05-25', '佛诞翌日'], ['06-19', '端午节'], ['07-01', '香港特别行政区成立纪念日'],
    ['09-26', '中秋节翌日'], ['10-01', '国庆日'], ['10-19', '重阳节翌日'], ['12-25', '圣诞节'], ['12-26', '圣诞节后第一个平日'],
  ],
  2027: [
    ['01-01', '一月一日'], ['02-06', '农历年初一'], ['02-08', '农历年初三'], ['02-09', '农历年初四'], ['03-26', '耶稣受难节'], ['03-27', '耶稣受难节翌日'],
    ['03-29', '复活节星期一'], ['04-05', '清明节'], ['05-01', '劳动节'], ['05-13', '佛诞'], ['06-09', '端午节'], ['07-01', '香港特别行政区成立纪念日'],
    ['09-16', '中秋节翌日'], ['10-01', '国庆日'], ['10-08', '重阳节'], ['12-25', '圣诞节'], ['12-27', '圣诞节后第一个平日'],
  ],
};

/** 台湾已公告：放假区间 [起, 止, 名]（止含当天；含其间的周末与补假）。没有调移补班。 */
// 第八轮 D13（k11、n1、w7、w10）：第 4 项是节日当天（逗号分隔）；区间里其余的日子，平日写「××补假」，周末写「××连假」，不再整段都挂纪念日名
const TW_PUBLISHED: Record<number, [string, string, string, string?][]> = {
  2026: [
    ['01-01', '01-01', '开国纪念日'], ['02-14', '02-22', '春节', '02-17'], ['02-27', '03-01', '和平纪念日', '02-28'], ['04-03', '04-06', '儿童节、清明节', '04-04,04-05'], ['05-01', '05-03', '劳动节', '05-01'],
    ['06-19', '06-21', '端午节', '06-19'], ['09-25', '09-28', '中秋节、孔子诞辰纪念日', '09-25,09-28'], ['10-09', '10-11', '国庆日', '10-10'], ['10-24', '10-26', '台湾光复暨金门古宁头大捷纪念日', '10-25'], ['12-25', '12-27', '行宪纪念日', '12-25'],
  ],
  2027: [
    ['01-01', '01-03', '开国纪念日', '01-01'], ['02-04', '02-10', '春节', '02-06'], ['02-27', '03-01', '和平纪念日', '02-28'], ['04-03', '04-06', '儿童节、清明节', '04-04,04-05'], ['04-30', '05-02', '劳动节', '05-01'],
    ['06-09', '06-09', '端午节'], ['09-15', '09-15', '中秋节'], ['09-28', '09-28', '孔子诞辰纪念日'], ['10-09', '10-11', '国庆日', '10-10'], ['10-23', '10-25', '台湾光复暨金门古宁头大捷纪念日', '10-25'],
    ['12-24', '12-26', '行宪纪念日', '12-25'], ['12-31', '12-31', '开国纪念日补假'],
  ],
};

/** 新加坡人力部公布的公众假期（含逢星期日的补假）。 */
const SG_PUBLISHED: Record<number, [string, string][]> = {
  2026: [
    ['01-01', '元旦'], ['02-17', '农历新年'], ['02-18', '农历新年'], ['03-21', '开斋节'], ['04-03', '耶稣受难日'], ['05-01', '劳动节'], ['05-27', '哈芝节'],
    ['05-31', '卫塞节'], ['06-01', '卫塞节补假'], ['08-09', '国庆日'], ['08-10', '国庆日补假'], ['11-08', '屠妖节'], ['11-09', '屠妖节补假'], ['12-25', '圣诞节'],
  ],
  2027: [
    ['01-01', '元旦'], ['02-06', '农历新年'], ['02-07', '农历新年'], ['02-08', '农历新年补假'], ['03-10', '开斋节'], ['03-26', '耶稣受难日'], ['05-01', '劳动节'],
    ['05-17', '哈芝节'], ['05-20', '卫塞节'], ['08-09', '国庆日'], ['10-28', '屠妖节'], ['12-25', '圣诞节'],
  ],
};

/** 马来西亚联邦及主要跨州假日；「，部分州」＝只在部分州放（括号里是创始人表中的州）。 */
const MY_PUBLISHED: Record<number, [string, string][]> = {
  // 2026：首相署 BKPP《Jadual Hari Kelepasan Am Persekutuan dan Negeri 2026》（创始人 2026-12-09 下载的 HKA-2026.pdf）。两州以上放的都收，单州的不收；带 * 的伊斯兰节日与屠妖节「可能变动」。
  2026: [
    ['01-01', '元旦，部分州'], // 柔佛、吉打、吉兰丹、玻璃市、登嘉楼不放
    ['01-17', '登霄节，部分州'], // 吉打、森美兰、玻璃市、登嘉楼
    ['02-01', '大宝森节、联邦直辖区日，部分州'], // 大宝森节：吉隆坡、布城、柔佛、森美兰、霹雳、槟城、雪兰莪；直辖区日：吉隆坡、纳闽、布城
    ['02-17', '农历新年'], ['02-18', '农历新年'],
    ['02-19', '斋月开始，部分州'], // 柔佛、吉打
    ['03-07', '可兰经降世日，部分州'],
    ['03-21', '开斋节'], ['03-22', '开斋节'],
    ['04-03', '耶稣受难日，部分州'], // 沙巴、砂拉越
    ['05-01', '劳动节'],
    ['05-26', '阿拉法日，部分州'], // 吉兰丹、登嘉楼
    ['05-27', '哈芝节'], ['05-28', '哈芝节，部分州'], // 第二天：吉打、吉兰丹、玻璃市、登嘉楼
    ['05-30', '丰收节，部分州'], // 沙巴、纳闽；5/31 另有丰收节
    ['05-31', '卫塞节'], ['06-01', '最高元首诞辰'], ['06-02', '达雅节，部分州'], // 达雅节 6/1、6/2：砂拉越
    ['06-17', '回历元旦'], ['08-25', '先知诞辰'],
    ['08-31', '国庆日'], ['09-16', '马来西亚日'],
    ['11-08', '屠妖节，部分州'], // 砂拉越不放
    ['12-25', '圣诞节'],
  ],
  2027: [
    ['01-01', '元旦，部分州'], // 柔佛、吉打、吉兰丹、玻璃市、登嘉楼不放
    ['01-22', '大宝森节，部分州'], // 吉隆坡、布城、雪兰莪、柔佛、森美兰、槟城、霹雳
    ['02-01', '联邦直辖区日，部分州'], // 吉隆坡、布城、纳闽
    ['02-06', '农历新年'], ['02-07', '农历新年'], ['02-08', '农历新年补假，部分州'],
    ['02-24', '可兰经降世日，部分州'],
    ['03-10', '开斋节'], ['03-11', '开斋节'],
    ['03-26', '耶稣受难日，部分州'], // 沙巴、砂拉越
    ['05-01', '劳动节'], ['05-17', '哈芝节'], ['05-20', '卫塞节'],
    ['05-30', '丰收节，部分州'], ['05-31', '丰收节，部分州'], // 沙巴、纳闽
    ['06-01', '达雅节，部分州'], ['06-02', '达雅节，部分州'], // 砂拉越
    ['06-06', '回历元旦'], ['06-07', '最高元首诞辰'], ['06-08', '回历元旦补假，部分州'], // 多数州 6/7 或 6/8 补假，6/7 已是元首诞辰
    ['08-15', '先知诞辰'], ['08-16', '先知诞辰补假，部分州'],
    ['08-31', '国庆日'], ['09-16', '马来西亚日'],
    ['10-28', '屠妖节，部分州'], // 砂拉越不放
    ['12-25', '圣诞节'],
  ],
};
/** 只照官方公告录、不推算的地区。 */
const LISTED: Partial<Record<HolidayRegion, Record<number, [string, string][]>>> = { sg: SG_PUBLISHED, my: MY_PUBLISHED };
/** 台湾、新加坡、马来西亚从哪一年起有收录（更早的年份是没收，不是官方没公告）。 */
export const listedFrom = (region: 'tw' | 'sg' | 'my'): number => Math.min(...Object.keys(region === 'tw' ? TW_PUBLISHED : LISTED[region]!).map(Number));

const pad = (n: number) => String(n).padStart(2, '0');
const addDays = (ymd: string, n: number) => { const [y, m, d] = ymd.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
/** 复活节（公历，Anonymous Gregorian algorithm）。 */
export function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(month)}-${pad(day)}`;
}

const weekdayOf = (ymd: string) => new Date(`${ymd}T12:00:00Z`).getUTCDay();
/** 某年某月第 n 个星期 w（0＝周日）；n = -1 是最后一个。 */
function nthWeekday(y: number, m: number, w: number, n: number): string {
  if (n > 0) { const first = weekdayOf(`${y}-${pad(m)}-01`); return `${y}-${pad(m)}-${pad(1 + ((w - first + 7) % 7) + (n - 1) * 7)}`; }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = weekdayOf(`${y}-${pad(m)}-${pad(lastDay)}`);
  return `${y}-${pad(m)}-${pad(lastDay - ((last - w + 7) % 7))}`;
}
/** 美国联邦假日（含补假）：[日期, 名]。 */
export function usFederal(y: number): [string, string][] {
  const fixed: [string, string][] = [[`${y}-01-01`, '元旦'], [`${y}-06-19`, '六月节（Juneteenth）'], [`${y}-07-04`, '独立日'], [`${y}-11-11`, '退伍军人节'], [`${y}-12-25`, '圣诞节']];
  const out: [string, string][] = [
    [nthWeekday(y, 1, 1, 3), '马丁·路德·金纪念日'], [nthWeekday(y, 2, 1, 3), '总统日'], [nthWeekday(y, 5, 1, -1), '阵亡将士纪念日'],
    [nthWeekday(y, 9, 1, 1), '劳工节'], [nthWeekday(y, 10, 1, 2), '哥伦布日'], [nthWeekday(y, 11, 4, 4), '感恩节'],
  ];
  for (const [d, name] of fixed) {
    out.push([d, name]);
    const wd = weekdayOf(d);
    // 元旦逢周六的补假在上一年 12/31，由上一年的表放
    // fix16 B2-04：补假写「六月节补假」，不套第二层括号（原「六月节（Juneteenth）（补假）」）
    const bu = `${name.replace(/（.*）$/, '')}补假`;
    if (wd === 6 && d.slice(5) !== '01-01') out.push([addDays(d, -1), bu]);
    if (wd === 0) out.push([addDays(d, 1), bu]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** 加拿大联邦法定假日：[日期, 名]（不含补假，见文件头第 4 条）。 */
export function caFederal(y: number): [string, string][] {
  const out: [string, string][] = [
    [`${y}-01-01`, '元旦'], [addDays(easter(y), -2), '耶稣受难日'], [addDays(`${y}-05-25`, -(((weekdayOf(`${y}-05-25`) + 6) % 7) || 7)), '维多利亚日'],
    [`${y}-07-01`, '加拿大国庆日'], [nthWeekday(y, 9, 1, 1), '劳动节'], [`${y}-09-30`, '真相与和解日'], [nthWeekday(y, 10, 1, 2), '感恩节'],
    [`${y}-11-11`, '国殇纪念日'], [`${y}-12-25`, '圣诞节'], [`${y}-12-26`, '节礼日'],
  ];
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** 加拿大两省的法定假日：联邦那 10 天里省里不放的去掉，加省里自己的（见文件头第 5 条）。 */
export function caProvince(y: number, p: 'ca-on' | 'ca-bc'): [string, string][] {
  const no = p === 'ca-on' ? ['真相与和解日', '国殇纪念日'] : ['节礼日'];
  const own: [string, string][] = [[nthWeekday(y, 2, 1, 3), '家庭日'], ...(p === 'ca-bc' ? [[nthWeekday(y, 8, 1, 1), '卑诗日'] as [string, string]] : [])];
  return [...caFederal(y).filter(([, n]) => !no.includes(n)), ...own].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

interface Conversions {
  lunar: (year: number, month: number, day: number) => string;
  qingming: (year: number) => string;
}
/** 节日当天才叫「元旦」，假期里别的日子叫「元旦假期」（第十四轮 10-N、N07-5：1 月 1 日的首页写「明天周六，元旦」）。 */
const holName = (name: string, today: boolean) => (today ? name : `${name === '春节' ? name : name.replace(/节$/, '')}假期`);
function yearTable(y: number, region: HolidayRegion, calendar?: Conversions): Map<string, Holiday> {
  const out = new Map<string, Holiday>();
  if (y < FIRST_YEAR || y > 2099) return out;
  const put = (date: string, name: string, extra: Partial<Holiday> = {}) => out.set(date, { name, ...extra });
  if (region === 'cn') {
    const pub = CN_PUBLISHED[y];
    if (pub) {
      for (const [a, b, name, real = a] of pub.off) for (let d = `${y}-${a}`; d <= `${y}-${b}`; d = addDays(d, 1)) put(d, holName(name, d === `${y}-${real}`));
      for (const w of pub.work) put(`${y}-${w}`, '调休上班', { work: true });
      return out;
    }
    if (!calendar) return out;
    const { lunar, qingming } = calendar;
    const g = { guess: true as const };
    put(`${y}-01-01`, '元旦', g);
    const chunjie = lunar(y, 1, 1);
    for (let i = -1; i <= 2; i++) put(addDays(chunjie, i), holName('春节', !i), g);
    put(qingming(y), '清明节', g);
    put(`${y}-05-01`, '劳动节', g);
    put(`${y}-05-02`, holName('劳动节', false), g);
    put(lunar(y, 5, 5), '端午节', g);
    put(lunar(y, 8, 15), '中秋节', g);
    for (let i = 1; i <= 3; i++) put(`${y}-10-0${i}`, holName('国庆节', i === 1), g);
    return out;
  }
  if (region === 'us') {
    for (const [d, name] of usFederal(y)) put(d, name);
    // 次年元旦逢周六：补假在今年 12/31
    if (weekdayOf(`${y + 1}-01-01`) === 6) put(`${y}-12-31`, '元旦补假');
    return out;
  }
  if (region === 'ca' || region === 'ca-on' || region === 'ca-bc') {
    for (const [d, name] of region === 'ca' ? caFederal(y) : caProvince(y, region)) put(d, name);
    return out;
  }
  if (region === 'tw') {
    for (const [a, b, name, real] of TW_PUBLISHED[y] ?? []) {
      const base = name.split('、')[0];
      for (let d = `${y}-${a}`; d <= `${y}-${b}`; d = addDays(d, 1)) put(d, !real || real.split(',').includes(d.slice(5)) ? name : base === '春节' ? holName(base, false) : `${base}${[0, 6].includes(weekdayOf(d)) ? '连假' : '补假'}`);
    }
    return out;
  }
  const listed = LISTED[region];
  if (listed) {
    for (const [d, name] of listed[y] ?? []) put(`${y}-${d}`, name);
    return out;
  }
  const pub = HK_PUBLISHED[y];
  if (pub) {
    for (const [d, name] of pub) put(`${y}-${d}`, name);
    return out;
  }
  if (!calendar) return out;
  const { lunar, qingming } = calendar;
  const g = { guess: true as const };
  const ea = easter(y);
  const lny = lunar(y, 1, 1);
  const list: [string, string][] = [
    [`${y}-01-01`, '一月一日'], [lny, '农历年初一'], [addDays(lny, 1), '农历年初二'], [addDays(lny, 2), '农历年初三'],
    [addDays(ea, -2), '耶稣受难节'], [addDays(ea, -1), '耶稣受难节翌日'], [addDays(ea, 1), '复活节星期一'], [qingming(y), '清明节'],
    [`${y}-05-01`, '劳动节'], [lunar(y, 4, 8), '佛诞'], [lunar(y, 5, 5), '端午节'], [`${y}-07-01`, '香港特别行政区成立纪念日'],
    [addDays(lunar(y, 8, 15), 1), '中秋节翌日'], [`${y}-10-01`, '国庆日'], [lunar(y, 9, 9), '重阳节'], [`${y}-12-25`, '圣诞节'], [`${y}-12-26`, '圣诞节后第一个平日'],
  ];
  // 后写的不盖前面的（清明与复活节撞日时两个名字都留）
  for (const [d, name] of list) out.has(d) ? put(d, `${out.get(d)!.name}、${name}`, g) : put(d, name, g);
  return out;
}

// 共享同一份日期表。已公布的放假、调休和公历规则都不需要农历计算库。
export function holidayLookup(calendar?: Conversions) {
  const cache = new Map<string, Map<string, Holiday>>();
  return (date: string, region: HolidayRegion): Holiday | null => {
    const y = Number(date.slice(0, 4));
    const k = `${region}${y}`;
    if (!cache.has(k)) cache.set(k, yearTable(y, region, calendar));
    return cache.get(k)!.get(date) ?? null;
  };
}

export const publishedHoliday = holidayLookup();

/** 这一年的放假安排是不是还没公布（或没收录）：大陆、香港只按法定规则推了节日；台湾、新加坡、马来西亚什么都不标；美国按规则逐年算，不存在没公布。 */
export const isGuessYear = (y: number, region: HolidayRegion) => y >= FIRST_YEAR && region !== 'us' && !region.startsWith('ca') && !(region === 'cn' ? CN_PUBLISHED : region === 'hk' ? HK_PUBLISHED : region === 'tw' ? TW_PUBLISHED : LISTED[region]!)[y];

// 月首与月末会显示相邻月份的日期，跨年时也需检查借来的那几天。
export function needsHolidayCalendar(y: number, m: number, region: HolidayRegion) {
  if (region !== 'cn' && region !== 'hk') return false;
  return isGuessYear(y, region) || (m === 1 && isGuessYear(y - 1, region)) || (m === 12 && isGuessYear(y + 1, region));
}

// ---------------------------------------------------------------- 页面上的说法（第六轮 R-07）

/** 这天要办公的单位上不上班（第十轮复测 p13-N1：领证、考试签约按同一处算；h 是这天的假日，不标假日的给 null，只看周末）。 */
export const isOfficeDay = (date: string, h: Holiday | null) => (h ? !!h.work : new Date(`${date}T12:00:00Z`).getUTCDay() % 6 !== 0);

/** 只在部分州放的（马来西亚，名字带「，部分州」）。 */
export const partialHoliday = (h: Holiday) => /，部分州$/.test(h.name);
/** 今日页、选日子详情那一行：「可兰经降世日，部分州放假」「圣诞节，公众假期」「调休上班」。 */
export function holidayLine(h: Holiday, region: HolidayRegion): string {
  if (h.work) return '调休上班';
  const n = h.name.replace(/，部分州$/, '');
  return partialHoliday(h) ? `${n}，部分州放假` : `${n}${/假期$/.test(n) ? '' : region === 'hk' ? '，公众假期' : region === 'us' || region === 'ca' ? '，联邦假日' : '，放假'}`;
}
const SHORT: Record<string, string> = {
  联邦直辖区日: '直辖区', 可兰经降世日: '可兰经', 最高元首诞辰: '元首诞', 屠妖节: '屠妖节', 大宝森节: '大宝森',
  // fix16 F-12（U-8）：截前三个字读不通的（「行宪纪」「开国纪」「农历新」「耶稣受」「香港特」），用通行的简称
  农历新年: '新年', 耶稣受难节: '受难节', 耶稣受难日: '受难日', 香港特别行政区成立纪念日: '回归', 台湾光复暨金门古宁头大捷纪念日: '光复',
  孔子诞辰纪念日: '孔诞', 一月一日: '元旦', 马来西亚日: '大马日', 斋月开始: '斋月', 回历元旦: '回历年', 马丁·路德·金纪念日: '金恩日',
  阵亡将士纪念日: '国殇', 退伍军人节: '退伍', 六月节: '六月节', 复活节星期一: '复活节', 圣诞节后第一个平日: '圣诞',
  // fix16 B2（加拿大）；维多利亚日按 F-12 不截半截（原「维多利」），用别名「女王日」
  维多利亚日: '女王日', 加拿大国庆日: '国庆', 真相与和解日: '和解日', 国殇纪念日: '国殇日', 家庭日: '家庭日', 卑诗日: '卑诗日',
};
/** 格子里的假日短名：最多三个字，不出格子（第六轮新发现：「可兰经降」压过格子边框）；不截成读不通的半截（fix16 F-12）。 */
export function holidayShort(h: Holiday): string {
  // 第八轮 D13：格子短名只给节日当天；连假里的周末、补假日写「连假」「补假」
  if (/连假$/.test(h.name)) return '连假';
  if (/补假$/.test(h.name)) return '补假';
  if (/假期$/.test(h.name)) return '假期';
  const n = h.name.replace(/，部分州$/, '').replace(/（.*$/, '').split('、')[0].replace(/(补假|翌日)$/, '').replace(/^农历年(初.)$/, '年$1');
  // 「春节」只剩两个字的不去「节」（k11：格子只一个「春」字）；「××纪念日」留前两个字
  return (SHORT[n] ?? n.replace(/纪念日$/, '').replace(/^(..+)[节日]$/, '$1')).slice(0, 3);
}
