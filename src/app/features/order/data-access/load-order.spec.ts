import { firstValueFrom } from 'rxjs';
import { expect, it } from 'vitest';
import { loadOrder } from './load-order';
import source from './order.json';

it('для GitHub Pages возвращает относительный путь к PDF, не меняя исходные данные', async () => {
  const originalUrl = source.invoice.url;
  const order = await firstValueFrom(loadOrder());

  expect(order.invoice.url).toBe('documents/invoice-demo.pdf');
  expect(source.invoice.url).toBe(originalUrl);
});
