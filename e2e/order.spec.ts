import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const scenarios = [
  { id: 'received', label: 'Получена', matched: 0, total: null },
  { id: 'matching', label: 'Подбор товаров', matched: 4, total: '54 734 ₽' },
  { id: 'partial', label: 'Частично готова', matched: 9, total: '131 786 ₽' },
  { id: 'ready', label: 'Готова', matched: 10, total: '136 826 ₽' },
] as const;

const invoicePath =
  process.env['TEST_API'] === '1'
    ? '/api/orders/853933/invoice/pdf'
    : './documents/invoice-demo.pdf';
const downloadButton = (page: Page) => page.getByRole('button', { name: /Скачать счёт/i });

async function startPendingDownload(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let count = 0;
  await page.route(invoicePath, async (route) => {
    count++;
    await gate;
    await route.continue();
  });
  const [request] = await Promise.all([
    page.waitForRequest(invoicePath),
    downloadButton(page).click(),
  ]);
  const loading = page.getByRole('button', { name: /Скачиваем/ });
  await expect(loading).toBeDisabled();
  await expect(loading).toHaveAttribute('aria-busy', 'true');
  return { request, loading, release, count: () => count };
}

async function openOrder(page: Page, url = './') {
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeVisible();
  await expect(page.locator('table tbody tr')).toHaveCount(10);
}

for (const { id, label, matched, total } of scenarios) {
  test(`По прямой ссылке открывается этап «${label}»`, async ({ page }) => {
    await openOrder(page, `?scenario=${id}`);
    const main = page.getByRole('main');
    await expect(main.locator('[aria-current="step"]')).toContainText(label);
    await expect(main.locator('tbody tr').filter({ hasText: '₽' })).toHaveCount(matched);
    if (total) {
      await expect(main).toContainText(total);
    } else {
      await expect(main).not.toContainText('₽');
    }
    await expect(downloadButton(page)).toHaveCount(id === 'partial' ? 1 : 0);
  });
}

test('У неподобранного тройника нет цены, в сводке сумма за девять позиций', async ({ page }) => {
  await openOrder(page);
  const rows = page.locator('table tbody tr');
  const pending = rows.filter({ hasText: 'Тройник DN160/110 45°' });
  await expect(pending).toBeVisible();
  await expect(pending).toContainText(/4\s*шт/);
  await expect(pending).not.toContainText('₽');
  await expect(page.getByRole('main')).toContainText('131 786 ₽');
  await expect(page.getByRole('main')).toContainText(/не оплачен/i);
});

test('Загрузка блокирует повторное нажатие и сохраняет исходный PDF через Blob', async ({
  page,
}) => {
  await openOrder(page);
  const pending = await startPendingDownload(page);
  expect(pending.request.method()).toBe('GET');
  expect(['fetch', 'xhr']).toContain(pending.request.resourceType());
  await pending.loading.click({ force: true });
  const saved = page.waitForEvent('download');
  pending.release();
  const download = await saved;
  expect(pending.count()).toBe(1);
  expect(new URL(download.url()).protocol).toBe('blob:');
  expect(download.suggestedFilename()).toBe('DEMO-853933.pdf');
  const expected = await readFile('public/documents/invoice-demo.pdf');
  const actual = await readFile(await download.path());
  expect(actual.subarray(0, 5).toString()).toBe('%PDF-');
  expect(actual.equals(expected)).toBe(true);
  await expect(downloadButton(page)).toBeEnabled();
});

for (const [problem, response, message] of [
  ['нет сети', null, 'Проверьте подключение'],
  ['HTTP 404', { status: 404 }, 'Файл счёта не найден'],
  ['HTTP 503', { status: 503 }, 'Не удалось скачать счёт'],
  [
    'HTML вместо PDF',
    { status: 200, contentType: 'application/pdf', body: '<html>Not a PDF</html>' },
    'пустой или неполный PDF',
  ],
] as const) {
  test(`Повтор скачивания после ошибки — ${problem}`, async ({ page }) => {
    await openOrder(page);
    await page.route(
      invoicePath,
      (route) => (response ? route.fulfill(response) : route.abort('internetdisconnected')),
      { times: 1 },
    );
    const downloads: string[] = [];
    page.on('download', (file) => downloads.push(file.suggestedFilename()));
    await downloadButton(page).click();
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(message);
    expect(downloads).toEqual([]);
    await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Повторить скачивание/ }).click(),
    ]);
    await expect(alert).toBeHidden();
    await expect(downloadButton(page)).toBeEnabled();
    expect(downloads).toEqual(['DEMO-853933.pdf']);
  });
}

test('При смене сценария запрос старого счёта отменяется без ошибки', async ({ page }) => {
  await openOrder(page);
  const downloads: string[] = [];
  page.on('download', (file) => downloads.push(file.suggestedFilename()));
  const pending = await startPendingDownload(page);
  const cancelled = page.waitForEvent('requestfailed', (request) => request === pending.request);
  await page.getByRole('button', { name: 'Демо-сценарий' }).click();
  await page.getByRole('button', { name: 'Готова', exact: true }).click();
  await expect(page.getByText('Счёт готовится')).toBeVisible();
  pending.release();
  await cancelled;
  await page.goBack();
  await expect(downloadButton(page)).toBeEnabled();
  await expect(page.getByRole('alert')).toBeHidden();
  expect(downloads).toEqual([]);
});

test('Смена сценария обновляет URL, сумму и счёт, работает история браузера', async ({ page }) => {
  await openOrder(page);
  await page.getByRole('button', { name: /Демо-сценарий/i }).click();
  await page.getByRole('button', { name: 'Готова', exact: true }).click();
  await expect(page).toHaveURL(/[?&]scenario=ready(?:&|$)/);
  await expect(page.getByRole('main')).toContainText('136 826 ₽');
  await expect(downloadButton(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('main')).toContainText('136 826 ₽');
  await page.goBack();
  await expect(page.getByRole('main')).toContainText('131 786 ₽');
  await expect(downloadButton(page)).toBeVisible();
});

test('Escape закрывает список сценариев без смены этапа и возвращает фокус', async ({ page }) => {
  await openOrder(page);
  const trigger = page.getByRole('button', { name: 'Демо-сценарий' });
  const firstScenario = page.getByRole('button', { name: 'Получена', exact: true });

  await trigger.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(firstScenario).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(firstScenario).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(page.locator('[aria-current="step"]')).toContainText('Частично готова');
});

test('Реквизиты открываются с клавиатуры, начальные нули ИНН и КПП сохранены', async ({ page }) => {
  await openOrder(page);
  const payer = page.getByRole('button', { name: 'Реквизиты покупателя' });
  await payer.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName('Реквизиты покупателя');
  await expect(dialog.getByRole('button', { name: 'Закрыть' })).toBeFocused();
  const inn = dialog.getByLabel('ИНН');
  const kpp = dialog.getByLabel('КПП');
  await expect(inn).toBeVisible();
  await expect(inn).toHaveText('0000000000');
  await expect(kpp).toBeVisible();
  await expect(kpp).toHaveText('000000000');
  await expect(dialog.getByLabel('Адрес')).toHaveText('Учебный адрес, дом 0');
  await expect(dialog.getByLabel('Эл. почта')).toHaveText('buyer@example.com');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(payer).toBeFocused();
});

test('На узком экране реквизиты закрывают меню сценариев и открываются повторно', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openOrder(page);
  const scenariosButton = page.getByRole('button', { name: 'Демо-сценарий' });
  const payer = page.getByRole('button', { name: 'Реквизиты покупателя' });
  const dialog = page.getByRole('dialog', { name: 'Реквизиты покупателя' });

  await scenariosButton.click();
  await expect(scenariosButton).toHaveAttribute('aria-expanded', 'true');

  for (let attempt = 0; attempt < 2; attempt++) {
    await payer.click();
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await dialog.getByRole('button', { name: 'Закрыть' }).click();
    await expect(dialog).toBeHidden();
    await expect(payer).toBeFocused();
    // Пока диалог открыт, браузер скрывает от скринридера всё за его пределами.
    await expect(scenariosButton).toHaveAttribute('aria-expanded', 'false');
  }
});

for (const width of [390, 768, 960, 961, 1440]) {
  test(`Поиск и фильтры сохраняют сумму и доступ к счёту при ширине ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await openOrder(page);
    const search = page.getByRole('searchbox');
    const rows = page.locator('tbody tr:visible');
    await search.fill('  demo-008  ');
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('48 700 ₽');
    await page.getByRole('button', { name: 'К позиции' }).click();
    await expect(search).toHaveValue('');
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('Ожидает подбора');
    await expect(downloadButton(page)).toBeVisible();
    await expect(page.getByRole('main')).toContainText('131 786 ₽');
    await search.fill('несуществующий товар');
    await expect(page.getByText('Товары не найдены')).toBeVisible();
    await expect(rows).toHaveCount(0);
    await page.getByRole('button', { name: 'Показать все товары' }).click();
    await expect(rows).toHaveCount(10);
    await search.fill('Sinikon');
    await expect(rows).toHaveCount(1);
    await page.getByRole('button', { name: 'Очистить поиск' }).click();
    await page.getByRole('button', { name: /Подобраны/ }).click();
    await expect(rows).toHaveCount(9);
    await page.emulateMedia({ media: 'print' });
    await expect(rows).toHaveCount(10);
  });
}

test('Сценарий сбрасывает поиск и фильтр, неизвестный параметр открывает исходную заявку', async ({
  page,
}) => {
  await openOrder(page, '?scenario=other');
  await expect(downloadButton(page)).toBeVisible();
  await page.getByRole('button', { name: /В подборе/ }).click();
  await page.getByRole('searchbox').fill('тройник');
  await page.getByRole('button', { name: 'Демо-сценарий' }).click();
  await page.getByRole('button', { name: 'Подбор товаров' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.locator('tbody tr:visible')).toHaveCount(10);
  await expect(page.locator('tbody tr:visible').filter({ hasText: '₽' })).toHaveCount(4);
});

test('После перезагрузки выбор пользователя важнее системной темы', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openOrder(page);
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Тёмная тема' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveCSS('color-scheme', 'light');

  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveCSS('color-scheme', 'light');
  await toggle.click();
  await expect(root).toHaveCSS('color-scheme', 'dark');

  await page.emulateMedia({ colorScheme: 'light' });
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveCSS('color-scheme', 'dark');
});

test('Печать использует светлую тему и не меняет тему экрана', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openOrder(page);
  const root = page.locator('html');
  await expect(root).toHaveCSS('color-scheme', 'dark');
  await page.emulateMedia({ media: 'print' });
  await expect(root).toHaveCSS('color-scheme', 'light');
  await expect(page.getByRole('button', { name: 'Тёмная тема' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(root).toHaveCSS('color-scheme', 'dark');
});

test('На узком экране тему можно сменить и при запрете локального хранилища', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Доступ запрещён', 'SecurityError');
      },
    });
  });
  await openOrder(page);
  const toggle = page.getByRole('button', { name: 'Тёмная тема' });
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

for (const colorScheme of ['light', 'dark'] as const) {
  const theme = colorScheme === 'dark' ? 'тёмной' : 'светлой';
  for (const width of [390, 1440]) {
    test(`Доступность заявки в ${theme} теме при ширине ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await openOrder(page);
      await expect(page.locator('html')).toHaveCSS('color-scheme', colorScheme);
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const errors = audit.violations.map(({ id, nodes }) => [
        id,
        nodes.slice(0, 3).map((node) => [node.target, node.failureSummary]),
      ]);
      expect(errors).toEqual([]);
    });
  }
}

for (const width of [320, 360, 390, 768, 1024, 1440]) {
  test.describe(`Экран ${width} px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: width < 768, hasTouch: width < 768 });

    test('Товары не выходят за границы экрана, видно запрос и предложенный товар', async ({
      page,
    }) => {
      await openOrder(page);
      await page.evaluate(() => document.fonts.ready);
      const brand = page.locator('header .brand');
      expect(await brand.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const row = page.locator('table tbody tr').first();
      await expect(row).toContainText('Труба НПВХ для наружной канализации SN4 Ду110, 3 м');
      await expect(row).toContainText('Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм');
      await expect(row).toContainText('16 304 ₽');
      await expect(downloadButton(page)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      const overflow = await page.locator('table tbody td').evaluateAll((cells) =>
        cells
          .filter((cell) => {
            const rect = cell.getBoundingClientRect();
            return rect.left < -1 || rect.right > window.innerWidth + 1;
          })
          .map((cell) => cell.textContent),
      );
      expect(overflow).toEqual([]);
    });
  });
}
