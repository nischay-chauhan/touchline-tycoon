import { expect, type Locator, type Page } from '@playwright/test';

export type StartMode = 'solo' | 'local';

export const ROLL_BUTTON = /^Roll (the dice|again|for release)/;

export interface TurnStats {
  signed: boolean;
  auctions: number;
  cards: number;
  bankruptcies: number;
}

export async function startMatch(
  page: Page,
  options: { mode?: StartMode; fast?: boolean } = {},
): Promise<void> {
  const { mode = 'solo', fast = true } = options;
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Own the club/i })).toBeVisible();
  if (mode === 'local') {
    await page.getByRole('radio', { name: /Pass & Play/i }).click();
    await expect(page.getByRole('radio', { name: /Pass & Play/i })).toHaveAttribute('aria-checked', 'true');
  } else {
    await page.getByRole('radio', { name: /Solo vs CPU/i }).click();
    await expect(page.getByRole('radio', { name: /Solo vs CPU/i })).toHaveAttribute('aria-checked', 'true');
  }
  await page.getByRole('button', { name: /Kick off the season/i }).click();
  await expect(page.locator('.board')).toBeVisible();
  if (fast) {
    const pace = page.getByRole('button', { name: 'Game pace: normal' });
    if ((await pace.count()) > 0) await pace.click();
  }
}

export async function setRangeValue(page: Page, selector: string, value: number): Promise<void> {
  await page.locator(selector).evaluate((element, next) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(next));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function firstEnabled(locator: Locator): Promise<Locator | null> {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    const candidate = locator.nth(index);
    if (await candidate.isEnabled()) return candidate;
  }
  return null;
}

export async function playPassAndPlayTurn(page: Page): Promise<TurnStats> {
  const stats: TurnStats = { signed: false, auctions: 0, cards: 0, bankruptcies: 0 };
  const roll = page.getByRole('button', { name: ROLL_BUTTON });

  for (let wait = 0; wait < 60; wait += 1) {
    if ((await roll.count()) > 0 && (await page.locator('.modal-backdrop').count()) === 0) break;
    await page.waitForTimeout(100);
  }
  await expect(roll.first()).toBeVisible();

  const payFine = page.getByRole('button', { name: /Pay £500k fine/ });
  if (
    /for release/.test(await roll.first().innerText()) &&
    (await payFine.count()) > 0 &&
    (await payFine.first().isEnabled())
  ) {
    await payFine.first().click();
  } else {
    await roll.first().click();
  }

  for (let step = 0; step < 90; step += 1) {
    if ((await page.locator('#gameover-title').count()) > 0) return stats;

    const confirmBankrupt = await firstEnabled(
      page.getByRole('button', { name: /Tap again to go bankrupt/ }),
    );
    if (confirmBankrupt) {
      await confirmBankrupt.click();
      stats.bankruptcies += 1;
      continue;
    }

    const applyCard = await firstEnabled(page.getByRole('button', { name: /Apply card/ }));
    if (applyCard) {
      await applyCard.click();
      stats.cards += 1;
      continue;
    }

    const sign = await firstEnabled(page.getByRole('button', { name: /^Sign for £/ }));
    if (sign) {
      await sign.click();
      stats.signed = true;
      continue;
    }

    const auction = await firstEnabled(page.getByRole('button', { name: /Send to auction/ }));
    if (auction) {
      await auction.click();
      stats.auctions += 1;
      continue;
    }

    const pass = await firstEnabled(page.getByRole('button', { name: /^Pass$/ }));
    if (pass) {
      await pass.click();
      continue;
    }

    const pay = page.locator('.modal').getByRole('button', { name: /^Pay £/ });
    if ((await pay.count()) > 0) {
      if (await pay.first().isEnabled()) {
        await pay.first().click();
        continue;
      }
      const declare = await firstEnabled(
        page.getByRole('button', { name: /^Declare bankruptcy$/ }),
      );
      if (declare) {
        await declare.click();
        continue;
      }
    }

    const modals = await page.locator('.modal-backdrop').count();
    const nextRoll = page.getByRole('button', { name: ROLL_BUTTON });
    if (modals === 0 && (await nextRoll.count()) > 0) return stats;

    await page.waitForTimeout(90);
  }

  return stats;
}
