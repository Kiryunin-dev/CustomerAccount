import { describe, expect, it } from 'vitest';
import { InvalidInvoicePdf, validateInvoicePdf } from './invoice-pdf';

describe('Проверка загруженного счёта', () => {
  it('передаёт полученный Blob без изменений, включая двоичные данные', async () => {
    const file = new Blob(['%PDF-1.4\n', new Uint8Array(4096), '\n%%EOF\r\n'], {
      type: 'application/pdf',
    });
    await expect(validateInvoicePdf(file)).resolves.toBe(file);
  });

  it.each([
    ['ответ без тела', null],
    ['пустой файл', new Blob([])],
    ['HTML под видом PDF', new Blob(['<html>404</html>'], { type: 'application/pdf' })],
    ['оборванный PDF', new Blob(['%PDF-1.4\n1 0 obj'])],
    ['файл без заголовка', new Blob(['other\n%%EOF'])],
  ] as const)('отклоняет %s', async (_title, file) => {
    await expect(validateInvoicePdf(file)).rejects.toBeInstanceOf(InvalidInvoicePdf);
  });
});
