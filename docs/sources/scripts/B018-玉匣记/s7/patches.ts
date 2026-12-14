/**
 * B018 S7：刻本（汇刊本《增补选择通书玉匣记》上卷）与现行 apps/huangli/server/yuxiaji.ts 不同之处的「假设改法」。
 * 只在 vite-node 运行时由 vite.config.ts 的插件在内存里改源码，**不改仓库里的文件**。
 * 每条：after＝从哪一行之后找（限定在某个入口里）、find→replace；touch＝只算可能受影响的日子；events＝要比的入口。
 * 编号与 docs/rules/candidates/B018-buqi.md 一致。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
type F = { ganzhi: string; gan: string; monthNo: number; lunarMonth: number; lunarDay: number; lunarMonthDays: number };
export interface Patch { note: string; edits: { after?: string; find: string; replace: string }[]; touch: (f: F) => boolean; events: string[] }
const gz = (...a: string[]) => (f: F) => a.includes(f.ganzhi);
const ZS_EVENTS = ['anzang', 'pochou', 'shoumu', 'shengji', 'rulian', 'chubin'];

export const PATCHES: Record<string, Patch> = {
  'C-B018-01': {
    note: '祈福还愿：刻本「甲子乙丑日」同条（上卷 1a），甲子＝大吉',
    edits: [{ find: "['乙丑', '大吉', '诸神在地，若人建醮还愿", replace: "['甲子乙丑', '大吉', '诸神在地，若人建醮还愿" }],
    touch: gz('甲子'), events: ['qifu'],
  },
  'C-B018-02': {
    note: '求子：甲子条也有「求男乞女」（上卷 1a）',
    edits: [{ find: "const QIUSI = ganzhiList('乙丑丁卯戊辰己巳壬申')", replace: "const QIUSI = ganzhiList('甲子乙丑丁卯戊辰己巳壬申')" }],
    touch: gz('甲子'), events: ['qiusi'],
  },
  'C-B018-03': {
    note: '长短星：刻本八月初四初五十八十九、九月初二初四十六十七、十一月十一廿二（上卷 41a）',
    edits: [{ find: '8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22]', replace: '8: [4, 5, 18, 19], 9: [2, 4, 16, 17], 10: [1, 14], 11: [11, 22]' }],
    touch: (f) => [8, 9, 11].includes(Math.abs(f.lunarMonth)) && [2, 3, 4, 11, 12].includes(f.lunarDay), events: ['qiyue', 'shoucai', 'caiyi'],
  },
  'C-B018-04': {
    note: '杨公忌：刻本六月只初三（上卷 42b），去掉初二',
    edits: [{ find: '6: [2, 3], 7: [1, 29]', replace: '6: [3], 7: [1, 29]' }],
    touch: (f) => Math.abs(f.lunarMonth) === 6 && f.lunarDay === 2, events: ['ALL'],
  },
  'C-B018-05': {
    note: '重丧：刻本三、九月作己（上卷 38a 逐月凶星总局），现行作戊',
    edits: [{ find: "const ZHONGSANG = '甲乙戊丙丁己庚辛戊壬癸己'", replace: "const ZHONGSANG = '甲乙己丙丁己庚辛己壬癸己'" }],
    touch: (f) => [3, 9].includes(f.monthNo) && '戊己'.includes(f.gan), events: ZS_EVENTS,
  },
  'C-B018-06': {
    note: '签约：立契交易吉日第十五个刻本作己未（上卷 52b），整理本重出乙未',
    edits: [{ after: "id: 'qiyue'", find: '丁未，乙未，甲寅', replace: '丁未，己未，甲寅' }],
    touch: gz('己未'), events: ['qiyue'],
  },
  'C-B018-07': {
    note: '应试七月：刻本辛未、乙未（上卷 47b），整理本作丁未',
    edits: [{ find: "7: EXAM('辛未，丁未')", replace: "7: EXAM('辛未，乙未')" }],
    touch: (f) => f.monthNo === 7 && ['乙未', '丁未'].includes(f.ganzhi), events: ['kaoshi'],
  },
  'C-B018-08': {
    note: '裁衣：合帐裁衣吉日刻本有乙亥（上卷 56a）',
    edits: [{ after: "id: 'caiyi'", find: '甲戌，丙子', replace: '甲戌，乙亥，丙子' }],
    touch: gz('乙亥'), events: ['caiyi'],
  },
  'C-B018-09': {
    note: '修造：起造吉日刻本有己酉（上卷 54a）',
    edits: [{ find: "const QIZAO = ganzhiList('己巳，辛未，甲戌，乙亥，乙酉，壬子", replace: "const QIZAO = ganzhiList('己巳，辛未，甲戌，乙亥，乙酉，己酉，壬子" }],
    touch: gz('己酉'), events: ['xiuzao'],
  },
  'C-B018-10': {
    note: '盖屋：刻本癸未、乙未、乙未……乙酉、己酉、己亥；合两本作去乙亥、加乙未、己酉（上卷 54a）',
    edits: [
      { after: "id: 'gaiwu'", find: '癸未，己未，乙亥，甲申', replace: '癸未，己未，乙未，甲申' },
      { after: "id: 'gaiwu'", find: '乙酉，己亥', replace: '乙酉，己酉，己亥' },
    ],
    touch: gz('乙亥', '乙未', '己酉'), events: ['gaiwu'],
  },
  'C-B018-11': {
    note: '定磉：刻本甲戌、乙亥、戊寅（上卷 54b），整理本作己亥（与后文己亥重出）',
    edits: [{ after: "id: 'dingsang'", find: '甲戌，己亥，戊寅', replace: '甲戌，乙亥，戊寅' }],
    touch: gz('乙亥'), events: ['dingsang'],
  },
  'C-B018-12': {
    note: '受封：袭爵受封吉日刻本有戊子（上卷 47b）',
    edits: [{ after: "id: 'shoufeng'", find: '甲申，辛卯', replace: '甲申，戊子，辛卯' }],
    touch: gz('戊子'), events: ['shoufeng'],
  },
  'C-B018-13': {
    note: '下秧：刻本有甲午（上卷 58a）',
    edits: [{ after: "id: 'xiayang'", find: '庚寅，甲辰', replace: '庚寅，甲午，甲辰' }],
    touch: gz('甲午'), events: ['xiayang'],
  },
  'C-B018-14': {
    note: '建马厩：作马枋吉日刻本乙亥（上卷 63b），整理本作己亥',
    edits: [{ after: "id: 'majiu'", find: '辛未，己亥，己卯', replace: '辛未，乙亥，己卯' }],
    touch: gz('乙亥', '己亥'), events: ['majiu'],
  },
  'C-B018-15': {
    note: '买鸡鸭鹅：刻本有甲辰（上卷 65a；整理本作「甲亥」不成立）',
    edits: [{ after: "id: 'maiqin'", find: '丁未，乙巳', replace: '丁未，甲辰，乙巳' }],
    touch: gz('甲辰'), events: ['maiqin'],
  },
  'C-B018-16': {
    note: '养猫：纳猫吉日刻本有庚子（上卷 65a）',
    edits: [{ after: "id: 'namao'", find: '庚午，壬子', replace: '庚午，庚子，壬子' }],
    touch: gz('庚子'), events: ['namao'],
  },
  'C-B018-17': {
    note: '养狗：纳犬吉日刻本壬午（上卷 65a；整理本作「壬癸」不成立）',
    edits: [{ after: "id: 'naquan'", find: '辛已，壬癸', replace: '辛已，壬午' }],
    touch: gz('壬午'), events: ['naquan'],
  },
  'C-B018-18': {
    note: '作厕：天聋日刻本丙子（上卷 58b），整理本作甲子',
    edits: [{ find: "const TIANLONG = ganzhiList('甲子，丙寅", replace: "const TIANLONG = ganzhiList('丙子，丙寅" }],
    touch: gz('甲子', '丙子'), events: ['zuoce'],
  },
  'C-B018-19': {
    note: '分家：八月刻本乙亥、己亥（上卷 53b），整理本乙亥重出',
    edits: [{ find: '甲戌，乙亥，乙亥，庚申', replace: '甲戌，乙亥，己亥，庚申' }],
    touch: (f) => f.monthNo === 8 && f.ganzhi === '己亥', events: ['fenjia'],
  },
  'C-B018-20': {
    note: '斩草破土七月：刻本加癸卯、丙午、乙卯，无癸丑（上卷 60a）',
    edits: [{ find: "7: ganzhiList('甲子，丁卯，己卯，壬午，辛卯，壬辰，甲辰，癸丑')", replace: "7: ganzhiList('甲子，丁卯，己卯，壬午，辛卯，壬辰，癸卯，甲辰，丙午，乙卯')" }],
    touch: (f) => f.monthNo === 7 && ['癸卯', '丙午', '乙卯', '癸丑'].includes(f.ganzhi), events: ['pochou'],
  },
  'C-B018-21': {
    note: '造船：刻本修造舟楫篇「水痕忌」小月初三、初十、十三、廿六（上卷 57b），比通用水痕日多初十、十三',
    edits: [{ after: "id: 'zaochuan'", find: '(f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL)', replace: '(f.lunarMonthDays === 30 ? SHUIHEN_BIG : [...SHUIHEN_SMALL, 10, 13])' }],
    touch: (f) => f.lunarMonthDays !== 30 && [10, 13].includes(f.lunarDay), events: ['zaochuan'],
  },
};
