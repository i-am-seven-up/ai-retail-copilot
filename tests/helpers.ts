import { expect, type Page } from '@playwright/test';

export type RoleName = 'Tuấn' | 'Mai' | 'Hưng' | 'Khánh' | 'Chị Lan';

export interface ErrorCollector {
  pageErrors: string[];
  consoleErrors: string[];
}

export function attachErrorListeners(page: Page): ErrorCollector {
  const collector: ErrorCollector = {
    pageErrors: [],
    consoleErrors: [],
  };

  page.on('pageerror', (err) => {
    collector.pageErrors.push(err.message || String(err));
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      collector.consoleErrors.push(msg.text());
    }
  });

  return collector;
}

export function assertNoErrors(collector: ErrorCollector): void {
  expect(collector.pageErrors, 'Uncaught page errors').toEqual([]);
  expect(collector.consoleErrors, 'Console error logs').toEqual([]);
}

export async function gotoHash(page: Page, hashPath: string): Promise<void> {
  const normalized = hashPath.startsWith('/') ? hashPath : `/${hashPath}`;
  await page.goto(`/#${normalized}`);
  await page.locator('#root').waitFor({ state: 'visible' });
  await expect(page.locator('#root')).not.toBeEmpty();
}

export async function resetDemoStorage(page: Page): Promise<void> {
  await page.goto('/#/home');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await page.locator('#root').waitFor({ state: 'visible' });
}

export async function ensureToolbarExpanded(page: Page): Promise<void> {
  const toolbar = page.getByTestId('demo-toolbar');
  await toolbar.waitFor({ state: 'visible' });
  const expandBtn = toolbar.getByRole('button', {
    name: 'Mở thanh công cụ demo',
  });
  if ((await expandBtn.count()) > 0 && (await expandBtn.isVisible())) {
    await expandBtn.click();
  }
}

export async function switchRoleViaToolbar(
  page: Page,
  roleName: RoleName
): Promise<void> {
  await ensureToolbarExpanded(page);
  const toolbar = page.getByTestId('demo-toolbar');
  const roleBtn = toolbar.locator('button', { hasText: 'Đổi vai trò:' });
  await roleBtn.click();
  const menuItem = page.getByRole('menuitem', {
    name: new RegExp(`^${roleName}\\b`),
  });
  await menuItem.click();
  await expect(
    toolbar.locator('button', { hasText: `Đổi vai trò: ${roleName}` })
  ).toBeVisible();
}

export async function toggleQaFaultViaToolbar(
  page: Page,
  faultLabel: string
): Promise<void> {
  await ensureToolbarExpanded(page);
  const toolbar = page.getByTestId('demo-toolbar');
  await toolbar.locator('button', { hasText: 'Thử tình huống' }).click();
  const item = page.getByRole('menuitem', { name: new RegExp(faultLabel) });
  await item.click();
  if ((await page.getByRole('dialog').count()) === 0) {
    await page.keyboard.press('Escape');
  }
}

export async function resetDemoViaToolbar(page: Page): Promise<void> {
  await ensureToolbarExpanded(page);
  const toolbar = page.getByTestId('demo-toolbar');
  await toolbar.getByRole('button', { name: 'Đặt lại demo' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Xác nhận đặt lại' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/home$/);
}

export const RAW_ROUTE_REGEX =
  /(?:^|[\s(])\/(home|briefing|copilot|chain|analytics|inventory|actions|tasks|login|onboarding|invite|account|sync|settings|data|shifts|reports|help)\b/;
