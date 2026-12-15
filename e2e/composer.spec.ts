import { expect, test } from '@playwright/test';

import { bubbleTexts, createRoom, messageField, openNewRoom } from './room';

test('a draft stays with its room, survives a reload, and shows in the room list', async ({ page }) => {
  await openNewRoom(page, 'Drafter', 'First room');
  await createRoom(page, 'Second room');
  const rooms = page.getByRole('navigation', { name: 'Rooms' });
  await rooms.getByRole('link', { name: /First room/ }).click();
  await messageField(page).fill('Half written\non two lines');
  await rooms.getByRole('link', { name: /Second room/ }).click();
  await expect(messageField(page)).toHaveValue('');
  // The list shows a draft's first line, as it shows any message's.
  await expect(rooms.getByRole('link', { name: /First room/ })).toContainText('Draft: Half written');
  await expect(rooms.getByRole('link', { name: /First room/ })).not.toContainText('on two lines');
  await page.reload();
  await page.getByRole('navigation', { name: 'Rooms' }).getByRole('link', { name: /First room/ }).click();
  await expect(messageField(page)).toHaveValue('Half written\non two lines');
});

test('Enter that confirms an input method candidate never sends, and a blank text cannot be sent', async ({ page }) => {
  await openNewRoom(page, 'Composer', 'Input room');
  const field = messageField(page);
  await field.fill('候補');
  await field.evaluate((element) =>
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })));
  await expect(field).toHaveValue('候補');
  await expect(bubbleTexts(page)).toHaveCount(0);
  await field.fill('   \n  ');
  // A blank field offers the microphone in place of Send.
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Hold to record a voice message' })).toBeVisible();
  await field.press('Enter');
  await expect(bubbleTexts(page)).toHaveCount(0);
});
