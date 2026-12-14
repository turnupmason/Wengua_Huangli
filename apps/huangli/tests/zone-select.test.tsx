import { render } from '@testing-library/react';
import { ZoneSelect } from '../src/ui/common';

afterEach(() => localStorage.clear());

it('保存的有效时区别名即使不在此设备的选项里，也不能显示成跟随设备', () => {
  const zone = 'US/Pacific';
  localStorage.setItem('huangli.where', zone);
  const { getByRole, getByText } = render(<ZoneSelect />);
  const select = getByRole('combobox', { name: '办事地时区' }) as HTMLSelectElement;
  expect(select.value).toBe(zone);
  expect(getByText(zone).tagName).toBe('SMALL');
});

it('选择器只显示城市，完整的办事地时区在下方独立换行', () => {
  const zone = 'America/Argentina/Buenos_Aires';
  localStorage.setItem('huangli.where', zone);
  const { getByRole, getByText } = render(<ZoneSelect />);
  const select = getByRole('combobox') as HTMLSelectElement;
  expect(select.selectedOptions[0].textContent).toBe('Buenos Aires');
  expect(getByText(zone).tagName).toBe('SMALL');
});
