import { expect, test, type Page } from '@playwright/test';
import { playPassAndPlayTurn, ROLL_BUTTON, setRangeValue, startMatch } from './helpers';

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe('Touchline Tycoon', () => {
  test('setup starts a solo match, opens the rules and confirms abandoning', async ({ page }) => {
    const errors = trackErrors(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Own the club/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Solo vs CPU/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('radio', { name: /Quick/i })).toHaveAttribute('aria-checked', 'true');

    await page.getByRole('button', { name: /How to play & guide/i }).click();
    await expect(page.getByRole('heading', { name: 'Rules of the game' })).toBeVisible();
    await page.getByRole('tab', { name: /Example plays/i }).click();
    await expect(page.getByText(/Turn a PL Classics pair into a £7M trap/i)).toBeVisible();
    await page.getByRole('tab', { name: /Board & keys/i }).click();
    await expect(page.getByRole('heading', { name: /Keyboard shortcuts/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await startMatch(page, { mode: 'solo' });
    await expect(page.locator('.space')).toHaveCount(40);
    await expect(page.getByRole('button', { name: ROLL_BUTTON }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Club value' })).toBeVisible();
    await expect(page.locator('.club-card')).toHaveCount(4);

    await page.getByRole('button', { name: /Rules and quick reference/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Rules of the game' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: /Abandon match/i }).click();
    await expect(page.getByRole('heading', { name: /Leave the board/i })).toBeVisible();
    await page.getByRole('button', { name: /Keep playing/i }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: /Abandon match/i }).click();
    await page.locator('.modal .btn--danger').click();
    await expect(page.getByRole('heading', { name: /Own the club/i })).toBeVisible();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('solo: a cash offer to a CPU manager is accepted and updates both clubs', async ({ page }) => {
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'solo' });

    const transfers = page.getByRole('button', { name: /^Transfers$/ });
    await expect(transfers).toBeEnabled();
    await transfers.click();
    await expect(page.getByRole('heading', { name: 'Propose a transfer' })).toBeVisible();

    await setRangeValue(page, '#give-cash', 15_000);
    await expect(page.locator('output[for="give-cash"]')).toHaveText('£15M');
    await page.getByRole('button', { name: /Send offer to Elena/i }).click();

    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Shake on it.');
    await page.getByRole('button', { name: /Back to the board/i }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    const northgate = page.locator('.club-card', { hasText: 'Northgate FC' });
    await expect(northgate.locator('.club-card__cash')).toHaveText('£0');
    await expect(northgate).toContainText('0 assets');
    const harbour = page.locator('.club-card', { hasText: 'Royal Harbour' });
    await expect(harbour.locator('.club-card__cash')).toHaveText('£30M');

    expect(errors).toEqual([]);
  });

  test('pass & play: buy a stadium, stack dialogs, borrow, repay and sell to the bank', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'local' });
    await expect(page.getByRole('button', { name: ROLL_BUTTON }).first()).toBeVisible();

    let found = false;
    let rowsBefore = 0;
    for (let turn = 0; turn < 28 && !found; turn += 1) {
      await playPassAndPlayTurn(page);
      expect(await page.locator('#gameover-title').count()).toBe(0);
      const assetsBtn = page.getByRole('button', { name: /^My assets$/ });
      await expect(assetsBtn).toBeEnabled();
      await assetsBtn.click();
      await expect(page.locator('#assets-title')).toBeVisible();
      rowsBefore = await page.locator('.asset-row').count();
      found = rowsBefore > 0;
      if (!found) {
        await page.getByRole('button', { name: /^Done$/ }).click();
        await expect(page.locator('.modal-backdrop')).toHaveCount(0);
      }
    }
    expect(found, 'expected a manager to sign an asset within 28 turns').toBe(true);

    await page.locator('.asset-row').first().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(2);
    const topDialog = page.locator('.modal-backdrop').last().locator('[role="dialog"]');
    await expect(topDialog).toContainText('Club management');
    await expect(topDialog).toBeFocused();
    await page.keyboard.press('Tab');
    expect(
      await topDialog.evaluate((dialog) => dialog.contains(document.activeElement)),
    ).toBe(true);

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-backdrop')).toHaveCount(1);
    await expect(page.locator('#assets-title')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await page.getByRole('button', { name: /^My assets$/ }).click();
    await page.locator('.asset-row').first().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(2);
    const propertySheet = page.locator('.modal-backdrop').last();
    await expect(propertySheet.getByRole('button', { name: /Take bank loan/ })).toBeEnabled();
    await propertySheet.getByRole('button', { name: /Take bank loan/ }).click();
    await expect(propertySheet.getByRole('button', { name: /Repay loan/ })).toBeVisible();
    await propertySheet.getByRole('button', { name: /^Close$/ }).last().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(1);
    await expect(page.locator('.asset-row', { hasText: 'Bank loan' })).toHaveCount(1);
    await expect(page.locator('.modal')).toContainText('0 / 1');
    await page.getByRole('button', { name: /^Done$/ }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await page.getByRole('button', { name: /^My assets$/ }).click();
    await page.locator('.asset-row', { hasText: 'Bank loan' }).click();
    const sheet = page.locator('.modal-backdrop').last();
    await expect(sheet.getByRole('button', { name: /Repay loan/ })).toBeEnabled();
    await sheet.getByRole('button', { name: /Repay loan/ }).click();
    await expect(sheet.getByRole('button', { name: /Take bank loan/ })).toBeVisible();

    await sheet.getByRole('button', { name: /^Sell to bank/ }).click();
    const confirmSale = sheet.getByRole('button', { name: /Confirm sale/ });
    await expect(confirmSale).toBeVisible();
    await confirmSale.click();
    await expect(sheet).toContainText('Free agent');
    await expect(page.locator('.modal-backdrop')).toHaveCount(2);
    await sheet.getByRole('button', { name: /^Close$/ }).last().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(1);
    await expect(page.locator('.asset-row')).toHaveCount(rowsBefore - 1);
    if (rowsBefore === 1) await expect(page.locator('.modal')).toContainText('No assets yet');
    await page.getByRole('button', { name: /^Done$/ }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('pass & play: a transfer offer is only completed after the other manager accepts', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'local' });

    await page.getByRole('button', { name: /^Transfers$/ }).click();
    await expect(page.getByRole('heading', { name: 'Propose a transfer' })).toBeVisible();
    await setRangeValue(page, '#give-cash', 500);
    await expect(page.locator('output[for="give-cash"]')).toHaveText('£500k');
    await page.getByRole('button', { name: /Send offer to Elena/i }).click();

    await expect(page.getByRole('heading', { name: 'Royal Harbour, your call' })).toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Pass the device to Elena');
    await page.getByRole('button', { name: /Accept & complete deal/i }).click();

    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();
    await page.getByRole('button', { name: /Back to the board/i }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await expect(
      page.locator('.club-card', { hasText: 'Northgate FC' }).locator('.club-card__cash'),
    ).toHaveText('£14.5M');
    await expect(
      page.locator('.club-card', { hasText: 'Royal Harbour' }).locator('.club-card__cash'),
    ).toHaveText('£15.5M');

    expect(errors).toEqual([]);
  });

  test('solo: keyboard shortcuts, header toggles, and board space inspection work cleanly', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'solo' });

    const pace = page.getByRole('button', { name: /Game pace:/i });
    await expect(pace).toHaveAttribute('aria-pressed', 'true');
    await pace.click();
    await expect(pace).toHaveAttribute('aria-pressed', 'false');

    const sound = page.getByRole('button', { name: /Sound effects/i });
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.localStorage.getItem('tt-sound'))).toBe('off');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.localStorage.getItem('tt-sound'))).toBe('on');

    await page.keyboard.press('b');
    await expect(page.locator('#assets-title')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await page.keyboard.press('t');
    await expect(page.getByRole('heading', { name: 'Propose a transfer' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await page.getByRole('button', { name: /Santiago Bernabéu/i }).click();
    await expect(page.locator('#space-modal-title')).toHaveText('Santiago Bernabéu');
    await expect(page.getByRole('dialog')).toContainText('Free agent');
    await expect(page.getByRole('dialog')).toContainText('£20M');
    await page.getByRole('button', { name: /^Close$/ }).last().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('pass & play: sending a stadium to auction lets managers bid with the stepper and win it', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'local' });

    let openedAuction = false;
    let auctionedSpace = '';
    for (let turn = 0; turn < 20 && !openedAuction; turn += 1) {
      const roll = page.getByRole('button', { name: ROLL_BUTTON }).first();
      await expect(roll).toBeVisible();
      await roll.click();

      for (let step = 0; step < 90; step += 1) {
        const auctionBtn = page.getByRole('button', { name: /Send to auction/ });
        if ((await auctionBtn.count()) > 0 && (await auctionBtn.first().isEnabled())) {
          auctionedSpace = (await page.locator('#buy-title').innerText())
            .replace(/^Sign\s+/i, '')
            .replace(/\?$/, '')
            .trim();
          await auctionBtn.first().click();
          openedAuction = true;
          break;
        }
        const applyCard = page.getByRole('button', { name: /Apply card/ });
        if ((await applyCard.count()) > 0 && (await applyCard.first().isEnabled())) {
          await applyCard.first().click();
          continue;
        }
        const pay = page.locator('.modal').getByRole('button', { name: /^Pay £/ });
        if ((await pay.count()) > 0 && (await pay.first().isEnabled())) {
          await pay.first().click();
          continue;
        }
        if ((await page.locator('.modal-backdrop').count()) === 0 && (await roll.count()) > 0) {
          break;
        }
        await page.waitForTimeout(80);
      }
    }
    expect(openedAuction, 'expected an unowned asset within 20 turns').toBe(true);

    await expect(page.locator('#auction-title')).toBeVisible();
    const bidInput = page.getByRole('spinbutton', { name: /Bid amount/i });
    await expect(bidInput).toHaveValue('100');

    await bidInput.fill('');
    await expect(bidInput).toHaveValue('');
    await bidInput.fill('200');
    await page.getByRole('button', { name: /Increase bid by £100k/i }).click();
    await expect(bidInput).toHaveValue('300');

    await page.getByRole('button', { name: /^Bid £300k$/ }).click();
    await expect(page.locator('.auction-stage__price')).toContainText('£300k');

    const passBtn = page.getByRole('button', { name: /^Pass$/ });
    for (let i = 0; i < 3; i += 1) {
      await expect(passBtn).toBeEnabled();
      await passBtn.click();
    }
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await expect(page.locator('.club-card', { hasText: '1 asset' })).toHaveCount(1);
    const escapedSpace = auctionedSpace.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await page.getByRole('button', { name: new RegExp(`^${escapedSpace},`, 'i') }).click();
    await expect(page.locator('#space-modal-title')).toHaveText(new RegExp(`^${escapedSpace}$`, 'i'));
    await expect(page.getByRole('dialog')).not.toContainText('Free agent');
    await page.getByRole('button', { name: /^Close$/ }).last().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('setup & player market: choose custom team/stars and sign free agents in Market', async ({
    page,
  }) => {
    const errors = trackErrors(page);

    await page.goto('/');
    await page.getByRole('button', { name: 'Real Madrid' }).click();
    await expect(page.getByPlaceholder('Northgate FC')).toHaveValue('Real Madrid');

    await page.getByRole('button', { name: /Kick off the season/i }).click();
    await expect(page.locator('.board')).toBeVisible();

    const realMadridCard = page.locator('.club-card', { hasText: 'Real Madrid' });
    await expect(realMadridCard).toBeVisible();
    await expect(realMadridCard).toContainText('Kylian Mbappé');
    await expect(page.locator('.club-card', { hasText: 'Royal Harbour' })).toContainText(
      'Lamine Yamal',
    );

    await page.getByRole('button', { name: /^Market$/ }).click();
    await expect(page.getByRole('heading', { name: 'Sign star players' })).toBeVisible();
    await page.getByPlaceholder(/Search Mbappé/i).fill('Vinícius');
    await page.getByRole('button', { name: /Sign £2\.2M/i }).click();
    await expect(realMadridCard.locator('.club-card__cash')).toHaveText('£12.8M');
    await expect(realMadridCard).toContainText('Vinícius Jr.');

    await page.getByRole('tab', { name: /Club transfers/i }).click();
    await expect(page.getByRole('heading', { name: 'Propose a transfer' })).toBeVisible();
    await page.locator('.trade-col').first().getByRole('button', { name: '+£500k' }).click();
    await expect(page.locator('output[for="give-cash"]')).toHaveText('£500k');

    await page.getByRole('button', { name: /^Cancel$/ }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('packs, coach tips, turn tour, and league tracker work end-to-end', async ({ page }) => {
    const errors = trackErrors(page);
    await startMatch(page, { mode: 'solo' });

    const tour = page.getByLabel('First match walkthrough');
    await expect(tour).toBeVisible();
    await tour.getByRole('button', { name: /Next tip/i }).click();
    await expect(tour).toContainText('Tip 2/4');
    await tour.getByRole('button', { name: /Skip tour/i }).click();
    await expect(tour).toHaveCount(0);

    const coachToggle = page.getByRole('button', { name: /Coach tips/i });
    await expect(coachToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.coach-hint')).toBeVisible();
    await coachToggle.click();
    await expect(coachToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.coach-hint')).toHaveCount(0);

    await page.getByRole('button', { name: /^My assets$/ }).click();
    await page.getByRole('tab', { name: /^Leagues$/ }).click();
    await expect(page.locator('.league-card')).toHaveCount(8);
    await page.getByRole('button', { name: /^Done$/ }).click();

    await page.getByRole('button', { name: /Matchday packs/i }).click();
    await expect(page.getByRole('heading', { name: 'Matchday pack room' })).toBeVisible();
    await page.getByRole('button', { name: /Open free pack/i }).click();
    await expect(page.locator('.pack-reveal')).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /^Done$/ }).click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
