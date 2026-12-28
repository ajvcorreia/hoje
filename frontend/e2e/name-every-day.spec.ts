import { dateInCurrentMonth, expect, test } from './fixtures';

test.skip(({ isMobile }) => isMobile, 'desktop grid only');

test.beforeEach(({ page }) => page.setViewportSize({ width: 1440, height: 900 }));

test('the name of a multi-day event can be shown on every day, or vertically, never both', async ({
  page,
  account,
  api,
}) => {
  void account;
  const days = [10, 11, 12, 13].map(dateInCurrentMonth);
  await api.createEvent('Lisbon trip', days[0] as string, { end_date: days[3] });
  await api.createEvent('Dentist', days[1] as string);
  await page.goto('/');
  const cell = (d: string) => page.locator(`[data-date="${d}"]`);
  const named = page.locator('.cal-ev', { hasText: 'Lisbon trip' });
  await expect(named).toHaveCount(1);

  const choose = async (name: string) => {
    await cell(days[0] as string).click();
    await page.getByRole('button', { name: /Lisbon trip/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit event' });
    await editor.getByRole('button', { name: 'More' }).click();
    const group = editor.getByRole('group', { name: 'Show name' });
    await group.getByText(name, { exact: true }).click();
    await expect(group.getByRole('radio', { name })).toBeChecked();
    await expect(group.getByRole('radio', { checked: true })).toHaveCount(1);
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(editor).toBeHidden();
  };

  await choose('Every day');
  await expect(named).toHaveCount(4);
  // Nothing is cut off, also on the day shared with another event.
  await expect(cell(days[1] as string)).toContainText('Dentist');
  for (const box of await named.all())
    expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.reload();
  await expect(named).toHaveCount(4);

  await page.keyboard.press('Escape');
  await choose('Vertically');
  await expect(named).toHaveCount(0);
  await expect(page.locator('.cal-vlabel', { hasText: 'Lisbon trip' })).toHaveCount(1);
});
