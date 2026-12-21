import { describe, expect, it } from 'vitest';
import source from '../../../../../server/data/order.json';
import { resolveScenario, summarizeItems, type ScenarioId } from './order';
import { applyScenario } from './order-scenarios';
import { mapOrder } from './order.mapper';

const order = mapOrder(source);
const snapshot = structuredClone(order);

function viewFor(id: ScenarioId) {
  return applyScenario(order, id);
}

describe('Сценарии заявки', () => {
  it.each([
    ['received', 0, null],
    ['matching', 4, 5_473_400],
    ['partial', 9, 13_178_600],
    ['ready', 10, 13_682_600],
  ] as const)('рассчитывает количество и сумму для %s', (id, count, sum) => {
    const view = viewFor(id);
    expect(view.items).toHaveLength(source.totalCount);
    expect(view.matchedCount).toBe(count);
    expect(view.totalKopecks).toBe(sum);
    expect(resolveScenario(id)).toBe(id);
    for (const item of view.items) {
      if (item.status === 'matched') {
        expect(item.lineTotalKopecks).toBe(item.quantity * item.unitPriceKopecks);
        expect(Number.isSafeInteger(item.lineTotalKopecks)).toBe(true);
      } else {
        expect(item).toMatchObject({
          supplierName: null,
          supplierSku: null,
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
        });
      }
    }
  });

  it('показывает исходную заявку при пустом или неизвестном параметре', () => {
    expect(resolveScenario(null)).toBe('partial');
    expect(resolveScenario('')).toBe('partial');
    expect(resolveScenario('unknown')).toBe('partial');
  });

  it('выдаёт учебный PDF только для исходного состава заявки', () => {
    const original = viewFor('partial');
    expect(original.invoice).toEqual({
      number: 'DEMO-853933',
      url: source.invoice.url,
      paymentStatus: 'unpaid',
    });
    expect(viewFor('received').invoice).toBeNull();
    expect(viewFor('matching').invoice).toBeNull();
    expect(viewFor('ready').invoice).toBeNull();
    expect(viewFor('partial')).toEqual(original);
  });

  it('сохраняет учебные реквизиты, состав и контрольный итог при смене сценария', () => {
    expect(viewFor('ready').items.at(-1)).toMatchObject({
      supplierSku: 'DEMO-010',
      unitPriceKopecks: 126_000,
    });
    const original = viewFor('partial');
    expect(original.number).toBe('853933');
    expect(original.payer).toEqual(snapshot.payer);
    expect(original.items).toEqual(snapshot.items);
    expect(original.matchedCount).toBe(source.processedCount);
    expect(original.totalKopecks).toBe(source.totalKopecks);
    expect(original.items.at(-1)).toMatchObject({
      clientName: 'Тройник DN160/110 45°',
      quantity: 4,
      status: 'pending',
    });
  });

  it('сохраняет нулевую цену предложения и считает копейки без округления', () => {
    const first = order.items.find((item) => item.status === 'matched');
    if (!first) {
      throw new Error('В учебной заявке должно быть хотя бы одно предложение');
    }
    const free = { ...first, unitPriceKopecks: 0, lineTotalKopecks: 0 };
    expect(summarizeItems([free])).toMatchObject({ matchedCount: 1, totalKopecks: 0 });

    const priced = { ...first, id: 2, quantity: 3, unitPriceKopecks: 101, lineTotalKopecks: 303 };
    expect(summarizeItems([free, priced])).toEqual({ matchedCount: 2, totalKopecks: 303 });
  });
});
