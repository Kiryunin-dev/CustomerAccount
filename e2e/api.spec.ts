import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import order from '../server/data/order.json';

const orderPath = '/api/orders/853933';
const invoicePath = `${orderPath}/invoice/pdf`;
const readInvoice = () => readFile('server/data/invoice-demo.pdf');

test('Сервер готов и возвращает исходную заявку со ссылкой на API счёта', async ({ request }) => {
  expect((await request.get('/health')).status()).toBe(200);
  const response = await request.get(orderPath);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    ...order,
    invoice: { ...order.invoice, url: invoicePath },
  });
});

test('GET возвращает исходный PDF, HEAD возвращает заголовки без тела', async ({ request }) => {
  const expected = await readInvoice();
  for (const method of ['GET', 'HEAD']) {
    const response = await request.fetch(invoicePath, {
      method,
      headers: { 'Accept-Encoding': 'identity' },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()).toMatchObject({
      'content-type': 'application/pdf',
      'content-length': String(expected.length),
      'content-disposition': expect.stringMatching(
        /^attachment;\s*filename="?DEMO-853933\.pdf"?(?:;|$)/i,
      ),
      'accept-ranges': 'bytes',
    });
    const body = await response.body();
    if (method === 'HEAD') {
      expect(body.length).toBe(0);
    } else {
      expect(body.equals(expected)).toBe(true);
    }
  }
});

test('Сервер отдаёт запрошенный фрагмент PDF и отклоняет диапазон за концом файла', async ({
  request,
}) => {
  const pdf = await readInvoice();
  const partial = await request.get(invoicePath, { headers: { Range: 'bytes=100-199' } });
  expect(partial.status()).toBe(206);
  expect(partial.headers()['content-range']).toBe(`bytes 100-199/${pdf.length}`);
  expect((await partial.body()).equals(pdf.subarray(100, 200))).toBe(true);

  const invalid = await request.get(invoicePath, { headers: { Range: `bytes=${pdf.length}-` } });
  expect(invalid.status()).toBe(416);
  expect(invalid.headers()['content-range']).toBe(`bytes */${pdf.length}`);
});

test('Неизвестная заявка и её счёт возвращают Problem Details, прямого пути к файлу нет', async ({
  request,
}) => {
  for (const path of ['/api/orders/999999', '/api/orders/999999/invoice/pdf']) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
    expect(response.headers()['content-type']).toContain('application/problem+json');
    expect(await response.json()).toMatchObject({ status: 404 });
  }
  for (const path of [
    '/documents/invoice-demo.pdf',
    '/data/invoice-demo.pdf',
    '/data/order.json',
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test('Заявка с посторонней ссылкой на PDF не даёт скачать счёт', async ({ page }) => {
  await page.route(orderPath, (route) =>
    route.fulfill({
      json: { ...order, invoice: { ...order.invoice, url: '/documents/invoice-demo.pdf' } },
    }),
  );
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить заявку');
  await expect(page.getByRole('button', { name: /Скачать счёт/ })).toHaveCount(0);
});

test('Смена сценария и возврат назад не запрашивают заявку повторно', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === orderPath) requests++;
  });

  await page.goto('./');
  const invoice = page.getByText(`Счёт № ${order.invoice.number}`);
  await expect(invoice).toBeVisible();

  await page.getByRole('button', { name: 'Демо-сценарий' }).click();
  await page.getByRole('button', { name: 'Готова', exact: true }).click();
  await expect(page.getByText('Счёт готовится')).toBeVisible();
  await expect(invoice).toBeHidden();

  await page.goBack();
  await expect(invoice).toBeVisible();
  await expect(page.getByRole('button', { name: /Скачать счёт/ })).toBeEnabled();
  expect(requests).toBe(1);
});

test('При ошибке загрузки заявки можно повторить запрос к API', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    orderPath,
    async (route) => {
      await gate;
      await route.fulfill({ status: 503 });
    },
    { times: 1 },
  );
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Загружаем заявку');
  release();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Не удалось загрузить заявку');
  await expect(page.locator('tbody tr')).toHaveCount(0);

  const [response] = await Promise.all([
    page.waitForResponse(orderPath),
    page.getByRole('button', { name: 'Повторить загрузку' }).click(),
  ]);
  expect(response.status()).toBe(200);
  await expect(alert).toBeHidden();
  await expect(page.locator('tbody tr')).toHaveCount(10);
  await expect(page.getByRole('main')).toContainText('131 786 ₽');
});
