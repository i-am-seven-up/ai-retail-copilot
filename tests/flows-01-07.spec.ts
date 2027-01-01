import { expect, test } from '@playwright/test';
import {
  assertNoErrors,
  attachErrorListeners,
  gotoHash,
  resetDemoStorage,
  switchRoleViaToolbar,
  toggleQaFaultViaToolbar,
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

test('Flow 01 — Onboarding, duplicate workspace check, SKU bulk merge & undo', async ({
  page,
}) => {
  await gotoHash(page, '/login');

  await page.getByRole('button', { name: 'Gửi lại mã' }).click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Đã gửi lại mã xác thực tới số điện thoại của bạn' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/onboarding\/workspace$/);

  await expect(page.locator('#ws-business-name')).toHaveValue('Tuấn Fashion');
  await page.getByRole('button', { name: 'Tạo không gian' }).click();

  const dupDialog = page.getByRole('dialog');
  await expect(dupDialog).toContainText('Tên này đã được dùng');
  await dupDialog.getByRole('button', { name: 'Sửa tên' }).click();
  await expect(dupDialog).toBeHidden();

  await page.locator('#ws-business-name').fill('Cửa hàng Minh Anh');
  await page.getByRole('button', { name: 'Tạo không gian' }).click();
  await expect(page).toHaveURL(/#\/onboarding\/sources$/);

  await expect(page.locator('main')).toContainText(
    'Phát hiện 3 mã SKU trùng tên giữa KiotViet & Shopee'
  );
  await page.getByRole('button', { name: 'Gộp tự động (1 chạm)' }).click();
  await expect(page).toHaveURL(/#\/sync\/sku-mapper$/);

  await expect(page.locator('input[aria-label="Chọn dòng pair-tuan-1"]')).toBeChecked();
  await expect(page.locator('input[aria-label="Chọn dòng pair-tuan-2"]')).toBeChecked();
  await expect(page.locator('input[aria-label="Chọn dòng pair-tuan-3"]')).toBeDisabled();
  await expect(page.locator('main')).toContainText('KV-ATT-M');
  await expect(page.locator('main')).toContainText('SP-88213');
  await expect(page.locator('main')).toContainText('KV-QSK-BE-L');
  await expect(page.locator('main')).toContainText('SP-77104');
  await expect(page.locator('main')).toContainText('KV-SML-TR-L');
  await expect(page.getByRole('button', { name: 'Chọn thủ công' })).toBeVisible();

  await page.getByRole('button', { name: 'Xem trước thay đổi' }).click();
  const previewDialog = page.getByRole('dialog');
  await expect(previewDialog).toContainText('Xem trước thay đổi');
  await previewDialog.getByRole('button', { name: 'Xác nhận gộp' }).click();

  const confirmDialog = page.getByRole('dialog');
  await expect(confirmDialog).toContainText('Đã gộp 2 · Bỏ qua 0 · Lỗi 0');
  await confirmDialog.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(page.locator('main')).toContainText('Đã hoàn tác 2 cặp mã hàng');

  await page.locator('main').getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('t2-header')).toContainText('Tuấn Fashion');
});

test('Flow 02 — Tuấn P&L, clearance proposal PLAN-204, S04 drawer & inventory 480', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Tuấn');
  await gotoHash(page, '/home');

  await page.getByRole('button', { name: 'Hôm qua lãi bao nhiêu?' }).click();
  await expect(page).toHaveURL(/#\/analytics\/sales$/);
  await expect(page.locator('main')).toContainText('96 tr ₫');

  await page.getByRole('button', { name: 'Phân tích lợi nhuận' }).click();
  await expect(page).toHaveURL(/#\/analytics\/profit$/);
  await expect(page.locator('main')).toContainText('−6 tr ₫');

  await page.getByRole('button', { name: 'Xem chẩn đoán cửa hàng' }).click();
  await expect(page).toHaveURL(/#\/analytics\/branches\/br-tuan-q7$/);

  await page.getByRole('button', { name: 'Xem kịch bản' }).click();
  const s09 = page.getByRole('dialog');
  await expect(s09).toContainText('3 mã hàng đọng · Tuấn Fashion');
  await s09.getByRole('button', { name: 'Gửi đề xuất để duyệt' }).click();
  await expect(s09).toContainText('Đã ghi nhận đề xuất');
  await s09.getByRole('button', { name: 'Mở theo dõi' }).click();

  await expect(page).toHaveURL(/#\/actions$/);
  await expect(page.locator('main')).toContainText('PLAN-204');
  await page.getByRole('button', { name: 'Xem chi tiết' }).click();
  await expect(page).toHaveURL(/#\/actions\/PLAN-204$/);

  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');
  await expect(page.getByRole('button', { name: 'Duyệt đề xuất' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Xem bằng chứng tồn kho' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toContainText('Tồn kho tham chiếu');
  await expect(drawer).toContainText('62.400.000 ₫');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  await page.getByRole('button', { name: 'Nguồn dữ liệu đã xác thực' }).click();
  await expect(page).toHaveURL(/#\/inventory$/);
  await expect(page.locator('main')).toContainText('480');

  await page
    .getByTestId('t2-sidebar')
    .getByRole('button', { name: 'Việc đã giao' })
    .click();
  await expect(page).toHaveURL(/#\/actions$/);
});

for (const vp of [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
]) {
  test(`Flow 03 — Mai store manager (${vp.width}x${vp.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(vp);
    await switchRoleViaToolbar(page, 'Mai');
    await gotoHash(page, '/home');

    if (vp.width <= 1024) {
      const box = await page.getByTestId('t2-sidebar').boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeLessThanOrEqual(80);
    }

    await expect(page.locator('main')).toContainText('Ca 1: 11.450.000 ₫');
    const homeText = await page.locator('main').innerText();
    for (const forbidden of [
      'Lợi nhuận',
      'Lãi ròng',
      'Biên lãi',
      'Chi phí',
      'Giá vốn',
      'Giá nhập',
      'Vốn đọng',
    ]) {
      expect(homeText).not.toContain(forbidden);
    }

    await gotoHash(page, '/inventory');
    await expect(page.locator('main')).toContainText('SUA-BOT-2');
    await expect(page.locator('main')).toContainText('12');
    const invText = await page.locator('main').innerText();
    expect(invText).not.toContain('Giá vốn');
    expect(invText).not.toContain('Vốn đọng');
    expect(invText).not.toContain('380.000 ₫');

    await gotoHash(page, '/inventory/sku/SUA-BOT-2');
    await expect(page.locator('main')).toContainText('SUA-BOT-2');
    const skuText = await page.locator('main').innerText();
    expect(skuText).not.toContain('Giá vốn');
    expect(skuText).not.toContain('Vốn đọng');
    expect(skuText).not.toContain('380.000 ₫');

    await gotoHash(page, '/tasks');
    await page.getByRole('button', { name: 'Xem việc' }).click();
    await expect(page).toHaveURL(/#\/actions\/ACT-104$/);
    await expect(page.locator('main')).toContainText('Kiểm kệ sữa bột số 2');

    await page.getByRole('button', { name: 'Xác nhận kiểm đếm' }).click();
    const countDialog = page.getByRole('dialog');
    await countDialog.getByRole('button', { name: 'Tôi đã kiểm đếm' }).click();
    await expect(page.locator('main')).toContainText('Chờ bằng chứng');

    await gotoHash(page, '/shifts/current');
    await expect(page.locator('main')).toContainText('11.450.000 ₫');
    await expect(page.locator('main')).toContainText('Doanh thu ca');
    await page
      .getByRole('button', {
        name: 'Gửi Báo cáo Ca đã xác thực lên Nhóm Zalo Quản lý',
      })
      .click();
    await expect(page.locator('main')).toContainText('Đã gửi Nhóm Zalo');

    await gotoHash(page, '/shifts/history');
    await page.getByRole('button', { name: 'Nhận bàn giao' }).click();
    const handoverDialog = page.getByRole('dialog');
    await handoverDialog
      .getByRole('button', { name: 'Xác nhận nhận bàn giao' })
      .click();

    await expect(page.locator('main')).toContainText(
      'Người bàn giao: Hoa (Ca 2). Người nhận: Mai (Ca 1).'
    );
    await expect(page.locator('main')).toContainText('Kiểm kệ sữa bột số 2');
    await expect(page.locator('main')).toContainText(
      'Đối chiếu 3 lon sữa cận date (HSD 15/12)'
    );

    await page.getByRole('button', { name: 'Mở ca hiện tại' }).click();
    await expect(page).toHaveURL(/#\/shifts\/current$/);
  });
}

test('Flow 04 — Hưng chain overview, Biên Hòa P&L, transfer PLAN-202, approve PLAN-203', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/home');

  await expect(page.locator('main')).toContainText('Chuỗi lãi 412,8 tr ₫ tháng 11');
  await page.getByRole('button', { name: 'Xem vì sao' }).click();
  await expect(page).toHaveURL(/#\/analytics\/branches\/br-hung-bh$/);
  await expect(
    page.getByRole('heading', { name: 'Chẩn đoán chi nhánh' })
  ).toBeVisible();

  const bhTextFromHome = await page.locator('main').innerText();
  for (const val of ['412', '268', '72', '68', '37', '−33']) {
    expect(bhTextFromHome).toContain(val);
  }

  await page.getByRole('button', { name: 'Quay lại tổng quan' }).click();
  await expect(page).toHaveURL(/#\/chain$/);

  await gotoHash(page, '/home');
  await page.getByRole('button', { name: 'Nơi nào lãi nhất?' }).click();
  await expect(page).toHaveURL(/#\/chain$/);

  const chainMain = page.locator('main');
  await expect(chainMain).toContainText('CN Quận 7');
  await expect(chainMain).toContainText('12,2 tr ₫');
  await expect(chainMain).toContainText('CN Biên Hòa');
  await expect(chainMain).toContainText('−33 tr ₫');
  await expect(chainMain).toContainText('Tẩy trang Micellar 400ml · Toàn chuỗi');
  await expect(chainMain).toContainText('480 cái');
  await expect(chainMain).toContainText('52 ngày');
  await expect(chainMain).toContainText('62.400.000 ₫');
  await expect(chainMain).toContainText('Serum C · CN Biên Hòa');
  await expect(chainMain).toContainText('20 hộp');
  await expect(chainMain).toContainText('48 ngày');
  await expect(chainMain).toContainText('2.960.000 ₫');

  await chainMain
    .getByRole('button', { name: /CN Biên Hòa.*−33 tr ₫/ })
    .click();
  await expect(page).toHaveURL(/#\/analytics\/branches\/br-hung-bh$/);
  await expect(
    page.getByRole('heading', { name: 'Chẩn đoán chi nhánh' })
  ).toBeVisible();
  const bhText = await page.locator('main').innerText();
  for (const val of ['412', '268', '72', '68', '37', '−33']) {
    expect(bhText).toContain(val);
  }

  await gotoHash(page, '/analytics/channels');
  const channelsMain = page.locator('main');
  await expect(channelsMain).toContainText('Cửa hàng');
  await expect(channelsMain).toContainText('300');
  await expect(channelsMain).toContainText('Shopee');
  await expect(channelsMain).toContainText('112');
  await expect(channelsMain).toContainText('68');

  await gotoHash(page, '/inventory/transfers');
  await page.getByRole('button', { name: '6 hộp · Khuyến nghị' }).click();
  await expect(page.locator('main')).toContainText('CN Quận 7');
  await page.getByRole('button', { name: 'Xem trước chuyển kho' }).click();

  const s09 = page.getByRole('dialog');
  await s09.getByRole('button', { name: 'Ghi nhận đề xuất' }).click();
  await s09.getByRole('button', { name: 'Mở theo dõi' }).click();
  await expect(page).toHaveURL(/#\/actions\/PLAN-202$/);

  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');
  await expect(page.getByRole('button', { name: 'Duyệt đề xuất' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Về theo dõi hành động' }).click();
  await expect(page).toHaveURL(/#\/actions$/);
  await page.getByRole('button', { name: 'Việc của tôi & Chờ duyệt' }).click();
  await expect(page).toHaveURL(/#\/tasks$/);
  await page.getByRole('button', { name: 'Mở đề xuất' }).click();
  await expect(page).toHaveURL(/#\/actions\/PLAN-203$/);

  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');
  await expect(page.locator('main')).toContainText('Khánh · Người tạo đề xuất');

  await page.getByRole('button', { name: 'Nguồn tồn kho' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toContainText('Tẩy trang Micellar 400ml (TTM-400)');
  await expect(drawer).toContainText('480 cái');
  await expect(drawer).toContainText('62.400.000 ₫');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  await page.getByRole('button', { name: 'Duyệt đề xuất' }).click();
  const approveDialog = page.getByRole('dialog');
  await approveDialog.getByRole('button', { name: 'Duyệt đề xuất' }).click();
  await expect(page.locator('main')).toContainText('Đã duyệt · Chưa thực hiện');
  await expect(page.locator('main')).toContainText(
    'Quan sát thực tế: chưa có. Chưa ghi nhận thực hiện hay hoàn thành.'
  );

  await switchRoleViaToolbar(page, 'Khánh');
  await gotoHash(page, '/actions/PLAN-203');
  await expect(page.locator('main')).toContainText('Đã duyệt · Chưa thực hiện');
});

test('Flow 05 — Khánh Shopee recovery, activity read-all, SKU merge & ACT-104', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Khánh');
  await gotoHash(page, '/home');

  await expect(page.getByRole('button', { name: 'Kết nối lại' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xem và gộp' })).toBeVisible();

  await gotoHash(page, '/data/sources');
  await expect(page.locator('main')).toContainText('Shopee Seller');
  await gotoHash(page, '/data/quality');
  await expect(page.locator('main')).toContainText('86 đơn');

  await gotoHash(page, '/settings/health');
  await page.getByRole('button', { name: 'Kết nối lại Shopee' }).click();
  await expect(page.locator('main')).toContainText('Đã kết nối lại');

  await gotoHash(page, '/activity');
  await expect(page.locator('main')).toContainText(
    'Shopee Seller đã đồng bộ lại (08:15)'
  );
  await expect(page.getByText('Mới', { exact: true })).toHaveCount(5);
  await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }).click();
  await expect(page.getByText('Mới', { exact: true })).toHaveCount(0);

  await gotoHash(page, '/sync/sku-mapper');
  await expect(page.locator('input[aria-label="Chọn dòng pair-hung-1"]')).toBeChecked();
  await expect(page.locator('input[aria-label="Chọn dòng pair-hung-2"]')).toBeChecked();
  await expect(page.locator('input[aria-label="Chọn dòng pair-hung-3"]')).toBeDisabled();
  await expect(page.locator('main')).toContainText('KV-SRM-150');
  await expect(page.locator('main')).toContainText('SP-88213');
  await expect(page.locator('main')).toContainText('KV-TTM-400');
  await expect(page.locator('main')).toContainText('SP-77104');
  await expect(page.locator('main')).toContainText('KV-SON-02');
  await expect(page.getByRole('button', { name: 'Chọn thủ công' })).toBeVisible();

  await page.getByRole('button', { name: 'Xem trước thay đổi' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận gộp' }).click();
  const confirmDialog = page.getByRole('dialog');
  await expect(confirmDialog).toContainText('Đã gộp 2 · Bỏ qua 0 · Lỗi 0');
  await confirmDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

  await page.locator('main').getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(page).toHaveURL(/#\/actions$/);
  await expect(page.getByTestId('demo-toolbar')).toContainText(
    'Đổi vai trò: Khánh'
  );

  await page.getByRole('button', { name: 'Xem chi tiết' }).click();
  await expect(page).toHaveURL(/#\/actions\/ACT-104$/);
  await expect(page.locator('main')).toContainText('SER-C30');

  await page.getByRole('button', { name: 'Xác nhận kiểm đếm' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Tôi đã kiểm đếm' }).click();
  await expect(page.locator('main')).toContainText('Chờ bằng chứng');
});

test('Flow 06 — BI forecast, scenario comparison A vs B & PLAN-201 draft', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/inventory');

  await page.getByText('SER-C30', { exact: true }).first().click();
  await expect(page).toHaveURL(/#\/inventory\/sku\/SER-C30$/);

  await page.getByRole('button', { name: 'Dự báo nhu cầu' }).click();
  await expect(page).toHaveURL(/#\/inventory\/forecast$/);

  const observed = [
    { day: '24', val: 2 },
    { day: '25', val: 3 },
    { day: '26', val: 3 },
    { day: '27', val: 2 },
    { day: '28', val: 4 },
    { day: '29', val: 3 },
    { day: '30', val: 4 },
  ];
  for (const pt of observed) {
    await expect(
      page.locator(`[title="Ngày ${pt.day}/11: đã bán ${pt.val} hộp"]`)
    ).toBeVisible();
  }
  const forecast = [
    { day: '01', val: 3 },
    { day: '02', val: 3 },
    { day: '03', val: 4 },
    { day: '04', val: 3 },
    { day: '05', val: 4 },
    { day: '06', val: 3 },
    { day: '07', val: 4 },
  ];
  for (const pt of forecast) {
    await expect(
      page.locator(`[title^="Ngày ${pt.day}/12: ước tính ${pt.val} hộp"]`)
    ).toBeVisible();
  }
  await expect(page.locator('main')).toContainText('21 hộp');
  await expect(page.locator('main')).toContainText('24 hộp');

  await page.getByRole('button', { name: 'Lập kế hoạch nhập hàng' }).click();
  await expect(page).toHaveURL(/#\/inventory\/replenish$/);

  await page.getByRole('button', { name: 'So sánh kịch bản' }).click();
  await expect(page).toHaveURL(/#\/actions\/scenarios$/);
  await expect(
    page.getByRole('heading', { name: 'So sánh kịch bản' })
  ).toBeVisible();

  const scText = await page.locator('main').innerText();
  expect(scText).toContain('A · 10 hộp');
  expect(scText).toContain('B · 16 hộp');
  expect(scText).toContain('229.000 ₫');
  expect(scText).toContain('148.000 ₫');
  expect(scText).not.toContain('Tạo combo');
  expect(scText).not.toContain('Chuyển kho');

  await page.getByRole('button', { name: 'Chọn kịch bản A' }).click();
  await expect(page).toHaveURL(/#\/inventory\/replenish\?qty=10$/);
  await expect(page.locator('main')).toContainText('10 hộp · Cơ sở');
  await expect(page.locator('main')).toContainText('Đang chọn: 10 hộp');

  await page.getByRole('button', { name: 'Xem trước đề xuất' }).click();
  const s09 = page.getByRole('dialog');
  await s09.getByRole('button', { name: 'Ghi nhận đề xuất' }).click();
  await s09.getByRole('button', { name: 'Mở theo dõi' }).click();
  await expect(page).toHaveURL(/#\/actions\/PLAN-201$/);

  await expect(page.locator('main')).toContainText('Đã ghi nhận · Chờ duyệt');
  await expect(page.locator('main')).toContainText('Hưng · Người tạo đề xuất');
  await expect(page.locator('main')).toContainText('Người duyệt: chưa chỉ định');
  await expect(page.getByRole('button', { name: 'Duyệt đề xuất' })).toHaveCount(0);
});

test('Flow 07 — Chị Lan admin, invite to Mai, S16 draft preserved across re-auth', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Chị Lan');
  await gotoHash(page, '/settings/members');

  await page.getByRole('tab', { name: 'Cài đặt doanh nghiệp' }).click();
  await expect(page).toHaveURL(/#\/settings\/business$/);

  await page.locator('#threshold-low-stock').fill('0');
  await expect(page.locator('main')).toContainText(
    'Ngưỡng cảnh báo phải từ 1 ngày trở lên'
  );

  await page.locator('#threshold-low-stock').fill('5');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.locator('main')).toContainText('chính sách v5');

  await page.getByRole('tab', { name: 'Thành viên và quyền' }).click();
  await expect(page).toHaveURL(/#\/settings\/members$/);

  await page.getByRole('button', { name: 'Mời thành viên' }).click();
  const drawer = page.getByRole('dialog');
  await drawer.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(drawer).toBeHidden();

  await page.getByRole('button', { name: 'Gửi lại' }).first().click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Đã gửi lại lời mời qua Zalo / SMS' })
  ).toBeVisible();

  const hoaRow = page.locator('tr', { hasText: 'Trần Hoa' });
  await hoaRow.getByRole('button', { name: 'Thu hồi' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Xác nhận thu hồi' })
    .click();
  await expect(hoaRow).toContainText('Đã thu hồi');

  await page.getByRole('button', { name: 'Mở trang lời mời' }).first().click();
  await expect(page).toHaveURL(/#\/invite\/inv-binh-an$/);
  await expect(page.locator('#root')).toContainText(
    'Chị Lan mời bạn vào Mini-mart Mẹ & Bé Bình An'
  );

  await page.getByRole('button', { name: 'Vào bằng Zalo' }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('demo-toolbar')).toContainText(
    'Đổi vai trò: Mai'
  );

  await gotoHash(page, '/shifts/current');
  await gotoHash(page, '/account/preferences');

  const largeFontBtn = page.getByRole('button', { name: 'Lớn 16px' });
  await largeFontBtn.click();
  await expect(largeFontBtn).toHaveAttribute('aria-pressed', 'true');

  await toggleQaFaultViaToolbar(page, 'Phiên hết hạn');
  const expiredDialog = page.getByRole('dialog');
  await expect(expiredDialog).toContainText('Phiên đã hết hạn');
  await expiredDialog.getByRole('button', { name: 'Đăng nhập lại' }).click();
  await expect(page).toHaveURL(/#\/login\?mode=reauth$/);

  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL(/#\/account\/preferences$/);
  await expect(page.getByRole('button', { name: 'Lớn 16px' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await page
    .getByTestId('t2-sidebar')
    .getByRole('button', { name: 'Ca làm việc' })
    .click();
  const leaveDialog = page.getByRole('dialog');
  await expect(leaveDialog).toContainText('Lưu trước khi rời trang?');
  await leaveDialog.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/#\/shifts\/current$/);
});
