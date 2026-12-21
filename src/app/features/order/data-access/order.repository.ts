import { Injectable } from '@angular/core';
import type { Order, OrderItem, PendingItem, RequestedItem, ScenarioId } from '../domain/order';
import source from './order.json';

type SourceItem = (typeof source.items)[number];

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
  if (item.status === 'pending') {
    return asPending(item);
  }

  const { status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks } = item;
  if (
    status !== 'matched' ||
    !supplierName ||
    !supplierSku ||
    unitPriceKopecks === null ||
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

function readOrder(): Order {
  const { number, payer, items, invoice, paymentStatus } = source;
  if (paymentStatus !== 'unpaid' && paymentStatus !== 'paid') {
    throw new Error('Неизвестный статус оплаты');
  }
  return {
    number,
    payer,
    items: items.map(readItem),
    invoice: {
      number: invoice.number,
      url: `documents/${invoice.filename}`,
      paymentStatus,
    },
  };
}

@Injectable({ providedIn: 'root' })
export class OrderRepository {
  private readonly original = readOrder();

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
