import {
  asPending,
  summarizeItems,
  type Order,
  type OrderItem,
  type OrderView,
  type ScenarioId,
} from './order';

// Учебный пример для финального этапа. В исходной заявке цены тройника ещё нет.
function addDemoTeeOffer(item: OrderItem): OrderItem {
  if (item.id !== 10 || item.status === 'matched') {
    return item;
  }

  const unitPriceKopecks = 126_000;
  return {
    ...item,
    status: 'matched',
    supplierName: 'Тройник ПВХ DN160/110, 45° (демо)',
    supplierSku: 'DEMO-010',
    unitPriceKopecks,
    lineTotalKopecks: item.quantity * unitPriceKopecks,
    shippingEta: '5-7 рабочих дней после оплаты',
  };
}

function itemsForScenario(items: readonly OrderItem[], scenario: ScenarioId): readonly OrderItem[] {
  switch (scenario) {
    case 'received':
      return items.map(asPending);
    case 'matching':
      return items.map((item, index) => (index < 4 ? item : asPending(item)));
    case 'partial':
      return items;
    case 'ready':
      return items.map(addDemoTeeOffer);
  }
}

export function applyScenario(order: Order, scenario: ScenarioId): OrderView {
  const items = itemsForScenario(order.items, scenario);

  // Учебный счёт выписан на девять позиций исходной заявки.
  const invoice = scenario === 'partial' ? order.invoice : null;

  return { ...order, items, invoice, scenario, ...summarizeItems(items) };
}
