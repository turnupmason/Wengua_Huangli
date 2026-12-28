/** 求助电话：人在哪里、打哪几个。单独一份，不带认词表（qiuzhu.ts）：网断了、表还没到，号码那一行也在（ui/HelpLine.tsx）。 */
import { US_TZ } from './products';

/** 是哪一样，各是什么意思见 qiuzhu.ts。 */
export type HelpKind = /** 噎着、卡着喉咙 */ 'choke' | /** 孩子、老人被人打、饿着、关着 */ 'abuse' | /** 割伤了自己、在流血 */ 'bleed' | /** 人在水里 */ 'water' | /** 着火 */ 'fire' | 'lost' | 'job' | 'wound' | 'life' | 'hurt' | 'assault' | 'bully' | 'scam' | 'poison' | 'vet' | 'harm' | 'photo' | 'park' | 'ill' | 'doctor' | 'debt' | 'money' | 'meet' | /** 煤气、炭火 */ 'gas' | /** 自己烧炭、开煤气，人已经在里面的 */ 'fume' | /** 上吊、溺水、跳楼，刚救下来的 */ 'cpr' | /** 触电 */ 'shock' | /** 吸毒、断不掉 */ 'drug' | /** 正有危险、分不清是哪类：总卡 */ 'danger' | /** 火、水、电梯、山上困住 */ 'trap';
export interface CrisisText { head: string; near: string; danger: string; /** 被打、被侵害的另有专线 */ tel: { label: string; tel: string }[] }
export type Tel = CrisisText['tel'][number];
export type HelpRegion = 'cn' | 'us' | 'ca' | 'on' | 'uk' | 'au' | 'hk' | 'tw' | 'sg' | 'eu' | 'jp' | 'mo' | 'my' | 'th' | 'vn' | 'kh' | 'mm' | 'id' | 'ph' | 'kr' | 'ae' | 'nz' | 'za';
/** 欧盟二十七国的时区。 */
const EU_TZ = /^Europe\/(?:Paris|Berlin|Busingen|Madrid|Rome|Amsterdam|Brussels|Luxembourg|Vienna|Stockholm|Copenhagen|Helsinki|Mariehamn|Dublin|Lisbon|Athens|Warsaw|Prague|Bratislava|Budapest|Bucharest|Sofia|Zagreb|Ljubljana|Malta|Vilnius|Riga|Tallinn|Nicosia)$|^Asia\/(?:Nicosia|Famagusta)$|^Atlantic\/(?:Canary|Madeira|Azores)$|^Africa\/Ceuta$/;
const MORE_TZ: [HelpRegion, RegExp][] = [['mo', /^Asia\/Maca[uo]$/], ['my', /^Asia\/(?:Kuala_Lumpur|Kuching)$/], ['th', /^Asia\/Bangkok$/], ['vn', /^Asia\/(?:Ho_Chi_Minh|Saigon|Hanoi)$/], ['kh', /^Asia\/Phnom_Penh$/], ['mm', /^Asia\/(?:Yangon|Rangoon)$/], ['id', /^Asia\/(?:Jakarta|Pontianak|Makassar|Ujung_Pandang|Jayapura)$/], ['ph', /^Asia\/Manila$/], ['kr', /^Asia\/Seoul$|^ROK$/], ['ae', /^Asia\/Dubai$/], ['nz', /^Pacific\/(?:Auckland|Chatham)$|^NZ/], ['za', /^Africa\/Johannesburg$/]];
/** 人在哪里：只看手机的时区，不看「办事地」和假日设置（在美国替广东的婚礼挑日子，出事打的还是 911）。认不出的不猜，给空。 */
export function helpRegion(tz: string): HelpRegion | '' {
  if (US_TZ.test(tz)) return 'us';
  if (/^America\/Toronto$|^Canada\/Eastern$/.test(tz)) return 'on'; // 安大略省；魁北克多半也报这个时区，两条热线都打得通
  if (/^Canada\/|^America\/(?:Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Calgary|Glace_Bay|Goose_Bay|Thunder_Bay|Nipigon|Rankin_Inlet|Inuvik|Dawson|Swift_Current)/.test(tz)) return 'ca';
  if (/^Europe\/(?:London|Belfast)$|^GB/.test(tz)) return 'uk';
  if (EU_TZ.test(tz)) return 'eu';
  if (/^Australia\//.test(tz)) return 'au';
  if (/^Asia\/(?:Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)$|^PRC$/.test(tz)) return 'cn';
  return tz === 'Asia/Hong_Kong' || tz === 'Hongkong' ? 'hk' : tz === 'Asia/Taipei' || tz === 'ROC' ? 'tw' : tz === 'Asia/Singapore' || tz === 'Singapore' ? 'sg' : tz === 'Asia/Tokyo' || tz === 'Japan' ? 'jp' : MORE_TZ.find(([, re]) => re.test(tz))?.[0] ?? '';
}
/**
 * 各地电话：mind 心理热线，sick 急救，cop 报警，home 家暴求助。每个号码都在官方页面上核过，2026-12-26；没核到的不写。改号码要连来源、日期一起改。
 */
export const TEL: Record<HelpRegion, { mind?: Tel; sick: Tel; cop: Tel; home?: Tel; /** 性侵 */ rape?: Tel; /** 未成年人 */ youth?: Tel; /** 孩子受虐 */ kid?: Tel; /** 老人受虐 */ old?: Tel; /** 防骗 */ fraud?: Tel; /** 火警：和急救同一个号的不写 */ fire?: Tel }> = {
  // 12356：nhc.gov.cn/yzygj/c100068/202412/49a1a65386cd4be582d4702fd0926ee8.shtml（每天不少于 18 小时）；120：nhc.gov.cn《院前医疗急救管理办法》；110、12338：chinapeace.gov.cn/chinapeace/c100007/2020-11/25/content_12418865.shtml
  cn: { mind: { label: '心理援助热线', tel: '12356' }, sick: { label: '急救', tel: '120' }, cop: { label: '报警', tel: '110' }, home: { label: '妇女维权', tel: '12338' }, youth: { label: '青少年热线', tel: '12355' }, fraud: { label: '反诈专线', tel: '96110' }, fire: { label: '火警', tel: '119' } },
  // 12355：news.cn/politics/20240219/19121e8279884f219b6e52cf3a4622a0/c.html（共青团的青少年服务热线）；96110：sz.gov.cn/hdjl/ywzsk/gaj/xz/content/post_10671144.html（公安的预警劝阻专线，不是报案电话，所以排在 110 后面）
  // 119：public.zhengzhou.gov.cn/D20X/155325.jhtml
  // 988lifeline.org；thehotline.org（页上同时写 911）
  us: { mind: { label: '心理危机热线', tel: '988' }, sick: { label: '急救', tel: '911' }, cop: { label: '报警', tel: '911' }, home: { label: '家暴求助', tel: '1-800-799-7233' }, rape: { label: '性侵求助', tel: '1-800-656-4673' }, kid: { label: '孩子受虐求助', tel: '1-800-422-4453' }, old: { label: '老人受虐转介', tel: '1-800-677-1116' } },
  // 孩子：childwelfare.gov/how-report-child-abuse-and-neglect（Childhelp，24 小时，指到当地受理的地方）；老人：hhs.gov/answers/programs-for-families-and-children/how-do-i-report-elder-abuse（工作日），2026-12-27 核
  // 性侵求助是 RAINN 的全国热线：justice.gov/ovw/sexual-assault、womenshealth.gov/relationships-and-safety/sexual-assault-and-rape/sexual-assault（两页都写 800-656-4673，24 小时），2026-12-26 核
  // 988.ca；canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html（家暴热线各省不同，只写核到的安大略省）
  ca: { mind: { label: '心理危机热线', tel: '988' }, sick: { label: '急救', tel: '911' }, cop: { label: '报警', tel: '911' } },
  // 安大略省：awhl.org（Assaulted Women's Helpline，24 小时，两百多种语言）；trccmwar.ca、toronto.ca/…/get-help-ipv/（Toronto Rape Crisis Centre，24 小时），2026-12-26 核
  on: { mind: { label: '心理危机热线', tel: '988' }, sick: { label: '急救', tel: '911' }, cop: { label: '报警', tel: '911' }, home: { label: '家暴求助', tel: '1-866-863-0511' }, rape: { label: '性侵求助', tel: '416-597-8808' } },
  // samaritans.org/how-we-can-help/contact-samaritan/；nhs.uk/mental-health/…/help-for-suicidal-thoughts/（999）；gov.uk/guidance/domestic-abuse-how-to-get-help（英格兰的家暴热线）
  uk: { mind: { label: '心理热线', tel: '116-123' }, sick: { label: '急救', tel: '999' }, cop: { label: '报警', tel: '999' }, home: { label: '家暴求助', tel: '0808-2000-247' } },
  // lifeline.org.au；1800respect.org.au（两页都写 000）
  au: { mind: { label: '心理危机热线', tel: '13-11-14' }, sick: { label: '急救', tel: '000' }, cop: { label: '报警', tel: '000' }, home: { label: '家暴求助', tel: '1800-737-732' } },
  // info.gov.hk/gia/general/202511/04/P2025110400499.htm（18111，24 小时）；swd.gov.hk/storage/asset/section/180/tc/family/Victims_of_SCB_Cases-SimplifiedChinese_and_English.pdf（2343 2255，危急打 999）
  hk: { mind: { label: '情绪通热线', tel: '18111' }, sick: { label: '急救', tel: '999' }, cop: { label: '报警', tel: '999' }, home: { label: '家庭求助（社会福利署）', tel: '2343-2255' }, fraud: { label: '防骗易', tel: '18222' } },
  // 18222：police.gov.hk/ppp_tc/04_crime_matters/adcc/（24 小时）
  // mohw.gov.tw/CH/np-23-1.html（1925、113，都是 24 小时）；nfa.gov.tw/cht/index.php?code=list&flag=detail&ids=66&article_id=795（119、110）
  tw: { mind: { label: '安心专线', tel: '1925' }, sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '110' }, home: { label: '保护专线', tel: '113' }, fraud: { label: '反诈骗专线', tel: '165' } },
  // 165：moi.gov.tw/News_Content.aspx?n=4&s=338693
  // sos.org.sg（1767，24 小时；995）；msf.gov.sg/what-we-do/domestic-violence-support（1800-777-0000、999）
  sg: { mind: { label: '心理危机热线', tel: '1767' }, sick: { label: '急救', tel: '995' }, cop: { label: '报警', tel: '999' }, home: { label: '家暴求助', tel: '1800-777-0000' }, fraud: { label: '防骗热线', tel: '1799' } },
  // 1799：scamshield.gov.sg/check-for-scams/scamshield-helpline/（24 小时）
  // mhlw.go.jp/mamorouyokokoro/（よりそいホットライン，24 小时，有外语；24時間子供SOSダイヤル）；city.yokohama.lg.jp/lang/residents/living-guide/emergency/110-119.html（110、119，119 有中文）；gender.go.jp/policy/no_violence/no_violence_act/pdf/leaflet_r6_ura.pdf（DV相談＋）
  jp: { mind: { label: '心理热线', tel: '0120-279-338' }, sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '110' }, home: { label: '家暴求助', tel: '0120-279-889' }, youth: { label: '孩子求助', tel: '0120-0-78310' } },
  // digital-strategy.ec.europa.eu/en/policies/112（欧盟各国都能打，免费，警察、救护车都接）；心理、家暴热线各国不同，不写
  eu: { sick: { label: '急救', tel: '112' }, cop: { label: '报警', tel: '112' } },
  // 以下十二处（mang5b）报警、急救各一个，心理、家暴热线没核到的不写（澳门、马来西亚、泰国、菲律宾、新西兰后来补核了，来源写在各行上）。中国使领馆网页和 gov.uk 出行提示「Getting help」对过，2026-12-26；两边不一样的照使领馆写
  // 澳门：gov.mo/zh-hans/services/ps-1486/ps-1486a/（999）、ps-1526/（119、120）
  // 心理：ssm.gov.mo/portal1/mentalhealth（明爱生命热线，24 小时）；家暴：portal.dsedj.gov.mo/webdsejspace/site/stucounselling/index.jsp?con=hotline（社会工作局专线，页上没写时间），2026-12-26 核
  mo: { mind: { label: '生命热线', tel: '2852-5222' }, home: { label: '家暴求助', tel: '2823-3030' }, sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '999' } },
  // gov.uk/foreign-travel-advice/malaysia/getting-help（火警 994）
  // 心理：befrienders.org.my（24 小时）；家暴：kpwkm.gov.my/assets/documents/SOALAN LAZIM (FAQ).pdf（Talian Kasih，24 小时），2026-12-26 核
  my: { mind: { label: '心理热线', tel: '03-7627-2929' }, home: { label: '家暴求助', tel: '15999' }, sick: { label: '急救', tel: '999' }, cop: { label: '报警', tel: '999' }, fire: { label: '火警', tel: '994' } },
  // th.china-embassy.gov.cn/zgqz/1w1/202604/t20260424_11899131.html；gov.uk 同（火警 199）
  // 心理：thailand.go.th/event-detail/--3---24-（精神卫生厅，24 小时），2026-12-26 核；家暴热线的官方页没打开，不写
  th: { mind: { label: '心理热线', tel: '1323' }, sick: { label: '急救', tel: '1669' }, cop: { label: '报警', tel: '191' }, fire: { label: '火警', tel: '199' } },
  // gov.uk/foreign-travel-advice/vietnam/getting-help
  vn: { sick: { label: '急救', tel: '115' }, cop: { label: '报警', tel: '113' }, fire: { label: '火警', tel: '114' } },
  // kh.china-embassy.gov.cn/lsfws/lsbh/202606/t20260620_11949230.htm（匪警 117、急救 119、火警 118）
  kh: { sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '117' }, fire: { label: '火警', tel: '118' } },
  // gov.uk/foreign-travel-advice/myanmar/getting-help
  mm: { sick: { label: '急救', tel: '192' }, cop: { label: '报警', tel: '199' }, fire: { label: '火警', tel: '191' } },
  // denpasar.china-consulate.gov.cn/chn/tztx/202404/t20240430_11291643.htm（110、119）；gov.uk 火警 112
  id: { sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '110' }, fire: { label: '火警', tel: '112' } },
  // ph.china-embassy.gov.cn/lsfw/202601/t20260122_11843596.htm；gov.uk 同
  // 心理：pna.gov.ph/article/christmas-isnt-merry-for-everyone-heres-how-to-help（NCMH，24 小时），2026-12-26 核；家暴热线的官方页没打开，不写
  ph: { mind: { label: '心理热线', tel: '1553' }, sick: { label: '急救', tel: '911' }, cop: { label: '报警', tel: '911' } },
  // gov.uk/foreign-travel-advice/south-korea/getting-help
  kr: { sick: { label: '急救', tel: '119' }, cop: { label: '报警', tel: '112' } },
  // ae.china-embassy.gov.cn/lsyw/54321/54431/202408/t20240802_11465512.htm（999）；gov.uk 急救 998、火警 997
  ae: { sick: { label: '急救', tel: '998' }, cop: { label: '报警', tel: '999' }, fire: { label: '火警', tel: '997' } },
  // nz.china-embassy.gov.cn/lsfw/zytz/202304/t20230411_11057298.htm；gov.uk 同
  // 心理：1737.org.nz/contact；家暴：police.govt.nz/advice/family-violence/help（Are You OK），都是 24 小时，2026-12-26 核
  nz: { mind: { label: '心理热线', tel: '1737' }, home: { label: '家暴求助', tel: '0800-456-450' }, sick: { label: '急救', tel: '111' }, cop: { label: '报警', tel: '111' } },
  // gov.uk/foreign-travel-advice/south-africa/getting-help
  za: { sick: { label: '急救', tel: '10177' }, cop: { label: '报警', tel: '10111' } },
};
/** 「想找人说说话」的那一颗；没核到的地方给空。 */
export const mindLine = (region: HelpRegion | ''): Tel | undefined => (region ? TEL[region].mind : undefined);
/** 外交部全球领事保护与服务应急热线（24 小时）：us.china-embassy.gov.cn/lsfw/lsxz/lstx/202512/t20251218_11775374.htm，2026-12-26 核。 */
export const CONSUL: Tel = { label: '中国领事保护热线', tel: '+86-10-12308' };
/** 同一个号码管几样的（911、999）并成一颗钮：「急救、报警 911」。 */
export const join = (xs: (Tel | undefined)[]): Tel[] => xs.reduce<Tel[]>((l, x) => { const same = x && l.find((y) => y.tel === x.tel); if (same) same.label = `${same.label}、${x.label}`; else if (x) l.push({ ...x }); return l; }, []);
/** 没认出来先问一声的那屏，一打开就摆着的几颗（mang3）。 */
export const quickTel = (region: HelpRegion | ''): Tel[] => { const t = region ? TEL[region] : null; return t ? join([t.cop, t.sick, t.fire, t.mind]) : [CONSUL]; };
