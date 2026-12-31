import { render } from '@testing-library/react';
import { ZoneSelect } from '../src/ui/common';

afterEach(() => localStorage.clear());

it('保存的有效时区别名即使不在此设备的选项里，也不能显示成跟随设备', () => {
  const zone = 'US/Pacific';
  localStorage.setItem('huangli.where', zone);
  const { getByRole } = render(<ZoneSelect />);
  const select = getByRole('combobox', { name: '办事地时区' }) as HTMLSelectElement;
  expect(select.value).toBe(zone);
  expect(select.selectedOptions[0].textContent).toBe('已选的时区'); // 第八轮 D11：不露英文时区代码
});

it('选择器只显示城市，完整的办事地时区在下方独立换行', () => {
  const zone = 'America/Argentina/Buenos_Aires';
  localStorage.setItem('huangli.where', zone);
  const { getByRole } = render(<ZoneSelect />);
  const select = getByRole('combobox') as HTMLSelectElement;
  expect(select.selectedOptions[0].textContent).toBe('布宜诺斯艾利斯'); // 第八轮 D11：只列中文常用城市
  expect([...select.options].filter((o) => /[A-Za-z]/.test(o.textContent ?? ''))).toEqual([]);
});

it('在页面里换了时区重开：停回那一格、照样开着，只认一次；设置窗里的不管（盲审七 y58m-11）', () => {
  const seen = vi.fn(); Element.prototype.scrollIntoView = seen;
  sessionStorage.setItem('huangli.zoned', 'sel');
  render(<div className="app-fs-menu"><ZoneSelect /></div>);
  expect(sessionStorage.getItem('huangli.zoned')).toBe('sel');
  const { container } = render(<details><summary>更换办事地时区</summary><ZoneSelect /></details>);
  expect(container.querySelector('details')!.open).toBe(true);
  expect(seen).toHaveBeenCalled();
  expect(sessionStorage.getItem('huangli.zoned')).toBeNull();
});
