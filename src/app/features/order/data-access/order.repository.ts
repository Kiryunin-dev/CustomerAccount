import {
  toOrderView,
  type Order,
  type OrderItem,
  type PendingItem,
  type RequestedItem,
  type ScenarioId,
} from '../domain/order';
import type source from './order.json';

export type OrderPayload = typeof source;
type SourceItem = OrderPayload['items'][number];

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function asPending(item: RequestedItem): PendingItem {
  return {
    id: item.id,
    clientName: item.clientName,
    quantity: item.quantity,
    unit: item.unit,
    status: 'pending',
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  };
}

function readItem(item: SourceItem): OrderItem {
  if (
    !Number.isSafeInteger(item.id) ||
    !isText(item.clientName) ||
    !Number.isSafeInteger(item.quantity) ||
    item.quantity <= 0 ||
    !isText(item.unit)
  ) {
    throw new Error('Некорректная позиция заявки');
  }
  if (item.status === 'pending') {
    return asPending(item);
  }

  const { status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks } = item;
  if (
    status !== 'matched' ||
    !isText(supplierName) ||
    !isText(supplierSku) ||
    (item.shippingEta !== null && !isText(item.shippingEta)) ||
    unitPriceKopecks === null ||
    !Number.isSafeInteger(unitPriceKopecks) ||
    unitPriceKopecks < 0 ||
    !Number.isSafeInteger(lineTotalKopecks) ||
    lineTotalKopecks !== item.quantity * unitPriceKopecks
  ) {
    throw new Error(`Некорректное предложение в позиции ${item.id}`);
  }

  return { ...item, status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks };
}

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

function readOrder(source: OrderPayload): Order {
  const { number, payer, items, invoice, paymentStatus } = source;
  if (
    !isText(number) ||
    source.currency !== 'RUB' ||
    ![payer.name, payer.inn, payer.kpp, payer.email, payer.address, payer.note].every(isText) ||
    !isText(invoice.number) ||
    !isText(invoice.url)
  ) {
    throw new Error('Некорректные данные заявки');
  }
  if (paymentStatus !== 'unpaid' && paymentStatus !== 'paid') {
    throw new Error('Неизвестный статус оплаты');
  }
  const order: Order = {
    number,
    payer,
    items: items.map(readItem),
    invoice: {
      number: invoice.number,
      url: invoice.url,
      paymentStatus,
    },
  };
  const { matchedCount, totalKopecks } = toOrderView(order, 'partial');
  if (
    items.length !== source.totalCount ||
    new Set(items.map((item) => item.id)).size !== items.length ||
    matchedCount !== source.processedCount ||
    totalKopecks !== source.totalKopecks
  ) {
    throw new Error('Состав заявки не совпадает с итогом');
  }
  return order;
}

export class OrderRepository {
  private readonly original: Order;

  constructor(payload: OrderPayload) {
    this.original = readOrder(payload);
  }

  get(scenario: ScenarioId): Order {
    // У каждой версии предложения свой счёт. PDF доступен только для исходной заявки.
    if (scenario === 'partial') {
      return this.original;
    }

    const { number, payer, items } = this.original;
    const demo = { number, payer, invoice: null };
    switch (scenario) {
      case 'received':
        return { ...demo, items: items.map(asPending) };
      case 'matching':
        return { ...demo, items: items.map((item, index) => (index < 4 ? item : asPending(item))) };
      case 'ready':
        return { ...demo, items: items.map(addDemoTeeOffer) };
    }
  }
}
