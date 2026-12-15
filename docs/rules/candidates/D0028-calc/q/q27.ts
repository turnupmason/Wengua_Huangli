// Q27 除白蚁灭鼠：天狗日（满日）、暗金伏断日作「所用」（B014-J4-06、J4-01；暗金伏断推法照 r14 s7_j4.ts）
import { diff, show, EVENTS } from '../lib';
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const QIZHENG: Record<string, string> = { 日: '房虚昴星', 月: '心危毕张', 火: '尾室觜翼', 水: '箕壁参轸', 木: '角斗奎井', 金: '亢娄牛鬼', 土: '氐女胃柳' };
const START: Record<string, string> = { 日: '虚', 月: '鬼', 火: '箕', 水: '毕', 木: '氐', 金: '奎', 土: '翼' };
const FUDUAN = '虚斗室女箕房角张鬼觜胃壁';
const yearNo = (f: any) => { const y = +f.date.slice(0, 4); return [y, y - 1].find((c) => JIAZI[(((c - 1984) % 60) + 60) % 60] === f.yearGanzhi)!; };
const nianXiu = (y: number) => XIU28[(XIU28.indexOf('毕') + y - 1684) % 28];
const anjinZhi = (star: string, book: boolean) => { const s = book && star === '火' ? XIU28.indexOf(START['水']) : XIU28.indexOf(START[star]); return [...Array(12).keys()].filter((n) => '亢娄牛鬼'.includes(XIU28[(s + n) % 28])).map((n) => ZHI[n]); };
const isAnjin = (f: any, book: boolean) => { const xiu = nianXiu(yearNo(f)); const star = Object.keys(QIZHENG).find((k) => QIZHENG[k].includes(xiu))!; return anjinZhi(star, book).includes(f.zhi) && FUDUAN[ZHI.indexOf(f.zhi)] === f.xiu; };
const r: any = EVENTS.find((e) => e.id === 'chuchong');
const m0 = r.match;
const run = (tag: string, hit: (f: any) => boolean) => {
  r.match = (f: any) => m0(f) ?? (hit(f) ? { top: false, reason: '天狗日或暗金伏断日，塞鼠穴所用' } : null);
  try { show(tag, diff({}, ['chuchong'], hit)); } finally { r.match = m0; }
};
run('Q27 天狗日（满日）', (f) => f.jianchu === '满');
run('Q27 暗金伏断（推法，2028 寅酉）', (f) => isAnjin(f, false));
run('Q27 暗金伏断（书例，2028 辰亥）', (f) => isAnjin(f, true));
run('Q27-A 天狗日＋暗金伏断推法', (f) => f.jianchu === '满' || isAnjin(f, false));
run('Q27-B 天狗日＋暗金伏断书例', (f) => f.jianchu === '满' || isAnjin(f, true));
