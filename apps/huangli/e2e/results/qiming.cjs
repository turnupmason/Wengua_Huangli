/** 起名：只填姓配名（男、女、还不知道、双胞胎）、看已有的名字（好的、有凶数的、复姓、生僻字）、带生日补五行、想要的字。 */
const go = (o) => async (page) => {
  await page.getByLabel('姓', { exact: true }).fill(o.xing); if (o.ming) await page.getByLabel(/^名（选填）/).fill(o.ming);
  if (o.gender) await page.getByLabel('男孩还是女孩').selectOption(o.gender); if (o.len) await page.getByLabel('名取几个字').selectOption(o.len);
  if (o.date) await page.getByRole('textbox', { name: /^出生日期（选填/ }).fill(o.date); if (o.time) await page.getByLabel(/^出生时刻（选填）/).fill(o.time);
  if (o.want) await page.getByLabel(/^想要的字（选填）/).fill(o.want);
  await page.getByRole('button', { name: '看结果', exact: true }).click();
};
const hash = '#/tuisuan/qiming';
module.exports = [
  { name: '结果-起名-配男孩名带生日', hash, run: go({ xing: '张', gender: '男', date: '2026-10-08', time: '09:20' }) },
  { name: '结果-起名-配女孩单名', hash, run: go({ xing: '林', gender: '女', len: '1' }) },
  { name: '结果-起名-还不知道', hash, run: go({ xing: '陈', gender: '都', date: '2027-03-01' }) },
  { name: '结果-起名-龙凤胎', hash, run: go({ xing: '王', gender: '龙凤', date: '2026-12-01' }) },
  { name: '结果-起名-看名字', hash, run: go({ xing: '李', ming: '浩然', gender: '男', date: '2020-05-17', time: '23:30' }) },
  { name: '结果-起名-复姓看名字', hash, run: go({ xing: '欧阳', ming: '娜', gender: '女' }) },
  { name: '结果-起名-生僻字', hash, run: go({ xing: '赵', ming: '龘', gender: '男' }) },
  { name: '结果-起名-想要的字', hash, run: go({ xing: '刘', gender: '女', want: '安' }) },
];
