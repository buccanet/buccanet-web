import { expect, type Page } from '@playwright/test';

/** A new device named `name` in a fresh browser context, inside a new room of its own. */
export const openNewRoom = async (page: Page, name: string, room: string): Promise<void> => {
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Start chatting' }).click();
  await createRoom(page, room);
};

export const createRoom = async (page: Page, room: string): Promise<void> => {
  // The header's button comes first; an empty list offers the same action under its words.
  await page.getByRole('button', { name: 'New room' }).first().click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Name', { exact: true }).fill(room);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Create group' }).click();
  // Creating a room waits for the relay to take the group, which a loaded machine slows down.
  await expect(page.getByRole('heading', { name: room })).toBeVisible({ timeout: 60_000 });
};

export const messageField = (page: Page) => page.getByLabel('Message', { exact: true });

/** The text of every message bubble the conversation shows, in order. */
export const bubbleTexts = (page: Page) => page.getByRole('log').locator('p.relative');
