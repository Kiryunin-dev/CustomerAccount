export class InvalidInvoicePdf extends Error {}

// Статический хостинг может вернуть страницу ошибки с HTTP 200.
// Читаем только границы файла, не декодируя весь документ как текст.
export async function validateInvoicePdf(file: Blob | null): Promise<Blob> {
  if (!file?.size) {
    throw new InvalidInvoicePdf('Пустой ответ');
  }

  const [signature, tail] = await Promise.all([file.slice(0, 5).text(), file.slice(-1024).text()]);
  if (signature !== '%PDF-' || !tail.trimEnd().endsWith('%%EOF')) {
    throw new InvalidInvoicePdf('Отсутствует начало или конец PDF');
  }

  return file;
}
