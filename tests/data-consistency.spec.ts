import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  assertNoErrors,
  attachErrorListeners,
  gotoHash,
  RAW_ROUTE_REGEX,
  resetDemoStorage,
  switchRoleViaToolbar,
  type ErrorCollector,
  type RoleName,
} from './helpers';

let errors: ErrorCollector;

test.beforeEach(async ({ page }) => {
  errors = attachErrorListeners(page);
  await resetDemoStorage(page);
});

test.afterEach(async () => {
  assertNoErrors(errors);
});

function parseViNumber(raw: string): number {
  const normalized = raw
    .replace(/\u2212/g, '-')
    .replace(/[^\d.,-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const val = Number(normalized);
  expect(Number.isFinite(val), `Invalid Vietnamese number "${raw}"`).toBe(true);
  return val;
}

async function readLabeledKeyValues(
  rowsLocator: Locator
): Promise<Record<string, number>> {
  const entries = await rowsLocator.evaluateAll((els) =>
    els.map((el) => {
      const spans = el.querySelectorAll('span');
      const label = (spans[0]?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const value = (spans[1]?.textContent ?? '').replace(/\s+/g, ' ').trim();
      return { label, value };
    })
  );
  const out: Record<string, number> = {};
  for (const e of entries) {
    if (e.label && e.value) {
      out[e.label] = parseViNumber(e.value);
    }
  }
  return out;
}

async function readTableRowsByHeader(
  tableLocator: Locator
): Promise<Record<string, string>[]> {
  return tableLocator.evaluate((table) => {
    const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
      (th.textContent ?? '').replace(/\s+/g, ' ').trim()
    );
    return Array.from(table.querySelectorAll('tbody tr')).map((tr) => {
      const cells = Array.from(tr.querySelectorAll('td')).map((td) =>
        (td.textContent ?? '').replace(/\s+/g, ' ').trim()
      );
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (h) row[h] = cells[idx] ?? '';
      });
      return row;
    });
  });
}

async function readStatCardValue(page: Page, label: string): Promise<number> {
  const card = page
    .locator('main .rounded-\\[12px\\]')
    .filter({ has: page.locator('span.text-label', { hasText: label }) })
    .first();
  const valueText = await card.locator('.text-kpi').innerText();
  return parseViNumber(valueText);
}

test('Arithmetic & P&L reconciliation across S04, S10, S03, S05, S07, S13, S20, S21, S22', async ({
  page,
}) => {
  // 1. Tuấn yesterday P&L reconciliation: S10, S04, S05, S03
  await switchRoleViaToolbar(page, 'Tuấn');
  await gotoHash(page, '/home');
  const tuanHomeSub = await page.locator('main p.num').first().innerText();
  const tuanHomeNetMatch = tuanHomeSub.match(/Lãi ròng hôm qua\s+([0-9.,−-]+\s*tr\s*₫)/);
  expect(tuanHomeNetMatch, `Missing yesterday net profit on Tuấn Home: ${tuanHomeSub}`).not.toBeNull();
  const tuanHomeNetTr = parseViNumber(tuanHomeNetMatch![1]);

  await page.getByTestId('t2-header').getByText('Đã xác thực · 08:15').click();
  const s04 = page.getByRole('dialog');
  const s04Rows = await readLabeledKeyValues(s04.locator('div.divide-y > div'));
  const s04Rev = s04Rows['Doanh thu gộp (142 đơn)'];
  const s04Fee = s04Rows['Phí sàn Shopee (11,2%)'];
  const s04Ads = s04Rows['Chi phí Ads (TikTok + Meta)'];
  const s04Cogs = s04Rows['Giá vốn hàng bán (KiotViet)'];
  const s04Net = parseViNumber(await s04.locator('div.text-h2.text-brand').innerText());

  expect(s04Rev).toBe(88_400_000);
  expect(s04Fee).toBe(-9_900_800);
  expect(s04Ads).toBe(-14_200_000);
  expect(s04Cogs).toBe(-45_700_000);
  expect(s04Net).toBe(18_599_200);
  expect(s04Rev + s04Fee + s04Ads + s04Cogs).toBe(s04Net);
  expect(Math.round(s04Net / 100_000) / 10).toBe(tuanHomeNetTr);
  await page.keyboard.press('Escape');

  await gotoHash(page, '/briefing');
  const briefingText = await page.locator('main p.text-body-lg').innerText();
  const briefingMatch = briefingText.match(/lãi ròng\s+([0-9.,−-]+\s*tr\s*₫)/);
  expect(briefingMatch).not.toBeNull();
  expect(parseViNumber(briefingMatch![1])).toBe(tuanHomeNetTr);

  await gotoHash(page, '/copilot');
  expect(await readStatCardValue(page, 'Lãi ròng hôm qua')).toBe(tuanHomeNetTr);

  // 2. Tuấn Nov 2026 P&L across S20, S21, S13
  await gotoHash(page, '/analytics/sales');
  const tuanSalesRows = await readTableRowsByHeader(page.locator('main table').first());
  expect(tuanSalesRows.length).toBe(1);
  const tuanPosSales = parseViNumber(tuanSalesRows[0]['Cửa hàng']);
  const tuanShopeeSales = parseViNumber(tuanSalesRows[0]['Shopee']);
  const tuanTotalSales = parseViNumber(tuanSalesRows[0]['Tổng']);
  expect(tuanPosSales + tuanShopeeSales).toBe(tuanTotalSales);

  await gotoHash(page, '/analytics/profit');
  const tuanProfitRows = await readTableRowsByHeader(page.locator('main table').first());
  expect(tuanProfitRows.length).toBe(1);
  const tuanP = {
    rev: parseViNumber(tuanProfitRows[0]['Doanh thu']),
    cogs: parseViNumber(tuanProfitRows[0]['Giá vốn']),
    op: parseViNumber(tuanProfitRows[0]['Vận hành']),
    fee: parseViNumber(tuanProfitRows[0]['Phí nền tảng']),
    ads: parseViNumber(tuanProfitRows[0]['Quảng cáo']),
    net: parseViNumber(tuanProfitRows[0]['Lợi nhuận']),
  };
  expect(tuanP.rev).toBe(tuanTotalSales);
  expect(tuanP.rev + tuanP.cogs + tuanP.op + tuanP.fee + tuanP.ads).toBe(tuanP.net);

  await gotoHash(page, '/analytics/branches/br-tuan-q7');
  const tuanBranchLines = await readLabeledKeyValues(
    page.locator('main .divide-y > div')
  );
  expect(tuanBranchLines['Doanh thu']).toBe(tuanP.rev);
  expect(tuanBranchLines['Giá vốn']).toBe(tuanP.cogs);
  expect(tuanBranchLines['Chi phí vận hành']).toBe(tuanP.op);
  expect(tuanBranchLines['Phí nền tảng']).toBe(tuanP.fee);
  expect(tuanBranchLines['Chi phí quảng cáo']).toBe(tuanP.ads);
  expect(tuanBranchLines['Lợi nhuận']).toBe(tuanP.net);
  expect(
    tuanBranchLines['Doanh thu'] +
      tuanBranchLines['Giá vốn'] +
      tuanBranchLines['Chi phí vận hành'] +
      tuanBranchLines['Phí nền tảng'] +
      tuanBranchLines['Chi phí quảng cáo']
  ).toBe(tuanBranchLines['Lợi nhuận']);

  // 3. Hưng chain & Biên Hòa reconciliation across S10, S07, S20, S21, S22, S13
  await switchRoleViaToolbar(page, 'Hưng');
  await gotoHash(page, '/home');
  const hungHeading = await page.locator('main h1').innerText();
  const chainMatch = hungHeading.match(/Chuỗi lãi\s+([0-9.,−-]+\s*tr\s*₫)/);
  expect(chainMatch).not.toBeNull();
  const hungHomeChainProfit = parseViNumber(chainMatch![1]);

  const bhCardHeading = await page.locator('main h2.text-h2').first().innerText();
  const bhLossMatch = bhCardHeading.match(/CN Biên Hòa lỗ\s+([0-9.,]+\s*tr\s*₫)/);
  expect(bhLossMatch).not.toBeNull();
  const hungHomeBhLoss = -parseViNumber(bhLossMatch![1]);

  await gotoHash(page, '/chain');
  expect(await readStatCardValue(page, 'Tổng Lãi Ròng Chuỗi')).toBe(
    hungHomeChainProfit
  );
  const chainBhRowText = await page
    .locator('main button', { hasText: 'CN Biên Hòa' })
    .filter({ hasText: 'tr ₫' })
    .first()
    .innerText();
  const chainBhValMatch = chainBhRowText.match(/([−-]?[0-9.,]+\s*tr\s*₫)/);
  expect(chainBhValMatch).not.toBeNull();
  expect(parseViNumber(chainBhValMatch![1])).toBe(hungHomeBhLoss);

  await gotoHash(page, '/analytics/sales');
  const hungSalesRows = await readTableRowsByHeader(page.locator('main table').first());
  const salesChainRow = hungSalesRows.find((r) => r['Phạm vi'] === 'Toàn chuỗi (15 CN)');
  const salesBhRow = hungSalesRows.find((r) => r['Phạm vi'] === 'CN Biên Hòa');
  expect(salesChainRow).toBeDefined();
  expect(salesBhRow).toBeDefined();
  for (const row of hungSalesRows) {
    const pos = parseViNumber(row['Cửa hàng']);
    const shopee = parseViNumber(row['Shopee']);
    const total = parseViNumber(row['Tổng']);
    expect(pos + shopee, `S20 row ${row['Phạm vi']}`).toBeCloseTo(total, 1);
  }

  await gotoHash(page, '/analytics/channels');
  const channelTables = page.locator('main table');
  const bhChannelRows = await readTableRowsByHeader(channelTables.nth(1));
  const bhChPos = bhChannelRows.find((r) => r['Kênh'] === 'Cửa hàng');
  const bhChShopee = bhChannelRows.find((r) => r['Kênh'] === 'Shopee');
  expect(bhChPos).toBeDefined();
  expect(bhChShopee).toBeDefined();
  expect(parseViNumber(bhChPos!['Doanh thu'])).toBe(
    parseViNumber(salesBhRow!['Cửa hàng'])
  );
  expect(parseViNumber(bhChShopee!['Doanh thu'])).toBe(
    parseViNumber(salesBhRow!['Shopee'])
  );
  const bhChannelFeeSum =
    parseViNumber(bhChPos!['Phí nền tảng']) +
    parseViNumber(bhChShopee!['Phí nền tảng']);

  await gotoHash(page, '/analytics/profit');
  const hungProfitRows = await readTableRowsByHeader(page.locator('main table').first());
  const profitChainRow = hungProfitRows.find((r) => r['Phạm vi'] === 'Toàn chuỗi (15 CN)');
  const profitBhRow = hungProfitRows.find((r) => r['Phạm vi'] === 'CN Biên Hòa');
  expect(profitChainRow).toBeDefined();
  expect(profitBhRow).toBeDefined();

  for (const row of hungProfitRows) {
    const rev = parseViNumber(row['Doanh thu']);
    const cogs = parseViNumber(row['Giá vốn']);
    const op = parseViNumber(row['Vận hành']);
    const fee = parseViNumber(row['Phí nền tảng']);
    const ads = parseViNumber(row['Quảng cáo']);
    const net = parseViNumber(row['Lợi nhuận']);
    expect(Math.abs(rev + cogs + op + fee + ads - net), `S21 row ${row['Phạm vi']}`).toBeLessThanOrEqual(0.35);
  }
  expect(parseViNumber(profitChainRow!['Doanh thu'])).toBe(
    parseViNumber(salesChainRow!['Tổng'])
  );
  expect(parseViNumber(profitChainRow!['Lợi nhuận'])).toBe(hungHomeChainProfit);
  expect(parseViNumber(profitBhRow!['Lợi nhuận'])).toBe(hungHomeBhLoss);
  expect(Math.abs(parseViNumber(profitBhRow!['Phí nền tảng']))).toBe(bhChannelFeeSum);

  await gotoHash(page, '/analytics/branches/br-hung-bh');
  const bhLines = await readLabeledKeyValues(page.locator('main .divide-y > div'));
  expect(bhLines['Doanh thu']).toBe(parseViNumber(profitBhRow!['Doanh thu']));
  expect(bhLines['Giá vốn']).toBe(parseViNumber(profitBhRow!['Giá vốn']));
  expect(bhLines['Chi phí vận hành']).toBe(parseViNumber(profitBhRow!['Vận hành']));
  expect(bhLines['Phí nền tảng']).toBe(parseViNumber(profitBhRow!['Phí nền tảng']));
  expect(bhLines['Chi phí quảng cáo']).toBe(parseViNumber(profitBhRow!['Quảng cáo']));
  expect(bhLines['Lợi nhuận']).toBe(hungHomeBhLoss);
  expect(
    bhLines['Doanh thu'] +
      bhLines['Giá vốn'] +
      bhLines['Chi phí vận hành'] +
      bhLines['Phí nền tảng'] +
      bhLines['Chi phí quảng cáo']
  ).toBe(bhLines['Lợi nhuận']);

  // 4. Chị Lan POS-only P&L reconciliation across S10, S21, S13
  await switchRoleViaToolbar(page, 'Chị Lan');
  await gotoHash(page, '/home');
  const lanHomeRev = await readStatCardValue(page, 'Doanh thu tháng 11');
  const lanHomeNet = await readStatCardValue(page, 'Lãi ròng tháng 11');

  await gotoHash(page, '/analytics/profit');
  const lanProfitRows = await readTableRowsByHeader(page.locator('main table').first());
  expect(lanProfitRows.length).toBe(1);
  const lanP = {
    rev: parseViNumber(lanProfitRows[0]['Doanh thu']),
    cogs: parseViNumber(lanProfitRows[0]['Giá vốn']),
    op: parseViNumber(lanProfitRows[0]['Vận hành']),
    fee: parseViNumber(lanProfitRows[0]['Phí nền tảng']),
    ads: parseViNumber(lanProfitRows[0]['Quảng cáo']),
    net: parseViNumber(lanProfitRows[0]['Lợi nhuận']),
  };
  expect(lanP.rev).toBe(lanHomeRev);
  expect(lanP.net).toBe(lanHomeNet);
  expect(lanP.fee).toBe(0);
  expect(lanP.rev + lanP.cogs + lanP.op + lanP.fee + lanP.ads).toBeCloseTo(
    lanP.net,
    5
  );

  await gotoHash(page, '/analytics/branches/br-binhan');
  const lanBranchLines = await readLabeledKeyValues(
    page.locator('main .divide-y > div')
  );
  expect(lanBranchLines['Doanh thu']).toBe(lanP.rev);
  expect(lanBranchLines['Giá vốn']).toBe(lanP.cogs);
  expect(lanBranchLines['Chi phí vận hành']).toBe(lanP.op);
  expect(lanBranchLines['Phí nền tảng']).toBe(lanP.fee);
  expect(lanBranchLines['Chi phí quảng cáo']).toBe(lanP.ads);
  expect(lanBranchLines['Lợi nhuận']).toBe(lanP.net);
  expect(
    lanBranchLines['Doanh thu'] +
      lanBranchLines['Giá vốn'] +
      lanBranchLines['Chi phí vận hành'] +
      lanBranchLines['Phí nền tảng'] +
      lanBranchLines['Chi phí quảng cáo']
  ).toBeCloseTo(lanBranchLines['Lợi nhuận'], 5);
});

test('Workspace isolation, An Nhiên / Việt An rules & no raw route strings', async ({
  page,
}) => {
  // Valid invite must be Mẹ & Bé Bình An, never An Nhiên
  await gotoHash(page, '/invite/inv-binh-an');
  const validInvText = await page.locator('#root').innerText();
  expect(validInvText).toContain('Mini-mart Mẹ & Bé Bình An');
  expect(validInvText).not.toContain('An Nhiên');
  expect(validInvText).not.toContain('Việt An');
  expect(validInvText).not.toMatch(RAW_ROUTE_REGEX);

  // An Nhiên allowed only in expired / revoked invitation states
  await gotoHash(page, '/invite/expired');
  await expect(page.locator('#root')).toContainText('Chuỗi Mỹ phẩm An Nhiên');
  await page.getByRole('button', { name: 'Yêu cầu lời mời mới' }).click();
  await expect(page.getByRole('dialog')).toContainText('Chuỗi Mỹ phẩm An Nhiên');
  await page.keyboard.press('Escape');

  await gotoHash(page, '/invite/revoked');
  await expect(page.locator('#root')).toContainText('Chuỗi Mỹ phẩm An Nhiên');

  const roleRoutes: Record<RoleName, string[]> = {
    Tuấn: [
      '/home',
      '/briefing',
      '/copilot',
      '/copilot/history',
      '/copilot/saved',
      '/analytics/sales',
      '/analytics/profit',
      '/analytics/channels',
      '/analytics/branches/br-tuan-q7',
      '/inventory',
      '/inventory/sku/AO-TRANG',
      '/actions',
      '/actions/PLAN-204',
      '/onboarding/sources',
      '/sync/sku-mapper',
      '/account/preferences',
      '/help',
    ],
    Mai: [
      '/home',
      '/shifts/current',
      '/shifts/history',
      '/inventory',
      '/inventory/sku/SUA-BOT-2',
      '/tasks',
      '/actions',
      '/actions/ACT-104',
      '/account/preferences',
      '/help',
    ],
    Hưng: [
      '/home',
      '/chain',
      '/analytics/sales',
      '/analytics/profit',
      '/analytics/channels',
      '/analytics/branches/br-hung-bh',
      '/inventory',
      '/inventory/sku/SER-C30',
      '/inventory/forecast',
      '/inventory/replenish',
      '/inventory/transfers',
      '/actions/scenarios',
      '/actions',
      '/actions/PLAN-201',
      '/actions/PLAN-203',
      '/tasks',
      '/reports',
      '/help',
    ],
    Khánh: [
      '/home',
      '/data/sources',
      '/data/quality',
      '/settings/health',
      '/activity',
      '/sync/sku-mapper',
      '/inventory',
      '/inventory/sku/SER-C30',
      '/actions',
      '/actions/ACT-104',
      '/analytics/sales',
      '/help',
    ],
    'Chị Lan': [
      '/home',
      '/copilot',
      '/analytics/sales',
      '/analytics/profit',
      '/inventory',
      '/actions',
      '/settings/members',
      '/settings/business',
      '/account/preferences',
      '/help',
    ],
  };

  for (const [role, routes] of Object.entries(roleRoutes) as [
    RoleName,
    string[],
  ][]) {
    await switchRoleViaToolbar(page, role);
    for (const route of routes) {
      await gotoHash(page, route);
      const bodyText = await page.locator('#root').innerText();
      expect(bodyText, `${role} ${route}: Việt An leak`).not.toContain('Việt An');
      expect(bodyText, `${role} ${route}: An Nhiên leak`).not.toContain('An Nhiên');
      expect(bodyText, `${role} ${route}: raw route string`).not.toMatch(
        RAW_ROUTE_REGEX
      );

      if (role === 'Tuấn' || role === 'Mai' || role === 'Chị Lan') {
        expect(bodyText, `${role} ${route}: Hưng Beauty leak`).not.toContain(
          'Hưng Beauty'
        );
      }
    }
  }
});

test('Mai financial & unit-cost guardrails across allowed and blocked routes', async ({
  page,
}) => {
  await switchRoleViaToolbar(page, 'Mai');

  // Shift revenue IS visible
  await gotoHash(page, '/home');
  await expect(page.locator('main')).toContainText('11.450.000 ₫');

  await gotoHash(page, '/shifts/current');
  await expect(page.locator('main')).toContainText('11.450.000 ₫');

  await gotoHash(page, '/shifts/history');
  await expect(page.locator('main')).toContainText('9.870.000 ₫');

  await gotoHash(page, '/account/preferences');
  await expect(page.locator('main')).toContainText('11.450.000 ₫');

  // Allowed operational routes must NEVER expose profit, cost, unit cost, or tied capital
  const allowedRoutes = [
    '/home',
    '/shifts/current',
    '/shifts/history',
    '/inventory',
    '/inventory/sku/SUA-BOT-2',
    '/inventory/sku/BIM-M',
    '/tasks',
    '/actions',
    '/actions/ACT-104',
    '/account/preferences',
  ];

  const forbiddenForMai = [
    'Lợi nhuận',
    'Lãi ròng',
    'Biên lãi',
    'Chi phí',
    'Phí sàn',
    'Giá vốn',
    'Giá nhập',
    'Vốn đọng',
    '380.000 ₫',
    '210.000 ₫',
    '312 tr ₫',
    '34,8 tr ₫',
  ];

  const assertNoMaiLeak = (text: string, context: string) => {
    for (const term of forbiddenForMai) {
      expect(text, `Mai ${context} leaked "${term}"`).not.toContain(term);
    }
    expect(text, `Mai ${context} leaked "tr ₫"`).not.toContain('tr ₫');
  };

  for (const route of allowedRoutes) {
    await gotoHash(page, route);
    assertNoMaiLeak(await page.locator('main').innerText(), `${route} main`);
    assertNoMaiLeak(
      await page.getByTestId('t2-sidebar').innerText(),
      `${route} sidebar`
    );
    assertNoMaiLeak(
      await page.getByTestId('t2-header').innerText(),
      `${route} header`
    );
  }

  const checkDialogOverlay = async (
    context: string,
    trigger: () => Promise<void>
  ) => {
    await trigger();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    assertNoMaiLeak(await dialog.innerText(), context);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  };

  const checkExpectedToast = async (
    context: string,
    expectedText: string,
    trigger: () => Promise<void>
  ) => {
    await trigger();
    const toast = page
      .getByRole('status')
      .filter({ hasText: expectedText })
      .last();
    await expect(toast, `Mai ${context} toast not visible`).toBeVisible();
    assertNoMaiLeak(await toast.innerText(), context);
  };

  // Reachable shell & page overlays for Mai must also stay free of finance/cost leaks
  await gotoHash(page, '/home');
  await checkDialogOverlay('header scope switcher', () =>
    page
      .getByTestId('t2-header')
      .getByRole('button', { name: /Mẹ & Bé Bình An/ })
      .click()
  );
  await checkDialogOverlay('header verified evidence drawer', () =>
    page.getByTestId('t2-header').getByText('Đã xác thực · 10:20').click()
  );
  await checkDialogOverlay('sidebar live sources modal', () =>
    page
      .getByTestId('t2-sidebar')
      .getByRole('button', { name: /NGUỒN DỮ LIỆU LIVE/ })
      .click()
  );
  await checkDialogOverlay('/home defer modal', () =>
    page.locator('main').getByRole('button', { name: 'Để sau' }).click()
  );
  await checkDialogOverlay('/home rationale modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Vì sao đề xuất việc này?' })
      .click()
  );

  await gotoHash(page, '/inventory');
  await checkDialogOverlay('/inventory forecast modal', () =>
    page.locator('main').getByRole('button', { name: 'Dự báo nhu cầu' }).click()
  );
  await checkDialogOverlay('/inventory transfer modal', () =>
    page.locator('main').getByRole('button', { name: 'Chuyển kho' }).click()
  );

  await gotoHash(page, '/inventory/sku/SUA-BOT-2');
  await checkDialogOverlay('SKU SUA-BOT-2 evidence drawer', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem bằng chứng nguồn' })
      .click()
  );
  await checkDialogOverlay('SKU SUA-BOT-2 forecast modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Dự báo nhu cầu' })
      .click()
  );
  await checkDialogOverlay('SKU SUA-BOT-2 saved modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Thông tin đã lưu' })
      .click()
  );
  await checkDialogOverlay('SKU SUA-BOT-2 mapping modal', () =>
    page.locator('main').getByRole('button', { name: 'Xem ánh xạ' }).click()
  );

  await gotoHash(page, '/inventory/sku/BIM-M');
  await checkDialogOverlay('SKU BIM-M evidence drawer', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem bằng chứng nguồn' })
      .click()
  );
  await checkDialogOverlay('SKU BIM-M forecast modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Dự báo nhu cầu' })
      .click()
  );
  await checkDialogOverlay('SKU BIM-M saved modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Thông tin đã lưu' })
      .click()
  );
  await checkDialogOverlay('SKU BIM-M mapping modal', () =>
    page.locator('main').getByRole('button', { name: 'Xem ánh xạ' }).click()
  );

  await gotoHash(page, '/tasks');
  await checkDialogOverlay('/tasks evidence drawer', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem bằng chứng nguồn' })
      .click()
  );

  await gotoHash(page, '/shifts/current');
  await checkDialogOverlay('/shifts/current overview modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem tổng quan cửa hàng' })
      .click()
  );
  await checkExpectedToast(
    '/shifts/current draft open toast',
    'Đã lưu bản nháp ca làm việc',
    () => page.locator('main').getByRole('button', { name: 'Bản nháp ca' }).click()
  );
  const shiftDraftDialog = page.getByRole('dialog');
  await expect(shiftDraftDialog).toBeVisible();
  assertNoMaiLeak(await shiftDraftDialog.innerText(), '/shifts/current draft modal');
  await checkExpectedToast(
    '/shifts/current draft save toast',
    'Đã lưu bản nháp ca làm việc',
    () =>
      shiftDraftDialog.getByRole('button', { name: 'Lưu ghi chú nháp' }).click()
  );
  await expect(shiftDraftDialog).toBeHidden();
  await checkExpectedToast(
    '/shifts/current send Zalo toast',
    'Đã gửi Báo cáo Ca 1 lên Nhóm Zalo Quản lý (mô phỏng)',
    () =>
      page
        .locator('main')
        .getByRole('button', {
          name: 'Gửi Báo cáo Ca đã xác thực lên Nhóm Zalo Quản lý',
        })
        .click()
  );

  await gotoHash(page, '/shifts/history');
  await checkDialogOverlay('/shifts/history handover modal', () =>
    page.locator('main').getByRole('button', { name: 'Nhận bàn giao' }).click()
  );
  await page.locator('main').getByRole('button', { name: 'Nhận bàn giao' }).click();
  await checkExpectedToast(
    '/shifts/history accept handover toast',
    'Đã nhận bàn giao Ca 2',
    () =>
      page
        .getByRole('dialog')
        .getByRole('button', { name: 'Xác nhận nhận bàn giao' })
        .click()
  );

  await gotoHash(page, '/account/preferences');
  await page.locator('main').getByRole('button', { name: 'Lớn 16px' }).click();
  await page.getByTestId('t2-sidebar').getByRole('button', { name: 'Hôm nay' }).click();
  const unsavedDialog = page.getByRole('dialog');
  await expect(unsavedDialog).toBeVisible();
  assertNoMaiLeak(
    await unsavedDialog.innerText(),
    '/account/preferences unsaved changes modal'
  );
  await unsavedDialog.getByRole('button', { name: 'Ở lại' }).click();
  await expect(unsavedDialog).toBeHidden();
  await checkExpectedToast(
    '/account/preferences save toast',
    'Đã lưu tùy chọn cá nhân',
    () => page.locator('main').getByRole('button', { name: 'Lưu thay đổi' }).click()
  );

  await gotoHash(page, '/actions/ACT-104');
  await checkDialogOverlay('ACT-104 evidence drawer', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem bằng chứng nguồn' })
      .click()
  );
  await checkDialogOverlay('ACT-104 adjustment modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Yêu cầu điều chỉnh' })
      .click()
  );
  await checkDialogOverlay('ACT-104 accept modal', () =>
    page.locator('main').getByRole('button', { name: 'Nhận việc' }).click()
  );
  await page.locator('main').getByRole('button', { name: 'Nhận việc' }).click();
  await checkExpectedToast(
    'ACT-104 acknowledge toast',
    'Đã ghi nhận Mai nhận việc ACT-104',
    () =>
      page
        .getByRole('dialog')
        .getByRole('button', { name: 'Xác nhận nhận việc' })
        .click()
  );
  await checkDialogOverlay('ACT-104 count modal', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xác nhận kiểm đếm' })
      .click()
  );

  // Confirm count -> check status toast & banner, then /actions evidence drawer, then /settings/health guard
  await page.locator('main').getByRole('button', { name: 'Xác nhận kiểm đếm' }).click();
  await checkExpectedToast(
    'ACT-104 count toast',
    'Đã ghi nhận kết quả kiểm đếm · Chờ bằng chứng',
    () =>
      page.getByRole('dialog').getByRole('button', { name: 'Tôi đã kiểm đếm' }).click()
  );
  for (const statusText of await page.getByRole('status').allInnerTexts()) {
    assertNoMaiLeak(statusText, 'ACT-104 status notification');
  }
  await gotoHash(page, '/actions');
  await checkDialogOverlay('/actions evidence drawer', () =>
    page
      .locator('main')
      .getByRole('button', { name: 'Xem nguồn theo dõi' })
      .click()
  );
  await gotoHash(page, '/actions/ACT-104');
  await page
    .locator('main')
    .getByRole('button', { name: 'Kiểm tra tình trạng nguồn' })
    .click();
  await expect(page).toHaveURL(/#\/settings\/health$/);
  await expect(page.locator('main')).toContainText('Giới hạn quyền truy cập');

  // Blocked finance and admin routes render permission boundary and zero finance numbers
  const blockedFinanceRoutes = [
    '/analytics/sales',
    '/analytics/profit',
    '/analytics/channels',
    '/analytics/branches/br-binhan',
    '/chain',
    '/reports',
    '/copilot',
    '/settings/health',
    '/data/sources',
    '/data/quality',
    '/sync/sku-mapper',
  ];

  for (const route of blockedFinanceRoutes) {
    await gotoHash(page, route);
    const text = await page.locator('main').innerText();
    expect(text, `Mai ${route} missing permission gate`).toContain(
      'Giới hạn quyền truy cập'
    );
    expect(text).not.toContain('tr ₫');
    expect(text).not.toContain('380.000 ₫');
    expect(text).not.toContain('210.000 ₫');
    await expect(
      page.locator('main').getByRole('button', { name: 'Về Hôm nay' })
    ).toBeVisible();
  }

  for (const route of ['/settings/members', '/settings/business']) {
    await gotoHash(page, route);
    const text = await page.locator('main').innerText();
    expect(text).toContain('Chỉ chủ cửa hàng mới có quyền');
    expect(text).not.toContain('tr ₫');
  }
});
