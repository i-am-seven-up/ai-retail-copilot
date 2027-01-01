import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  assertNoErrors,
  attachErrorListeners,
  gotoHash,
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

async function snapshotStorage(page: Page): Promise<string> {
  return page.evaluate(() => JSON.stringify(localStorage));
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function restoreAndReloadRoute(
  page: Page,
  snap: string,
  route: string,
  preNavRoute?: string
): Promise<void> {
  await page.evaluate((raw) => {
    localStorage.clear();
    const parsed = JSON.parse(raw) as Record<string, string>;
    for (const [k, v] of Object.entries(parsed)) {
      localStorage.setItem(k, v);
    }
  }, snap);
  await page.reload();
  await page.locator('#root').waitFor({ state: 'visible' });
  if (preNavRoute) {
    await gotoHash(page, preNavRoute);
  }
  await gotoHash(page, route);
  await expect(page).toHaveURL(new RegExp(`#${escapeRegex(route)}$`));
  await expect(page.locator('#root')).not.toContainText('Chưa có trong bản demo');
}

type EffectKind =
  | 'hash-changed'
  | 'dialog-opened'
  | 'dialog-closed'
  | 'menu-opened'
  | 'toast-shown'
  | 'dialog-changed'
  | 'dom-changed';

interface ControlTarget {
  label: string;
  occ: number;
}

const CLOSE_LABELS = new Set([
  'Đóng hộp thoại',
  'Đóng ngăn',
  'Đóng',
  'Hủy',
]);

async function assertClickProducesEffect(
  page: Page,
  control: Locator,
  label: string,
  route: string
): Promise<EffectKind> {
  const prevHash = new URL(page.url()).hash;
  const prevHtml = await page.locator('#root').innerHTML();
  const prevDialogs = await page.getByRole('dialog').count();
  const prevMenus = await page.getByRole('menu').count();
  const prevToasts = await page.getByRole('status').count();
  const prevDialogHtml =
    prevDialogs > 0 ? await page.getByRole('dialog').last().innerHTML() : '';

  await control.click();

  let effect: EffectKind | 'none' = 'none';

  await expect
    .poll(
      async () => {
        const nextHash = new URL(page.url()).hash;
        if (nextHash !== prevHash) {
          effect = 'hash-changed';
          return effect;
        }
        const nextDialogs = await page.getByRole('dialog').count();
        if (nextDialogs > prevDialogs) {
          effect = 'dialog-opened';
          return effect;
        }
        if (nextDialogs < prevDialogs) {
          effect = 'dialog-closed';
          return effect;
        }
        if ((await page.getByRole('menu').count()) > prevMenus) {
          effect = 'menu-opened';
          return effect;
        }
        if ((await page.getByRole('status').count()) > prevToasts) {
          effect = 'toast-shown';
          return effect;
        }
        if (prevDialogs > 0 && nextDialogs > 0) {
          const nextDialogHtml = await page
            .getByRole('dialog')
            .last()
            .innerHTML();
          if (nextDialogHtml !== prevDialogHtml) {
            effect = 'dialog-changed';
            return effect;
          }
        }
        const nextHtml = await page.locator('#root').innerHTML();
        if (nextHtml !== prevHtml) {
          effect = 'dom-changed';
          return effect;
        }
        return 'none';
      },
      {
        message: `Dead click on "${label}" at ${route}`,
        timeout: 2000,
      }
    )
    .not.toBe('none');

  return effect as EffectKind;
}

async function listVisibleControls(
  scope: Locator,
  options?: {
    skipLabels?: string[];
    clickLastLabels?: string[];
    clickLastPrefixes?: string[];
    putCloseLast?: boolean;
  }
): Promise<ControlTarget[]> {
  const skip = new Set(options?.skipLabels ?? []);
  const clickLast = new Set(options?.clickLastLabels ?? []);
  const clickLastPrefixes = options?.clickLastPrefixes ?? [];
  const isDeferred = (lbl: string): boolean =>
    clickLast.has(lbl) ||
    clickLastPrefixes.some((p) => lbl.startsWith(p)) ||
    (Boolean(options?.putCloseLast) && CLOSE_LABELS.has(lbl));

  const items = await scope
    .locator('button, a[href], [role="menuitem"]')
    .evaluateAll((els) =>
      els
        .filter((el) => {
          if (el.closest('[data-testid="demo-toolbar"]')) return false;
          const htmlEl = el as HTMLElement;
          if (htmlEl.hasAttribute('disabled')) return false;
          const style = window.getComputedStyle(htmlEl);
          if (style.display === 'none' || style.visibility === 'hidden') {
            return false;
          }
          const rect = htmlEl.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return false;
          return true;
        })
        .map((el) => ({
          label: (el.getAttribute('aria-label') || el.textContent || '')
            .replace(/\s+/g, ' ')
            .trim(),
          ariaCurrent: el.getAttribute('aria-current'),
          ariaSelected: el.getAttribute('aria-selected'),
          ariaPressed: el.getAttribute('aria-pressed'),
          ariaChecked: el.getAttribute('aria-checked'),
        }))
    );

  const seenCount = new Map<string, number>();
  const targets: ControlTarget[] = [];
  const deferred: ControlTarget[] = [];

  for (const item of items) {
    const occ = seenCount.get(item.label) ?? 0;
    seenCount.set(item.label, occ + 1);

    if (
      !item.label ||
      skip.has(item.label) ||
      item.ariaCurrent === 'page' ||
      item.ariaSelected === 'true' ||
      item.ariaPressed === 'true' ||
      item.ariaChecked === 'true'
    ) {
      continue;
    }

    if (isDeferred(item.label)) {
      deferred.push({ label: item.label, occ });
    } else {
      targets.push({ label: item.label, occ });
    }
  }

  return [...targets, ...deferred];
}

async function locateControl(
  scope: Locator,
  target: ControlTarget,
  route: string
): Promise<Locator> {
  const elemIdx = await scope
    .locator('button, a[href], [role="menuitem"]')
    .evaluateAll(
      (els, { wantedLabel, wantedOcc }) => {
        let seen = 0;
        for (let i = 0; i < els.length; i += 1) {
          const el = els[i] as HTMLElement;
          if (el.closest('[data-testid="demo-toolbar"]')) continue;
          if (el.hasAttribute('disabled')) continue;
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') {
            continue;
          }
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const txt = (el.getAttribute('aria-label') || el.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
          if (txt === wantedLabel) {
            if (seen === wantedOcc) return i;
            seen += 1;
          }
        }
        return -1;
      },
      { wantedLabel: target.label, wantedOcc: target.occ }
    );

  expect(
    elemIdx,
    `Control "${target.label}" (#${target.occ}) not found at ${route}`
  ).toBeGreaterThanOrEqual(0);

  return scope.locator('button, a[href], [role="menuitem"]').nth(elemIdx);
}

async function reopenTriggerAndOverlay(
  page: Page,
  baseSnap: string,
  route: string,
  containerSelector: string,
  trigger: ControlTarget,
  overlayKind: 'dialog' | 'menu',
  options?: {
    beforeClick?: (label: string) => Promise<void>;
    preNavRoute?: string;
  }
): Promise<void> {
  await restoreAndReloadRoute(page, baseSnap, route, options?.preNavRoute);
  if (options?.beforeClick) {
    await options.beforeClick(trigger.label);
  }
  const triggerControl = await locateControl(
    page.locator(containerSelector),
    trigger,
    route
  );
  await triggerControl.click();
  if (overlayKind === 'dialog') {
    await page.getByRole('dialog').last().waitFor({ state: 'visible' });
  } else {
    await page.getByRole('menu').last().waitFor({ state: 'visible' });
  }
}

async function crawlOverlayControls(
  page: Page,
  roleLabel: string,
  route: string,
  baseSnap: string,
  containerSelector: string,
  trigger: ControlTarget,
  overlayKind: 'dialog' | 'menu',
  options?: {
    beforeClick?: (label: string) => Promise<void>;
    preNavRoute?: string;
  }
): Promise<void> {
  const overlay =
    overlayKind === 'dialog'
      ? page.getByRole('dialog').last()
      : page.getByRole('menu').last();

  const controls = await listVisibleControls(overlay, { putCloseLast: true });
  const initialLabels = new Set(controls.map((c) => c.label));

  for (let i = 0; i < controls.length; i += 1) {
    const item = controls[i];
    if (i > 0) {
      await reopenTriggerAndOverlay(
        page,
        baseSnap,
        route,
        containerSelector,
        trigger,
        overlayKind,
        options
      );
    }

    const activeOverlay =
      overlayKind === 'dialog'
        ? page.getByRole('dialog').last()
        : page.getByRole('menu').last();
    const matched = await locateControl(activeOverlay, item, route);
    const effect = await assertClickProducesEffect(
      page,
      matched,
      `${roleLabel}: ${trigger.label} -> ${item.label}`,
      route
    );

    if (
      overlayKind === 'dialog' &&
      (effect === 'dialog-changed' || effect === 'dialog-opened') &&
      (await page.getByRole('dialog').count()) > 0
    ) {
      const updatedDialog = page.getByRole('dialog').last();
      const revealed = (
        await listVisibleControls(updatedDialog, { putCloseLast: true })
      ).filter((c) => !initialLabels.has(c.label) && !CLOSE_LABELS.has(c.label));

      for (let r = 0; r < revealed.length; r += 1) {
        const revItem = revealed[r];
        if (r > 0) {
          await reopenTriggerAndOverlay(
            page,
            baseSnap,
            route,
            containerSelector,
            trigger,
            'dialog',
            options
          );
          const parentCtrl = await locateControl(
            page.getByRole('dialog').last(),
            item,
            route
          );
          await parentCtrl.click();
          await page.getByRole('dialog').last().waitFor({ state: 'visible' });
        }
        const revMatched = await locateControl(
          page.getByRole('dialog').last(),
          revItem,
          route
        );
        await assertClickProducesEffect(
          page,
          revMatched,
          `${roleLabel}: ${trigger.label} -> ${item.label} -> ${revItem.label}`,
          route
        );
      }
    }
  }
}

async function crawlContainerControls(
  page: Page,
  roleLabel: string,
  route: string,
  containerSelector: string,
  baseSnap: string,
  options?: {
    expectedText?: string;
    expectedTexts?: string[];
    expectedHeading?: string;
    skipLabels?: string[];
    clickLastLabels?: string[];
    clickLastPrefixes?: string[];
    beforeClick?: (label: string) => Promise<void>;
    preNavRoute?: string;
  }
): Promise<void> {
  const clickLast = new Set(options?.clickLastLabels ?? []);
  const clickLastPrefixes = options?.clickLastPrefixes ?? [];
  const isDeferred = (lbl: string) =>
    clickLast.has(lbl) || clickLastPrefixes.some((p) => lbl.startsWith(p));

  await restoreAndReloadRoute(page, baseSnap, route, options?.preNavRoute);

  const container = page.locator(containerSelector);
  if (options?.expectedHeading) {
    await expect(
      container.getByRole('heading', { name: options.expectedHeading })
    ).toBeVisible();
  }
  if (options?.expectedText) {
    await expect(container).toContainText(options.expectedText);
  }
  if (options?.expectedTexts) {
    for (const txt of options.expectedTexts) {
      await expect(container).toContainText(txt);
    }
  }
  const ordered = await listVisibleControls(container, options);
  let needsReset = false;

  for (let idx = 0; idx < ordered.length; idx += 1) {
    const target = ordered[idx];
    const nextIsDeferred =
      idx + 1 < ordered.length && isDeferred(ordered[idx + 1].label);

    if (needsReset) {
      await restoreAndReloadRoute(page, baseSnap, route, options?.preNavRoute);
      needsReset = false;
    }

    if (options?.beforeClick) {
      await options.beforeClick(target.label);
    }

    const matched = await locateControl(container, target, route);
    const effect = await assertClickProducesEffect(
      page,
      matched,
      `${roleLabel}: ${target.label}`,
      route
    );

    const dialogOpen = (await page.getByRole('dialog').count()) > 0;
    const menuOpen = (await page.getByRole('menu').count()) > 0;
    const hashChanged = new URL(page.url()).hash !== `#${route}`;

    if (dialogOpen) {
      await crawlOverlayControls(
        page,
        roleLabel,
        route,
        baseSnap,
        containerSelector,
        target,
        'dialog',
        options
      );
      needsReset = true;
    } else if (menuOpen) {
      await crawlOverlayControls(
        page,
        roleLabel,
        route,
        baseSnap,
        containerSelector,
        target,
        'menu',
        options
      );
      needsReset = true;
    } else if (hashChanged) {
      needsReset = true;
    } else if (
      (effect === 'dom-changed' || effect === 'toast-shown') &&
      !nextIsDeferred
    ) {
      needsReset = true;
    }
  }
}

test('Shell (T2Sidebar & T2Header) controls respond across all 5 personas', async ({
  page,
}) => {
  test.setTimeout(180_000);

  const personas: { role: RoleName; nonHomeRoute: string }[] = [
    { role: 'Tuấn', nonHomeRoute: '/inventory' },
    { role: 'Mai', nonHomeRoute: '/inventory' },
    { role: 'Hưng', nonHomeRoute: '/inventory' },
    { role: 'Khánh', nonHomeRoute: '/inventory' },
    { role: 'Chị Lan', nonHomeRoute: '/inventory' },
  ];

  for (const p of personas) {
    await resetDemoStorage(page);
    await switchRoleViaToolbar(page, p.role);
    const snap = await snapshotStorage(page);

    await crawlContainerControls(
      page,
      `${p.role} Sidebar`,
      p.nonHomeRoute,
      '[data-testid="t2-sidebar"]',
      snap,
      { expectedText: 'Hôm nay' }
    );
    await crawlContainerControls(
      page,
      `${p.role} Header`,
      p.nonHomeRoute,
      '[data-testid="t2-header"]',
      snap,
      { expectedText: p.role }
    );
  }
});

test('All standalone routes & Tuấn routes respond with zero dead clicks', async ({
  page,
}) => {
  test.setTimeout(180_000);

  const standaloneRoutes: { route: string; expectedText: string }[] = [
    { route: '/login', expectedText: 'Đăng nhập' },
    { route: '/onboarding/workspace', expectedText: 'Tạo không gian' },
    { route: '/invite/inv-binh-an', expectedText: 'Mini-mart Mẹ & Bé Bình An' },
    { route: '/invite/expired', expectedText: 'Lời mời đã hết hạn' },
    { route: '/invite/revoked', expectedText: 'Lời mời đã bị thu hồi' },
  ];

  const baseSnap = await snapshotStorage(page);
  for (const item of standaloneRoutes) {
    await crawlContainerControls(page, 'Standalone', item.route, '#root', baseSnap, {
      expectedText: item.expectedText,
    });
  }

  await resetDemoStorage(page);
  await switchRoleViaToolbar(page, 'Tuấn');
  const tuanSnap = await snapshotStorage(page);

  const tuanRoutes: { route: string; expectedText: string }[] = [
    { route: '/home', expectedText: 'Chào Tuấn, hôm nay có 1 việc đáng làm' },
    { route: '/briefing', expectedText: 'Bản tin Giao ban 08:00 Sáng' },
    { route: '/copilot', expectedText: 'Trợ lý AI Copilot' },
    { route: '/copilot/history', expectedText: 'Lịch sử hội thoại' },
    { route: '/copilot/saved', expectedText: 'Thông tin đã lưu' },
    { route: '/analytics/sales', expectedText: 'Phân tích doanh số' },
    { route: '/analytics/profit', expectedText: 'Phân tích lợi nhuận' },
    { route: '/analytics/channels', expectedText: 'Hiệu quả kênh bán' },
    { route: '/analytics/branches/br-tuan-q7', expectedText: 'Chẩn đoán cửa hàng' },
    { route: '/inventory', expectedText: 'Tổng quan tồn kho' },
    { route: '/inventory/sku/AO-TRANG', expectedText: 'AO-TRANG · Áo thun trắng' },
    { route: '/actions', expectedText: 'Theo dõi hành động' },
    { route: '/actions/PLAN-204', expectedText: 'PLAN-204 · Xả hàng' },
    { route: '/onboarding/sources', expectedText: 'Kết nối nguồn dữ liệu trong dưới 3 phút' },
    { route: '/sync/sku-mapper', expectedText: 'Khớp mã hàng giữa các kênh' },
    { route: '/account/preferences', expectedText: 'Hồ sơ và tùy chọn' },
  ];

  for (const item of tuanRoutes) {
    const { route, expectedText } = item;
    await crawlContainerControls(page, 'Tuấn', route, 'main', tuanSnap, {
      expectedText,
      clickLastLabels:
        route === '/copilot/history'
          ? ['Tất cả hội thoại']
          : route === '/copilot/saved'
            ? ['Tất cả']
            : route === '/inventory'
              ? ['Nhóm tồn chậm (480)']
              : undefined,
      beforeClick: async (label) => {
        if (route === '/copilot' && label === 'Gửi ↑') {
          await page
            .locator('main input[type="text"]')
            .fill('Doanh thu hôm nay');
        }
      },
    });
  }
});

test('All Mai & Chị Lan routes respond with zero dead clicks', async ({
  page,
}) => {
  test.setTimeout(180_000);

  await switchRoleViaToolbar(page, 'Mai');
  const maiSnap = await snapshotStorage(page);

  const maiRoutes: { route: string; expectedText: string }[] = [
    { route: '/home', expectedText: 'Ca 1: 11.450.000 ₫' },
    { route: '/shifts/current', expectedText: 'Báo cáo Ca 1 đã sẵn sàng' },
    { route: '/shifts/history', expectedText: 'Trợ lý báo cáo ca' },
    { route: '/inventory', expectedText: 'SUA-BOT-2' },
    { route: '/inventory/sku/SUA-BOT-2', expectedText: 'SUA-BOT-2 · Sữa bột số 2' },
    { route: '/tasks', expectedText: 'Việc của tôi & Chờ duyệt' },
    { route: '/actions', expectedText: 'Theo dõi hành động' },
    { route: '/actions/ACT-104', expectedText: 'Kiểm kệ sữa bột số 2' },
    { route: '/account/preferences', expectedText: 'Hồ sơ và tùy chọn' },
  ];

  for (const item of maiRoutes) {
    const { route, expectedText } = item;
    await crawlContainerControls(page, 'Mai', route, 'main', maiSnap, {
      expectedText,
      clickLastLabels: route === '/tasks' ? ['Việc của tôi · 1'] : undefined,
      clickLastPrefixes:
        route === '/shifts/history' ? ['02/12 · Ca 2'] : undefined,
    });
  }

  await resetDemoStorage(page);
  await switchRoleViaToolbar(page, 'Chị Lan');
  const lanSnap = await snapshotStorage(page);

  const lanRoutes: { route: string; expectedText: string }[] = [
    { route: '/home', expectedText: 'Chào Chị Lan · Mini-mart Mẹ & Bé Bình An' },
    { route: '/settings/members', expectedText: 'Thành viên và quyền truy cập' },
    { route: '/settings/business', expectedText: 'Cài đặt doanh nghiệp' },
    { route: '/help', expectedText: 'Trợ giúp' },
  ];

  for (const item of lanRoutes) {
    const { route, expectedText } = item;
    await crawlContainerControls(page, 'Chị Lan', route, 'main', lanSnap, {
      expectedText,
      preNavRoute: route === '/help' ? '/settings/business' : undefined,
      clickLastLabels:
        route === '/help' ? ['Tài khoản và quyền'] : undefined,
      beforeClick: async (label) => {
        if (route === '/settings/business' && label === 'Khôi phục') {
          await page.locator('#threshold-low-stock').fill('9');
        }
      },
    });
  }
});

test('All Hưng & Khánh routes respond with zero dead clicks', async ({
  page,
}) => {
  test.setTimeout(180_000);

  await switchRoleViaToolbar(page, 'Hưng');
  const hungSnap = await snapshotStorage(page);

  const hungRoutes: { route: string; expectedText: string }[] = [
    { route: '/home', expectedText: 'Chuỗi lãi 412,8 tr ₫ tháng 11' },
    { route: '/chain', expectedText: 'Tổng quan Chuỗi 15 Chi nhánh' },
    { route: '/analytics/branches/br-hung-bh', expectedText: 'Chẩn đoán chi nhánh' },
    { route: '/analytics/sales', expectedText: 'Phân tích doanh số' },
    { route: '/analytics/profit', expectedText: 'Phân tích lợi nhuận' },
    { route: '/analytics/channels', expectedText: 'Hiệu quả kênh bán' },
    { route: '/inventory', expectedText: 'Tổng quan tồn kho' },
    { route: '/inventory/sku/SER-C30', expectedText: 'SER-C30 · Serum Vitamin C 30ml' },
    { route: '/inventory/forecast', expectedText: 'Dự báo nhu cầu' },
    { route: '/inventory/replenish', expectedText: 'Kế hoạch nhập hàng' },
    { route: '/inventory/transfers', expectedText: 'Kế hoạch chuyển kho' },
    { route: '/actions/scenarios', expectedText: 'So sánh kịch bản' },
    { route: '/actions', expectedText: 'Theo dõi hành động' },
    { route: '/actions/PLAN-201', expectedText: 'PLAN-201 · Nhập hàng' },
    { route: '/actions/PLAN-202', expectedText: 'PLAN-202 · Chuyển kho' },
    { route: '/actions/PLAN-203', expectedText: 'PLAN-203 · Tạo combo' },
    { route: '/tasks', expectedText: 'Việc của tôi & Chờ duyệt' },
    { route: '/reports', expectedText: 'Thư viện báo cáo' },
  ];

  for (const item of hungRoutes) {
    const { route, expectedText } = item;
    await crawlContainerControls(page, 'Hưng', route, 'main', hungSnap, {
      expectedText,
      clickLastLabels:
        route === '/inventory/replenish'
          ? ['10 hộp · Cơ sở']
          : route === '/inventory/transfers'
            ? ['6 hộp · Khuyến nghị']
            : undefined,
    });
  }

  await resetDemoStorage(page);
  await switchRoleViaToolbar(page, 'Khánh');
  const khanhSnap = await snapshotStorage(page);

  const khanhRoutes: {
    route: string;
    expectedText?: string;
    expectedHeading?: string;
    expectedTexts?: string[];
  }[] = [
    { route: '/home', expectedText: '2 việc cần xử lý' },
    { route: '/data/sources', expectedText: 'Nguồn dữ liệu' },
    { route: '/data/quality', expectedText: 'Chất lượng dữ liệu' },
    { route: '/settings/health', expectedText: 'Sức khỏe kết nối' },
    { route: '/activity', expectedText: 'Thông báo và hoạt động' },
    { route: '/sync/sku-mapper', expectedText: 'Khớp mã hàng giữa các kênh' },
    { route: '/actions', expectedText: 'Theo dõi hành động' },
    {
      route: '/actions/ACT-104',
      expectedHeading: 'Chi tiết việc đã giao',
      expectedTexts: [
        'Kiểm tra tồn SER-C30 tại CN Biên Hòa',
        'ACT-104',
        'SER-C30',
        '20 hộp',
      ],
    },
    { route: '/help', expectedText: 'Trợ giúp' },
  ];

  for (const item of khanhRoutes) {
    const { route, expectedText, expectedHeading, expectedTexts } = item;
    await crawlContainerControls(page, 'Khánh', route, 'main', khanhSnap, {
      expectedText,
      expectedHeading,
      expectedTexts,
      preNavRoute: route === '/help' ? '/settings/health' : undefined,
      clickLastLabels: route === '/help' ? ['Kết nối dữ liệu'] : undefined,
    });
  }
});
