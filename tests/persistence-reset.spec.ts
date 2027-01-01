import { expect, test } from '@playwright/test';
import {
  assertNoErrors,
  attachErrorListeners,
  gotoHash,
  resetDemoStorage,
  resetDemoViaToolbar,
  switchRoleViaToolbar,
  type ErrorCollector,
} from './helpers';

let errors: ErrorCollector;

test.beforeEach(async ({ page }) => {
  errors = attachErrorListeners(page);
  await resetDemoStorage(page);
});

test.afterEach(async () => {
  assertNoErrors(errors);
});

test('Persists mutations across page.reload() and reverts on DemoToolbar reset', async ({
  page,
}) => {
  // 1. Record PLAN-204 as Tuấn
  await switchRoleViaToolbar(page, 'Tuấn');
  await gotoHash(page, '/home');
  await page.getByRole('button', { name: 'Xem kịch bản xả kho' }).click();
  const s09 = page.getByRole('dialog');
  await s09.getByRole('button', { name: 'Gửi đề xuất để duyệt' }).click();
  await s09.getByRole('button', { name: 'Mở theo dõi' }).click();
  await expect(page).toHaveURL(/#\/actions$/);

  // 2. Approve PLAN-203 as Hưng
  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/actions/PLAN-203');
  await page.getByRole('button', { name: 'Duyệt đề xuất' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Duyệt đề xuất' })
    .click();
  await expect(page.locator('main')).toContainText('Đã duyệt · Chưa thực hiện');

  // 3. Reconnect Shopee as Khánh
  await switchRoleViaToolbar(page, 'Khánh');
  await gotoHash(page, '/settings/health');
  await page.getByRole('button', { name: 'Kết nối lại Shopee' }).click();
  await expect(page.locator('main')).toContainText('Đã kết nối lại');

  // 4. Reload and assert persistence from localStorage
  await page.reload();
  await page.locator('#root').waitFor({ state: 'visible' });

  await expect(page.getByTestId('demo-toolbar')).toContainText(
    'Đổi vai trò: Khánh'
  );
  await expect(page.locator('main')).toContainText('Đã kết nối lại');

  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/actions/PLAN-203');
  await expect(page.locator('main')).toContainText('Đã duyệt · Chưa thực hiện');

  await switchRoleViaToolbar(page, 'Tuấn');
  await gotoHash(page, '/actions/PLAN-204');
  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');

  // 5. Reset demo via DemoToolbar and verify revert to initial seed
  await resetDemoViaToolbar(page);
  await expect(page.getByTestId('demo-toolbar')).toContainText(
    'Đổi vai trò: Tuấn'
  );

  await gotoHash(page, '/actions/PLAN-204');
  await expect(page.locator('main')).toContainText('Nháp');

  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/actions/PLAN-203');
  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');

  await switchRoleViaToolbar(page, 'Khánh');
  await gotoHash(page, '/settings/health');
  await expect(page.locator('main')).toContainText(
    'Shopee mất kết nối từ 23:40'
  );
});
