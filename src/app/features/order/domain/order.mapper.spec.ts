import { describe, expect, it } from 'vitest';
import source from '../../../../../server/data/order.json';
import { mapOrder } from './order.mapper';

describe('Проверка данных заявки', () => {
  it('сохраняет ссылку на счёт из ответа сервера и исходные реквизиты', () => {
    const url = '/api/orders/853933/invoice/pdf';
    const order = mapOrder({ ...source, invoice: { ...source.invoice, url } });

    expect(order.invoice?.url).toBe(url);
    expect(order.payer).toEqual(source.payer);
    expect(order.items).toEqual(source.items);
  });

  it('отклоняет ответ с пропущенными позициями или неверными итогами', () => {
    expect(() => mapOrder({ ...source, items: source.items.slice(1) })).toThrow(/Состав заявки/);
    expect(() => mapOrder({ ...source, totalKopecks: 0 })).toThrow(/Состав заявки/);
    expect(() => mapOrder({ ...source, processedCount: 0 })).toThrow(/Состав заявки/);
  });

  it('отклоняет повторяющийся номер позиции даже при верной сумме', () => {
    const payload = structuredClone(source);
    payload.items[1]!.id = payload.items[0]!.id;

    expect(() => mapOrder(payload)).toThrow(/Состав заявки/);
  });

  it('проверяет стоимость каждой позиции', () => {
    const payload = structuredClone(source);
    payload.items[0]!.unitPriceKopecks = 100;

    expect(() => mapOrder(payload)).toThrow(/Некорректное предложение/);
  });

  it('отклоняет неизвестный статус оплаты', () => {
    expect(() => mapOrder({ ...source, paymentStatus: 'unknown' })).toThrow(/статус оплаты/);
  });

  it('отклоняет счёт без ссылки на PDF', () => {
    const invoice = { ...source.invoice, url: '' };
    expect(() => mapOrder({ ...source, invoice })).toThrow(/Некорректные данные заявки/);
  });
});
