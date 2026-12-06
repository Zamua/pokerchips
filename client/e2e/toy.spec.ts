import { expect, type Page, test } from '@playwright/test';

const chip = (page: Page, id: string) => page.locator(`.toy use[data-chip="${id}"]`);

const spot = async (page: Page, id: string) => {
  const t = (await chip(page, id).getAttribute('transform')) ?? '';
  const [, x, y] = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(t) ?? [];
  return { x: Number(x), y: Number(y) };
};

test('the landing chips topple on a tap and restack', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('toy')).toHaveAttribute('data-toy', 'ready');
  const restack = page.getByRole('button', { name: 'Restack the chips' });
  await expect(restack).toHaveCount(0);
  const top = await chip(page, '2.9').getAttribute('transform');

  const box = (await chip(page, '2.1').boundingBox())!;
  await page.touchscreen.tap(box.x + 6, box.y + box.height / 2);
  await expect(restack).toBeVisible();
  await expect.poll(() => chip(page, '2.9').getAttribute('transform')).not.toBe(top);

  await restack.click();
  await expect(restack).toHaveCount(0);
  await expect.poll(() => chip(page, '2.9').getAttribute('transform')).toBe(top);
});

test('a landing chip dropped over a stack settles on top of it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('toy')).toHaveAttribute('data-toy', 'ready');
  const from = (await chip(page, '4.2').boundingBox())!;
  const onto = (await chip(page, '0.3').boundingBox())!;

  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  const path = [
    [from.x + from.width / 2, onto.y - 120],
    [onto.x + onto.width / 2, onto.y - 120],
    [onto.x + onto.width / 2, onto.y - 40],
  ];
  for (const [x, y] of path) await page.mouse.move(x, y, { steps: 15 });
  // Let go only once the carried chip hangs still, so the drop is a drop and not a throw.
  let was = '';
  await expect
    .poll(async () => {
      const now = (await chip(page, '4.2').getAttribute('transform')) ?? '';
      const still = now === was;
      was = now;
      return still;
    }, { intervals: [100] })
    .toBe(true);
  await page.mouse.up();

  await expect(page.getByRole('button', { name: 'Restack the chips' })).toBeVisible();
  // Stacks drift as they settle once woken, so the chip is measured against where the top chip is now:
  // within a quarter chip across, one chip's height above. The poll reports the offset if it never gets there.
  await expect
    .poll(async () => {
      const [p, top] = [await spot(page, '4.2'), await spot(page, '0.3')];
      const dx = Math.round(p.x - top.x);
      const dy = Math.round((p.y - top.y) * 10) / 10;
      return { on: Math.abs(dx) < 54 / 4 && Math.abs(dy + 10.8) < 3, dx, dy };
    })
    .toMatchObject({ on: true });
});

test('the landing chips stay still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const top = await chip(page, '2.9').getAttribute('transform');
  const box = (await chip(page, '2.1').boundingBox())!;
  await page.touchscreen.tap(box.x + 6, box.y + box.height / 2);
  await page.waitForTimeout(500);
  expect(await chip(page, '2.9').getAttribute('transform')).toBe(top);
  await expect(page.getByRole('button', { name: 'Restack the chips' })).toHaveCount(0);
  await expect(page.getByTestId('toy')).not.toHaveAttribute('data-toy', 'ready');
});
