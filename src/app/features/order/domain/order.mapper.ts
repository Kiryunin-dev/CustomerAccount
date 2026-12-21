import {
  asPending,
  summarizeItems,
  type Order,
  type OrderItem,
  type Payer,
  type RequestedItem,
} from './order';

// В ответе API поля предложения могут быть пустыми, пока товар подбирают.
interface SourceItem extends RequestedItem {
  status: string;
  supplierName: string | null;
  supplierSku: string | null;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
}

export interface OrderPayload {
  number: string;
  currency: string;
  processedCount: number;
  totalCount: number;
  totalKopecks: number;
  paymentStatus: string;
  payer: Payer;
  invoice: { number: string; url: string };
  items: SourceItem[];
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function mapItem(item: SourceItem): OrderItem {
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

function validateOrder(source: OrderPayload, items: readonly OrderItem[]): void {
  // Если итоги расходятся со строками, показывать счёт нельзя.
  const { matchedCount, totalKopecks } = summarizeItems(items);
  if (
    items.length !== source.totalCount ||
    new Set(items.map((item) => item.id)).size !== items.length ||
    matchedCount !== source.processedCount ||
    totalKopecks !== source.totalKopecks
  ) {
    throw new Error('Состав заявки не совпадает с итогом');
  }
}

export function mapOrder(source: OrderPayload): Order {
  const { number, payer, invoice, paymentStatus } = source;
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

  const items = source.items.map(mapItem);
  validateOrder(source, items);

  return {
    number,
    payer,
    items,
    invoice: { number: invoice.number, url: invoice.url, paymentStatus },
  };
}
