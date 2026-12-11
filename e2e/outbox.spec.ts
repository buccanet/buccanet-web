import { expect, test } from '@playwright/test';

import { bubbleTexts, messageField, openNewRoom } from './room';

test('texts written offline show at once as pending, keep their order, and leave once back online', async ({
  page, context,
}) => {
  await openNewRoom(page, 'Traveller', 'Outbox room');
  await context.setOffline(true);
  await expect(page.getByRole('status').first()).toHaveText('offline');
  const texts = ['one', 'two', 'three', 'four', 'five'].map((word) => `Written offline ${word}`);
  for (const text of texts) {
    await messageField(page).fill(text);
    await messageField(page).press('Enter');
  }
  await expect(bubbleTexts(page)).toHaveCount(texts.length);
  await expect(page.getByRole('img', { name: 'Sending' })).toHaveCount(texts.length);
  await context.setOffline(false);
  await expect(page.getByRole('img', { name: 'Sending' })).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByRole('img', { name: 'Sent' })).toHaveCount(texts.length);
  const shown = await bubbleTexts(page).allInnerTexts();
  expect(shown.map((text) => text.split('\n')[0]?.replace(/\s*\d{1,2}:\d{2}.*$/, ''))).toEqual(texts);
});
