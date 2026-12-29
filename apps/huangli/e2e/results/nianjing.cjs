/** 古书论年：填年份，点「看结果」。默认年、范围两头、甲子年；几龙治水等是按正月初一的干支手数的。 */
const { SEED } = require('../screens.cjs');
const txt = (page) => page.evaluate(() => (document.querySelector('.dj-result')?.textContent ?? '').replace(/[\s\u200b\u2060\ufeff]/g, ''));
const must = async (page, settle, ...want) => { await settle(page); const t = await txt(page); const miss = want.filter((w) => !t.includes(w.replace(/\s/g, ''))); if (miss.length) throw new Error('结果里没有：' + miss.join('｜')); };
const openAll = async (page, settle) => { await settle(page); await page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; })); await settle(page); };
const year = (y, deep, ...want) => async (page, { settle }) => { if (y) await page.getByLabel('公历年份').fill(y); await page.getByRole('button', { name: '看结果' }).click(); if (deep) await openAll(page, settle); await must(page, settle, ...want); };
module.exports = [
  // 2027 丁未：正月初一丙辰日 → 一龙治水、六日得辛、十牛耕地；丁年木运不及，丑未年太阴湿土司天、太阳寒水在泉
  { name: '结果-古书论年-默认明年', hash: '#/tuisuan/nianjing', ls: SEED.ME, run: year('', false, '2027年：丁未羊年', '一龙治水', '上半年偏湿，下半年偏寒') },
  { name: '结果-古书论年-默认明年展开逐字核对', hash: '#/tuisuan/nianjing', ls: SEED.ME, run: year('', true, '正月初一是丙辰日', '一龙治水、六日得辛、十牛耕地', '协洽之岁', '岁有小兵，蚕登，稻昌，菽、麦不为，民食三升', '看《淮南子·天文训》的原文和说明', '看《开元占经》的占辞', '十月小兵；豆登麦恶') },
  // 1901 辛丑：正月初一戊辰 → 一龙、四日得辛、十牛；立春（2 月 4 日）比正月初一（2 月 19 日）早 15 天，芒神站牛前
  { name: '结果-古书论年-1901', hash: '#/tuisuan/nianjing', run: year('1901', true, '1901年：辛丑牛年', '一龙治水、四日得辛、十牛耕地', '牛头白、牛身黄、牛肚黄', '立春比正月初一早 15 天', '有小的战事，上半年多雨，蚕不出') },
  // 2099 己未：正月初一戊午 → 十一龙、四日得辛、八牛
  { name: '结果-古书论年-2099', hash: '#/tuisuan/nianjing', run: year('2099', true, '2099年：己未羊年', '十一龙治水、四日得辛、八牛耕地', '牛头黄、牛身黄、牛肚红') },
  // 1984 甲子：正月初一丙寅 → 三龙；子午年少阴君火司天、阳明燥金在泉
  { name: '结果-古书论年-1984甲子', hash: '#/tuisuan/nianjing', ls: SEED.TWO, run: year('1984', false, '1984年：甲子鼠年', '三龙治水', '上半年偏热，下半年偏燥') },
];
