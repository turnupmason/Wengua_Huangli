// 眼跳耳鸣占的结果页：分左右的（一吉一凶、两边都好）、只一句的（吉、平、原话说得重的）。
const Z = '#/tuisuan/zhanyan';
const see = (sign, zhi) => async (page) => { await page.getByLabel('遇到的事').selectOption(sign); await page.getByLabel('什么时候（时辰）').selectOption(zhi); await page.getByRole('button', { name: '看看' }).click(); };
module.exports = [
  { name: '结果-眼跳耳鸣-眼跳一吉一凶', hash: Z, run: see('眼跳', '巳') },
  { name: '结果-眼跳耳鸣-眼跳两边都好', hash: Z, run: see('眼跳', '寅') },
  { name: '结果-眼跳耳鸣-耳鸣', hash: Z, run: see('耳鸣', '子') },
  { name: '结果-眼跳耳鸣-耳热吉', hash: Z, run: see('耳热', '寅') },
  { name: '结果-眼跳耳鸣-打喷嚏平', hash: Z, run: see('嚏喷', '酉') },
  { name: '结果-眼跳耳鸣-狗叫原话重', hash: Z, run: see('犬嚎', '戌') },
  { name: '结果-眼跳耳鸣-心惊', hash: Z, run: see('心惊', '戌') },
];
