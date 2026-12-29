// 解梦的结果页：常见的梦、两段情节、老书说好的、吓人的、过世的亲人、没对上、只看梦里的一样、朋友发来的。
const dream = (q, more) => async (page, { settle }) => { await page.getByPlaceholder('梦见……').fill(q); await page.getByRole('button', { name: '解梦', exact: true }).click(); if (more) { await settle(page); await more(page); } };
const J = '#/tuisuan/jiemeng';
module.exports = [
  { name: '结果-解梦-掉牙', hash: J, run: dream('梦见掉牙') },
  { name: '结果-解梦-两段情节', hash: J, run: dream('梦见一条蛇在水里，我坐船过河') },
  { name: '结果-解梦-老书说好', hash: J, run: dream('梦见捡钱') },
  { name: '结果-解梦-吓人的梦', hash: J, run: dream('梦见被人追杀，怎么跑也跑不动') },
  { name: '结果-解梦-过世的亲人', hash: J, run: dream('梦见去世的奶奶回来看我') },
  { name: '结果-解梦-换了名字也找得到', hash: J, run: dream('梦见马上要考试了，结果大家都走了，后来在大海边打麻将') },
  { name: '结果-解梦-没对上', hash: J, run: dream('梦见乱七八糟说不清') },
  { name: '结果-解梦-只看梦里的一样', hash: J, run: dream('梦见老公出轨', (page) => page.getByRole('group', { name: '梦里的几样，点一样只看它' }).getByRole('button', { name: '出轨' }).click()) },
  { name: '结果-解梦-朋友发来的', hash: `${J}?from=1&q=${encodeURIComponent('掉牙')}`, run: async () => {} },
];
