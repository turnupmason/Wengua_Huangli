/**
 * 八字合婚：各法逐项结论，并列不合并（两书口径不同处不替作者统一）。
 * 依据：B080《八字合婚》第二章查表类合婚法（纳音、属相、吕才九宫）、第九章婚凶年与嫁娶月、配婚年表、神煞起法；
 * B050《剋择讲义》嫁娶六十女；B079 臞仙吕才游年类名。知识稿 docs/knowledge/bazi/B080-八字合婚.md。
 * 表格数据从 docs/sources/data/B080-hehun.json、B080-peihun.json、B050-60nv.json 读入（与知识库同源，不另抄一份）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { CHONG, GAN, ZHI, ke, xing, zhiAt, zi } from './ganzhi';

export interface HehunPerson { y: number; m: number; d: number; /** 出生时（0–23），不知可省 */ hh?: number | null }
export interface Bazi { year: string; month: string; day: string; time: string | null; nayin: string; yearSolar: number }
export interface HehunTables {
  hehun: { nayin_hehun: { grade: Record<string, string> }; shengxiao: { he: string[]; hai: string[]; chong: string[] }; lvcai_jiugong: { hehun_tu: Record<string, string>; lvcai_youan: Record<string, string> } };
  peihun: { hun_xiong_nian: { male: Record<string, string>; female: Record<string, string> }; jiaqu_yue: { groups: Record<string, Record<string, number[]>> }; pei_hun_nian: { male: Record<string, { pei: string[] }>; female: Record<string, { pei: string[] }> } };
  nv60: { women: { nv: string; pages: string; months: Record<string, number[]>; chanji: string; fuxing: string; ji: Record<string, string>; pei: string[] }[] };
}
export type Verdict = '吉' | '中' | '凶' | '资料';
export interface HehunItem { method: string; src: string; verdict: Verdict; text: string }
export interface HehunResult { male: Bazi; female: Bazi; items: HehunItem[] }

/** 四柱（年按立春分界；不知时辰则时柱空）。 */
export function baziOf(p: HehunPerson): Bazi {
  const ec = Solar.fromYmdHms(p.y, p.m, p.d, p.hh ?? 12, 0, 0).getLunar().getEightChar();
  const year = ec.getYear() as string;
  // 立春前出生，命年属上一年。
  const yearSolar = p.y - (JIAZI_YEAR(p.y) === year ? 0 : 1);
  return { year, month: ec.getMonth(), day: ec.getDay(), time: p.hh == null ? null : ec.getTime(), nayin: ec.getYearNaYin(), yearSolar };
}
const JIAZI_YEAR = (y: number) => GAN[(((y - 4) % 10) + 10) % 10] + ZHI[(((y - 4) % 12) + 12) % 12];
const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const months = (ms: number[]) => ms.map((m) => `${MONTH_CN[m]}月`).join('、');

/** 吕才九宫：男宫 =(1900 − 年) mod 9 + 1，女宫 =(年 − 1905) mod 9 + 1（B080 表 1925–1984 推出，整理者口径）。 */
export function lvcaiGong(year: number): { male: number; female: number } {
  const m9 = (a: number) => ((a % 9) + 9) % 9;
  return { male: m9(1900 - year) + 1, female: m9(year - 1905) + 1 };
}

const pair = (list: string[], a: string, b: string) => list.some((s) => s === a + b || s === b + a);

export function hehun(male: HehunPerson, female: HehunPerson, t: HehunTables): HehunResult {
  const M = baziOf(male);
  const F = baziOf(female);
  const items: HehunItem[] = [];
  const add = (method: string, src: string, verdict: Verdict, text: string) => items.push({ method, src, verdict, text });
  const mz = M.year[1];
  const fz = F.year[1];

  // 1. 纳音合婚（B080 p038–p039）
  const mx = M.nayin.slice(-1);
  const fx = F.nayin.slice(-1);
  const g = t.hehun.nayin_hehun.grade[mx + fx] ?? '';
  add('纳音合婚', 'B080 p038–p039', g.startsWith('吉') ? '吉' : g.startsWith('中') ? '中' : '凶', `男${M.nayin}（${mx}）、女${F.nayin}（${fx}）：${g}。作者评此法最浅薄，不可单用。`);

  // 2. 属相合婚（B080 p040–p042、p206）
  const sx = t.hehun.shengxiao;
  const maleKeFemale = ke(xing(mz), xing(fz));
  if (pair(sx.he, mz, fz)) add('属相合婚', 'B080 p040', '吉', `${mz}${fz}六合，宜。`);
  else if (pair(sx.chong, mz, fz)) add('属相合婚', 'B080 p040–p052', maleKeFemale ? '中' : '凶', `${mz}${fz}六冲，最不稳定（清代北京命馆：属相冲犯者不成亲）。${maleKeFemale ? '男生肖五行克女生肖，书 p206 称不算忌。' : ''}`);
  else if (pair(sx.hai, mz, fz)) add('属相合婚', 'B080 p040–p042', maleKeFemale ? '中' : '凶', `${mz}${fz}六害，忌。${maleKeFemale ? '男生肖五行克女生肖，书 p206 称不算忌。' : ''}`);
  else if (pair(['丑戌'], mz, fz)) add('属相合婚', 'B080 p041', '凶', '丑戌相刑，忌（书只举此例）。');
  else add('属相合婚', 'B080 p040', '中', `${mz}${fz}无合、冲、害、刑。`);

  // 3. 吕才九宫（B080 p042–p044；类名按 B079 臞仙吕才游年）
  const mg = lvcaiGong(M.yearSolar).male;
  const fg = lvcaiGong(F.yearSolar).female;
  const mgx = mg === 5 ? 2 : mg;
  const fgx = fg === 5 ? 8 : fg;
  const key = `${mgx}-${fgx}`;
  const grade = t.hehun.lvcai_jiugong.hehun_tu[key] ?? (key === '9-9' ? '中婚' : '');
  const cls = t.hehun.lvcai_jiugong.lvcai_youan[key] ?? (key === '9-9' ? '归魂' : '');
  add('吕才九宫合婚', 'B080 p042–p044；类名 B079', grade === '上婚' ? '吉' : grade === '中婚' ? '中' : '凶', `男${mg}宫${mg === 5 ? '（寄坤二，通行说法）' : ''}、女${fg}宫${fg === 5 ? '（寄艮八，书 p054）' : ''}：${grade}（${cls}）。宫数按立春年。`);

  // 4. 配婚年表（B080 p223–p228）
  const pm = t.peihun.pei_hun_nian.male[M.year]?.pei ?? [];
  const pf = t.peihun.pei_hun_nian.female[F.year]?.pei ?? [];
  const a = pm.includes(F.year);
  const b = pf.includes(M.year);
  add('配婚年表', 'B080 p223–p228', a || b ? '吉' : '资料', `男${M.year}宜配女：${pm.join('、') || '—'}；女${F.year}宜配男：${pf.join('、') || '—'}。${a && b ? '两表皆列。' : a ? '男表列入，女表未列。' : b ? '女表列入，男表未列。' : '两表皆未列（书只列「配」一级，未列不等于不合）。'}`);

  // 5. 婚凶年、嫁娶月（B080 p223，以女方为准）；B050 男厄娶妻之年并列
  add('婚凶年', 'B080 p223；B050 附表', '资料', `男命忌${t.peihun.hun_xiong_nian.male[mz]}年结婚（B050「男厄娶妻之年」作${zhiAt(zi(mz) + 7)}年，两说并列）；女命忌${t.peihun.hun_xiong_nian.female[fz]}年（与红鸾同位，B050 称「女产忌年」）。`);
  const grp = Object.entries(t.peihun.jiaqu_yue.groups).find(([k]) => k.includes(fz))![1];
  add('嫁娶月', 'B080 p223（以女方为准）', '资料', Object.entries(grp).map(([k, v]) => `${k}${months(v)}`).join('；') + '（农历月）。');

  // 6. 孤辰寡宿（年支三会）
  const GUCHEN: Record<string, [string, string]> = { 亥: ['寅', '戌'], 子: ['寅', '戌'], 丑: ['寅', '戌'], 寅: ['巳', '丑'], 卯: ['巳', '丑'], 辰: ['巳', '丑'], 巳: ['申', '辰'], 午: ['申', '辰'], 未: ['申', '辰'], 申: ['亥', '未'], 酉: ['亥', '未'], 戌: ['亥', '未'] };
  const gu = (b: Bazi, who: string, key: 0 | 1) => {
    const [gc, gs] = GUCHEN[b.year[1]];
    const others = [b.month[1], b.day[1], b.time?.[1]].filter(Boolean) as string[];
    const hit = others.includes(key === 0 ? gc : gs);
    return `${who}孤辰${gc}、寡宿${gs}${hit ? `；${key === 0 ? '孤辰' : '寡宿'}见于本命月日时支` : ''}`;
  };
  const guHit = (b: Bazi, key: 0 | 1) => [b.month[1], b.day[1], b.time?.[1]].includes(GUCHEN[b.year[1]][key]);
  add('孤辰寡宿', 'B080 p185–186', guHit(M, 0) || guHit(F, 1) ? '凶' : '资料', `${gu(M, '男', 0)}；${gu(F, '女', 1)}。男忌孤辰、女忌寡宿。`);

  // 7. 需排盘的几条（B080 第三章、第六章）
  const GANHE = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
  const dz = [M.day[1], F.day[1]];
  const rel = [] as string[];
  if (GANHE.some((s) => s.includes(M.day[0]) && s.includes(F.day[0]) && M.day[0] !== F.day[0])) rel.push(`日干${M.day[0]}${F.day[0]}五合`);
  if (CHONG(dz[0]) === dz[1]) rel.push(`日支${dz.join('')}相冲（配偶宫逢冲）`);
  if (pair(sx.he, dz[0], dz[1])) rel.push(`日支${dz.join('')}六合`);
  if (CHONG(M.month[1]) === F.month[1]) rel.push(`生月支${M.month[1]}${F.month[1]}相冲（书 p041：比生年冲影响更大）`);
  add('四柱对看', 'B080 p041、p197–p213', rel.some((r) => r.includes('冲')) ? '凶' : rel.length ? '吉' : '资料', `男 ${[M.year, M.month, M.day, M.time ?? '—'].join(' ')}；女 ${[F.year, F.month, F.day, F.time ?? '—'].join(' ')}。${rel.length ? `${rel.join('；')}。` : '日柱、生月无合冲。'}用神互补、十神协调须师傅看旺衰后判断，程序不代判。`);
  const YINCHA = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
  const GULUAN = ['乙巳', '丁巳', '辛亥', '戊申', '壬寅', '戊午', '壬子', '丙午'];
  const KUIGANG = ['壬辰', '庚戌', '庚辰', '戊戌'];
  const sha = (b: Bazi, who: string) => [
    YINCHA.includes(b.day) && `${who}日柱${b.day}阴差阳错`,
    b.time && GULUAN.includes(b.day) && GULUAN.includes(b.time) && `${who}日时皆孤鸾`,
    KUIGANG.includes(b.day) && `${who}日柱${b.day}魁罡`,
  ].filter(Boolean) as string[];
  const shas = [...sha(M, '男'), ...sha(F, '女')];
  add('婚姻神煞', 'B080 p172、p188–p189', shas.length ? '凶' : '资料', shas.join('；') || '日柱不带阴差阳错、魁罡；孤鸾（日时皆在）未见。');

  // 8. B050 六十女（为女命择嫁娶日用）
  const nv = t.nv60.women.find((w) => w.nv === F.year);
  if (nv) add('六十女（剋择讲义）', `B050 ${nv.pages}`, '资料', `女${nv.nv}：大利月${months(nv.months['大利'] ?? [])}，吉利月${months(nv.months['吉利'] ?? [])}，妨翁姑${months(nv.months['妨翁姑'] ?? [])}，妨父母${months(nv.months['妨父母'] ?? [])}；夫星${nv.fuxing}；产忌${nv.chanji}年。${Object.entries(nv.ji).map(([k, v]) => `${k}：${v}`).join('；')}。`);
  return { male: M, female: F, items };
}
